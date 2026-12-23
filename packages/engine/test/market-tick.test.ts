import { expect, it } from 'vitest';
import {
  careerOpening, cents, createDraftWorld, DEFAULT_HOOKS, findRelationship, generateDraftPool, officeDraft,
  RULESET_VERSION, STANDARD_SCENARIO, startRoadToDecember, tick, tieOf, worldHash, worthALook,
  type OwnerView, type World,
} from '../src';
import { readMarketSave, writeMarketSave } from '../src/sim/market-save';
import { c, career } from './market-fixtures';

function run(w: World, hire: string | null = null, release: string | null = null) {
  let office!: OwnerView;
  const result = tick(w, { constants: c, hooks: { ...DEFAULT_HOOKS, ownerDecisions(input) {
    office = input.view;
    const d = DEFAULT_HOOKS.ownerDecisions(input);
    return hire || release ? { ...d, hire, release, raises: [] } : d;
  } } });
  return { ...result, office };
}

it('runs two years with a list worth reading', () => {
  for (let seed = 1; seed <= 6; seed++) {
    let w = career(seed);
    for (let week = 1; week <= 104; week++) {
      const { world, office } = run(w);
      const all = [...world.promotion!.roster, ...world.talentPool.map(e => e.id)].map(id => world.wrestlers[id]!);
      expect(office.market).toBeDefined();
      expect(office.pool.length, seed + '/' + week).toBeLessThanOrEqual(20);
      expect(all.every(x => !!x.face)).toBe(true);
      expect(new Set(all.map(x => x.face)).size).toBe(all.length);
      expect(new Set(all.map(x => x.ringName)).size).toBe(all.length);
      expect(world.outside!.cast.every(x => !all.some(p => p.id === x.id))).toBe(true);
      w = world;
    }
  }
}, 120_000);

it('everyone in the owner’s view can be signed that week', () => {
  let w = career(1), tried = 0;
  for (let k = 0; k < 100; k++) {
    const { world, office } = run(w);
    for (const p of office.pool) {
      expect(p.listing!.until).toBeGreaterThan(k + 1);
      const hired = run(w, p.id).world;
      expect(hired.promotion!.roster).toContain(p.id);
      expect(hired.talentPool.some(x => x.id === p.id)).toBe(false);
      if (p.listing?.officeId) expect(tieOf(hired.contacts, p.id)).not.toBeNull();
      tried++;
    }
    w = world;
  }
  expect(tried).toBeGreaterThan(300);
}, 150_000);

it('brings back someone you let go with the same record and office read', () => {
  const initial = career(2);
  const id = initial.promotion!.roster.at(-1)!;
  const before = initial.wrestlers[id]!;
  const released = run(initial, null, id).world;
  const p = released.outside!.cast.find(x => x.id === id)!;
  expect(p.yours?.how).toBe('released');
  const owner = released.promotion!.staff.owner.id;
  const estimates = (w: World) => w.estimates.filter(x => x.key.startsWith(owner + '|' + id + '|'));
  expect(estimates(released)).toHaveLength(3);
  const old = findRelationship(initial.relationships, id, owner)!;
  let w = released;
  for (let week = 2; week <= 160; week++) {
    const trial = run(w);
    const row = trial.office.pool.find(x => x.id === id);
    if (row) {
      expect(week).toBeGreaterThanOrEqual(13);
      expect(row.listing?.why).toBe('released');
      const x = trial.world.wrestlers[id]!;
      expect([x.name, x.face, x.promoterLoyalty]).toEqual([before.name, before.face, before.promoterLoyalty]);
      expect(estimates(trial.world)).toEqual(estimates(released));
      let sawReturn = false;
      const hired = tick(w, { constants: c, hooks: { ...DEFAULT_HOOKS,
        ownerDecisions: input => ({ ...DEFAULT_HOOKS.ownerDecisions(input), hire: id, release: null, raises: [] }),
        attendance(ctx) {
          expect(ctx.frozen.relationships.get(old.key)?.affinity).toEqual(old.affinity);
          sawReturn = true;
          return DEFAULT_HOOKS.attendance(ctx);
        },
      } }).world;
      expect(sawReturn).toBe(true);
      expect(hired.wrestlers[id]?.deal?.key).toMatch(/\/2$/);
      expect(hired.promotion!.roster.filter(i => i === id)).toHaveLength(1);
      expect(findRelationship(hired.relationships, id, owner)?.createdWeek).toBe(old.createdWeek);
      expect(hired.pastRelationships.some(r => r.key === old.key)).toBe(false);
      return;
    }
    w = trial.world;
  }
  throw Error('did not return');
}, 30_000);

it('a jump goes to the office it named', () => {
  const w = career(2), id = w.promotion!.roster[1]!;
  const next = run({ ...w, wrestlers: { ...w.wrestlers, [id]: { ...w.wrestlers[id]!, pendingDeparture: true, leaving: 'jumped', jumpedTo: 'X2' } } });
  expect(next.world.outside!.cast.find(p => p.id === id)?.officeId).toBe('X2');
});

it('a short roster and an empty list still run a legal card', () => {
  const w = career(1);
  const result = run({ ...w, promotion: { ...w.promotion!, roster: w.promotion!.roster.slice(0, 9) },
    outside: { ...w.outside!, cast: [] }, talentPool: [] });
  expect(result.office.market).toBeDefined();
  expect(result.office.pool).toHaveLength(0);
  expect(result.summary.cards.loop.matches.length).toBeGreaterThanOrEqual(c.MIN_CARD_MATCHES);
});

it('says who is worth a look in week 1 without changing the computer’s office', () => {
  let advice = 0;
  for (let seed = 1; seed <= 10; seed++) {
    const { office, world } = run(career(seed));
    expect(world.promotion!.roster).toHaveLength(14);
    if (worthALook(office) !== null) advice++;
  }
  expect(advice).toBeGreaterThanOrEqual(8);
});

it('replays arrivals, departures, faces and stretches exactly after a reload', () => {
  let w = career(3);
  for (let i = 0; i < 28; i++) w = run(w).world;
  expect(w.outside!.stretch.from).toBeGreaterThan(1);
  expect(worldHash(run(JSON.parse(JSON.stringify(w))).world)).toBe(worldHash(run(w).world));
});

it('a world without the flag is untouched', () => {
  const id = { seed: 7, scenarioId: STANDARD_SCENARIO, engineVersion: '0.73.0', rulesetVersion: RULESET_VERSION, constantsHash: 'market-replay' };
  const pool = generateDraftPool(id, c, { recipe: 4 }), picks = officeDraft(pool, 'booker');
  const worlds = [createDraftWorld(pool, picks, c), startRoadToDecember(id, c).world,
    createDraftWorld(pool, picks, c, { career: careerOpening([]), economy: { version: 2 } })];
  for (let i = 0; i < 30; i++) for (const [k, w] of worlds.entries()) worlds[k] = run(w).world;
  // Parent 01fe1b86, Node 22.23.5. Q18 explains the extra cross-platform comparison.
  if (process.platform === 'darwin' && process.arch === 'arm64') expect(worlds.map(worldHash)).toEqual([
    'd78474a4eda4dbc85001335f0051639ac0eafacc7203bcd256934faf91e65d48',
    'ea90d8e4330ceb016bd54db793ae7862a6ae846af1181948bdb985560d515fdb',
    'dbda4ff6daff2dab3baeb2742edf5efbcfb08a33d2f30a0102ec80bcf9731b8a',
  ]);
  expect(worlds.map(w => worldHash(JSON.parse(JSON.stringify(w, (_, v) => typeof v === 'number' ? +v.toFixed(7) : v))))).toEqual([
    'd38d3b3b6cc900165fce5a5e3eee6b6a4254d8b1c03e5230f048ce7a7b842d5f',
    'a7b6d8a6b027f34cdac9290b2e4a126ea0a22c0b13af4bbff5cafb6c45fa9e51',
    'f0e22a0f1b7cc67d6f8f42ab3ea637fbadf824f43506c61bdf0b1bcbf19e6898',
  ]);
});

it('keeps a former employee on file after a second stay and preserves the office tie', () => {
  let w = career(2);
  const id = w.promotion!.roster.at(-1)!;
  const first = tieOf(w.contacts, id);
  w = run(w, null, id).world;
  let seen = false;
  for (let k = 0; k < 160; k++) {
    const { office, world } = run(w);
    if (office.pool.some(x => x.id === id)) seen = true;
    if (seen && office.market?.gone.some(x => x.id === id)) {
      expect(world.wrestlers[id]?.status).toBe('released');
      expect(world.outside?.cast.find(p => p.id === id)?.yours?.signed).toBe(1);
      expect(tieOf(world.contacts, id)?.contact.id).toBe(first?.contact.id);
      expect(world.pastProspects.some(pp => pp.character.id === id)).toBe(false);
      return;
    }
    w = world;
  }
  throw Error('missing second departure');
});

it('keeps newcomers outside when there are no places on the list', () => {
  const w = career(3);
  const fill = w.outside!.cast.slice(0, 6);
  const listed = fill.map(p => ({ id: p.id, arrivedWeek: 0, listing: { why: 'between' as const, until: 5 } }));
  const initial = { ...w, outside: { ...w.outside!, cast: w.outside!.cast.slice(6) },
    talentPool: [...w.talentPool, ...listed], characters: { ...w.characters, ...Object.fromEntries(fill.map(p => [p.id, p.character])) },
    wrestlers: { ...w.wrestlers, ...Object.fromEntries(fill.map(p => [p.id, p.wrestler])) } };
  for (let seed = 1; seed <= 15; seed++) {
    const trial = run({ ...initial, rng: career(seed).rng });
    expect(trial.office.pool.length).toBe(20);
    expect(trial.world.outside!.cast.length + 20).toBe(70 + trial.world.nextCharacterSeq - initial.nextCharacterSeq);
  }
});

it('carries firing penalties into the next outside deal', () => {
  const first = tick(career(1), { constants: c, hooks: { ...DEFAULT_HOOKS, resolveMatch(ctx) {
    const result = DEFAULT_HOOKS.resolveMatch(ctx);
    if (ctx.cardKind !== 'loop' || ctx.night.day !== 'Wed' || ctx.indexFromOpener !== ctx.matchCount - 1) return result;
    const loser = ctx.match.wrestlers.find(id => id !== ctx.match.plannedWinner)!;
    return { ...result, winnerId: null, finish: 'no_contest', starsRaw: 1, offenders: [loser] };
  } } });
  const second = tick(first.world, { constants: c, hooks: { ...DEFAULT_HOOKS, recoveryDecision: () =>
    ({ storyAngle: false, suspendWeeks: 0, makeItRight: false, fire: true }) } });
  const id = first.world.pendingRecoveries[0]!.offenders[0]!;
  const record = second.world.wrestlers[id]!;
  expect(record.status).toBe('released');
  expect(second.world.outside!.cast.find(p => p.id === id)!.wrestler).toMatchObject({
    starPower: record.starPower, doBusiness: record.doBusiness,
  });
});

it('keeps the last local read for 104 weeks away and never loses a former employee’s file', () => {
  const initial = career(2);
  const [first, second] = initial.talentPool;
  const id = first!.id, other = second!.id, owner = initial.promotion!.staff.owner.id;
  // Both go elsewhere in week 1. The second has worked here before.
  const pool = initial.talentPool.map(e => e.id === id || e.id === other ? { ...e,
    listing: { why: 'between' as const, until: 1, ...(e.id === other ? {
      yours: { how: 'released' as const, week: 0, signed: 1 },
    } : {}) } } : e);
  const away = run({ ...initial, talentPool: pool }).world;
  const rel = initial.relationships[0]!;
  const old = [id, other].map(a => ({ ...rel, a, b: owner, key: a + '|' + owner }));
  const has = (w: World, target: string) => w.estimates.some(x => x.key.includes('|' + target + '|'));
  // Simulate longer renewals. A new deal must not reset the last local encounter.
  const idle = { ...away, week: 103, pastRelationships: old, outside: { ...away.outside!,
    stretch: { ...away.outside!.stretch, until: 130 },
    cast: away.outside!.cast.map(p => ({ ...p, since: 99, until: 120 })) } };
  const before = run(idle).world, after = run(before).world;
  expect(has(before, id)).toBe(true);
  expect(has(after, id)).toBe(false);
  expect(has(after, other)).toBe(true);
  expect(after.pastRelationships.filter(r => r.a === id || r.a === other)).toEqual([old[1]]);
});

it('retains a former employee’s estimates even after a permanent market exit', () => {
  const initial = career(3), id = initial.promotion!.roster.at(-1)!;
  const released = run(initial, null, id).world;
  const p = released.outside!.cast.find(x => x.id === id)!;
  const out = run({ ...released, week: 14, outside: { ...released.outside!, cast: [
    { ...p, until: 15, wrestler: { ...p.wrestler, longevity: 0 } },
  ], stretch: { ...released.outside!.stretch, until: 18 } } }).world;
  expect(out.outside!.cast.some(x => x.id === id)).toBe(false);
  expect(out.estimates.some(x => x.key.includes('|' + id + '|'))).toBe(true);
});

it('uses the outside schedule without opening an idle file every week', () => {
  const w = career(1);
  const person = w.outside!.cast[0]!;
  let reads = 0;
  const idle = Object.freeze({ ...person,
    get until() { reads++; return 12; },
    get wrestler() { reads++; return person.wrestler; },
    get character() { reads++; return person.character; },
  });
  const first = run({ ...w, outside: { ...w.outside!, cast: [idle] } }).world;
  reads = 0;
  expect(run(first).world.outside!.cast[0]).toBe(idle);
  expect(reads).toBe(0);
});

it('leaves idle files shut in a quarter that needs no cut', () => {
  const w = career(1);
  let reads = 0;
  const cast = w.outside!.cast.map(p => Object.freeze({ ...p, until: 31,
    get wrestler() { reads++; return p.wrestler; },
    get character() { reads++; return p.character; },
  }));
  const first = run({ ...w, week: 11, talentPool: [], outside: { cast,
    stretch: { ...w.outside!.stretch, until: 22 } } }).world;
  reads = 0;
  const next = run(first).world;
  expect(next.outside!.cast.length).toBeGreaterThanOrEqual(56);
  expect(reads).toBe(0);
});

it('rolls off one week of outside work for every week waiting on the list', () => {
  const initial = career(2);
  const id = initial.talentPool[0]!.id;
  const world = run({ ...initial, wrestlers: { ...initial.wrestlers,
    [id]: { ...initial.wrestlers[id]!, recentNights: [5, 5, 5, 5] } } }).world;
  expect(world.wrestlers[id]!.recentNights).toEqual([5, 5, 5, 0]);
});

it('uses the returning speaker’s current record for a promo on the day of rehiring', () => {
  const initial = career(2);
  const id = initial.promotion!.roster.at(-1)!;
  let w = run(initial, null, id).world;
  for (let n = 0; n < 160; n++) {
    const week = run(w);
    if (!week.office.market?.joined.includes(id)) { w = week.world; continue; }
    const hire = (streak: number) => tick({ ...w, wrestlers: { ...w.wrestlers,
      [id]: { ...w.wrestlers[id]!, selfPromos: streak } } }, { constants: c, hooks: {
      ...DEFAULT_HOOKS,
      ownerDecisions: input => ({ ...DEFAULT_HOOKS.ownerDecisions(input), hire: id, release: null, raises: [] }),
      bookCards(input) {
        const cards = DEFAULT_HOOKS.bookCards(input);
        const matches = cards.loop.matches.map(m => ({ ...m, minutes: m.minutes >= 20 ? m.minutes : Math.max(5, m.minutes - 2) }));
        return { ...cards, loop: { ...cards.loop, matches, segments: [{ id: 'fresh', wrestlerId: id, focus: 'self', tone: 'over' }] } };
      },
    } });
    const normal = hire(0), stale = hire(6);
    expect(normal.events.some(e => e.type === 'promo_effect')).toBe(true);
    expect(stale.world.wrestlers[id]).toEqual(normal.world.wrestlers[id]);
    return;
  }
  throw Error('did not return');
}, 30000);

it('keeps a running feud tied to its pair after a hiring reorders relationships', () => {
  let w = career(2);
  for (let i = 0; i < 3; i++) w = run(w).world;
  const pair = w.relationships.find(r => r.program && w.wrestlers[r.a]?.status === 'active' && w.wrestlers[r.b]?.status === 'active')!;
  const hire = w.talentPool[0]!.id;
  const result = tick(w, { constants: c, hooks: {
    ...DEFAULT_HOOKS, ownerDecisions: input => ({ ...DEFAULT_HOOKS.ownerDecisions(input), hire, release: null, raises: [] }),
    bookCards(input) {
      const cards = DEFAULT_HOOKS.bookCards(input);
      const matches = cards.loop.matches.map(m => ({ ...m, minutes: m.minutes >= 20 ? m.minutes : Math.max(5, m.minutes - 2) }));
      return { ...cards, loop: { ...cards.loop, matches, segments: [{ id: 'rivals', wrestlerId: pair.a,
        targetId: pair.b, focus: 'self', tone: 'over' }] } };
    },
  } });
  expect(result.events.find(e => e.type === 'promo_effect' && e.payload.segmentId === 'rivals')?.payload.feud).toBe('cooled');
});

it('tells someone you let go at the end of a deal from someone who refused your offer, across a save', () => {
  let world = career(15), turn = 0;
  const answers = new Map<string, 'released' | 'left'>(), told: Record<string, number> = { released: 0, left: 0 };
  for (let n = 0; n < 40; n++) {
    const { world: next, events } = tick(world, { constants: c, hooks: { ...DEFAULT_HOOKS,
      renewalDecision: ({ situation }) => turn++ % 2 ? { kind: 'let_go' } : { kind: 'counter', guarantee: cents(100), points: situation.ask.points } } });
    for (const e of events) {
      const id = e.participants.at(-1)!;
      if (e.type === 'deal' && e.payload.kind === 'not_renewed') answers.set(id, e.payload.how === 'let_go' ? 'released' : 'left');
      if (e.type !== 'departure' || e.payload.reason !== 'not_renewed') continue;
      const how = next.outside!.cast.find(p => p.id === id)!.yours!.how;
      expect(how).toBe(answers.get(id));
      told[how]!++;
    }
    // They leave a week after the answer, so the save in between has to remember which it was.
    world = readMarketSave(JSON.parse(JSON.stringify(writeMarketSave(next, c))), c);
  }
  expect(told.released).toBeGreaterThan(0);
  expect(told.left).toBeGreaterThan(0);
  expect(Object.values(world.wrestlers).some(w => 'letGo' in w && w.status !== 'active')).toBe(false);
}, 60000);

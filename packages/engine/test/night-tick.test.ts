/**
 * The night in the ring (I411): the roll moves a match's length and its rating together, a card that runs long cuts its
 * main event, a cause is named only when it made the difference, and a world without the rules plays exactly as before.
 */
import { expectReplay } from './fixtures/replay';
import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import {
  DEFAULT_HOOKS, ENGINE_VERSION, NIGHT, RULESET_VERSION, STANDARD_SCENARIO, ScriptedRng, createDraftWorld, draftContracts, generateDraftPool,
  attendanceModel, nightMinutes, officeDraft, pairKey, resolveMatchModel, tick, withTvMarket, worldHash,
  type FrozenWeek, type MatchBooking, type MatchContext, type NightRoll, type SimEvent, type SimHooks, type World,
} from '../src/index';

const c = loadPinnedConstants();
const id = { seed: 7, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(c) };
const pool = generateDraftPool(id, c), economy = { version: 1 } as const;
/** A year from scratch as a new career starts it, with the night's rules or without. */
const draft = (night: boolean): World => withTvMarket(createDraftWorld(pool, officeDraft(pool, 'booker', draftContracts(pool, c, economy)), c, {
  title: true, economy, style: { featureStyle: 'balanced', rosterStyle: 'mixed' }, premises: true, presence: true, townMemory: true, styleFit: true, settledMemory: true,
  halls: true, admission: true, finishes: true, feuds: true, promos: true, promoEnds: true, starPowerRules: 'walk-v1', repeatRules: 'rotate-v1', ...(night ? { nightRules: 'night-v1' as const } : {}),
}));
/** The same seed-7 career without the rules after 4, 8 and 12 weeks, hashed on the commit before the night (c6633cc5). */
const BEFORE = {
  4: 'b5374e5d6e1e133bdc1611d361f989472a73e2baee8cdb04ce555462ca1eb2ad',
  8: '6e64f1c3e904484669d9041b71c2c4e82dab32d47c5b4672ff0cc70754a33219',
  12: '177add14c765e45a2fbb1b5d614718bb4ed5b99ee0fd6e47e73348c78e69a523',
} as Record<number, string>;

interface Row { matchId: string; cardKind: string; townId: string; position: string; minutes: number; finish: string; starsRaw: number; booked: { minutes: number; finish: string }; night?: { stars: number; turn: number; cause?: string } }
const rows = (events: readonly SimEvent[]): Row[] => events.filter((e) => e.type === 'match_result').map((e) => e.payload as unknown as Row);

describe('a week under the night’s rules', () => {
  it('leaves a career without the rules exactly as it was', () => {
    let w = draft(false);
    for (let k = 1; k <= 12; k++) {
      const r = tick(w, { constants: c, hooks: DEFAULT_HOOKS });
      for (const m of rows(r.events)) { expect(m.minutes).toBe(m.booked.minutes); expect(m).not.toHaveProperty('night'); }
      w = r.world;
      const expected = BEFORE[k];
      if (expected) expectReplay({ ...w, identity: { ...w.identity, engineVersion: 'x' } }, expected);
    }
  });

  const weeks: Row[][] = [];
  let sixth: World;
  {
    let w = draft(true);
    for (let k = 1; k <= 20; k++) { if (k === 6) sixth = w; const r = tick(w, { constants: c, hooks: DEFAULT_HOOKS }); weeks.push(rows(r.events)); w = r.world; }
  }

  it('gives the same week twice from the same save', () => {
    const loaded = JSON.parse(JSON.stringify(sixth)) as World;
    expect(loaded).not.toBe(sixth);
    const once = tick(sixth, { constants: c, hooks: DEFAULT_HOOKS }), again = tick(loaded, { constants: c, hooks: DEFAULT_HOOKS });
    expect(rows(again.events)).toEqual(rows(once.events));
    expect(worldHash(again.world)).toBe(worldHash(once.world));
  });

  it('runs one booking differently from town to town', () => {
    const byMatch = new Map<string, Set<number>>();
    weeks.slice(0, 8).forEach((ws, k) => ws.filter((m) => m.booked.finish !== 'draw' && m.booked.minutes >= 8 && m.cardKind === 'loop').forEach((m) => {
      const key = `${k}/${m.matchId}`;
      byMatch.set(key, (byMatch.get(key) ?? new Set()).add(m.minutes));
    }));
    expect(byMatch.size).toBeGreaterThan(20);
    expect([...byMatch.values()].filter((s) => s.size >= 3).length / byMatch.size).toBeGreaterThan(0.5);
  });

  it('keeps every length in bounds and every draw at its limit', () => {
    for (const m of weeks.flat()) {
      if (m.booked.finish === 'draw') expect(m.minutes).toBe(m.booked.minutes);
      expect(m.minutes).toBeGreaterThanOrEqual(Math.min(m.booked.minutes, Math.max(3, m.booked.minutes / 2)));
      expect(m.minutes).toBeLessThanOrEqual(Math.max(m.booked.minutes, m.booked.minutes * 1.5));
    }
  });

  it('marks a turn only for half a star or more, and a cause only for a surprise', () => {
    const all = weeks.flat();
    expect(all.some((m) => m.night?.turn === 1) && all.some((m) => m.night?.turn === -1)).toBe(true);
    for (const m of all) {
      if (m.finish === 'no_contest') { expect(m.night).toBeUndefined(); continue; }
      expect(m.night!.turn).toBe(Math.abs(m.night!.stars) >= NIGHT.SURPRISE_STARS ? Math.sign(m.night!.stars) : 0);
      if (m.night!.cause) expect(m.night!.turn !== 0 || Math.abs(m.minutes - m.booked.minutes) >= NIGHT.SURPRISE_MINUTES).toBe(true);
    }
  });
});

describe('one match', () => {
  /** A weeknight main event as the tick asks for it, from the first week. */
  const seen: MatchContext[] = [];
  const spy: SimHooks = { ...DEFAULT_HOOKS, resolveMatch: (ctx) => { seen.push(ctx); return DEFAULT_HOOKS.resolveMatch(ctx); } };
  tick(draft(true), { constants: c, hooks: spy });
  const main = seen.find((x) => x.cardKind === 'loop' && x.position === 'main')!;
  const plain = { wide: false, against: false, occupancy: 0.7, afterHot: false } satisfies NightRoll;
  const allWork = [...Array<number>(8).fill(0), ...Array<number>(4).fill(0.999)];
  /** That match with a chosen roll. `trust` sets how likely the pair is to work together. */
  const run = (o: { z?: number; roll?: Partial<NightRoll> | null; match?: Partial<MatchBooking>; trust?: 'sure' | 'shaky'; floats?: number[] } = {}) => {
    const [a, b] = main.match.wrestlers, k = pairKey(a, b);
    const v = o.trust === 'shaky' ? { ego: 95, affinity: 5, memory: 0.05 } : { ego: 0, affinity: 100, memory: 1 };
    const frozen = {
      ...main.frozen,
      wrestlers: { ...main.frozen.wrestlers, [a]: { ...main.frozen.wrestlers[a]!, ego: v.ego }, [b]: { ...main.frozen.wrestlers[b]!, ego: v.ego } },
      relationships: new Map(main.frozen.relationships).set(k, { ...main.frozen.relationships.get(k)!, affinity: { a: v.affinity, b: v.affinity }, coopMemory: { a: v.memory, b: v.memory } }),
    } as FrozenWeek;
    const { roll: _roll, ...rest } = main; void _roll;
    return resolveMatchModel({
      ...rest, compare: true, frozen, match: { id: 'M', wrestlers: [a, b], plannedWinner: a, finish: 'clean', minutes: 20, ...o.match },
      ...(o.roll === null ? {} : { roll: { ...plain, ...o.roll } }),
      rng: new ScriptedRng({ normals: [o.z ?? 0, 0, 0] }), aiRng: new ScriptedRng({ floats: o.floats ?? allWork }),
    });
  };
  /** The smallest roll at which the match turns the given way. */
  const edge = (way: 1 | -1, o: Parameters<typeof run>[0]): number => { let z = 0; while (run({ ...o, z }).night!.turn !== way) { z += way * 0.01; if (Math.abs(z) > 20) throw new Error('it never turned'); } return z; };

  it('hands the tick’s facts to the resolver', () => {
    for (const x of seen) {
      expect(x.roll).toBeDefined();
      expect(x.roll!.occupancy).toBeGreaterThanOrEqual(0);
      expect(x.roll!.left !== undefined).toBe(x.indexFromOpener === x.matchCount - 1);
    }
  });

  it('lets a good roll run long and rate high, and a bad one the reverse', () => {
    const good = run({ z: 2 }), even = run(), poor = run({ z: -2 });
    expect([good.minutes, even.minutes, poor.minutes]).toEqual([nightMinutes(20, 2, plain), 20, nightMinutes(20, -2, plain)]);
    expect(good.starsRaw!).toBeGreaterThan(even.starsRaw!);
    expect(poor.starsRaw!).toBeLessThan(even.starsRaw!);
    const hot = run({ z: 2, roll: { against: true } });
    expect(hot.minutes).toBeLessThan(20);
    expect(hot.starsRaw).toBe(good.starsRaw);
  });

  it('widens the swing for No DQ and cage, and averages the same', () => {
    const spread = (stip?: 'nodq' | 'cage') => run({ z: 1, match: stip ? { stip } : {} }).mOut! / run({ z: 0, match: stip ? { stip } : {} }).mOut!;
    expect(spread('cage')).toBeGreaterThan(spread());
    expect(spread('nodq')).toBeCloseTo(spread('cage'), 10);
  });

  it('cuts the main event when the card runs long, and it rates lower', () => {
    const cut = run({ roll: { left: 13 } }), whole = run({ roll: { left: 40 } });
    expect([cut.minutes, whole.minutes]).toEqual([13, 20]);
    expect(cut.starsRaw!).toBeLessThan(whole.starsRaw!);
    expect(cut.night!.cause).toBe('cut');
    expect(whole.night!.cause).toBeUndefined();
  });

  it('says the card cut the main event whenever that is why it ran 6 or more minutes short, even one that would have run long', () => {
    expect(nightMinutes(20, 2, plain)).toBeGreaterThanOrEqual(26);
    expect(run({ z: 2, roll: { left: 6 } })).toMatchObject({ minutes: 10, night: { cause: 'cut' } });
    let cuts = 0, own = 0;
    for (let z = -3; z <= 3; z += 0.1) for (const left of [5, 9, 12, 14]) for (const against of [false, true]) {
      const cut = run({ z, roll: { left, against } }), whole = run({ z, roll: { left: 99, against } });
      if (cut.minutes > 20 - NIGHT.SURPRISE_MINUTES) continue;
      const card = whole.minutes > 20 - NIGHT.SURPRISE_MINUTES;
      expect(cut.night!.cause === 'cut', `${z.toFixed(1)}/${left}/${against}`).toBe(card);
      if (card) cuts++; else own++;
    }
    expect(Math.min(cuts, own)).toBeGreaterThan(20);
  });

  it('tells the page the length a cut main event was judged at', () => {
    expect(run({ roll: { left: 13 } }).judged).toBe(13);
    expect(run({ roll: { left: 40 } })).not.toHaveProperty('judged');
    expect(run({ match: { finish: 'draw' }, roll: { left: 5 } })).not.toHaveProperty('judged');
  });

  it('measures a roll or a cut against the same bout with just that factor removed', () => {
    const plain = run(), lucky = run({ z: 3 }), short = run({ roll: { left: 5 } });
    const difference = (other: typeof plain) => Math.round(100 * (other.starsRaw! - plain.starsRaw!));
    expect(lucky.effects?.luck).toBe(difference(lucky));
    expect(short.effects?.cut).toBe(difference(short));
    expect(plain.effects?.luck).toBeUndefined();
    expect(plain.effects?.cut).toBeUndefined();
  });

  it('does not cut a time-limit draw', () => {
    const r = run({ match: { finish: 'draw' }, roll: { left: 5 } });
    expect(r.minutes).toBe(20);
    expect(r.starsRaw).toBe(run({ match: { finish: 'draw' }, roll: { left: 40 } }).starsRaw);
    expect(r.night!.cause).not.toBe('cut');
  });

  it('names a cause only when the match would not have surprised without it', () => {
    // Booked for 10, a match can't run 6 minutes off, so only the stars can surprise.
    const match = { minutes: 10 };
    const full = { trust: 'sure', match, roll: { occupancy: 1 } } as const, z = edge(1, full);
    expect(run({ ...full, z }).night).toMatchObject({ turn: 1, cause: 'full' });
    expect(run({ ...full, z: 8 }).night!.turn).toBe(1);
    expect(run({ ...full, z: 8 }).night).not.toHaveProperty('cause');
    const thin = { trust: 'sure', match, roll: { occupancy: 0.2 } } as const;
    expect(run({ ...thin, z: edge(-1, thin) }).night).toMatchObject({ turn: -1, cause: 'thin' });
    const after = { trust: 'sure', match, roll: { afterHot: true } } as const;
    expect(run({ ...after, z: edge(-1, after) }).night).toMatchObject({ turn: -1, cause: 'after' });
  });

  it('names the house for a long match that only it made long', () => {
    // The smallest roll that takes a booking of 20 to 6 minutes over with the push. Without the push it falls short.
    const full = { trust: 'sure', roll: { occupancy: 1 } } as const;
    let z = 0;
    while (run({ ...full, z }).minutes < 20 + NIGHT.SURPRISE_MINUTES) z += 0.01;
    const long = run({ ...full, z });
    expect(run({ trust: 'sure', z }).minutes).toBeLessThan(20 + NIGHT.SURPRISE_MINUTES);
    expect(long.minutes - 20).toBeGreaterThanOrEqual(NIGHT.SURPRISE_MINUTES);
    expect(long.night!.cause).toBe('full');
  });

  it('names the pair’s work when a shaky pair clicks or a sure one falls out', () => {
    const shaky = { trust: 'shaky' } as const, up = edge(1, shaky);
    expect(run({ ...shaky, z: up }).night).toMatchObject({ turn: 1, cause: 'together' });
    // Both compete through the middle of the match, and hold the finish.
    const apart = { trust: 'sure', floats: [0.99999999, 0.99999999, 0.99999999, 0.99999999, 0.99999999, 0.99999999, 0, 0, ...Array<number>(4).fill(0.999)] } as const;
    const down = { ...apart, floats: [...apart.floats] }, z = run({ ...down }).night!.turn === -1 ? 0 : edge(-1, down);
    expect(run({ ...down, z }).night).toMatchObject({ turn: -1, cause: 'apart' });
  });

  it('says nothing about a broken finish, which still runs its rolled length', () => {
    const broken = run({ z: 2, floats: [0, 0, 0, 0, 0, 0, 0.99999999, 0, ...Array<number>(4).fill(0.999)], trust: 'shaky' });
    expect(broken.finish).toBe('no_contest');
    expect(broken).not.toHaveProperty('night');
    expect(broken.minutes).toBe(nightMinutes(20, 2, plain));
  });

  it('draws three normals with the rules and without', () => {
    const count = (roll: Partial<NightRoll> | null) => {
      const rng = new ScriptedRng({ normals: [0.5, 0.5, 0.5] });
      const { roll: _roll, ...rest } = main; void _roll;
      resolveMatchModel({ ...rest, ...(roll === null ? {} : { roll: plain }), rng, aiRng: new ScriptedRng({ floats: allWork }) });
      expect(() => rng.normal()).toThrow();
    };
    count({}); count(null);
  });
});

describe('the causes kept for the paper (I481)', () => {
  it('can still measure a settled rematch when the town withholds its whole draw', () => {
    let checked = 0;
    tick(draft(true), { constants: c, hooks: { ...DEFAULT_HOOKS, attendance(x) {
      const draw = (settled: number) => attendanceModel({ ...x, compare: null, rng: new ScriptedRng({ normals: [0] }),
        frozen: { ...x.frozen, relationships: new Map([...x.frozen.relationships].map(([key, r]) => [key, { ...r, settled }])) } });
      const full = draw(0), spent = draw(1);
      expect(spent.attendance).toBe(0);
      expect(spent.effects?.settled).toBe(-full.attendance);
      checked++;
      return DEFAULT_HOOKS.attendance(x);
    } } });
    expect(checked).toBeGreaterThan(0);
  });

  it('uses the actual visit, rerates the same work and draws no extra numbers', () => {
    const world = draft(true), r = tick(world, { constants: c, hooks: DEFAULT_HOOKS });
    expect(r.causes).toHaveLength(r.summary.nights.length);
    expect(r.causes.every(n => n.house.price === undefined)).toBe(true);
    expect(r.causes.flatMap(n => n.ratings).some(m => m.luck !== undefined)).toBe(true);
    expect(r.world).not.toHaveProperty('causes');
    const copy = tick(world, { constants: c, hooks: {
      ...DEFAULT_HOOKS,
      attendance: x => DEFAULT_HOOKS.attendance({ ...x, compare: undefined } as typeof x),
      resolveMatch: x => DEFAULT_HOOKS.resolveMatch({ ...x, compare: undefined } as typeof x),
    } });
    expect(r.world.rng).toEqual(copy.world.rng);
    expect(r.events).toEqual(copy.events);
    expect(r.summary).toEqual(copy.summary);
    expect(worldHash(r.world)).toBe(worldHash(copy.world));
  });
});

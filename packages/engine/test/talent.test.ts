/**
 * Step 10 (brief §6): talent flow (spec §9). Arrivals, the unsigned window,
 * signing, off-map departures, retirements, releases and roster shortages.
 */
import { describe, expect, it } from 'vitest';
import { constantsHash, type Constants } from '@payoff/constants';
import {
  DEFAULT_HOOKS,
  ENGINE_VERSION,
  FIXED_OWNER,
  RULESET_VERSION,
  STANDARD_SCENARIO,
  ageAt,
  drawArrivals,
  generateProspect,
  generateWorld,
  openStreams,
  seedStreams,
  tick,
  type SimEvent,
  type SimHooks,
  type TickResult,
  type World,
} from '../src';
import { C, WRESTLERS, fixtureWorld, hooks, type FixtureProspect } from './fixtures/territory';

const ofType = (events: readonly SimEvent[], type: SimEvent['type']) => events.filter((e) => e.type === type);
const run = (w: World, h: SimHooks = hooks(), c: Constants = C): TickResult => tick(w, { constants: c, hooks: h });
const gen = (seed: number): World => generateWorld({ seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(C) }, C);

const prospect = (n: number, arrivedWeek: number, source: 'school' | 'other' = 'school'): FixtureProspect => {
  const rng = openStreams(seedStreams(1000 + n)).talent;
  const p = generateProspect({ id: `P${n}`, name: `Prospect ${n}`, source, week: arrivedWeek }, rng);
  return { character: p.character, wrestler: { ...p.wrestler, alignment: n % 2 ? 'face' : 'heel' }, arrivedWeek };
};

describe('arrivals (spec §9)', () => {
  it('school graduates arrive at about 0.30 a week and "other" recruits at about 0.10', () => {
    const rng = openStreams(seedStreams(7)).talent;
    let school = 0, other = 0;
    const weeks = 20_000;
    for (let k = 0; k < weeks; k++) { const a = drawArrivals(C, rng); school += a.school; other += a.other; }
    expect(school / weeks).toBeGreaterThan(0.28);
    expect(school / weeks).toBeLessThan(0.32);
    expect(other / weeks).toBeGreaterThan(0.09);
    expect(other / weeks).toBeLessThan(0.11);
  });

  it('a prospect enters as a rookie: §2.2 age by source, Star Power 0, Do Business ≈ 70, no recent nights, in the pool', () => {
    const rng = openStreams(seedStreams(3)).talent;
    let booms = 0;
    for (let k = 0; k < 600; k++) {
      const source = k % 2 ? 'other' : 'school';
      const p = generateProspect({ id: `X${k}`, name: `X ${k}`, source, week: 100 }, rng);
      const age = ageAt(p.character, 100);
      if (source === 'school') { expect(age).toBeGreaterThanOrEqual(17.99); expect(age).toBeLessThanOrEqual(24.01); }
      else { expect(age).toBeGreaterThanOrEqual(19.99); expect(age).toBeLessThanOrEqual(30.01); if (p.character.boom) booms++; }
      expect(Math.abs(p.wrestler.doBusiness - 70)).toBeLessThan(30); // 70 + N(0, 5) (§2.3)
      expect(p.wrestler).toMatchObject({ status: 'prospect', starPower: 0, refusalPrecedent: 0, careerMatches: 0, recentNights: [0, 0, 0, 0], weeksUnbooked: 0 });
    }
    expect(booms / 300).toBeGreaterThan(0.08);
    expect(booms / 300).toBeLessThan(0.22);
  });

  it('arrivals join the pool with a debut alignment, unique names and new IDs', () => {
    let w = gen(11);
    const arrivals: SimEvent[] = [];
    for (let k = 0; k < 52; k++) { const r = run(w, DEFAULT_HOOKS); arrivals.push(...ofType(r.events, 'arrival')); w = r.world; }
    expect(arrivals.length).toBeGreaterThan(10);
    const names = [...Object.values(w.characters).map((ch) => ch.name), ...w.pastProspects.map((p) => p.character.name)];
    expect(new Set(names).size).toBe(names.length);
    for (const e of arrivals) expect(['face', 'heel']).toContain(e.payload.alignment);
    expect(w.nextCharacterSeq).toBeGreaterThan(gen(11).nextCharacterSeq + arrivals.length - 1);
  });
});

describe('the unsigned window and signing (spec §9, §7.1)', () => {
  it('an unsigned prospect leaves at the start of his ninth week, archived out of the live maps, estimates forgotten', () => {
    const w = fixtureWorld({ pool: [prospect(1, 15), prospect(2, 16)] }); // week 23 runs next: 23 − 15 = 8 → expires; 16 stays
    const r = run(w, { ...hooks(), ownerDecisions: FIXED_OWNER });
    expect(ofType(r.events, 'unsigned_expiry').map((e) => e.payload.wrestlerId)).toEqual(['P1']);
    expect(r.world.talentPool.map((e) => e.id)).toEqual(['P2']);
    expect(r.world.wrestlers.P1).toBeUndefined();
    expect(r.world.characters.P1).toBeUndefined();
    expect(r.world.pastProspects.at(-1)).toMatchObject({ arrivedWeek: 15, leftWeek: 23, wrestler: { id: 'P1', status: 'unsigned' } });
    expect(Object.keys(r.world.estimates).some((k) => k.includes('|P1|'))).toBe(false);
    expect(Object.keys(r.world.estimates).some((k) => k.includes('|P2|'))).toBe(true); // the owner sized P2 up
  });

  it('a hire joins the roster at once: active, relationships with every employee, bookable that week', () => {
    const w = fixtureWorld({ wrestlers: WRESTLERS.slice(0, 11), pool: [prospect(3, 20)] });
    const owner: SimHooks['ownerDecisions'] = ({ view }) => ({ ticketPrice: view.ticketPrice, release: null, hire: view.calendar.week === 23 ? 'P3' : null });
    const r = run(w, { ...hooks(), ownerDecisions: owner });
    expect(ofType(r.events, 'hire')[0]!.payload.wrestlerId).toBe('P3');
    expect(r.world.promotion!.roster).toContain('P3');
    expect(r.world.wrestlers.P3!.status).toBe('active');
    expect(r.world.talentPool).toEqual([]);
    const employees = [...WRESTLERS.slice(0, 11).map((x) => x.id), 'S-OWN', 'S-BKR', 'S-ANN'];
    const missing = employees.filter((id) => !r.world.relationships.some((rel) => (rel.a === 'P3' && rel.b === id) || (rel.b === 'P3' && rel.a === id)));
    expect(missing).toEqual([]);
    expect(r.summary.cards.loop.matches.some((m) => m.wrestlers.includes('P3'))).toBe(true); // 12 wrestlers: he fills the card
  });

  it('the real owner signs prospects when the roster is short and the books allow it', () => {
    let w = gen(12);
    let hires = 0;
    for (let k = 0; k < 520 && w.status === 'running'; k++) { const r = run(w, DEFAULT_HOOKS); hires += ofType(r.events, 'hire').length; w = r.world; }
    expect(hires).toBeGreaterThan(5);
    expect(w.promotion!.roster.filter((id) => w.wrestlers[id]!.status === 'active').length).toBeGreaterThanOrEqual(8);
  });
});

describe('off-map departures (spec §9)', () => {
  const always = { ...C, DEPART_BASE: 1 } as Constants;

  it('rolled at the end of the week, effective at the start of the next, logged apart from retirement', () => {
    const r1 = run(fixtureWorld(), hooks(), always);
    expect(ofType(r1.events, 'departure')).toEqual([]);
    const pending = r1.world.promotion!.roster.filter((id) => r1.world.wrestlers[id]!.pendingDeparture);
    expect(pending.length).toBe(r1.world.promotion!.roster.length);
    const r2 = run(r1.world, { ...hooks(), bookCards: () => ({ loop: { id: 'C24-L', kind: 'loop', matches: [] } }) }, C);
    expect(ofType(r2.events, 'departure').map((e) => e.participants[0]).sort()).toEqual(pending.sort());
    expect(r2.world.promotion!.roster).toEqual([]);
    for (const id of pending) expect(r2.world.wrestlers[id]!.status).toBe('departed');
  });

  it('retirement wins over a departure in the same week', () => {
    const wr = WRESTLERS.map((x, i) => (i === 0 ? { ...x, pendingRetirement: true, pendingDeparture: true } : x));
    const r = run(fixtureWorld({ wrestlers: wr }));
    expect(ofType(r.events, 'retirement').map((e) => e.participants[0])).toEqual([WRESTLERS[0]!.id]);
    expect(ofType(r.events, 'departure')).toEqual([]);
  });

  it('the unbooked streak counts weeks on neither card; suspension weeks neither count nor reset it', () => {
    const wr = WRESTLERS.map((x) => (x.id === 'W07' ? { ...x, weeksUnbooked: 2 } : x.id === 'W14' ? { ...x, status: 'suspended' as const, suspendedWeeksLeft: 1, weeksUnbooked: 2 } : x));
    const five: SimHooks['bookCards'] = (input) => hooks().bookCards({ ...input, view: { ...input.view, roster: input.view.roster.filter((r) => r.id !== 'W07') } });
    const r = run(fixtureWorld({ wrestlers: wr }), { ...hooks(), bookCards: five });
    expect(r.world.wrestlers.W07!.weeksUnbooked).toBe(3);
    expect(r.world.wrestlers.W14!.weeksUnbooked).toBe(2);
    expect(r.world.wrestlers.W01!.weeksUnbooked).toBe(0);
  });
});

describe('roster shortage (brief §6 step 10, O4)', () => {
  it('with fewer than 8 available the booker books what it can; the short card is legal and logged', () => {
    const r = run(fixtureWorld({ wrestlers: WRESTLERS.slice(0, 6) }), DEFAULT_HOOKS);
    expect(r.summary.cards.loop.matches.length).toBe(3);
    expect(ofType(r.events, 'roster_shortage')).toHaveLength(1);
    expect(ofType(r.events, 'show')).toHaveLength(5);
  });

  it('with nobody to book, the week\'s shows are cancelled: no gate and no show costs', () => {
    const r = run(fixtureWorld({ wrestlers: WRESTLERS.slice(0, 1) }), DEFAULT_HOOKS);
    expect(ofType(r.events, 'show_cancelled')).toHaveLength(5);
    expect(r.ledger.filter((e) => ['gate', 'rent', 'travel', 'production', 'payoff'].includes(e.account))).toEqual([]);
    expect(r.ledger.some((e) => e.account === 'retainer')).toBe(true);
  });

  it('a booker who books short with a full roster is still an error', () => {
    const short: SimHooks['bookCards'] = (input) => { const wc = hooks().bookCards(input); return { ...wc, loop: { ...wc.loop, matches: wc.loop.matches.slice(0, 3) } }; };
    expect(() => run(fixtureWorld(), { ...hooks(), bookCards: short })).toThrow(/below the minimum at booking/);
  });
});

describe('thirty years with talent flow', () => {
  it('a generated world keeps a bookable roster for 15 years on the real AI', () => {
    let w = gen(21);
    let shortWeeks = 0, departures = 0, retirements = 0;
    for (let k = 0; k < 15 * 52; k++) {
      const r = run(w, DEFAULT_HOOKS);
      if (ofType(r.events, 'roster_shortage').length) shortWeeks++;
      departures += ofType(r.events, 'departure').length;
      retirements += ofType(r.events, 'retirement').length;
      w = r.world;
    }
    expect(w.status).toBe('running');
    expect(shortWeeks).toBe(0);
    expect(departures + retirements).toBeGreaterThan(5);
    expect(Object.keys(w.estimates).length).toBeLessThan(600); // estimates of people who left are forgotten
  });
});

/**
 * A payoff settles something (D187): what a blowoff settles, what its cost is as it fades, what reopens the pair, and the
 * tick's record under the rules.
 */
import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import {
  DEFAULT_HOOKS, ENGINE_VERSION, RULESET_VERSION, SETTLED_COST, SETTLED_WEEKS, STANDARD_SCENARIO,
  bookingReasons, boutDrawEstimate, generateWorld, greedyBooker, openStreams, pairKey, reopened, returnReason, settledCost, settledValue, settlementExpired, settlementOf, startRoadToDecember, startThreeSaturdays, syntheticBookerView, tick, withSettledMemory,
  type BookerView, type SettledRules, type SimEvent, type World,
} from '../src';

const C = loadPinnedConstants();
const id = (seed: number) => ({ seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(C) });
const RULES: SettledRules = { version: 1 };
const never = () => undefined;

describe('what a blowoff settles', () => {
  it('a clean winner settles it; anything disputed settles nothing', () => {
    expect(settlementOf(10, 'clean', 'A', 'A')).toEqual({ week: 10, winner: 'A', holder: 'A' });
    for (const f of ['dirty', 'dq', 'draw', 'no_contest']) expect(settlementOf(10, f, 'A', null)).toBeNull();
    expect(settlementOf(10, 'clean', null, null)).toBeNull();
  });
});

describe('the cost (settledCost)', () => {
  const s = settlementOf(10, 'clean', 'A', null)!;
  it('starts at SETTLED_COST the week after and fades evenly to nothing over SETTLED_WEEKS', () => {
    expect(settledCost(s, 11, RULES, ['A', 'B'], never, null)).toBeCloseTo(SETTLED_COST);
    const mid = settledCost(s, 10 + 1 + SETTLED_WEEKS / 2, RULES, ['A', 'B'], never, null);
    expect(mid).toBeCloseTo(SETTLED_COST / 2);
    expect(settledCost(s, 10 + SETTLED_WEEKS, RULES, ['A', 'B'], never, null)).toBe(0);
    expect(settlementExpired(s, 10 + SETTLED_WEEKS, RULES)).toBe(true);
    expect(settledCost(undefined, 11, RULES, ['A', 'B'], never, null)).toBe(0);
  });
  it('the rules may tune the cost and span (for sim settled\'s arms)', () => {
    expect(settledCost(s, 11, { version: 1, cost: 0.3, weeks: 4 }, ['A', 'B'], never, null)).toBeCloseTo(0.3);
    expect(settledCost(s, 14, { version: 1, cost: 0.3, weeks: 4 }, ['A', 'B'], never, null)).toBe(0);
  });
});

describe('what reopens a settled pair', () => {
  const s = settlementOf(10, 'clean', 'A', 'A')!;
  it('a turn since reopens it; one before the blowoff doesn\'t', () => {
    expect(reopened(s, ['A', 'B'], (id) => (id === 'B' ? 12 : undefined), 'A')).toBe('turn');
    expect(reopened(s, ['A', 'B'], (id) => (id === 'B' ? 8 : undefined), 'A')).toBeNull();
    expect(settledCost(s, 13, RULES, ['A', 'B'], (id) => (id === 'B' ? 12 : undefined), 'A')).toBe(0);
  });
  it('a championship that changed hands to one of them reopens it; the same champion, or another, doesn\'t', () => {
    expect(reopened(s, ['A', 'B'], never, 'B')).toBe('title');
    expect(reopened(s, ['A', 'B'], never, 'A')).toBeNull();
    expect(reopened(s, ['A', 'B'], never, 'C')).toBeNull();
    expect(reopened(s, ['A', 'B'], never, null)).toBeNull();
    const vacant = settlementOf(10, 'clean', 'A', null)!;
    expect(reopened(vacant, ['A', 'B'], never, 'A')).toBe('title');
  });
});

describe('the tick under the settled rules', () => {
  const play = (world: World, weeks: number) => {
    const events: SimEvent[] = [];
    for (let k = 0; k < weeks; k++) { const r = tick(world, { constants: C, hooks: DEFAULT_HOOKS }); events.push(...r.events); world = r.world; }
    return { world, events };
  };
  it('a clean blowoff is settled on the pair; without the rules nothing is', () => {
    const on = play(withSettledMemory(generateWorld(id(1), C)), 20);
    expect(on.world.settledMemory).toEqual({ version: 1 });
    const settled = on.world.relationships.filter((r) => r.settled);
    expect(settled.length).toBeGreaterThan(0);
    for (const r of settled) expect([r.a, r.b]).toContain(r.settled!.winner);
    const off = play(generateWorld(id(1), C), 20);
    expect(off.world.relationships.some((r) => r.settled)).toBe(false);
  });
  it('changes nothing until a blowoff settles a pair', () => {
    const on = play(withSettledMemory(generateWorld(id(2), C)), 30);
    const off = play(generateWorld(id(2), C), 30);
    const first = (es: SimEvent[]) => es.find((e) => e.type === 'blowoff')!.week;
    const upTo = (es: SimEvent[], wk: number) => es.filter((e) => e.week <= wk).map((e) => [e.type, e.week, e.participants.join()]);
    const wk = first(off.events);
    expect(first(on.events)).toBe(wk);
    expect(upTo(on.events, wk)).toEqual(upTo(off.events, wk));
  });  it('a start takes the rules on, or with their tuning, which a rebuild carries from the save (backlog 67)', () => {
    expect(startThreeSaturdays(id(3), C, { settledMemory: true }).world.settledMemory).toEqual({ version: 1 });
    const tune = { cost: 0.3, weeks: 13, booker: false as const };
    expect(startThreeSaturdays(id(3), C, { settledMemory: tune }).world.settledMemory).toEqual({ version: 1, ...tune });
    expect(startRoadToDecember(id(3), C, { settledMemory: { weeks: 8 } }).world.settledMemory).toEqual({ version: 1, weeks: 8 });
    expect(startThreeSaturdays(id(3), C, {}).world.settledMemory).toBeUndefined();
  });
});

describe('the crowd and the booker under the settled rules', () => {
  const base = syntheticBookerView({ week: 10, roster: [['face', 60, 60, 60], ['heel', 55, 60, 60], ['face', 30, 60, 50], ['heel', 25, 60, 50]] });
  const top = pairKey('W10', 'W11');
  const settledView = (cost: number): BookerView => ({ ...base, settledMemory: true, pairs: new Map([...base.pairs].map(([k, p]) => [k, k === top ? { ...p, settledCost: cost } : p])) });
  it('the booker\'s forecast of a settled rematch\'s draw takes the share off', () => {
    const before = boutDrawEstimate(base, ['W10', 'W11'], 'main', 1, C);
    expect(boutDrawEstimate(settledView(0.5), ['W10', 'W11'], 'main', 1, C)).toBeCloseTo(before * 0.5);
    expect(settledValue(10, 0.5)).toBe(5);
    expect(settledValue(10, undefined)).toBe(10);
  });
  it('only reports a pair beaten out because of the settlement, without putting the explanation in a save', () => {
    const card = (v: BookerView) => greedyBooker(v, C, openStreams(generateWorld(id(1), C).rng).ai).loop;
    const lost = card(settledView(0.9));
    expect(bookingReasons(lost).skipped).toEqual([['W10', 'W11']]);
    expect(bookingReasons(card(settledView(0.001))).skipped).toEqual([]);
    expect(bookingReasons(card(base)).skipped).toEqual([]);
    expect(bookingReasons(JSON.parse(JSON.stringify(lost))).skipped).toEqual([]);
  });
  it('a settled top pair loses the main event to the next pairing', () => {
    const main = (v: BookerView) => greedyBooker(v, C, openStreams(generateWorld({ seed: 1, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(C) }, C).rng).ai).loop.matches.at(-1)!.wrestlers;
    expect([...main(base)].sort()).toEqual(['W10', 'W11']);
    expect([...main(settledView(0.9))].sort()).not.toEqual(['W10', 'W11']);
  });
});

describe('what brought the pair back', () => {
  const s = { week: 4, winner: 'A', holder: null };
  const pair = { a: 'A', b: 'B', settled: s };
  const title = { holder: 'B', won: 6 };
  it('names the turn before the title and never invents one for an ordinary return', () => {
    expect(returnReason(pair, 7, RULES, id => id === 'A' ? 5 : undefined, title)).toMatchObject({ kind: 'turn', who: 'A', winner: 'A', week: 4 });
    expect(returnReason(pair, 7, RULES, never, title)).toMatchObject({ kind: 'title', who: 'B' });
    expect(returnReason(pair, 7, RULES, never)).toMatchObject({ kind: 'settled' });
    expect(returnReason(pair, 30, RULES, never, title)).toBeNull();
    expect(returnReason(pair, 7, undefined, never, title)).toBeNull();
  });
  it('needs both a clean payoff and a later disputed payoff in the record', () => {
    const clean = { week: 4, blowoff: true, finish: 'clean', winner: 'A' };
    const dispute = { week: 6, blowoff: true, finish: 'draw', winner: null };
    const reason = (meetings: (typeof clean | typeof dispute)[]) =>
      returnReason({ a: 'A', b: 'B', meetings }, 7, RULES, never);
    expect(reason([clean, dispute])).toMatchObject({ kind: 'dispute', week: 4, winner: 'A', finish: 'draw' });
    expect(reason([dispute])).toBeNull();
    expect(reason([clean, { ...dispute, blowoff: false }])).toBeNull();
  });
});

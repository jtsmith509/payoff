/**
 * A town remembers a feud (D182 release 2): a pair's towns, what a repeat costs, what resets it, the booker's routes
 * under the rules, and the tick's record.
 */
import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import {
  DEFAULT_HOOKS, ENGINE_VERSION, REPEAT_BEAT, RULESET_VERSION, STANDARD_SCENARIO, TOWN_MEMORY_WEEKS,
  beatKind, generateWorld, pickRoute, routeBeats, routeLead, syntheticBookerView, tick, townWeek, withTownMemory, wouldSee,
  type BookerView, type RouteWeek, type SimEvent, type TownBeat, type TownNight, type World,
} from '../src';

const C = loadPinnedConstants();
const night = (townId: string, winner: string | null, finish: TownNight['finish'], o: Partial<TownNight> = {}): TownNight =>
  ({ townId, winner, finish, blowoff: false, featured: true, ...o });

describe('a beat', () => {
  it('is a winner and a kind: a dirty win and a DQ are one escape, a draw no beat', () => {
    expect(beatKind('clean')).toBe('clean');
    expect(beatKind('dirty')).toBe('escape');
    expect(beatKind('dq')).toBe('escape');
    expect(beatKind('draw')).toBeNull();
    expect(beatKind('no_contest')).toBeNull();
  });
});

describe('a pair\'s towns (townWeek)', () => {
  it('a town that sees the same beat again counts it, more each visit in a row', () => {
    const w1 = townWeek(undefined, [night('T1', 'A', 'dirty')], [], 10);
    expect(w1).toMatchObject({ repeats: 0, seen: [] });
    const w2 = townWeek(w1.towns, [night('T1', 'A', 'dq')], [], 11);
    expect(w2.repeats).toBe(1);
    expect(w2.seen).toEqual([{ townId: 'T1', week: 11, winner: 'A', kind: 'escape', count: 2 }]);
    const w3 = townWeek(w2.towns, [night('T1', 'A', 'dirty')], [], 12);
    expect(w3.repeats).toBe(2);
  });
  it('a different result starts again; a draw clears the town', () => {
    const w1 = townWeek(undefined, [night('T1', 'A', 'dirty'), night('T2', 'A', 'clean')], [], 10);
    const w2 = townWeek(w1.towns, [night('T1', 'A', 'clean'), night('T2', 'B', 'clean')], [], 11);
    expect(w2.repeats).toBe(0);
    expect(w2.towns.map((t) => [t.townId, t.winner, t.kind, t.count])).toEqual([['T1', 'A', 'clean', 1], ['T2', 'B', 'clean', 1]]);
    const w3 = townWeek(w2.towns, [night('T1', null, 'draw')], [], 12);
    expect(w3.towns.map((t) => t.townId)).toEqual(['T2']);
  });
  it('each town counts its own visit: the loop\'s five towns seeing it again is five repeats', () => {
    const towns = ['T1', 'T2', 'T3', 'T4', 'T5'];
    const w1 = townWeek(undefined, towns.map((t) => night(t, 'A', 'dirty')), [], 10);
    expect(townWeek(w1.towns, towns.map((t) => night(t, 'A', 'dq')), [], 11).repeats).toBe(5);
    // Twice in a town in one week: the visit is the town's last night.
    expect(townWeek(w1.towns, [night('T1', 'B', 'clean'), night('T1', 'A', 'dirty')], [], 11).repeats).toBe(1);
  });
  it('a promo in a town resets it; a blowoff costs nothing and every town forgets', () => {
    const w1 = townWeek(undefined, [night('T1', 'A', 'dirty'), night('T2', 'A', 'dirty')], [], 10);
    const w2 = townWeek(w1.towns, [night('T1', 'A', 'dirty'), night('T2', 'A', 'dirty')], ['T1'], 11);
    expect(w2.seen.map((t) => t.townId)).toEqual(['T2']);
    const off = townWeek(w2.towns, [night('T1', 'A', 'dirty'), night('T2', 'B', 'clean', { blowoff: true })], [], 12);
    expect(off).toEqual({ towns: [], repeats: 0, seen: [] });
  });
  it(`only a main event or a semi-main is remembered, and a town forgets after ${TOWN_MEMORY_WEEKS} weeks`, () => {
    const w1 = townWeek(undefined, [night('T1', 'A', 'clean')], [], 10);
    const under = townWeek(w1.towns, [night('T1', 'B', 'clean', { featured: false })], [], 11);
    expect(under.towns).toEqual(w1.towns);
    expect(townWeek(under.towns, [night('T1', 'A', 'clean')], [], 12).repeats).toBe(1);
    expect(townWeek(w1.towns, [night('T1', 'A', 'clean')], [], 10 + TOWN_MEMORY_WEEKS).repeats).toBe(1);
    expect(townWeek(w1.towns, [night('T1', 'A', 'clean')], [], 11 + TOWN_MEMORY_WEEKS).repeats).toBe(0);
  });
});

describe('what a town would see (wouldSee)', () => {
  const rel: { townBeats: TownBeat[] } = { townBeats: [{ townId: 'T1', week: 10, winner: 'A', kind: 'escape', count: 2 }] };
  it('counts the run the bout would extend, and 1 for anything new', () => {
    expect(wouldSee(rel, 'T1', 'A', 'dq', 11)).toBe(3);
    expect(wouldSee(rel, 'T1', 'A', 'clean', 11)).toBe(1);
    expect(wouldSee(rel, 'T1', 'B', 'dirty', 11)).toBe(1);
    expect(wouldSee(rel, 'T2', 'A', 'dirty', 11)).toBe(1);
    expect(wouldSee(rel, 'T1', 'A', 'dirty', 11 + TOWN_MEMORY_WEEKS)).toBe(1);
    expect(wouldSee(undefined, 'T1', 'A', 'dirty', 11)).toBe(1);
  });
});

describe('the booker\'s routes under the town rules', () => {
  const base = syntheticBookerView({
    week: 10,
    roster: [['face', 60, 60, 50], ['heel', 55, 60, 50], ['face', 50, 60, 50], ['face', 20, 60, 70], ['heel', 15, 60, 62], ['heel', 13, 60, 66], ['heel', 5, 60, 40], ['face', 4, 60, 45]],
  });
  const towns: BookerView = { ...base, townMemory: true };
  const weeks: RouteWeek[] = [...Array.from({ length: 6 }, (_, k) => ({ week: 10 + k, kind: 'loop' as const, blowoff: false })), { week: 16, kind: 'big', blowoff: true }];
  const run = (v: BookerView) => {
    const pick = pickRoute(v, 'W13', 'W14', 7);
    const beats = routeBeats(v, 'W13', 'W14', 'escape', routeLead(v, 'W13', 'W14', 'escape', pick), weeks, C);
    let best = 1, n = 1;
    for (let k = 1; k < beats.length - 1; k++) {
      n = beats[k]!.winner === beats[k - 1]!.winner && beatKind(beats[k]!.finish) === beatKind(beats[k - 1]!.finish) ? n + 1 : 1;
      best = Math.max(best, n);
    }
    return { beats, best };
  };
  it('the escape route still escapes, and ends clean', () => {
    const { beats } = run(towns);
    expect(beats.slice(0, -1).filter((x) => x.winner === 'W14' && x.finish !== 'clean').length).toBeGreaterThanOrEqual(3);
    expect(beats.at(-1)).toMatchObject({ winner: 'W13', finish: 'clean' });
  });
  it('the towns never see the same escape more than three weeks running, and fewer than without the rules', () => {
    expect(run(towns).best).toBeLessThanOrEqual(3);
    expect(run(towns).best).toBeLessThanOrEqual(run(base).best);
  });
});

describe('the tick under the town rules', () => {
  const id = (seed: number) => ({ seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(C) });
  const play = (world: World, weeks: number) => {
    const events: SimEvent[] = [];
    for (let k = 0; k < weeks; k++) { const r = tick(world, { constants: C, hooks: DEFAULT_HOOKS }); events.push(...r.events); world = r.world; }
    return { world, events };
  };
  it('records the pairs\' towns and charges a repeat its heat', () => {
    let found: Record<string, unknown> | null = null;
    for (let seed = 1; seed <= 12 && !found; seed++) {
      const { world, events } = play(withTownMemory(generateWorld(id(seed), C)), 20);
      expect(world.townMemory).toEqual({ version: 1 });
      if (seed === 1) expect(world.relationships.some((r) => r.townBeats?.length)).toBe(true);
      const e = events.find((x) => x.type === 'heat' && Array.isArray((x.payload as Record<string, unknown>).townRepeats));
      if (e) found = e.payload as Record<string, unknown>;
    }
    expect(found).not.toBeNull();
    const reps = found!.townRepeats as Array<{ count: number }>;
    expect(found!.townCost).toBeCloseTo(REPEAT_BEAT * reps.reduce((a, t) => a + t.count - 1, 0), 10);
  });
  it('without the rules nothing is remembered', () => {
    const { world, events } = play(generateWorld(id(1), C), 20);
    expect(world.townMemory).toBeUndefined();
    expect(world.relationships.some((r) => r.townBeats)).toBe(false);
    expect(events.some((x) => x.type === 'heat' && 'townRepeats' in (x.payload as object))).toBe(false);
  });
});

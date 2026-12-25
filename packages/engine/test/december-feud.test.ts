/**
 * A payoff at every December Classic (D241, I489): under the December rules the booker starts a third feud in the
 * weeks when both of his would be too old for the Classic, and keeps his hottest when November's card would settle
 * them all. Without the rules he books as he always has.
 */
import { describe, expect, it } from 'vitest';
import { constantsHash } from '@payoff/constants';
import {
  DEFAULT_HOOKS, ENGINE_VERSION, bookerViewOf, decemberNotes, leavesClassicBare, HARBOR_STYLE, ROAD_TO_DECEMBER, RULESET_VERSION, STANDARD_SCENARIO, blowoffReady, feudDrops, generateWorld,
  greedyBooker, openStreams, pairKey, runningPrograms, startRoadToDecember, syntheticBookerView, tick, weeksToTentpole,
  type BookerView, type Relationship, type SimHooks, type WeekCards, type World,
} from '../src/index';
import { C, PINNED } from './fixtures/territory';

const identity = (seed: number, c = C) => ({ seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(c) });
const roster = [
  ['face', 40, 60, 70], ['heel', 30, 60, 65], ['face', 20, 60, 60], ['heel', 10, 60, 55],
  ['face', 5, 60, 50], ['heel', 4, 60, 45], ['face', 3, 60, 40], ['heel', 2, 60, 35],
] as const;
type Prog = NonNullable<Relationship['program']>;
const W = (i: number) => `W${i + 10}`;
const key = (a: number, b: number) => pairKey(W(a), W(b));
/** The booker's view in a week, with programs as [a, b, heat, weeks, whose]. */
const viewOf = (week: number, progs: Array<[number, number, number, number, Partial<Prog>?]>, on = true): BookerView => {
  const v = syntheticBookerView({ week, roster, programs: progs.map(([a, b, heat, weeks]) => [a, b, weeks, heat] as const) });
  const pairs = new Map(v.pairs);
  for (const [a, b, , , p] of progs) pairs.set(key(a, b), { ...pairs.get(key(a, b))!, program: { ...pairs.get(key(a, b))!.program!, how: 'declared', by: 'booker', ...p } });
  return { ...v, pairs, feuds: true, ...(on ? { decemberRules: 'feud-v1' as const } : {}) };
};
const book = (v: BookerView): WeekCards => greedyBooker(v, C, openStreams(generateWorld(identity(1), C).rng).ai);
const settled = (v: BookerView) => runningPrograms(v, C).filter((p) => p.blowoff).map((p) => pairKey(p.a, p.b));
const running = (v: BookerView) => runningPrograms(v, C).map((p) => pairKey(p.a, p.b));

const CLASSIC = ROAD_TO_DECEMBER.endWeek, NOVEMBER = CLASSIC - C.BLOWOFF_MIN_WEEKS;

describe('a third feud, in time for December', () => {
  const old: Array<[number, number, number, number]> = [[0, 1, 1.5, 6], [2, 3, 1.3, 5]];

  it('the calendar is what the rule expects: November’s big show is four weeks before the Classic', () => {
    expect(weeksToTentpole(NOVEMBER)).toBe(4);
    expect(viewOf(NOVEMBER, []).calendar.isBigShowWeek).toBe(true);
  });

  it('starts one when both of his would be past ten weeks by the Classic', () => {
    expect(book(viewOf(NOVEMBER - 2, old)).feuds?.declare).toHaveLength(1);
    expect(book(viewOf(NOVEMBER - 2, old, false)).feuds?.declare ?? []).toEqual([]);
  });

  it('starts none while one of them would still be fresh', () => {
    expect(book(viewOf(NOVEMBER - 2, [[0, 1, 1.5, 6], [2, 3, 1.3, C.MAX_RUN - 6]])).feuds?.declare ?? []).toEqual([]);
  });

  it('starts none before the last weeks of October, nor too late for the Classic', () => {
    expect(book(viewOf(CLASSIC - 2 * C.BLOWOFF_MIN_WEEKS, old)).feuds?.declare ?? []).toEqual([]);
    expect(book(viewOf(NOVEMBER + 1, [[0, 1, 1.5, 8], [2, 3, 1.3, 8]])).feuds?.declare ?? []).toEqual([]);
  });
});

describe('November’s show', () => {
  it('starts another feud when fewer than two would be left for the Classic', () => {
    const two: Array<[number, number, number, number]> = [[0, 1, 1.3, 8], [2, 3, 1.6, 7]];
    expect(book(viewOf(NOVEMBER, two)).feuds?.declare).toHaveLength(1);
    expect(book(viewOf(NOVEMBER, two, false)).feuds?.declare ?? []).toEqual([]);
    // One settled tonight and one young one left: a wrestler who quits would leave the Classic empty.
    expect(book(viewOf(NOVEMBER, [[0, 1, 1.6, 8], [2, 3, 1.2, 1]])).feuds?.declare).toHaveLength(1);
    // Both young enough to be there: nothing more is needed.
    expect(book(viewOf(NOVEMBER, [[0, 1, 1.3, 1], [2, 3, 1.6, 2]])).feuds?.declare ?? []).toEqual([]);
  });

  it('puts a feud he’s settling on last, over the one he’s keeping', () => {
    const big = book(viewOf(NOVEMBER, [[0, 1, 1.8, 7], [2, 3, 1.2, 8]])).big!.matches;
    expect(big.at(-1)).toMatchObject({ blowoff: true });
    expect(pairKey(...(big.at(-1)!.wrestlers as [string, string]))).toBe(key(2, 3));
    expect(big.some((m) => !m.blowoff && pairKey(...(m.wrestlers as [string, string])) === key(0, 1))).toBe(true);
  });
});

describe('the feud he keeps for December', () => {
  it('keeps the hottest when November would settle them all', () => {
    const feuds: Array<[number, number, number, number]> = [[0, 1, 1.3, 8], [2, 3, 1.6, 7]];
    expect(settled(viewOf(NOVEMBER, feuds, false)).sort()).toEqual([key(0, 1), key(2, 3)].sort());
    expect(settled(viewOf(NOVEMBER, feuds))).toEqual([key(0, 1)]);
    expect(runningPrograms(viewOf(NOVEMBER, feuds), C).find((p) => p.waits)).toMatchObject({ a: W(2), b: W(3), blowoff: false });
  });

  it('settles them on schedule when a younger feud will be ready', () => {
    const v = viewOf(NOVEMBER, [[0, 1, 1.6, 8], [2, 3, 1.2, 1]]);
    expect(settled(v)).toEqual([key(0, 1)]);
    expect(runningPrograms(v, C).some((p) => p.waits)).toBe(false);
  });

  it('runs that one past ten weeks, as far as the Classic, and no other', () => {
    for (let week = NOVEMBER + 1; week < CLASSIC; week++) {
      const feuds: Array<[number, number, number, number]> = [[0, 1, 1.3, C.MAX_RUN], [2, 3, 1.6, C.MAX_RUN + 1]];
      expect(running(viewOf(week, feuds))).toEqual([key(2, 3)]);
      expect(feudDrops(viewOf(week, feuds), C)).toEqual([{ a: W(0), b: W(1), by: 'booker' }]);
      expect(feudDrops(viewOf(week, feuds, false), C)).toHaveLength(2);
    }
    expect(settled(viewOf(CLASSIC, [[2, 3, 1.6, C.MAX_RUN + 2]]))).toEqual([key(2, 3)]);
  });

  it('drops an old feud as before at any other time of year', () => {
    for (const week of [20, NOVEMBER - 1, CLASSIC + 2]) {
      expect(feudDrops(viewOf(week, [[0, 1, 1.6, C.MAX_RUN]]), C)).toHaveLength(1);
    }
  });
});

describe('what he can say about it', () => {
  it('names the feud that waits, and the one he starts for the Classic', () => {
    const v = viewOf(NOVEMBER, [[0, 1, 1.3, 8], [2, 3, 1.6, 7]]), cards = book(v), start = cards.feuds!.declare![0]!;
    expect(decemberNotes(v, cards, C)).toEqual([
      { why: 'waits', pair: [W(2), W(3)] },
      { why: 'start', pair: [start.a, start.b] },
    ]);
  });

  it('gives the reason once: the weeks after November say nothing more about it', () => {
    const v = viewOf(NOVEMBER + 2, [[0, 1, 1.6, 10], [2, 3, 1.2, 2]]);
    expect(runningPrograms(v, C).some((p) => p.waits)).toBe(true);
    expect(decemberNotes(v, book(v), C)).toEqual([]);
  });

  it('says nothing about an ordinary start, or without the rules', () => {
    const one = viewOf(NOVEMBER - 2, [[0, 1, 1.5, 6]]);
    expect(book(one).feuds?.declare).toHaveLength(1);
    expect(decemberNotes(one, book(one), C)).toEqual([]);
    const off = viewOf(NOVEMBER, [[0, 1, 1.3, 8], [2, 3, 1.6, 7]], false);
    expect(decemberNotes(off, book(off), C)).toEqual([]);
  });
});

describe('a card that would leave the Classic nothing', () => {
  const road = readyAtTheClassic(5, true, NOVEMBER - 1).world;
  const his = (): WeekCards => greedyBooker(bookerViewOf(road, PINNED)!, PINNED, openStreams(road.rng).ai);
  const running = () => road.relationships.filter((r) => r.program).map((r) => [r.a, r.b] as const);
  const m = (id: string, [a, b]: readonly [string, string], blowoff?: true) => ({ id, wrestlers: [a, b] as [string, string], plannedWinner: a, finish: 'clean' as const, minutes: 10, ...(blowoff ? { blowoff } : {}) });
  const settleAll = (declare: Array<{ a: string; b: string; by: 'owner' }> = []): WeekCards => ({
    loop: { id: 'L', kind: 'loop', matches: [] },
    big: { id: 'B', kind: 'big', matches: running().map((p, i) => m(`b${i}`, p, true)) },
    ...(declare.length ? { feuds: { declare } } : {}),
  });

  it('is November’s when it settles them all and starts nothing', () => {
    expect(running().length).toBeGreaterThan(0);
    expect(leavesClassicBare(road, settleAll(), PINNED)).toBe('last-start');
  });

  it('isn’t when a new feud starts in time, or his own card runs', () => {
    expect(leavesClassicBare(road, settleAll([{ a: 'x', b: 'y', by: 'owner' }]), PINNED)).toBeNull();
    expect(leavesClassicBare(road, his(), PINNED)).toBeNull();
  });

  it('isn’t while there is still time to start one, nor in a game without the rules', () => {
    expect(leavesClassicBare(Object.freeze({ ...road, week: road.week - 1 }), settleAll(), PINNED)).toBeNull();
    const { decemberRules: _, ...old } = road;
    expect(leavesClassicBare(old as World, settleAll(), PINNED)).toBeNull();
  });

  it('is too late once November’s show is past', () => {
    const later = Object.freeze({ ...road, week: NOVEMBER }) as World;
    expect(leavesClassicBare(later, { ...settleAll(), loop: { ...settleAll().big!, kind: 'loop' } }, PINNED)).toBe('too-late');
  });

  it('is said once: a week with nothing left to lose says nothing', () => {
    const bare = Object.freeze({ ...road, week: NOVEMBER, relationships: road.relationships.map((r) => ({ ...r, program: null })) }) as World;
    expect(leavesClassicBare(bare, { loop: { id: 'L', kind: 'loop', matches: [] } }, PINNED)).toBeNull();
  });
});

/** Road to December from its week 40 to the Classic with the booker deciding; how many feuds are ready when it comes. */
function readyAtTheClassic(seed: number, rules: boolean, stop: number = CLASSIC): { ready: number; world: World } {
  let ready = -1;
  let world = startRoadToDecember(identity(seed, PINNED), PINNED, {
    economy: { version: 1 }, style: HARBOR_STYLE, premises: true, townMemory: true, styleFit: true, halls: true, admission: true,
    finishes: true, feuds: true, promos: true, promoEnds: true, ...(rules ? { decemberRules: 'feud-v1' as const } : {}),
  }).world;
  const hooks: SimHooks = { ...DEFAULT_HOOKS, bookCards: (input) => {
    if (input.calendar.week === CLASSIC) ready = [...input.view.pairs.values()].filter((p) => p.program && blowoffReady(p.program, input.view.repeatRules, PINNED)).length;
    return DEFAULT_HOOKS.bookCards(input);
  } };
  while (world.week < stop && world.status === 'running') world = tick(world, { constants: PINNED, hooks }).world;
  return { ready, world };
}

describe('Road to December', () => {
  it('territory 5 reached the Classic with nothing to settle, and now has a feud ready', () => {
    expect(readyAtTheClassic(5, false).ready).toBe(0);
    const now = readyAtTheClassic(5, true);
    expect(now.ready).toBeGreaterThan(0);
    expect(now.world.decemberRules).toBe('feud-v1');
  });

  it('plays the same season whichever goals it is judged on (I509)', () => {
    const play = (decemberRules: 'feud-v1' | 'feud-v2') => {
      let world = startRoadToDecember(identity(5, PINNED), PINNED, {
        economy: { version: 1 }, style: HARBOR_STYLE, premises: true, townMemory: true, styleFit: true, halls: true, admission: true,
        finishes: true, feuds: true, promos: true, promoEnds: true, decemberRules }).world;
      while (world.week < 44 && world.status === 'running') world = tick(world, { constants: PINNED, hooks: DEFAULT_HOOKS }).world;
      return world;
    };
    const { decemberRules: was, ...before } = play('feud-v1');
    const { decemberRules: now, ...after } = play('feud-v2');
    expect([was, now]).toEqual(['feud-v1', 'feud-v2']);
    expect(after).toEqual(before);
  });

  it('a game without the rules carries nothing new', () => {
    expect('decemberRules' in readyAtTheClassic(3, false).world).toBe(false);
  });
});

/**
 * The finishes rules (D207): the fall score of a two-out-of-three-falls match, falls on any card, paced matches, the
 * straight-falls sweep, falls that don't fade on the loop, and what can change a booked score. Without the rules a world
 * plays exactly as 0.62 did.
 */
import { describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { earlierWorldJSON } from './fixtures/earlier-world';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import {
  DEFAULT_HOOKS, ENGINE_VERSION, RULESET_VERSION, STANDARD_SCENARIO, STIPULATION_RULES, SWEEP_STARS, SWEEP_TRANSFER,
  cardShapeProblems, changeFinish, createDraftWorld, crowningBooking, drawLimits, fTime, fallScoreOf, fallsTransfer, firstFallOf, generateDraftPool, officeDraft,
  pacedMatch, startChannelSix, startFirstChampion, startRoadToDecember, startTelevisionBids, startThreeSaturdays, startVacantBelt, stipAppealMult,
  stipStarsMult, stipulationProblems, tick, withoutStip,
  type FinishRules, type MatchBooking, type SimEvent, type SimHooks, type World,
} from '../src/index';

const c = loadPinnedConstants();
const RULES: FinishRules = { version: 1 };
const id = (seed: number) => ({ seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(c) });
const sandbox = (seed: number, finishes = false): World => {
  const pool = generateDraftPool(id(seed), c);
  return createDraftWorld(pool, officeDraft(pool, 'booker'), c, { title: true, ...(finishes ? { finishes: true } : {}) });
};
const bout = (over: Partial<MatchBooking> = {}): MatchBooking => ({ id: 'M1', wrestlers: ['A', 'B'], plannedWinner: 'A', finish: 'clean', minutes: 25, ...over });

describe('the booking rules under the finishes rules', () => {
  it('falls belongs on a big show without the rules, on any card with them; the other three stay big-show only', () => {
    expect(stipulationProblems(bout({ stip: 'falls' }), 'loop')[0]).toMatch(/big show, not the loop/);
    expect(stipulationProblems(bout({ stip: 'falls' }), 'loop', null, RULES)).toEqual([]);
    expect(stipulationProblems(bout({ stip: 'cage' }), 'loop', null, RULES)[0]).toMatch(/big show, not the loop/);
    expect(stipulationProblems(bout({ stip: 'falls', minutes: 15 }), 'loop', null, RULES)[0]).toMatch(/at least 20 minutes/);
  });
  it('a fall score needs a falls match, a fall apiece is a draw, and a draw is a fall apiece', () => {
    expect(stipulationProblems(bout({ falls: '2-1' }), 'big', null, RULES)[0]).toMatch(/fall score needs a two-out-of-three-falls match/);
    expect(stipulationProblems(bout({ stip: 'falls', falls: '1-1' }), 'big', null, RULES)[0]).toMatch(/a fall apiece is a draw/);
    expect(stipulationProblems(bout({ stip: 'falls', finish: 'draw', falls: '2-0' }), 'big', null, RULES)[0]).toMatch(/a draw is a fall apiece/);
    expect(stipulationProblems(bout({ stip: 'falls', finish: 'draw', falls: '1-1' }), 'big', null, RULES)).toEqual([]);
    expect(stipulationProblems(bout({ stip: 'falls', finish: 'dq', falls: '2-0' }), 'big', null, RULES)).toEqual([]);
  });
  it('the card\'s shape rejects an unknown fall score', () => {
    expect(cardShapeProblems({ id: 'C', matches: [{ ...bout({ stip: 'falls' }), falls: '3-0' }] })[0]).toMatch(/unknown fall score "3-0"/);
    expect(cardShapeProblems({ id: 'C', matches: [bout({ stip: 'falls', falls: '2-0' })] })).toEqual([]);
  });
  it('reads an absent score as 2–1, or 1–1 for a draw, and nothing without falls', () => {
    expect(fallScoreOf({ stip: 'falls', finish: 'clean' })).toBe('2-1');
    expect(fallScoreOf({ stip: 'falls', finish: 'draw' })).toBe('1-1');
    expect(fallScoreOf({ stip: 'falls', finish: 'dq', falls: '2-0' })).toBe('2-0');
    expect(fallScoreOf({ finish: 'clean' })).toBeNull();
    expect(fallScoreOf({ stip: 'cage', finish: 'clean' })).toBeNull();
  });
  it('a draw\'s time limits: 20 or 30 on any card, 45 or 60 on a big show', () => {
    expect(drawLimits('loop')).toEqual([20, 30]);
    expect(drawLimits('big')).toEqual([20, 30, 45, 60]);
    expect(drawLimits('tentpole')).toEqual([20, 30, 45, 60]);
  });
});

describe('paced matches', () => {
  it('a falls match or a draw is paced under the rules only', () => {
    expect(pacedMatch(bout({ stip: 'falls' }), RULES)).toBe(true);
    expect(pacedMatch(bout({ finish: 'draw' }), RULES)).toBe(true);
    expect(pacedMatch(bout(), RULES)).toBe(false);
    expect(pacedMatch(bout({ stip: 'cage' }), RULES)).toBe(false);
    expect(pacedMatch(bout({ stip: 'falls' }), undefined)).toBe(false);
  });
  it('a well-conditioned pair goes an hour paced as well as twenty minutes; a poorly conditioned pair can\'t', () => {
    expect(fTime(60, 'main', 90, undefined, true)).toBeGreaterThanOrEqual(fTime(20, 'main', 90));
    expect(fTime(60, 'main', 30, undefined, true)).toBeLessThan(0.5 * fTime(20, 'main', 30));
  });
  it('unpaced, the time factor is unchanged', () => {
    expect(fTime(30, 'main', 50, undefined, false)).toBe(fTime(30, 'main', 50));
    const range = { low: 14, ideal: 18, high: 22 };
    expect(fTime(30, 'main', 50, range, false)).toBe(fTime(30, 'main', 50, range));
  });
  it('paced, minutes past the pair\'s range don\'t count against it; minutes short of it still do', () => {
    const range = { low: 14, ideal: 18, high: 22 };
    expect(fTime(45, 'main', 90, range, true)).toBe(1);
    expect(fTime(10, 'main', 90, range, true)).toBe(fTime(10, 'main', 90, range));
  });
});

describe('the lifts under the rules', () => {
  it('a straight-falls sweep rates lower and transfers more', () => {
    expect(stipStarsMult({ stip: 'falls', falls: '2-0' }, undefined, RULES)).toBe(SWEEP_STARS);
    expect(stipStarsMult({ stip: 'falls', falls: '2-1' }, undefined, RULES)).toBe(STIPULATION_RULES.falls.stars);
    expect(fallsTransfer('2-0')).toBe(SWEEP_TRANSFER);
    expect(fallsTransfer('2-1')).toBe(1);
    expect(fallsTransfer(undefined)).toBe(1);
  });
  it('falls doesn\'t fade under the rules: its stars lift is whole however recently it ran', () => {
    expect(stipStarsMult({ stip: 'falls' }, { falls: 0 }, RULES)).toBe(STIPULATION_RULES.falls.stars);
    expect(stipStarsMult({ stip: 'falls' }, { falls: 0 })).toBe(1);
    expect(stipStarsMult({ stip: 'cage' }, { cage: 0 }, RULES)).toBe(1);
  });
  it('falls lifts the draw only on a big show under the rules, faded by its big-show uses', () => {
    expect(stipAppealMult({ stip: 'falls' }, { falls: 1 }, RULES, 'loop')).toBe(1);
    expect(stipAppealMult({ stip: 'falls' }, { falls: 0.5 }, RULES, 'big')).toBeCloseTo(1 + STIPULATION_RULES.falls.appeal * 0.5, 12);
    expect(stipAppealMult({ stip: 'falls' }, { falls: 1 }, undefined, 'loop')).toBeCloseTo(1 + STIPULATION_RULES.falls.appeal, 12);
  });
});

describe('what can change a booked score', () => {
  it('changing the finish to a DQ keeps a falls score; a fall apiece becomes 2–1', () => {
    expect(changeFinish(bout({ stip: 'falls', falls: '2-0', plannedWinner: 'A' }), 'B')).toMatchObject({ stip: 'falls', falls: '2-0', finish: 'dq' });
    expect(changeFinish(bout({ stip: 'falls', finish: 'draw', falls: '1-1' }), 'B')).toMatchObject({ stip: 'falls', falls: '2-1', finish: 'dq' });
  });
  it('a vacant title\'s crowning turns a fall apiece into 2–1 and a draw into a dirty win', () => {
    expect(crowningBooking(bout({ stip: 'falls', finish: 'draw', falls: '1-1' }))).toMatchObject({ finish: 'dirty', falls: '2-1' });
    expect(crowningBooking(bout({ finish: 'dq' }))).toMatchObject({ finish: 'dirty' });
    expect(crowningBooking(bout({ stip: 'falls', falls: '2-0' }))).toMatchObject({ finish: 'clean', falls: '2-0' });
  });
  it('a substitute drops the stipulation and the score', () => {
    const m = withoutStip(bout({ stip: 'falls', falls: '2-0' }));
    expect(m.stip).toBeUndefined();
    expect(m.falls).toBeUndefined();
  });
});

describe('the first fall', () => {
  const m = bout({ stip: 'falls', falls: '2-1' });
  it('is the same for the same bout and week, and is one of the two', () => {
    expect(firstFallOf('M1', 30, m)).toBe(firstFallOf('M1', 30, m));
    expect(['A', 'B']).toContain(firstFallOf('M1', 30, m));
  });
  it('is the winner\'s in straight falls, and nobody\'s without a score', () => {
    expect(firstFallOf('M1', 30, bout({ stip: 'falls', falls: '2-0' }))).toBe('A');
    expect(firstFallOf('M1', 30, bout())).toBeNull();
  });
  it('varies across bouts', () => {
    const takers = new Set(Array.from({ length: 40 }, (_, k) => firstFallOf(`M${k}`, 30, m)));
    expect(takers.size).toBe(2);
  });
});

const fallsHooks: SimHooks = {
  ...DEFAULT_HOOKS,
  bookCards: (input) => {
    const p = DEFAULT_HOOKS.bookCards(input);
    // The loop's main event to 20 minutes, the opener giving up the time, then two out of three falls.
    const loopMain = p.loop.matches.length - 1;
    const need = Math.max(0, 20 - p.loop.matches[loopMain]!.minutes);
    const ok = p.loop.matches[0]!.minutes - need >= 5;
    const loop = { ...p.loop, matches: p.loop.matches.map((m, k): MatchBooking => (k === loopMain && ok ? { ...m, minutes: m.minutes + need, stip: 'falls', falls: m.finish === 'draw' ? '1-1' : '2-1' } : k === 0 && ok ? { ...m, minutes: m.minutes - need } : m)) };
    if (!p.big) return { loop };
    const main = p.big.matches.length - 1;
    const big = { ...p.big, matches: p.big.matches.map((m, k): MatchBooking => (k === main && !m.title && m.finish !== 'draw' && m.minutes >= 20 ? { ...m, stip: 'falls', falls: '2-0' } : m)) };
    return { loop, big };
  },
};

function play(w: World, weeks: number, hooks: SimHooks): { world: World; events: SimEvent[] } {
  const events: SimEvent[] = [];
  for (let k = 0; k < weeks && w.status === 'running'; k++) {
    const r = tick(w, { constants: c, hooks });
    events.push(...r.events);
    w = r.world;
  }
  return { world: w, events };
}

describe('a season under the rules with falls on every main event', () => {
  const run = play(sandbox(3, true), 30, fallsHooks);
  const results = run.events.filter((e) => e.type === 'match_result');
  it('books falls on the loop under the rules, and rejects it without them', () => {
    expect(results.some((e) => e.payload.stip === 'falls' && e.payload.cardKind === 'loop')).toBe(true);
    expect(() => tick(sandbox(3), { constants: c, hooks: fallsHooks })).toThrow(/big show, not the loop/);
  });
  it('every result carries its score: the booked one, unless the finish broke; a fall apiece only in a draw', () => {
    const falls = results.filter((e) => e.payload.stip === 'falls');
    expect(falls.length).toBeGreaterThan(0);
    for (const e of falls) {
      const booked = e.payload.booked as { falls?: string };
      expect(booked.falls).toBeDefined();
      if (e.payload.finish === 'no_contest') expect(e.payload.falls).toBeUndefined();
      else expect(e.payload.falls).toBe(booked.falls);
      expect(e.payload.falls === '1-1').toBe(e.payload.finish === 'draw');
    }
    expect(falls.some((e) => e.payload.falls === '2-0')).toBe(true);
    for (const e of results.filter((x) => x.payload.stip !== 'falls')) expect(e.payload.falls).toBeUndefined();
  });
  it('counts only big-show falls toward its freshness', () => {
    const lastBig = results.filter((e) => e.payload.stip === 'falls' && e.payload.cardKind !== 'loop').at(-1);
    expect(run.world.promotion!.stipLastRun?.falls).toBe(lastBig?.week);
  });
  it('keeps the score in the pair\'s meetings', () => {
    const last = results.filter((e) => e.payload.stip === 'falls' && e.payload.falls !== undefined).at(-1)!;
    const [a, b] = last.participants as [string, string];
    const rel = run.world.relationships.find((r) => (r.a === a && r.b === b) || (r.a === b && r.b === a))!;
    expect(rel.meetings!.some((x) => x.week === last.week && x.falls !== undefined)).toBe(true);
  });
  it('is deterministic', () => {
    expect(JSON.stringify(play(sandbox(3, true), 30, fallsHooks).world)).toBe(JSON.stringify(run.world));
  });
});

describe('the rules on every new game', () => {
  const starts = {
    road: (o: { finishes?: boolean }) => startRoadToDecember(id(1), c, o).world,
    champion: (o: { finishes?: boolean }) => startFirstChampion(id(1), c, o).world,
    channelSix: (o: { finishes?: boolean }) => startChannelSix(id(1), c, o).world,
    vacant: (o: { finishes?: boolean }) => startVacantBelt(id(1), c, o).world,
    saturdays: (o: { finishes?: boolean }) => startThreeSaturdays(id(1), c, o).world,
    bids: (o: { finishes?: boolean }) => startTelevisionBids(id(1), c, o).world,
  };
  for (const [name, start] of Object.entries(starts)) {
    it(`${name} takes them when asked, and not otherwise`, () => {
      expect(start({ finishes: true }).finishes).toEqual({ version: 1 });
      expect(start({}).finishes).toBeUndefined();
    });
  }
  it('the sandbox takes them when asked', () => {
    expect(sandbox(3, true).finishes).toEqual({ version: 1 });
    expect(sandbox(3).finishes).toBeUndefined();
  });
});

describe('without the rules', () => {
  // Recorded on 0.62.1 before the rules existed: twenty weeks of the sandbox and of Road to December, the identity left out.
  const hash = ({ identity: _i, ...x }: World) => createHash('sha256').update(earlierWorldJSON(x)).digest('hex');
  it('a sandbox and Road to December play exactly as 0.62.1 did', () => {
    const pool = generateDraftPool(id(3), c);
    let w: World = createDraftWorld(pool, officeDraft(pool, 'booker'), c, { title: true, halls: true, admission: true, moves: true });
    for (let k = 0; k < 20; k++) w = tick(w, { constants: c, hooks: DEFAULT_HOOKS }).world;
    let r = startRoadToDecember(id(1), c, { halls: true, admission: true, moves: true }).world;
    for (let k = 0; k < 20; k++) r = tick(r, { constants: c, hooks: DEFAULT_HOOKS }).world;
    expect(hash(w)).toBe('7f5b6b78609e034444df423eb5fc0e1ab0f52d756f618df12995dfe0ff6b8588');
    expect(hash(r)).toBe('cc693829392aed0209231689a9042e629159a8559987b5279c376ee1c2ddce8e');
  });
});

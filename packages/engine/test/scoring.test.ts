/**
 * Step 11 (brief §6): Method B scoring (spec §10) for the owner, booker,
 * announcer and wrestlers: the formula, the year records the tick writes at
 * week 52 (or a fold), and the scoreboard built from them.
 */
import { describe, expect, it } from 'vitest';
import { constantsHash } from '@payoff/constants';
import {
  DEFAULT_HOOKS,
  ENGINE_VERSION,
  RULESET_VERSION,
  STANDARD_SCENARIO,
  cents,
  generateWorld,
  methodB,
  scoreFloor,
  scoreboard,
  tick,
  type SimEvent,
  type TickResult,
  type World,
  type YearRecord,
} from '../src';
import { C, fixtureWorld, hooks } from './fixtures/territory';

const gen = (seed: number): World => generateWorld({ seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(C) }, C);
const ofType = (events: readonly SimEvent[], type: SimEvent['type']) => events.filter((e) => e.type === type);
function runWeeks(w: World, n: number): { world: World; results: TickResult[] } {
  const results: TickResult[] = [];
  for (let k = 0; k < n && w.status === 'running'; k++) { const r = tick(w, { constants: C, hooks: DEFAULT_HOOKS }); results.push(r); w = r.world; }
  return { world: w, results };
}

describe('Method B (spec §10)', () => {
  it('the brief\'s cases: 100 → 200 → 200 = 100%; 100 → 100 → 200 = 50%', () => {
    expect(methodB(100, [200, 200], 1)).toBe(1);
    expect(methodB(100, [100, 200], 1)).toBe(0.5);
  });

  it('a baseline near zero is measured against FLOOR; a negative baseline by its magnitude', () => {
    expect(methodB(0, [10], 5)).toBe(2);
    expect(methodB(-50, [50], 5)).toBe(2);
    expect(methodB(100, [], 5)).toBeNull();
    expect(() => methodB(1, [2], 0)).toThrow(/FLOOR/);
  });

  it('FLOORs are 5% of the era\'s median for each metric, profit in cents', () => {
    expect(scoreFloor('owner', C)).toBe(C.SCORE_FLOOR_PROFIT * 100);
    expect(scoreFloor('booker', C)).toBe(C.SCORE_FLOOR_PRESTIGE);
    expect(scoreFloor('announcer', C)).toBe(C.SCORE_FLOOR_ANNOUNCER);
    expect(scoreFloor('wrestler', C)).toBe(C.SCORE_FLOOR_WRESTLER);
  });
});

describe('year records (brief §3a week 52)', () => {
  const { world, results } = runWeeks(gen(31), 104);
  const year1 = results[51]!.summary.yearEnd!;

  it('written at week 52 only, with a year_end event', () => {
    expect(results.filter((r) => r.summary.yearEnd !== null).map((r) => r.summary.calendar.week)).toEqual([52, 104]);
    const e = ofType(results[51]!.events, 'year_end')[0]!;
    expect(e.payload).toMatchObject({ year: 1, weeks: 52, folded: false, profit: year1.profit });
    expect(world.years.map((y) => y.year)).toEqual([1, 2]);
    expect(world.yearToDate).toMatchObject({ weeks: 0, announcer: 0 });
  });

  it('profit is the year\'s change in cash; Prestige is the year-end value', () => {
    expect(year1.profit).toBe(results[51]!.summary.closingCash - results[0]!.summary.openingCash);
    expect(year1.prestige).toBe(results[51]!.world.promotion!.prestige);
  });

  it('the announcer\'s and wrestlers\' metrics are Σ starsRaw (perf) × attendance/1000 over the year\'s matches', () => {
    let ann = 0;
    const wr: Record<string, number> = {};
    for (const r of results.slice(0, 52)) {
      const att = new Map(ofType(r.events, 'show').map((e) => [`${e.day}|${e.payload.townId as string}`, e.payload.attendance as number]));
      for (const e of ofType(r.events, 'match_result')) {
        const k = att.get(`${e.day}|${e.payload.townId as string}`)! / 1000;
        if (typeof e.payload.starsRaw === 'number') ann += e.payload.starsRaw * k;
        const perf = e.payload.perf as Record<string, number> | null;
        for (const id of e.participants) if (perf?.[id] !== undefined) wr[id] = (wr[id] ?? 0) + perf[id]! * k;
      }
    }
    expect(year1.announcer).toBeCloseTo(ann, 6);
    for (const [id, v] of Object.entries(wr)) expect(year1.wrestlers[id]).toBeCloseTo(v, 6);
  });

  it('a wrestler\'s year counts only if he ended every week of it on the roster', () => {
    const onRoster = (r: TickResult) => new Set(r.world.promotion!.roster);
    const always = [...onRoster(results[0]!)].filter((id) => results.slice(0, 52).every((r) => onRoster(r).has(id))).sort();
    expect(year1.fullYear).toEqual(always);
  });

  it('the scoreboard: staff score year 2 against year 1; wrestlers their full years', () => {
    const board = scoreboard(world, C);
    const [y1, y2] = world.years as [YearRecord, YearRecord];
    const owner = board.find((b) => b.role === 'owner')!;
    expect(owner).toMatchObject({ id: world.promotion!.staff.owner.id, years: [1, 2], values: [y1.profit, y2.profit] });
    expect(owner.score).toBeCloseTo(methodB(y1.profit, [y2.profit], scoreFloor('owner', C))!, 12);
    expect(board.find((b) => b.role === 'booker')!.score).toBeCloseTo(methodB(y1.prestige, [y2.prestige], C.SCORE_FLOOR_PRESTIGE)!, 12);
    expect(board.find((b) => b.role === 'announcer')!.score).toBeCloseTo(methodB(y1.announcer, [y2.announcer], C.SCORE_FLOOR_ANNOUNCER)!, 12);
    const both = y1.fullYear.filter((id) => y2.fullYear.includes(id));
    expect(both.length).toBeGreaterThan(0);
    for (const id of both) {
      const s = board.find((b) => b.role === 'wrestler' && b.id === id)!;
      expect(s.score).toBeCloseTo(methodB(y1.wrestlers[id]!, [y2.wrestlers[id]!], C.SCORE_FLOOR_WRESTLER)!, 12);
    }
    // someone with only one full year has a baseline but no score yet
    const one = board.filter((b) => b.role === 'wrestler' && b.years.length === 1);
    for (const s of one) expect(s.score).toBeNull();
  });

  it('is deterministic', () => {
    expect(JSON.stringify(scoreboard(runWeeks(gen(31), 104).world, C))).toBe(JSON.stringify(scoreboard(world, C)));
  });
});

describe('partial years', () => {
  it('a run that starts mid-year writes a short first year that nobody\'s score counts', () => {
    let w = fixtureWorld(); // week 22: the run starts at week 23
    for (let k = 0; k < 30; k++) w = tick(w, { constants: C, hooks: hooks() }).world;
    expect(w.years).toHaveLength(1);
    expect(w.years[0]).toMatchObject({ year: 1, weeks: 30, folded: false });
    const board = scoreboard(w, C);
    expect(board.find((b) => b.role === 'owner')).toMatchObject({ years: [], score: null });
    expect(board.filter((b) => b.role === 'wrestler')).toEqual([]);
  });

  it('a fold writes its partial year, which counts for the staff', () => {
    let w = fixtureWorld({ week: 0, promotion: { cash: cents(300_000) } });
    const losing = { ...hooks(), attendance: () => 0 };
    let last: TickResult | undefined;
    for (let k = 0; k < 80 && w.status === 'running'; k++) { last = tick(w, { constants: C, hooks: losing }); w = last.world; }
    expect(w.status).toBe('folded');
    const y = w.years.at(-1)!;
    expect(y.folded).toBe(true);
    expect(y.weeks).toBeLessThan(52);
    expect(last!.summary.yearEnd).toEqual(y);
    expect(w.yearToDate).toBeNull();
    expect(scoreboard(w, C).find((b) => b.role === 'owner')!.years).toContain(y.year);
  });
});

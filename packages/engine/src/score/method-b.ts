import type { Constants } from '@payoff/constants';
import { defineEntry } from '../registry/types';
import type { World } from '../model/world';

/**
 * Method B scoring (spec §10): each character's yearly metric against his
 * starting baseline,
 *   score = (1/T) × Σ_{y=1..T} (X_y − X_0) / max(|X_0|, FLOOR).
 * With no pre-simulated history (M1a), his first complete year is the baseline
 * X_0 and scoring begins the year after [provisional D78].
 */
export function methodB(x0: number, xs: readonly number[], floor: number): number | null {
  if (xs.length === 0) return null;
  if (!(floor > 0)) throw new Error(`methodB: FLOOR must be positive, got ${floor}`);
  const d = Math.max(Math.abs(x0), floor);
  return xs.reduce((a, x) => a + (x - x0) / d, 0) / xs.length;
}

export type ScoreRole = 'owner' | 'booker' | 'announcer' | 'wrestler';

export interface CharacterScore {
  readonly id: string;
  readonly role: ScoreRole;
  /** The years counted, oldest first: the baseline year first. */
  readonly years: readonly number[];
  /** X_0, X_1, … for those years. */
  readonly values: readonly number[];
  /** Null until there is a scored year after the baseline. */
  readonly score: number | null;
}

/** FLOOR per role: 5% of the era's median value for the metric (spec §10) [provisional D80]. */
export function scoreFloor(role: ScoreRole, c: Constants): number {
  switch (role) {
    case 'owner': return c.SCORE_FLOOR_PROFIT * 100; // dollars → cents (profit is kept in cents)
    case 'booker': return c.SCORE_FLOOR_PRESTIGE;
    case 'announcer': return c.SCORE_FLOOR_ANNOUNCER;
    case 'wrestler': return c.SCORE_FLOOR_WRESTLER;
  }
}

/**
 * Every character's Method B score from the world's year records. Staff count every complete calendar year, plus
 * a fold's partial year (a year the run started mid-way is skipped); a wrestler counts only the calendar years he spent entirely on the roster [provisional D79].
 */
export function scoreboard(world: Pick<World, 'years' | 'promotion'>, c: Constants): CharacterScore[] {
  const out: CharacterScore[] = [];
  const staff = world.promotion?.staff;
  const series = (id: string, role: ScoreRole, rows: ReadonlyArray<{ year: number; value: number }>) => {
    const [base, ...rest] = rows;
    out.push({ id, role, years: rows.map((r) => r.year), values: rows.map((r) => r.value), score: base ? methodB(base.value, rest.map((r) => r.value), scoreFloor(role, c)) : null });
  };
  if (staff) {
    const counted = world.years.filter((y) => y.weeks === 52 || y.folded);
    series(staff.owner.id, 'owner', counted.map((y) => ({ year: y.year, value: y.profit })));
    series(staff.booker.id, 'booker', counted.map((y) => ({ year: y.year, value: y.prestige })));
    series(staff.announcer.id, 'announcer', counted.map((y) => ({ year: y.year, value: y.announcer })));
  }
  const ids = [...new Set(world.years.filter((y) => y.weeks === 52).flatMap((y) => y.fullYear))].sort();
  for (const id of ids) series(id, 'wrestler', world.years.filter((y) => y.weeks === 52 && y.fullYear.includes(id)).map((y) => ({ year: y.year, value: y.wrestlers[id] ?? 0 })));
  return out;
}

export const methodBEntry = defineEntry<{ x0: number; xs: number[]; floor?: number }, number | null>({
  id: 'score.method_b',
  specSection: '10',
  description: 'How a career is scored: the average yearly improvement over the starting baseline, as a share of the baseline (or of a floor when the baseline is near zero).',
  formulaText: [
    'score = (1/T) × Σ_{y=1..T} (X_y − X_0) / max(|X_0|, FLOOR)',
    'X_0: the trailing 52 weeks before the career starts; with no pre-simulated history, the first complete year is X_0 and scoring begins the year after  [provisional D78]',
    'flows (owner profit, announcer and wrestler performance) are calendar-year sums; Organization Prestige is the year-end value',
    'owner: annual profit (Δcash) · booker: Prestige at year end · announcer: Σ starsRaw × attendance/1000 over matches called · wrestler: Σ perf × attendance/1000',
    'FLOOR = 5% of the era\'s median for the metric: SCORE_FLOOR_PROFIT, SCORE_FLOOR_PRESTIGE, SCORE_FLOOR_ANNOUNCER, SCORE_FLOOR_WRESTLER  [provisional D80]',
    'staff count every complete calendar year plus a fold\'s partial year; wrestlers count only calendar years spent entirely on the roster  [provisional D79]',
  ].join('\n'),
  constants: ['SCORE_FLOOR_PROFIT', 'SCORE_FLOOR_PRESTIGE', 'SCORE_FLOOR_ANNOUNCER', 'SCORE_FLOOR_WRESTLER'],
  compute: ({ x0, xs, floor = 1 }) => methodB(x0, xs, floor),
  boundaryCases: [
    { input: { x0: 100, xs: [200, 200] }, expected: 1, note: 'brief: 100 → 200 → 200 = 100%' },
    { input: { x0: 100, xs: [100, 200] }, expected: 0.5, note: 'brief: 100 → 100 → 200 = 50%' },
    { input: { x0: 100, xs: [50] }, expected: -0.5, note: 'halving the baseline: −50%' },
    { input: { x0: 1, xs: [11], floor: 5 }, expected: 2, note: 'a tiny baseline is measured against the floor: (11 − 1)/5' },
    { input: { x0: -200, xs: [0] }, expected: 1, note: 'a loss-making baseline: climbing to break-even scores +100% of |X_0|' },
    { input: { x0: 100, xs: [] }, expected: null, note: 'baseline year only: no score yet' },
  ],
});

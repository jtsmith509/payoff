import type { Constants } from '@payoff/constants';
import { defineEntry } from '../registry/types';
import { assertFinite, clamp } from '../core/numeric';
import type { BoundedGrade } from '../model/types';

/**
 * Wrestler development (spec §6.1) and Physicality ceiling aging (spec §2.3,
 * override O8). Used by the veteran fast-forward now and the live simulation
 * from step 7.
 */

/** Weekly development σ for Physicality, Storytelling and Persona (spec §6.1). */
export const DEV_SIGMA = 0.3;

export interface DevDriverInput {
  /** The wrestler's current grade. */
  readonly grade: number;
  /** The opponent's grade in each match this week, in order. */
  readonly opponents: readonly number[];
  readonly workEthic: number;
  /** Career matches before this week's first match. */
  readonly careerMatches: number;
}

/**
 * Sum of this week's per-match development drivers for one grade:
 *   ΔG_opp = 0.08 × (WorkEthic/100) × clamp((G_j − G_i + 5)/25, −1, 1)
 *   ΔG_exp = 0.06 × (WorkEthic/100) × max(0, 1 − career_matches/1500)
 * The experience term uses the running career count, so the 1,500th match is the last to add experience.
 */
export function devDrivers({ grade, opponents, workEthic, careerMatches }: DevDriverInput): number {
  const we = clamp(assertFinite(workEthic, 'work ethic'), 0, 100) / 100;
  let sum = 0;
  opponents.forEach((gj, k) => {
    sum += 0.08 * we * clamp((gj - grade + 5) / 25, -1, 1);
    sum += 0.06 * we * Math.max(0, 1 - (careerMatches + k) / 1500);
  });
  return sum;
}

/** Active alignment grade driver: +0.06 × Charisma/100 per match worked in it (spec §6.1). */
export function alignmentDriver(charisma: number, matches: number): number {
  return 0.06 * (clamp(charisma, 0, 100) / 100) * matches;
}

export const devEntry = defineEntry<DevDriverInput, number>({
  id: 'dev.wrestler',
  specSection: '6.1',
  description: 'Sums a week of per-match development drivers for one grade: learning from better opponents and from experience, both scaled by Work Ethic.',
  formulaText: [
    'per match: ΔG_opp = 0.08 × (WorkEthic/100) × clamp((G_j − G_i + 5)/25, −1, 1)',
    '           ΔG_exp = 0.06 × (WorkEthic/100) × max(0, 1 − career_matches/1500)',
    'summed over the week, then core.dynamic_update with σ = 0.3/week (Physicality, Storytelling, Persona)',
    'active alignment grade: +0.06 × Charisma/100 per match worked in it',
  ].join('\n'),
  constants: [],
  compute: (i: DevDriverInput, _c: Constants) => devDrivers(i),
  boundaryCases: [
    { input: { grade: 50, opponents: [50], workEthic: 100, careerMatches: 0 }, expected: 0.08 * 0.2 + 0.06, note: 'equal opponent (+5 margin → 0.2), rookie: 0.016 + 0.06' },
    { input: { grade: 50, opponents: [50], workEthic: 100, careerMatches: 1500 }, expected: 0.016, note: 'after 1,500 matches experience adds nothing' },
    { input: { grade: 30, opponents: [80], workEthic: 100, careerMatches: 1500 }, expected: 0.08, note: 'much better opponent: the opponent term caps at +1' },
    { input: { grade: 80, opponents: [30], workEthic: 100, careerMatches: 1500 }, expected: -0.08, note: 'much worse opponent drags him down, capped at −1' },
    { input: { grade: 50, opponents: [50, 50, 50, 50, 50], workEthic: 50, careerMatches: 750 }, expected: 5 * 0.04 * 0.2 + 0.03 * (0.5 + (1 - 751 / 1500) + (1 - 752 / 1500) + (1 - 753 / 1500) + (1 - 754 / 1500)), note: 'a 5-match week at Work Ethic 50 uses the running career count' },
    { input: { grade: 50, opponents: [70], workEthic: 0, careerMatches: 0 }, expected: 0, note: 'no Work Ethic, no development' },
  ],
});

// ---- Physicality ceiling aging (§2.3 [ASSUMPTION, CAL]; O8) ------------------

/** Yearly Physicality-ceiling decline at a given age. */
export function physicalityAgingRate(ageYears: number, c: Constants): number {
  if (ageYears >= c.PHYS_AGING_LATE_AGE) return c.PHYS_AGING_LATE_RATE;
  if (ageYears >= c.PHYS_AGING_START_AGE) return c.PHYS_AGING_RATE;
  return 0;
}

/**
 * One week of aging: the ceiling falls by rate(age)/52; then the floor follows
 * the ceiling down if it would sit above it (O8). The value itself is untouched
 * here; the ceiling pull in core.dynamic_update brings it down.
 */
export function agePhysicalityWeek(grade: BoundedGrade, ageYears: number, c: Constants): BoundedGrade {
  const ceiling = Math.max(0, grade.ceiling - physicalityAgingRate(ageYears, c) / 52);
  return { value: grade.value, floor: Math.min(grade.floor, ceiling), ceiling };
}

export const agingEntry = defineEntry<{ grade: BoundedGrade; ageYears: number }, BoundedGrade>({
  id: 'dev.physicality_aging',
  specSection: '2.3',
  description: 'From age 32 the Physicality ceiling declines each week (faster from 38); a floor left above the ceiling follows it down.',
  formulaText: [
    'weekly: ceiling −= rate(age)/52;  rate = PHYS_AGING_RATE from PHYS_AGING_START_AGE, PHYS_AGING_LATE_RATE from PHYS_AGING_LATE_AGE, else 0',
    'floor = min(floor, ceiling)  [override O8]',
  ].join('\n'),
  constants: ['PHYS_AGING_START_AGE', 'PHYS_AGING_RATE', 'PHYS_AGING_LATE_AGE', 'PHYS_AGING_LATE_RATE'],
  compute: ({ grade, ageYears }: { grade: BoundedGrade; ageYears: number }, c: Constants) => agePhysicalityWeek(grade, ageYears, c),
  boundaryCases: [
    { input: { grade: { value: 60, floor: 40, ceiling: 70 }, ageYears: 31.9 }, expected: { value: 60, floor: 40, ceiling: 70 }, note: 'before 32: no aging' },
    { input: { grade: { value: 60, floor: 40, ceiling: 70 }, ageYears: 32 }, expected: { value: 60, floor: 40, ceiling: 70 - 1 / 52 }, note: 'from 32: −1.0 per year, weekly' },
    { input: { grade: { value: 60, floor: 40, ceiling: 70 }, ageYears: 38 }, expected: { value: 60, floor: 40, ceiling: 70 - 1.5 / 52 }, note: 'from 38: −1.5 per year' },
    { input: { grade: { value: 48.5, floor: 48, ceiling: 48 }, ageYears: 40 }, expected: { value: 48.5, floor: 48 - 1.5 / 52, ceiling: 48 - 1.5 / 52 }, note: 'O8 forced case: the ceiling crosses the floor; the floor follows it down' },
    { input: { grade: { value: 1, floor: 0, ceiling: 0.01 }, ageYears: 50 }, expected: { value: 1, floor: 0, ceiling: 0 }, note: 'the ceiling stops at 0' },
  ],
});

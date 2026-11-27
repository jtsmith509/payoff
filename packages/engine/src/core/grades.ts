import type { Constants } from '@payoff/constants';
import { defineEntry } from '../registry/types';
import { assertFinite, clamp } from './numeric';

/** Grade scale (Formula Spec §1.1): internal g ∈ [0, 100]; x = g/100; 15 equal letter bands. */
export const GRADE_MIN = 0;
export const GRADE_MAX = 100;
export const BAND_COUNT = 15;

export const LETTER_BANDS = ['F-', 'F', 'F+', 'D-', 'D', 'D+', 'C-', 'C', 'C+', 'B-', 'B', 'B+', 'A-', 'A', 'A+'] as const;
export type LetterBand = (typeof LETTER_BANDS)[number];

/**
 * Lower edge of each band as the double nearest k × 100/15. Band membership is
 * defined by comparison against these edges, so a value exactly on an edge is
 * always in the upper band (edges are half-open [lo, hi), the top band closed).
 */
export const BAND_EDGES: readonly number[] = Object.freeze(Array.from({ length: BAND_COUNT }, (_, k) => (k * GRADE_MAX) / BAND_COUNT));

export function clampGrade(g: number): number {
  return clamp(assertFinite(g, 'grade'), GRADE_MIN, GRADE_MAX);
}

/** Normalized grade x = g/100. */
export function normalizeGrade(g: number): number {
  return clampGrade(g) / GRADE_MAX;
}

/** Band index 0 (F−) … 14 (A+) for a grade (clamped into [0, 100] first). */
export function bandIndex(g: number): number {
  const v = clampGrade(g);
  let k = BAND_COUNT - 1;
  while (k > 0 && v < BAND_EDGES[k]!) k--;
  return k;
}

export function letterBand(g: number): LetterBand {
  return LETTER_BANDS[bandIndex(g)]!;
}

export const gradeScaleEntry = defineEntry<{ g: number }, { x: number; band: LetterBand }>({
  id: 'core.grade_scale',
  specSection: '1.1',
  description: 'Maps a grade on 0–100 to its normalized value and one of 15 equal letter bands.',
  formulaText: [
    'g ∈ [0, 100] (clamped); x = g / 100',
    'band k = largest k with g ≥ k × 100/15, k = 0..14',
    'bands: F−, F, F+, D−, D, D+, C−, C, C+, B−, B, B+, A−, A, A+ (A+ = [93.33, 100])',
  ].join('\n'),
  constants: [],
  compute: ({ g }: { g: number }, _c: Constants) => ({ x: normalizeGrade(g), band: letterBand(g) }),
  boundaryCases: [
    { input: { g: 0 }, expected: { x: 0, band: 'F-' }, note: 'bottom of the scale' },
    { input: { g: 100 }, expected: { x: 1, band: 'A+' }, note: 'top of the scale is in A+' },
    { input: { g: 100 / 15 }, expected: { x: 1 / 15, band: 'F' }, note: 'exactly on the first edge → upper band' },
    { input: { g: 6.66 }, expected: { x: 0.0666, band: 'F-' }, note: 'just below the first edge' },
    { input: { g: 50 }, expected: { x: 0.5, band: 'C' }, note: 'midpoint is C (band 7 = [46.67, 53.33))' },
    { input: { g: 93.33 }, expected: { x: 0.9333, band: 'A' }, note: '93.33 < 1400/15 = 93.333…, so still A' },
    { input: { g: 1400 / 15 }, expected: { x: 14 / 15, band: 'A+' }, note: 'A+ begins at 93.333…' },
    { input: { g: -5 }, expected: { x: 0, band: 'F-' }, note: 'below range clamps to 0' },
    { input: { g: 140 }, expected: { x: 1, band: 'A+' }, note: 'above range clamps to 100' },
  ],
});

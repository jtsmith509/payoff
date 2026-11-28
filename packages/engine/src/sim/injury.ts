import type { Constants } from '@payoff/constants';
import { defineEntry } from '../registry/types';

/**
 * Injury availability (override O3, decision D2/D15). The injury roll itself
 * (§6.4: P per match, drop U(4, 16)) is built in step 7; the timing rule is
 * enforced by the weekly tick now: an injury is charged to Longevity on the night,
 * once, and the end-of-week Longevity update has no injury term.
 */
export function sidelinedByInjury(drop: number, c: Constants): boolean {
  return drop >= c.INJURY_UNAVAILABLE_THRESHOLD;
}

export const injuryUnavailableEntry = defineEntry<{ drop: number }, boolean>({
  id: 'sim.injury.unavailable',
  specSection: '6.4',
  description: 'An injury that costs at least the threshold in Longevity sidelines the wrestler for the rest of the week.',
  formulaText: [
    'charged on the night, once: Longevity ← max(0, Longevity − drop)',
    'sidelined for the rest of the week ⇔ drop ≥ INJURY_UNAVAILABLE_THRESHOLD',
    'the weekly Longevity update has no injury term  [override O3]',
  ].join('\n'),
  constants: ['INJURY_UNAVAILABLE_THRESHOLD'],
  compute: ({ drop }: { drop: number }, c: Constants) => sidelinedByInjury(drop, c),
  boundaryCases: [
    { input: { drop: 11 }, expected: true, note: 'worked week: an 11-point drop misses Thursday and Friday' },
    { input: { drop: 8 }, expected: true, note: 'exactly the threshold sidelines him' },
    { input: { drop: 7.99 }, expected: false, note: 'just below: he keeps working' },
    { input: { drop: 4 }, expected: false, note: 'the smallest drop (U(4, 16))' },
  ],
});

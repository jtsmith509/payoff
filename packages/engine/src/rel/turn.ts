import type { Constants } from '@payoff/constants';
import { defineEntry } from '../registry/types';

/**
 * A turn (D128 H4) [override O108]: the owner switches a wrestler's side. Crowds take time to come round, so he works
 * his new side at TURN_START_SHARE of his skill for it in the turn's week, rising evenly to full after TURN_RAMP_WEEKS.
 * A running feud whose two wrestlers end up on the same side is worth a same-side match until it ends (§4.6).
 */
export function turnShare(turnedWeek: number | undefined, week: number, c: Constants): number {
  if (turnedWeek === undefined) return 1;
  const k = Math.max(0, week - turnedWeek);
  return c.TURN_START_SHARE + (1 - c.TURN_START_SHARE) * Math.min(1, k / c.TURN_RAMP_WEEKS);
}

/** True when the owner may turn this wrestler in `week`: never turned, or at least TURN_COOLDOWN_WEEKS since. */
export function canTurn(turnedWeek: number | undefined, week: number, c: Constants): boolean {
  return turnedWeek === undefined || week - turnedWeek >= c.TURN_COOLDOWN_WEEKS;
}

export const turnEntry = defineEntry<{ turnedWeek?: number; week: number }, number>({
  id: 'match.align.turn_share',
  specSection: '4.6',
  description: 'After the owner turns a wrestler, he works his new side at a reduced share of his skill for it, rising to full over a few weeks while crowds come round.',
  formulaText: [
    'turn_share = TURN_START_SHARE + (1 − TURN_START_SHARE) × min(1, weeks_since_turn / TURN_RAMP_WEEKS);  1 if never turned',
    'ALIGN_MULT uses Face_f × turn_share_f and Heel_h × turn_share_h  [override O108]',
    'a turn needs TURN_COOLDOWN_WEEKS since the last one; the AI owner never turns',
  ].join('\n'),
  constants: ['TURN_START_SHARE', 'TURN_RAMP_WEEKS', 'TURN_COOLDOWN_WEEKS'],
  compute: ({ turnedWeek, week }: { turnedWeek?: number; week: number }, c: Constants) => turnShare(turnedWeek, week, c),
  boundaryCases: [
    { input: { week: 40 }, expected: 1, note: 'never turned: full skill' },
    { input: { turnedWeek: 40, week: 40 }, expected: 0.7, note: 'the week of the turn: 70% of the new side\'s skill' },
    { input: { turnedWeek: 40, week: 42 }, expected: 0.85, note: 'two weeks on: halfway back' },
    { input: { turnedWeek: 40, week: 44 }, expected: 1, note: 'four weeks on: full skill' },
  ],
});

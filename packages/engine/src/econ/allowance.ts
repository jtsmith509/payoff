/**
 * The sandbox's opening allowance (D135): every wrestler has a tier by card rank (star, regular or prospect), and each
 * tier a fixed charge. The draft spends the allowance; signings through its last week draw on what's left, so drafting
 * cheap and signing a star in week 1 costs the same as drafting him.
 */
import { cardRankScore } from '../gen/rank';
import type { Cents } from '../core/money';
import type { Allowance, WrestlerState } from '../model/types';

export type DraftTier = 'star' | 'regular' | 'prospect';

/** The tier of a card-rank score, by the allowance's cuts. */
export function tierOf(score: number, cuts: Allowance['cuts']): DraftTier {
  return score >= cuts.star ? 'star' : score >= cuts.regular ? 'regular' : 'prospect';
}
/** What signing this wrestler charges against the allowance. */
export function chargeFor(w: Pick<WrestlerState, 'grades' | 'alignment'>, a: Pick<Allowance, 'cuts' | 'charges'>): Cents {
  return a.charges[tierOf(cardRankScore(w), a.cuts)];
}
/** The allowance if signings still draw on it in week `week` (absolute), else undefined. */
export function openAllowance(a: Allowance | undefined, week: number): Allowance | undefined {
  return a && week <= a.until ? a : undefined;
}

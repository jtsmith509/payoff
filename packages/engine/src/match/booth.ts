import type { Constants } from '@payoff/constants';
import { defineEntry } from '../registry/types';
import { clamp } from '../core/numeric';

/**
 * The announcer (spec §4.5): each phase he calls the match or sells the promotion.
 *  call:  booth = 1 + 0.12 × skill × focus_mult;  skill = (Framing + SellingStory)/200;  focus_mult = min(2.5, sqrt(f_m × N))
 *  sell:  booth = 0.97; adds plug value to buzz (§5.4) and +0.2 to the promoter's Affinity toward him
 *  unfocused match (f_m = 0): booth = 0.95 whatever he chooses
 * Decision: gain_call = w_k × Qbase_k × (booth_call − 0.97);  gain_sell = 0.2 × PROMO_VALUE;  wL = PL/100;
 *  logit P(sell) = ANNOUNCER_LOGIT_SCALE × [wL × gain_sell − (1 − wL) × gain_call × QUALITY_SCALE]
 * Qbase_k is his own estimate (§1.6), not the truth.
 */
export function boothSkill(framing: number, sellingTheStory: number): number {
  return (clamp(framing, 0, 100) + clamp(sellingTheStory, 0, 100)) / 200;
}

export function focusMult(focusShare: number, matchCount: number): number {
  return Math.min(2.5, Math.sqrt(Math.max(0, focusShare) * matchCount));
}

export function boothCall(skill: number, focusShare: number, matchCount: number): number {
  return 1 + 0.12 * skill * focusMult(focusShare, matchCount);
}

export function boothValue(choice: 'call' | 'sell', callValue: number, focusShare: number): number {
  if (focusShare <= 0) return 0.95;
  return choice === 'call' ? callValue : 0.97;
}

export interface SellInput {
  /** Phase weight w_k. */
  readonly weight: number;
  /** The announcer's estimate of Qbase_k. */
  readonly qbaseEstimate: number;
  readonly callValue: number;
  /** Announcer's Promoter Loyalty, 0–100. */
  readonly promoterLoyalty: number;
}

export function sellProbability(i: SellInput, c: Constants): number {
  const gainCall = i.weight * i.qbaseEstimate * (i.callValue - 0.97);
  const gainSell = 0.2 * c.PROMO_VALUE;
  const wL = clamp(i.promoterLoyalty, 0, 100) / 100;
  const logit = c.ANNOUNCER_LOGIT_SCALE * (wL * gainSell - (1 - wL) * gainCall * c.QUALITY_SCALE);
  return 1 / (1 + Math.exp(-logit));
}

export const boothEntry = defineEntry<{ framing: number; selling: number; focus: number; matchCount: number; choice: 'call' | 'sell' }, number>({
  id: 'match.booth',
  specSection: '4.5',
  description: 'The announcer\'s booth multiplier for a phase: calling it adds up to 12% × skill × focus; selling costs 3%; an unfocused match gets 0.95 either way.',
  formulaText: [
    'call: booth_k = 1 + 0.12 × skill_a × min(2.5, sqrt(f_m × N_matches));  skill_a = (Framing + SellingStory)/200',
    'sell: booth_k = 0.97 (plug value to buzz, +0.2 to the promoter\'s Affinity toward the announcer);  unfocused (f_m = 0): 0.95',
  ].join('\n'),
  constants: [],
  compute: ({ framing, selling, focus, matchCount, choice }, _c: Constants) => boothValue(choice, boothCall(boothSkill(framing, selling), focus, matchCount), focus),
  boundaryCases: [
    { input: { framing: 50, selling: 50, focus: 1 / 6, matchCount: 6, choice: 'call' }, expected: 1.06, note: 'average announcer, even focus: 1 + 0.12 × 0.5 × 1' },
    { input: { framing: 100, selling: 100, focus: 1, matchCount: 6, choice: 'call' }, expected: 1.12 * 1 + 0.12 * (2.449489742783178 - 1), note: 'top announcer, all focus on one match of 6: × sqrt(6) ≈ 1.29' },
    { input: { framing: 100, selling: 100, focus: 1, matchCount: 10, choice: 'call' }, expected: 1.3, note: 'focus multiplier caps at 2.5' },
    { input: { framing: 80, selling: 80, focus: 0.2, matchCount: 6, choice: 'sell' }, expected: 0.97, note: 'selling costs 3%' },
    { input: { framing: 80, selling: 80, focus: 0, matchCount: 6, choice: 'call' }, expected: 0.95, note: 'unfocused: 0.95 even when calling' },
  ],
});

export const sellEntry = defineEntry<SellInput, number>({
  id: 'match.booth.decision',
  specSection: '4.5',
  description: 'Whether the announcer sells or calls a phase, weighing the quality he\'d add by calling against his standing with the promoter, by his Promoter Loyalty.',
  formulaText: [
    'gain_call = w_k × Qbase_k (his estimate) × (booth_call − 0.97);  gain_sell = 0.2 × PROMO_VALUE;  wL = PromoterLoyalty/100',
    'logit P(Sell) = ANNOUNCER_LOGIT_SCALE × [wL × gain_sell − (1 − wL) × gain_call × QUALITY_SCALE]  (PROMO_VALUE, QUALITY_SCALE derived: D13)',
  ].join('\n'),
  constants: ['ANNOUNCER_LOGIT_SCALE', 'PROMO_VALUE', 'QUALITY_SCALE'],
  compute: sellProbability,
  boundaryCases: [
    { input: { weight: 0.4, qbaseEstimate: 0.5, callValue: 0.97, promoterLoyalty: 50 }, expected: (p) => p > 0.5, note: 'calling would add nothing: he sells' },
    { input: { weight: 0.4, qbaseEstimate: 0.5, callValue: 1.06, promoterLoyalty: 0 }, expected: (p) => p < 0.01, note: 'no loyalty to the promoter: he calls' },
    { input: { weight: 0.1, qbaseEstimate: 0.5, callValue: 1.06, promoterLoyalty: 100 }, expected: (p) => p > 0.99, note: 'total loyalty to the promoter: he sells' },
  ],
});

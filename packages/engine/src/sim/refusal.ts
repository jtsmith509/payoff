import type { Constants } from '@payoff/constants';
import { defineEntry } from '../registry/types';
import type { RngSource } from '../core/rng';
import type { MatchBooking } from '../model/types';
import { STIPULATION_RULES, withoutStip } from './stipulation';

/**
 * Backstage refusals, owner responses, the called bluff (spec §4.12) and
 * recovery after a double-cross (spec §4.13). The formulas live here; the tick
 * runs them (start of week, and right after a night, O5) and the owner's
 * choices come from his policy hooks (ai/backstage.ts). Every draw is on the
 * `refusal` stream (O16).
 */

const logistic = (x: number) => 1 / (1 + Math.exp(-x));

export interface RefusalInput {
  readonly doBusiness: number;
  readonly ego: number;
  readonly promoterLoyalty: number;
  readonly stakes: number;
  /** S_i > S_opponent. */
  readonly biggerStar: boolean;
  /** p_i plus the roster-wide precedent. */
  readonly precedent: number;
}

/** logit P(refuse) without the noise term. */
export function refusalLogit(i: RefusalInput, c: Constants): number {
  return c.REFUSAL_R0 + 2.5 * (50 - i.doBusiness) / 50 + 1.5 * (i.ego - 50) / 50 - 1.0 * (i.promoterLoyalty - 50) / 50
    + 1.0 * i.stakes + 0.8 * (i.biggerStar ? 1 : 0) + i.precedent;
}

/** One refusal check: 1 normal (the logit noise N(0, 0.5)) then 1 float, always both. */
export function rollRefusal(i: RefusalInput, c: Constants, rng: RngSource): { refused: boolean; p: number } {
  const p = logistic(refusalLogit(i, c) + 0.5 * rng.normal());
  return { refused: rng.nextFloat() < p, p };
}

export const refusalEntry = defineEntry<RefusalInput & { z: number }, number>({
  id: 'match.refusal',
  specSection: '4.12',
  description: 'The chance a wrestler booked to lose a significant match refuses backstage: unreliable, vain, disloyal wrestlers, high stakes, a bigger star being asked to lose, and refusals that have paid before all raise it.',
  formulaText: [
    'stakes = base × finish_mult;  base: loop main 0.3 · big show 1.0 · tentpole 1.5;  finish_mult: clean 1.0 · dirty 0.6 · DQ 0.3',
    'logit P(refuse) = REFUSAL_R0 + 2.5 × (50 − DB)/50 + 1.5 × (Ego − 50)/50 − 1.0 × (PromoterLoyalty − 50)/50',
    '                + 1.0 × stakes + 0.8 × [S_i > S_opponent] + (precedent_i + roster precedent) + 0.5 × N(0,1)',
    'checked once per booking at the start of the week, before the cards lock (`refusal`: 1 normal, then 1 float)',
  ].join('\n'),
  constants: ['REFUSAL_R0'],
  compute: ({ z, ...i }, c: Constants) => logistic(refusalLogit(i, c) + 0.5 * z),
  boundaryCases: [
    { input: { doBusiness: 70, ego: 50, promoterLoyalty: 50, stakes: 1, biggerStar: false, precedent: 0, z: 0 }, expected: 1 / (1 + Math.exp(3.75)), note: 'a trustworthy wrestler (DB 70) at a big show: logit −3.75 → 2.3% (REFUSAL_R0 tuned −6 → −3.75, O86)' },
    { input: { doBusiness: 30, ego: 70, promoterLoyalty: 50, stakes: 1, biggerStar: false, precedent: 0, z: 0 }, expected: 1 / (1 + Math.exp(1.15)), note: 'an unreliable one (DB 30, Ego 70): logit −1.15 → 24% per big match' },
    { input: { doBusiness: 50, ego: 50, promoterLoyalty: 50, stakes: 0.09, biggerStar: false, precedent: 0, z: 0 }, expected: 1 / (1 + Math.exp(3.66)), note: 'the worked week: an average wrestler losing a loop main event by DQ' },
    { input: { doBusiness: 30, ego: 70, promoterLoyalty: 50, stakes: 1, biggerStar: true, precedent: 1.1, z: 0 }, expected: (p) => p > 0.15, note: 'a bigger star with a history of refusals that paid' },
  ],
});

// ---- owner responses (§4.12) ------------------------------------------------

export type RefusalResponse = 'change_finish' | 'pay' | 'threaten' | 'call_bluff';

/** Pay him off: 2 × his trailing average weekly pay. */
export function payoffCost(trailingWeeklyPay: number): number {
  return Math.round(2 * Math.max(0, trailingWeeklyPay));
}

/** P(comply) with a threat = logistic(0.5 + 2 × (LockerRoomLeadership_owner − Ego_i)/50). */
export function threatComplyProbability(lockerRoomLeadership: number, ego: number): number {
  return logistic(0.5 + 2 * (lockerRoomLeadership - ego) / 50);
}

/** The probability a payoff resolves the refusal (otherwise it's treated as a called bluff). */
export const PAYOFF_RESOLVES = 0.9;

/**
 * "Change the finish" [override O65]: the refuser doesn't take the clean loss. A clean or dirty loss
 * becomes a DQ loss; an existing DQ loss becomes a DQ win for him. A planned blowoff is called off, and so is a
 * stipulation that can't end in a DQ: no DQ, the cage, loser leaves town (D150).
 */
export function changeFinish(m: MatchBooking, refuser: string): MatchBooking {
  const { blowoff: _drop, ...kept } = m;
  const stripped = m.stip && !STIPULATION_RULES[m.stip].finishes.includes('dq') ? withoutStip(kept) : kept;
  // A falls score keeps; a fall apiece needs a winner now (D207).
  const rest = stripped.falls === '1-1' ? { ...stripped, falls: '2-1' as const } : stripped;
  if (m.finish === 'dq') return { ...rest, plannedWinner: refuser, finish: 'dq' };
  return { ...rest, finish: 'dq' };
}

export const responseEntry = defineEntry<{ response: RefusalResponse; lockerRoomLeadership?: number; ego?: number; trailingPay?: number }, Record<string, number | string>>({
  id: 'match.refusal_response',
  specSection: '4.12',
  description: 'What each owner response to a refusal costs and does: change the finish, pay him off, threaten him, or call his bluff.',
  formulaText: [
    'change the finish: clean or dirty loss → DQ loss; DQ loss → DQ win for him; any blowoff is called off  [override O65];  refuser precedent +0.3; opponent Promoter Loyalty −2 and Affinity toward the refuser −5',
    'pay him off: cost = 2 × his trailing average weekly pay (retainer + payoffs, last 4 weeks of books); resolves with P = 0.9, else a called bluff; precedent +0.2',
    'threaten: P(comply) = logistic(0.5 + 2 × (LockerRoomLeadership_owner − Ego_i)/50); complies → loses as booked; refuses → a called bluff; Promoter Loyalty −8 either way',
    'call his bluff: booked as planned; his finish is decided by the double-cross formula',
    'draws (`refusal`): pay 1 float; threaten 1 float; a called bluff 1 float (its night)',
  ].join('\n'),
  constants: [],
  compute: ({ response, lockerRoomLeadership = 50, ego = 50, trailingPay = 0 }): Record<string, number | string> => {
    switch (response) {
      case 'pay': return { cost: payoffCost(trailingPay), resolves: PAYOFF_RESOLVES, precedent: 0.2 };
      case 'threaten': return { comply: threatComplyProbability(lockerRoomLeadership, ego), promoterLoyalty: -8 };
      case 'change_finish': return { precedent: 0.3, opponentLoyalty: -2, opponentAffinity: -5 };
      case 'call_bluff': return { precedent: 0 };
    }
  },
  boundaryCases: [
    { input: { response: 'pay', trailingPay: 6000 }, expected: { cost: 12000, resolves: 0.9, precedent: 0.2 }, note: 'pay: twice his $60 weekly pay' },
    { input: { response: 'threaten', lockerRoomLeadership: 50, ego: 50 }, expected: { comply: 1 / (1 + Math.exp(-0.5)), promoterLoyalty: -8 }, note: 'an even threat complies 62% of the time' },
    { input: { response: 'threaten', lockerRoomLeadership: 20, ego: 90 }, expected: (o) => (o.comply as number) < 0.1, note: 'a weak owner can\'t threaten a big ego' },
    { input: { response: 'change_finish' }, expected: { precedent: 0.3, opponentLoyalty: -2, opponentAffinity: -5 }, note: 'changing the finish teaches him refusing works' },
  ],
});

// ---- the called bluff (§4.12) -----------------------------------------------

export interface DoubleCrossInput {
  readonly doBusiness: number;
  readonly ego: number;
  readonly stakes: number;
}

export function doubleCrossLogit(i: DoubleCrossInput, c: Constants): number {
  return c.DOUBLE_CROSS_D0 + 3.0 * (50 - i.doBusiness) / 50 + 1.0 * (i.ego - 50) / 50 + 0.8 * i.stakes;
}

/** At the finish after a called bluff: 1 normal (N(0, 0.8) noise) then 1 float, always both. */
export function rollDoubleCross(i: DoubleCrossInput, c: Constants, rng: RngSource): { doubleCross: boolean; p: number } {
  const p = logistic(doubleCrossLogit(i, c) + 0.8 * rng.normal());
  return { doubleCross: rng.nextFloat() < p, p };
}

export const doubleCrossEntry = defineEntry<DoubleCrossInput & { z: number }, number>({
  id: 'match.double_cross',
  specSection: '4.12',
  description: 'After the owner calls his bluff, the chance the refuser double-crosses at the finish: unreliable and vain wrestlers at high stakes go through with it.',
  formulaText: [
    'logit P(double-cross) = DOUBLE_CROSS_D0 + 3.0 × (50 − DB)/50 + 1.0 × (Ego − 50)/50 + 0.8 × stakes + 0.8 × N(0,1)',
    'double-cross → his finish phase competes: §4.9 blown finish;  does business → loses as booked, DB +3, precedent −0.2',
    'decided once per called bluff, on a night drawn uniformly from the card\'s nights this week (`refusal`: 1 float when the bluff is called), or his next night in the match if he\'s out that night (`refusal`: 1 normal, then 1 float); other nights run normally  [override O66]',
  ].join('\n'),
  constants: ['DOUBLE_CROSS_D0'],
  compute: ({ z, ...i }, c: Constants) => logistic(doubleCrossLogit(i, c) + 0.8 * z),
  boundaryCases: [
    { input: { doBusiness: 50, ego: 50, stakes: 0, z: 0 }, expected: 1 / (1 + Math.exp(0.5)), note: 'an average wrestler, no stakes: 38% (DOUBLE_CROSS_D0 tuned −1.5 → −0.5, O86)' },
    { input: { doBusiness: 30, ego: 70, stakes: 1, z: 0 }, expected: 1 / (1 + Math.exp(-1.9)), note: 'the risky heel at a big show: logit −0.5 + 1.2 + 0.4 + 0.8 = 1.9 → 87%' },
    { input: { doBusiness: 90, ego: 30, stakes: 0.3, z: 0 }, expected: (p) => p < 0.05, note: 'a pro was bluffing (≈ 4.5%)' },
  ],
});

// ---- recovery (§4.13) --------------------------------------------------------

export interface RecoveryPlan {
  /** Story angle: 8 weeks of heat buildup × 1.3 and hype +0.05 for the offender–victim pair. */
  readonly storyAngle: boolean;
  /** Suspension length in weeks (2–8), or 0 for none. */
  readonly suspendWeeks: number;
  /** Make it right in the town where it happened (free if he's fired). */
  readonly makeItRight: boolean;
  /** Cut your losses: release him. */
  readonly fire: boolean;
  /** Not yet: have the booker look into it and decide next week (once; only after an outside call) [override O94]. The other fields are ignored. */
  readonly verify?: boolean;
}

/** Suspension effects, drawn when it starts (`refusal`: 2 normals). */
export function suspensionEffects(loyalty: number, ego: number, z1: number, z2: number): { doBusiness: number; promoterLoyalty: number } {
  return { doBusiness: 4 + 6 * z1 + 2 * (loyalty - 50) / 50, promoterLoyalty: -4 + 5 * z2 - 2 * (ego - 50) / 50 };
}

/** The firing: DB −20, Star Power × 0.6, Promoter Loyalty toward this promotion → 0. */
export const FIRING = { doBusiness: -20, starPowerMult: 0.6 } as const;

/** Make it right with a free return show: rent and payoffs, no gate (so rent's base only) plus that show's travel and production [override O67]. */
export function makeItRightCost(rentBase: number, travelC: number, productionC: number): number {
  return rentBase + travelC + productionC;
}

/** Precedent decays 50% per year: × 0.5^(1/52) each week. */
export const PRECEDENT_WEEKLY_DECAY = Math.pow(0.5, 1 / 52);

export const recoveryEntry = defineEntry<{ option: 'story_angle' | 'suspension' | 'make_it_right' | 'decline' | 'fire'; loyalty?: number; ego?: number; z1?: number; z2?: number }, Record<string, number>>({
  id: 'match.recovery',
  specSection: '4.13',
  description: 'What the owner can do after a double-cross: turn it into a story angle, suspend the offender, make it right with the town, or cut his losses.',
  formulaText: [
    'decided right after the night (O5), after every blown finish  [override O70]; suspension and firing take effect from the next night',
    'story angle: STORY_ANGLE_WEEKS (8) of heat buildup × 1.3 and hype +0.05 for the offender–victim pair, from next week; offender precedent +0.8, roster-wide precedent +0.2',
    'suspension (2–8 weeks: the rest of this week plus that many full weeks  [override O70]): not booked, no retainer;  ΔDB = N(+4, 6) + 2 × (Loyalty − 50)/50;  ΔPromoterLoyalty = N(−4, 5) − 2 × (Ego − 50)/50  (`refusal`: 2 normals)',
    'make it right (that town): a free return show costing rent base + travel + production, no gate  [override O67];  popularity +5;  declining: popularity −8',
    'cut your losses: release him; make it right becomes free (+5 at no cost);  his DB −20, Star Power × 0.6, Promoter Loyalty → 0',
    'precedent (personal and roster-wide) decays 50% a year: × 0.5^(1/52) weekly',
  ].join('\n'),
  constants: ['STORY_ANGLE_WEEKS'],
  compute: ({ option, loyalty = 50, ego = 50, z1 = 0, z2 = 0 }, c: Constants): Record<string, number> => {
    switch (option) {
      case 'story_angle': return { weeks: c.STORY_ANGLE_WEEKS, precedent: 0.8, rosterPrecedent: 0.2 };
      case 'suspension': return suspensionEffects(loyalty, ego, z1, z2);
      case 'make_it_right': return { popularity: 5 };
      case 'decline': return { popularity: -8 };
      case 'fire': return { doBusiness: FIRING.doBusiness, starPowerMult: FIRING.starPowerMult, popularity: 5 };
    }
  },
  boundaryCases: [
    { input: { option: 'story_angle' }, expected: { weeks: 8, precedent: 0.8, rosterPrecedent: 0.2 }, note: 'a story angle: 8 weeks, and it can happen again' },
    { input: { option: 'suspension', loyalty: 50, ego: 50, z1: 0, z2: 0 }, expected: { doBusiness: 4, promoterLoyalty: -4 }, note: 'an average suspension: DB +4, Promoter Loyalty −4' },
    { input: { option: 'suspension', loyalty: 100, ego: 100, z1: 0, z2: 0 }, expected: { doBusiness: 6, promoterLoyalty: -6 }, note: 'loyal wrestlers learn more; vain ones resent it more' },
    { input: { option: 'decline' }, expected: { popularity: -8 }, note: 'declining to make it right costs 8 popularity' },
    { input: { option: 'fire' }, expected: { doBusiness: -20, starPowerMult: 0.6, popularity: 5 }, note: 'firing him: make it right is free' },
  ],
});


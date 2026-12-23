import type { Constants } from '@payoff/constants';
import { defineEntry } from '../registry/types';
import { assertFinite, clamp } from '../core/numeric';
import { standingInput } from '../core/standing';
import type { RngSource } from '../core/rng';
import type { DialLevel } from '../model/types';
import { positionWeight, type PositionLabel } from '../sim/card';
import { alignMult, fHype } from '../match/quality';

/**
 * The draw (spec §5.2 appeal, §5.3 demand and attendance, §5.8 fans).
 */

export type DrawRule = 'names-v1';
export const NAMES = { SCALE: 2.7, FLAT: 0.25, REF: 420 } as const;

export function starDraw(a: number, b: number, rule?: DrawRule): number {
  return rule === 'names-v1'
    ? NAMES.SCALE * (NAMES.FLAT + (1 - NAMES.FLAT) * (a + b) / (2 * NAMES.REF))
    : 1 + 0.15 * (standingInput(a) + standingInput(b));
}

export interface MatchAppealInput {
  readonly draw?: DrawRule;
  readonly label: PositionLabel;
  readonly heat: number;
  readonly starPowerI: number;
  readonly starPowerJ: number;
  /** ALIGN_MULT for the booked orientation (§4.6). */
  readonly alignMult: number;
  /** f_hype for the match (§4.6). */
  readonly fHype: number;
}

/** match_appeal = w_pos × Heat^0.69 × starDraw × ALIGN_MULT × f_hype. */
export function matchAppeal(i: MatchAppealInput, c: Constants): number {
  return positionWeight(i.label, c) * Math.pow(i.heat, c.HEAT_APPEAL_EXP) * starDraw(i.starPowerI, i.starPowerJ, i.draw) * i.alignMult * i.fHype;
}

export interface ShowAppealInput {
  /** Appeal of each match on tonight's card. */
  readonly matchAppeals: readonly number[];
  readonly prestige: number;
  /** Owner's Promotion grade, 0–100. */
  readonly ownerPromotion: number;
  /** This week's promotion spend in dollars. */
  readonly promoSpend: number;
  /** The town's buzz, frozen at the start of the week. */
  readonly buzz: number;
  /** Shows already held in this town this week before this one (the normal weekly visit is not penalized). */
  readonly extraShows: number;
  /** How far the town believes the promotion's advertising: reputation/50 on [0, 2] (1 if omitted) [override O103]. */
  readonly trust?: number;
}

/** The three advertised matches are the three highest-appeal matches on the card [override O44]. */
export const ADVERTISED_MATCHES = 3;

/**
 * appeal_show = Σ(top-3 advertised) match_appeal × (1 + 0.10 × ln(1 + OrgPrestige))
 *             × (1 + 0.15 × (0.5 + Promotion/100) × ln(1 + promo_spend/PROMO_BASE) × trust) × exp(buzz) × fatigue
 * fatigue = 1 − 0.20 × (extra shows in this town this week);  trust = reputation/50 [override O103]
 */
export function showAppeal(i: ShowAppealInput, c: Constants): number {
  const top = [...i.matchAppeals].sort((a, b) => b - a).slice(0, ADVERTISED_MATCHES).reduce((a, b) => a + b, 0);
  const prestige = 1 + 0.1 * standingInput(i.prestige);
  const promo = 1 + 0.15 * (0.5 + clamp(i.ownerPromotion, 0, 100) / 100) * Math.log1p(Math.max(0, i.promoSpend) / c.PROMO_BASE) * clamp(i.trust ?? 1, 0, 2);
  const fatigue = Math.max(0, 1 - 0.2 * Math.max(0, i.extraShows));
  return top * prestige * promo * Math.exp(clamp(i.buzz, -1, 1)) * fatigue;
}

/** fans_m = population × FAN_SHARE × (0.6 + 0.8 × Pop_m/100) (spec §5.8). */
export function fans(population: number, popularity: number, c: Constants): number {
  return assertFinite(population, 'population') * c.FAN_SHARE * (0.6 + 0.8 * (clamp(popularity, 0, 100) / 100));
}

/** demand = fans × APPEAL_SCALE × appeal^0.8 × exp(−LAMBDA × (price/PRICE_REF − 1)) × reputation multiplier (1 if omitted) [override O103]. */
export function demand(fansM: number, appeal: number, priceDollars: number, c: Constants, repMult = 1): number {
  return fansM * c.APPEAL_SCALE * Math.pow(Math.max(0, appeal), 0.8) * Math.exp(-c.LAMBDA * (priceDollars / c.PRICE_REF - 1)) * repMult;
}

/** attendance = floor(min(capacity, demand × exp(0.10 × z)))  (O22), on the night's luck `z`. */
export function attendanceAt(demandM: number, capacity: number, z: number): number {
  return Math.floor(Math.min(capacity, Math.max(0, demandM) * Math.exp(0.1 * z)));
}

/** The same, drawing one normal for the night's luck. */
export function attendanceFrom(demandM: number, capacity: number, rng: RngSource): number {
  return attendanceAt(demandM, capacity, rng.normal());
}

/** Promotion spend in dollars for a dial (spec §5.6). */
export function promoSpendDollars(dial: DialLevel, c: Constants): number {
  return dial === 'low' ? c.PROMOTION_SPEND_LOW : dial === 'high' ? c.PROMOTION_SPEND_HIGH : c.PROMOTION_SPEND_NORMAL;
}

export { alignMult, fHype };

// ---- registry entries --------------------------------------------------------

export const appealEntry = defineEntry<{ matches: MatchAppealInput[]; show: Omit<ShowAppealInput, 'matchAppeals'> }, number>({
  id: 'econ.appeal',
  specSection: '5.2',
  description: 'How much a show draws: its three best-advertised matches (slot, heat, star power, alignment, hype), lifted by Prestige, promotion and buzz.',
  formulaText: [
    'match_appeal = w_pos × Heat^HEAT_APPEAL_EXP × (1 + 0.15 × (ln(1+S_i) + ln(1+S_j))) × ALIGN_MULT × f_hype',
    'names-v1 replaces the logarithmic Star Power term with 2.7 × (0.25 + 0.75 × (S_i + S_j) / 840)',
    'appeal_show = Σ(top-3 advertised) match_appeal × (1 + 0.10 × ln(1 + OrgPrestige)) × (1 + 0.15 × (0.5 + Promotion_owner/100) × ln(1 + promo_spend/PROMO_BASE) × trust_m) × exp(buzz_m) × fatigue_m',
    'advertised = the three highest-appeal matches on the card [override O44];  fatigue_m = 1 − 0.20 × (extra shows in town m this week)',
    'promo_spend = the weekly dial\'s spend, plus the event budget\'s night share at the tentpole;  trust_m = reputation_m/50 on [0, 2]  [override O103]',
  ].join('\n'),
  constants: ['HEAT_APPEAL_EXP', 'PROMO_BASE', 'W_POS_MAIN', 'W_POS_SEMI', 'W_POS_THIRD'],
  compute: ({ matches, show }, c: Constants) => showAppeal({ ...show, matchAppeals: matches.map((m) => matchAppeal(m, c)) }, c),
  boundaryCases: [
    {
      input: {
        matches: (['main', 'semi', 'third'] as const).map((label) => ({ label, heat: 1, starPowerI: 0, starPowerJ: 0, alignMult: 1, fHype: 1 })),
        show: { prestige: 0, ownerPromotion: 50, promoSpend: 0, buzz: 0, extraShows: 0 },
      },
      expected: 2, note: 'a plain card: main 1.0 + semi 0.6 + third 0.4 = 2.0',
    },
    {
      input: {
        matches: (['main', 'semi', 'third', 'fourth'] as const).map((label) => ({ label, heat: label === 'fourth' ? 4 : 1, starPowerI: 0, starPowerJ: 0, alignMult: 1, fHype: 1 })),
        show: { prestige: 0, ownerPromotion: 50, promoSpend: 0, buzz: 0, extraShows: 0 },
      },
      expected: 1 + 0.6 + 0.3 * Math.pow(4, 0.69), note: 'a red-hot feud in 4th (0.3 × 4^0.69 = 0.78) is advertised over the 3rd (0.4)',
    },
    {
      input: { matches: [{ label: 'main', heat: 1.72, starPowerI: 0, starPowerJ: 0, alignMult: 1, fHype: 1 }], show: { prestige: 0, ownerPromotion: 50, promoSpend: 0, buzz: 0, extraShows: 0 } },
      expected: (a) => Math.abs(a - 1.454) < 0.002, note: 'spec target: a six-week feud (Heat 1.72) draws ≈ +45%',
    },
    {
      input: { matches: [{ label: 'main', heat: 1, starPowerI: 0, starPowerJ: 0, alignMult: 1, fHype: 1 }], show: { prestige: 0, ownerPromotion: 50, promoSpend: 375, buzz: 0, extraShows: 0 } },
      expected: 1 + 0.15 * Math.log(2), note: 'normal promotion spend ($375 = PROMO_BASE, both ×5 with the costs, O87) at average Promotion: × (1 + 0.15 × ln 2)',
    },
    {
      input: { matches: [{ label: 'main', heat: 1, starPowerI: 0, starPowerJ: 0, alignMult: 1, fHype: 1 }], show: { prestige: 0, ownerPromotion: 50, promoSpend: 375, buzz: 0, extraShows: 0, trust: 0.5 } },
      expected: 1 + 0.075 * Math.log(2), note: 'a town at reputation 25 (trust 0.5) believes half the advertising [override O103]',
    },
    {
      input: { matches: [{ label: 'main', heat: 1, starPowerI: 0, starPowerJ: 0, alignMult: 1, fHype: 1 }], show: { prestige: Math.E - 1, ownerPromotion: 50, promoSpend: 0, buzz: 0.5, extraShows: 1 } },
      expected: 1.1 * Math.exp(0.5) * 0.8, note: 'Prestige e − 1 (+10%), buzz +0.5 (× e^0.5), a second show in town that week (× 0.8)',
    },
    {
      input: { matches: [{ label: 'main', heat: 1, starPowerI: Math.E - 1, starPowerJ: Math.E - 1, alignMult: 1, fHype: 1 }], show: { prestige: 0, ownerPromotion: 50, promoSpend: 0, buzz: 0, extraShows: 0 } },
      expected: 1.3, note: 'two stars with ln(1+S) = 1 each: × (1 + 0.15 × 2)',
    },
  ],
});

export const attendanceEntry = defineEntry<{ population: number; popularity: number; capacity: number; appeal: number; price: number }, { fans: number; priceFactor: number; demand: number; attendance: number }>({
  id: 'econ.attendance',
  specSection: '5.3',
  description: 'Fans in town times appeal, priced on exponential demand so the best price sits below a sellout; capped at the venue and rounded down.',
  formulaText: [
    'fans_m = population × FAN_SHARE × (0.6 + 0.8 × Pop_m/100)',
    'demand = fans_m × APPEAL_SCALE × appeal_show^0.8 × exp(−LAMBDA × (price/PRICE_REF − 1)) × (1 + REP_CROWD × (reputation_m − 50)/50)  [reputation: override O103]',
    'attendance = floor(min(capacity, demand × exp(0.10 × N(0,1))))  [override O22: round down]',
  ].join('\n'),
  constants: ['FAN_SHARE', 'APPEAL_SCALE', 'LAMBDA', 'PRICE_REF', 'REP_CROWD'],
  compute: ({ population, popularity, capacity, appeal, price }, c: Constants, rng?: RngSource) => {
    if (!rng) throw new Error('econ.attendance needs an RNG stream');
    const f = fans(population, popularity, c);
    const d = demand(f, appeal, price, c);
    return { fans: f, priceFactor: Math.exp(-c.LAMBDA * (price / c.PRICE_REF - 1)), demand: d, attendance: attendanceFrom(d, capacity, rng) };
  },
  boundaryCases: [
    { input: { population: 100_000, popularity: 50, capacity: 100_000, appeal: 1, price: 1.5 }, rng: { normals: [0] }, expected: (o) => o.fans === 3000 && o.priceFactor === 1, note: 'Pop 50: 3% of 100k are fans; the reference price leaves demand unscaled' },
    { input: { population: 100_000, popularity: 0, capacity: 100_000, appeal: 1, price: 1.5 }, rng: { normals: [0] }, expected: (o) => Math.abs(o.fans - 1800) < 1e-9, note: 'Pop 0 keeps 60% of the fan base' },
    { input: { population: 100_000, popularity: 100, capacity: 100_000, appeal: 1, price: 1.5 }, rng: { normals: [0] }, expected: (o) => Math.abs(o.fans - 4200) < 1e-9, note: 'Pop 100: 140%' },
    { input: { population: 100_000, popularity: 50, capacity: 100_000, appeal: 1, price: 3 }, rng: { normals: [0] }, expected: (o) => Math.abs(o.priceFactor - Math.exp(-0.8)) < 1e-12, note: 'doubling the price cuts demand by e^−0.8 (elasticity 0.8)' },
    { input: { population: 100_000, popularity: 50, capacity: 100_000, appeal: 2, price: 1.5 }, rng: { normals: [0] }, expected: (o) => o.demand > 0, note: 'appeal enters as appeal^0.8' },
    { input: { population: 10_000_000, popularity: 100, capacity: 600, appeal: 10, price: 0.5 }, rng: { normals: [3] }, expected: (o) => o.attendance === 600, note: 'never above capacity' },
    { input: { population: 100_000, popularity: 50, capacity: 100_000, appeal: 1, price: 1.5 }, rng: { normals: [0] }, expected: (o) => Number.isInteger(o.attendance) && o.attendance === Math.floor(o.demand), note: 'a head count: rounded down' },
  ],
});

import type { Constants } from '@payoff/constants';
import { defineEntry } from '../registry/types';
import { clamp } from '../core/numeric';
import { calendarWeek, type CalendarWeek } from '../sim/calendar';

/**
 * The December event budget and the towns' promotion reputation (D98, D109) [override O103].
 *
 * Each autumn the owner commits one budget for the tentpole, capped by cash on hand, split between
 * production (match quality on the night, with diminishing returns toward TENTPOLE_OCCASION_MULT) and
 * promotion (buzz in the tentpole town through the build weeks, then spend on the night).
 *
 * Every show makes a promise: its promotion spend and its advertised card set the stars fans expect. Falling
 * short costs the town's reputation in proportion to the shortfall and to √(spend/PROMO_BASE); beating it earns
 * a smaller gain. Reputation scales how well promotion works in the town (trust) and nudges its demand.
 */

const WEEKS_PER_YEAR = 52;

/** The commitment week: the first week of the first build month (month 12 − TENTPOLE_BUILD_MONTHS; week 40 by default). */
export function isEventBudgetWeek(cal: CalendarWeek, c: Constants): boolean {
  return cal.month === 12 - c.TENTPOLE_BUILD_MONTHS && cal.weekOfMonth === 1;
}

/** Week of the year of the commitment week and of the tentpole (both fixed by the calendar). */
export function eventWeeks(c: Constants): { commit: number; tentpole: number } {
  let commit = 0, tentpole = 0;
  for (let w = 1; w <= WEEKS_PER_YEAR; w++) {
    const cal = calendarWeek(w);
    if (!commit && isEventBudgetWeek(cal, c)) commit = w;
    if (cal.isTentpole) tentpole = w;
  }
  if (!commit || !tentpole || commit >= tentpole) throw new Error(`eventWeeks: no build window before the tentpole (TENTPOLE_BUILD_MONTHS ${c.TENTPOLE_BUILD_MONTHS})`);
  return { commit, tentpole };
}

/** Build weeks: the commitment week through the week before the tentpole. */
export function isBuildWeek(cal: CalendarWeek, c: Constants): boolean {
  const { commit, tentpole } = eventWeeks(c);
  return cal.weekOfYear >= commit && cal.weekOfYear < tentpole;
}

/**
 * What adjusting the event budget is worth this week [override O107]: the share of a raise that buys effect, and the
 * share of a cut refunded, each falling linearly from EARLY (the week after the commitment) to LATE (the week before
 * the tentpole). Outside the adjustment window both are 0.
 */
export function eventAdjustRates(cal: CalendarWeek, c: Constants): { raise: number; refund: number } {
  const { commit, tentpole } = eventWeeks(c);
  const wk = cal.weekOfYear;
  if (wk <= commit || wk >= tentpole) return { raise: 0, refund: 0 };
  const span = Math.max(1, tentpole - 1 - (commit + 1));
  const t = (wk - (commit + 1)) / span;
  return { raise: c.EVENT_RAISE_EARLY + (c.EVENT_RAISE_LATE - c.EVENT_RAISE_EARLY) * t, refund: c.EVENT_REFUND_EARLY + (c.EVENT_REFUND_LATE - c.EVENT_REFUND_EARLY) * t };
}

export const eventAdjustEntry = defineEntry<{ week: number }, { raise: number; refund: number }>({
  id: 'econ.event.adjust',
  specSection: '7.2',
  description: 'After the event budget is committed it can be raised or cut until the tentpole, at a cost that grows as December nears: a raise buys less, a cut refunds less.',
  formulaText: [
    't = (week − (commit + 1)) / (tentpole − 1 − (commit + 1)), for commit < week < tentpole',
    'raise share = EVENT_RAISE_EARLY + (EVENT_RAISE_LATE − EVENT_RAISE_EARLY) × t;  refund share = EVENT_REFUND_EARLY + (EVENT_REFUND_LATE − EVENT_REFUND_EARLY) × t',
    'a raise of $X costs $X and adds X × raise share to the budget; a cut of $Y takes Y from the budget and refunds Y × refund share  [override O107]',
  ].join('\n'),
  constants: ['EVENT_RAISE_EARLY', 'EVENT_RAISE_LATE', 'EVENT_REFUND_EARLY', 'EVENT_REFUND_LATE'],
  compute: ({ week }: { week: number }, c: Constants) => eventAdjustRates(calendarWeek(week), c),
  boundaryCases: [
    { input: { week: 41 }, expected: { raise: 0.9, refund: 0.85 }, note: 'the week after the commitment: 90¢ of effect per $1 raised, 85¢ back per $1 cut' },
    { input: { week: 50 }, expected: (o) => Math.abs(o.raise - 0.4) < 1e-9 && Math.abs(o.refund - 0.2) < 1e-9, note: 'the week before the tentpole: 40¢ and 20¢' },
    { input: { week: 40 }, expected: { raise: 0, refund: 0 }, note: 'the commitment week itself sets the budget; adjustments come after' },
    { input: { week: 51 }, expected: { raise: 0, refund: 0 }, note: 'tentpole week: too late' },
  ],
});

/** The promotion budget split into one build week's spend and the night's spend, in dollars. */
export function promotionPlan(promotionDollars: number, c: Constants): { weekly: number; night: number } {
  const { commit, tentpole } = eventWeeks(c);
  const night = promotionDollars * c.EVENT_PROMO_NIGHT_SHARE;
  return { weekly: (promotionDollars - night) / (tentpole - commit), night };
}

/** occasion = 1 + (TENTPOLE_OCCASION_MULT − 1) × (1 − e^(−production/EVENT_PROD_SCALE)). */
export function occasionLift(productionDollars: number, c: Constants): number {
  return 1 + (c.TENTPOLE_OCCASION_MULT - 1) * (1 - Math.exp(-Math.max(0, productionDollars) / c.EVENT_PROD_SCALE));
}

/** trust = reputation / 50, on [0, 2]: how much a town believes the promotion's advertising. */
export function trust(reputation: number): number {
  return clamp(reputation, 0, 100) / 50;
}

/** A build week's buzz in the tentpole town: EVENT_BUZZ_K × ln(1 + weekly/PROMO_BASE) × trust. */
export function buildBuzz(weeklyDollars: number, reputation: number, c: Constants): number {
  return c.EVENT_BUZZ_K * Math.log1p(Math.max(0, weeklyDollars) / c.PROMO_BASE) * trust(reputation);
}

/** Demand multiplier from reputation: 1 + REP_CROWD × (reputation − 50)/50. */
export function reputationDemand(reputation: number, c: Constants): number {
  return 1 + c.REP_CROWD * (clamp(reputation, 0, 100) - 50) / 50;
}

/** The plain card's advertised appeal (main 1.0 + semi 0.6 + third 0.4), the promise's reference. */
export const PLAIN_CARD_APPEAL = 2;

/** promised stars = REP_PROMISE_BASE + REP_PROMISE_PER_LOG × ln(1 + spend/PROMO_BASE) + REP_PROMISE_CARD × ln(advertised appeal/2). */
export function promisedStars(spendDollars: number, advertisedAppeal: number, c: Constants): number {
  return c.REP_PROMISE_BASE + c.REP_PROMISE_PER_LOG * Math.log1p(Math.max(0, spendDollars) / c.PROMO_BASE) + c.REP_PROMISE_CARD * Math.log(Math.max(1e-9, advertisedAppeal) / PLAIN_CARD_APPEAL);
}

export interface ShowPromise {
  /** Promotion spent selling this show, in dollars. */
  readonly spend: number;
  /** Appeal of the three advertised matches (before Prestige, promotion and buzz). */
  readonly advertisedAppeal: number;
  /** Mean credited stars of the advertised matches (credit by replacement, D112). */
  readonly delivered: number;
  /** The show was cancelled: a fixed penalty of REP_CANCEL_STARS, scaled by the spend, replaces the gap [override O104]. */
  readonly cancelled?: boolean;
}

/** One show's reputation change: REP_K × √(spend/PROMO_BASE) × gap, gap = delivered − promised on [−3, 3]; a gain counts REP_GAIN_SHARE. */
export function reputationChange(p: ShowPromise, c: Constants): number {
  const weight = Math.sqrt(Math.max(0, p.spend) / c.PROMO_BASE);
  if (p.cancelled) return -c.REP_K * weight * c.REP_CANCEL_STARS;
  const gap = promiseGap(p, c);
  return c.REP_K * weight * (gap < 0 ? gap : c.REP_GAIN_SHARE * gap);
}

/** delivered − promised, on [−3, 3] (0 for a cancelled show, whose penalty is fixed). */
export function promiseGap(p: ShowPromise, c: Constants): number {
  return p.cancelled ? 0 : clamp(p.delivered - promisedStars(p.spend, p.advertisedAppeal, c), -3, 3);
}

/** rep ← clamp(rep + Σ show changes − REP_REVERSION × (rep − 50), 0, 100), once a week. */
export function nextReputation(reputation: number, shows: readonly ShowPromise[], c: Constants): number {
  const delta = shows.reduce((a, s) => a + reputationChange(s, c), 0);
  return clamp(reputation + delta - c.REP_REVERSION * (reputation - 50), 0, 100);
}

// ---- registry entries --------------------------------------------------------

export const occasionEntry = defineEntry<{ production: number }, number>({
  id: 'econ.event_production',
  specSection: '7.2',
  description: 'The tentpole\'s production budget lifts its matches\' quality, with diminishing returns toward a ceiling; no budget, no lift.',
  formulaText: 'occasion = 1 + (TENTPOLE_OCCASION_MULT − 1) × (1 − e^(−production/EVENT_PROD_SCALE)) on tentpole matches; 1 elsewhere  [override O103, replacing O98\'s flat lift]',
  constants: ['TENTPOLE_OCCASION_MULT', 'EVENT_PROD_SCALE'],
  compute: ({ production }, c: Constants) => occasionLift(production, c),
  boundaryCases: [
    { input: { production: 0 }, expected: 1, note: 'no production budget: no lift' },
    { input: { production: 10000 }, expected: (x) => Math.abs(x - (1 + 0.3 * (1 - Math.exp(-1)))) < 1e-12, note: '$10,000 (the scale): 63% of the way to ×1.3 (retuned from $6,500 with the sellout rule, O104)' },
    { input: { production: 1e9 }, expected: (x) => Math.abs(x - 1.3) < 1e-9, note: 'a fortune buys no more than the ceiling' },
  ],
});

export const eventPromotionEntry = defineEntry<{ promotion: number; reputation: number }, { weekly: number; night: number; buzz: number }>({
  id: 'econ.event_promotion',
  specSection: '7.2',
  description: 'The tentpole\'s promotion budget: part spread over the build weeks as buzz in the tentpole town (worth less where fans distrust the promotion), the rest spent on the night.',
  formulaText: [
    'night = promotion × EVENT_PROMO_NIGHT_SHARE, added to the tentpole\'s promotion spend in appeal_show;  weekly = (promotion − night) / build weeks (the commitment week through the week before the tentpole: 11)',
    'each build week: buzz_tentpole_town += EVENT_BUZZ_K × ln(1 + weekly/PROMO_BASE) × trust;  trust = reputation/50 on [0, 2]  [override O103]',
  ].join('\n'),
  constants: ['EVENT_PROMO_NIGHT_SHARE', 'EVENT_BUZZ_K', 'PROMO_BASE', 'TENTPOLE_BUILD_MONTHS'],
  compute: ({ promotion, reputation }, c: Constants) => {
    const p = promotionPlan(promotion, c);
    return { ...p, buzz: buildBuzz(p.weekly, reputation, c) };
  },
  boundaryCases: [
    { input: { promotion: 0, reputation: 50 }, expected: { weekly: 0, night: 0, buzz: 0 }, note: 'no promotion budget' },
    { input: { promotion: 8250, reputation: 50 }, expected: (o) => o.night === 4125 && o.weekly === 375 && Math.abs(o.buzz - 0.02 * Math.LN2) < 1e-12, note: '$8,250: $4,125 on the night, $375 a build week for 11 weeks: + 0.02 × ln 2 buzz a week' },
    { input: { promotion: 8250, reputation: 0 }, expected: (o) => o.buzz === 0, note: 'a town that trusts nothing ignores the ads' },
    { input: { promotion: 8250, reputation: 100 }, expected: (o) => Math.abs(o.buzz - 0.04 * Math.LN2) < 1e-12, note: 'a trusting town doubles them' },
  ],
});

export const reputationEntry = defineEntry<{ reputation: number; shows: ShowPromise[] }, number>({
  id: 'econ.reputation',
  specSection: '5.8',
  description: 'A town\'s promotion reputation: each show promises stars by its promotion spend and advertised card; missing the promise costs trust in proportion to the spend, beating it earns a little back, and it drifts toward 50.',
  formulaText: [
    'promised = REP_PROMISE_BASE + REP_PROMISE_PER_LOG × ln(1 + spend/PROMO_BASE) + REP_PROMISE_CARD × ln(advertised appeal/2)',
    'advertised = the three highest-appeal matches of the card as announced; delivered = their mean credited stars: as advertised, its stars; with a substitute, stars × min(1, appeal now/appeal advertised); dropped, 0★; unrated, left out  [override O104]',
    'gap = clamp(delivered − promised, −3, 3);  change = REP_K × √(spend/PROMO_BASE) × (gap < 0 ? gap : REP_GAIN_SHARE × gap);  a cancelled show: −REP_K × √(spend/PROMO_BASE) × REP_CANCEL_STARS',
    'rep_m ← clamp(rep_m + Σ changes − REP_REVERSION × (rep_m − 50), 0, 100), weekly;  effects: trust = rep/50 scales the promotion term; demand × (1 + REP_CROWD × (rep − 50)/50)  [override O103]',
  ].join('\n'),
  constants: ['REP_PROMISE_BASE', 'REP_PROMISE_PER_LOG', 'REP_PROMISE_CARD', 'REP_K', 'REP_GAIN_SHARE', 'REP_REVERSION', 'REP_CANCEL_STARS', 'PROMO_BASE'],
  compute: ({ reputation, shows }, c: Constants) => nextReputation(reputation, shows, c),
  boundaryCases: [
    { input: { reputation: 50, shows: [] }, expected: 50, note: 'no show: unchanged at 50' },
    { input: { reputation: 80, shows: [] }, expected: 80 - 0.03 * 30, note: 'drifts 3% of the way back to 50 a week' },
    { input: { reputation: 50, shows: [{ spend: 0, advertisedAppeal: 2, delivered: 0 }] }, expected: 50, note: 'an unadvertised show promises nothing it can break' },
    { input: { reputation: 50, shows: [{ spend: 375, advertisedAppeal: 2, delivered: 1.6 + 0.3 * Math.LN2 }] }, expected: (x) => Math.abs(x - 50) < 1e-9, note: 'a normal week that delivers what it promised (1.6★ + 0.3 × ln 2)' },
    { input: { reputation: 50, shows: [{ spend: 375 * 25, advertisedAppeal: 2, delivered: 1.6 + 0.3 * Math.log(26) - 1 }] }, expected: (x) => Math.abs(x - 45) < 1e-9, note: 'a lavish night ($9,375) a star short of its promise: −1 × √25 = −5' },
    { input: { reputation: 50, shows: [{ spend: 375 * 25, advertisedAppeal: 2, delivered: 1.6 + 0.3 * Math.log(26) + 1 }] }, expected: (x) => Math.abs(x - 51.5) < 1e-9, note: 'a star better than promised earns 30% as much: +1.5' },
    { input: { reputation: 2, shows: [{ spend: 375 * 100, advertisedAppeal: 2, delivered: 0 }] }, expected: 0, note: 'clamped to 0' },
    { input: { reputation: 50, shows: [{ spend: 375 * 25, advertisedAppeal: 2, delivered: 0, cancelled: true }] }, expected: (x) => Math.abs(x - 47.5) < 1e-9, note: 'a cancelled $9,375 show: −0.5 × √25 = −2.5, smaller than a one-star miss [override O104]' },
  ],
});

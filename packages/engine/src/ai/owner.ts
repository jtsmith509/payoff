import type { Constants } from '@payoff/constants';
import { toCents, type Cents } from '../core/money';
import type { Division, OwnerArchetype, SaturdayHouse, ShowRecord, WeekRecord } from '../model/types';
import { DIVISION_DEPTH, legalPairCount } from '../sim/card';
import type { OwnerRosterEntry, OwnerView } from './view';
import { defineEntry } from '../registry/types';
import { calendarWeek, type CalendarWeek } from '../sim/calendar';
import type { VisitorAsk } from '../sim/attraction';
import type { BidsDecision } from '../sim/bids';
import { isEventBudgetWeek } from '../econ/event';
import { cents } from '../core/money';
import { committedPoints, judgedWorth, lastMonth, offerablePoints, PAYROLL, RAISE_CLEAR_WEEKS, sumPoints, type PayrollTable, type RenewalAnswer, type RenewalSituation } from '../econ/payroll';
import { promiseLimit } from '../econ/points-cap';
import type { RaiseAnswer } from '../econ/raise-talks';
import type { TitleCommission } from '../sim/title';
import { NEWCOMER_MATCHES, STYLE_BAND } from './style';

/**
 * The M1a owner (spec §7.1): one transparent budget rule, a pure function of
 * his view (brief §3.9). Dials stay at normal; the payoff % follows the
 * archetype (step 6).
 */

export interface OwnerDecisions {
  /** The ticket price for this week (unchanged unless it's a pricing week). */
  readonly ticketPrice: Cents;
  /**
   * Saturday's own price (D199), only under the admission rules: omitted keeps it, null drops it (Saturday follows the
   * road again).
   */
  readonly saturdayPrice?: Cents | null;
  /**
   * 'office' when Saturday's price is the office's own call (the AI owner's, or its proposal taken as it stood); absent,
   * the owner chose it, and the office leaves it alone until the owner changes it (the 0.54.0 review).
   */
  readonly saturdayBy?: 'office';
  /** A wrestler to release this week, or null. */
  readonly release: string | null;
  /** A prospect to hire from the pool this week, or null. */
  readonly hire: string | null;
  /** Economy 2. Additional moves in order after the first of each kind, reviewed and applied together. */
  readonly extraReleases?: readonly string[];
  readonly extraHires?: readonly string[];
  /**
   * The December event budget, committed only in the commitment week (the first week of the build window), at most
   * the cash on hand; omitted or null commits nothing this year (D98, D109) [override O103].
   */
  readonly eventBudget?: { readonly production: Cents; readonly promotion: Cents } | null;
  /**
   * A change to a committed event budget, in the weeks after the commitment and before the tentpole [override O107]:
   * positive cents raise a part (paid in full, worth the week's raise share), negative cents cut it (refunded at the
   * week's refund share). The AI owner never adjusts.
   */
  readonly eventBudgetChange?: { readonly production: number; readonly promotion: number } | null;
  /** Wrestlers to turn this week, face to heel or heel to face (D128 H4) [override O108]. The AI owner never turns. */
  readonly turns?: readonly string[];
  /**
   * Raises mid-term (D163), under personal deals: wrestlers to re-sign this week at their worth now, for a new term, their
   * weeks short cleared. Each must be paid under his worth, on a deal that isn't ending within the heads-up weeks.
   */
  readonly raises?: readonly string[];
  /** Under salary talks (D257): the other answers to a man who asked for a raise, less than his worth or a no. */
  readonly raiseTalks?: readonly RaiseAnswer[];
  /**
   * The promotion's first championship (D168), commissioned this week: its name and its crowning night. Only a promotion
   * without one; the AI owner never commissions.
   */
  readonly commission?: TitleCommission | null;
  /**
   * Television in the sandbox (D174): the answer to a station's offer in its letter's week (accept or decline; no answer
   * declines), or `off` to take a show on the air off after this week's episode. The AI owner never answers.
   */
  readonly television?: 'accept' | 'decline' | 'off' | null;
  /** A visiting star (D192): move his later dates, take his manager's counteroffer, or ask for a loss. The AI owner never asks. */
  readonly visitor?: VisitorAsk | null;
  /**
   * Signature moves (D196): wrestlers switched to Stan's other suggestion this week, under the move rules. The new move
   * starts over: no town knows it. The AI owner never switches.
   */
  readonly moves?: readonly { readonly id: string; readonly move: string }[];
  /** The Television Bids (D197): a counter, an answer, or the new market's Saturday. The AI owner never answers. */
  readonly bids?: BidsDecision | null;
}

export function bufferWeeks(a: OwnerArchetype, c: Constants): number {
  switch (a) {
    case 'old_schooler': return c.OWNER_BUFFER_WEEKS_OLD_SCHOOLER;
    case 'money_man': return c.OWNER_BUFFER_WEEKS_MONEY_MAN;
    case 'showman': return c.OWNER_BUFFER_WEEKS_SHOWMAN;
    case 'expansionist': return c.OWNER_BUFFER_WEEKS_EXPANSIONIST;
  }
}

export function rosterTarget(a: OwnerArchetype, c: Constants): number {
  return a === 'expansionist' ? c.ROSTER_TARGET_EXPANSIONIST : c.ROSTER_TARGET;
}

/** The owner reprices in the first week of each calendar month (spec §7.1 "monthly"), from the second month on. */
export function isPricingWeek(cal: CalendarWeek): boolean {
  return cal.week > 1 && cal.weekOfMonth === 1;
}

/** Contribution per loop show (gate + concessions − payoff pool − rent, spec §7.1) and mean loop occupancy over some shows. */
export function loopContribution(shows: readonly ShowRecord[]): { perShow: number; occupancy: number; shows: number } {
  let sum = 0, occ = 0, n = 0;
  for (const s of shows) {
    if (s.kind !== 'loop') continue;
    sum += s.gate + s.concessions - s.payoffPool - s.rent;
    occ += s.capacity > 0 ? s.attendance / s.capacity : 0;
    n++;
  }
  return { perShow: n ? sum / n : 0, occupancy: n ? occ / n : 0, shows: n };
}

/**
 * Pricing [override O56]: a hill-climb on contribution per loop show.
 * In a pricing week, split the books (newest first) into the run of shows at the current price p_B and the run
 * before it at the previous price p_A:
 * - both runs present: move toward the better: one more step past p_B if p_B did at least as well, else back to p_A;
 * - no earlier price in the books: probe a step up if loop occupancy ≥ 75%, else a step down.
 * Never below PRICE_FLOOR. Needs four weeks of books.
 */
export function nextPrice(price: Cents, cal: CalendarWeek, history: readonly WeekRecord[], c: Constants): Cents {
  if (!isPricingWeek(cal) || history.length < 4) return price;
  const step = toCents(c.PRICE_STEP);
  const floor = toCents(c.PRICE_FLOOR);
  const shows = history.flatMap((wk) => wk.shows).filter((s) => s.kind === 'loop').reverse();
  let k = 0;
  while (k < shows.length && shows[k]!.price === price) k++;
  const runB = shows.slice(0, k);
  const pA = k < shows.length ? shows[k]!.price : null;
  let m = k;
  while (pA !== null && m < shows.length && shows[m]!.price === pA) m++;
  const b = loopContribution(runB);
  if (b.shows === 0) return price;
  let target: number;
  if (pA !== null) {
    const a = loopContribution(shows.slice(k, m));
    target = b.perShow >= a.perShow ? price + Math.sign(price - pA) * step : pA;
  } else {
    target = price + (b.occupancy >= 0.75 ? step : -step);
  }
  return toCents(Math.max(floor, target) / 100);
}

const mean = (xs: readonly number[]) => (xs.length ? xs.reduce((x, y) => x + y, 0) / xs.length : 0);

/**
 * The road's price under the admission rules (D199; the 0.53.0 review): the same hill-climb as `nextPrice`, judged town
 * by town. A big-show week's loop skips Saturday's town, so two runs of weeks can hold different towns; each town that
 * played at both prices is set against itself, and the step follows the mean of those differences. With no town in
 * both runs the price holds.
 */
export function nextRoadPrice(price: Cents, cal: CalendarWeek, history: readonly WeekRecord[], c: Constants): Cents {
  if (!isPricingWeek(cal) || history.length < 4) return price;
  const step = toCents(c.PRICE_STEP);
  const floor = toCents(c.PRICE_FLOOR);
  const shows = history.flatMap((wk) => wk.shows).filter((s) => s.kind === 'loop').reverse();
  let k = 0;
  while (k < shows.length && shows[k]!.price === price) k++;
  const runB = shows.slice(0, k);
  const pA = k < shows.length ? shows[k]!.price : null;
  let m = k;
  while (pA !== null && m < shows.length && shows[m]!.price === pA) m++;
  if (runB.length === 0) return price;
  let target: number;
  if (pA !== null) {
    const runA = shows.slice(k, m);
    const towns = [...new Set(runB.map((s) => s.townId))].filter((t) => runA.some((s) => s.townId === t)).sort();
    if (!towns.length) return price;
    const diff = mean(towns.map((t) => loopContribution(runB.filter((s) => s.townId === t)).perShow - loopContribution(runA.filter((s) => s.townId === t)).perShow));
    target = diff >= 0 ? price + Math.sign(price - pA) * step : pA;
  } else {
    target = price + (loopContribution(runB).occupancy >= 0.75 ? step : -step);
  }
  return toCents(Math.max(floor, target) / 100);
}

/** Saturday's price climbs on houses (D199): a step up after this many sellouts in a row, a step down under `SATURDAY_THIN`. */
export const SATURDAY_SELLOUTS = 2;
export const SATURDAY_THIN = 0.85;

/**
 * Saturday's own price under the admission rules (D199), set in a big show's week from this Saturday's town's own
 * record (the 0.54.0 review: the books' eight weeks forgot a town's Saturday a month back). It starts from the price
 * that town last paid: a step up after two sellouts both at that price (two sellouts at different prices say less), a
 * step down when the last was under 85% full, otherwise held. A town with no Saturday on record says nothing either
 * way, so the setting is kept as it stands (the review: thin evidence doesn't erase it); the town's own record then
 * prices its next Saturday, and the next Saturday in Port Quinlan starts again from Port Quinlan's own. A result equal
 * to the road's leaves Saturday following the road (undefined). A price the owner chose (or the road's, chosen) is
 * the owner's: the office leaves it as it is (the 0.54.0 review's committed price before the Classic). A Saturday sold
 * on the air (I439) charges `saturdayBump` more, that night only: the record is read without it.
 */
export function nextSaturdayPrice(view: Pick<OwnerView, 'calendar' | 'saturdayPrice' | 'saturdayHouses' | 'saturdayBy' | 'sold'>, road: Cents, c: Constants): Cents | undefined {
  if (!view.calendar.isBigShowWeek || !officeSaturday(view)) return view.saturdayPrice;
  const houses = (view.saturdayHouses ?? []).slice(-SATURDAY_SELLOUTS), bump = saturdayBump(view.sold ?? 0, c);
  if (!houses.length) return bump ? cents((view.saturdayPrice ?? road) + bump) : view.saturdayPrice;
  const usual = (s: SaturdayHouse) => s.price - (s.bump ?? 0);
  const now = usual(houses.at(-1)!);
  const step = toCents(c.PRICE_STEP), floor = toCents(c.PRICE_FLOOR);
  const full = (s: SaturdayHouse) => (s.capacity > 0 ? s.attendance / s.capacity : 0);
  const next = houses.length === SATURDAY_SELLOUTS && houses.every((s) => full(s) >= 1 && usual(s) === now) ? now + step
    : full(houses.at(-1)!) < SATURDAY_THIN ? Math.max(floor, now - step) : now;
  return next + bump === road ? undefined : cents(next + bump);
}

/** What the office adds to a Saturday's price for a broadcast's lift (I439): the rise that would send the extra crowd home, in whole price steps. */
export function saturdayBump(lift: number, c: Pick<Constants, 'PRICE_REF' | 'LAMBDA' | 'PRICE_STEP'>): Cents {
  return cents(Math.max(0, Math.round((c.PRICE_REF * Math.log1p(lift)) / c.LAMBDA / c.PRICE_STEP)) * toCents(c.PRICE_STEP));
}

/** How much of the week's Saturday price is there for a broadcast (I439): the office's step, while the price is its own. `set` is the price as the week has it. */
export function soldExtra(view: Pick<OwnerView, 'calendar' | 'admission' | 'saturdayPrice' | 'saturdayHouses' | 'saturdayBy' | 'sold'>, set: Pick<OwnerView, 'saturdayPrice' | 'saturdayBy'>, road: Cents, c: Constants): Cents {
  if (!view.admission || view.sold === undefined || !officeSaturday(set)) return cents(0);
  return (set.saturdayPrice ?? road) === (nextSaturdayPrice(view, road, c) ?? road) ? saturdayBump(view.sold, c) : cents(0);
}

/** Whether Saturday's price is the office's to set: never set, or last set by the office (an older world's price is the owner's). */
export const officeSaturday = (v: Pick<OwnerView, 'saturdayPrice' | 'saturdayBy'>): boolean => v.saturdayBy === 'office' || (v.saturdayBy === undefined && v.saturdayPrice === undefined);

/**
 * The office's Saturday record after a week (the 0.54.0 review): each of the week's big shows appended to its town's,
 * keeping the last two, with what the office added for a broadcast (`bump`, I439). `seed` rebuilds an older world's
 * record from the books it still has.
 */
export function nextSaturdayHouses(houses: Readonly<Record<string, readonly SaturdayHouse[]>>, shows: readonly ShowRecord[], bump: Cents = cents(0)): Readonly<Record<string, readonly SaturdayHouse[]>> {
  const out: Record<string, readonly SaturdayHouse[]> = { ...houses };
  for (const s of shows) {
    if (s.kind === 'loop') continue;
    out[s.townId] = Object.freeze([...(out[s.townId] ?? []), Object.freeze({ week: s.week, price: s.price, attendance: s.attendance, capacity: s.capacity, ...(bump ? { bump } : {}), ...(s.air !== undefined ? { air: s.air } : {}) })].slice(-SATURDAY_SELLOUTS));
  }
  return Object.freeze(Object.fromEntries(Object.keys(out).sort().map((k) => [k, out[k]!])));
}
export const seedSaturdayHouses = (history: readonly WeekRecord[]): Readonly<Record<string, readonly SaturdayHouse[]>> => nextSaturdayHouses({}, history.flatMap((wk) => wk.shows));

/**
 * Value per cost of each roster wrestler [override O57]: his estimated incremental draw, the trailing weekly
 * gate + concessions × his share of the roster's (Star Power + 1) (Star Power drives match appeal, spec §5.2),
 * over his trailing weekly cost (retainer + payoffs, from the books).
 */
export function valuePerCost(view: OwnerView): Array<{ id: string; vpc: number }> {
  const recent = view.history.slice(-4);
  const revenue = mean(recent.map((wk) => wk.shows.reduce((x, s) => x + s.gate + s.concessions, 0)));
  const active = view.roster.filter((r) => r.status === 'active');
  const total = active.reduce((x, r) => x + r.starPower + 1, 0);
  // One leaving at the week's end (D160) still earns this week, but isn't a candidate for release.
  return active.filter((r) => !r.leaving).map((r) => {
    const value = total > 0 ? (revenue * (r.starPower + 1)) / total : 0;
    const cost = Math.max(1, mean(recent.map((wk) => wk.pay[r.id] ?? 0)));
    return { id: r.id, vpc: value / cost };
  });
}

const estSum = (r: OwnerRosterEntry) => r.est.physicality + r.est.storytelling + r.est.persona;

export function eventSpendShare(a: OwnerArchetype, c: Constants): number {
  switch (a) {
    case 'old_schooler': return c.EVENT_SPEND_SHARE_OLD_SCHOOLER;
    case 'money_man': return c.EVENT_SPEND_SHARE_MONEY_MAN;
    case 'showman': return c.EVENT_SPEND_SHARE_SHOWMAN;
    case 'expansionist': return c.EVENT_SPEND_SHARE_EXPANSIONIST;
  }
}

export function eventProductionShare(a: OwnerArchetype, c: Constants): number {
  switch (a) {
    case 'old_schooler': return c.EVENT_PROD_SHARE_OLD_SCHOOLER;
    case 'money_man': return c.EVENT_PROD_SHARE_MONEY_MAN;
    case 'showman': return c.EVENT_PROD_SHARE_SHOWMAN;
    case 'expansionist': return c.EVENT_PROD_SHARE_EXPANSIONIST;
  }
}

/**
 * The AI owner's December event budget (D98 A5, D109) [override O103], decided in the commitment week:
 * budget = EVENT_SPEND_SHARE[archetype] × spare cash (cash − buffer), split production/promotion by archetype: rich
 * promotions go bigger. Nothing below $1 or before four weeks of books.
 */
export function eventBudgetPolicy(view: OwnerView, buffer: number, c: Constants): { production: Cents; promotion: Cents } | null {
  if (!isEventBudgetWeek(view.calendar, c) || view.history.length < 4) return null;
  const budget = Math.floor(eventSpendShare(view.archetype, c) * Math.max(0, view.cash - buffer));
  if (budget < 100) return null;
  let production = Math.floor(budget * eventProductionShare(view.archetype, c));
  let promotion = budget - production;
  // A tentpole that sold out last year needs fewer ads: keep EVENT_SELLOUT_PROMO_KEEP of the promotion, the rest goes to production (D112) [override O104].
  const last = view.lastTentpole;
  if (last && last.capacity > 0 && last.attendance >= last.capacity) {
    const keep = Math.floor(promotion * c.EVENT_SELLOUT_PROMO_KEEP);
    production += promotion - keep;
    promotion = keep;
  }
  return { production: production as Cents, promotion: promotion as Cents };
}

/** The books without one-time spending (the event budget): what the owner forecasts from [override O104]. */
const recurringOutflow = (wk: WeekRecord) => wk.outflow - (wk.oneTime ?? 0);
const recurringNet = (wk: WeekRecord) => wk.net + (wk.oneTime ?? 0) - (wk.oneTimeIn ?? 0);

/**
 * The weekly budget rule [overrides O56–O58]:
 * - price: `nextPrice` (monthly);
 * - buffer = buffer weeks (by archetype) × trailing mean weekly recurring outflow; forecast cash = cash + 4 × trailing mean
 *   weekly recurring net (one-time spending such as the event budget left out) [override O104];
 * - below ROSTER_FLOOR_HARD active wrestlers, hire the best estimated prospect whatever his cash; below ROSTER_FLOOR, hire
 *   if he isn't losing money or has FLOOR_RUNWAY_WEEKS of recurring outflow in cash [overrides O101, O104];
 * - release the lowest value-per-cost active wrestler when cash < buffer and the trailing weekly net is negative
 *   (he's burning cash, not just short of it), never going below ROSTER_FLOOR active [override O101];
 * - otherwise hire the best estimated prospect (Physicality + Storytelling + Persona) when the active roster is below
 *   target (12; Expansionist 14) and forecast cash > buffer;
 * - at most one roster move a week, and none before a month of books;
 * - in the commitment week, the December event budget (`eventBudgetPolicy`) [override O103].
 */
export function ownerPolicy(view: OwnerView, c: Constants): OwnerDecisions {
  // Under the admission rules (D199) the road is priced town by town, and Saturday on its own houses.
  const ticketPrice = view.admission ? nextRoadPrice(view.ticketPrice, view.calendar, view.history, c) : nextPrice(view.ticketPrice, view.calendar, view.history, c);
  const sat = view.admission ? nextSaturdayPrice(view, ticketPrice, c) : undefined;
  const saturday = view.admission && sat !== view.saturdayPrice ? { saturdayPrice: sat ?? null, saturdayBy: 'office' as const } : {};
  const recent = view.history.slice(-4);
  if (recent.length < 4) return { ticketPrice, ...saturday, release: null, hire: null };
  const buffer = bufferWeeks(view.archetype, c) * mean(recent.map(recurringOutflow));
  const eventBudget = eventBudgetPolicy(view, buffer, c);
  // A Saturday promised on the air waits for its two names, even when seeing them free
  // has offset the extra tickets. Reconsider the release after the date rather than cutting a substitute.
  const proposed = rosterMoves(view, c, ticketPrice, recent, buffer);
  const moves = proposed.release && view.soldPair?.includes(proposed.release) ? { ...proposed, release: null } : proposed;
  const raises = raisePolicy(view, ownerPayroll(view), moves.release, moves.hire);
  return { ...moves, ...saturday, ...(eventBudget ? { eventBudget } : {}), ...(raises.length ? { raises } : {}) };
}

const ownerPayroll = (view: OwnerView) => view.pointLimit === undefined ? PAYROLL[1] : PAYROLL[2];

/** Room for the replacement contract, with every other deal still on the books this week. */
export function renewalRoom(view: OwnerView, wrestlerId: string): number {
  const limit = promiseLimit(view);
  return limit === undefined ? Infinity : sumPoints([limit, -committedPoints(view.roster.filter((r) => r.id !== wrestlerId))]);
}

/**
 * The AI owner's raises (D163): a sore wrestler (short past the grace period) whose deal isn't ending soon gets a raise
 * to his worth, the sorest first, while the projected pay stays inside AI_AFFORD_SHARE of recurring revenue. Under the
 * legacy economy no one has a deal, so no one is raised.
 */
export function raisePolicy(view: OwnerView, t: PayrollTable, releasing: string | null = null, hiring: string | null = null): string[] {
  const month = lastMonth(view.history);
  if (!month) return [];
  const { revenue } = month;
  let { pay } = month;
  const sore = view.roster.filter((r) => r.status === 'active' && r.deal && !r.leaving && r.id !== releasing && r.deal.weeksShort > t.UNDERPAY_GRACE
    && r.deal.endsWeek > view.calendar.week + RAISE_CLEAR_WEEKS && judgedWorth(r.deal.worth, r.deal) > r.deal.guarantee)
    .sort((a, b) => judgedWorth(b.deal!.worth, b.deal!) / b.deal!.guarantee - judgedWorth(a.deal!.worth, a.deal!) / a.deal!.guarantee || (a.id < b.id ? -1 : 1));
  const out: string[] = [];
  const limit = promiseLimit(view);
  let room = limit === undefined ? Infinity : sumPoints([
    limit, -committedPoints(view.roster.filter((r) => r.id !== releasing)), -(view.pool.find((p) => p.id === hiring)?.ask?.points ?? 0),
  ]);
  for (const r of sore) {
    const change = r.deal!.worth - r.deal!.guarantee;
    if ((pay + change) / revenue > t.AI_AFFORD_SHARE) continue;
    if (view.pointLimit !== undefined) {
      if (r.raisePoints === undefined) continue;
      const left = sumPoints([room, r.deal!.points, -r.raisePoints]);
      // A raise that adds no points promises nothing new, so it fits even over the owner's cap (I525).
      if (left < 0 && r.raisePoints > r.deal!.points) continue;
      room = left;
    }
    out.push(r.id);
    pay += change;
  }
  return out.sort();
}

/** The view with only the prospects he can take: inside the point limit, or what the sandbox's opening allowance (D135) can still pay for. */
function withinReach(view: OwnerView): OwnerView {
  const al = view.allowance;
  const limit = promiseLimit(view), room = limit === undefined ? undefined : sumPoints([limit, -committedPoints(view.roster)]);
  return room !== undefined ? { ...view, pool: view.pool.filter((p) => p.ask && p.ask.points <= room) }
    : al ? { ...view, pool: view.pool.filter((p) => (al.charges[p.id] ?? Infinity) <= al.left) } : view;
}
/**
 * The prospect he'd sign first, by his estimates. The roster philosophy (D158, step 2): among prospects within STYLE_BAND of
 * the best, Develop prospects takes the youngest (the most development ahead) and Veteran-led the oldest. Every prospect is a
 * newcomer, so age is the evidence the office has; Mixed takes the best, as before.
 */
function bestProspect(view: OwnerView, xs: readonly OwnerRosterEntry[]): OwnerRosterEntry | undefined {
  const r = [...xs].sort((x, y) => estSum(y) - estSum(x) || (x.id < y.id ? -1 : 1)), top = r[0];
  if (!top || !view.rosterStyle) return top;
  const age = (x: OwnerRosterEntry) => x.age ?? 0;
  const older = view.rosterStyle === 'veteran' ? 1 : -1;
  return r.filter((x) => estSum(x) >= (1 - STYLE_BAND) * estSum(top))
    .sort((x, y) => older * (age(y) - age(x)) || estSum(y) - estSum(x) || (x.id < y.id ? -1 : 1))[0];
}
/** Whom he likes best of those looking for work and within reach, whether or not he'd sign anybody this week (I519). */
export const likedProspect = (view: OwnerView): string | null => { const v = withinReach(view); return bestProspect(v, v.pool)?.id ?? null; };

function rosterMoves(view0: OwnerView, c: Constants, ticketPrice: Cents, recent: readonly WeekRecord[], buffer: number): OwnerDecisions {
  const view = withinReach(view0);
  const forecast = view.cash + 4 * mean(recent.map(recurringNet));
  // Next week's roster (D160): a wrestler leaving at the week's end, his deal not renewed, doesn't count toward a floor.
  const active = view.roster.filter((r) => r.status === 'active' && !r.leaving);
  const losing = mean(recent.map(recurringNet)) < 0;
  const best = (xs: readonly OwnerRosterEntry[]) => bestProspect(view, xs);
  // In a mixed world (D144): a division below DIVISION_DEPTH on the roster is short, thinnest first. When he hires, a
  // short division's best prospect comes first; and he may hire one to restore cover when he can afford it.
  const mixed = view.roster.some((r) => r.division !== undefined);
  const div = (r: OwnerRosterEntry): Division => r.division ?? 'men';
  const depth = (d: Division) => view.roster.filter((r) => div(r) === d && !r.leaving).length;
  const short = mixed ? (['men', 'women'] as const).filter((d) => depth(d) < DIVISION_DEPTH).sort((x, y) => depth(x) - depth(y)) : [];
  const shortHire = short.map((d) => best(view.pool.filter((p) => div(p) === d))).find((p) => p !== undefined);
  const firstHire = () => (shortHire ?? best(view.pool)!);
  // The floor [overrides O101, O104, D112]: below the hard floor he always hires, whatever it costs him; up to the soft
  // floor he hires only if he isn't losing money or has the runway.
  const runway = view.cash >= c.FLOOR_RUNWAY_WEEKS * mean(recent.map(recurringOutflow));
  if (view.pool.length > 0 && (active.length < c.ROSTER_FLOOR_HARD || (active.length < c.ROSTER_FLOOR && (!losing || runway)))) {
    return { ticketPrice, release: null, hire: firstHire().id };
  }
  if (view.cash < buffer && losing && active.length > Math.max(2 * c.MIN_CARD_MATCHES, c.ROSTER_FLOOR)) {
    // In a mixed world he never releases from a division at or below its depth, nor below a full card of legal pairs.
    // Under Develop prospects (D158, I240) he never releases a newcomer: they're the roster he's building.
    const keeps = (id: string) => {
      const r = view.roster.find((x) => x.id === id)!;
      if (view.pointLimit !== undefined && !r.deal) return false;
      if (view.rosterStyle === 'develop' && r.careerMatches !== undefined && r.careerMatches < NEWCOMER_MATCHES) return false;
      if (!mixed) return true;
      if (depth(div(r)) <= DIVISION_DEPTH) return false;
      return legalPairCount(active.filter((x) => x.id !== id).map(div)) >= c.MIN_CARD_MATCHES;
    };
    const worst = valuePerCost(view).filter((x) => keeps(x.id)).sort((x, y) => x.vpc - y.vpc || (x.id < y.id ? -1 : 1))[0];
    return { ticketPrice, release: worst?.id ?? null, hire: null };
  }
  if (shortHire && forecast > buffer) return { ticketPrice, release: null, hire: shortHire.id };
  if (active.length < rosterTarget(view.archetype, c) && forecast > buffer && view.pool.length > 0) {
    return { ticketPrice, release: null, hire: firstHire().id };
  }
  return { ticketPrice, release: null, hire: null };
}

/**
 * The AI owner's renewal (D156, D157; the plan's step 2), decided by archetype within two hard limits:
 * - he signs at the ask when losing the wrestler would leave fewer than a legal card, a division at or below its depth,
 *   or the roster at its floor. If the point limit binds, he offers the full guarantee and as many points as fit;
 * - he judges what he can afford from recurring cash flow and runway, never from one week's profit.
 * Within those:
 * - his projected pay is the trailing mean weekly pay, plus the guarantees already added this week, plus this renewal's
 *   change; affordable while it stays inside AI_AFFORD_SHARE of trailing recurring revenue (gate + concessions);
 * - value per cost: the wrestler's share of revenue by Star Power over the offered guarantee plus the payoffs his new points
 *   would earn, scaled from his recent payoffs;
 * - the Old-Schooler keeps a headliner (one of the top AI_HEADLINERS by Star Power) at his ask whenever he has the runway;
 * - the Money Man counters anyone whose value per cost is under the roster's median;
 * - a losing owner short of his buffer lets go a wrestler under the median he can spare;
 * - otherwise he accepts when affordable and counters (AI_COUNTER_G, AI_COUNTER_P of the ask) when not.
 */
export function renewalPolicy(view: OwnerView, s: RenewalSituation, c: Constants, t: PayrollTable = ownerPayroll(view)): RenewalAnswer {
  if (s.talk) return talksPolicy(view, s, c, t);
  const room = renewalRoom(view, s.wrestlerId);
  if (room <= 0) return { kind: 'let_go' };
  const accept: RenewalAnswer = s.ask.points <= room ? { kind: 'accept' } : { kind: 'counter', guarantee: s.ask.guarantee, points: room };
  const recent = view.history.slice(-4);
  const active = view.roster.filter((r) => r.status === 'active');
  const me = view.roster.find((r) => r.id === s.wrestlerId);
  if (!me) return accept;
  // The hard limit: can he be spared from next week's roster? Those already leaving this week don't count (D160).
  const spare = canSpare(view, me, c);
  if (!spare || recent.length < 4) return accept;
  const outflow = mean(recent.map(recurringOutflow));
  const losing = mean(recent.map(recurringNet)) < 0;
  const runway = view.cash >= c.FLOOR_RUNWAY_WEEKS * outflow;
  const buffer = bufferWeeks(view.archetype, c) * outflow;
  const revenue = mean(recent.map((wk) => wk.shows.reduce((x, sh) => x + sh.gate + sh.concessions, 0)));
  const pay = mean(recent.map((wk) => Object.values(wk.pay).reduce((x, v) => x + v, 0)));
  const change = s.ask.guarantee - s.deal.guarantee;
  const affordable = revenue > 0 && (pay + s.committed + change) / revenue <= t.AI_AFFORD_SHARE;
  // Value per cost at his ask, against the roster's.
  const total = active.reduce((x, r) => x + r.starPower + 1, 0);
  const vpc = (r: OwnerRosterEntry, guarantee: number, points: number | null): number => {
    const value = total > 0 ? (revenue * (r.starPower + 1)) / total : 0;
    const paid = mean(recent.map((wk) => wk.pay[r.id] ?? 0));
    const g0 = r.deal?.guarantee ?? 0;
    const payoffs = Math.max(0, paid - g0) * (points !== null && r.deal ? points / r.deal.points : 1);
    return value / Math.max(1, guarantee + payoffs);
  };
  const mine = vpc(me, s.ask.guarantee, s.ask.points);
  const all = active.map((r) => (r.id === me.id ? mine : vpc(r, r.deal?.guarantee ?? 0, null))).sort((a, b) => a - b);
  const median = all[Math.floor(all.length / 2)] ?? mine;
  const counter: RenewalAnswer = {
    kind: 'counter',
    guarantee: cents(Math.max(t.FLOOR * 100, Math.round((s.ask.guarantee * t.AI_COUNTER_G) / 100) * 100)),
    points: view.pointLimit === undefined ? Math.round(s.ask.points * t.AI_COUNTER_P * 1000) / 1000
      : Math.min(room, offerablePoints(s.ask.points * t.AI_COUNTER_P)),
  };
  const headliner = [...active].sort((a, b) => b.starPower - a.starPower || (a.id < b.id ? -1 : 1)).slice(0, t.AI_HEADLINERS).some((r) => r.id === me.id);
  if (view.archetype === 'old_schooler' && headliner && (runway || !losing)) return accept;
  if (losing && view.cash < buffer && mine < median) return { kind: 'let_go' };
  // The Money Man haggles over a big raise he'd get less from than the roster's median, not a fair, affordable renewal (D160).
  const near = change <= t.AI_NEAR_RAISE * s.deal.guarantee;
  if (view.archetype === 'money_man' && mine < median && !(affordable && near)) return counter;
  return affordable ? accept : counter;
}

/** Salary talks (D253): how the office bargains. */
const OFFICE_TALKS = Object.freeze({
  /** The best draws he won't lose over money the books can stand: cash for this many weeks, and the change earned every week. */
  STARS: 3, STAR_WEEKS: 8,
  /** A new man reaches what his work says he'll draw in this many weeks of the year's 52, from what he draws today. */
  BUILD_WEEKS: 26,
  /** Half a year for a man on the way down, at this share of his ask. */
  SHORT_G: 0.9, SHORT_P: 1,
});

/**
 * The AI owner in salary talks (D253, I523). He signs at the ask what he can afford and is worth having, bargains when it's
 * too much, and answers a last price once. He never loses one of his three best draws over a price the books can stand,
 * and lets nobody else go at his last price without a better man to spend it on: what a prospect would draw over the
 * year, building included, for the same money. A man past 36 on the way down is offered half a year.
 */
function talksPolicy(view: OwnerView, s: RenewalSituation, c: Constants, t: PayrollTable): RenewalAnswer {
  const room = renewalRoom(view, s.wrestlerId), price = s.last?.price ?? s.ask, points = s.ask.points > room ? room : s.ask.points;
  const letGo: RenewalAnswer = { kind: 'let_go' };
  if (room <= 0) return letGo;
  // With no room for his points he's offered the ones that fit, and names what the rest is worth to him in dollars.
  const pay: RenewalAnswer = price.points <= room ? { kind: 'accept' } : { kind: 'counter', guarantee: s.ask.guarantee, points };
  const recent = view.history.slice(-4), active = view.roster.filter((r) => r.status === 'active'), me = view.roster.find((r) => r.id === s.wrestlerId);
  if (!me || !canSpare(view, me, c) || recent.length < 4) return pay;
  const net = mean(recent.map(recurringNet)), outflow = mean(recent.map(recurringOutflow)), losing = net < 0;
  const revenue = mean(recent.map((wk) => wk.shows.reduce((x, sh) => x + sh.gate + sh.concessions, 0)));
  const spent = mean(recent.map((wk) => Object.values(wk.pay).reduce((x, v) => x + v, 0)));
  const cost = (g: number, p: number) => g + p * s.talk!.perPoint;
  const change = s.committed + cost(price.guarantee, price.points) - cost(s.deal.guarantee, s.deal.points);
  const affordable = revenue > 0 && (spent + change) / revenue <= t.AI_AFFORD_SHARE;
  const stands = net >= Math.max(0, change) && view.cash >= OFFICE_TALKS.STAR_WEEKS * (outflow + Math.max(0, change));
  const byDraw = [...active].sort((a, b) => b.starPower - a.starPower || (a.id < b.id ? -1 : 1));
  const top = (n: number) => byDraw.slice(0, n).some((r) => r.id === me.id);
  const star = top(OFFICE_TALKS.STARS) && stands;
  const keeps = view.archetype === 'old_schooler' && top(t.AI_HEADLINERS) && (view.cash >= c.FLOOR_RUNWAY_WEEKS * outflow || !losing);
  // What the same money buys: the prospects who ask no more than he does, by what they'd draw over the year.
  const rates = active.map((r) => r.starPower / Math.max(1, estSum(r))).sort((a, b) => a - b), rate = rates[Math.floor(rates.length / 2)] ?? 0;
  const early = OFFICE_TALKS.BUILD_WEEKS / 52 / 2;
  const overYear = (r: OwnerRosterEntry) => early * r.starPower + (1 - early) * Math.max(r.starPower, rate * estSum(r));
  const better = withinReach({ ...view, roster: view.roster.filter((r) => r.id !== me.id) }).pool
    .some((p) => p.ask && cost(p.ask.guarantee, p.ask.points) <= cost(price.guarantee, price.points) && overYear(p) > me.starPower);
  const strapped = losing && view.cash < bufferWeeks(view.archetype, c) * outflow;
  if (s.last) return star || keeps || (!better && (affordable || !strapped)) ? pay : letGo;
  const perDollar = (r: OwnerRosterEntry, g: number, p: number) => (r.starPower + 1) / Math.max(1, cost(g, p));
  const mine = perDollar(me, s.ask.guarantee, s.ask.points);
  const all = active.map((r) => (r.id === me.id ? mine : perDollar(r, r.deal?.guarantee ?? 0, r.deal?.points ?? 0))).sort((a, b) => a - b);
  const under = mine < (all[Math.floor(all.length / 2)] ?? mine);
  if (star || keeps) return pay;
  if (strapped && under && better) return letGo;
  const offer = (g: number, p: number, weeks?: 26): RenewalAnswer => ({
    kind: 'counter', guarantee: cents(Math.max(t.FLOOR * 100, Math.round((s.ask.guarantee * g) / 100) * 100)),
    points: Math.min(room, offerablePoints(s.ask.points * p)), ...(weeks ? { weeks } : {}),
  });
  if (s.talk!.short) return offer(OFFICE_TALKS.SHORT_G, OFFICE_TALKS.SHORT_P, 26);
  const near = change - s.committed <= t.AI_NEAR_RAISE * cost(s.deal.guarantee, s.deal.points);
  if (view.archetype === 'money_man' && under && !(affordable && near)) return offer(t.AI_COUNTER_G, t.AI_COUNTER_P);
  return affordable ? pay : offer(t.AI_COUNTER_G, t.AI_COUNTER_P);
}

/** Next week's roster can do without him (D160): still over the floor, a legal card and his division's depth. */
function canSpare(view: OwnerView, me: OwnerRosterEntry, c: Constants): boolean {
  const mixed = view.roster.some((r) => r.division !== undefined), div = (r: OwnerRosterEntry): Division => r.division ?? 'men';
  const others = view.roster.filter((r) => r.status === 'active' && r.id !== me.id && !r.leaving);
  return others.length >= Math.max(c.ROSTER_FLOOR, 2 * c.MIN_CARD_MATCHES)
    && legalPairCount(others.map((r) => (mixed ? div(r) : undefined))) >= c.MIN_CARD_MATCHES
    && (!mixed || view.roster.filter((r) => div(r) === div(me) && !r.leaving).length > DIVISION_DEPTH);
}

// ---- registry ----------------------------------------------------------------

/** A week of books with `shows` loop shows at one price (registry cases and tests). */
export function syntheticWeek(week: number, price: Cents, o: { attendance?: number; capacity?: number; shows?: number; outflow?: number; net?: number; pay?: Record<string, number> } = {}): WeekRecord {
  const capacity = o.capacity ?? 1000, attendance = o.attendance ?? 600;
  const gate = Math.round(attendance * price);
  const show = { week, townId: 'T', kind: 'loop' as const, capacity, attendance, price, gate: gate as Cents, concessions: Math.round(attendance * 25) as Cents, payoffPool: Math.round(gate * 0.35) as Cents, rent: Math.round(gate * 0.1) as Cents, lineup: [] };
  return { week, shows: Array.from({ length: o.shows ?? 5 }, () => show), outflow: (o.outflow ?? 300_000) as Cents, net: (o.net ?? 0) as Cents, pay: (o.pay ?? {}) as Record<string, Cents> };
}

const month = (from: number, price: number, att: number) => [0, 1, 2, 3].map((k) => syntheticWeek(from + k, price as Cents, { attendance: att }));

export const ownerPriceEntry = defineEntry<{ price: number; week: number; history: readonly WeekRecord[] }, number>({
  id: 'ai.owner.price',
  specSection: '7.1',
  description: 'Monthly ticket pricing: the owner nudges the price a quarter at a time toward whichever of the last two months\' prices earned more per show.',
  formulaText: [
    'only in the first week of a calendar month (weeks 5, 9, 14, …), with at least 4 weeks of books (the world keeps 8)  [override O56]',
    'contribution per loop show = gate + concessions − payoff pool − rent, over the run of shows at the current price p_B and the run before it at p_A',
    'p_A ≠ p_B: p_B did at least as well → one more PRICE_STEP past p_B; else back to p_A',
    'no earlier price in the books: probe +PRICE_STEP if loop occupancy ≥ 75%, else −PRICE_STEP;  never below PRICE_FLOOR',
  ].join('\n'),
  constants: ['PRICE_STEP', 'PRICE_FLOOR'],
  compute: ({ price, week, history }, c: Constants) => nextPrice(price as Cents, calendarWeek(week), history, c),
  boundaryCases: [
    { input: { price: 150, week: 6, history: month(2, 150, 600) }, expected: 150, note: 'not a pricing week: unchanged' },
    { input: { price: 150, week: 14, history: month(10, 150, 600).slice(0, 3) }, expected: 150, note: 'fewer than four weeks of books: unchanged' },
    { input: { price: 150, week: 5, history: month(1, 150, 600) }, expected: 125, note: 'first month at 60% occupancy: probe down' },
    { input: { price: 150, week: 5, history: month(1, 150, 900) }, expected: 175, note: 'first month at 90% occupancy: probe up' },
    { input: { price: 175, week: 9, history: [...month(1, 150, 900), ...month(5, 175, 900)] }, expected: 200, note: 'the higher price earned more: keep climbing' },
    { input: { price: 175, week: 9, history: [...month(1, 150, 900), ...month(5, 175, 500)] }, expected: 150, note: 'the higher price lost money: go back' },
    { input: { price: 50, week: 5, history: month(1, 50, 100) }, expected: 50, note: 'never below the floor' },
  ],
});

export const ownerBudgetEntry = defineEntry<{ archetype: OwnerArchetype; cash: number; outflow: number; net: number; active: number; pool: number }, { release: boolean; hire: boolean }>({
  id: 'ai.owner.budget',
  specSection: '7.1',
  description: 'The owner\'s roster rule: below his cash buffer he releases the wrestler giving the least draw per dollar; comfortably above it, with a short roster, he hires the best prospect he sees.',
  formulaText: [
    'buffer = buffer weeks × trailing mean weekly outflow;  weeks: Old-Schooler OWNER_BUFFER_WEEKS_OLD_SCHOOLER, Money Man _MONEY_MAN, Showman _SHOWMAN, Expansionist _EXPANSIONIST',
    'forecast cash = cash + 4 × trailing mean weekly net (last 4 weeks)',
    'active roster < ROSTER_FLOOR_HARD (and a prospect in the pool) → hire the best prospect, whatever the cash; < ROSTER_FLOOR → hire if not losing or cash ≥ FLOOR_RUNWAY_WEEKS × outflow  [overrides O101, O104]',
    'outflow and net here leave out one-time spending (the event budget)  [override O104]',
    'cash < buffer, trailing mean weekly net < 0 and active roster > max(2 × MIN_CARD_MATCHES, ROSTER_FLOOR) → release argmin value/cost  [overrides O57, O58, O101]',
    '  value = trailing weekly (gate + concessions) × (SP_i + 1) / Σ_roster (SP + 1);  cost = trailing weekly retainer + payoffs',
    'else active roster < ROSTER_TARGET (Expansionist ROSTER_TARGET_EXPANSIONIST) and forecast > buffer → hire the prospect with the best estimated Physicality + Storytelling + Persona',
    'at most one roster move a week; none before four weeks of books  [override O58]',
  ].join('\n'),
  constants: ['OWNER_BUFFER_WEEKS_OLD_SCHOOLER', 'OWNER_BUFFER_WEEKS_MONEY_MAN', 'OWNER_BUFFER_WEEKS_SHOWMAN', 'OWNER_BUFFER_WEEKS_EXPANSIONIST', 'ROSTER_TARGET', 'ROSTER_TARGET_EXPANSIONIST', 'MIN_CARD_MATCHES', 'ROSTER_FLOOR', 'ROSTER_FLOOR_HARD', 'FLOOR_RUNWAY_WEEKS'],
  compute: ({ archetype, cash, outflow, net, active, pool }, c: Constants) => {
    const entry = (id: string, sp: number): OwnerRosterEntry => ({ id, starPower: sp, status: 'active', est: { physicality: 50, storytelling: 50, persona: 50 } });
    const roster = Array.from({ length: active }, (_, k) => entry(`W${k + 10}`, k));
    const view: OwnerView = {
      calendar: calendarWeek(6), cash: cash as Cents, ticketPrice: 150 as Cents, archetype,
      owner: { talentEvaluation: 50, negotiation: 50, promotion: 50, financialMgmt: 50, lockerRoomLeadership: 50 }, payoffPct: 0.35,
      roster, pool: Array.from({ length: pool }, (_, k) => entry(`P${k + 10}`, 0)),
      history: [1, 2, 3, 4, 5].map((wk) => syntheticWeek(wk, 150 as Cents, { outflow, net })),
    };
    const d = ownerPolicy(view, c);
    return { release: d.release !== null, hire: d.hire !== null };
  },
  boundaryCases: [
    { input: { archetype: 'old_schooler', cash: 3_000_000, outflow: 300_000, net: -10_000, active: 12, pool: 2 }, expected: { release: true, hire: false }, note: 'Old-Schooler losing money: $30k is below 12 weeks × $3k: release' },
    { input: { archetype: 'old_schooler', cash: 100_000, outflow: 300_000, net: -10_000, active: 7, pool: 2 }, expected: { release: false, hire: true }, note: 'below the hard floor (8): he hires even while losing money with no runway [overrides O101, O104]' },
    { input: { archetype: 'old_schooler', cash: 100_000, outflow: 300_000, net: -10_000, active: 9, pool: 2 }, expected: { release: false, hire: false }, note: 'between the floors, losing money with $1k in hand (under 8 weeks of runway): no hire [override O104]' },
    { input: { archetype: 'old_schooler', cash: 2_400_000, outflow: 300_000, net: -10_000, active: 9, pool: 2 }, expected: { release: false, hire: true }, note: 'between the floors, losing money but with 8 weeks of runway ($24k): hire [override O104]' },
    { input: { archetype: 'old_schooler', cash: 100_000, outflow: 300_000, net: 5_000, active: 9, pool: 2 }, expected: { release: false, hire: true }, note: 'between the floors and making money: hire, whatever the cash [override O104]' },
    { input: { archetype: 'old_schooler', cash: 100_000, outflow: 300_000, net: -10_000, active: 10, pool: 2 }, expected: { release: false, hire: false }, note: 'at the floor: he neither releases nor hires' },
    { input: { archetype: 'old_schooler', cash: 3_000_000, outflow: 300_000, net: 10_000, active: 12, pool: 2 }, expected: { release: false, hire: false }, note: 'below the buffer but making money: no release' },
    { input: { archetype: 'money_man', cash: 3_000_000, outflow: 300_000, net: 0, active: 11, pool: 2 }, expected: { release: false, hire: true }, note: 'Money Man: $30k is above 4 weeks × $3k, roster short: hire' },
    { input: { archetype: 'money_man', cash: 3_000_000, outflow: 300_000, net: 0, active: 12, pool: 2 }, expected: { release: false, hire: false }, note: 'roster at target: no hire' },
    { input: { archetype: 'expansionist', cash: 3_000_000, outflow: 300_000, net: 0, active: 13, pool: 2 }, expected: { release: false, hire: true }, note: 'Expansionist: targets 14' },
    { input: { archetype: 'old_schooler', cash: 100_000, outflow: 300_000, net: -10_000, active: 8, pool: 0 }, expected: { release: false, hire: false }, note: 'below the floor with an empty pool: nothing to hire, and no release' },
    { input: { archetype: 'showman', cash: 2_500_000, outflow: 300_000, net: -150_000, active: 11, pool: 2 }, expected: { release: false, hire: false }, note: 'cash above the buffer but the forecast below it: no hire' },
  ],
});

export const ownerEventBudgetEntry = defineEntry<{ archetype: OwnerArchetype; week: number; cash: number; buffer: number; soldOut?: boolean }, { production: number; promotion: number } | null>({
  id: 'ai.owner.event_budget',
  specSection: '7.1',
  description: 'Each autumn the AI owner commits a December event budget: a share of his spare cash (above his buffer) set by his archetype, split between production and promotion by archetype.',
  formulaText: [
    'only in the commitment week (the first week of month 12 − TENTPOLE_BUILD_MONTHS: week 40), with at least four weeks of books  [override O103]',
    'budget = floor(EVENT_SPEND_SHARE[archetype] × (cash − buffer)): a share of his spare cash, so rich promotions go bigger;  none below $1',
    'production = floor(budget × EVENT_PROD_SHARE[archetype]);  promotion = budget − production',
    'last year\'s tentpole sold out: promotion × EVENT_SELLOUT_PROMO_KEEP stays (the build-up), the rest moves to production  [override O104]',
    'shares: Old-Schooler _OLD_SCHOOLER, Money Man _MONEY_MAN, Showman _SHOWMAN, Expansionist _EXPANSIONIST (the player may commit up to the cash on hand, D109)',
  ].join('\n'),
  constants: ['EVENT_SELLOUT_PROMO_KEEP', 'EVENT_SPEND_SHARE_OLD_SCHOOLER', 'EVENT_SPEND_SHARE_MONEY_MAN', 'EVENT_SPEND_SHARE_SHOWMAN', 'EVENT_SPEND_SHARE_EXPANSIONIST', 'EVENT_PROD_SHARE_OLD_SCHOOLER', 'EVENT_PROD_SHARE_MONEY_MAN', 'EVENT_PROD_SHARE_SHOWMAN', 'EVENT_PROD_SHARE_EXPANSIONIST', 'TENTPOLE_BUILD_MONTHS'],
  compute: ({ archetype, week, cash, buffer, soldOut }, c: Constants) => {
    const view: OwnerView = {
      calendar: calendarWeek(week), cash: cash as Cents, ticketPrice: 150 as Cents, archetype,
      owner: { talentEvaluation: 50, negotiation: 50, promotion: 50, financialMgmt: 50, lockerRoomLeadership: 50 }, payoffPct: 0.35,
      roster: [], pool: [],
      history: [1, 2, 3, 4].map((wk) => syntheticWeek(week - 5 + wk, 150 as Cents)),
      lastTentpole: soldOut ? { attendance: 4000, capacity: 4000 } : { attendance: 3000, capacity: 4000 },
    };
    return eventBudgetPolicy(view, buffer, c);
  },
  boundaryCases: [
    { input: { archetype: 'old_schooler', week: 40, cash: 100_000_000, buffer: 3_600_000 }, expected: { production: 1_156_800, promotion: 385_600 }, note: 'Old-Schooler with $1M, a $36k buffer: 1.6% of $964k = $15,424, three-quarters on production' },
    { input: { archetype: 'showman', week: 40, cash: 100_000_000, buffer: 3_600_000 }, expected: { production: 925_440, promotion: 1_388_160 }, note: 'Showman: 2.4% = $23,136, 60% on promotion' },
    { input: { archetype: 'money_man', week: 40, cash: 100_000_000, buffer: 3_600_000 }, expected: { production: 313_300, promotion: 313_300 }, note: 'Money Man: 0.65% = $6,266, half and half' },
    { input: { archetype: 'money_man', week: 40, cash: 100_000_000, buffer: 3_600_000, soldOut: true }, expected: { production: 469_950, promotion: 156_650 }, note: 'last year\'s tentpole sold out: he keeps half the promotion for the build-up and moves the rest to production [override O104]' },
    { input: { archetype: 'old_schooler', week: 40, cash: 3_000_000, buffer: 3_600_000 }, expected: null, note: 'below his buffer: no event budget this year' },
    { input: { archetype: 'old_schooler', week: 41, cash: 100_000_000, buffer: 3_600_000 }, expected: null, note: 'not the commitment week' },
  ],
});

/** Advice from the first week. The computer's hiring policy still waits for four weeks of books. */
export function worthALook(view: OwnerView): string | null {
  const limit = promiseLimit(view), room = limit === undefined ? Infinity : sumPoints([limit, -committedPoints(view.roster)]);
  const value = (p: OwnerRosterEntry) => p.starPower + estSum(p);
  const scores = view.roster.map(value).sort((a, b) => a - b);
  const middle = scores.length ? (scores[Math.floor((scores.length - 1) / 2)]! + scores[Math.floor(scores.length / 2)]!) / 2 : 0;
  const best = view.pool.filter(p => (p.ask?.points ?? Infinity) <= room).sort((a, b) => value(b) - value(a))[0];
  return best && value(best) > middle ? best.id : null;
}

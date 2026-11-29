import type { Constants } from '@payoff/constants';
import { toCents, type Cents } from '../core/money';
import type { OwnerArchetype, ShowRecord, WeekRecord } from '../model/types';
import type { OwnerRosterEntry, OwnerView } from './view';
import { defineEntry } from '../registry/types';
import { calendarWeek, type CalendarWeek } from '../sim/calendar';
import { isEventBudgetWeek } from '../econ/event';

/**
 * The M1a owner (spec §7.1): one transparent budget rule, a pure function of
 * his view (brief §3.9). Dials stay at normal; the payoff % follows the
 * archetype (step 6).
 */

export interface OwnerDecisions {
  /** The ticket price for this week (unchanged unless it's a pricing week). */
  readonly ticketPrice: Cents;
  /** A wrestler to release this week, or null. */
  readonly release: string | null;
  /** A prospect to hire from the pool this week, or null. */
  readonly hire: string | null;
  /**
   * The December event budget, committed only in the commitment week (the first week of the build window), at most
   * the cash on hand; omitted or null commits nothing this year (D98, D109) [override O103].
   */
  readonly eventBudget?: { readonly production: Cents; readonly promotion: Cents } | null;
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
 * Value per cost of each roster wrestler [override O57]: his estimated incremental draw, the trailing weekly
 * gate + concessions × his share of the roster's (Star Power + 1) (Star Power drives match appeal, spec §5.2),
 * over his trailing weekly cost (retainer + payoffs, from the books).
 */
export function valuePerCost(view: OwnerView): Array<{ id: string; vpc: number }> {
  const recent = view.history.slice(-4);
  const revenue = mean(recent.map((wk) => wk.shows.reduce((x, s) => x + s.gate + s.concessions, 0)));
  const active = view.roster.filter((r) => r.status === 'active');
  const total = active.reduce((x, r) => x + r.starPower + 1, 0);
  return active.map((r) => {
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
 * budget = min(share (by archetype) × annualized gate + EVENT_CASH_SHARE × (cash − buffer), cash − buffer), split production/promotion by archetype.
 * The annualized gate is the books' weekly mean gate × 52. Nothing below $1 or before four weeks of books.
 */
export function eventBudgetPolicy(view: OwnerView, buffer: number, c: Constants): { production: Cents; promotion: Cents } | null {
  if (!isEventBudgetWeek(view.calendar, c) || view.history.length < 4) return null;
  const weeklyGate = mean(view.history.map((wk) => wk.shows.reduce((x, s) => x + s.gate, 0)));
  const spare = view.cash - buffer;
  const budget = Math.floor(Math.min(eventSpendShare(view.archetype, c) * weeklyGate * 52 + c.EVENT_CASH_SHARE * Math.max(0, spare), spare));
  if (budget < 100) return null;
  const production = Math.floor(budget * eventProductionShare(view.archetype, c));
  return { production: production as Cents, promotion: (budget - production) as Cents };
}

/**
 * The weekly budget rule [overrides O56–O58]:
 * - price: `nextPrice` (monthly);
 * - buffer = buffer weeks (by archetype) × trailing mean weekly outflow; forecast cash = cash + 4 × trailing mean weekly net;
 * - below ROSTER_FLOOR active wrestlers, hire the best estimated prospect whatever his cash [override O101];
 * - release the lowest value-per-cost active wrestler when cash < buffer and the trailing weekly net is negative
 *   (he's burning cash, not just short of it), never going below ROSTER_FLOOR active [override O101];
 * - otherwise hire the best estimated prospect (Physicality + Storytelling + Persona) when the active roster is below
 *   target (12; Expansionist 14) and forecast cash > buffer;
 * - at most one roster move a week, and none before a month of books;
 * - in the commitment week, the December event budget (`eventBudgetPolicy`) [override O103].
 */
export function ownerPolicy(view: OwnerView, c: Constants): OwnerDecisions {
  const ticketPrice = nextPrice(view.ticketPrice, view.calendar, view.history, c);
  const recent = view.history.slice(-4);
  if (recent.length < 4) return { ticketPrice, release: null, hire: null };
  const buffer = bufferWeeks(view.archetype, c) * mean(recent.map((wk) => wk.outflow));
  const eventBudget = eventBudgetPolicy(view, buffer, c);
  return { ...rosterMoves(view, c, ticketPrice, recent, buffer), ...(eventBudget ? { eventBudget } : {}) };
}

function rosterMoves(view: OwnerView, c: Constants, ticketPrice: Cents, recent: readonly WeekRecord[], buffer: number): OwnerDecisions {
  const forecast = view.cash + 4 * mean(recent.map((wk) => wk.net));
  const active = view.roster.filter((r) => r.status === 'active');
  const losing = mean(recent.map((wk) => wk.net)) < 0;
  const bestProspect = () => [...view.pool].sort((x, y) => estSum(y) - estSum(x) || (x.id < y.id ? -1 : 1))[0]!;
  // The floor: he always keeps enough wrestlers to run his shows, whatever it costs him [override O101].
  if (active.length < c.ROSTER_FLOOR && view.pool.length > 0) return { ticketPrice, release: null, hire: bestProspect().id };
  if (view.cash < buffer && losing && active.length > Math.max(2 * c.MIN_CARD_MATCHES, c.ROSTER_FLOOR)) {
    const worst = valuePerCost(view).sort((x, y) => x.vpc - y.vpc || (x.id < y.id ? -1 : 1))[0];
    return { ticketPrice, release: worst?.id ?? null, hire: null };
  }
  if (active.length < rosterTarget(view.archetype, c) && forecast > buffer && view.pool.length > 0) {
    const best = [...view.pool].sort((x, y) => estSum(y) - estSum(x) || (x.id < y.id ? -1 : 1))[0]!;
    return { ticketPrice, release: null, hire: best.id };
  }
  return { ticketPrice, release: null, hire: null };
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
    'active roster < ROSTER_FLOOR (and a prospect in the pool) → hire the best prospect, whatever the cash  [override O101]',
    'cash < buffer, trailing mean weekly net < 0 and active roster > max(2 × MIN_CARD_MATCHES, ROSTER_FLOOR) → release argmin value/cost  [overrides O57, O58, O101]',
    '  value = trailing weekly (gate + concessions) × (SP_i + 1) / Σ_roster (SP + 1);  cost = trailing weekly retainer + payoffs',
    'else active roster < ROSTER_TARGET (Expansionist ROSTER_TARGET_EXPANSIONIST) and forecast > buffer → hire the prospect with the best estimated Physicality + Storytelling + Persona',
    'at most one roster move a week; none before four weeks of books  [override O58]',
  ].join('\n'),
  constants: ['OWNER_BUFFER_WEEKS_OLD_SCHOOLER', 'OWNER_BUFFER_WEEKS_MONEY_MAN', 'OWNER_BUFFER_WEEKS_SHOWMAN', 'OWNER_BUFFER_WEEKS_EXPANSIONIST', 'ROSTER_TARGET', 'ROSTER_TARGET_EXPANSIONIST', 'MIN_CARD_MATCHES', 'ROSTER_FLOOR'],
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
    { input: { archetype: 'old_schooler', cash: 100_000, outflow: 300_000, net: -10_000, active: 9, pool: 2 }, expected: { release: false, hire: true }, note: 'below the roster floor (10): he hires even while losing money [override O101]' },
    { input: { archetype: 'old_schooler', cash: 100_000, outflow: 300_000, net: -10_000, active: 10, pool: 2 }, expected: { release: false, hire: false }, note: 'at the floor: he neither releases nor hires' },
    { input: { archetype: 'old_schooler', cash: 3_000_000, outflow: 300_000, net: 10_000, active: 12, pool: 2 }, expected: { release: false, hire: false }, note: 'below the buffer but making money: no release' },
    { input: { archetype: 'money_man', cash: 3_000_000, outflow: 300_000, net: 0, active: 11, pool: 2 }, expected: { release: false, hire: true }, note: 'Money Man: $30k is above 4 weeks × $3k, roster short: hire' },
    { input: { archetype: 'money_man', cash: 3_000_000, outflow: 300_000, net: 0, active: 12, pool: 2 }, expected: { release: false, hire: false }, note: 'roster at target: no hire' },
    { input: { archetype: 'expansionist', cash: 3_000_000, outflow: 300_000, net: 0, active: 13, pool: 2 }, expected: { release: false, hire: true }, note: 'Expansionist: targets 14' },
    { input: { archetype: 'old_schooler', cash: 100_000, outflow: 300_000, net: -10_000, active: 8, pool: 0 }, expected: { release: false, hire: false }, note: 'below the floor with an empty pool: nothing to hire, and no release' },
    { input: { archetype: 'showman', cash: 2_500_000, outflow: 300_000, net: -150_000, active: 11, pool: 2 }, expected: { release: false, hire: false }, note: 'cash above the buffer but the forecast below it: no hire' },
  ],
});

export const ownerEventBudgetEntry = defineEntry<{ archetype: OwnerArchetype; week: number; cash: number; weeklyGate: number; buffer: number }, { production: number; promotion: number } | null>({
  id: 'ai.owner.event_budget',
  specSection: '7.1',
  description: 'Each autumn the AI owner commits a December event budget: a share of his yearly gate set by his archetype, never dipping into his cash buffer, split between production and promotion by archetype.',
  formulaText: [
    'only in the commitment week (the first week of month 12 − TENTPOLE_BUILD_MONTHS: week 40), with at least four weeks of books  [override O103]',
    'budget = floor(min(EVENT_SPEND_SHARE[archetype] × mean weekly gate in the books × 52 + EVENT_CASH_SHARE × (cash − buffer), cash − buffer));  none below $1',
    'production = floor(budget × EVENT_PROD_SHARE[archetype]);  promotion = budget − production',
    'shares: Old-Schooler _OLD_SCHOOLER, Money Man _MONEY_MAN, Showman _SHOWMAN, Expansionist _EXPANSIONIST (the player may commit up to the cash on hand, D109)',
  ].join('\n'),
  constants: ['EVENT_CASH_SHARE', 'EVENT_SPEND_SHARE_OLD_SCHOOLER', 'EVENT_SPEND_SHARE_MONEY_MAN', 'EVENT_SPEND_SHARE_SHOWMAN', 'EVENT_SPEND_SHARE_EXPANSIONIST', 'EVENT_PROD_SHARE_OLD_SCHOOLER', 'EVENT_PROD_SHARE_MONEY_MAN', 'EVENT_PROD_SHARE_SHOWMAN', 'EVENT_PROD_SHARE_EXPANSIONIST', 'TENTPOLE_BUILD_MONTHS'],
  compute: ({ archetype, week, cash, weeklyGate, buffer }, c: Constants) => {
    const view: OwnerView = {
      calendar: calendarWeek(week), cash: cash as Cents, ticketPrice: 150 as Cents, archetype,
      owner: { talentEvaluation: 50, negotiation: 50, promotion: 50, financialMgmt: 50, lockerRoomLeadership: 50 }, payoffPct: 0.35,
      roster: [], pool: [],
      history: [1, 2, 3, 4].map((wk) => ({ ...syntheticWeek(week - 5 + wk, 150 as Cents, { shows: 1 }), shows: [{ ...syntheticWeek(wk, 150 as Cents).shows[0]!, gate: weeklyGate as Cents }] })),
    };
    return eventBudgetPolicy(view, buffer, c);
  },
  boundaryCases: [
    { input: { archetype: 'old_schooler', week: 40, cash: 100_000_000, weeklyGate: 1_500_000, buffer: 3_600_000 }, expected: { production: 585_000, promotion: 195_000 }, note: 'Old-Schooler, $15k a week: 1% of $780k = $7,800, three-quarters on production' },
    { input: { archetype: 'showman', week: 40, cash: 100_000_000, weeklyGate: 1_500_000, buffer: 3_600_000 }, expected: { production: 468_000, promotion: 702_000 }, note: 'Showman: 1.5% = $11,700, 60% on promotion' },
    { input: { archetype: 'money_man', week: 40, cash: 100_000_000, weeklyGate: 1_500_000, buffer: 3_600_000 }, expected: { production: 156_000, promotion: 156_000 }, note: 'Money Man: 0.4% = $3,120, half and half' },
    { input: { archetype: 'old_schooler', week: 40, cash: 4_000_000, weeklyGate: 1_500_000, buffer: 3_600_000 }, expected: { production: 300_000, promotion: 100_000 }, note: 'he never dips into his buffer: $40k cash − $36k buffer = $4,000' },
    { input: { archetype: 'old_schooler', week: 40, cash: 3_000_000, weeklyGate: 1_500_000, buffer: 3_600_000 }, expected: null, note: 'below his buffer: no event budget this year' },
    { input: { archetype: 'old_schooler', week: 41, cash: 100_000_000, weeklyGate: 1_500_000, buffer: 3_600_000 }, expected: null, note: 'not the commitment week' },
  ],
});

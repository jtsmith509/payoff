/**
 * Two periods side by side (I476, backlog 117's Review 30). The Books show one week or one year at a time; this sets two
 * like stretches beside each other and gives each a profit and loss statement. Every cent of it comes from the saved
 * weeks: the nights' own settlements, the guarantees, television and the December budget. The office's weekly costs are
 * the same every week, so they're named from the rules, and what is left after them was settled with a wrestler or a town.
 *
 * Profit isn't cash. The December budget is paid in the autumn for a show in December: the cash goes the week it's paid,
 * and the cost belongs to the Classic's week. Pure: no DOM, tested directly.
 */
import { calendarWeek, WEEKS_PER_YEAR } from '@payoff/engine';
import { dateLong, dateShort, firstNightOf, MONTH_NAMES, nightDate, saturdayOf, yearName } from './civil';
import type { NightLine, WeekReport } from './report';

export interface Span { readonly from: number; readonly to: number }
export type PairKind = 'week' | 'month' | 'months' | 'month-year' | 'year-so-far' | 'years';
export interface Pair { readonly kind: PairKind; readonly before: Span; readonly after: Span }

const monthOf = (week: number): Span => {
  const c = calendarWeek(week), from = week - c.weekOfMonth + 1;
  let to = week;
  while (calendarWeek(to + 1).month === c.month) to++;
  return { from, to };
};

/**
 * What a career can set side by side after week `last`, opened in week `start`. A month or a year so far stands against the
 * same weeks of the earlier one, so like meets like; finished ones stand whole. A pair whose earlier half is all before
 * the opening is left out.
 */
export function pairs(last: number, start: number): Pair[] {
  const c = calendarWeek(last), now = monthOf(last), opened = last - c.weekOfYear + 1, done = c.weekOfYear === WEEKS_PER_YEAR;
  const out: Pair[] = [];
  const add = (kind: PairKind, before: Span, after: Span) => {
    if (before.to >= start && before.from > 0 && !out.some((p) => p.before.from === before.from && p.before.to === before.to && p.after.from === after.from)) out.push({ kind, before, after });
  };
  const back = (s: Span): Span => ({ from: s.from - WEEKS_PER_YEAR, to: s.to - WEEKS_PER_YEAR });
  const earlier = (s: Span): Span | null => (s.from > 1 ? monthOf(s.from - 1) : null);
  const soFar = { from: now.from, to: last }, previous = earlier(now);
  if (last > 1) add('week', { from: last - 1, to: last - 1 }, { from: last, to: last });
  if (previous && now.to !== last) add('month', { from: previous.from, to: Math.min(previous.to, previous.from + last - now.from) }, soFar);
  const whole = now.to === last ? now : previous, first = whole && earlier(whole);
  if (first) add('months', first, whole);
  add('month-year', back(soFar), soFar);
  if (!done) add('year-so-far', back({ from: opened, to: last }), { from: opened, to: last });
  const year = done ? { from: opened, to: last } : back({ from: opened, to: opened + WEEKS_PER_YEAR - 1 });
  add('years', back(year), year);
  return out;
}

export interface PeriodName { readonly name: string; readonly dates: string; /** The weeks in the whole of it, when only its first ones are compared. */ readonly of: number | null }
/** The pair as the page names it, the later one first; `longer` names the one with more weeks. */
export function pairWords({ kind, before, after }: Pair): { readonly option: string; readonly before: PeriodName; readonly after: PeriodName; readonly longer: string | null } {
  const years = kind === 'year-so-far' || kind === 'years', a = calendarWeek(after.from), b = calendarWeek(before.from), dated = a.year !== b.year;
  const word = (s: Span): PeriodName => {
    const c = calendarWeek(s.from), from = nightDate(s.from, firstNightOf(s.from, s.from === 1)), to = saturdayOf(s.to), whole = kind === 'week' ? s : years ? { from: s.from, to: s.from + WEEKS_PER_YEAR - 1 } : monthOf(s.from);
    const end = from.getUTCMonth() === to.getUTCMonth() && from.getUTCFullYear() === to.getUTCFullYear() ? to.getUTCDate() : dateShort(to);
    return {
      name: kind === 'week' ? `Week ${s.from}` : years ? yearName(c.year) : `${MONTH_NAMES[c.month - 1]}${dated ? ` ${yearName(c.year)}` : ''}`,
      dates: from.getUTCFullYear() === to.getUTCFullYear() ? `${dateShort(from)}–${end}, ${to.getUTCFullYear()}` : `${dateLong(from)}–${dateLong(to)}`,
      of: whole.to > s.to ? whole.to - whole.from + 1 : null,
    };
  };
  const now = word(after), then = word(before), weeks = (s: Span) => s.to - s.from;
  return {
    option: kind === 'week' ? 'The last two weeks' : `${now.name}${now.of ? ' so far' : ''} and ${then.name}`, before: then, after: now,
    longer: weeks(after) === weeks(before) ? null : weeks(after) > weeks(before) ? now.name : then.name,
  };
}

/** What a statement reads from a saved week. */
export type PeriodWeek = Pick<WeekReport, 'week' | 'cashBefore' | 'cashAfter' | 'budget'> & {
  readonly nights: ReadonlyArray<Pick<NightLine, 'town' | 'kind' | 'attendance' | 'capacity' | 'gate' | 'money'>>;
  readonly payroll?: { readonly guarantees: number } | undefined; readonly tv?: WeekReport['tv'];
};
/** The office's costs in any week: the same in every one. */
export interface WeeklyCosts { readonly booker: number; readonly announcer: number; readonly advertising: number; readonly overhead: number }
export interface Part { readonly label: string; readonly amount: number }
export interface Line { readonly key: string; readonly label: string; readonly amount: number; readonly parts: readonly Part[] }
export interface Statement {
  /** Weeks on file, of the weeks in the span; the shows in them, and the weeks that held a big one. */
  readonly weeks: number; readonly of: number; readonly shows: number; readonly big: readonly number[]; readonly seats: number; readonly paid: number;
  readonly came: readonly Line[]; readonly went: readonly Line[]; readonly profit: number;
  readonly opening: number; readonly cashIn: number; readonly cashOut: number; readonly closing: number;
  /** The December budget: paid here for a Classic still to come, and charged here though it was paid before. */
  readonly paidAhead: number; readonly paidBefore: number;
  /** What the cash did in weeks of the span that aren't on file, between two that are. */
  readonly unfiled: number;
  /** Guarantees and payoffs; undefined where a week on file doesn't say. */
  readonly payroll: number | undefined;
}

/** Every line a statement can hold, in the order it's read. */
export const CAME = ['gate', 'concessions', 'television'] as const;
export const WENT = ['wrestlers', 'halls', 'travel', 'production', 'office', 'settled', 'classic', 'unlisted'] as const;

/** What the December budget took from the cash in a week. An older save's change to it kept no price, so that shows as settled money. */
const budgetPaid = (r: PeriodWeek): number => (!r.budget ? 0 : r.budget.paid ?? (r.budget.adjusted ? 0 : r.budget.production + r.budget.promotion));

export function statement(span: Span, reports: readonly PeriodWeek[], weekly: WeeklyCosts): Statement {
  const inside = (week: number) => week >= span.from && week <= span.to;
  const on = reports.filter((r) => inside(r.week));
  const lines = new Map<string, { label: string; parts: Map<string, number> }>();
  const put = (key: string, label: string, part: string, amount: number) => {
    if (!amount) return;
    const line = lines.get(key) ?? { label, parts: new Map<string, number>() };
    lines.set(key, line);
    line.parts.set(part, (line.parts.get(part) ?? 0) + amount);
  };
  let shows = 0, seats = 0, paid = 0, paidOut = 0, payroll: number | undefined = 0;
  const big: number[] = [];
  for (const r of on) {
    const listed = r.nights.every((n) => n.money);
    let left = r.cashBefore - r.cashAfter;
    if (listed) put('wrestlers', 'Wrestlers', 'Guarantees', r.payroll?.guarantees ?? 0);
    for (const n of r.nights) {
      if (n.capacity > 0) shows++;
      seats += n.capacity; paid += n.attendance;
      const where = n.kind === 'loop' ? n.town : `${n.town} · Saturday`, m = n.money;
      put('gate', 'Gate', where, n.gate);
      left += n.gate;
      if (!listed || !m) continue;
      put('concessions', 'Concessions', where, m.concessions);
      put('wrestlers', 'Wrestlers', 'Payoffs', m.payoffs);
      put('wrestlers', 'Wrestlers', 'Visiting stars', m.fee);
      put('halls', 'Halls', where, m.rent);
      put('travel', 'Travel', where, m.travel);
      put('production', 'Production', 'Shows', m.production);
      left += m.net - n.gate;
      if (payroll !== undefined) payroll += m.payoffs;
    }
    if (r.nights.some((n) => n.kind !== 'loop' && n.capacity > 0)) big.push(r.week);
    const air = r.tv?.episode, budget = budgetPaid(r);
    if (air) { put('television', 'Television', 'Rights', air.rights); put('production', 'Production', 'Broadcasts', air.production); left += air.rights - air.production; }
    paidOut += budget; left -= budget;
    if (!listed || !r.payroll) payroll = undefined; else if (payroll !== undefined) payroll += r.payroll.guarantees;
    if (!listed) { put('unlisted', 'Costs not itemized on file', '', left); continue; }
    put('office', 'Office', 'The booker', weekly.booker);
    put('office', 'Office', 'The announcer', weekly.announcer);
    put('office', 'Office', 'Advertising', weekly.advertising);
    put('office', 'Office', 'Running the office', weekly.overhead);
    put('settled', r.payroll ? 'Settled with wrestlers and towns' : 'Retainers and settlements', '', left - (r.payroll?.guarantees ?? 0) - weekly.booker - weekly.announcer - weekly.advertising - weekly.overhead);
  }
  // Each year's budget, charged in the week of its Classic once that week is on file.
  let charged = 0;
  for (const r of on) {
    const c = calendarWeek(r.week);
    if (!c.isTentpole) continue;
    const year = reports.filter((x) => x.budget && calendarWeek(x.week).year === c.year), total = year.reduce((a, x) => a + budgetPaid(x), 0);
    charged += total;
    put('classic', 'The December budget', '', total);
  }
  const order = (keys: readonly string[]): Line[] => keys.flatMap((key) => {
    const l = lines.get(key);
    if (!l) return [];
    const parts = [...l.parts].map(([label, amount]) => ({ label, amount }));
    return [{ key, label: l.label, amount: parts.reduce((a, x) => a + x.amount, 0), parts: parts.length > 1 || parts[0]!.label ? parts : [] }];
  });
  const came = order(CAME), went = order(WENT);
  const sum = (xs: readonly Line[]) => xs.reduce((a, x) => a + x.amount, 0);
  const change = on.reduce((a, r) => a + r.cashAfter - r.cashBefore, 0), cashIn = sum(came);
  const opening = on[0]?.cashBefore ?? 0, closing = on.at(-1)?.cashAfter ?? 0;
  return {
    weeks: on.length, of: span.to - span.from + 1, shows, big, seats, paid, came, went, profit: cashIn - sum(went),
    opening, cashIn, cashOut: cashIn - change, closing, unfiled: closing - opening - change,
    paidAhead: Math.max(0, paidOut - charged), paidBefore: Math.max(0, charged - paidOut), payroll,
  };
}

/** Null: nothing to divide by. Undefined: not on file. */
export interface Ratios { readonly seats: number | null; readonly ticket: number | null; readonly show: number | null; readonly payroll: number | null | undefined }
export function ratios(s: Statement): Ratios {
  const over = (a: number, b: number) => (b > 0 ? a / b : null);
  const gate = s.came.find((x) => x.key === 'gate')?.amount ?? 0;
  return { seats: over(s.paid, s.seats), ticket: over(gate, s.paid), show: over(s.profit, s.shows), payroll: s.payroll === undefined ? undefined : over(s.payroll, s.cashIn) };
}

/** A figure in whole dollars, half a dollar away from zero as the Books print it. */
export const whole = (cents: number): number => Math.sign(cents) * Math.round(Math.abs(cents) / 100);
/** Whether the lines as printed miss the printed profit, so the page says why. */
export const rounds = (s: Statement): boolean => {
  const sum = (xs: readonly Line[]) => xs.reduce((a, x) => a + whole(x.amount), 0);
  return sum(s.came) - sum(s.went) !== whole(s.profit);
};

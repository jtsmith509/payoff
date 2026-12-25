/**
 * The Books on phones (Polish Audit, release 3, Version 228): the pure rules behind the jump row and the two long lists
 * (the occupancy table and the television ledgers). Every figure is the ledger's own; these rules only order, filter
 * and count the rows, and never change a total.
 */

import { calendarWeek } from '@payoff/engine';
import { weekSpan } from './civil';
import { goalMoney } from './story-goals';

/** The closed week belongs to the report, one behind the masthead. Keep the year on long runs. */
export function closedWeek(week: number, quietMonday: boolean, withYear: boolean): string {
  const dates = weekSpan(week, quietMonday);
  const full = withYear || /, \d{4}–/.test(dates);
  return `Week ${calendarWeek(week).weekOfYear} · ${full ? dates : dates.replace(/, \d{4}$/, '')}`;
}

/** Keep the ledger's whole dollars unless rounding would lose the direction of a change. */
export function cashSummary(cash: number, start: number, opened: boolean): { balance: string; movement: string } {
  const change = cash - start;
  const round = (value: number) => Math.round(value / 100) * 100;
  const exact = round(cash) === round(start) || !round(Math.abs(change)) || !round(cash);
  const money = (value: number) => goalMoney(exact ? value : round(value));
  const movement = !change ? 'Unchanged' : `${change > 0 ? 'Up' : 'Down'} ${money(Math.abs(change))}`;
  return { balance: money(cash), movement: `${movement} since ${opened ? 'opening' : 'takeover'}` };
}

/** Rows a long list shows before "Show all N". */
export const LEDGER_PAGE = 10;

/**
 * One row of a long list. `group` is what the Town or Station picker filters on (the base town, or the station);
 * `label` is the row's shown name ("Millbrook · Saturday"); `order` is the route order within its week; `values` are
 * the figures a sort can rank by (null when the row has none).
 */
export interface LedgerRow {
  key: string;
  group: string;
  label: string;
  week: number;
  order: number;
  values: Readonly<Record<string, number | null>>;
}

/** Each group once, in the order the rows first meet it (the circuit's order for towns). */
export function groupChoices(rows: readonly LedgerRow[]): string[] {
  const out: string[] = [];
  for (const r of rows) if (!out.includes(r.group)) out.push(r.group);
  return out;
}

const byText = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

/**
 * The rows a long list shows: filtered to `group` (null for all), ordered by `sort`, the first `LEDGER_PAGE` unless
 * `all`. "newest" is week descending, then route order; any other sort ranks its value descending, rows without one
 * last, ties by newest week and then the label. A sort no row has a value for is read as "newest". `total` counts the
 * rows after the filter.
 */
export function ledgerRows<T extends LedgerRow>(rows: readonly T[], o: { group: string | null; sort: string; all: boolean }): { shown: T[]; total: number } {
  const kept = rows.filter((r) => o.group === null || r.group === o.group);
  const valued = o.sort !== 'newest' && rows.some((r) => o.sort in r.values);
  const newest = (a: T, b: T) => b.week - a.week || a.order - b.order;
  const sorted = kept.slice().sort(valued
    ? (a, b) => {
      const va = a.values[o.sort] ?? null, vb = b.values[o.sort] ?? null;
      if ((va === null) !== (vb === null)) return va === null ? 1 : -1;
      return (va === null || vb === null ? 0 : vb - va) || b.week - a.week || byText(a.label, b.label);
    }
    : newest);
  return { shown: o.all ? sorted : sorted.slice(0, LEDGER_PAGE), total: kept.length };
}

/** The list's count, said under it and announced when a picker changes: "Showing 10 of 23 nights." */
export function countLine(shown: number, total: number, noun: string): string {
  const one = noun.endsWith('s') ? noun.slice(0, -1) : noun;
  if (total === 1) return `Showing the 1 ${one}.`;
  return shown >= total ? `Showing all ${total} ${noun}.` : `Showing ${shown} of ${total} ${noun}.`;
}

/** A name short enough for the jump row (14 characters at most), else the section's plain word. */
export function shortName(name: string, fallback: string): string {
  return name.length <= 14 ? name : fallback;
}

/** Each Books section's name in the jump row. The television and title sections use their own short names when they fit. */
export const JUMP_NAMES: Readonly<Record<string, string>> = Object.freeze({
  'books-visits': 'Returns',
  'books-money': 'Accounts',
  'books-payroll': 'Payroll',
  'books-compare': 'Compare',
  'books-crowds': 'Crowds',
  'books-tv': 'TV',
  'books-draws': 'Draws',
  'books-records': 'Records',
  'books-title': 'Title',
  'books-years': 'Years',
});

/** The section being read: the last whose top is at or above `line` (just under the pinned row), else the first. */
export function currentSection(tops: ReadonlyArray<{ id: string; top: number }>, line: number): string | null {
  let at: string | null = tops[0]?.id ?? null;
  for (const t of tops) if (t.top <= line) at = t.id;
  return at;
}

/**
 * The Books' period pieces (I520): the last ticket sold each night, the slip that adds a night up, the week's check stubs
 * and the bookkeeper's notes in the margin. The tables stay the page; every figure here stands in one of them, or in the
 * night's own report.
 */
import { calendarWeek, type Weekday } from '@payoff/engine';
import { venueOf } from './bill';
import { MONTH_NAMES, nightLabel, yearName } from './civil';
import type { PayCheck } from './paper';
import type { NightLine } from './report';

type Night = Pick<NightLine, 'day' | 'town' | 'townId' | 'kind' | 'attendance' | 'capacity' | 'gate' | 'money'>;

/** A night as the adding machine printed it, in cents: what came in, what went out, and what the night kept. A line that cost nothing isn't on it. */
export function nightSlip(n: Pick<Night, 'gate' | 'money'>): { lines: Array<{ label: string; cents: number }>; net: number } | null {
  const m = n.money;
  if (!m) return null;
  const lines = [['Gate', n.gate], ['Refreshments', m.concessions], ['Wrestlers', -m.payoffs], ['The hall', -m.rent], ['Trucks', -m.travel], ['Production', -m.production], ['Visiting star', -m.fee]] as const;
  return { lines: lines.filter(([label, cents]) => cents || label === 'Gate').map(([label, cents]) => ({ label, cents })), net: m.net };
}

/** The week's shows off the road: the big Saturday, the Classic, a Saturday a story added. */
export const bigNights = <N extends Pick<Night, 'kind' | 'capacity'>>(week: { nights: readonly N[] }): N[] => week.nights.filter((n) => n.kind !== 'loop' && n.capacity > 0);

const full = (n: Pick<Night, 'attendance' | 'capacity'>) => n.capacity > 0 && n.attendance >= n.capacity;
/** Every town's tickets are printed on its own stock. */
const STOCK: Readonly<Record<string, string>> = { 'T-A': '#f5ecd2', 'T-B': '#cfdcbd', 'T-C': '#efd58c', 'T-D': '#eebb9f', 'T-E': '#bcd0d8' };
/** What the stub of the last ticket sold says: the hall, its number (the tickets sold), and SOLD OUT when none were left. */
export function ticketFacts(n: Night): { hall: string; serial: string; full: boolean; stock: string } {
  const hall = venueOf(n.townId ?? '', n.town).name;
  return { hall: hall.startsWith(`${n.town} `) ? hall.slice(n.town.length + 1) : hall, serial: n.attendance.toLocaleString('en-US'), full: full(n), stock: STOCK[n.townId ?? ''] ?? '#dccbe0' };
}
/** A stub's torn right edge, the same every time the page is drawn. */
export function ticketEdge(week: number, at: number): string {
  let x = (week * 131 + at * 31 + 17) % 233280;
  const depth = () => { x = (x * 9301 + 49297) % 233280; return (1 + (6 * x) / 233280).toFixed(1); };
  return `polygon(0 0,${Array.from({ length: 14 }, (_, i) => `calc(100% - ${depth()}px) ${((100 * i) / 13).toFixed(1)}%`).join(',')},0 100%)`;
}

/** The bookkeeper's note beside a week: the nights that sold out. */
export function fullHouses(nights: ReadonlyArray<Pick<Night, 'day' | 'attendance' | 'capacity'>>): string | null {
  const shows = nights.filter((n) => n.capacity > 0), sold = shows.filter(full);
  if (!sold.length) return null;
  if (shows.length > 1 && sold.length === shows.length) return 'every house full';
  return `full house${sold.length > 1 ? 's' : ''} ${sold.map((n) => nightLabel(1, n.day as Weekday).split(' ')[0]).join(', ')}`;
}
/** The ledger page's date, by the months its weeks belong to: "1952, October". */
export function folioDate(weeks: readonly number[]): string {
  if (!weeks.length) return '';
  const first = calendarWeek(Math.min(...weeks)), last = calendarWeek(Math.max(...weeks)), name = (c: typeof first) => MONTH_NAMES[c.month - 1]!;
  return `${yearName(first.year)}, ${name(first)}${first.month === last.month && first.year === last.year ? '' : ` to ${name(last)}`}`;
}

/** How many checks the stubs show before all of them are asked for. */
export const STUBS = 4;
/** The checkbook's stubs: the biggest checks, or all of them in the order they were written. */
export const stubPage = (checks: readonly PayCheck[], all: boolean): PayCheck[] =>
  (all ? [...checks].sort((a, b) => a.no - b.no) : [...checks].sort((a, b) => b.total - a.total || a.no - b.no).slice(0, STUBS));

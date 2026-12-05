/**
 * The Vacant Belt's takeover letter, told from the office's books (I245): what each of the AI's Saturdays with the belt
 * charged, drew and took, and what that adds up to. The champion's departure is authored; the gates are the AI's own
 * shows, so the letter says only what they show. Pure, so it can be tested on its own.
 */
import { calendarWeek } from '@payoff/engine';

export interface SlipNight {
  readonly week: number;
  readonly price: number;
  readonly gate: number;
  readonly attendance: number;
  readonly capacity?: number;
}

const MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const monthOf = (week: number) => MONTH[calendarWeek(week).month - 1]!;
const dollars = (cents: number) => `$${Math.round(cents / 100).toLocaleString('en-US')}`;
const price = (cents: number) => `$${(cents / 100).toFixed(2)}`;
const full = (n: SlipNight) => n.capacity !== undefined && n.attendance >= n.capacity;

/** One Saturday in the books: "February's sold out at $1.25 for $5,000". */
export function slipNight(n: SlipNight): string {
  const house = full(n) ? 'sold out' : `drew ${n.attendance.toLocaleString('en-US')}${n.capacity !== undefined ? ` of ${n.capacity.toLocaleString('en-US')}` : ''}`;
  return `${monthOf(n.week)}'s ${house} at ${price(n.price)} for ${dollars(n.gate)}`;
}

/** What the Saturdays add up to, in one sentence, from the books alone. */
export function slipVerdict(slip: readonly SlipNight[]): string {
  if (slip.length < 2) return '';
  const first = slip[0]!, last = slip.at(-1)!;
  const step = <T>(f: (a: SlipNight, b: SlipNight) => T) => slip.slice(1).map((n, i) => f(slip[i]!, n));
  const cut = step((a, b) => b.price < a.price).every(Boolean);
  const fell = step((a, b) => b.gate < a.gate).every(Boolean);
  const known = slip.every((n) => n.capacity !== undefined);
  const firstFull = known ? slip.findIndex(full) : -1;
  const fullSince = firstFull >= 0 && slip.slice(firstFull).every(full);
  const best = Math.max(...slip.map((n) => n.gate));
  const cuts = cut ? 'The office cut the price every month' : 'The office moved the price';
  if (fullSince && firstFull === 0 && fell) return `${cuts}, and the hall was full every time, but each cut took less money for the same house.`;
  if (fullSince && firstFull > 0 && last.gate < best) return `${cuts}: that filled the hall by ${monthOf(slip[firstFull]!.week)}, but by ${monthOf(last.week)} the office was taking less money for it.`;
  if (fell) return `${cuts}, and the gate fell anyway, from ${dollars(first.gate)} to ${dollars(last.gate)}.`;
  if (last.gate >= best) return `${cuts}, and the gate held up: ${dollars(last.gate)} in ${monthOf(last.week)}.`;
  return `${cuts}; the gate went from ${dollars(first.gate)} in ${monthOf(first.week)} to ${dollars(last.gate)} in ${monthOf(last.week)}, below its best of ${dollars(best)}.`;
}

/** The books in a sentence or two: each Saturday, then what they add up to. */
export function slipStory(slip: readonly SlipNight[]): string {
  if (!slip.length) return '';
  const nights = slip.map(slipNight);
  const list = nights.length === 1 ? nights[0]! : `${nights.slice(0, -1).join('; ')}; and ${nights.at(-1)}`;
  const verdict = slipVerdict(slip);
  return `The books: ${list}.${verdict ? ` ${verdict}` : ''}`;
}

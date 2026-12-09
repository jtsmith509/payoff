/**
 * The road price row (the text pilot, TEXT-PLAN §3): the price and what it does on one line. Pure, so each level's
 * wording can be tested on its own; the page supplies the forecast and the rent.
 */
export type Level = 'easy' | 'standard' | 'hard';

const money = (cents: number) => `$${(cents / 100).toFixed(2)}`;
const dollars = (cents: number) => `$${Math.round(cents / 100).toLocaleString('en-US')}`;
const n = (x: number) => Math.round(x).toLocaleString('en-US');

/** One step along the price list from the current price, stopping at its ends. */
export function stepPrice(list: readonly number[], current: number, dir: -1 | 1): number {
  const sorted = [...list].sort((a, b) => a - b);
  const next = dir > 0 ? sorted.find((p) => p > current) : [...sorted].reverse().find((p) => p < current);
  return next ?? current;
}

/** "$1.75 → $2.00" when the draft differs from the price now, else nothing. */
export const priceChange = (current: number, draft: number): string | null => (current === draft ? null : `${money(current)} → ${money(draft)}`);

/**
 * What the road price does, at each level's precision: Easy the central crowd and gate, Normal the range, Hard last week.
 * `played` is whether any week has been played: the opening-price line belongs only to the first week, and a later week
 * with no loop nights last week still gets the forecast (or, on Hard, says so).
 */
export function roadConsequence(level: Level, f: { mid: number; low: number; high: number; gateLow: number; gateHigh: number } | null, last: { paid: number; price: number } | null, played: boolean): string {
  if (!last && !played) return "Opening price. We'll have attendance to go on next week.";
  if (level === 'hard' || !f) return last ? `last week ${n(last.paid)} at ${money(last.price)}` : 'no loop nights ran last week';
  if (level === 'easy') return `~${n(f.mid)} paid · ${dollars(f.gateLow)}–${dollars(f.gateHigh)} at the gate`;
  return `${n(f.low)}–${n(f.high)} paid`;
}

/**
 * A town whose own forecast at this price may miss its hall's rent (the designer's one added figure). Easy and Normal warn
 * on the same test, the low end of the town's range missing the rent; Easy says the figure, Normal only the risk. Hard: none.
 */
export function rentWarning(level: Level, town: string, capacity: number, f: { low: number; mid: number }, need: number): string | null {
  if (level === 'hard') return null;
  if (need > capacity) return `${town} can't cover the rent at this price, even full`;
  if (f.low >= need) return null;
  if (level === 'standard') return `${town} may not cover the rent`;
  const mid = Math.round(f.mid);
  return mid < need ? `${town}: ~${n(mid)} paid, ${n(need - mid)} short of the rent` : `${town}: ~${n(mid)} paid; a thin night falls short of the rent's ${n(need)}`;
}

/** One row of the rent table: paid seats needed at this price, or null when even a full house doesn't cover it. */
export interface HallRow { town: string; seats: number; need: number | null; rent: number }

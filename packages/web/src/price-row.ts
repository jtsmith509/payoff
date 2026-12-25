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
 * The draft against the price in force (the UI polish pass, spec §3): "$2.00 → $2.25 · about 160 fewer paid than at $2.00".
 * The baseline is the forecast at the price in force, never last week's actual crowd. Easy compares the centres, Normal the
 * ranges' midpoints, both with "about"; Hard, or no forecast, only the price change.
 */
export function priceCompare(level: Level, current: number, draft: number, at: (p: number) => { mid: number; low: number; high: number } | null): string | null {
  const change = priceChange(current, draft);
  if (!change || level === 'hard') return change;
  const now = at(current), then = at(draft);
  if (!now || !then) return change;
  const c = (x: { mid: number; low: number; high: number }) => (level === 'easy' ? x.mid : (x.low + x.high) / 2);
  const d = Math.round(c(then) - c(now));
  return `${change} · ${d === 0 ? `about the same paid as at ${money(current)}` : `about ${n(Math.abs(d))} ${d < 0 ? 'fewer' : 'more'} paid than at ${money(current)}`}`;
}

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

/**
 * Which Saturday price is in force (the UI polish pass, spec §3a): the office's (it prices each Saturday on its record
 * there), the road's (Saturday follows it), or a price of the owner's own. At most one of the two toggles is pressed.
 */
export const satMode = (byOffice: boolean, own: number | null): 'office' | 'road' | 'own' => (byOffice ? 'office' : own === null ? 'road' : 'own');
/**
 * An output's units (spec §2): the text split at " · ", each short chunk with a figure kept on one line, anything else
 * (a sentence, a long note) left to wrap like prose, so a phone never scrolls sideways (the final review, 390px).
 */
export const outputUnits = (text: string): { text: string; keep: boolean }[] =>
  text.split(' · ').filter((t) => t.length > 0).map((t) => ({ text: t, keep: /\d/.test(t) && t.length <= 32 }));

/**
 * Whose road price it is (I517). A price the player set stays until they change it or take the office's; the office's own
 * then stands beside it as a suggestion, instead of going back into the sheet unasked in the first week of a month.
 */
export function roadStart(mine: number | undefined, inForce: number, office: number): { price: number; suggest: number | null } {
  return mine === undefined || mine !== inForce ? { price: office, suggest: null } : { price: inForce, suggest: office === inForce ? null : office };
}

/** The player's own price after a week was answered: theirs when they moved it, nobody's when they took the office's. */
export function roadMine(mine: number | undefined, inForce: number, office: number, answered: number): number | undefined {
  const start = roadStart(mine, inForce, office).price;
  return answered === start ? (mine === inForce ? mine : undefined) : answered === office ? undefined : answered;
}

/** Why the office would ask another price, from the same nights its rule reads (`nextRoadPrice`): the last two prices the road was run at. */
export function roadReason(price: number, suggest: number, history: readonly { readonly shows: readonly { readonly kind: string; readonly price: number }[] }[]): string {
  const run = history.flatMap((w) => w.shows).filter((x) => x.kind === 'loop').reverse();
  const before = run.find((x) => x.price !== price)?.price;
  if (before === undefined) return suggest > price ? 'The road is better than three-quarters full.' : 'The road is under three-quarters full.';
  return suggest === before ? `The road made more a night at ${money(before)}.` : 'The last change paid, so take one more step.';
}

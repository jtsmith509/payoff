/** The broadcast desk's words (the text pilot, TEXT-PLAN §4). Pure, so the wording can be tested on its own. */
export type Finish = 'clean' | 'dirty' | 'dq' | 'draw';

/** A choice named by what it does: a result on the air settles a pairing; a DQ or a draw keeps the rematch open. */
export const choiceTitle = (finish: Finish | null): 'Settles a pairing' | 'Keeps the rematch open' | 'Interview only' =>
  finish === null ? 'Interview only' : finish === 'clean' || finish === 'dirty' ? 'Settles a pairing' : 'Keeps the rematch open';

/** An audience range, and whether it reaches the counter week's target when there is one: short of, can reach, clears. */
export function reachText(range: { low: number; high: number }, target: number | null): string {
  const r = range.low === range.high ? range.low.toFixed(1) : `${range.low.toFixed(1)}–${range.high.toFixed(1)}`;
  if (target === null) return r;
  const t = String(target);
  return range.high < target ? `${r}, short of ${t}` : range.low >= target ? `${r}, clears ${t}` : `${r}, can reach ${t}`;
}

/**
 * When the broadcast goes out (the TV audit): a station's goes out live on the loop card's night; a network's airs in its
 * Saturday slot, filmed on that night (kinescope: videotape came in 1956). `slot` is the network slot's label, null for a station's deal.
 */
export const airWhen = (slot: string | null, day: string, town: string | null): string =>
  slot ? `goes out ${slot}, filmed ${day}${town ? ` in ${town}` : ''}` : `goes out live ${day}${town ? ` from ${town}` : ''}`;
/** The same in a week's results: "Live Mon from Harbor City", or "Filmed Mon in Harbor City for Saturday 7:00–8:00 p.m.". */
export const airNote = (slot: string | null, day: string, town: string): string =>
  slot ? `Filmed ${day} in ${town} for ${slot}` : `Live ${day} from ${town}`;

/**
 * The counter week's target on the desk (the TV audit): none once the owner has taken an offer outright this week (the
 * letters are answered); "your counter" only while one is out or being sent; otherwise the record a counter would be judged by.
 */
export function counterTarget(o: { recordWeek: boolean; accepted: boolean; counterOut: boolean }, bar: number): string | null {
  if (!o.recordWeek || o.accepted) return null;
  return o.counterOut ? `This week's audience answers your counter: ${bar.toFixed(1)} or better.` : `This week's audience goes on the record a counter is judged by: ${bar.toFixed(1)} or better.`;
}

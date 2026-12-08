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

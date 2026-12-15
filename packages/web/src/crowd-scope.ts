/**
 * Crowd figures that say what they cover (the 0.66.0 playtest (proposal A)): a playtester read the five-night road total
 * labelled "a night", and the Classic's chip showed a figure above the hall's 4,000 seats. The road's figure names its
 * nights; the Classic's names its seats and what a sellout takes. Pure: main.ts gathers the figures.
 */

/** The road week's crowd: the loop's forecast summed over its nights, at the level's precision; on Hard, words. */
export type RoadCrowd = { kind: 'range'; lo: number; hi: number; nights: number } | { kind: 'words'; text: string };

/** Whole dollars from cents, as the masthead's own `dollars()` in main.ts words it. */
const dollars = (cents: number) => `$${Math.round(cents / 100).toLocaleString('en-US')}`;
const count = (n: number) => n.toLocaleString('en-US');

/** The road's chip: "6,345–7,495 · 5 nights", or Hard's words as they are. */
export function roadChip(r: RoadCrowd): { label: string; value: string } {
  if (r.kind === 'words') return { label: 'Road crowd', value: r.text };
  const range = r.lo === r.hi ? count(r.lo) : `${count(r.lo)}–${count(r.hi)}`;
  return { label: 'Road crowd', value: `${range} · ${r.nights} ${r.nights === 1 ? 'night' : 'nights'}` };
}

/** The Classic's known facts, allowed on every level: the hall's seats, and the gate if every one is sold at the price. */
export function classicChips(seats: number, priceCents: number): { seats: string; take: string } {
  return { seats: `${count(seats)} seats`, take: `${dollars(seats * priceCents)} at a sellout` };
}

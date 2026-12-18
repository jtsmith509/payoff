/**
 * Crowd figures that say what they cover (the 0.66.0 playtest (proposal A)): a playtester read the five-night road total
 * labelled "a night", and the Classic's chip showed a figure above the hall's 4,000 seats. The road's figure names its
 * nights; the Classic's names its seats and what a sellout takes. Pure: main.ts gathers the figures.
 */

/** The road week's crowd: the loop's forecast summed over its nights, at the level's precision; on Hard, words. */
/**
 * The road week's crowd: a range over the `nights` it covers, or Hard's words. `towns` is every loop town that week and
 * `missing` the names of those with no estimate yet (audit A02): an unknown house is never counted as zero.
 */
export type RoadCrowd = { kind: 'range'; lo: number; hi: number; nights: number; towns?: number; missing?: readonly string[] } | { kind: 'words'; text: string };

/** Whole dollars from cents, as the masthead's own `dollars()` in main.ts words it. */
const dollars = (cents: number) => `$${Math.round(cents / 100).toLocaleString('en-US')}`;
const count = (n: number) => n.toLocaleString('en-US');

/** Names in a list: "A", "A and B", "A, B and C". */
const listed = (xs: readonly string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`);

/** The towns with no estimate yet, said once (audit A02), or null when the week is complete. */
export function forecastGap(missing: readonly string[] | undefined): string | null {
  return missing?.length ? `No estimate yet for ${listed(missing)}` : null;
}

/**
 * The road's chip (copy pass release 1): "Forecast for 5 nights" over "6,450–7,319 paid"; an incomplete week names what
 * it covers and the gap; Hard's words as they are.
 */
export function roadChip(r: RoadCrowd): { label: string; value: string; gap?: string } {
  if (r.kind === 'words') return { label: 'Forecast', value: r.text };
  const range = r.lo === r.hi ? count(r.lo) : `${count(r.lo)}–${count(r.hi)}`;
  const gap = forecastGap(r.missing);
  if (gap) return { label: `Forecast for ${r.nights} of ${r.towns ?? r.nights + r.missing!.length} towns`, value: `${range} paid`, gap };
  return { label: r.nights === 1 ? 'Forecast' : `Forecast for ${r.nights} nights`, value: `${range} paid` };
}

/** The Classic's known facts, allowed on every level: the hall's seats, and the gate if every one is sold at the price. */
export function classicChips(seats: number, priceCents: number): { seats: string; take: string } {
  return { seats: `${count(seats)} seats`, take: `${dollars(seats * priceCents)} at a sellout` };
}

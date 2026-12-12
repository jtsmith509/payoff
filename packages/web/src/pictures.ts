/**
 * The pictures of the UI polish pass (spec §4–6): pure geometry and labels, drawn as SVG by the page code.
 * Shares run 0–1 and are clamped, so a forecast past the house or below nothing stays on the scale.
 */
const n = (x: number) => Math.round(x).toLocaleString('en-US');
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const share = (x: number, of: number) => (of > 0 ? Math.round(clamp01(x / of) * 10000) / 10000 : 0);

/** One night's or one town's house: the paid share as a fill, the forecast's low to high share as a bracket, open when it can sell out. */
export function stripGeometry(capacity: number, fill: number | null, bracket: readonly [number, number] | null): { fill: number | null; lo: number | null; hi: number | null; open: boolean } {
  const lo = bracket ? share(Math.min(bracket[0], bracket[1]), capacity) : null;
  const hi = bracket ? share(Math.max(bracket[0], bracket[1]), capacity) : null;
  return { fill: fill === null ? null : share(fill, capacity), lo, hi, open: !!bracket && capacity > 0 && Math.max(bracket[0], bracket[1]) >= capacity };
}

/** The label beside the strip, never inside it: "1,620 of 2,000 · 81%". */
export const stripLabel = (paid: number, capacity: number): string => `${n(paid)} of ${n(capacity)} · ${capacity > 0 ? Math.round((paid / capacity) * 100) : 0}%`;

export type PlotCol = { min: number; lo: number; hi: number; mid: number | null };
/**
 * The minutes plot's scale (spec §5): the highest high rounded up to the next half star, at least one star; each column
 * marked over when its length doesn't fit the room left on the card.
 */
export function plotScale(cols: readonly PlotCol[], over: (min: number) => boolean): { yMax: number; cols: Array<PlotCol & { over: boolean }> } {
  const top = cols.reduce((m, c) => Math.max(m, c.hi), 0);
  return { yMax: Math.max(1, Math.ceil(top * 2 - 1e-9) / 2), cols: cols.map((c) => ({ ...c, over: over(c.min) })) };
}
/** Bars on one scale (spec §5): each value over the largest; all zero when every value is zero. */
export function barWidths(values: readonly number[]): number[] {
  const top = values.reduce((m, v) => Math.max(m, v), 0);
  return values.map((v) => (top > 0 ? Math.max(0, v) / top : 0));
}

/**
 * What the booking page expected beside what happened (I500). Each match is read against the range it printed when the
 * card was approved: 87 in 100 land inside it, 11 beat it and 2 fall short, so a match outside it is news.
 */
export interface StarForecast { low: number; mid: number; high: number }
export interface BoutRead {
  label: string;
  /** Quarter stars, as printed. */
  low: number; high: number; got: number;
  landed: 'above' | 'in' | 'below';
  /** Stars outside the range; 0 inside it. */
  off: number;
}

const q4 = (x: number) => Math.round(x * 4) / 4;

/** The range as the booking page prints it. `narrow`: the share of it Easy prints, about its centre. */
export const printedRange = (f: StarForecast, narrow = 1): { low: number; high: number } =>
  ({ low: q4(f.mid - (f.mid - f.low) * narrow), high: q4(f.mid + (f.high - f.mid) * narrow) });

export function againstForecast(f: StarForecast, critics: readonly number[], narrow = 1): Omit<BoutRead, 'label'> | null {
  if (!critics.length) return null;
  const { low, high } = printedRange(f, narrow);
  const got = q4(critics.reduce((sum, x) => sum + x, 0) / critics.length);
  const off = got > high ? got - high : got < low ? got - low : 0;
  return { low, high, got, landed: off > 0 ? 'above' : off < 0 ? 'below' : 'in', off };
}

export const rangeText = (r: { low: number; high: number }): string => (r.low === r.high ? `about ${r.low}★` : `${r.low}–${r.high}★`);

const COUNT = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const count = (n: number) => COUNT[n] ?? String(n);

/** One line for the week, and the matches furthest outside their range on either side. */
export function weekVerdict<T extends BoutRead>(rows: readonly T[]): { line: string; best: T | null; worst: T | null; above: number; below: number } | null {
  const n = rows.length;
  if (!n) return null;
  const above = rows.filter(r => r.landed === 'above').length, below = rows.filter(r => r.landed === 'below').length;
  const said = [[n - above - below, 'came out as expected'], [above, 'did better'], [below, 'fell short']].filter((x): x is [number, string] => x[0] !== 0);
  const [[first, did], ...rest] = said as [[number, string], ...Array<[number, string]>];
  // The words that open the line stand alone, so they say what they're measured against.
  const opens = did === 'did better' ? 'did better than expected' : did === 'fell short' ? 'fell short of what was expected' : did;
  const who = n === 1 ? 'The match' : first === n ? (n === 2 ? 'Both matches' : `All ${count(n)} matches`) : `${count(first).charAt(0).toUpperCase()}${count(first).slice(1)} of ${count(n)} matches`;
  const line = [`${who} ${opens}`, ...rest.map(([k, what]) => `${count(k)} ${what}`)].join(rest.length > 1 ? ', ' : ' and ').replace(/, ([^,]*)$/, ' and $1');
  const far = (side: 'above' | 'below') => rows.filter(r => r.landed === side).reduce<T | null>((top, r) => (!top || Math.abs(r.off) > Math.abs(top.off) ? r : top), null);
  return { line: `${line}.`, best: far('above'), worst: far('below'), above, below };
}

/** Heat lands within 0.05 of its forecast 19 times in 20; only the twentieth is worth a number. */
export function heatNote(expected: number | undefined, got: number): string | null {
  if (expected === undefined) return null;
  return Math.abs(Math.round(got * 100) - Math.round(expected * 100)) <= 5 ? 'as expected' : `expected ${expected.toFixed(2)}`;
}

/**
 * What the booking page promised a wrestler's matches would do for Drawing Power, for a week they did something else.
 * The paper's own figure is the whole week, with the fade, promos and television in it, so the promise names the ring.
 * Half as much again, or eight points, is an ordinary night: about three movers in ten get a line.
 */
export function powerNote(expected: number | undefined, got: number | undefined): string | null {
  if (expected === undefined || got === undefined || Math.abs(got - expected) <= Math.max(8, Math.abs(expected) / 2)) return null;
  const n = Math.round(expected);
  return n ? `Expected ${n > 0 ? '+' : '−'}${Math.abs(n)} in the ring` : 'No change expected';
}

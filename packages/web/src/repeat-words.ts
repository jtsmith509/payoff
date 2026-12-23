/**
 * The rotate loop on the page (I410): what it says about a pairing that met on last week's weeknight card, one that
 * didn't, and a feud still short of the weeknight matches its blowoff needs. Hard keeps the words and drops the figure.
 */
import { MEETINGS_KEPT } from '@payoff/engine';

const COUNT = ['no', 'one', 'two', 'three', 'four', 'five', 'six'];
const count = (n: number): string => COUNT[n] ?? String(n);
/** A multiplier as a signed percentage, with a typographic minus. */
const percent = (mult: number): string => {
  const p = Math.round(100 * (mult - 1));
  return `${p < 0 ? '−' : '+'}${Math.abs(p)}%`;
};

/**
 * "Met last week · −4%", "Met two weeks running · −8%". A pair's record keeps its last MEETINGS_KEPT meetings, so a
 * streak that long may be longer: "Met three or more weeks running · −12%".
 */
export function repeatNote(streak: number, mult: number, showFigure: boolean): string {
  const met = streak <= 1 ? 'Met last week' : `Met ${count(streak)}${streak >= MEETINGS_KEPT ? ' or more' : ''} weeks running`;
  return showFigure ? `${met} · ${percent(mult)}` : met;
}

/** The lift on a pairing that didn't meet last week, for its forecast line only. */
export function freshNote(mult: number, showFigure: boolean): string {
  return showFigure ? `Fresh match · ${percent(mult)}` : 'Fresh match';
}

/** The result's line when the cost applied. */
export function repeatResultLine(): string {
  return 'The crowd saw them last week too.';
}

/** A result's reason with the repeat line after it, on the bouts the results explain most: the main event and semi-main. */
export function withRepeat(reason: string | null, slot: string, repeated: boolean): string | null {
  if (!repeated || (slot !== 'main' && slot !== 'semi')) return reason;
  return reason ? `${reason} ${repeatResultLine()}` : repeatResultLine();
}

/** What a feud long enough for its blowoff still needs, or null when it has its matches. */
export function matchesShort(n: number): string | null {
  return n <= 0 ? null : `needs ${count(n)} more weeknight match${n === 1 ? '' : 'es'}`;
}

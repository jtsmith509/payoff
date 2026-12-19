import { bandIndex, LETTER_BANDS } from '@payoff/engine';
import type { Difficulty } from './save';

export const measures = ['star', 'ring', 'talk', 'look', 'age'] as const;
export type Measure = typeof measures[number];
export const measureName: Record<Measure, string> = { star: 'Star Power', ring: 'Ring', talk: 'Talk', look: 'Look', age: 'Age' };
export type Ratings = Record<Measure, number | null>;
export interface RosterReading extends Ratings { count: number }

const banded = (key: Measure, level: Difficulty) => level !== 'easy' && key !== 'star' && key !== 'age';

/** Give each person one vote. Average visible bands, never the numbers hidden inside them. */
export function averages(rows: readonly Ratings[], level: Difficulty): RosterReading {
  const mean = (key: Measure): number | null => {
    if (!rows.length) return null;
    const letters = banded(key, level);
    let sum = 0;
    for (const row of rows) {
      const value = row[key];
      if (value === null) return null;
      sum += letters ? bandIndex(value) : Math.round(value);
    }
    return letters ? Math.round(sum / rows.length) : Math.round(sum * 10 / rows.length) / 10;
  };
  return { count: rows.length, star: mean('star'), ring: mean('ring'), talk: mean('talk'), look: mean('look'), age: mean('age') };
}

export function readingText(r: Ratings, key: Measure, level: Difficulty): string {
  const value = r[key];
  if (value === null) return '—';
  return banded(key, level) ? LETTER_BANDS[value]!.replace('-', '−') : String(value);
}

export function changeText(from: Ratings, to: Ratings, key: Measure, level: Difficulty): string {
  const a = from[key], b = to[key];
  if (a === null || b === null) return '—';
  if (banded(key, level)) return b === a ? '=' : b > a ? '↑' : '↓';
  const delta = Math.round((b - a) * 10) / 10;
  return delta === 0 ? '0' : (delta > 0 ? '+' : '−') + Math.abs(delta);
}

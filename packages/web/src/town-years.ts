/**
 * What the office remembers about each town (I418): how it felt about you over the last weeks. Pure: no DOM or storage.
 */
import type { TownWeekSummary } from '@payoff/engine';
import { MOOD_WEEKS } from './town-tastes';

export interface TownBook {
  /** The town's popularity at the start of each of the last weeks, oldest first. */
  recent: number[];
}
export type TownBooks = Record<string, TownBook>;

/** The books with one played week added. */
export function recordTowns(books: TownBooks | undefined, towns: readonly Pick<TownWeekSummary, 'townId' | 'popularityBefore'>[]): TownBooks {
  const out: TownBooks = { ...books };
  for (const t of towns) out[t.townId] = { recent: [...(books?.[t.townId]?.recent ?? []), Math.round(t.popularityBefore * 100) / 100].slice(-MOOD_WEEKS) };
  return out;
}

/** The books as they were saved, or null for a record that is damaged: the page then starts it again. */
export function townBooksOf(x: unknown): TownBooks | null {
  if (typeof x !== 'object' || x === null || Array.isArray(x)) return null;
  const ok = Object.values(x).every((b: unknown) => typeof b === 'object' && b !== null && Array.isArray((b as TownBook).recent) && (b as TownBook).recent.every((n) => typeof n === 'number' && Number.isFinite(n)));
  return ok ? (x as TownBooks) : null;
}

/**
 * What the office remembers about each town (I418): how it felt about you over the last weeks. Pure: no DOM or storage.
 */
import type { TownWeekSummary } from '@payoff/engine';
import { MOOD_WEEKS, moodTurn } from './town-tastes';

/** Weeks before the same town turning the same way is news again. */
const TOLD_WEEKS = 26;
export type Turn = 'hot' | 'cold';
type TownWeek = Pick<TownWeekSummary, 'townId' | 'popularityBefore' | 'popularityAfter' | 'taste'>;

export interface TownBook {
  /** The town's popularity at the start of each of the last weeks, oldest first. */
  recent: number[];
  /** The week the player was last told it had turned Hot, or Cold. */
  said?: { hot?: number; cold?: number };
}
export type TownBooks = Record<string, TownBook>;

/** The towns to say have turned Hot or Cold after a played week. */
export function turnsNow(books: TownBooks | undefined, towns: readonly TownWeek[], week: number): Record<string, Turn> {
  return Object.fromEntries(towns.flatMap((t): [string, Turn][] => {
    const turn = t.taste ? moodTurn(t.popularityBefore, t.popularityAfter) : null, told = turn && books?.[t.townId]?.said?.[turn];
    return turn && (told == null || week - told >= TOLD_WEEKS) ? [[t.townId, turn]] : [];
  }));
}

/** The books with one played week added. */
export function recordTowns(books: TownBooks | undefined, towns: readonly TownWeek[], week: number): TownBooks {
  const out: TownBooks = { ...books }, turns = turnsNow(books, towns, week);
  for (const t of towns) {
    const was = books?.[t.townId], turn = turns[t.townId], said = turn ? { ...was?.said, [turn]: week } : was?.said;
    out[t.townId] = { recent: [...(was?.recent ?? []), Math.round(t.popularityBefore * 100) / 100].slice(-MOOD_WEEKS), ...(said ? { said } : {}) };
  }
  return out;
}

/** The books as they were saved, or null for a record that is damaged: the page then starts it again. */
export function townBooksOf(x: unknown): TownBooks | null {
  if (typeof x !== 'object' || x === null || Array.isArray(x)) return null;
  const num = (n: unknown) => typeof n === 'number' && Number.isFinite(n), obj = (o: unknown): o is Record<string, unknown> => typeof o === 'object' && o !== null && !Array.isArray(o);
  const ok = Object.values(x).every((b: unknown) => obj(b) && Array.isArray(b.recent) && b.recent.every(num) && (b.said === undefined || (obj(b.said) && [b.said.hot, b.said.cold].every((n) => n === undefined || num(n)))));
  return ok ? (x as TownBooks) : null;
}

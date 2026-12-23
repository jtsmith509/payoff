/**
 * What the office remembers about each town (I418): how it felt about you over the last weeks, and a line for every year,
 * kept for good so it outlives the old weeks being packed away. Pure: no DOM or storage.
 */
import { calendarWeek, type TownWeekSummary } from '@payoff/engine';
import { MONTH_NAMES } from './civil';
import { countWord, type NightLine, type WeekReport } from './report';
import { MOOD_WEEKS, moodOf, moodTurn } from './town-tastes';

/** Weeks before the same town turning the same way is news again. */
const TOLD_WEEKS = 26;
export type Turn = 'hot' | 'cold';
type TownWeek = Pick<TownWeekSummary, 'townId' | 'popularityBefore' | 'popularityAfter' | 'taste'>;

/** One town's year. */
export interface TownYear {
  /** The promotion's year, counted from 1, and the first and last weeks of it on the books. */
  year: number; from: number; to: number;
  /** The town's popularity as the first of those weeks began and as the last ended. */
  start: number; end: number;
  shows: number; full: number;
  /** Set once the town has felt any other way than it did at the start. */
  left?: 1;
  /** The biggest house, with the night's main event by surname: a list, not fields, to keep a long career's save small. */
  best?: [week: number, day: string, attendance: number, a: string, b: string];
}
/** A played week, as the books read it. */
type Played = Pick<WeekReport, 'week'> & { readonly nights: ReadonlyArray<Pick<NightLine, 'townId' | 'day' | 'attendance' | 'capacity'> & { readonly matches: ReadonlyArray<{ readonly a: string; readonly b: string }> }> };

export interface TownBook {
  years: TownYear[];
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

/** Two places, never rounded up into the next mood. */
const kept = (n: number): number => Math.floor(n * 100) / 100;
const surname = (name: string): string => name.replace(/["“”]/g, '').split(/\s+/).at(-1) ?? name;

/** A town's years with one played week added. */
function addWeek(years: readonly TownYear[], t: TownWeek, rep: Played): TownYear[] {
  const year = calendarWeek(rep.week).year, last = years.at(-1);
  const y: TownYear = last?.year === year ? { ...last } : { year, from: rep.week, to: rep.week, start: kept(t.popularityBefore), end: 0, shows: 0, full: 0 };
  y.to = rep.week;
  y.end = kept(t.popularityAfter);
  if (moodOf(y.end) !== moodOf(y.start)) y.left = 1;
  for (const n of rep.nights) {
    if (n.townId !== t.townId || n.attendance <= 0) continue;
    y.shows++;
    if (n.attendance >= n.capacity) y.full++;
    const main = n.matches.at(-1);
    if (main && n.attendance > (y.best?.[2] ?? 0)) y.best = [rep.week, n.day, n.attendance, surname(main.a), surname(main.b)];
  }
  return [...(last?.year === year ? years.slice(0, -1) : years), y];
}

/** The books with one played week added. */
export function recordTowns(books: TownBooks | undefined, towns: readonly TownWeek[], rep: Played): TownBooks {
  const out: TownBooks = { ...books }, turns = turnsNow(books, towns, rep.week);
  for (const t of towns) {
    const was = books?.[t.townId], turn = turns[t.townId], said = turn ? { ...was?.said, [turn]: rep.week } : was?.said;
    out[t.townId] = { years: addWeek(was?.years ?? [], t, rep), recent: [...(was?.recent ?? []), kept(t.popularityBefore)].slice(-MOOD_WEEKS), ...(said ? { said } : {}) };
  }
  return out;
}

/** "Fair in January, warm by December. Best house: 2,340 for Boyle and Becker, October 10." `running`: the year isn't over. */
export function yearLine(y: TownYear, say: { date: (week: number, day: string) => string }, running = false): string {
  // The season's calendar, not the date: week 1 of some years ends in the last days of December.
  const month = (week: number): string => MONTH_NAMES[calendarWeek(week).month - 1]!;
  const was = moodOf(y.start), is = moodOf(y.end), then = running ? 'now' : `by ${month(y.to)}`;
  const felt = was !== is ? `${was} in ${month(y.from)}, ${is.toLowerCase()} ${then}.` : y.left ? `${was} in ${month(y.from)} and again ${then}.` : `${was} ${running ? 'so far' : 'all year'}.`;
  const full = y.full && `Full ${y.full === 1 ? 'once' : y.full === 2 ? 'twice' : `${countWord(y.full)} times`}.`;
  const best = () => { if (!y.best) return null; const [week, day, attendance, a, b] = y.best; return `Best house: ${attendance.toLocaleString('en-US')} for ${a} and ${b}, ${say.date(week, day)}.`; };
  return [felt, full || best()].filter(Boolean).join(' ');
}

/** Points a town has to move over a year for the year in review to name it. */
const MOVED = 3;
/** The towns that warmed and cooled most in a year. */
export function yearMovers(books: TownBooks | undefined, year: number): { warmed?: string; cooled?: string } {
  const moves = Object.entries(books ?? {}).flatMap(([id, b]) => b.years.filter((y) => y.year === year).map((y) => ({ id, by: y.end - y.start }))).sort((a, b) => b.by - a.by);
  const up = moves[0], down = moves.at(-1);
  return { ...(up && up.by >= MOVED ? { warmed: up.id } : {}), ...(down && down.by <= -MOVED ? { cooled: down.id } : {}) };
}

/** The books as they were saved, or null for a record that is damaged: the page then starts it again. */
export function townBooksOf(x: unknown): TownBooks | null {
  if (typeof x !== 'object' || x === null || Array.isArray(x)) return null;
  const num = (n: unknown) => typeof n === 'number' && Number.isFinite(n), obj = (o: unknown): o is Record<string, unknown> => typeof o === 'object' && o !== null && !Array.isArray(o);
  const nums = (o: Record<string, unknown>, ...ks: string[]) => ks.every((k) => num(o[k]));
  const best = (o: unknown) => o === undefined || (Array.isArray(o) && o.length === 5 && num(o[0]) && num(o[2]) && [o[1], o[3], o[4]].every((k) => typeof k === 'string'));
  const ok = Object.values(x).every((b: unknown) => obj(b) && Array.isArray(b.recent) && b.recent.every(num)
    && Array.isArray(b.years) && b.years.every((y: unknown) => obj(y) && nums(y, 'year', 'from', 'to', 'start', 'end', 'shows', 'full') && best(y.best))
    && (b.said === undefined || (obj(b.said) && [b.said.hot, b.said.cold].every((n) => n === undefined || num(n)))));
  return ok ? (x as TownBooks) : null;
}

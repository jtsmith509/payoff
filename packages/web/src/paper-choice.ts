/** Which true story leads the paper (I522): the rarest news first, and nothing told again too soon. A paper keeps the one it ran. */
import type { RoadEdition } from './courier';
import type { WeekReport } from './report';
import { PAPER_STORIES } from './paper-stories';
import { peopleIn, type Facts } from './paper-tell';
import type { Fit } from './paper-rules';

/** The story a week's paper ran: its number, the facts it printed, and the night its photograph shows. */
export interface Told { n: number; v: Facts; at?: number }

/** The kinds of news, by how many weeks in a hundred have one (docs/writing/SITUATIONS.md), and the stories for each. */
const KINDS: readonly (readonly [number, ...number[]])[] = [
  [10, 1, 2, 3, 60, 61], [12, 4, 5, 6, 7, 67], [22, 8, 56, 57, 58, 59], [19, 9, 10, 11, 12, 62, 63], [12, 13, 14, 15, 64], [9, 16, 17, 65, 66],
  [23, 18, 19, 20, 21], [26, 22, 23, 68, 69], [10, 24, 25, 70, 71, 72], [6, 26, 27, 73], [7, 28, 29, 74, 75], [27, 30, 76, 77, 78],
  [21, 31, 79, 80, 81, 82], [25, 32, 33, 34, 83], [12, 35, 36, 84, 85], [4, 37, 38, 86, 87], [11, 39, 88, 89, 90], [3, 40, 41, 91], [3, 42, 92],
  [19, 43, 93, 94, 95], [9, 44, 45, 46, 47, 48, 96], [32, 49, 50, 51, 97], [6, 52, 53, 98], [5, 54, 55, 99, 100], [15, 101, 102, 103],
  [2, 104, 105, 106], [12, 107, 108, 109], [2, 110, 111, 112], [32, 113, 114, 115], [3, 116, 117, 118], [4, 119, 120, 121], [2, 122, 123, 124],
  [43, 125, 126], [39, 127, 128, 129, 175], [2, 130], [34, 131, 132], [66, 133], [46, 134, 135], [1, 136], [0.5, 137], [0.5, 138], [0.5, 139],
  [8, 140, 141, 142, 143, 144, 145, 146, 147, 148, 149], [12, 150, 151, 152, 153, 154, 155], [0.2, 156], [8.5, 157, 158, 159], [2, 160, 161],
  [3, 162, 163], [1, 164, 165], [30, 166, 167, 168, 169], [21, 170, 171, 172, 173], [6, 174],
];
const KIND = new Map(KINDS.flatMap(([, ...stories], k) => stories.map((n) => [n, k] as const)));
/** Weeks before the same story, the same kind of news, and the same people or town may lead again. */
const STORY_REST = 52, KIND_REST = 6, SUBJECT_REST = 3;

const subjects = (v: Facts) => [...peopleIn(v), ...(typeof v.t === 'string' ? [v.t] : [])];
/** News the paper can't leave out leads whatever else is true. Null: any story may lead. Empty: the news has no story, and leads in its own words. */
export function mustLead(rep: Pick<WeekReport, 'champ' | 'cancelled' | 'injured'>, changed: boolean): readonly number[] | null {
  if (rep.champ) return rep.champ.kind === 'vacant' ? [156] : [140, 141, 142, 143, 144, 145, 146, 147, 148, 149, 159];
  if (rep.cancelled.length) return [];
  if (rep.injured) return [104, 105, 106];
  return changed ? [] : null;
}

/** A week's big show: its night in the report, the two in its main event, and whether it's the year's biggest. */
export interface BigNight { at: number; names: readonly string[]; classic?: true }
export function bigShowOf(rep: Pick<WeekReport, 'nights'>): BigNight | undefined {
  const at = rep.nights.findLastIndex((n) => n.kind !== 'loop'), main = rep.nights[at]?.matches.at(-1);
  return main && { at, names: [main.a, main.b], ...(rep.nights[at]!.kind === 'tentpole' ? { classic: true as const } : {}) };
}

/**
 * `past` is what each earlier week's paper told, by week. A big show's paper leads with the show whenever it has a story,
 * and the Classic's leads with nothing else: with no story of its own its result does (null). `read` counts the player's
 * other careers that ran each story: the least read go first, then the rarest news (I534).
 */
export function chooseStory(fits: readonly Fit[], past: ReadonlyMap<number, Told>, week: number, seed: number, big?: BigNight, read: ReadonlyMap<number, number> = new Map()): Told | null {
  const told = [...past].filter(([w]) => w < week), ago = (is: (t: Told) => boolean) => week - Math.max(-Infinity, ...told.filter(([, t]) => is(t)).map(([w]) => w));
  const free = fits.filter((f) => ago((t) => t.n === f.n) >= STORY_REST);
  const rested = free.filter((f) => ago((t) => KIND.get(t.n) === KIND.get(f.n)) >= KIND_REST);
  const fresh = rested.filter((f) => ago((t) => subjects(t.v).some((s) => subjects(f.v).includes(s))) >= SUBJECT_REST);
  const show = (f: Fit) => { const who = peopleIn(f.v); return f.at === big!.at && (!who.length || who.some((s) => big!.names.includes(s))); };
  const shows = big ? [fresh, rested, ...(big.classic ? [free] : [])].map((p) => p.filter(show)) : [], met = (n: number) => read.get(n) ?? 0;
  const all = [...shows, ...(big?.classic ? [] : [fresh, rested, free])].find((p) => p.length) ?? [], least = Math.min(...all.map((f) => met(f.n)));
  const pool = all.filter((f) => met(f.n) === least), used = (n: number) => told.filter(([, t]) => t.n === n).length;
  // The same seed always picks the same story; another career with the same choices may pick another.
  const draw = (n: number) => ((seed + 1) * 7919 + week * 104729 + n * 1299709) % 1009;
  const best = pool.sort((a, b) => KINDS[KIND.get(a.n)!]![0] - KINDS[KIND.get(b.n)!]![0] || used(a.n) - used(b.n) || draw(a.n) - draw(b.n))[0];
  return best ? { n: best.n, v: best.v, ...(best.at !== undefined ? { at: best.at } : {}) } : null;
}

/** The stories that say who won the match they're about; the others leave the official result to be printed under them. */
const SAYS_WHO = new Set([9, 10, 11, 12, 28, 29, 58, 62, 63, 69, 74, 80, 82, 83, 98, 101, 102, 103, 105, 113, 114, 115, 119, 120, 121, 130, 131, 132, 133, 136, 140, 141, 142, 143, 144, 145, 146, 147, 148, 149, 150, 151, 152, 153, 154, 155, 157, 158, 159, 167, 168, 171, 174]);
/** Whether this story already gives the big show's result. */
export const saysWho = (t: Told, big: BigNight): boolean => t.at === big.at && SAYS_WHO.has(t.n) && big.names.every((x) => peopleIn(t.v).includes(x));

/** Somebody gone for good, and the station giving up wrestling: news that's also a line of its own beside the lead (big-news.ts). */
const LEAVING = new Set([110, 111, 112, 139, 156]), OFF_AIR = new Set([164, 165]);
export const tellsNews = (t: Told | undefined, line: { who?: string; letter?: true }): boolean =>
  !!t && (line.letter ? OFF_AIR.has(t.n) : LEAVING.has(t.n) && line.who === t.v.a);

/** What each week's front page ran: a story, or a plain account of one town's night. */
export type Editions = Record<number, Told | RoadEdition>;
export const isTold = (x: Told | RoadEdition | undefined): x is Told => !!x && 'n' in x;
/** A saved paper is one of the paper's own stories with facts to print, or a town and one of the plain wordings. */
export function readEditions(raw: unknown): Editions {
  if (!raw || typeof raw !== 'object') return {};
  return Object.fromEntries(Object.entries(raw).filter(([week, x]) => /^\d+$/.test(week) && (readTold(x) || (x &&
    typeof x.town === 'string' && typeof x.form === 'string' && typeof x.repeat === 'boolean'))));
}

/** A saved story, or null if it can't be printed: a number the paper has, and facts that are words and numbers. */
export function readTold(x: unknown): Told | null {
  const t = x as Told | null;
  if (!t || typeof t !== 'object' || !Number.isInteger(t.n) || !PAPER_STORIES[t.n - 1] || !t.v || typeof t.v !== 'object' || (t.at !== undefined && !Number.isInteger(t.at))) return null;
  return Object.values(t.v).every((y) => typeof y === 'string' || (typeof y === 'number' && Number.isFinite(y))) ? t : null;
}

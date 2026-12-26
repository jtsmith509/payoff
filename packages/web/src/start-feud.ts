/**
 * Start a feud in pictures (I529, backlog 201), pure: every pair that could start one, best first; the booker's few
 * ideas; what each date means; and the plot of how hot it gets. No DOM or storage; the page draws it (screens/start-feud).
 */
import { PREMISE_TITLE, type PremiseFit, type PremiseKind } from '@payoff/engine';
import { FIT_WORD } from './premise';

/** A pair that could start a feud this week, as the booker reads it. */
export interface StartLead {
  a: string; b: string;
  /** Heat going in to the show he'd settle it at (`end`), booked every week, on the story he'd sell it on. */
  heat: number;
  end: number | null;
  /** Their first match as this week's main event; null before he has a read on one of them. */
  stars: number | null;
  /** Their Drawing Power together: what parts two pairs that would burn as hot. */
  power: number;
  sides: readonly [string, string];
  /** The story he'd sell it on and its fit; null when none fits, undefined in a career without stories. */
  kind: PremiseKind | null | undefined;
  fit: PremiseFit | null;
  /** There's a show left that they could settle it at. */
  fits: boolean;
  /** They've only just finished one: only the player can start it again. */
  cooling?: true;
}

/** Best first: the heat they'd settle it at, then the match itself, then the names. The same order on every asking. */
export function rankLeads(leads: readonly StartLead[]): StartLead[] {
  return [...leads].sort((x, y) => Number(y.fits) - Number(x.fits) || y.heat - x.heat || (y.stars ?? 0) - (x.stars ?? 0) || y.power - x.power || (x.a + x.b < y.a + y.b ? -1 : 1));
}

/** A wrestler's opponents, in the order of the ranked pairs. */
export function bestAgainst(ranked: readonly StartLead[], who: string): { id: string; lead: StartLead }[] {
  return ranked.flatMap((x) => (x.a === who ? [{ id: x.b, lead: x }] : x.b === who ? [{ id: x.a, lead: x }] : []));
}

const across = (x: StartLead): boolean => x.sides[0] !== x.sides[1];

/** The booker's few ideas: the hottest pairs with a side to cheer and a story that fits, nobody in two of them; the best there is when none is. */
export function bookerIdeas(ranked: readonly StartLead[], most = 3): StartLead[] {
  const used = new Set<string>(), out: StartLead[] = [];
  for (const x of ranked) {
    if (out.length === most) break;
    if (!x.fits || x.cooling || !across(x) || x.fit === 'weak' || used.has(x.a) || used.has(x.b)) continue;
    out.push(x);
    used.add(x.a).add(x.b);
  }
  return out.length ? out : ranked.slice(0, 1);
}

/** Under this much heat by the show they'd settle it at, a pair never got going: the booker reads nothing between them. */
export const NO_SPARK = 1.25;

/** Why he suits him, in a few words: what the crowd would have to work with, then the story. */
export function foeWhy(x: StartLead): string {
  if (!x.fits) return 'No big show left for them';
  if (x.cooling) return 'They\'ve just finished one';
  if (!across(x)) return `Two ${x.sides[0]}s: nobody to ${x.sides[0] === 'face' ? 'boo' : 'cheer'}`;
  if (x.heat < NO_SPARK) return 'No spark between them';
  if (x.kind === undefined) return 'A face against a heel';
  return x.kind && x.fit ? `${PREMISE_TITLE[x.kind]}, ${FIT_WORD[x.fit].toLowerCase()}` : 'No story fits them well';
}

/** What to call each of them under a small picture: the last name, with the first where two share it, and never the nickname. */
export function briefNames(people: readonly (readonly [string, string])[]): Map<string, string> {
  const words = people.map(([id, name]) => [id, name.replace(/["“][^"”]*["”]\s*/g, '').trim().replace(/^The /, '').split(/\s+/)] as const), count = new Map<string, number>();
  for (const [, w] of words) count.set(w.at(-1)!, (count.get(w.at(-1)!) ?? 0) + 1);
  return new Map(words.map(([id, w]) => [id, w.length > 1 && count.get(w.at(-1)!)! > 1 ? `${w[0]!} ${w.at(-1)!}` : w.at(-1)!]));
}

/** A big show on the way: whether they could settle it there, and whether it would be past its peak by then. */
export interface StartDate { week: number; ready: boolean; stale: boolean }

/** What choosing a date would mean, against the one chosen. */
export function dateWord(d: StartDate, chosen: number | null): string {
  return !d.ready ? 'too soon' : d.stale ? 'past peak' : d.week === chosen ? 'settle it' : chosen !== null && d.week < chosen ? 'or go sooner' : 'or hold on';
}

/** Hundredths of the plot between two dates that leave room for both their words at any width it's drawn. */
const ROOM = 26;
/**
 * The dates said under the plot: every one it could be settled on (`can`), however close, since each is a choice (I541),
 * and the others where there's room for their words. The rest keep their line on the plot.
 */
export function spreadDates(weeks: readonly number[], can: readonly number[], x: (week: number) => number): number[] {
  const out = weeks.filter((wk) => can.includes(wk));
  for (const wk of weeks) if (!out.includes(wk) && out.every((o) => Math.abs(x(o) - x(wk)) >= ROOM)) out.push(wk);
  return out.sort((a, b) => a - b);
}
/** How those dates lie: under their lines, under them on a wide page only, or in a row that wraps. */
export function rowOf(weeks: readonly number[], x: (week: number) => number): '' | 'tight' | 'plain' {
  const near = Math.min(100, ...weeks.slice(1).map((wk, k) => x(wk) - x(weeks[k]!)));
  return near >= ROOM ? '' : near >= 20 ? 'tight' : 'plain';
}

/** The plot's scale, in hundredths of its box: weeks across, heat up from 1, with at least three steps. */
export function plotOf(path: readonly { week: number; heatIn: number }[]): { ticks: number[]; x(week: number): number; y(heat: number): number; line: string } {
  const first = path[0]?.week ?? 0, span = Math.max(1, (path.at(-1)?.week ?? 0) - first);
  const top = Math.max(3, Math.ceil(Math.max(1, ...path.map((p) => p.heatIn)) + 0.05));
  const x = (week: number) => Math.round(1000 * (week - first) / span) / 10, y = (heat: number) => Math.round(1000 * (top - Math.max(1, heat)) / (top - 1)) / 10;
  return { ticks: Array.from({ length: top }, (_, k) => k + 1), x, y, line: path.map((p, k) => `${k ? 'L' : 'M'}${x(p.week)} ${y(p.heatIn)}`).join(' ') };
}

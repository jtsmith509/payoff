import { type FinishType, type Television, letterBand, offerablePoints, positionLabel, type GoalResult } from '@payoff/engine';
import { type Child, h } from '../dom';
import { type MatchLine, type WeekReport } from '../report';
import { dateFull, dayName, fromIsoDay, saturdayOf, yearName } from '../civil';
import { cashCell } from '../ending-copy';
import { type PictureCard } from '../cards';
import { type BillBout, type ShowBill } from '../bill';
import { lineWords } from '../finish-words';
import { type SaveInfo } from '../save';

export const SLOT_TITLES: Record<string, string> = { main: 'Main event', semi: 'Semi-main', third: 'Third bout', fourth: 'Fourth bout', fifth: 'Fifth bout', opener: 'Opener' };

export const slotTitle = (index: number, size: number) => SLOT_TITLES[positionLabel(size - 1 - index, size)] ?? `Bout ${index + 1}`;

/** A forecast star value as results show stars: the nearest quarter. */
export const q4 = (x: number) => Math.round(x * 4) / 4;


// ---- helpers -----------------------------------------------------------------

export const dollars = (cents: number) => `$${Math.round(cents / 100).toLocaleString('en-US')}`;

/** A story ending's cash figure (copy audit §1): the judge's cash goal sets its colour, a tie reads "Broke even", and cents show when rounding would erase them. */
export const cashFigure = (gained: number, goals: readonly GoalResult[]): HTMLElement => { const c = cashCell(gained, goals.find((y) => y.id === 'cash')?.met); return h('b', { class: `num ${c.tone === 'even' ? '' : c.tone}` }, c.text); };

export const price = (cents: number) => `$${(cents / 100).toFixed(2)}`;

export const countRange = (lo: number, hi: number) => (lo === hi ? lo.toLocaleString('en-US') : `${lo.toLocaleString('en-US')}–${hi.toLocaleString('en-US')}`);

export const grade = (v: number) => letterBand(v);

export const starText = (s: number | null) => (s === null ? 'unrated' : `${s.toFixed(2).replace(/\.?0+$/, '')}★`);

export const FINISH_WORDS: Record<string, string> = { clean: 'clean', dirty: 'dirty', dq: 'DQ', draw: 'draw', no_contest: 'no contest' };

/**
 * A result's words when it has something the old words can't say (D207): a stipulation or a time-limit draw. A plain bout
 * keeps each surface's own words.
 */
export const worded = (m: Pick<MatchLine, 'a' | 'b' | 'winner' | 'finish' | 'minutes' | 'stip' | 'falls' | 'firstFall' | 'broken'>) =>
  !m.broken && (m.stip !== undefined || m.finish === 'draw') ? lineWords(m) : null;

export const Cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);

/** A save's week in words (D135 S1, I202): "Week 40, 1952". */
export const whenText = (i: Pick<SaveInfo, 'year' | 'week' | 'closeDate'>): string | null => i.closeDate ?? (i.week === null ? null : `Week ${i.week}, ${yearName(i.year ?? 1)}`);

/** The same for a file name: "week-40", "year-2-week-3". */
export const whenFile = (i: { year: number | null; week: number | null }): string => `${i.year !== null && i.year > 1 ? `year-${i.year}-` : ''}week-${i.week ?? 0}`;

/** The text a cell shows, for a phone row's line 2. */
export function cellText(c: Child): string {
  if (c === null || c === undefined || c === false) return '';
  if (Array.isArray(c)) return c.map(cellText).join('');
  // A stacked cell's lines keep a space between them ("heel" over "turned, 77% there").
  // A stacked cell's lines keep a space between them ("heel" over "turned, 77% there"); a Feuds cell's stacked facts a
  // separator ("Ended" over "Week 12 · dropped").
  const text = (n: Node): string => (n.nodeType === Node.TEXT_NODE ? n.textContent ?? '' : [...n.childNodes].map(text).filter((t) => t.trim() !== '').join(n instanceof Element && n.classList.contains('cell-stack') ? ' · ' : n instanceof Element && n.classList.contains('stack') ? ' ' : ''));
  return (c instanceof Node ? text(c) : String(c)).replace(/\s+/g, ' ').trim();
}

/** A desk key as a DOM id's tail: a decision's key holds colons and slashes. */
export const domId = (key: string): string => key.replace(/[^\w-]/g, '_');


/** The deal on the air's name in a sentence: a network's own ("the Keystone Television Network", D197), else the station's. */
export const airName = (tv: Television): string => tv.network?.name ?? tv.station.name;

/** A station score or its bar, to two decimals wherever the two are compared (Codex: 20.48 printed as 20.5 against a 20.5 bar). */
export const score2 = (x: number): string => x.toFixed(2);

/** A Saturday as the Cards' line says it: "April 26". */
export const saturdayWords = (wk: number) => dateFull(saturdayOf(wk)).replace(/, \d{4}$/, '');


/** A critic's score as the programs printed it: 2¼★, ½★. */
export const quarterStars = (x: number): string => { const q = Math.round(x * 4), w = Math.floor(q / 4), f = q % 4; return `${w || !f ? w : ''}${['', '¼', '½', '¾'][f]}`; };

/** Dollars and cents, as a check and a slip write them. */
export const cents2 = (c: number) => `$${(c / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** Who is on a card: one wrestler, or the Classic's two. */
export const cardNames = (c: PictureCard): string => (c.other ? `${c.name} vs. ${c.other.name}` : c.name);
export const cardLabel = (c: PictureCard): string => `Picture card No. ${c.no}: ${cardNames(c)}, ${c.kind === 'champion' ? `champion, ${c.line}` : c.kind === 'guest' ? 'guest star' : c.line}`;


/** A bout's billing above its names: the title, then the stipulation. */
export const billingOf = (x: BillBout) => [x.title, x.stip].filter(Boolean).join(' · ');

/** A feud's premise as the poster sells it, under the names (D178). */
export const taglineOf = (x: BillBout | undefined, k: number) => (x?.premise ? h('p', { class: 'sf-premise', id: `sf-premise-${k}` }, x.premise) : null);

/** The night's date as the poster prints it: "Saturday night · November 22". */
export const posterDate = (b: ShowBill) => ((d) => `${dayName(d)} night · ${dateFull(d).replace(/, \d{4}$/, '')}`)(fromIsoDay(b.date));

export const slotName = (k: number, n: number) => (k === 0 ? 'Main event' : k === 1 ? 'Semi-main event' : k === n - 1 ? 'Opener' : 'Preliminary');


/** A small count in words, as the desk says it: "five bouts". */
export const countWord = (n: number): string => ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'][n] ?? String(n);

export const listNames = (xs: string[]) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`);

/** Points, his share weight in each night's payoff (D156), to two places. */
export const pointsText = (p: number) => offerablePoints(p).toFixed(2);

/** What airing a bout with this finish does in the towns the station reaches (D166). */
export const airedFinish = (f: FinishType) => f === 'clean' ? 'Settles it on the air. Towns that see it won\'t pay as much to see them again for two weeks.'
  : f === 'dirty' ? 'Settles it on the air, with an argument left over: it costs the rematch about half what a clean finish does.'
  : 'Builds it: towns that see it want the rematch.';

export const nightId = (r: WeekReport, day: string, prefix = 'night') => `${prefix}-${r.week}-${day}`;

/**
 * The close of a promotion (Promotion Mode §5.8): the final screen's lines, from the closed years and the wins earned
 * since it began. Pure. Dates are civil: a week's month comes from its Saturday.
 */
import { dateFull, dateLongLocal, nightDate, yearName } from './civil';
import type { Story, Win } from './wins';
import type { YearReview } from './year';

export interface CloseInput {
  name: string;
  reviews: readonly YearReview[];
  /** The week the promotion folded in, when it did. */
  folded?: { week: number };
  /** The wins dated after the promotion began. */
  winsSince: readonly Win[];
  /** A difficulty's name for the page; the id itself when not given. */
  difficultyName?: (id: string) => string;
}
export interface CloseLines { title: string; dateLine: string; years: string[]; earned: string[] }

/** The date a promotion that plays all eight seasons closes on. */
export const CLOSE_DATE = 'January 1, 1960';

/** Both the saved game and the close itself use the Saturday of an early fold. */
export const closeDate = (foldWeek?: number): string => foldWeek === undefined ? CLOSE_DATE : dateFull(nightDate(foldWeek, 'Sat'));

const STORY_NAME: Record<Story, string> = {
  'first-champion': 'The First Champion', road: 'Road to December', channel6: 'Channel 6', vacant: 'The Vacant Belt', saturdays: 'Three Saturdays', bids: 'The Television Bids',
};
const dollars = (cents: number): string => `${cents < 0 ? '−' : ''}$${Math.round(Math.abs(cents) / 100).toLocaleString('en-US')}`;

function yearLine(r: YearReview): string {
  const c = r.classic;
  const classic = !c ? 'the Classic: not held'
    : `the Classic: ${c.main ? `${c.main.a} vs ${c.main.b}` : 'no main event'} · ${c.attendance.toLocaleString('en-US')} of ${c.capacity.toLocaleString('en-US')}`;
  return `${yearName(r.year)} · cash ${dollars(r.cashEnd)} · ${classic} · champion ${r.title?.holder ?? 'none'}`;
}

export function closeLines(o: CloseInput): CloseLines {
  const dateLine = closeDate(o.folded?.week);
  return {
    title: o.folded ? `${o.name} closed its doors in ${dateLine.replace(/ \d+,/, '')}` : o.name,
    dateLine,
    years: o.reviews.map(yearLine),
    earned: o.winsSince.map((w) => `${STORY_NAME[w.story] ?? w.story} · won ${dateLongLocal(w.at)}, ${o.difficultyName ? o.difficultyName(w.difficulty) : w.difficulty}`),
  };
}

/**
 * What happened in a bout, in words (D207): the fall score, a draw and its time limit, and the stipulation. The words are
 * a predicate ("won two falls to one"); each surface puts its own subject and sentence around them. A fall score is worded
 * only when the result keeps it: a 2–1 or 2–0 needs a winner, a 1–1 needs a draw, so a score left behind by a substitute,
 * a refusal, a broken finish or a crowning never reaches the page.
 */
import type { FallScore, FinishType, StipulationKind } from '@payoff/engine';
import type { MatchLine } from './report';

export interface ResultFacts {
  /** Null: no winner (a draw or a no contest). */
  readonly winner: string | null;
  readonly loser?: string;
  readonly finish: FinishType | 'no_contest';
  readonly minutes: number;
  readonly stip?: StipulationKind;
  readonly falls?: FallScore;
  /** Who took the first fall, by id (falls matches only). */
  readonly firstFall?: string | null;
}

export interface ResultWords {
  /** For a line or a table cell. */
  readonly short: string;
  /** For a sentence: adds the deciding fall's finish, the first fall and the stipulation. */
  readonly long: string;
}

/** The fall score the result kept, or null. */
export function keptFalls(r: Pick<ResultFacts, 'winner' | 'finish' | 'falls'>): FallScore | null {
  if (r.falls === undefined) return null;
  if (r.falls === '1-1') return r.winner === null && r.finish === 'draw' ? '1-1' : null;
  return r.winner !== null && r.finish !== 'draw' && r.finish !== 'no_contest' ? r.falls : null;
}

const DECIDER: Partial<Record<FinishType | 'no_contest', string>> = { dirty: 'a dirty finish', dq: 'by disqualification' };
const SINGLE: Record<FinishType | 'no_contest', (m: number) => string> = {
  clean: () => 'won clean',
  dirty: () => 'won dirty',
  dq: () => 'won by disqualification',
  draw: (m) => `went the ${m}-minute limit`,
  no_contest: () => 'ended in a no contest',
};

export function resultWords(r: ResultFacts, names: (id: string) => string): ResultWords {
  const score = keptFalls(r);
  if (score !== null) {
    const short = score === '2-1' ? 'won two falls to one' : score === '2-0' ? 'won in straight falls' : `fought to a ${r.minutes}-minute draw, a fall apiece`;
    let long = short;
    const decider = DECIDER[r.finish];
    if (decider && score !== '1-1') long += `, the ${score === '2-1' ? 'third' : 'second'} ${decider}`;
    if (score !== '2-0' && r.firstFall) long += `; ${names(r.firstFall)} took the first fall`;
    return { short, long };
  }
  const short = SINGLE[r.finish](r.minutes);
  let long = short;
  if (r.finish !== 'no_contest') {
    if (r.stip === 'cage') long += ' in the steel cage';
    else if (r.stip === 'nodq') long += ' with no disqualification';
    else if (r.stip === 'llt' && r.winner !== null && r.loser) long += `, and ${names(r.loser)} leaves town`;
  }
  return { short, long };
}

/** A report's line in words: its names are the billed names, so they stand for themselves. */
export function lineWords(m: Pick<MatchLine, 'a' | 'b' | 'winner' | 'finish' | 'minutes' | 'stip' | 'falls' | 'firstFall'>): ResultWords {
  const loser = m.winner === null ? undefined : m.winner === m.a ? m.b : m.a;
  return resultWords({
    winner: m.winner, ...(loser !== undefined ? { loser } : {}), finish: m.finish as FinishType | 'no_contest', minutes: m.minutes,
    ...(m.stip ? { stip: m.stip } : {}), ...(m.falls ? { falls: m.falls } : {}), ...(m.firstFall ? { firstFall: m.firstFall } : {}),
  }, (x) => x);
}

/**
 * What the referee does in each painted result frame, by the painting's id (finish-plan's `plan.result.id`, which names the
 * painting actually drawn: `slam` and `decisive` draw `knee-2`). The 0.66.0 playtest (proposal A): the picture's description
 * follows the frame on the page, not the kind of finish, so a finish whose result is painted as another's says what is seen.
 * The poses are the art brief's table (docs/art/FINISH-BRIEF.md), the result column.
 */
export const RESULT_POSE: Readonly<Record<string, string>> = {
  'belt-2': "the referee raises the winner's hand",
  'knee-2': "the referee raises the winner's hand",
  'tap-2': "the referee raises the winner's hand",
  'stoppage-2': "the referee waves it off and raises the winner's hand",
  'called_off-2': "the referee waves it off; no one's hand is raised",
};
/** The referee's pose in the painted result frame, or null when the frame is not one the art brief lists. */
export const resultPose = (paintingId: string): string | null => RESULT_POSE[paintingId] ?? null;

/**
 * The ring shot's words: what happens (`act`), a joint, and the referee's last pose (`end`). When the act's last clause
 * already has the referee as its subject, the pose drops its own "the referee" so the sentence names the referee once
 * (the 0.66.0 playtest (proposal A)): "the referee steps between A and B and waves it off", not "...; the referee waves it off".
 */
export function joinSaid(act: string, tie: string, end: string): string {
  const cut = act.lastIndexOf('; '), lastClause = cut < 0 ? act : act.slice(cut + 2);
  if (lastClause.startsWith('the referee ') && end.startsWith('the referee ')) return `${act}${tie === '; ' ? ' and ' : tie}${end.slice('the referee '.length)}`;
  return `${act}${tie}${end}`;
}

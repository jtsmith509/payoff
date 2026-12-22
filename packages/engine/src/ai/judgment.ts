import type { Constants } from '@payoff/constants';
import { hasNumber } from '../rel/feud-pay';
import type { CardKind, FinishType, Meeting } from '../model/types';
import { pairKey } from '../rel/relationships';
import type { PositionLabel } from '../sim/card';
import { lengthRange, tOpt } from '../match/quality';
import { calendarWeek } from '../sim/calendar';
import type { BookerRosterEntry, BookerView } from './view';

/**
 * The booker's judgment of one bout (D165): what it's for, and two materially different ways to book it.
 *
 * The job is inferred, never asked for:
 * - **settle the score:** a feud's planned blowoff; clean, the usual convention;
 * - **build the feud:** a running program's bout before its blowoff; the finish follows what already happened (two
 *   protected escapes in a row and the other side wins clean; after the challenger's win, the other steals one back;
 *   otherwise a protected finish, not the same escape as last week when another will do);
 * - **put someone over:** a bout outside a program; the better prospect wins clean, a top-three Star Power never loses
 *   clean, and the loser of last week's meeting gets it back when the two are close.
 *
 * The second idea differs in winner or in kind of finish, never only in length. Both obey the same rules as the
 * recommendation: nobody with Do Business under 40 is booked to lose a significant match, and a protected star loses
 * outside a blowoff only by DQ. Pure: no draws.
 */
export type BoutJob = 'settle' | 'build' | 'over';

export type IdeaWhyCode =
  | 'settle_payback' // the side that was escaped from finally gets him, clean
  | 'settle_best' // the better prospect goes over to end it
  | 'settle_upset' // the alternative payoff: the other one goes over
  | 'settle_challenger' // under the feud pay (I410): the challenger who has had the star's number goes over
  | 'build_turn' // the same side escaped the last two weeks: the other wins clean (dirty in the loop's main event; by DQ over a protected star or when held for the Classic)
  | 'build_steal' // the other side won last week: this one steals one back
  | 'build_protect' // a protected finish keeps it unresolved
  | 'build_momentum' // last week's winner wins again, clean
  | 'over_better' // the better prospect wins
  | 'over_protected' // a top-three Star Power doesn't lose clean
  | 'over_rematch' // last week's loser gets it back
  | 'over_again' // he beat him last week, and beats him again
  | 'over_upset' // the alternative: the other one wins
  // The finishes pass (D207), over the idea a bout was booked from:
  | 'draw_even' // a time-limit draw keeps two evenly matched men even
  | 'draw_equal' // the challenger goes the distance with the champion: it makes him his equal
  | 'draw_rematch' // a time-limit draw sells the rematch
  | 'falls_main' // two out of three falls as the main event's format
  | 'falls_sweep' // he goes over in straight falls
  | 'stip_blowoff'; // a stipulation to end the feud

export interface IdeaWhy {
  readonly code: IdeaWhyCode;
  readonly winner: string;
  readonly loser: string;
  /** How many protected escapes in a row, where the reason counts them. */
  readonly escapes?: number;
  /** The feud is being built to the Classic, so the turn comes by DQ and leaves it unresolved. */
  readonly hold?: true;
  /** The loser can't be booked to lose here (Do Business under 40), so the booking was changed. */
  readonly business?: true;
  /** A visiting star's manager protects him (D192): the idea's loser was swapped to the winner. */
  readonly manager?: true;
}

export interface BoutIdea {
  readonly job: BoutJob;
  readonly winner: string;
  readonly finish: FinishType;
  readonly minutes: number;
  readonly why: IdeaWhy;
}

export interface BoutContext {
  readonly label: PositionLabel;
  readonly kind: CardKind;
  /** The pair is in a program this week (a running one, or one the booker starts). */
  readonly program: boolean;
  /** A planned blowoff (big cards only). */
  readonly blowoff: boolean;
}

/** The top three by Star Power (public): never booked to lose clean outside a blowoff. */
export function protectedStarsOf(view: BookerView): Set<string> {
  return new Set([...view.roster].sort((a, b) => b.starPower - a.starPower || (a.id < b.id ? -1 : 1)).slice(0, 3).map((r) => r.id));
}

const PROTECTED: ReadonlySet<string> = new Set(['dirty', 'dq']);
/** A rematch this close (estimated Look + Talk, out of 200) goes to last week's loser. */
export const REMATCH_GAP = 20;
/** Under the pair's range (LENGTH_RULE 1), a big card's bout runs this much longer, within the range. */
export const RANGE_BIG_CARD = 2;
/** A gap this wide makes a squash: a short, decisive win. */
export const SQUASH_GAP = 40;

/**
 * A program the booker builds to the Classic (D165): in the build months (TENTPOLE_BUILD_MONTHS before December) a feud
 * that can still reach the tentpole without going stale. Its turns come by DQ, so its heat keeps building.
 */
export function heldForClassic(view: BookerView, a: string, b: string, c: Constants): boolean {
  const cal = view.calendar, program = view.pairs.get(pairKey(a, b))?.program;
  if (!program || cal.isTentpole || cal.month <= 12 - c.TENTPOLE_BUILD_MONTHS - 1 || cal.month >= 12) return false;
  let k = 0;
  while (k < 60 && !calendarWeek(cal.week + k).isTentpole) k++;
  return program.weeks + k <= c.MAX_RUN;
}

/** The protected escapes in a row at the end of `meetings`: the same winner each time, by a dirty finish or a DQ. */
export function escapesInARow(meetings: readonly Meeting[]): { by: string | null; n: number } {
  let by: string | null = null, n = 0;
  for (let k = meetings.length - 1; k >= 0; k--) {
    const m = meetings[k]!;
    if (!m.winner || !PROTECTED.has(m.finish) || (by !== null && m.winner !== by)) break;
    by = m.winner; n++;
  }
  return { by, n };
}

/** The booker's two ideas for a bout: his recommendation first. */
export function boutIdeas(view: BookerView, a: string, b: string, ctx: BoutContext, c: Constants, stars: ReadonlySet<string> = protectedStarsOf(view)): readonly [BoutIdea, BoutIdea] {
  const byId = new Map(view.roster.map((r) => [r.id, r] as const));
  const x = byId.get(a), y = byId.get(b);
  const prospect = (r: BookerRosterEntry | undefined) => (r ? r.est.persona + r.est.storytelling : 0);
  // A visiting star on terms is nobody's prospect (the 0.66.0 playtest): the star leaves when the dates are done, so the
  // win that builds goes to the local wrestler (the manager's terms can still take it back, below).
  const visiting = (r: BookerRosterEntry | undefined) => !!r?.attraction?.terms;
  const [best, other] = visiting(x) !== visiting(y) ? (visiting(x) ? [b, a] : [a, b]) : prospect(x) >= prospect(y) ? [a, b] : [b, a];
  const gap = Math.abs(prospect(x) - prospect(y));
  const pair = view.pairs.get(pairKey(a, b));
  const since = pair?.program?.startWeek ?? -Infinity;
  const all = pair?.recent ?? [];
  // A program reads its own meetings; outside one, only last week's meeting counts.
  const story = ctx.program ? all.filter((m) => m.week >= since) : all.filter((m) => m.week === view.calendar.week - 1);
  const last = story.at(-1);
  const vs = (w: string) => (w === a ? b : a);
  const significant = ctx.kind !== 'loop' || ctx.label === 'main';
  // Length: the slot's ladder, or under LENGTH_RULE 1 the pair's range by his estimates (D165 step 3); the job's pull;
  // the pair's stamina.
  const ladder = Math.round(tOpt(ctx.label));
  const stamina = 10 + (25 * (((x?.est.physicality ?? 50) + (y?.est.physicality ?? 50)) / 2)) / 100;
  const work = (r: BookerRosterEntry | undefined) => ({ physicality: r?.est.physicality ?? 50, storytelling: r?.est.storytelling ?? 50, persona: r?.est.persona ?? 50 });
  const range = c.LENGTH_RULE === 1 ? lengthRange(work(x), work(y), ctx.label) : null;
  const length = (pull: number) => {
    const occasion = ctx.kind === 'loop' ? 0 : (range ? RANGE_BIG_CARD : 5) + (ctx.blowoff && ctx.label === 'main' ? 3 : 0);
    if (range) {
      // Within the pair's range: the job decides where (a squash at the bottom, a blowoff main event toward the top).
      const planned = Math.round(Math.max(range.low, Math.min(range.high, range.ideal + occasion + pull)));
      return Math.max(1, Math.min(planned, Math.floor(stamina)));
    }
    return Math.max(1, Math.min(ladder + occasion + pull, Math.floor(stamina)));
  };
  // `swap`: a protected star about to lose clean wins instead (the recommendation outside a program); otherwise he loses by DQ.
  const idea = (job: BoutJob, winner: string, finish: FinishType, pull: number, code: IdeaWhyCode, escapes?: number, swap = false): BoutIdea => {
    let w = winner, f = finish, business = false;
    if (!ctx.blowoff && f === 'clean' && stars.has(vs(w)) && !stars.has(w)) { if (swap) w = vs(w); else f = 'dq'; }
    // Nobody with Do Business under 40 is booked to lose a significant match.
    if (significant && (byId.get(vs(w))?.doBusiness ?? 100) < 40) {
      const swapOk = !(stars.has(w) && f === 'clean' && !ctx.blowoff) && (byId.get(w)?.doBusiness ?? 0) >= 40;
      if (swapOk) w = vs(w); else f = 'dq';
      business = true;
    }
    // A visiting star with terms wins unless his manager agreed a loss this week (D192); a DQ or a draw protects him too.
    const visitor = byId.get(vs(w))?.attraction;
    const manager = !!visitor?.terms && !visitor.lossAgreed && f !== 'dq' && f !== 'draw';
    if (manager) w = vs(w);
    return { job, winner: w, finish: f, minutes: length(pull), why: { code, winner: w, loser: vs(w), ...(escapes ? { escapes } : {}), ...(business ? { business: true as const } : {}), ...(manager ? { manager: true as const } : {}) } };
  };

  if (ctx.blowoff) {
    // Under the feud pay (I410): a challenger who has had the star's number goes over at the blowoff, clean.
    const pay = view.pairs.get(pairKey(a, b))?.program?.pay;
    if (pay?.challenger && hasNumber(pay)) {
      const rec = idea('settle', pay.challenger, 'clean', 0, 'settle_challenger');
      return [rec, idea('settle', vs(rec.winner), 'clean', 0, 'settle_upset')];
    }
    const esc = escapesInARow(story);
    const rec = esc.by && esc.n >= 1 ? idea('settle', vs(esc.by), 'clean', 0, 'settle_payback', esc.n) : idea('settle', best, 'clean', 0, 'settle_best');
    return [rec, idea('settle', vs(rec.winner), 'clean', 0, 'settle_upset')];
  }
  if (ctx.program) {
    const esc = escapesInARow(story);
    const protect = (w: string) => idea('build', w, ctx.label === 'main' && last?.finish !== 'dq' ? 'dq' : last?.finish === 'dirty' && significant ? 'dq' : 'dirty', 0, 'build_protect');
    let rec: BoutIdea, alt: BoutIdea;
    // The turn comes by DQ when the feud is held for the Classic, or in the loop's main event, where a clean loss is the
    // biggest ask of the week (its refusal stakes, §4.12): below it, the turn is clean.
    const hold = heldForClassic(view, a, b, c);
    const loopMain = ctx.kind === 'loop' && ctx.label === 'main';
    if (esc.by && esc.n >= 2) {
      rec = idea('build', vs(esc.by), hold ? 'dq' : loopMain ? 'dirty' : 'clean', -2, 'build_turn', esc.n);
      if (hold) rec = { ...rec, why: { ...rec.why, hold: true } };
      alt = protect(esc.by);
    } else if (last?.winner && last.finish === 'clean') {
      rec = idea('build', vs(last.winner), 'dirty', -1, 'build_steal');
      alt = idea('build', last.winner, 'clean', -2, 'build_momentum');
    } else {
      const w = last?.winner ?? best;
      rec = protect(w);
      alt = idea('build', vs(w), 'clean', -2, 'build_turn', esc.by === w ? esc.n : undefined);
    }
    return [rec, alt.winner === rec.winner && alt.finish === rec.finish ? idea('build', vs(rec.winner), rec.finish === 'clean' ? 'dirty' : 'clean', -1, rec.finish === 'clean' ? 'build_steal' : 'build_turn') : alt];
  }
  const squash = gap >= SQUASH_GAP ? -3 : 0;
  let rec: BoutIdea;
  if (last?.winner && last.winner === best && gap < REMATCH_GAP) rec = idea('over', other, 'clean', 0, 'over_rematch', undefined, true);
  else if (last?.winner && last.winner === best) rec = idea('over', best, 'clean', squash, 'over_again', undefined, true);
  else rec = idea('over', best, 'clean', squash, 'over_better', undefined, true);
  if (rec.winner !== (rec.why.code === 'over_rematch' ? other : best) && !rec.why.business && !rec.why.manager) rec = { ...rec, why: { ...rec.why, code: 'over_protected' } };
  const alt = idea('over', vs(rec.winner), 'clean', 0, 'over_upset');
  return [rec, alt.winner === rec.winner && alt.finish === rec.finish ? { ...alt, finish: rec.finish === 'clean' ? 'dirty' : 'clean' } : alt];
}

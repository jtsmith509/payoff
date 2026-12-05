import type { Constants } from '@payoff/constants';
import type { CardKind } from '../model/types';
import { qbasePair } from '../match/quality';
import { pairKey } from '../rel/relationships';
import { calendarWeek } from '../sim/calendar';
import type { BookerPair, BookerRosterEntry, BookerView } from './view';

/**
 * The booking philosophy (D158, docs/STYLE-PLAN.md step 1): nudges on the booker's close calls, never rules. Each style
 * decides one kind of choice, and only among candidates within STYLE_BAND of the best on the booker's own score:
 *
 * - Ring-first: the featured bout (the main event; on a big card the top two) goes to the pair that should have the best
 *   match, by the booker's estimate of its base quality.
 * - Feud-first: a running feud takes the main event over a standalone match; the better talker in a feud cuts its promo
 *   on a smaller margin (FEUD_SPEAKER_MARGIN), even as the face; and a proven feud (estimated heat at least
 *   FEUD_PROVEN_HEAT) that's due its blowoff at a big show runs on to the next one when it stays fresh (≤ MAX_RUN weeks
 *   there), keeping its promo. Never at the tentpole.
 * - Attraction-led: the big card's advertised bout goes to the biggest name (Star Power and estimated Look), with an
 *   opponent who can carry the match (estimated Physicality and Storytelling, averaged, at least ATTRACTION_CARRY). The
 *   weekly loop is unchanged.
 * - Balanced (the view carries no style): nothing changes, draw for draw.
 *
 * Everything else still comes first: the card's legality and divisions, the owner's locks, protected stars and Do
 * Business, title eligibility, stamina and the show's length. The booker's noise is drawn before any of this, in the same
 * order whatever the style, so a style changes choices and never the random stream. Pure: the view and the candidates.
 */

/** A close call: a candidate within this share of the best one's score. */
export const STYLE_BAND = 0.15;
/** Feud-first: the estimated heat that makes a feud proven, worth another month before its blowoff. */
export const FEUD_PROVEN_HEAT = 2.5;
/** Attraction-led: the opponent's estimated Physicality and Storytelling, averaged, that can carry a star's match. */
export const ATTRACTION_CARRY = 45;
/** Feud-first: how far ahead in estimated Talk the better talker must be to cut a feud's promo (the usual margin is SPEAKER_MARGIN). */
export const FEUD_SPEAKER_MARGIN = 5;

/** A candidate bout for a featured slot: its pair, whether it's a running feud, and the booker's score for it. */
export interface StyleCandidate {
  readonly a: string;
  readonly b: string;
  readonly program: boolean;
}

/** The booker's estimate of the match a pair should have: the mean of its base quality (spec §4.3), from his estimates. */
export function pairQuality(x: BookerRosterEntry, y: BookerRosterEntry): number {
  const q = qbasePair(x.est, y.est);
  return (q[0] + q[1] + q[2] + q[3]) / 4;
}

/** The name on the poster in a pair (Star Power, then estimated Look), and his opponent. */
export function billedStar(x: BookerRosterEntry, y: BookerRosterEntry): [BookerRosterEntry, BookerRosterEntry] {
  const sx = x.starPower + x.est.persona, sy = y.starPower + y.est.persona;
  return sx > sy || (sx === sy && x.id < y.id) ? [x, y] : [y, x];
}

/** Whether a wrestler can carry a star's match: his estimated Physicality and Storytelling, averaged. */
const carries = (x: BookerRosterEntry) => (x.est.physicality + x.est.storytelling) / 2 >= ATTRACTION_CARRY;

/** How many featured slots the style decides on this card: none when it has nothing to say there. */
export function featuredSlots(style: BookerView['style'], kind: CardKind): number {
  if (style === 'ring') return kind === 'loop' ? 1 : 2;
  if (style === 'feud') return 1;
  if (style === 'attraction') return kind === 'loop' ? 0 : 1;
  return 0;
}

/**
 * The style's key for a featured slot (higher is better), or null when the candidate isn't one it would choose. Ring:
 * the pair's quality. Feud: a running feud over anything else, then the score. Attraction: the billed star's Star Power
 * and Look, when his opponent can carry the match.
 */
function keyOf(view: BookerView, byId: ReadonlyMap<string, BookerRosterEntry>, p: StyleCandidate, score: number): number | null {
  const x = byId.get(p.a), y = byId.get(p.b);
  if (!x || !y) return null;
  if (view.style === 'ring') return pairQuality(x, y);
  if (view.style === 'feud') return p.program ? 1e9 + score : score;
  if (view.style === 'attraction') {
    const [star, other] = billedStar(x, y);
    return carries(other) ? star.starPower + star.est.persona : null;
  }
  return null;
}

/**
 * The close call for one featured slot: among `items` within STYLE_BAND of the best score, the one the style prefers
 * (its key, then the score, then the pair). `null` when the style has no preference among them; the caller keeps its
 * own choice.
 */
export function closeCall<T extends StyleCandidate>(view: BookerView, items: readonly T[], score: (p: T) => number): T | null {
  if (!view.style || !items.length) return null;
  const byId = new Map(view.roster.map((r) => [r.id, r] as const));
  const top = Math.max(...items.map(score));
  const close = items.filter((p) => score(p) >= (1 - STYLE_BAND) * top);
  let best: { p: T; k: number; s: number } | null = null;
  for (const p of close) {
    const k = keyOf(view, byId, p, score(p));
    if (k === null) continue;
    const s = score(p);
    if (!best || k > best.k || (k === best.k && (s > best.s || (s === best.s && pairKey(p.a, p.b) < pairKey(best.p.a, best.p.b))))) best = { p, k, s };
  }
  return best?.p ?? null;
}

/**
 * The card's running order under the style: `order` is ascending by the booker's score (the main event last). Each
 * featured slot, from the top, takes the style's close call among the bouts not yet placed above it. `decided` lists the
 * featured bouts the style chose over the one the booker's score would have put there, top first. Balanced (no style)
 * returns the order as it is.
 */
export function styledOrder<T extends StyleCandidate>(view: BookerView, order: readonly T[], score: (p: T) => number, kind: CardKind): { order: T[]; decided: T[] } {
  const slots = featuredSlots(view.style, kind);
  if (!slots) return { order: [...order], decided: [] };
  const rest = [...order];
  const top: T[] = [];
  const decided: T[] = [];
  for (let k = 0; k < slots && rest.length; k++) {
    const usual = rest[rest.length - 1]!;
    const pick = closeCall(view, rest, score) ?? usual;
    if (pick !== usual) decided.push(pick);
    rest.splice(rest.indexOf(pick), 1);
    top.push(pick);
  }
  return { order: [...rest, ...top.reverse()], decided };
}

/**
 * Who cuts a feud's promo (D164): the better talker by the booker's read when the two are at least `margin` apart in
 * Talk, even a face; when they're closer, the heel; between two of a side, the one with the better Talk. Feud-first
 * (D158) hands the microphone to the better talker on a smaller margin, FEUD_SPEAKER_MARGIN.
 */
export function promoSpeaker(x: BookerRosterEntry, y: BookerRosterEntry, margin: number): [BookerRosterEntry, BookerRosterEntry] {
  const talk = x.est.storytelling - y.est.storytelling;
  if (Math.abs(talk) >= margin) return talk > 0 ? [x, y] : [y, x];
  if (x.alignment === 'heel' && y.alignment !== 'heel') return [x, y];
  if (y.alignment === 'heel' && x.alignment !== 'heel') return [y, x];
  return talk >= 0 ? [x, y] : [y, x];
}

/** Weeks from `week` to the next big show after it. */
function weeksToNextBigShow(week: number): number {
  for (let k = 1; k < 20; k++) if (calendarWeek(week + k).isBigShowWeek) return k;
  return 20;
}

/**
 * Feud-first's extra month (D158): a proven feud due its blowoff at this big show runs on to the next one instead, when
 * it will still be fresh there (program weeks ≤ MAX_RUN) and this isn't the tentpole.
 */
export function feudRunsOn(view: BookerView, p: Pick<BookerPair, 'estHeat' | 'program'>, c: Constants): boolean {
  const cal = view.calendar;
  if (view.style !== 'feud' || !p.program || !cal.isBigShowWeek || cal.isTentpole) return false;
  return p.estHeat >= FEUD_PROVEN_HEAT && p.program.weeks + weeksToNextBigShow(cal.week) <= c.MAX_RUN;
}

/** What the philosophy decided on one card, against the booker's usual choice: the input to his one line. */
export interface StyleDecision {
  /** The featured bouts it chose over the one his score would have put there, top first. */
  readonly featured: ReadonlyArray<readonly [string, string]>;
  /** Feuds it ran on past a due blowoff this week. */
  readonly extended: ReadonlyArray<readonly [string, string]>;
  /** Promos it handed to the better talker where the usual rule wouldn't have: [speaker, target]. */
  readonly speakers: ReadonlyArray<readonly [string, string]>;
}

/**
 * The booker's one line for what his philosophy decided on a card (D158): the factor that actually decided it, from the
 * view and the decision (nothing stored, nothing drawn). Null when the style changed nothing on it.
 */
export function styleNote(view: BookerView, decision: StyleDecision): string | null {
  if (!view.style) return null;
  const byId = new Map(view.roster.map((r) => [r.id, r] as const));
  const name = (id: string) => byId.get(id)?.name ?? id;
  if (view.style === 'feud' && decision.extended.length) {
    const [a, b] = decision.extended[0]!;
    return `One more month for ${name(a)} and ${name(b)}: the feud's still drawing, so I'd hold the blowoff for the next big show.`;
  }
  const top = decision.featured[0];
  if (top) {
    const [a, b] = top;
    if (view.style === 'ring') return `A better-working pair on top: ${name(a)} and ${name(b)} should have the best match on the card.`;
    if (view.style === 'feud') return `I'd keep the feud on top: ${name(a)} and ${name(b)} have the heat, and the crowd wants the next chapter.`;
    const x = byId.get(a), y = byId.get(b);
    if (x && y) {
      const [star, other] = billedStar(x, y);
      return `${star.name} is the name on the poster, and ${other.name} can carry the match.`;
    }
  }
  if (view.style === 'feud' && decision.speakers.length) {
    const [s, t] = decision.speakers[0]!;
    return `${name(s)} takes the microphone against ${name(t)}: the better talker sells the feud.`;
  }
  return null;
}

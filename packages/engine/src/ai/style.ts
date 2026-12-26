import type { Constants } from '@payoff/constants';
import type { CardKind, FeatureStyle, RosterStyle } from '../model/types';
import type { World } from '../model/world';
import { qbasePair } from '../match/quality';
import { pairKey } from '../rel/relationships';
import { calendarWeek, type AddedSaturday } from '../sim/calendar';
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
 * The roster philosophy (step 2) works the same way, by experience band (`experienceBand`, from career matches):
 * - Develop prospects: one credible newcomer (the best on the booker's estimates) gets a regular undercard slot, paired
 *   with a veteran where one fits (`newcomerBout`): once the feuds and a touring attraction are on, his bout is kept
 *   before the rest of the undercard is filled, so a rookie well below the rest still works (the acceptance test, I240).
 *   In the undercard's other close calls his bouts are lifted by ROSTER_LIFT (half that against someone who isn't a
 *   veteran). The featured bouts are untouched.
 * - Veteran-led: the featured bouts' close calls go to veterans (when the feature style has no preference of its own),
 *   and in the undercard's close calls a bout with a newcomer gives way (lowered by ROSTER_LIFT for each).
 * - Mixed (the view carries no roster style): nothing changes.
 * A pair that clears the band by itself is never overridden, so a newcomer who has earned the main event keeps it.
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
/** Experience bands by career matches (D158, step 2): a newcomer has worked fewer than this. */
export const NEWCOMER_MATCHES = 250;
/** ... and a veteran at least this many. Between them, a journeyman. */
export const VETERAN_MATCHES = 1500;
/** The roster philosophy's lift (or drop) on an undercard bout's value in the booker's close calls. */
export const ROSTER_LIFT = 0.2;

export type Experience = 'newcomer' | 'journeyman' | 'veteran';
/** A wrestler's experience band from his career matches (D158): an older rookie is still a newcomer. */
export function experienceBand(careerMatches: number): Experience {
  return careerMatches < NEWCOMER_MATCHES ? 'newcomer' : careerMatches >= VETERAN_MATCHES ? 'veteran' : 'journeyman';
}
const estSum = (x: BookerRosterEntry) => x.est.physicality + x.est.storytelling + x.est.persona;
const newcomers = new WeakMap<BookerView, readonly BookerRosterEntry[]>();
/**
 * Develop prospects' credible newcomer (D158): the newcomer the booker rates best (estimated Ring, Talk and Look), not a
 * Special Attraction. Null under any other philosophy, or with no newcomer on the roster.
 */
export const credibleNewcomer = (view: BookerView): BookerRosterEntry | null => newcomersOf(view)[0] ?? null;
/** Every newcomer who could be the credible one, best first by the booker's estimates; ties by ID. */
function newcomersOf(view: BookerView): readonly BookerRosterEntry[] {
  if (view.rosterStyle !== 'develop') return [];
  let out = newcomers.get(view);
  if (!out) newcomers.set(view, out = view.roster.filter((r) => !r.attraction && experienceBand(r.careerMatches) === 'newcomer')
    .sort((x, y) => estSum(y) - estSum(x) || (x.id < y.id ? -1 : 1)));
  return out;
}
/**
 * Develop prospects' regular spot this week (I240): the best newcomer's bout, across the alignments if he can. When
 * nobody can work with him the next newcomer has it (I473), and so on down. Null once one of them is on the card.
 */
export function newcomerSpot<T extends readonly [string, string, number]>(view: BookerView, free: (id: string) => boolean, candidates: (opposite: boolean) => readonly T[]): T | null {
  return firstSpot(view, free, candidates) ?? regularSpot(view, free, candidates);
}
/** A new man's first spot (D253), under any philosophy: the best of those still waiting for one, across the alignments if he can. */
export function firstSpot<T extends readonly [string, string, number]>(view: BookerView, free: (id: string) => boolean, candidates: (opposite: boolean) => readonly T[]): T | null {
  const waiting = view.roster.filter((r) => r.fresh && free(r.id)).sort((x, y) => estSum(y) - estSum(x) || (x.id < y.id ? -1 : 1));
  for (const r of waiting) {
    const spot = newcomerBout(view, r, candidates(true)) ?? newcomerBout(view, r, candidates(false));
    if (spot) return spot;
  }
  return null;
}
function regularSpot<T extends readonly [string, string, number]>(view: BookerView, free: (id: string) => boolean, candidates: (opposite: boolean) => readonly T[]): T | null {
  if (!newcomersOf(view).length) return null;
  const across = candidates(true), within = candidates(false);
  for (const nc of newcomersOf(view)) {
    if (!free(nc.id)) return null;
    const spot = newcomerBout(view, nc, across) ?? newcomerBout(view, nc, within);
    if (spot) return spot;
  }
  return null;
}
/**
 * Develop prospects' regular spot (D158, I240): the credible newcomer's bout among the candidates (a pair and the booker's
 * value for it), against a veteran where one fits, else his best-valued opponent; ties by ID. Null when none includes him.
 */
export function newcomerBout<T extends readonly [string, string, number]>(view: BookerView, nc: BookerRosterEntry, candidates: readonly T[]): T | null {
  const byId = new Map(view.roster.map((r) => [r.id, r] as const));
  const mine = candidates.filter(([a, b]) => a === nc.id || b === nc.id);
  const veteran = (t: T) => { const o = byId.get(t[0] === nc.id ? t[1] : t[0]); return !!o && experienceBand(o.careerMatches) === 'veteran'; };
  const best = (ts: T[]) => ts.sort((p, q) => q[2] - p[2] || (p[0] < q[0] ? -1 : p[0] > q[0] ? 1 : p[1] < q[1] ? -1 : p[1] > q[1] ? 1 : 0))[0] ?? null;
  return best(mine.filter(veteran)) ?? best([...mine]);
}
/**
 * The roster philosophy's weight on an undercard bout in the booker's close calls (D158): Develop prospects lifts the
 * credible newcomer's bouts (fully with a veteran opposite him), Veteran-led lowers a bout for each newcomer in it, and
 * Mixed leaves it at 1. It orders the booker's choices; the values themselves (and their draws) are untouched.
 */
export function rosterLift(view: BookerView, x: BookerRosterEntry, y: BookerRosterEntry): number {
  if (view.rosterStyle === 'develop') {
    const nc = credibleNewcomer(view);
    if (!nc || (x.id !== nc.id && y.id !== nc.id)) return 1;
    const other = x.id === nc.id ? y : x;
    return 1 + (experienceBand(other.careerMatches) === 'veteran' ? ROSTER_LIFT : ROSTER_LIFT / 2);
  }
  if (view.rosterStyle === 'veteran') {
    const n = [x, y].filter((r) => experienceBand(r.careerMatches) === 'newcomer').length;
    return Math.pow(1 - ROSTER_LIFT, n);
  }
  return 1;
}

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

/**
 * How many featured slots the philosophy decides on this card: none when it has nothing to say there. The feature style
 * decides them when it has one; otherwise Veteran-led takes the main event (on a big card, the top two).
 */
export function featuredSlots(view: Pick<BookerView, 'style' | 'rosterStyle'>, kind: CardKind): number {
  const style = view.style;
  if (style === 'ring') return kind === 'loop' ? 1 : 2;
  if (style === 'feud') return 1;
  if (style === 'attraction') return kind === 'loop' ? 0 : 1;
  if (!style && view.rosterStyle === 'veteran') return kind === 'loop' ? 1 : 2;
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
  // Veteran-led, when the feature style has no say: the more veterans in the pair, the better.
  if (!view.style && view.rosterStyle === 'veteran') return [x, y].filter((r) => experienceBand(r.careerMatches) === 'veteran').length;
  return null;
}

/**
 * The close call for one featured slot: among `items` within STYLE_BAND of the best score, the one the style prefers
 * (its key, then the score, then the pair). `null` when the style has no preference among them; the caller keeps its
 * own choice.
 */
export function closeCall<T extends StyleCandidate>(view: BookerView, items: readonly T[], score: (p: T) => number): T | null {
  if ((!view.style && view.rosterStyle !== 'veteran') || !items.length) return null;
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
  const slots = featuredSlots(view, kind);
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
function weeksToNextBigShow(week: number, saturdays?: readonly AddedSaturday[]): number {
  for (let k = 1; k < 20; k++) if (calendarWeek(week + k, saturdays).isBigShowWeek) return k;
  return 20;
}

/**
 * Feud-first's extra month (D158): a proven feud due its blowoff at this big show runs on to the next one instead, when
 * it will still be fresh there (program weeks ≤ MAX_RUN) and this isn't the tentpole.
 */
export function feudRunsOn(view: BookerView, p: Pick<BookerPair, 'estHeat' | 'program'>, c: Constants): boolean {
  const cal = view.calendar;
  if (view.style !== 'feud' || !p.program || !cal.isBigShowWeek || cal.isTentpole) return false;
  return p.estHeat >= FEUD_PROVEN_HEAT && p.program.weeks + weeksToNextBigShow(cal.week, view.saturdays) <= c.MAX_RUN;
}

/** What the philosophy decided on one card, against the booker's usual choice: the input to his one line. */
export interface StyleDecision {
  /** The featured bouts it chose over the one his score would have put there, top first. */
  readonly featured: ReadonlyArray<readonly [string, string]>;
  /** Feuds it ran on past a due blowoff this week. */
  readonly extended: ReadonlyArray<readonly [string, string]>;
  /** Promos it handed to the better talker where the usual rule wouldn't have: [speaker, target]. */
  readonly speakers: ReadonlyArray<readonly [string, string]>;
  /** Undercard bouts the roster philosophy put on the card in place of the booker's usual ones (D158, step 2). */
  readonly roster?: ReadonlyArray<readonly [string, string]>;
}

/** Each decision carries the names it affected. Three openings and three reasons
 * give each kind nine turns without drawing on a simulation stream. */
export function styleNote(view: BookerView, decision: StyleDecision, record?: (pair: readonly [string, string], text: string) => void): string | null {
  if (!view.style && !view.rosterStyle) return null;
  const byId = new Map(view.roster.map(r => [r.id, r] as const));
  const name = (id: string) => byId.get(id)?.name ?? id;
  const lines = new Set<string>();
  const turn = (view.calendar.week - 1) % 9;
  const say = (a: string, b: string, choice: [string, string, string], why: [string, string, string]) => {
    const text = choice[turn % 3] + '. ' + why[(turn + Math.floor(turn / 3)) % 3] + '.';
    record?.([a, b], text);
    lines.add(text);
  };
  for (const [a, b] of decision.featured) {
    const pair = `${name(a)} and ${name(b)}`;
    const slot: [string, string, string] = [`Feature ${pair}`, `Give ${pair} the billing`, `Put ${pair} up the bill`];
    if (view.style === 'ring') say(a, b, slot, [
      'I want the best match we can give them', 'Let the wrestling sell the next ticket', 'Those two know how to work together',
    ]);
    if (view.style === 'feud') say(a, b, slot, [
      'Make them pay to see the next round', 'The house still wants a winner between those two', 'We can sell another night on that score',
    ]);
    if (!view.style && view.rosterStyle === 'veteran') say(a, b, slot, [
      'I want experience up there', 'Give me two steady hands for that spot', 'That spot calls for a pair who know the ropes',
    ]);
    const x = byId.get(a), y = byId.get(b);
    if (view.style === 'attraction' && x && y) {
      const [star, other] = billedStar(x, y);
      say(a, b, [`Put ${star.name} on the poster`, `Sell the house on ${star.name}`, `Bill ${star.name} in big type`],
        [`${other.name} can carry the match`, `Let ${other.name} do the work`, `Count on ${other.name} to hold it together`]);
    }
  }
  if (view.style === 'feud') {
    for (const [a, b] of decision.extended) {
      const pair = `${name(a)} and ${name(b)}`;
      say(a, b, [`Save ${pair} for the next big show`, `Give ${pair} another month`, `Hold off on settling ${pair}`],
        ['Those two still sell tickets', 'There’s another gate in that quarrel', 'I can still draw a house on that score']);
    }
    for (const [a, b] of decision.speakers) {
      say(a, b, [`Give ${name(a)} the microphone against ${name(b)}`, `Let ${name(a)} call out ${name(b)}`, `Have ${name(a)} do the talking against ${name(b)}`],
        ['I want the better talker selling it', 'A mouth like that sells tickets', 'That voice can bring them to the window']);
    }
  }
  for (const [a, b] of decision.roster ?? []) {
    // Of two newcomers, the better is the one being brought on.
    const rank = (id: string) => { const k = newcomersOf(view).findIndex((r) => r.id === id); return k < 0 ? Infinity : k; };
    const [young, other] = rank(b) < rank(a) ? [b, a] : [a, b];
    const pair = `${name(young)} and ${name(other)}`;
    const slot: [string, string, string] = [`Book ${pair}`, `Give ${pair} a spot`, `Find room for ${pair}`];
    if (view.rosterStyle === 'veteran') say(a, b, slot, ['Take experience first', 'I want steady hands here', 'Let the regulars earn the gate']);
    if (view.rosterStyle === 'develop') {
      const vet = byId.get(other);
      say(a, b, slot, vet && experienceBand(vet.careerMatches) === 'veteran'
        ? [`${name(other)} can teach the newcomer`, `A steady hand for ${name(young)} to learn from`, `Let ${name(other)} show the youngster the ropes`]
        : ['A newcomer needs dates', 'Give the new blood some work', 'We need fresh names on this bill']);
    }
  }
  return lines.size ? [...lines].join('\n') : null;
}

/** A promotion's two style choices (D158) as a run starts with them: what it features and how it builds its roster. */
export interface StyleChoice {
  readonly featureStyle: FeatureStyle;
  readonly rosterStyle: RosterStyle;
  /**
   * The circuit's crowds (I245): absent, the circuit's own tastes (CIRCUIT_TASTE) come with the rules; 'ordinary' keeps
   * every town ordinary, as a styled run from before the Smart grade (0.35.0) was played, so a rebuild of one keeps its rules.
   */
  readonly crowds?: 'ordinary';
}
export const FEATURE_STYLES: readonly FeatureStyle[] = ['balanced', 'ring', 'feud', 'attraction'];
export const ROSTER_STYLES: readonly RosterStyle[] = ['mixed', 'veteran', 'develop'];
/** Port Quinlan Wrestling under the style rules (D158): Feud-first, matching "long-running grudges and big Saturday rematches", with a mixed roster. */
export const HARBOR_STYLE: StyleChoice = Object.freeze({ featureStyle: 'feud', rosterStyle: 'mixed' });

/**
 * A world under the style rules (D158, the style plan's step 3): version 1, with the promotion's two choices. `undefined`
 * leaves the world as it is (the legacy rules). Applied where a run hands over to the player, so the territory's past is
 * the same either way.
 */
export function withStyle(world: World, choice: StyleChoice | undefined): World {
  if (!choice) return world;
  if (!FEATURE_STYLES.includes(choice.featureStyle) || !ROSTER_STYLES.includes(choice.rosterStyle)) throw new Error(`withStyle: unknown style ${choice.featureStyle}/${choice.rosterStyle}`);
  if (choice.crowds !== undefined && choice.crowds !== 'ordinary') throw new Error(`withStyle: unknown crowds ${String(choice.crowds)}`);
  if (!world.promotion) throw new Error('withStyle: no promotion');
  return Object.freeze({
    ...world, style: Object.freeze({ version: 1 as const }), promotion: Object.freeze({ ...world.promotion, featureStyle: choice.featureStyle, rosterStyle: choice.rosterStyle }),
    ...(choice.crowds === 'ordinary' ? {} : { towns: Object.freeze(world.towns.map((t) => (CIRCUIT_TASTE[t.id] !== undefined ? Object.freeze({ ...t, smart: CIRCUIT_TASTE[t.id]! }) : t))) }),
  });
}

/**
 * The Tidewater circuit's crowds (D158, the style plan's step 4): Millbrook's hall is smart and tired of finishes that settle
 * nothing; Port Quinlan's Saturday crowd is mark-leaning and forgives a screwy finish on the way to the rematch. The other
 * three towns are ordinary (50). Set with the style rules, as part of the circuit.
 */
export const CIRCUIT_TASTE: Readonly<Record<string, number>> = Object.freeze({ 'T-A': 35, 'T-B': 75 });

/**
 * A run's style choices, to inherit on a Replay or a rebuild: its choices under the style rules, or null for the legacy
 * rules. A styled world whose towns carry no crowd taste started before the Smart grade (0.35.0): its crowds stay
 * ordinary (I245).
 */
export function styleChoiceOf(world: Pick<World, 'style' | 'promotion'> & { readonly towns?: World['towns'] } | undefined): StyleChoice | null {
  if (!world?.style || !world.promotion) return null;
  const ordinary = world.towns !== undefined && !world.towns.some((t) => t.smart !== undefined);
  return { featureStyle: world.promotion.featureStyle ?? 'balanced', rosterStyle: world.promotion.rosterStyle ?? 'mixed', ...(ordinary ? { crowds: 'ordinary' as const } : {}) };
}

import type { Constants } from '@payoff/constants';
import { letterBand, type LetterBand } from '../core/grades';
import type { CardKind, FallScore, FinishType, MatchBooking, SegmentBooking, StipulationKind } from '../model/types';
import { pairKey } from '../rel/relationships';
import { MATCH_MINUTES_MAX, MATCH_MINUTES_MIN, checkCard, divisionProblems, legalPairCount, positionLabel, sameDivision, showMinutes } from '../sim/card';
import { heldAttractions, matchValue, runningPrograms } from './booker';
import { repeatFor } from './forecast';
import { boutIdeas } from './judgment';
import { premiseIdea, type ProgramPremise } from '../rel/premise';
import { closeCall, credibleNewcomer, featuredSlots, newcomerBout, rosterLift } from './style';
import type { BookerView } from './view';
import type { MoveCall } from '../sim/moves';
import { DRAW_MIN_MINUTES, STIPULATION_RULES, isFallScore, isStipulation, stipulationProblems } from '../sim/stipulation';
import { finishBout } from './finishes';
import { placeOf } from '../rel/promos';
import { blowoffReady } from '../rel/repeat';

/**
 * The booker's help for an owner who builds a card himself (D122, I120), from the main event down. Pure and
 * deterministic: it reads only the booker's view (his estimates, the public record) and draws nothing, so it never moves
 * the simulation.
 *
 * - `feudOptions`: the running feuds the owner can book on this card, with the booker's estimate of each feud's heat
 *   (as a letter), completed weeks, and whether it can be blown off on this show.
 * - `suggestBout`: one bout for a slot. A pairing (or one wrestler) the owner picked is kept; the booker fills in the rest.
 * - `completeCard`: every open slot, around the bouts the owner locked, within the time and the wrestlers left. When it
 *   can't, it says what blocks the card and offers fixes, each checked to work.
 *
 * Choices share the stock booker's program rules (I120): its running programs (at most PROGRAMS_MAX, hottest first) are
 * booked first, and only the feuds it would blow off this week are blown off automatically, fewer by each blowoff the
 * owner set himself. Then: the better prospect goes over; a top-3 Star Power wrestler doesn't lose clean outside a
 * blowoff; nobody with a poor business record loses a significant match; never past the pair's stamina as estimated.
 */

/** A slot of a card being built, top-down: index 0 is the main event. Unset fields are the booker's to fill. */
export interface BoutPlan {
  readonly wrestlers?: readonly [string, string];
  /** One wrestler the owner picked, his opponent still open: the booker finds the opponent. */
  readonly one?: string;
  readonly plannedWinner?: string;
  readonly finish?: FinishType;
  readonly minutes?: number;
  /** Who set the length: the owner's length is kept; the booker's may be shortened to fit the show. */
  readonly minutesBy?: 'owner' | 'booker';
  readonly blowoff?: boolean;
  /** The owner set the blowoff choice himself (it counts toward the booker's blowoffs). */
  readonly blowoffBy?: 'owner' | 'booker';
  /** The owner locked it: the booker never changes a locked bout. */
  readonly locked?: boolean;
  /** The owner's call on a man's signature move in this bout (D196), by wrestler ID; a man without one gets the booker's routine. */
  readonly moves?: Readonly<Record<string, MoveCall>>;
  /**
   * The stipulation (D207), under the finishes rules only: null when the owner chose none; unset, the booker's to call
   * (with the finish).
   */
  readonly stip?: StipulationKind | null;
  /** A two-out-of-three-falls bout's score (D207): 1–1 if and only if it's a draw. */
  readonly falls?: FallScore;
}

/** The fewest minutes a bout can run (D207): a draw's time limit, a stipulation's floor, else MATCH_MINUTES_MIN. */
export function boutFloor(s: Pick<BoutPlan, 'finish' | 'minutes' | 'stip'>): number {
  const draw = s.finish === 'draw' && s.minutes !== undefined ? s.minutes : MATCH_MINUTES_MIN;
  return Math.max(draw, s.stip ? STIPULATION_RULES[s.stip].minMinutes : MATCH_MINUTES_MIN);
}

export interface AssistCard {
  readonly view: BookerView;
  readonly kind: CardKind;
  /** The card's promo segments as proposed; a promo stays only if its wrestlers are booked (PROMO_MINUTES each). */
  readonly segments?: readonly SegmentBooking[];
  /**
   * The premises opening on these cards this week (D178), by pair key: the owner's or the booker's. A running program's
   * premise is read from the view. A premise feud's bout is booked to its route where his two ideas allow.
   */
  readonly premises?: ReadonlyMap<string, ProgramPremise>;
  /**
   * Under the promo rules (D211), the owner's promo rows on this card: each takes PROMO_MINUTES whoever speaks, so the
   * bouts are fitted to them in place of the segments' count. Absent, the segments' count stands.
   */
  readonly promoRows?: number;
}

export interface FeudOption {
  readonly a: string;
  readonly b: string;
  readonly weeks: number;
  readonly estHeat: number;
  /** The booker's estimate of the feud's heat, as a letter: not a match rating. */
  readonly grade: LetterBand;
  /** A blowoff is legal on this show: a big show or the tentpole, and the feud has built BLOWOFF_MIN_WEEKS. */
  readonly canBlowoff: boolean;
}

/** Shortest bout the booker will book when he has to squeeze a card into its running time. */
export const SQUEEZE_MINUTES = 5;
/** Heat at which the estimate tops out (A+); heat 1 (no heat) is F−. To be retuned against beta play (I120). */
const GRADE_HEAT_TOP = 6;

/** The booker's estimate of a feud's heat as a letter, on a log scale: heat 1 is F-, 2 about D+, 3 about B-, 6 A+. */
export function feudGrade(estHeat: number): LetterBand {
  const g = (100 * Math.log(Math.max(1, estHeat))) / Math.log(GRADE_HEAT_TOP);
  return letterBand(Math.min(100, g));
}

export function feudOptions(card: AssistCard, c: Constants): FeudOption[] {
  const division = new Map(card.view.roster.map((r) => [r.id, r.division] as const));
  // A feud across divisions (restored from a cycle 1 save) can't be booked, so it isn't offered (D144).
  return [...card.view.pairs.values()]
    .filter((p) => p.program && division.has(p.a) && division.has(p.b) && sameDivision(division.get(p.a), division.get(p.b)))
    .map((p) => ({ a: p.a, b: p.b, weeks: p.program!.weeks, estHeat: p.estHeat, grade: feudGrade(p.estHeat), canBlowoff: card.kind !== 'loop' && blowoffReady(p.program, card.view.repeatRules, c) }))
    .sort((x, y) => y.estHeat - x.estHeat || (x.a < y.a ? -1 : 1));
}

/** The wrestlers already on the card: every slot with a pairing or a chosen wrestler, except `except`. */
function taken(slots: readonly (BoutPlan | null)[], except: number): Set<string> {
  const out = new Set<string>();
  slots.forEach((s, k) => {
    if (k === except || !s) return;
    for (const w of s.wrestlers ?? []) out.add(w);
    if (s.one) out.add(s.one);
  });
  return out;
}

/** The slot's position label on a card of `size` bouts, index 0 being the main event. */
const labelAt = (index: number, size: number) => positionLabel(size - 1 - index, size);
const validMinutes = (m: number | undefined) => m !== undefined && Number.isInteger(m) && m >= MATCH_MINUTES_MIN && m <= MATCH_MINUTES_MAX;
const isOwnerMinutes = (s: BoutPlan) => s.locked === true || s.minutesBy === 'owner';

/**
 * The booker's pairing for a slot, keeping a Special Attraction he holds this week for his dates (the 0.64.0 playtest):
 * as his own card does, he leaves him off an ordinary week's card unless the owner put him on it, or no one else is left.
 */
function pickHolding(card: AssistCard, free: ReadonlySet<string>, anchor: string | undefined, c: Constants, featured: boolean, undercard: boolean): readonly [string, string] | null {
  const held = heldAttractions(card.view, c);
  if (held.size) {
    const pair = pickPair(card, new Set([...free].filter((id) => !held.has(id))), anchor, c, featured, undercard);
    if (pair) return pair;
  }
  return pickPair(card, free, anchor, c, featured, undercard);
}
/**
 * A pairing's worth on this card: the booker's value, less the repeat cost or plus the fresh lift of a weeknight bout
 * under the rotate loop (I410), as his own card weighs it. Without the rules, or off the weeknight card, the value alone.
 */
function pairValue(card: AssistCard, x: BookerView['roster'][number], y: BookerView['roster'][number], heat: number, c: Constants): number {
  return matchValue(x, y, heat, c) * (repeatFor(card.view, x.id, y.id, card.kind, false)?.mult ?? 1);
}
/** The booker's choice of pairing from the free wrestlers: his programs first, then his best match by estimated value. */
function pickPair(card: AssistCard, free: ReadonlySet<string>, anchor: string | undefined, c: Constants, featured = false, undercard = false): readonly [string, string] | null {
  const view = card.view;
  const roster = view.roster.filter((r) => free.has(r.id) || r.id === anchor).sort((a, b) => (a.id < b.id ? -1 : 1));
  if (roster.length < 2) return null;
  const programs = runningPrograms(view, c).filter((p) => (free.has(p.a) || p.a === anchor) && (free.has(p.b) || p.b === anchor));
  // A featured slot under a philosophy (D158): its close call among every bout he could make here, on the stock booker's
  // ordering score (value × heat, a running feud × 1.5), as the booker's whole-card proposal decides it.
  if (featured && !anchor && (view.style || view.rosterStyle === 'veteran')) {
    const pick = styledPick(card, roster, programs, c);
    if (pick) return pick;
  }
  const withAnchor = anchor ? programs.filter((p) => p.a === anchor || p.b === anchor) : programs;
  if (withAnchor.length) return [withAnchor[0]!.a, withAnchor[0]!.b];
  const heat = (a: string, b: string) => view.pairs.get(pairKey(a, b))?.estHeat ?? 1;
  // Develop prospects (D158, I240): the first undercard bout left to the booker is the credible newcomer's, while he's free.
  const nc = undercard && !anchor && view.rosterStyle === 'develop' ? credibleNewcomer(view) : null;
  if (nc && free.has(nc.id)) {
    for (const opposite of [true, false]) {
      const cands: Array<[string, string, number]> = [];
      for (let i = 0; i < roster.length; i++) for (let j = i + 1; j < roster.length; j++) {
        const x = roster[i]!, y = roster[j]!;
        if (opposite !== (x.alignment !== y.alignment) || !sameDivision(x.division, y.division)) continue;
        cands.push([x.id, y.id, pairValue(card, x, y, heat(x.id, y.id), c)]);
      }
      const spot = newcomerBout(view, nc, cands);
      if (spot) return [spot[0], spot[1]];
    }
  }
  let best: [string, string, number] | null = null;
  for (const opposite of [true, false]) {
    for (let i = 0; i < roster.length; i++) for (let j = i + 1; j < roster.length; j++) {
      const x = roster[i]!, y = roster[j]!;
      if (anchor && x.id !== anchor && y.id !== anchor) continue;
      if (opposite !== (x.alignment !== y.alignment)) continue;
      if (!sameDivision(x.division, y.division)) continue;
      // Below the featured bouts, the roster philosophy weighs the close calls by experience (D158, step 2).
      const v = pairValue(card, x, y, heat(x.id, y.id), c) * (undercard ? rosterLift(view, x, y) : 1);
      if (!best || v > best[2]) best = [x.id, y.id, v];
    }
    if (best) break;
  }
  return best ? [best[0], best[1]] : null;
}

/** The philosophy's choice for a featured slot from the free wrestlers (D158), or null to keep the usual choice. */
function styledPick(card: AssistCard, roster: readonly BookerView['roster'][number][], programs: ReadonlyArray<{ a: string; b: string }>, c: Constants): readonly [string, string] | null {
  const view = card.view;
  const heat = (a: string, b: string) => view.pairs.get(pairKey(a, b))?.estHeat ?? 1;
  const feud = new Set(programs.map((p) => pairKey(p.a, p.b)));
  const items: Array<{ a: string; b: string; program: boolean; s: number }> = [];
  for (let i = 0; i < roster.length; i++) for (let j = i + 1; j < roster.length; j++) {
    const x = roster[i]!, y = roster[j]!;
    if (!sameDivision(x.division, y.division)) continue;
    const program = feud.has(pairKey(x.id, y.id));
    // A standalone match across the alignments, or a running feud, as the stock booker fills his card.
    if (!program && x.alignment === y.alignment) continue;
    items.push({ a: x.id, b: y.id, program, s: pairValue(card, x, y, heat(x.id, y.id), c) * heat(x.id, y.id) * (program ? 1.5 : 1) });
  }
  const pick = closeCall(view, items, (p) => p.s);
  return pick ? [pick.a, pick.b] : null;
}

/**
 * The feuds the booker may blow off automatically on this card: the stock booker's blowoffs for the week, hottest
 * first, fewer by each blowoff the owner set himself (I120). On the loop, none.
 */
function autoBlowoffs(card: AssistCard, slots: readonly (BoutPlan | null)[], c: Constants): Set<string> {
  if (card.kind === 'loop') return new Set();
  const stock = runningPrograms(card.view, c).filter((p) => p.blowoff).map((p) => pairKey(p.a, p.b));
  const owners = slots.filter((s) => s?.blowoff === true && (s.locked || s.blowoffBy === 'owner') && s.wrestlers).map((s) => pairKey(s!.wrestlers![0], s!.wrestlers![1]));
  const allowed = Math.max(0, stock.length - owners.length);
  return new Set(stock.filter((k) => !owners.includes(k)).slice(0, allowed));
}

/** The booker's details for a pairing in a slot: winner, finish, blowoff and his ideal length (before fitting the time). */
function details(card: AssistCard, pair: readonly [string, string], index: number, size: number, given: BoutPlan, auto: ReadonlySet<string>, c: Constants, calls = true): BoutPlan {
  const view = card.view;
  const [a, b] = pair;
  const label = labelAt(index, size);
  const program = view.pairs.get(pairKey(a, b))?.program ?? null;
  const eligible = card.kind !== 'loop' && blowoffReady(program, view.repeatRules, c);
  // Only the owner's call sticks (I121): a booker's earlier blowoff on a draft is recomputed against today's allowance.
  const ownerCall = given.blowoffBy === 'owner' && given.blowoff !== undefined;
  // The owner's draw is no blowoff of the booker's (D207): the feud needs a winner.
  const blowoff = eligible && (ownerCall ? given.blowoff === true : given.finish !== 'draw' && auto.has(pairKey(a, b)));
  // The booker's judgment (D165): the same job, winner, finish and length the greedy booker books.
  const ideas = boutIdeas(view, a, b, { label, kind: card.kind, program: program !== null, blowoff }, c);
  // A premise feud (D178): of his two ideas, the one that keeps it on its route, as the booker books his own cards.
  const prem = program?.premise ?? card.premises?.get(pairKey(a, b));
  const segment = (card.segments ?? []).some((s) => s.targetId !== undefined && pairKey(s.wrestlerId, s.targetId) === pairKey(a, b));
  const idea = ideas[prem ? premiseIdea(prem, ideas, blowoff, segment) : 0];
  let winner = idea.winner, finish: FinishType = idea.finish;
  if (given.plannedWinner && pair.includes(given.plannedWinner)) winner = given.plannedWinner;
  if (given.finish) finish = given.finish;
  // The owner's stipulation (D207) narrows the booker's finish: a DQ goes dirty, a draw clean.
  else if (given.stip && !STIPULATION_RULES[given.stip].finishes.includes(finish)) finish = finish === 'dq' ? 'dirty' : 'clean';
  const owner = given.minutesBy === 'owner' && given.minutes !== undefined;
  // The booker's length is never under a stipulation's floor or a draw's time limit.
  let minutes = owner ? given.minutes! : Math.max(idea.minutes, given.stip ? STIPULATION_RULES[given.stip].minMinutes : 0, finish === 'draw' ? DRAW_MIN_MINUTES : 0);
  let stip: Pick<BoutPlan, 'stip' | 'falls'> = {};
  // Under the finishes rules (D207) the booker makes his finishes call on a bout whose finish and stipulation the owner
  // left open, as on his own cards: never past a length or a winner the owner set.
  const rules = view.finishes;
  if (calls && rules && given.finish === undefined && given.stip === undefined) {
    // His call is keyed by the week as on his own cards (C<week>-…), so a pairing kept in a slot isn't called the same way
    // all year; and the main event goes in as the title bout when the belt can be on the line, as the page will bill it
    // (`withTitleMatch`), so a vacant belt's crowning is never called a fall apiece (the final review).
    const t = view.title;
    const titled = card.kind !== 'loop' && index === 0 && !!t && (t.holder === null ? t.crowning === undefined || view.calendar.week >= t.crowning : pair.includes(t.holder));
    const m: MatchBooking = { id: `${card.kind}-${view.calendar.week}-${index}`, wrestlers: [a, b], plannedWinner: winner, finish, minutes, ...(blowoff ? { blowoff: true } : {}), ...(titled ? { title: t!.id } : {}) };
    const r = finishBout(view, card.kind, m, idea, index === 0, rules).match;
    if (r !== m && (!owner || r.minutes === minutes) && !(given.plannedWinner && r.finish === 'draw')) {
      finish = r.finish; minutes = r.minutes;
      stip = { ...(r.stip ? { stip: r.stip } : {}), ...(r.falls ? { falls: r.falls } : {}) };
    }
  }
  return {
    ...given, wrestlers: pair, plannedWinner: winner, finish, blowoff, blowoffBy: ownerCall ? 'owner' : 'booker',
    minutes, minutesBy: owner ? 'owner' : 'booker', ...stip,
  };
}

/**
 * The promos that stay on a card with these pairings: both their speaker and target are booked. Given the card's ID,
 * a promo placed by a bout (D211) is checked against the bouts as `boutsToMatches` will number them: one whose bout no
 * longer has its speaker (or, before a bout, its target) moves to the same side of the speaker's own bout, else of the
 * target's; with neither paired its place is dropped (it runs before the first bout).
 */
export function keptSegments(segments: readonly SegmentBooking[] | undefined, slots: readonly (BoutPlan | null)[], cardId?: string): SegmentBooking[] {
  const on = new Set(slots.flatMap((s) => [...(s?.wrestlers ?? []), ...(s?.one ? [s.one] : [])]));
  const kept = (segments ?? []).filter((x) => on.has(x.wrestlerId) && (x.targetId === undefined || on.has(x.targetId)));
  if (cardId === undefined) return kept;
  const n = slots.length;
  const bouts = slots.flatMap((s, k) => (s?.wrestlers ? [{ id: `${cardId}-${n - k}`, wrestlers: s.wrestlers }] : []));
  return kept.map((x) => {
    const p = placeOf(x);
    if (!p) return x;
    const has = (b: { wrestlers: readonly string[] }, who: string | undefined) => who !== undefined && b.wrestlers.includes(who);
    const m = bouts.find((b) => b.id === p.matchId);
    if (m && (has(m, x.wrestlerId) || (p.when === 'before' && has(m, x.targetId)))) return x;
    const { at: _old, ...rest } = x;
    const own = bouts.find((b) => has(b, x.wrestlerId)) ?? (p.when === 'before' ? bouts.find((b) => has(b, x.targetId)) : undefined);
    return own ? { ...rest, at: p.when === 'after' ? { after: own.id } : { before: own.id } } : rest;
  });
}

/**
 * Promos a card being built will carry, for the running time. While slots are open the allowance is provisional: every
 * proposed promo is reserved, since its wrestlers may yet be booked. `final` (or a card with every slot paired) counts
 * only the promos the pairings keep.
 */
export function promoCount(card: AssistCard, slots: readonly (BoutPlan | null)[], final = false): number {
  if (card.promoRows !== undefined) return card.promoRows;
  if (final || slots.every((s) => s?.wrestlers)) return keptSegments(card.segments, slots).length;
  return (card.segments ?? []).length;
}

/** Minutes the card can give its bouts: the show's running time less `promos` promos. */
export function ringMinutes(card: AssistCard, c: Constants, promos: number): number {
  return showMinutes(card.kind, c) - c.PROMO_MINUTES * promos;
}

/**
 * One bout for slot `index`, keeping what the owner set (pairing or one wrestler, winner, finish, his length, blowoff)
 * and filling the rest. The booker's length is fitted to the time left after the other slots' lengths and the promos
 * (provisional while slots are open), keeping SQUEEZE_MINUTES for each slot still open. Null if no opponent is free.
 */
export function suggestBout(card: AssistCard, slots: readonly (BoutPlan | null)[], index: number, c: Constants): BoutPlan | null {
  const given = slots[index] ?? {};
  const free = new Set(card.view.roster.map((r) => r.id).filter((id) => !taken(slots, index).has(id)));
  const featured = featuredSlots(card.view, card.kind);
  const pair = given.wrestlers ?? pickHolding(card, free, given.one, c, index < featured, index >= Math.max(1, featured));
  if (!pair) return null;
  const d = details(card, pair, index, slots.length, { ...given, one: undefined }, autoBlowoffs(card, slots.map((s, k) => (k === index ? null : s)), c), c);
  if (d.minutesBy === 'owner') return { ...d, one: undefined };
  const others = slots.reduce((a, s, k) => a + (k !== index && s?.minutes !== undefined && Number.isFinite(s.minutes) ? s.minutes : 0), 0);
  const open = slots.filter((s, k) => k !== index && (s?.minutes === undefined || !Number.isFinite(s.minutes))).length;
  const room = ringMinutes(card, c, promoCount(card, slots)) - others - open * SQUEEZE_MINUTES;
  // A draw keeps its time limit and falls its 20 minutes (D207): short of room for that, the booker drops his finishes call.
  const fit = room < boutFloor(d) && (given.finish === undefined && given.stip === undefined)
    ? details(card, pair, index, slots.length, { ...given, one: undefined }, autoBlowoffs(card, slots.map((s, k) => (k === index ? null : s)), c), c, false)
    : d;
  return { ...fit, one: undefined, minutes: Math.max(MATCH_MINUTES_MIN, boutFloor(fit), Math.min(fit.minutes!, room)) };
}

export type CardFix =
  | { readonly kind: 'shorten'; readonly index: number; readonly to: number }
  | { readonly kind: 'size'; readonly size: number };

export interface Completion {
  /** The card top-down (index 0 the main event), every slot filled; shorter than asked when wrestlers ran out. */
  readonly slots: readonly BoutPlan[];
  /** Why the card can't be completed as asked; empty when it can (and the card passes the card checks). */
  readonly problems: readonly string[];
  /** Ways forward, indexed against the slots given; each one is checked to complete the card. */
  readonly fixes: readonly CardFix[];
}

/**
 * How many bouts this card's roster can make: its legal pairs (D144), Σ ⌊n ÷ 2⌋ by division, of those who can work it
 * (on a Saturday week a visiting star with terms works the Saturday only, not the loop, D192).
 */
export const cardCapacity = (card: AssistCard): number => legalPairCount(card.view.roster
  .filter((r) => !(card.kind === 'loop' && card.view.calendar.isBigShowWeek && r.attraction?.terms))
  .map((r) => r.division));

/**
 * Card sizes the builder may use (I121): from MIN_CARD_MATCHES (one in a roster shortage) to what the roster can fill,
 * counted in legal pairs (D144): 5 men and 3 women make 3 bouts, 6 and 2 make 4.
 */
export function cardSizes(card: AssistCard, c: Constants): number[] {
  const pairs = cardCapacity(card);
  const lo = pairs < c.MIN_CARD_MATCHES ? 1 : c.MIN_CARD_MATCHES;
  const hi = Math.max(lo, Math.min(c.MAX_CARD_MATCHES, pairs));
  return Array.from({ length: hi - lo + 1 }, (_, k) => lo + k);
}

const FINISHES: readonly FinishType[] = ['clean', 'dirty', 'dq', 'draw'];
/**
 * Why these slots aren't a build the booker can work from, or null (I121): a size outside the card's limits, a lock
 * without a pairing, a wrestler who isn't on this card's roster or is booked twice, a winner outside the pairing, or an
 * unknown finish. A saved or edited build is checked with this before it is completed or converted to matches.
 */
export function buildProblem(card: AssistCard, slots: readonly (BoutPlan | null)[], c: Constants): string | null {
  if (slots.length < 1 || slots.length > c.MAX_CARD_MATCHES) return `A card can't have ${slots.length} bouts.`;
  const roster = new Set(card.view.roster.map((r) => r.id));
  const division = new Map(card.view.roster.map((r) => [r.id, r.division] as const));
  const seen = new Set<string>();
  for (const [k, s] of slots.entries()) {
    if (s === null) continue;
    const at = `the ${slotName(k, slots.length)}`;
    if (typeof s !== 'object') return `${at} is damaged.`;
    if (s.wrestlers !== undefined && (!Array.isArray(s.wrestlers) || s.wrestlers.length !== 2 || s.wrestlers.some((w) => typeof w !== 'string') || s.wrestlers[0] === s.wrestlers[1])) return `${at} has a damaged pairing.`;
    if (s.locked && !s.wrestlers) return `${at} is locked without a pairing.`;
    const people = [...(s.wrestlers ?? []), ...(s.one !== undefined ? [s.one] : [])];
    for (const w of people) {
      if (typeof w !== 'string' || !roster.has(w)) return `${at} has a wrestler who isn't available for this card.`;
      if (seen.has(w)) return `${at} books a wrestler who is already on the card.`;
      seen.add(w);
    }
    if (s.plannedWinner !== undefined && !((s.wrestlers ?? []) as readonly string[]).includes(s.plannedWinner)) return `${at} has a winner who isn't in the match.`;
    if (s.wrestlers && !sameDivision(division.get(s.wrestlers[0]), division.get(s.wrestlers[1]))) return `${at} pairs wrestlers from different divisions.`;
    if (s.finish !== undefined && !(FINISHES as readonly string[]).includes(s.finish)) return `${at} has an unknown finish.`;
    if (s.stip !== undefined && s.stip !== null && !isStipulation(s.stip)) return `${at} has an unknown stipulation.`;
    if (s.falls !== undefined && (!isFallScore(s.falls) || s.stip !== 'falls')) return `${at} has a fall score without two out of three falls.`;
  }
  return null;
}

/** A bout whose falls or draw the booker chose (the owner's slot left them open), holding it above SQUEEZE_MINUTES. */
const plainable = (s: BoutPlan, mine: BoutPlan): boolean =>
  (s.stip === 'falls' && mine.stip === undefined) || (s.finish === 'draw' && mine.finish === undefined);
/** The booker's bout without the falls or draw he chose: no stipulation, a clean finish (falls the owner chose go 2–1). */
function unpaced(s: BoutPlan, mine: BoutPlan): BoutPlan {
  const { falls: _falls, ...rest } = s;
  const stip = s.stip === 'falls' && mine.stip === undefined ? null : s.stip;
  const finish = s.finish === 'draw' && mine.finish === undefined ? 'clean' as const : s.finish;
  return { ...rest, stip, ...(finish !== undefined ? { finish } : {}), ...(stip === 'falls' ? { falls: finish === 'draw' ? '1-1' as const : '2-1' as const } : {}) };
}

const slotName = (index: number, size: number) => ({ main: 'main event', semi: 'semi-main', third: 'third bout', fourth: 'fourth bout', fifth: 'fifth bout', opener: 'opener' } as Record<string, string>)[labelAt(index, size)] ?? `bout ${index + 1}`;

/**
 * Completes a card around the owner's bouts: open slots get the booker's pairing (a slot with one chosen wrestler gets
 * an opponent); slots with a pairing keep it and get the missing details. Promos are then counted from the final
 * pairings, and the booker fits the time by shortening only lengths he chose (never a locked bout or a length the owner
 * set), down to SQUEEZE_MINUTES. If the card still can't be filled legally, the problems say why and the fixes say what
 * would work: each fix is applied to the slots given and completed again, and only fixes that succeed are offered.
 */
export function completeCard(card: AssistCard, slots: readonly (BoutPlan | null)[], c: Constants, checkFixes = true): Completion {
  const size = slots.length;
  const broken = buildProblem(card, slots, c);
  if (broken) return { slots: [], problems: [broken.charAt(0).toUpperCase() + broken.slice(1)], fixes: [] };
  const problems: string[] = [];
  for (const [k, s] of slots.entries()) if (s?.minutes !== undefined && s.minutesBy === 'owner' && !validMinutes(s.minutes)) problems.push(`The ${slotName(k, size)} needs a length in whole minutes from ${MATCH_MINUTES_MIN} to ${MATCH_MINUTES_MAX}.`);
  if (problems.length) return { slots: [], problems, fixes: [] };
  /**
   * One attempt at the card: pairings top-down (leaving out `avoid` unless the owner chose them), the booker's details,
   * then the time fitted with promos from the final pairings, the booker's own lengths shortened longest first.
   */
  const attempt = (avoid: ReadonlySet<string>) => {
    const work: Array<BoutPlan | null> = [...slots];
    for (let k = 0; k < size; k++) {
      const s = work[k];
      if (s?.locked || s?.wrestlers) continue;
      const free = new Set(card.view.roster.map((r) => r.id).filter((id) => !taken(work, k).has(id) && !avoid.has(id)));
      const featured = featuredSlots(card.view, card.kind);
      const pair = pickHolding(card, free, s?.one, c, k < featured, k >= Math.max(1, featured));
      work[k] = pair ? { ...(s ?? {}), one: undefined, wrestlers: pair } : null;
    }
    const filled = work.map((s, k) => ({ s, k })).filter((x): x is { s: BoutPlan; k: number } => x.s !== null);
    const n = filled.length;
    // Details, on the card as it now stands (slots renumbered top-down); the booker's blowoffs respect the owner's.
    const auto = autoBlowoffs(card, filled.map((x) => x.s), c);
    const out: BoutPlan[] = filled.map(({ s }, i) => (s.locked ? s : details(card, s.wrestlers!, i, n, s, auto, c)));
    const room = ringMinutes(card, c, promoCount(card, out, true));
    const flexible = new Set(out.map((s, i) => (isOwnerMinutes(s) ? -1 : i)).filter((i) => i >= 0));
    let total = out.reduce((a, s) => a + (s.minutes ?? 0), 0);
    while (total > room) {
      const i = [...flexible].filter((k) => (out[k]!.minutes ?? 0) > Math.max(SQUEEZE_MINUTES, boutFloor(out[k]!))).sort((p, q) => (out[q]!.minutes ?? 0) - (out[p]!.minutes ?? 0) || q - p)[0];
      if (i === undefined) {
        // Still over, his own falls or draw gives way (0.63.0 final review): the lowest such bout of his goes plain and
        // can then be cut. A stipulation or finish the owner chose is never touched.
        const j = [...flexible].filter((k) => plainable(out[k]!, filled[k]!.s)).sort((p, q) => q - p)[0];
        if (j === undefined) break;
        out[j] = unpaced(out[j]!, filled[j]!.s);
        continue;
      }
      out[i] = { ...out[i]!, minutes: (out[i]!.minutes ?? 0) - 1 };
      total--;
    }
    return { filled, n, out, room, total };
  };
  let best = attempt(new Set());
  // Short of time, the booker gives up promos no one has booked yet (I121), one more each round: he pairs the open
  // slots without that promo's wrestlers, carrying on from the round's least-over card that fills as many bouts, and
  // keeps the least-over card he found. Dropping one promo can change nothing (he books the other feuds instead), so a
  // round that doesn't help yet still carries on.
  const set = new Set(keptSegments(card.segments, slots));
  // Each candidate leaves out one wrestler from a promo not yet set: dropping either participant drops the promo.
  const unset = [...new Set((card.segments ?? []).filter((x) => !set.has(x)).flatMap((x) => [x.wrestlerId, ...(x.targetId ? [x.targetId] : [])]))].map((w) => [w]);
  const over = (a: ReturnType<typeof attempt>) => a.total - a.room;
  const avoid = new Set<string>();
  for (let round = 0; round < unset.length && over(best) > 0; round++) {
    let pick: { at: ReturnType<typeof attempt>; people: string[] } | null = null;
    for (const people of unset) {
      if (people.every((w) => avoid.has(w))) continue;
      const at = attempt(new Set([...avoid, ...people]));
      if (at.n === best.n && (!pick || over(at) < over(pick.at))) pick = { at, people };
    }
    if (!pick) break;
    for (const w of pick.people) avoid.add(w);
    if (over(pick.at) < over(best)) best = pick.at;
  }
  const { filled, n, out, room, total } = best;
  const fixes: CardFix[] = [];
  const shortage = cardCapacity(card) < c.MIN_CARD_MATCHES;
  const floor = cardSizes(card, c)[0]!;
  /** A size that would drop an owner's bout or move one to another position (its label) is never offered. */
  const lockedBelow = (m: number) => slots.some((s, k) => (s?.locked || s?.wrestlers || s?.one) && (k >= m || labelAt(k, m) !== labelAt(k, size)));
  if (n < size) {
    problems.push(`Only ${n} bout${n === 1 ? '' : 's'} can be filled from the wrestlers not already on this card${n < floor ? `; a card needs at least ${floor}` : ''}.`);
    if (n >= floor && !lockedBelow(n)) fixes.push({ kind: 'size', size: n });
  }
  if (total > room) {
    const over = total - room;
    problems.push(`The card runs ${total} of ${room} minutes for bouts, even with the booker's bouts cut to ${SQUEEZE_MINUTES}. Cut ${over} minute${over === 1 ? '' : 's'}.`);
    // Shorten the longest bout the owner set, by the overrun (indices refer to the slots given).
    const owned = filled.map(({ s, k }, i) => ({ k, m: out[i]!.minutes ?? 0, s })).filter(({ s }) => isOwnerMinutes(s)).sort((p, q) => q.m - p.m);
    for (const o of owned) if (o.m - over >= SQUEEZE_MINUTES) { fixes.push({ kind: 'shorten', index: o.k, to: o.m - over }); break; }
    for (let m = size - 1; m >= floor; m--) if (!lockedBelow(m)) fixes.push({ kind: 'size', size: m });
  }
  if (!problems.length) {
    // The card checks the engine will run: a legal card, within its running time.
    const matches = boutsToMatches('check', out);
    const check = checkCard(matches, c);
    if (check.problems.length) problems.push(...check.problems);
    // Stipulations, fall scores and draws (D207), as the tick will check them, named by slot.
    matches.forEach((m, k) => {
      const at = `The ${slotName(n - 1 - k, n)}`;
      for (const p of stipulationProblems(m, card.kind, card.view.title?.holder ?? null, card.view.finishes)) problems.push(`${at}: ${p.slice(m.id.length + 2)}.`);
    });
    const division = new Map(card.view.roster.map((r) => [r.id, r.division] as const));
    problems.push(...divisionProblems({ matches, segments: keptSegments(card.segments, out) }, (id) => division.get(id)));
    if (check.emergency && !shortage) problems.push(`A card needs at least ${c.MIN_CARD_MATCHES} bouts.`);
  }
  // Each fix is completed once more; of the sizes that work, only the largest is offered (I121).
  const works = checkFixes ? fixes.filter((f) => completeCard(card, applyFix(slots, f), c, false).problems.length === 0) : fixes;
  const bestSize = Math.max(0, ...works.filter((f) => f.kind === 'size').map((f) => (f as { size: number }).size));
  const working = works.filter((f, i) => f.kind !== 'size' || (f.size === bestSize && works.findIndex((g) => g.kind === 'size' && g.size === bestSize) === i));
  return { slots: problems.length ? [] : out, problems, fixes: working };
}

/** A fix applied to the slots it was offered for. */
export function applyFix(slots: readonly (BoutPlan | null)[], f: CardFix): Array<BoutPlan | null> {
  if (f.kind === 'size') return slots.slice(0, f.size);
  return slots.map((s, k) => (k === f.index && s ? { ...s, minutes: f.to, minutesBy: 'owner' as const } : s));
}

/** A built card's bouts in the engine's order (opener first), with IDs `${cardId}-<n>` from the opener up. */
export function boutsToMatches(cardId: string, slots: readonly BoutPlan[]): MatchBooking[] {
  if (slots.some((s) => !s || !Array.isArray(s.wrestlers) || s.wrestlers.length !== 2 || !s.wrestlers.every((w) => typeof w === 'string' && w.length > 0))) throw new Error('a bout has no pairing');
  return [...slots].reverse().map((s, k) => ({
    id: `${cardId}-${k + 1}`, wrestlers: [s.wrestlers![0], s.wrestlers![1]] as [string, string], plannedWinner: s.plannedWinner ?? s.wrestlers![0],
    finish: s.finish ?? 'clean', minutes: s.minutes ?? SQUEEZE_MINUTES, ...(s.blowoff ? { blowoff: true } : {}),
    // The stipulation and fall score (D207); the owner's "none" (null) carries nothing.
    ...(s.stip ? { stip: s.stip } : {}), ...(s.stip === 'falls' && s.falls ? { falls: s.falls } : {}),
    // The owner's move calls (D196), for the two men in the bout only: a call left from another pairing is dropped.
    ...((m) => (m.length ? { moves: Object.fromEntries(m) } : {}))(Object.entries(s.moves ?? {}).filter(([id]) => s.wrestlers!.includes(id))),
  }));
}

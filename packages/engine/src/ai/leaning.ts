/**
 * Winning over a named town (I418): the booker leans his own card toward what one town loves and away from what it
 * hates. He books the week as usual, then books it again on the same draws at each strength, and keeps the card the town
 * would like best of those that cost no more than 3% of the expected crowd. The owner's choices, a feud's ending and the title
 * stay as he had them. Nothing here draws.
 */
import type { Constants } from '@payoff/constants';
import { clamp } from '../core/numeric';
import type { Card, CardKind, MatchBooking, SegmentBooking, WeekCards } from '../model/types';
import type { World } from '../model/world';
import { placeOf } from '../rel/promos';
import { pairKey } from '../rel/relationships';
import { TASTE, TASTE_OF, TASTE_YARD, boutAxes, rankOf, tastePoints, tasteScore, type TasteBout, type TastePair, type TasteScore, type TownTaste } from '../rel/tastes';
import { weekNights } from '../sim/calendar';
import { drawFactor } from './draw-forecast';
import type { IdeaWhyCode } from './judgment';
import { promoSpeaker } from './style';
import type { BookerPair, BookerRosterEntry, BookerView } from './view';

/** Which way he leans on each pair of tastes. */
export type Leaning = Readonly<Partial<Record<TastePair, 1 | -1>>>;
/** How hard he leans. He tries them all. */
export const LEANS = [6, 2, 1, 0.6, 0.4, 0.25, 0.1] as const;
/** The most promos he puts on a card for a town that loves talk. */
export const LEAN_PROMOS = 5;
/** A move this far along a taste's scale is one he names. */
export const LEAN_DID = 0.1;
/** Fewer wrestlers of a kind than this and he says he's short of them. */
export const LEAN_SHORT = 4;

/** Toward a town's love and away from its hate. */
export function leaningFor(t: TownTaste): Leaning {
  const love = TASTE_OF[t.love], hate = TASTE_OF[t.hate];
  return { [love.pair]: love.sign, [hate.pair]: -hate.sign as 1 | -1 };
}

/** The town the booker is winning over, or nobody. `keep`: the wrestlers in the owner's own plans, whom he leaves alone. */
export function nameTown(world: World, town: string | null, keep?: readonly string[]): World {
  const p = world.promotion;
  if (!p || !world.townRules) return world;
  if (town !== null && !world.towns.some((t) => t.id === town)) throw new Error(`nameTown: no town ${town}`);
  const { winOver: _was, ...rest } = p;
  return Object.freeze({ ...world, promotion: Object.freeze({ ...rest, ...(town !== null ? { winOver: Object.freeze({ town, ...(keep?.length ? { keep: Object.freeze([...keep]) } : {}) }) } : {}) }) });
}

/** The leaning part of the booker's view for the week: which way, and on the card the named town will see. */
export function leaningView(world: Pick<World, 'townRules' | 'towns' | 'promotion'>, cal: BookerView['calendar']): Pick<BookerView, 'leaning' | 'keep'> {
  const over = world.townRules ? world.promotion?.winOver : undefined;
  const at = over ? world.towns.findIndex((t) => t.id === over.town) : -1, taste = world.towns[at]?.taste;
  const night = weekNights(cal).filter((n) => n.townIndex === at).at(-1);
  if (!over || !taste || !night) return {};
  return { leaning: Object.freeze({ toward: Object.freeze(leaningFor(taste)), cards: night.card, taste }), ...(over.keep ? { keep: over.keep } : {}) };
}

// ---- reading a card ----------------------------------------------------------

/** What a town would go by in a match he books, from what he knows: the public record and his own booking. */
export function boutTaste(view: BookerView, m: Pick<MatchBooking, 'wrestlers' | 'plannedWinner' | 'finish' | 'stip'>): TasteBout {
  const stars = view.roster.map((r) => r.starPower), of = (id: string) => view.roster.find((r) => r.id === id);
  const [a, b] = m.wrestlers, x = of(a), y = of(b), pair = view.pairs.get(pairKey(a, b)), met = pair?.recent?.at(-1)?.week;
  return {
    styles: [x?.ringStyle ?? 'allRounder', y?.ringStyle ?? 'allRounder'], ...(m.stip ? { stip: m.stip } : {}),
    alignments: [x?.alignment ?? 'face', y?.alignment ?? 'face'], winner: m.finish === 'draw' ? null : m.plannedWinner === a ? 0 : 1,
    rank: [rankOf(x?.starPower ?? 0, stars), rankOf(y?.starPower ?? 0, stars)], feud: !!pair?.program,
    metRecently: met !== undefined && view.calendar.week - met < TASTE.FRESH_WEEKS,
  };
}

/** A card on the five pairs of tastes, as he'd book it. */
export const cardTaste = (view: BookerView, card: Card, c: Constants): TasteScore => tasteScore(card.matches.map((m) => boutTaste(view, m)), card.segments?.length ?? 0, c);

// ---- one way of booking the week ---------------------------------------------

/** A match as it stands on his usual card, with his reason for its finish. */
export interface HeldBout { readonly match: MatchBooking; readonly why?: IdeaWhyCode }

/** What the booker needs to book the week again leaning: how hard, on which card, and what stays as it was. */
export interface Lean {
  readonly k: number;
  readonly toward: Leaning;
  readonly on: ReadonlySet<'loop' | 'big'>;
  /** The wrestlers in the owner's feuds and plans: his bouts with them, and their promos, don't move. */
  readonly mine: ReadonlySet<string>;
  /** Them and everyone in a bout that stays: their week is already decided. */
  readonly busy: ReadonlySet<string>;
  /** The bouts that stay as they were, by card and pair: theirs, the blowoffs and the title's. */
  readonly held: Readonly<Record<'loop' | 'big', ReadonlyMap<string, HeldBout>>>;
  /** The usual card's promos for them. */
  readonly spoken: readonly SegmentBooking[];
  /** Feuds of theirs he starts, and rests, on his usual card. */
  readonly starts: ReadonlySet<string>;
  readonly rests: ReadonlySet<string>;
}

/** The week as he booked it, with what a second booking needs to know. */
export interface BookedWeek {
  readonly cards: WeekCards;
  readonly why: Readonly<Record<'loop' | 'big', ReadonlyMap<string, IdeaWhyCode>>>;
  readonly started: readonly string[];
  readonly rested: readonly string[];
}

const slot = (kind: CardKind): 'loop' | 'big' => (kind === 'loop' ? 'loop' : 'big');
const keyOf = (m: Pick<MatchBooking, 'wrestlers'>): string => pairKey(m.wrestlers[0], m.wrestlers[1]);
export const leansOn = (lean: Lean | undefined, kind: CardKind): lean is Lean => lean !== undefined && lean.on.has(slot(kind));

/** Every pair he may still choose is worth more to him the more it gives the town. */
export function leanValues(view: BookerView, lean: Lean, value: Map<string, number>): void {
  const stars = view.roster.map((r) => r.starPower), rank = new Map(view.roster.map((r) => [r.id, rankOf(r.starPower, stars)] as const));
  const axes = (['style', 'names', 'story'] as const).filter((p) => lean.toward[p] !== undefined);
  if (!axes.length) return;
  const roster = view.roster;
  for (let i = 0; i < roster.length; i++) for (let j = i + 1; j < roster.length; j++) {
    const x = roster[i]!, y = roster[j]!, k = pairKey(x.id, y.id);
    if (!value.has(k) || lean.mine.has(x.id) || lean.mine.has(y.id)) continue;
    const at = pairAxes(view, x, y, rank);
    value.set(k, value.get(k)! * Math.max(0.05, 1 + lean.k * axes.reduce((a, p) => a + lean.toward[p]! * at[p], 0)));
  }
}

function pairAxes(view: BookerView, x: BookerRosterEntry, y: BookerRosterEntry, rank: ReadonlyMap<string, number>) {
  const p: BookerPair | undefined = view.pairs.get(pairKey(x.id, y.id)), met = p?.recent?.at(-1)?.week;
  return boutAxes({
    styles: [x.ringStyle ?? 'allRounder', y.ringStyle ?? 'allRounder'], alignments: [x.alignment, y.alignment], winner: null, rank: [rank.get(x.id)!, rank.get(y.id)!],
    feud: !!p?.program, metRecently: met !== undefined && view.calendar.week - met < TASTE.FRESH_WEEKS,
  });
}

/** The pairs he puts on the card first, as they were: everything he leaves alone. */
export function heldPairs(lean: Lean): Array<readonly [string, string]> {
  const out = new Map<string, readonly [string, string]>();
  for (const kind of lean.on) for (const [k, h] of lean.held[kind]) out.set(k, [...h.match.wrestlers].sort() as [string, string]);
  return [...out.values()];
}

/** Whether a match is one whose winner he may change for the town. */
export function freeWinner(lean: Lean, kind: CardKind, m: MatchBooking): boolean {
  return !m.blowoff && !m.title && !lean.held[slot(kind)].has(keyOf(m)) && !m.wrestlers.some((x) => lean.mine.has(x));
}

/** The bouts he leaves alone, put back as they stood on his usual card. */
export function restoreHeld(lean: Lean, kind: CardKind, matches: readonly MatchBooking[]): MatchBooking[] {
  const held = lean.held[slot(kind)], titled = [...held.values()].some((h) => h.match.title);
  return matches.map((m) => {
    const h = held.get(keyOf(m));
    if (h) return { ...h.match, id: m.id };
    if (!titled || !m.title) return m;
    const { title: _t, ...rest } = m;
    return rest;
  });
}

/**
 * The promos for the town: a town that loves talk gets one for each bout without one, from the top, while the show has
 * the time; for one that hates it he drops his own, except for a feud he's resting. Theirs stay as they were.
 */
export function leanPromos(view: BookerView, lean: Lean, kind: CardKind, matches: readonly MatchBooking[], segments: readonly SegmentBooking[], fits: (promos: number) => boolean, margin: number): SegmentBooking[] {
  const mine = (s: SegmentBooking) => lean.mine.has(s.wrestlerId) || (s.targetId !== undefined && lean.mine.has(s.targetId));
  const cardId = matches[0]?.id.replace(/-\d+$/, '') ?? '';
  let out = segments.filter((s) => !mine(s));
  if (kind === 'loop') out = [...out.filter((s) => !lean.spoken.some((q) => q.wrestlerId === s.wrestlerId)), ...lean.spoken.map((s) => replaced(s, lean, matches))];
  if (lean.toward.talk === -1) {
    const together = (s: SegmentBooking) => s.targetId === undefined || matches.some((m) => m.wrestlers.includes(s.wrestlerId) && m.wrestlers.includes(s.targetId!));
    out = out.filter((s) => mine(s) || !together(s));
  } else if (lean.toward.talk === 1) {
    const by = new Map(view.roster.map((r) => [r.id, r] as const));
    for (const m of [...matches].reverse()) {
      if (out.length >= LEAN_PROMOS || !fits(out.length + 1)) break;
      if (m.wrestlers.some((x) => lean.mine.has(x)) || out.some((s) => m.wrestlers.includes(s.wrestlerId) || (s.targetId !== undefined && m.wrestlers.includes(s.targetId)))) continue;
      const x = by.get(m.wrestlers[0]), y = by.get(m.wrestlers[1]);
      if (!x || !y) continue;
      const [talker, target] = promoSpeaker(x, y, margin);
      out.push({ id: '', wrestlerId: talker.id, targetId: target.id, ...(view.promos ? { focus: 'match' as const, tone: talker.alignment === 'face' ? 'over' as const : 'heat' as const, at: { after: m.id } } : {}) });
    }
  }
  return out.map((s, k) => ({ ...s, id: `${cardId}-S${k + 1}` }));
}

/** One of their promos on the leaned card: the same words, by the same match wherever it now stands. */
function replaced(s: SegmentBooking, lean: Lean, matches: readonly MatchBooking[]): SegmentBooking {
  const p = placeOf(s);
  if (!p) return s;
  const was = [...lean.held.loop.values()].find((h) => h.match.id === p.matchId), now = was && matches.find((m) => keyOf(m) === keyOf(was.match));
  const { at: _at, ...rest } = s;
  return now ? { ...rest, at: p.when === 'before' ? { before: now.id } : { after: now.id } } : rest;
}

// ---- the week ------------------------------------------------------------------

/** The kind of wrestler the town asks for that he hasn't enough of, its love first. */
function shortOf(view: BookerView, toward: Leaning): 'style' | 'side' | 'names' | undefined {
  const stars = view.roster.map((r) => r.starPower);
  const count: Record<'style' | 'side' | 'names', (sign: 1 | -1) => number> = {
    style: (s) => view.roster.filter((r) => (s > 0 ? ['technical', 'aerial'] : ['brawler', 'power']).includes(r.ringStyle ?? '')).length,
    side: (s) => view.roster.filter((r) => r.alignment === (s > 0 ? 'face' : 'heel')).length,
    names: (s) => view.roster.filter((r) => s * rankOf(r.starPower, stars) >= 0.5).length,
  };
  return (Object.keys(toward) as TastePair[]).find((p): p is 'style' | 'side' | 'names' => (p === 'style' || p === 'side' || p === 'names') && count[p](toward[p]!) < LEAN_SHORT);
}

/** What the cards are worth to the town. With no town in particular, how far they go his way, each pair up to a full night. */
function gives(view: BookerView, cards: WeekCards, kinds: readonly ('loop' | 'big')[], c: Constants): number {
  const { toward, taste } = view.leaning!;
  const worth = (kind: 'loop' | 'big') => {
    const at = cardTaste(view, cards[kind]!, c);
    if (taste) return tastePoints(taste, at, kind);
    return (Object.keys(toward) as TastePair[]).reduce((a, p) => { const yard = TASTE_YARD[kind][p]; return a + clamp((toward[p]! * (at[p] - yard.mean)) / yard.scale[toward[p]! > 0 ? 0 : 1], -1, 1); }, 0);
  };
  return kinds.reduce((sum, kind) => sum + worth(kind), 0);
}

/** The matches that aren't on his usual card as they stand here: another pairing in that place, or another winner. */
function changedBouts(card: Card, was: Card): string[] {
  return card.matches.filter((m) => { const w = was.matches.find((x) => x.id === m.id); return !w || keyOf(w) !== keyOf(m) || w.plannedWinner !== m.plannedWinner; }).map((m) => m.id);
}

/** The leaned card where it leans and his usual card where it doesn't. His feuds follow the road card. */
function mixed(plain: WeekCards, run: WeekCards, on: ReadonlySet<'loop' | 'big'>): WeekCards {
  const loop = on.has('loop') ? run.loop : plain.loop, big = on.has('big') ? run.big : plain.big, from = on.has('loop') ? run : plain;
  const notes = { ...((n) => (n ? { loop: n } : {}))((on.has('loop') ? run : plain).notes?.loop), ...((n) => (n ? { big: n } : {}))((on.has('big') ? run : plain).notes?.big) };
  const booked = new Set([loop, ...(big ? [big] : [])].flatMap((cd) => cd.matches.map(keyOf)));
  const here = <T extends { readonly a: string; readonly b: string }>(xs: readonly T[] | undefined) => (xs ?? []).filter((x) => booked.has(pairKey(x.a, x.b)));
  const premises = here(from.premises), declare = here(from.feuds?.declare), drop = from.feuds?.drop ?? [];
  return {
    loop, ...(big ? { big } : {}), ...(Object.keys(notes).length ? { notes } : {}), ...(premises.length ? { premises } : {}),
    ...(declare.length || drop.length ? { feuds: { ...(declare.length ? { declare } : {}), ...(drop.length ? { drop } : {}) } } : {}),
  };
}

/** The week leaned toward the named town, on the draws `book` replays. */
export function leanedWeek(view: BookerView, c: Constants, book: (lean?: Lean) => BookedWeek, check?: (cards: WeekCards) => void): WeekCards {
  const { toward, cards: where } = view.leaning!;
  const plain = book(), was = plain.cards, big = was.big;
  const on = new Set<'loop' | 'big'>(where === 'both' ? (big ? ['loop', 'big'] : ['loop']) : where === 'big' && big ? ['big'] : ['loop']);
  const mine = new Set([...(view.keep ?? []), ...[...view.pairs.values()].filter((p) => p.program?.by === 'owner').flatMap((p) => [p.a, p.b])]);
  const theirs = (m: MatchBooking) => m.wrestlers.some((x) => mine.has(x));
  const hold = (kind: 'loop' | 'big') => new Map((was[kind]?.matches ?? []).filter((m) => theirs(m) || m.title || m.blowoff).map((m): [string, HeldBout] => { const why = plain.why[kind].get(keyOf(m)); return [keyOf(m), { match: m, ...(why ? { why } : {}) }]; }));
  const held = { loop: hold('loop'), big: hold('big') };
  const busy = new Set([...mine, ...[...on].flatMap((kind) => [...held[kind].values()].flatMap((h) => h.match.wrestlers))]);
  const still = (keys: readonly string[]) => new Set(keys.filter((k) => k.split('|').some((x) => busy.has(x))));
  const base = { toward, on, mine, busy, held, spoken: (was.loop.segments ?? []).filter((s) => mine.has(s.wrestlerId) || (s.targetId !== undefined && mine.has(s.targetId))), starts: still(plain.started), rests: still(plain.rested) };
  const short = shortOf(view, toward), kinds = [...on];
  const usual: { loop?: TasteScore; big?: TasteScore } = {};
  for (const kind of kinds) usual[kind] = cardTaste(view, was[kind]!, c);
  const report = (k: number, cards: WeekCards): WeekCards => {
    const did = (Object.keys(toward) as TastePair[]).filter((p) => kinds.some((kind) => {
      const move = toward[p]! * (cardTaste(view, cards[kind]!, c)[p] - usual[kind]![p]);
      return move >= LEAN_DID * TASTE_YARD[kind][p].scale[toward[p]! > 0 ? 0 : 1];
    }));
    return { ...cards, lean: { k, did, bouts: kinds.flatMap((kind) => changedBouts(cards[kind]!, was[kind]!)), was: usual, ...(short ? { short } : {}) } };
  };
  // Only who meets whom depends on how hard he leans; winners and promos are his to give either way.
  const strengths = (['style', 'names', 'story'] as const).some((p) => toward[p] !== undefined) ? LEANS : LEANS.slice(0, 1);
  // Leaning harder doesn't always give the town more, so he tries every strength and keeps the card it would like best.
  let best = { k: 0, cards: was, gives: gives(view, was, kinds, c) };
  for (const k of strengths) {
    const cards = mixed(was, book({ k, ...base }).cards, on), more = gives(view, cards, kinds, c);
    if (more <= best.gives || !kinds.every((kind) => cards[kind]!.matches.length === was[kind]!.matches.length && drawFactor(view, cards[kind]!, was[kind]!, c) >= TASTE.GIVE)) continue;
    try { check?.(cards); } catch { continue; }
    best = { k, cards, gives: more };
  }
  return report(best.k, best.cards);
}

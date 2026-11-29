import type { Constants } from '@payoff/constants';
import { letterBand, type LetterBand } from '../core/grades';
import { tOpt } from '../match/quality';
import type { CardKind, FinishType, MatchBooking, SegmentBooking } from '../model/types';
import { pairKey } from '../rel/relationships';
import { positionLabel, showMinutes } from '../sim/card';
import { matchValue, weeksToTentpole } from './booker';
import type { BookerRosterEntry, BookerView } from './view';

/**
 * The booker's help for an owner who builds a card himself (D122), from the main event down. Pure and deterministic:
 * it reads only the booker's view (his estimates, the public record) and draws nothing, so it never moves the simulation.
 *
 * - `feudOptions`: the running feuds the owner can book on this card, with the booker's feud grade (his estimate of the
 *   feud's heat, as a letter), completed weeks, and whether it can be blown off on this show.
 * - `suggestBout`: one bout for a slot. A pairing the owner picked is kept; the booker fills in the rest.
 * - `completeCard`: every open slot, around the bouts the owner locked, within the time and the wrestlers left. When it
 *   can't, it says what blocks the card and how to fix it: shorten a named bout, or book a smaller legal card.
 *
 * Choices follow the greedy booker's rules (spec §7.2): running feuds first and hottest at the top; a feud blows off
 * at the tentpole, or at a big show when it can't reach the tentpole fresh; protective finishes for a building feud;
 * the better prospect goes over; a top-3 Star Power wrestler doesn't lose clean outside a blowoff; nobody with a poor
 * business record loses a significant match; never past the pair's stamina as he estimates it.
 */

/** A slot of a card being built, top-down: index 0 is the main event. Unset fields are the booker's to fill. */
export interface BoutPlan {
  readonly wrestlers?: readonly [string, string];
  readonly plannedWinner?: string;
  readonly finish?: FinishType;
  readonly minutes?: number;
  readonly blowoff?: boolean;
  /** The owner locked it: the booker never changes a locked bout. */
  readonly locked?: boolean;
}

export interface AssistCard {
  readonly view: BookerView;
  readonly kind: CardKind;
  /** Promo segments the card carries (each takes PROMO_MINUTES). */
  readonly promos: number;
}

export interface FeudOption {
  readonly a: string;
  readonly b: string;
  readonly weeks: number;
  readonly estHeat: number;
  /** The booker's feud grade: his estimate of the feud's heat as a letter, not an official rating. */
  readonly grade: LetterBand;
  /** A blowoff is legal on this show: a big show or the tentpole, and the feud has built BLOWOFF_MIN_WEEKS. */
  readonly canBlowoff: boolean;
}

/** Shortest bout the booker will book when he has to squeeze a card into its running time. */
export const SQUEEZE_MINUTES = 5;
/** Heat at which the booker's feud grade tops out (A+); heat 1 (no heat) is F−. */
const GRADE_HEAT_TOP = 6;

/** The booker's feud grade: estimated heat on a log scale, so heat 1 is F−, 2 about D+, 3 about C+, 6 A+. */
export function feudGrade(estHeat: number): LetterBand {
  const g = (100 * Math.log(Math.max(1, estHeat))) / Math.log(GRADE_HEAT_TOP);
  return letterBand(Math.min(100, g));
}

export function feudOptions(card: AssistCard, c: Constants): FeudOption[] {
  const onRoster = new Set(card.view.roster.map((r) => r.id));
  return [...card.view.pairs.values()]
    .filter((p) => p.program && onRoster.has(p.a) && onRoster.has(p.b))
    .map((p) => ({ a: p.a, b: p.b, weeks: p.program!.weeks, estHeat: p.estHeat, grade: feudGrade(p.estHeat), canBlowoff: card.kind !== 'loop' && p.program!.weeks >= c.BLOWOFF_MIN_WEEKS }))
    .sort((x, y) => y.estHeat - x.estHeat || (x.a < y.a ? -1 : 1));
}

/** The wrestlers already on the card: every slot with a pairing, except `except`. */
function taken(slots: readonly (BoutPlan | null)[], except: number): Set<string> {
  const out = new Set<string>();
  slots.forEach((s, k) => { if (k !== except && s?.wrestlers) for (const w of s.wrestlers) out.add(w); });
  return out;
}

/** The slot's position label on a card of `size` bouts, index 0 being the main event. */
const labelAt = (index: number, size: number) => positionLabel(size - 1 - index, size);

/** The booker's choice of pairing for a slot, from the wrestlers not yet on the card; null if fewer than two are left. */
function pickPair(card: AssistCard, free: ReadonlySet<string>, c: Constants): readonly [string, string] | null {
  const view = card.view;
  const roster = view.roster.filter((r) => free.has(r.id)).sort((a, b) => (a.id < b.id ? -1 : 1));
  if (roster.length < 2) return null;
  const feuds = feudOptions(card, c).filter((f) => free.has(f.a) && free.has(f.b));
  const due = feuds.filter((f) => f.canBlowoff);
  if (due.length) return [due[0]!.a, due[0]!.b];
  if (feuds.length) return [feuds[0]!.a, feuds[0]!.b];
  const heat = (a: string, b: string) => view.pairs.get(pairKey(a, b))?.estHeat ?? 1;
  let best: [string, string, number] | null = null;
  for (const opposite of [true, false]) {
    for (let i = 0; i < roster.length; i++) for (let j = i + 1; j < roster.length; j++) {
      const x = roster[i]!, y = roster[j]!;
      if (opposite !== (x.alignment !== y.alignment)) continue;
      const v = matchValue(x, y, heat(x.id, y.id), c);
      if (!best || v > best[2]) best = [x.id, y.id, v];
    }
    if (best) break;
  }
  return best ? [best[0], best[1]] : null;
}

/** Whether the booker would end this feud tonight: at the tentpole, or at a big show when it can't reach December fresh. */
function wouldBlowOff(card: AssistCard, weeks: number, c: Constants): boolean {
  if (card.kind === 'loop' || weeks < c.BLOWOFF_MIN_WEEKS) return false;
  if (card.kind === 'tentpole') return true;
  return weeks + weeksToTentpole(card.view.calendar.week) > c.MAX_RUN;
}

/** The booker's details for a pairing in a slot: winner, finish, blowoff and his ideal length (before fitting the time). */
function details(card: AssistCard, pair: readonly [string, string], index: number, size: number, given: BoutPlan, c: Constants): Required<Pick<BoutPlan, 'plannedWinner' | 'finish' | 'minutes' | 'blowoff'>> {
  const view = card.view;
  const byId = new Map(view.roster.map((r) => [r.id, r] as const));
  const [a, b] = pair;
  const x = byId.get(a), y = byId.get(b);
  const label = labelAt(index, size);
  const program = view.pairs.get(pairKey(a, b))?.program ?? null;
  const blowoff = given.blowoff ?? (program !== null && wouldBlowOff(card, program.weeks, c));
  const prospect = (r: BookerRosterEntry | undefined) => (r ? r.est.persona + r.est.storytelling : 0);
  const protectedStars = new Set([...view.roster].sort((p, q) => q.starPower - p.starPower || (p.id < q.id ? -1 : 1)).slice(0, 3).map((r) => r.id));
  let [winner, loser] = prospect(x) >= prospect(y) ? [a, b] : [b, a];
  let finish: FinishType;
  if (blowoff) finish = 'clean';
  else if (program) finish = label === 'main' ? 'dq' : 'dirty';
  else {
    if (protectedStars.has(loser) && !protectedStars.has(winner)) [winner, loser] = [loser, winner];
    finish = 'clean';
  }
  const significant = card.kind !== 'loop' || label === 'main';
  if (significant && (byId.get(loser)?.doBusiness ?? 100) < 40) {
    const swapOk = !(protectedStars.has(winner) && finish === 'clean' && !blowoff) && (byId.get(winner)?.doBusiness ?? 0) >= 40;
    if (swapOk) winner = loser;
    else finish = 'dq';
  }
  if (given.plannedWinner && pair.includes(given.plannedWinner)) winner = given.plannedWinner;
  if (given.finish) finish = given.finish;
  const base = Math.round(tOpt(label));
  const planned = card.kind === 'loop' ? base : base + 5 + (blowoff && label === 'main' ? 3 : 0);
  const stamina = 10 + (25 * (((x?.est.physicality ?? 50) + (y?.est.physicality ?? 50)) / 2)) / 100;
  return { plannedWinner: winner, finish, blowoff, minutes: given.minutes ?? Math.max(1, Math.min(planned, Math.floor(stamina))) };
}

/** Minutes the card can give its bouts: the show's running time less its promos. */
export function ringMinutes(card: AssistCard, c: Constants): number {
  return showMinutes(card.kind, c) - c.PROMO_MINUTES * card.promos;
}

/**
 * One bout for slot `index`, keeping what the owner set (pairing, winner, finish, minutes, blowoff) and filling the rest.
 * Its length is fitted to the time left after the other slots' booked lengths, keeping SQUEEZE_MINUTES for each slot
 * still open. Null if fewer than two wrestlers are free.
 */
export function suggestBout(card: AssistCard, slots: readonly (BoutPlan | null)[], index: number, c: Constants): BoutPlan | null {
  const given = slots[index] ?? {};
  const free = new Set(card.view.roster.map((r) => r.id).filter((id) => !taken(slots, index).has(id)));
  const pair = given.wrestlers ?? pickPair(card, free, c);
  if (!pair) return null;
  const d = details(card, pair, index, slots.length, given, c);
  const others = slots.reduce((a, s, k) => a + (k !== index && s?.minutes ? s.minutes : 0), 0);
  const open = slots.filter((s, k) => k !== index && !s?.minutes).length;
  const room = ringMinutes(card, c) - others - open * SQUEEZE_MINUTES;
  const minutes = given.minutes ?? Math.max(1, Math.min(d.minutes, room));
  return { wrestlers: pair, ...d, minutes };
}

export type CardFix =
  | { readonly kind: 'shorten'; readonly index: number; readonly to: number }
  | { readonly kind: 'size'; readonly size: number };

export interface Completion {
  /** The card top-down (index 0 the main event), every slot filled; shorter than asked when wrestlers ran out. */
  readonly slots: readonly BoutPlan[];
  /** Why the card can't be completed as asked; empty when it can. */
  readonly problems: readonly string[];
  /** Specific ways forward for the owner. */
  readonly fixes: readonly CardFix[];
}

/**
 * Completes a card around the locked bouts: open slots get the booker's pairing; slots with a pairing keep it and get
 * the missing details; then the booker fits the time by shortening the bouts he chose (never a locked one or a length
 * the owner set), down to SQUEEZE_MINUTES each. If it still doesn't fit, or wrestlers run out below MIN_CARD_MATCHES,
 * the problems say so and the fixes say what would work.
 */
export function completeCard(card: AssistCard, slots: readonly (BoutPlan | null)[], c: Constants): Completion {
  const size = slots.length;
  const work: Array<BoutPlan | null> = [...slots];
  const problems: string[] = [];
  const fixes: CardFix[] = [];
  // Pairings, top-down.
  for (let k = 0; k < size; k++) {
    const s = work[k];
    if (s?.locked) continue;
    if (!s?.wrestlers) {
      const free = new Set(card.view.roster.map((r) => r.id).filter((id) => !taken(work, k).has(id)));
      const pair = pickPair(card, free, c);
      work[k] = pair ? { ...(s ?? {}), wrestlers: pair } : null;
    }
  }
  const filled = work.map((s, k) => ({ s, k })).filter((x): x is { s: BoutPlan; k: number } => x.s !== null);
  const n = filled.length;
  if (n < size) {
    problems.push(`Only ${n} bout${n === 1 ? '' : 's'} can be filled from the wrestlers not already on this card${n < c.MIN_CARD_MATCHES ? `; a card needs at least ${c.MIN_CARD_MATCHES}` : ''}.`);
    if (n >= c.MIN_CARD_MATCHES) fixes.push({ kind: 'size', size: n });
  }
  // Details, on the card as it now stands (slots renumbered top-down).
  const out: BoutPlan[] = filled.map(({ s }, i) => (s.locked ? s : { ...s, ...details(card, s.wrestlers!, i, n, s, c) }));
  // Fit the time: shorten the booker's own lengths (not locked, not set by the owner), longest first, to SQUEEZE_MINUTES.
  const room = ringMinutes(card, c);
  const flexible = new Set(filled.map(({ s }, i) => (!s.locked && s.minutes === undefined ? i : -1)).filter((i) => i >= 0));
  let total = out.reduce((a, s) => a + (s.minutes ?? 0), 0);
  while (total > room) {
    const i = [...flexible].filter((k) => (out[k]!.minutes ?? 0) > SQUEEZE_MINUTES).sort((p, q) => (out[q]!.minutes ?? 0) - (out[p]!.minutes ?? 0) || q - p)[0];
    if (i === undefined) break;
    out[i] = { ...out[i]!, minutes: (out[i]!.minutes ?? 0) - 1 };
    total--;
  }
  if (total > room) {
    const over = total - room;
    const fixed = out.map((s, i) => ({ s, i })).filter(({ i }) => !flexible.has(i));
    problems.push(`The card runs ${total} of ${room} minutes for bouts${card.promos ? ` (after ${card.promos} promo${card.promos === 1 ? '' : 's'})` : ''}, even with the booker's bouts cut to ${SQUEEZE_MINUTES}. Cut ${over} minute${over === 1 ? '' : 's'}.`);
    const longest = fixed.sort((p, q) => (q.s.minutes ?? 0) - (p.s.minutes ?? 0))[0];
    if (longest && (longest.s.minutes ?? 0) - over >= SQUEEZE_MINUTES) fixes.push({ kind: 'shorten', index: longest.i, to: (longest.s.minutes ?? 0) - over });
    for (let m = n - 1; m >= c.MIN_CARD_MATCHES; m--) {
      const keep = out.slice(0, m);
      const need = keep.reduce((a, s, i) => a + (flexible.has(i) ? SQUEEZE_MINUTES : s.minutes ?? 0), 0);
      if (need <= room) { fixes.push({ kind: 'size', size: m }); break; }
    }
  }
  return { slots: out, problems, fixes };
}

/** A built card's bouts in the engine's order (opener first), with IDs `${cardId}-<n>` from the opener up. */
export function boutsToMatches(cardId: string, slots: readonly BoutPlan[]): MatchBooking[] {
  return [...slots].reverse().map((s, k) => ({
    id: `${cardId}-${k + 1}`, wrestlers: [s.wrestlers![0], s.wrestlers![1]] as [string, string], plannedWinner: s.plannedWinner ?? s.wrestlers![0],
    finish: s.finish ?? 'clean', minutes: s.minutes ?? SQUEEZE_MINUTES, ...(s.blowoff ? { blowoff: true } : {}),
  }));
}

/** The card's promos that still have both their speaker and target on it. */
export function keptSegments(segments: readonly SegmentBooking[] | undefined, slots: readonly BoutPlan[]): SegmentBooking[] {
  const on = new Set(slots.flatMap((s) => s.wrestlers ?? []));
  return (segments ?? []).filter((x) => on.has(x.wrestlerId) && (x.targetId === undefined || on.has(x.targetId)));
}

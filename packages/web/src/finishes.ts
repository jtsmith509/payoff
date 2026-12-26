/**
 * The card builder's finishes (D207): the Stipulation step's options, the finish table's draw row and fall score, a
 * draw's time limits, and how the owner's choices keep each other legal. Pure: each pick returns the slot as it now
 * stands and, when another choice had to give way, a note saying which. Without the rules nothing new is offered.
 */
import {
  DRAW_MIN_MINUTES, STIPULATION_RULES, STIPULATIONS, drawLimits, showMinutes, SQUEEZE_MINUTES,
  type BoutPlan, type Card, type CardKind, type FallScore, type FinishRules, type FinishType, type MatchBooking, type StipulationKind,
} from '@payoff/engine';
import type { Constants } from '@payoff/constants';

export interface StipOption {
  /** null: no stipulation. */
  readonly kind: StipulationKind | null;
  readonly enabled: boolean;
  /** Why it can't be picked, in a few words. */
  readonly why?: string;
}

export interface FinishOption {
  readonly finish: FinishType;
  /** A falls bout's score with this finish. */
  readonly falls?: FallScore;
  readonly enabled: boolean;
  readonly why?: string;
}

/** A pick and, when it changed another choice, the note that says so. */
export interface Picked {
  readonly slot: BoutPlan;
  readonly note?: string;
}

const BASE_FINISHES: readonly FinishType[] = ['clean', 'dirty', 'dq'];

/** A draw's time limits on this card (D207): 20 or 30 minutes, 45 or 60 more on a big show or the Classic. */
export const drawMinutes = (kind: CardKind): number[] => [...drawLimits(kind)];

/** A falls bout's score for a finish: 1–1 for a draw; a winner keeps a 2–0 already chosen, else 2–1. */
const scoreFor = (finish: FinishType, current: FallScore | undefined): FallScore => (finish === 'draw' ? '1-1' : current === '2-0' ? '2-0' : '2-1');

/** Why a stipulation turns a finish away, or null. */
function finishBar(stip: StipulationKind | null | undefined, finish: FinishType): string | null {
  if (!stip || STIPULATION_RULES[stip].finishes.includes(finish)) return null;
  if (finish === 'dq') return stip === 'cage' ? 'no disqualification in a cage' : stip === 'nodq' ? 'no disqualification in this match' : 'loser leaves town needs a winner';
  return 'loser leaves town needs a winner';
}

/** The Stipulation step's options: none first, then each stipulation, closed (with why) where it can't go. */
export function stipOptions(kind: CardKind, slot: BoutPlan, rules: FinishRules | undefined): StipOption[] {
  if (!rules) return [];
  const owned = slot.minutesBy === 'owner' && slot.minutes !== undefined && Number.isFinite(slot.minutes);
  return [{ kind: null, enabled: true }, ...STIPULATIONS.map((k): StipOption => {
    const r = STIPULATION_RULES[k];
    if (k !== 'falls' && kind === 'loop') return { kind: k, enabled: false, why: 'big shows only' };
    if (r.blowoffOnly && !slot.blowoff) return { kind: k, enabled: false, why: 'a feud\'s blowoff only' };
    if (owned && slot.minutes! < r.minMinutes) return { kind: k, enabled: false, why: `needs ${r.minMinutes} minutes` };
    if (k === 'llt' && slot.finish === 'draw' && slot.blowoff) return { kind: k, enabled: false, why: 'a blowoff needs a winner' };
    return { kind: k, enabled: true };
  })];
}

const RULE_WORDS: Readonly<Record<StipulationKind, string>> = { falls: 'two out of three falls', nodq: 'no disqualification rule', cage: 'steel cage', llt: 'loser leaves town rule' };

/**
 * A planned finish written onto a booked bout (I446): the plan's finish stands. A stipulation that turns it away comes
 * off, named in `off`, as does one only a blowoff carries when the bout no longer ends the feud. A falls bout keeps a
 * score that fits.
 */
export function planFits(m: Pick<MatchBooking, 'stip' | 'falls'>, finish: FinishType, ends: boolean): { stip?: StipulationKind; falls?: FallScore; off?: string } {
  if (!m.stip) return {};
  if (finishBar(m.stip, finish) || (STIPULATION_RULES[m.stip].blowoffOnly && !ends)) return { off: RULE_WORDS[m.stip] };
  return m.stip === 'falls' ? { stip: 'falls', falls: scoreFor(finish, m.falls === '1-1' ? undefined : m.falls) } : { stip: m.stip };
}

/** The call's line when the player's plan took the booker's stipulation off, or null. */
export function planStipNote(m: MatchBooking, finish: FinishType, booker: string): string | null {
  const { off } = planFits(m, finish, m.blowoff === true);
  return off ? `Your plan ends this one ${finish === 'dq' ? 'by disqualification' : 'in a draw'}, so ${booker}'s ${off} is off.` : null;
}

/**
 * The guided main event's slot (K2; the mobile playtest, High 02): the booker's pairing with his format as he proposed it,
 * the stipulation, its fall score and the length, and the winner and finish left to the player. A stipulation left unset
 * was asked of the booker again for the bare pairing, so his two-out-of-three falls could turn into a plain match, and his
 * plain match into two out of three falls (I542): a plain match is kept as one.
 */
export function guideSlot(m: MatchBooking): BoutPlan {
  return { wrestlers: [m.wrestlers[0], m.wrestlers[1]], minutes: m.minutes, minutesBy: 'booker',
    // A fall apiece belongs to his draw, which isn't carried: the score follows the player's finish (pickFinish).
    ...(m.stip ? { stip: m.stip, ...(m.falls && m.falls !== '1-1' ? { falls: m.falls } : {}) } : { stip: null }) };
}

/**
 * The kind and length of the booker's own pick among his pitches (I542): what he called with that winner and finish. Two out
 * of three falls runs longer than the bare pitch, and choosing the pitch without them dropped them. Null for another pitch,
 * and where the player has chosen a different kind.
 */
export function hisPick(his: Pick<BoutPlan, 'plannedWinner' | 'finish' | 'minutes' | 'stip' | 'falls'> | null, pitch: { winner: string; finish: FinishType },
  kind: BoutPlan['stip']): Pick<BoutPlan, 'stip' | 'falls'> & { minutes: number } | null {
  if (!his || his.minutes === undefined || his.plannedWinner !== pitch.winner || his.finish !== pitch.finish) return null;
  if (kind !== undefined && kind !== (his.stip ?? null)) return null;
  return { minutes: his.minutes, ...(his.stip ? { stip: his.stip } : {}), ...(his.stip && his.falls ? { falls: his.falls } : {}) };
}

/**
 * The call's slot (BACKLOG 78): the booker's main event as the guided slot keeps it, with his planned blowoff marked his,
 * and, when the main event is the player's own plan, its winner and finish already chosen. The plan's finish takes off a
 * stipulation that bars it, and a planned draw the blowoff, so the call always opens on a match that can run (I446).
 */
export function callSlot(m: MatchBooking, plan: { winner: string; finish: FinishType } | null, keep = false): BoutPlan {
  const his = guideSlot(m);
  // A later payoff is the same choice as Keep it going, including lifting a loser-leaves-town rule.
  const ends = !m.blowoff ? {} : keep ? { blowoff: false, blowoffBy: 'owner' as const }
    : plan?.finish !== 'draw' ? { blowoff: true, blowoffBy: 'booker' as const } : {};
  if (!plan) return { ...(keep && m.stip === 'llt' ? noStip(his) : his), ...ends };
  const { stip, falls } = planFits(m, plan.finish, ends.blowoff === true);
  return { ...(m.stip && !stip ? noStip(his) : his), ...(falls ? { falls } : {}), ...ends, plannedWinner: plan.winner, finish: plan.finish };
}

/**
 * The call written onto the booker's card: his main event takes the player's winner, finish, fall score, blowoff and
 * length. Only automatic bouts can make room. Check callShortfall first. The main event keeps the original key order
 * so accepting the booker's exact call still counts as his card (BACKLOG 79).
 */
export function applyCall(card: Card, slot: BoutPlan, c?: Constants, locked = new Set<string>()): Card {
  const main = card.matches.at(-1);
  if (!main) return card;
  // A call left on another pair would write its winner onto this main event, an illegal card (the 0.66.0 playtest
  // (proposal A)). Lock refuses it first; this is the backstop.
  if (slot.wrestlers && !keepCall(slot, main)) throw new Error('The call is not on the main event');
  const finish = slot.finish ?? main.finish;
  const minutes = Math.max(slot.minutes ?? main.minutes, finish === 'draw' ? DRAW_MIN_MINUTES : 0);
  // The slot's stipulation when it has one or dropped his (null: Keep it going on a loser-leaves-town blowoff), else his.
  const stip = slot.stip === undefined ? main.stip : slot.stip;
  const next: { -readonly [K in keyof MatchBooking]: MatchBooking[K] } = { ...main, plannedWinner: slot.plannedWinner ?? main.plannedWinner, finish, minutes };
  if (stip) next.stip = stip; else delete next.stip;
  if (stip && slot.falls) next.falls = slot.falls; else delete next.falls;
  if (slot.blowoff) next.blowoff = true; else delete next.blowoff;
  const matches = [...card.matches.slice(0, -1), next];
  if (!c) return { ...card, matches };
  // Give the caller the full time promised. Underneath, shorten only automatic
  // bouts. Draws move between legal limits, never one minute at a time.
  const room = showMinutes(card.kind, c) - c.PROMO_MINUTES * (card.segments?.length ?? 0);
  // Accepting his original call must preserve an already legal card. Older
  // saves can have shorter openers, and changing those minutes changes ratings.
  if (minutes === main.minutes && finish === main.finish && matches.reduce((sum, m) => sum + m.minutes, 0) <= room) {
    return { ...card, matches };
  }
  const free = matches.slice(0, -1).flatMap((m, i) => locked.has(m.id) ? [] : [i]);
  const floor = (m: MatchBooking) => Math.max(SQUEEZE_MINUTES, minutesFloor(m));
  for (const i of free) {
    const m = matches[i]!;
    if (m.minutes < floor(m)) matches[i] = { ...m, minutes: floor(m) };
  }
  let over = matches.reduce((sum, m) => sum + m.minutes, 0) - room;
  while (over > 0) {
    const i = free.filter(k => matches[k]!.minutes > floor(matches[k]!))
      .sort((a, b) => matches[b]!.minutes - matches[a]!.minutes)[0];
    if (i === undefined) break;
    const m = matches[i]!;
    const shorter = m.finish === 'draw' ? drawLimits(card.kind).findLast(n => n < m.minutes && n >= floor(m)) : m.minutes - 1;
    if (shorter === undefined) break;
    matches[i] = { ...m, minutes: shorter };
    over -= m.minutes - shorter;
  }
  return { ...card, matches };
}

/** Check the same fit before enabling Lock. */
export function callShortfall(card: Card, slot: BoutPlan, c: Constants, locked = new Set<string>()): number {
  const out = applyCall(card, slot, c, locked);
  const used = out.matches.reduce((sum, m) => sum + m.minutes, c.PROMO_MINUTES * (out.segments?.length ?? 0));
  return Math.max(0, used - showMinutes(card.kind, c));
}

/** A pick on the call still stands when the main event's pairing is the same, either way round. */
export function keepCall(prev: Pick<BoutPlan, 'wrestlers'>, main: MatchBooking): boolean {
  const w = prev.wrestlers;
  return !!w && ((w[0] === main.wrestlers[0] && w[1] === main.wrestlers[1]) || (w[0] === main.wrestlers[1] && w[1] === main.wrestlers[0]));
}

/** The finish table's rows: clean, dirty, DQ, and under the rules a time-limit draw; a falls bout's rows carry its score. */
export function finishOptions(slot: BoutPlan, rules: FinishRules | undefined): FinishOption[] {
  const finishes: readonly FinishType[] = rules ? [...BASE_FINISHES, 'draw'] : BASE_FINISHES;
  return finishes.map((f): FinishOption => {
    const falls = rules && slot.stip === 'falls' ? { falls: scoreFor(f, slot.falls) } : {};
    const bar = rules ? finishBar(slot.stip, f) : null;
    if (bar) return { finish: f, ...falls, enabled: false, why: bar };
    if (f === 'draw' && slot.blowoff) return { finish: f, ...falls, enabled: false, why: 'a blowoff needs a winner' };
    return { finish: f, ...falls, enabled: true };
  });
}

/** Without its stipulation and score: the owner's "none". */
const noStip = (s: BoutPlan): BoutPlan => {
  const { falls: _f, ...rest } = s;
  return { ...rest, stip: null };
};

/**
 * The owner's length. Below a stipulation's floor the stipulation goes; below a draw's time limit the draw goes (the
 * booker's call again); each with a note.
 */
export function pickMinutes(slot: BoutPlan, minutes: number): Picked {
  let s: BoutPlan = { ...slot, minutes, minutesBy: 'owner' };
  const notes: string[] = [];
  if (s.stip && Number.isFinite(minutes) && minutes < STIPULATION_RULES[s.stip].minMinutes) {
    notes.push(`${STIPULATION_RULES[s.stip].name} needs ${STIPULATION_RULES[s.stip].minMinutes} minutes, so it's off.`);
    s = noStip(s);
  }
  if (s.finish === 'draw' && Number.isFinite(minutes) && minutes < DRAW_MIN_MINUTES) {
    notes.push(`A time-limit draw needs ${DRAW_MIN_MINUTES} minutes, so the finish is open again.`);
    const { finish: _f, falls: _s, ...rest } = s;
    s = rest;
  }
  return notes.length ? { slot: s, note: notes.join(' ') } : { slot: s };
}

/**
 * What a step's booker's call is asked with (BACKLOG 77): the owner's choices before it. The Winner and Finish steps
 * compare against the bare pairing; the Stipulation step against the owner's winner, finish and blowoff (the booker
 * makes no finishes call over the owner's finish, D207); the Time step against those and the owner's stipulation. So a
 * length marked his call is one he'd book with the finish the owner chose, never a falls length that finish ruled out.
 */
export function askFor(step: 'pairing' | 'stip' | 'minutes', s: BoutPlan): BoutPlan {
  const out: BoutPlan = { wrestlers: s.wrestlers! };
  if (step === 'pairing') return out;
  return {
    ...out,
    ...(s.plannedWinner ? { plannedWinner: s.plannedWinner } : {}),
    ...(s.finish ? { finish: s.finish } : {}),
    ...(s.blowoffBy === 'owner' && s.blowoff !== undefined ? { blowoff: s.blowoff, blowoffBy: 'owner' as const } : {}),
    ...(step === 'minutes' && s.stip !== undefined ? { stip: s.stip, ...(s.falls ? { falls: s.falls } : {}) } : {}),
  };
}

/** The owner's finish: a draw runs to its time limit (at least DRAW_MIN_MINUTES); a falls bout's score follows the finish. */
export function pickFinish(slot: BoutPlan, finish: FinishType): BoutPlan {
  let s: BoutPlan = { ...slot, finish };
  if (finish === 'draw' && !(Number.isFinite(s.minutes) && s.minutes! >= DRAW_MIN_MINUTES)) s = { ...s, minutes: DRAW_MIN_MINUTES, minutesBy: 'owner' };
  if (s.stip === 'falls') s = { ...s, falls: scoreFor(finish, slot.falls === '1-1' ? undefined : slot.falls) };
  return s;
}

/** A falls bout won: 2–1, or 2–0 in straight falls. */
export function pickFalls(slot: BoutPlan, falls: '2-1' | '2-0'): BoutPlan {
  return slot.stip === 'falls' && slot.finish !== 'draw' ? { ...slot, falls } : slot;
}

/**
 * The owner's stipulation (null: none). Falls lengthens a shorter bout to its 20 minutes and scores it; a finish the
 * stipulation turns away becomes one it allows (a DQ goes dirty, a draw goes clean), with a note.
 */
export function pickStip(slot: BoutPlan, stip: StipulationKind | null): Picked {
  if (stip === null) return { slot: noStip(slot) };
  const r = STIPULATION_RULES[stip];
  const { falls: _f, ...rest } = slot;
  let s: BoutPlan = { ...rest, stip };
  let note: string | undefined;
  if (s.finish && !r.finishes.includes(s.finish)) {
    const to: FinishType = s.finish === 'dq' ? 'dirty' : 'clean';
    note = s.finish === 'dq'
      ? `There's no disqualification in ${stip === 'cage' ? 'a steel cage' : stip === 'nodq' ? 'a no-DQ match' : 'loser leaves town'}: the finish is now dirty.`
      : `${r.name} needs a winner: the finish is now clean.`;
    s = { ...s, finish: to };
  }
  if (!(Number.isFinite(s.minutes) && s.minutes! >= r.minMinutes) && r.minMinutes > 1) s = { ...s, minutes: Math.max(r.minMinutes, s.minutes ?? 0), minutesBy: slot.minutesBy ?? 'booker' };
  if (stip === 'falls') s = { ...s, falls: scoreFor(s.finish ?? 'clean', slot.falls === '1-1' ? undefined : slot.falls) };
  return note ? { slot: s, note } : { slot: s };
}

type Bout = { readonly blowoff?: boolean; readonly stip?: StipulationKind | null; readonly falls?: FallScore; readonly finish?: FinishType; readonly minutes?: number };

/**
 * A bout that no longer ends its feud (kept going, or a wrestler swapped out): the blowoff is off, `false` when the
 * owner said so, and a stipulation only a blowoff carries (loser leaves town) goes with it, as the engine does.
 */
export function notBlowoff<T extends Bout>(m: T, mark?: false): T {
  const { blowoff: _b, ...rest } = m;
  let out = rest as T;
  if (out.stip && STIPULATION_RULES[out.stip].blowoffOnly) { const { stip: _s, falls: _f, ...plain } = out; out = plain as T; }
  return mark === false ? { ...out, blowoff: false } : out;
}

/** The fewest minutes a bout can be booked for: a stipulation's floor, and a draw's time limit. */
export const minutesFloor = (m: Bout): number =>
  Math.max(1, m.stip ? STIPULATION_RULES[m.stip].minMinutes : 1, m.finish === 'draw' ? DRAW_MIN_MINUTES : 1);

/** A bout marked the blowoff: a feud needs a winner, so a draw becomes a clean win (a falls bout's score 2–1). */
export function asBlowoff<T extends Bout>(m: T): T {
  const won = m.finish === 'draw' ? { ...m, finish: 'clean' as const, ...(m.stip === 'falls' ? { falls: '2-1' as const } : {}) } : m;
  return { ...won, blowoff: true };
}

/**
 * Stipulations and time-limit draws (D150). Pure rules, applied by the tick, the resolver, the draw and the heat:
 *  - a time-limit draw is a finish, booked at DRAW_MIN_MINUTES or more on any card: nobody wins, so no Star Power
 *    changes hands and there's no win bonus; it can't be a blowoff; in a running feud it builds heat faster than any
 *    other finish; a champion keeps his belt;
 *  - a stipulation (two out of three falls, no disqualification, the steel cage, loser leaves town) is booked only at a
 *    big show or the tentpole. Each narrows the finishes, lifts the stars and the match's draw, and may raise the injury
 *    chance and how much of a feud a blowoff cashes in;
 *  - the lifts to the stars and the draw fade when the same stipulation ran recently, recovering over its own weeks;
 *  - loser leaves town is a feud's blowoff: the loser must lose clean or dirty, and is away LLT_AWAY_WEEKS. He comes
 *    back with a draw lift and a heat head start that fade over RETURN_WEEKS;
 *  - a substitute drops the stipulation, as he drops the blowoff (D114).
 * Its numbers live here, not in the constants, so runs without stipulations or draws keep their constants hash, as the
 * title's do (D138). Every number is a starting point for the season harness (D150).
 *
 * The finishes rules (D207), when a world has them:
 *  - two out of three falls is booked on any card, with a fall score: 2–1, 2–0 (straight falls) or 1–1 (a draw on time);
 *  - a straight-falls sweep rates lower (SWEEP_STARS) and transfers more Star Power (SWEEP_TRANSFER);
 *  - falls doesn't fade: its stars lift is whole every time, its lift to the draw is a big show's only, faded by the
 *    big-show uses alone;
 *  - a falls match or a draw is paced: the stamina it needs is PACED_STAMINA times a single fall's, and minutes past
 *    the pair's range don't count against it.
 */
import { clamp } from '../core/numeric';
import type { CardKind, FallScore, FinishType, MatchBooking, StipulationKind } from '../model/types';
import type { FinishRules, World } from '../model/world';

export type { StipulationKind } from '../model/types';

/** A draw needs a long match: the time limit runs out (D150). */
export const DRAW_MIN_MINUTES = 20;
/** In a running feud a draw builds heat faster than any other finish: the crowd wants the rematch. */
export const DRAW_HEAT_BUILD = 1.25;

/** A draw's time limits (D207): 20 or 30 minutes on any card, 45 or 60 on a big show or the tentpole. */
const DRAW_LIMITS_ANY: readonly number[] = Object.freeze([20, 30]);
const DRAW_LIMITS_BIG: readonly number[] = Object.freeze([20, 30, 45, 60]);
export const drawLimits = (kind: CardKind): readonly number[] => (kind === 'loop' ? DRAW_LIMITS_ANY : DRAW_LIMITS_BIG);

/** A straight-falls sweep (D207): the winner takes this many times the Star Power of a 2–1 win. */
export const SWEEP_TRANSFER = 1.25;
/** A straight-falls sweep's stars multiplier, in place of the falls lift: a one-sided match. */
export const SWEEP_STARS = 0.97;
/** A paced match (a falls match or a draw under the finishes rules) needs this many times a single fall's stamina. */
export const PACED_STAMINA = 2;

export const FALL_SCORES: readonly FallScore[] = Object.freeze(['2-1', '2-0', '1-1'] as const);
export const isFallScore = (x: unknown): x is FallScore => typeof x === 'string' && (FALL_SCORES as readonly string[]).includes(x);

/** A falls match's score: the booked one, else 2–1, or 1–1 for a draw; null when it isn't a falls match. */
export function fallScoreOf(m: Pick<MatchBooking, 'stip' | 'finish' | 'falls'>): FallScore | null {
  if (m.stip !== 'falls') return null;
  return m.falls ?? (m.finish === 'draw' ? '1-1' : '2-1');
}

/** A paced match (D207): a falls match or a time-limit draw, under the finishes rules only. */
export const pacedMatch = (m: Pick<MatchBooking, 'stip' | 'finish'>, rules: FinishRules | undefined): boolean => rules !== undefined && (m.stip === 'falls' || m.finish === 'draw');

/** The Star Power transfer multiplier of a falls score: a sweep takes more. */
export const fallsTransfer = (falls: FallScore | undefined): number => (falls === '2-0' ? SWEEP_TRANSFER : 1);

/** FNV-1a over a string, to 0–1: the first fall and the booker's finishes habits (D207) are keyed by text, so they draw from no stream. */
export function unitHash(key: string): number {
  let h = 0x811c9dc5;
  for (let k = 0; k < key.length; k++) {
    h ^= key.charCodeAt(k);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h / 0x100000000;
}

/**
 * Who took the first fall (D207), for the words only: the winner in straight falls; in a 2–1 or a fall apiece, either
 * man, keyed by the bout and the week. Null without a fall score.
 */
export function firstFallOf(boutId: string, week: number, m: Pick<MatchBooking, 'wrestlers' | 'plannedWinner' | 'stip' | 'finish' | 'falls'>): string | null {
  const score = fallScoreOf(m);
  if (score === null) return null;
  if (score === '2-0') return m.plannedWinner;
  const loser = m.wrestlers[0] === m.plannedWinner ? m.wrestlers[1] : m.wrestlers[0];
  return unitHash(`${boutId}/${week}`) < 0.5 ? m.plannedWinner : loser;
}

/** A world under the finishes rules (D207). */
export function withFinishes<T extends Pick<World, 'finishes'>>(world: T): T {
  return Object.freeze({ ...world, finishes: Object.freeze({ version: 1 as const }) });
}

/** Weeks away after losing a loser-leaves-town match. */
export const LLT_AWAY_WEEKS = 12;
/** A loser-leaves-town loss matters more to the loser: his refusal stakes are multiplied by this. */
export const LLT_STAKES_MULT = 1.5;
/** The return fades over this many weeks after he comes back. */
export const RETURN_WEEKS = 6;
/** The return's lift to his matches' draw, at full strength. */
export const RETURN_APPEAL = 0.25;
/** The return's head start to his pairs' heat buildup, at full strength. */
export const RETURN_HEAT = 0.5;

export interface StipulationRule {
  readonly kind: StipulationKind;
  /** How the page and the newspaper bill it. */
  readonly name: string;
  readonly billing: string;
  /** The finishes it allows. */
  readonly finishes: readonly FinishType[];
  /** The shortest booking it allows, in minutes. */
  readonly minMinutes: number;
  /** Booked only as a running feud's blowoff. */
  readonly blowoffOnly: boolean;
  /** Stars multiplier, fresh. */
  readonly stars: number;
  /** Lift to the match's appeal, fresh (0.1 = +10%). */
  readonly appeal: number;
  /** Injury chance multiplier for both wrestlers. */
  readonly injury: number;
  /** As a blowoff, its heat spend is multiplied by this (capped at all of it). */
  readonly reset: number;
  /** Weeks for its freshness to recover fully after it runs. */
  readonly freshWeeks: number;
}

const rule = (r: StipulationRule): StipulationRule => Object.freeze(r);

export const STIPULATION_RULES: Readonly<Record<StipulationKind, StipulationRule>> = Object.freeze({
  falls: rule({ kind: 'falls', name: 'Two out of three falls', billing: '2 OUT OF 3 FALLS', finishes: ['clean', 'dirty', 'dq', 'draw'], minMinutes: 20, blowoffOnly: false, stars: 1.04, appeal: 0.10, injury: 1, reset: 1, freshWeeks: 8 }),
  nodq: rule({ kind: 'nodq', name: 'No disqualification', billing: 'NO DISQUALIFICATION', finishes: ['clean', 'dirty', 'draw'], minMinutes: 1, blowoffOnly: false, stars: 1.06, appeal: 0.12, injury: 1.5, reset: 1.15, freshWeeks: 12 }),
  cage: rule({ kind: 'cage', name: 'Steel cage', billing: 'STEEL CAGE', finishes: ['clean', 'dirty', 'draw'], minMinutes: 1, blowoffOnly: false, stars: 1.08, appeal: 0.25, injury: 1.5, reset: 1.3, freshWeeks: 20 }),
  llt: rule({ kind: 'llt', name: 'Loser leaves town', billing: 'LOSER LEAVES TOWN', finishes: ['clean', 'dirty'], minMinutes: 1, blowoffOnly: true, stars: 1, appeal: 0.30, injury: 1, reset: Infinity, freshWeeks: 16 }),
});

export const STIPULATIONS: readonly StipulationKind[] = Object.freeze(['falls', 'nodq', 'cage', 'llt'] as const);

export const isStipulation = (x: unknown): x is StipulationKind => typeof x === 'string' && (STIPULATIONS as readonly string[]).includes(x);

/** The rule for a booking's stipulation, or null without one. */
export const stipOf = (m: Pick<MatchBooking, 'stip'>): StipulationRule | null => (m.stip ? STIPULATION_RULES[m.stip] : null);

/** The week each stipulation last ran in the territory (D150). */
export type StipulationLastRun = Readonly<Partial<Record<StipulationKind, number>>>;

/** How fresh a stipulation is in week `week`: 0 the week after it ran, recovering linearly to 1 over its weeks; never run: 1. */
export function stipFreshness(kind: StipulationKind, week: number, lastRun: StipulationLastRun | undefined): number {
  const last = lastRun?.[kind];
  if (last === undefined) return 1;
  return clamp((week - last - 1) / STIPULATION_RULES[kind].freshWeeks, 0, 1);
}

/** Every stipulation's freshness in week `week`. */
export function freshnessTable(week: number, lastRun: StipulationLastRun | undefined): Readonly<Record<StipulationKind, number>> {
  return Object.freeze(Object.fromEntries(STIPULATIONS.map((k) => [k, stipFreshness(k, week, lastRun)])) as Record<StipulationKind, number>);
}

const freshOf = (kind: StipulationKind, fresh: Readonly<Partial<Record<StipulationKind, number>>> | undefined): number => fresh?.[kind] ?? 1;

/**
 * The stars multiplier of a booking, scaled by freshness: 1 without a stipulation. A straight-falls sweep is
 * SWEEP_STARS; under the finishes rules falls doesn't fade (D207).
 */
export function stipStarsMult(m: Pick<MatchBooking, 'stip'> & Partial<Pick<MatchBooking, 'falls'>>, fresh?: Readonly<Partial<Record<StipulationKind, number>>>, rules?: FinishRules): number {
  const r = stipOf(m);
  if (!r) return 1;
  if (r.kind === 'falls' && m.falls === '2-0') return SWEEP_STARS;
  return 1 + (r.stars - 1) * (r.kind === 'falls' && rules ? 1 : freshOf(r.kind, fresh));
}

/**
 * The appeal multiplier of a booking, scaled by freshness: 1 without a stipulation. Under the finishes rules falls lifts
 * a big show's draw only (D207): on the loop it's the ordinary format.
 */
export function stipAppealMult(m: Pick<MatchBooking, 'stip'>, fresh?: Readonly<Partial<Record<StipulationKind, number>>>, rules?: FinishRules, kind?: CardKind): number {
  const r = stipOf(m);
  if (!r) return 1;
  if (r.kind === 'falls' && rules && kind === 'loop') return 1;
  return 1 + r.appeal * freshOf(r.kind, fresh);
}

/** The injury chance multiplier of a booking (not faded: the cage hurts however often it runs). */
export const stipInjuryMult = (m: Pick<MatchBooking, 'stip'>): number => stipOf(m)?.injury ?? 1;

/** A blowoff's heat spend after its stipulation: multiplied by its reset, capped at all of it; a spend of nothing (a no contest) stays nothing. */
export const stipReset = (reset: number, stip: StipulationKind | undefined): number => (stip && reset > 0 ? Math.min(1, reset * STIPULATION_RULES[stip].reset) : reset);

/** How much of a returning wrestler's lift is left in week `week` (1 the week he's back, fading to 0 over RETURN_WEEKS). */
export function returnFade(returnedWeek: number | undefined, week: number): number {
  if (returnedWeek === undefined) return 0;
  return clamp(1 - (week - returnedWeek) / RETURN_WEEKS, 0, 1);
}

/** Refusal stakes after the stipulation: loser leaves town × LLT_STAKES_MULT. */
export const stipStakes = (stakes: number, m: Pick<MatchBooking, 'stip'>): number => (m.stip === 'llt' ? stakes * LLT_STAKES_MULT : stakes);

/**
 * What's wrong with a booking's stipulation, fall score and draw finish (empty: nothing). `champion` is the title's
 * holder, so a champion can't lose town without the title on the line. Under the finishes rules (D207) falls is booked
 * on any card.
 */
export function stipulationProblems(m: MatchBooking, kind: CardKind, champion: string | null = null, rules?: FinishRules): string[] {
  const p: string[] = [];
  if (m.finish === 'draw') {
    if (m.minutes < DRAW_MIN_MINUTES) p.push(`${m.id}: a time-limit draw needs at least ${DRAW_MIN_MINUTES} minutes, not ${m.minutes}`);
    if (m.blowoff) p.push(`${m.id}: a draw can't blow off a feud; the feud needs a winner`);
  }
  if (m.falls !== undefined) {
    if (m.stip !== 'falls') p.push(`${m.id}: a fall score needs a two-out-of-three-falls match`);
    else if (m.falls === '1-1' && m.finish !== 'draw') p.push(`${m.id}: a fall apiece is a draw; book it a draw or give the winner two falls`);
    else if (m.falls !== '1-1' && m.finish === 'draw') p.push(`${m.id}: a draw is a fall apiece, not ${m.falls}`);
  }
  const r = stipOf(m);
  if (!r) return p;
  if (kind === 'loop' && !(r.kind === 'falls' && rules)) p.push(`${m.id}: a ${r.name.toLowerCase()} match belongs on a big show, not the loop`);
  if (!r.finishes.includes(m.finish)) p.push(`${m.id}: a ${r.name.toLowerCase()} match can't end ${finishWords(m.finish)}`);
  if (m.minutes < r.minMinutes) p.push(`${m.id}: a ${r.name.toLowerCase()} match needs at least ${r.minMinutes} minutes, not ${m.minutes}`);
  if (r.blowoffOnly && !m.blowoff) p.push(`${m.id}: ${r.name.toLowerCase()} is a feud's blowoff; mark it the blowoff`);
  if (m.stip === 'llt' && champion !== null && m.wrestlers.includes(champion) && !m.title) p.push(`${m.id}: the champion can't leave town with the belt; put the championship on the line`);
  return p;
}

const finishWords = (f: FinishType): string => (f === 'dq' ? 'in a disqualification' : f === 'draw' ? 'in a draw' : f === 'clean' ? 'clean' : 'dirty');

/** A booking without its stipulation (a substitute, or a changed finish it doesn't allow). */
export function withoutStip(m: MatchBooking): MatchBooking {
  if (m.stip === undefined && m.falls === undefined) return m;
  const { stip: _s, falls: _f, ...rest } = m;
  return rest;
}

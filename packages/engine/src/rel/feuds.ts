/**
 * The feud rules (D209, docs/superpowers/specs/2026-12-11-feuds-table-design.md): a feud is a storyline, not a pairing.
 * It exists when it's declared (by the owner, or by the booker as one of his programs) or when it grows: a pair with no
 * feud works together and its heat crosses FEUD_GROW_HEAT. A pair that works together without a feud still builds and
 * spends heat as before, with no built weeks, no staleness and no blowoff. A declared feud lapses after FEUD_LAPSE_WEEKS
 * weeks apart in a row (a week either man is suspended or away pauses the count); a grown one fades under the line ×
 * FEUD_FADE. A blowoff or a drop cools the pair for FEUD_COOL_WEEKS: it can't grow a feud and the booker won't declare
 * it, though the owner can.
 *
 * The constants live here, not in constants.json, so the constants hash (and every older world's) holds; `sim feuds`
 * set the growth line (docs/FEUDS-REPORT.md).
 */
import type { Constants } from '@payoff/constants';
import type { Division, FeudEndReason, Relationship, WeekCards } from '../model/types';
import type { World } from '../model/world';
import { sameDivision } from '../sim/card';
import { heatValue, heatWeek, type HeatWeekResult, type PairWeek } from './relationships';
import type { ProgramPremise } from './premise';

/** The heat a pair's week must cross, from below, for a feud to grow (D209): set with `sim feuds` to the old booker's rate, two good matches for a median pair (docs/FEUDS-REPORT.md). */
export const FEUD_GROW_HEAT = 1.2;
/** A grown feud ends when its heat falls under FEUD_GROW_HEAT × this (a little under the line, so it doesn't flicker). */
export const FEUD_FADE = 0.85;
/** Weeks a pair cools down after a blowoff or a drop. */
export const FEUD_COOL_WEEKS = 8;
/** Weeks in a row apart that end a declared feud. */
export const FEUD_LAPSE_WEEKS = 3;

/** The feud rules' version 1 (D209). */
export const withFeuds = (world: World): World => ({ ...world, feuds: { version: 1 } });

/** Whether a pair is cooling down this week: within FEUD_COOL_WEEKS of a blowoff or a drop. */
export function cooling(rel: Pick<Relationship, 'feudEnd'>, week: number): boolean {
  const e = rel.feudEnd;
  return e !== undefined && (e.reason === 'blowoff' || e.reason === 'dropped') && week - e.week < FEUD_COOL_WEEKS;
}

/** What `feudProblems` reads about the world. */
export interface FeudCtx {
  programOf(a: string, b: string): Relationship['program'];
  coolingOf(a: string, b: string): boolean;
  /** Whether a wrestler is in a running feud. */
  feuding(id: string): boolean;
  division(id: string): Division | undefined;
}

const keyOf = (a: string, b: string) => (a < b ? `${a}&${b}` : `${b}&${a}`);

/** What's wrong with the week's feud declarations and drops (D209), as the tick refuses them. */
export function feudProblems(
  feuds: WeekCards['feuds'],
  rules: boolean,
  bouts: readonly { readonly wrestlers: readonly [string, string] }[],
  ctx: FeudCtx,
): string[] {
  if (feuds === undefined) return [];
  if (!rules) return ['this world has no feud rules, so the cards can declare no feud'];
  if (!feuds || typeof feuds !== 'object') return ['feuds must be an object'];
  const out: string[] = [];
  const booked = new Set(bouts.map((m) => keyOf(m.wrestlers[0], m.wrestlers[1])));
  const named = new Set<string>();
  const pair = (x: unknown): x is { a: string; b: string; by: 'owner' | 'booker' } =>
    !!x && typeof x === 'object' && typeof (x as { a?: unknown }).a === 'string' && typeof (x as { b?: unknown }).b === 'string'
    && ((x as { by?: unknown }).by === 'owner' || (x as { by?: unknown }).by === 'booker');
  // A feud dropped on the same cards frees its wrestlers for a new one (one feud each).
  const freed = new Set((feuds.drop ?? []).filter((d) => pair(d) && ctx.programOf(d.a, d.b)).flatMap((d) => [d.a, d.b]));
  for (const d of feuds.declare ?? []) {
    if (!pair(d)) { out.push('a feud declaration names two wrestlers and who declares it'); continue; }
    const { a, b, by } = d;
    if (a === b) { out.push(`feud: ${a} can't feud with himself`); continue; }
    if (!sameDivision(ctx.division(a), ctx.division(b))) out.push(`feud: ${a} and ${b} aren't in the same division`);
    const prog = ctx.programOf(a, b);
    if (prog && (by === 'booker' || prog.by === 'owner')) out.push(`feud: ${a} and ${b} are already feuding`);
    if (!prog) for (const x of [a, b]) if (ctx.feuding(x) && !freed.has(x)) out.push(`feud: ${x} is already in a feud`);
    for (const x of [a, b]) {
      if (named.has(x)) out.push(`feud: ${x} is named in more than one declaration`);
      named.add(x);
    }
    if (by === 'booker' && !booked.has(keyOf(a, b))) out.push(`feud: the booker declares ${a} and ${b} without booking them against each other`);
    if (by === 'booker' && ctx.coolingOf(a, b)) out.push(`feud: ${a} and ${b} are cooling down; only the owner can declare them`);
  }
  for (const d of feuds.drop ?? []) {
    if (!pair(d)) { out.push('a feud drop names two wrestlers and who drops it'); continue; }
    if (!ctx.programOf(d.a, d.b)) out.push(`feud: ${d.a} and ${d.b} have no feud to drop`);
  }
  return out;
}

/** One pair's week under the feud rules. */
export interface FeudWeekInput {
  readonly rel: Pick<Relationship, 'heat' | 'program' | 'storyAngleWeeksLeft' | 'feudEnd' | 'lastLoopStars'>;
  readonly week: number;
  readonly record: PairWeek | null;
  readonly staff: { longTermPlanning: number; framing: number };
  readonly c: Constants;
  /** The growth line: FEUD_GROW_HEAT, or the world's `feuds.growHeat` under the harness. */
  readonly growHeat: number;
  /** A premise opening with the feud this week (D178). */
  readonly opening?: ProgramPremise;
  /** Declared on this week's cards, and by whom. */
  readonly declared?: 'owner' | 'booker';
  /** Dropped on this week's cards. */
  readonly dropped?: boolean;
  /** Either wrestler is suspended or away: a declared feud's lapse count holds. */
  readonly paused: boolean;
  /** Either wrestler is in another feud: this pair can't grow one. */
  readonly feudingElsewhere: boolean;
}

export type FeudWeekResult = HeatWeekResult & {
  /** Why the feud ended this week, if it did. */
  readonly ended: FeudEndReason | null;
  /** It grew this week. */
  readonly grown: boolean;
  /** It was declared this week (opened or taken over). */
  readonly declaredNow: boolean;
};

type Program = NonNullable<Relationship['program']>;
/** A program's feud fields, put back on what `heatWeek` returns. */
const feudFields = (p: Program): Pick<Program, 'how' | 'by' | 'unbooked'> => ({
  ...(p.how ? { how: p.how } : {}), ...(p.by ? { by: p.by } : {}), ...(p.how === 'declared' ? { unbooked: 0 } : {}),
});

/** One week of heat and feud for a pair under the feud rules (D209), around `heatWeek`. */
export function feudWeek(x: FeudWeekInput): FeudWeekResult {
  const { rel, week, record, staff, c, growHeat } = x;
  if (!rel.heat) throw new Error('feudWeek: this pair has no heat (not two wrestlers)');
  const worked = record !== null && (record.matches.length > 0 || record.segment);
  const base = rel.heat.base;
  const fadeLine = growHeat * FEUD_FADE;
  const none = { ended: null, grown: false, declaredNow: false } as const;

  if (x.dropped && rel.program) {
    const h = heatWeek({ ...rel, program: null }, week, record, staff, c);
    return { ...h, program: null, programStarted: false, programEnded: null, stale: false, blowoff: false, ended: 'dropped', grown: false, declaredNow: false };
  }

  // The feud this week: a running one (taken over if the owner declares it), or one opening on the cards.
  let p0: Program | null = rel.program;
  let started = false;
  if (x.declared) {
    p0 = p0
      ? { ...p0, how: 'declared', by: x.declared, unbooked: 0 }
      : { startWeek: week, weeks: 0, how: 'declared', by: x.declared, unbooked: 0 };
    started = rel.program === null;
  }

  if (p0) {
    const fields = feudFields(p0);
    if (worked) {
      const h = heatWeek({ ...rel, program: p0 }, week, record, staff, c, x.opening);
      const ended = h.programEnded === 'blowoff' ? 'blowoff' as const
        : p0.how === 'grown' && heatValue(base, h.heat.exponent) < fadeLine ? 'faded' as const : null;
      const program = ended || !h.program ? null : { ...h.program, ...fields };
      return { ...h, program, programStarted: started, programEnded: ended === 'blowoff' ? 'blowoff' : null, ended, grown: false, declaredNow: x.declared !== undefined };
    }
    const h = heatWeek({ ...rel, program: null }, week, null, staff, c);
    const counted = p0.how === 'declared' && !x.declared && !x.paused ? (p0.unbooked ?? 0) + 1 : p0.unbooked;
    const premise = p0.premise ?? (started ? x.opening : undefined);
    const ended = p0.how === 'declared' && (counted ?? 0) >= FEUD_LAPSE_WEEKS ? 'lapsed' as const
      : p0.how === 'grown' && heatValue(base, h.heat.exponent) < fadeLine ? 'faded' as const : null;
    const program: Program | null = ended ? null : { ...p0, ...(premise ? { premise } : {}), ...(counted !== undefined ? { unbooked: counted } : {}) };
    return { ...h, program, programStarted: started, programEnded: null, ended, grown: false, declaredNow: x.declared !== undefined };
  }

  // No feud: the week's heat as a pairing, and a feud grows if it crossed the line.
  const h = heatWeek({ ...rel, program: null }, week, record, staff, c);
  const before = heatValue(base, rel.heat.exponent), after = heatValue(base, h.heat.exponent);
  const grows = worked && before < growHeat && after >= growHeat && !cooling(rel, week) && !x.feudingElsewhere;
  const program: Program | null = grows ? { startWeek: week, weeks: 1, how: 'grown', ...(x.opening ? { premise: x.opening } : {}) } : null;
  return { ...h, program, programStarted: grows, programEnded: null, stale: false, blowoff: false, ...none, grown: grows };
}

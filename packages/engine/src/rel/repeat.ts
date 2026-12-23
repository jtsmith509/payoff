/**
 * The rotate loop (I410, sameness step 4, BACKLOG 123): a pairing on the weeknight card again a week after the last
 * costs the match, more each week in a row, to a cap; a pairing that didn't meet last week is lifted, so the average
 * card rates as before (owner: "Balance cost and lift"). The figures come from docs/SAMENESS-REPORT.md, step 4. Module
 * constants, not pinned constants, so a world without the rules keeps its constants hash and its saves.
 */
import type { Constants } from '@payoff/constants';
import type { CardKind, Meeting, Relationship } from '../model/types';
import type { World } from '../model/world';

/** What each week in a row costs the bout's rating. */
export const REPEAT_COST = 0.04;
/** The most weeks in a row that count: REPEAT_COST × REPEAT_CAP never passes 0.30 (owner: "Cap it at 30%"). */
export const REPEAT_CAP = 3;
/** What a weeknight pairing that didn't meet last week gains; never past 0.10. */
export const FRESH_LIFT = 0.10;
/** A feud's weeknight matches before its blowoff, under the rules. */
export const BLOWOFF_MIN_MEETINGS = 2;

/**
 * How many weeks in a row, ending last week, the pair met on the weeknight card. A week whose only meeting was at the
 * big show neither counts nor breaks the streak; a week they didn't meet ends it.
 */
export function loopStreak(recent: readonly Meeting[] | undefined, week: number): number {
  if (!recent?.length) return 0;
  const byWeek = new Map(recent.map((x) => [x.week, x] as const));
  let n = 0;
  for (let w = week - 1; w >= 1; w--) {
    const x = byWeek.get(w);
    if (!x) break;
    if (x.loop) n++;
    else if (!x.big) break;
  }
  return n;
}

/** The rating multiplier for a streak: the lift for none, the cost for one or more. */
export function repeatMult(streak: number): number {
  return streak <= 0 ? 1 + FRESH_LIFT : 1 - REPEAT_COST * Math.min(streak, REPEAT_CAP);
}

/**
 * The multiplier on one weeknight bout under the rules: the lift for a pair that didn't meet last week, a planned
 * blowoff included, and the cost for a pair with a streak, a planned blowoff exempt. Undefined when neither applies,
 * so a context without one carries no field.
 */
export function boutRepeatMult(rules: World['repeatRules'], kind: CardKind, blowoff: boolean, streak: number): number | undefined {
  if (!rules || kind !== 'loop' || (blowoff && streak > 0)) return undefined;
  return repeatMult(streak);
}

type Program = Relationship['program'] | undefined;
/** Weeknight matches a running feud still owes before its blowoff, under the rules. */
export function matchesNeeded(program: Program, rules: World['repeatRules']): number {
  return rules && program ? Math.max(0, BLOWOFF_MIN_MEETINGS - (program.loopMeetings ?? 0)) : 0;
}

/**
 * A feud's completed weeks toward its blowoff, held back by the weeknight matches it owes. A pair booked every week
 * gains one of each, so `weeksToward + n >= BLOWOFF_MIN_WEEKS` says whether the feud can end n weeks from now.
 */
export function weeksToward(program: Program, rules: World['repeatRules'], c: Pick<Constants, 'BLOWOFF_MIN_WEEKS'>): number {
  const owed = matchesNeeded(program, rules), weeks = program?.weeks ?? 0;
  return owed ? Math.min(weeks, c.BLOWOFF_MIN_WEEKS - owed) : weeks;
}

/**
 * A feud ready for its blowoff (I410): BLOWOFF_MIN_WEEKS built, and under the rules BLOWOFF_MIN_MEETINGS of them with a
 * match between the pair on the weeknight card, so a feud carried by promos still has the matches to pay off.
 */
export function blowoffReady(program: Program, rules: World['repeatRules'], c: Pick<Constants, 'BLOWOFF_MIN_WEEKS'>): boolean {
  return !!program && weeksToward(program, rules, c) >= c.BLOWOFF_MIN_WEEKS;
}

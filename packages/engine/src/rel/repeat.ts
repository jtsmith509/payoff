/**
 * The rotate loop (I410, sameness step 4, BACKLOG 123): a pairing on the weeknight card again a week after the last
 * costs the match, a tenth more each week in a row, to a cap. Module constants, not pinned constants, so a world
 * without the rules keeps its constants hash and its saves.
 */
import type { Constants } from '@payoff/constants';
import type { CardKind, Meeting, Relationship } from '../model/types';
import type { World } from '../model/world';

/** What each week in a row costs the bout's rating. */
export const REPEAT_COST = 0.10;
/** The most weeks in a row that count: REPEAT_COST × REPEAT_CAP never passes 0.30 (owner: "Cap it at 30%"). */
export const REPEAT_CAP = 3;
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

/** The rating multiplier for a streak. */
export function repeatMult(streak: number): number {
  return 1 - REPEAT_COST * Math.min(Math.max(0, streak), REPEAT_CAP);
}

/**
 * The cost on one bout: under the rules, a weeknight bout that isn't a planned blowoff, between a pair with a streak.
 * Undefined when nothing is charged, so a context without a cost carries no field.
 */
export function boutRepeatMult(rules: World['repeatRules'], kind: CardKind, blowoff: boolean, streak: number): number | undefined {
  if (!rules || kind !== 'loop' || blowoff || streak <= 0) return undefined;
  return repeatMult(streak);
}

/**
 * A feud ready for its blowoff (I410): BLOWOFF_MIN_WEEKS built, and under the rules BLOWOFF_MIN_MEETINGS of them with a
 * match between the pair on the weeknight card, so a feud carried by promos still has the matches to pay off.
 */
export function blowoffReady(program: Relationship['program'], rules: World['repeatRules'], c: Pick<Constants, 'BLOWOFF_MIN_WEEKS'>): boolean {
  if (!program || program.weeks < c.BLOWOFF_MIN_WEEKS) return false;
  return !rules || (program.loopMeetings ?? 0) >= BLOWOFF_MIN_MEETINGS;
}

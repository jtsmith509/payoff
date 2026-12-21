/** Evidence shared by the campaign sheet and the ending. All balances are in cents. */
import { barsOf, ROAD_TO_DECEMBER, type GoalResult } from '@payoff/engine';
import { bestPayoff } from './season-head';
import { goalMoney } from './story-goals';

export const goalLabels = {
  pending: 'Pending', ahead: 'Ahead for now', current: 'Met for now',
  confirmed: 'Confirmed', missed: 'Missed', other: 'Other route', reached: 'Target reached',
};
export type GoalState = keyof typeof goalLabels;

/** An early result (a crowning or the station's decision) can settle a row before the campaign ends. */
export function goalState(result: Pick<GoalResult, 'met'> | undefined, live: GoalState): GoalState {
  return result ? result.met ? 'confirmed' : 'missed' : live;
}

export function cashProgress(balance: number, opening: number) {
  const gained = balance - opening;
  return { gained, state: gained > 0 ? 'ahead' as const : 'pending' as const,
    margin: gained > 0 ? `${goalMoney(gained)} ahead` : `${goalMoney(1 - gained)} needed` };
}

type Bout = Parameters<typeof bestPayoff>[0][number];

/** Only a reported show supplies a paid house or a rating. A sellout at the current price is just a ceiling. */
export function roadEvidence<T extends Bout>(rules: Parameters<typeof barsOf>[1], seats: number,
  show: { capacity: number; attendance: number; matches: readonly T[] } | null | undefined) {
  const { houseShare: share, blowoffStars: target } = barsOf(ROAD_TO_DECEMBER, rules);
  const capacity = show?.capacity ?? seats, needed = Math.ceil(share * capacity);
  const judged = bestPayoff(show?.matches ?? []);
  return { target, share, capacity, needed, paid: show?.attendance, judged,
    seatGap: show ? needed - show.attendance : undefined,
    starGap: judged?.official == null ? undefined : target - judged.official };
}

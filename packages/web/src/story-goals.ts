/** The next step in an active story. Read the run's rules, its dates and the decisions already made. */
import { barsOf, belowLine, calendarWeek, FIRST_CHAMPION, JUDGED_EPISODES, ROAD_TO_DECEMBER, weekNights, type Television, type Weekday } from '@payoff/engine';
import { nightLabel } from './civil';

/** Preserve cents at a threshold, including the original balance in a saved game. */
export const goalMoney = (cents: number): string =>
  `${cents < 0 ? '−' : ''}$${(Math.abs(cents) / 100).toLocaleString('en-US', { minimumFractionDigits: cents % 100 ? 2 : 0, maximumFractionDigits: 2 })}`;

/** A fraction below 500 is still a miss. Even a hundredth can decide the belt story. */
export function powerAt(value: number, target: number): string {
  if (value < target && value > target - 0.01) return `Less than 0.01 short of ${target}`;
  return belowLine(value, target, n => String(Math.round(n)), n => String(Number(n.toFixed(2))));
}

export function milestone(week: number, action: string, day: Weekday = 'Sat'): string {
  return `Week ${calendarWeek(week).weekOfYear} · ${action} · ${nightLabel(week, day)}`;
}

export function roadGoals(rules: Parameters<typeof barsOf>[1]): { house: string; payoff: string } {
  const x = barsOf(ROAD_TO_DECEMBER, rules);
  const show = `the Week ${x.endWeek} Classic`;
  return {
    house: x.houseShare >= 1 ? `Sell out ${show}.` : `Fill at least ${Math.round(x.houseShare * 100)}% of the house at ${show}.`,
    payoff: `Book a feud payoff rated at least ${x.blowoffStars} official stars on that card.`,
  };
}

interface BeltDates { now: number; crown?: number; holder?: string }
type BeltAction = 'Announce' | 'Crown' | 'Defend';
interface BeltDate { week: number; action: BeltAction; day?: Weekday }

/** The Office, Home and the masthead all follow the same schedule. A draw can postpone the crowning. */
function beltDates(x: BeltDates): BeltDate[] {
  const { announceWeek, crownWeek, defenseWeek } = FIRST_CHAMPION;
  if (x.now > defenseWeek) return [];
  if (x.holder) return [{ week: defenseWeek, action: 'Defend' }];
  const announce = Math.max(x.now, announceWeek);
  if (!x.crown && announce >= defenseWeek) return [];
  const dates: BeltDate[] = [];
  if (!x.crown) dates.push({ week: announce, action: 'Announce', day: announce === announceWeek ? 'Sat' : 'Mon' });
  const earliest = x.crown ? Math.max(x.now, x.crown) : Math.max(announce + 1, crownWeek);
  for (let w = earliest; w <= defenseWeek; w++) {
    if (!calendarWeek(w).isBigShowWeek) continue;
    dates.push({ week: w, action: 'Crown' });
    if (w < defenseWeek) dates.push({ week: defenseWeek, action: 'Defend' });
    break;
  }
  return dates;
}

export function championSchedule(x: BeltDates): string[] {
  return beltDates(x).map(({ week, action, day }) =>
    milestone(week, action, day) + (x.holder ? ` · ${x.holder} defending` : ''));
}

export function championCountdown(x: BeltDates): { label: string; week: number } | null {
  const next = beltDates(x)[0];
  const labels = { Announce: 'To the announcement', Crown: 'To the crowning', Defend: 'To the first defense' };
  return next ? { label: labels[next.action], week: next.week } : null;
}

/** Channel 6 carries the first loop night live. The station decides at the week's end. */
const broadcastDay = (week: number) => weekNights(calendarWeek(week)).find(n => n.card === 'loop')!.day;
export const broadcastDate = (week: number) => nightLabel(week, broadcastDay(week));

export function stationNext(now: number, tv: Pick<Television, 'offered' | 'from' | 'decide'>): string {
  if (now <= tv.offered) return milestone(tv.offered, 'The station writes', 'Mon');
  if (now < tv.from) return milestone(tv.from, 'First broadcast', broadcastDay(tv.from));
  const first = tv.decide - JUDGED_EPISODES + 1;
  if (now < first) return `Ratings start counting in Week ${calendarWeek(first).weekOfYear}. ${broadcastDate(first)}`;
  return milestone(tv.decide, 'Renewal decision');
}

/** Once the letters and any booked Saturday are behind us, Home already has the Classic. */
export function bidsNext(now: number, deadline: number | null, market: number | null, town: string): string | null {
  if (deadline !== null && now <= deadline) return milestone(deadline, 'Answer the letters');
  return market !== null && now <= market ? milestone(market, town) : null;
}

export const VACANT_FINISH = 'A clean or dirty win takes the belt. A DQ, draw or no contest leaves it vacant.';

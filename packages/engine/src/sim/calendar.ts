import type { Constants } from '@payoff/constants';
import { defineEntry } from '../registry/types';
import type { CardKind, Weekday } from '../model/types';

/**
 * The authentic loop calendar (spec §5.1; overrides O1, O2).
 *
 * A year is 52 weeks in 4-4-5 quarters. The monthly big show is Saturday of
 * week 4 of each month in Town A, replacing that week's Monday Town A show. In a
 * 5-week month, week 5 is an ordinary loop week. December's big show (week 51)
 * is the annual tentpole.
 */
export const WEEKS_PER_YEAR = 52;
export const MONTH_LENGTHS: readonly number[] = [4, 4, 5, 4, 4, 5, 4, 4, 5, 4, 4, 5];
export const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;
const BIG_SHOW_WEEK_OF_MONTH = 4;
const LOOP_DAYS: readonly Weekday[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];

export interface CalendarWeek {
  /** Absolute week, 1-based (week 1 = first simulated week). */
  readonly week: number;
  readonly year: number;
  /** 1–52. */
  readonly weekOfYear: number;
  /** 1–12. */
  readonly month: number;
  readonly monthName: (typeof MONTH_NAMES)[number];
  /** 1–4 or 1–5. */
  readonly weekOfMonth: number;
  readonly isBigShowWeek: boolean;
  readonly isTentpole: boolean;
  /** A scheduled Saturday (D192): the town it's in, by index, when it isn't Town A. Absent on the monthly calendar. */
  readonly bigTownIndex?: number;
  /** The week's Saturday was added by a scenario (D192), not the monthly calendar. */
  readonly added?: true;
  /** A career's first week opens on Tuesday, January 1: Monday's loop night is not played, and there is no big show that week. */
  readonly quietMonday?: true;
}

/**
 * A Saturday a scenario adds to the calendar (D192): a big card in a named town that week, replacing that town's loop
 * night as the monthly show replaces Monday's in Town A. On a monthly big-show week it is that month's show, moved to
 * its town. Never on the tentpole's week.
 */
export interface AddedSaturday { readonly week: number; /** Index into the loop's towns: 0 = Town A … 4 = Town E. */ readonly townIndex: number }

/** One show night: which town, which card. */
export interface NightPlan {
  readonly day: Weekday;
  /** Index into the loop's towns: 0 = Town A … 4 = Town E. */
  readonly townIndex: number;
  readonly card: 'loop' | 'big';
  readonly cardKind: CardKind;
}

/** A week on a world's calendar (D192): the monthly calendar with its scenario's added Saturdays. */
export const calendarOf = (world: { readonly saturdays?: readonly AddedSaturday[]; readonly career?: unknown }, week: number): CalendarWeek => {
  const cal = calendarWeek(week, world.saturdays);
  return world.career && week === 1 ? Object.freeze({ ...cal, quietMonday: true as const }) : cal;
};

/**
 * A week on the calendar: the monthly calendar, with any Saturday a scenario added (D192). Without added Saturdays it
 * reads exactly as it always has.
 */
export function calendarWeek(week: number, saturdays?: readonly AddedSaturday[]): CalendarWeek {
  const cal = monthlyWeek(week);
  const added = saturdays?.find((x) => x.week === week);
  if (!added || cal.isTentpole) return cal;
  return Object.freeze({ ...cal, isBigShowWeek: true, ...(added.townIndex > 0 ? { bigTownIndex: added.townIndex } : {}), ...(cal.isBigShowWeek ? {} : { added: true as const }) });
}

function monthlyWeek(week: number): CalendarWeek {
  if (!Number.isSafeInteger(week) || week < 1) throw new Error(`calendarWeek: week must be an integer ≥ 1, got ${week}`);
  const weekOfYear = ((week - 1) % WEEKS_PER_YEAR) + 1;
  const year = Math.floor((week - 1) / WEEKS_PER_YEAR) + 1;
  let remaining = weekOfYear;
  let month = 1;
  for (const len of MONTH_LENGTHS) {
    if (remaining <= len) break;
    remaining -= len;
    month++;
  }
  const isBigShowWeek = remaining === BIG_SHOW_WEEK_OF_MONTH;
  return Object.freeze({
    week,
    year,
    weekOfYear,
    month,
    monthName: MONTH_NAMES[month - 1]!,
    weekOfMonth: remaining,
    isBigShowWeek,
    isTentpole: isBigShowWeek && month === 12,
  });
}

/**
 * The week's show nights in calendar order. Ordinary week: Mon A … Fri E.
 * Big-show week: Tue B … Fri E on the loop card, then Sat A on the big card
 * (which replaces Monday's Town A show), so every town sees one show (O2).
 */
export function weekNights(cal: CalendarWeek): NightPlan[] {
  const nights: NightPlan[] = [];
  // The Saturday's town gives up its loop night (D192): Town A on the monthly calendar.
  const sat = cal.bigTownIndex ?? 0;
  LOOP_DAYS.forEach((day, townIndex) => {
    if (cal.isBigShowWeek && townIndex === sat) return;
    if (cal.quietMonday && townIndex === 0) return;
    nights.push({ day, townIndex, card: 'loop', cardKind: 'loop' });
  });
  if (cal.isBigShowWeek) nights.push({ day: 'Sat', townIndex: sat, card: 'big', cardKind: cal.isTentpole ? 'tentpole' : 'big' });
  return nights;
}

export const calendarEntry = defineEntry<{ week: number }, { weekOfYear: number; month: number; weekOfMonth: number; isBigShowWeek: boolean; isTentpole: boolean; days: string }>({
  id: 'econ.calendar',
  specSection: '5.1',
  description: 'Places a week in the 4-4-5 year and lists its show nights; the big show replaces Monday in Town A.',
  formulaText: [
    'weekOfYear = ((week − 1) mod 52) + 1; months of 4, 4, 5 weeks per quarter',
    'big-show week ⇔ weekOfMonth = 4; tentpole ⇔ big-show week in December (week 51)',
    'ordinary week: Mon A, Tue B, Wed C, Thu D, Fri E',
    'big-show week: Tue B, Wed C, Thu D, Fri E (loop card), Sat A (big card)  [overrides O1, O2]',
  ].join('\n'),
  constants: [],
  compute: ({ week }: { week: number }, _c: Constants) => {
    const cal = calendarWeek(week);
    const days = weekNights(cal).map((n) => `${n.day}:${'ABCDE'[n.townIndex]}${n.card === 'big' ? '*' : ''}`).join(' ');
    return { weekOfYear: cal.weekOfYear, month: cal.month, weekOfMonth: cal.weekOfMonth, isBigShowWeek: cal.isBigShowWeek, isTentpole: cal.isTentpole, days };
  },
  boundaryCases: [
    { input: { week: 1 }, expected: { weekOfYear: 1, month: 1, weekOfMonth: 1, isBigShowWeek: false, isTentpole: false, days: 'Mon:A Tue:B Wed:C Thu:D Fri:E' }, note: 'first week: ordinary loop' },
    { input: { week: 4 }, expected: { weekOfYear: 4, month: 1, weekOfMonth: 4, isBigShowWeek: true, isTentpole: false, days: 'Tue:B Wed:C Thu:D Fri:E Sat:A*' }, note: 'January big show replaces Monday in Town A' },
    { input: { week: 12 }, expected: (o) => o.month === 3 && o.weekOfMonth === 4 && o.isBigShowWeek, note: 'March (5-week month): big show in week 4' },
    { input: { week: 13 }, expected: (o) => o.month === 3 && o.weekOfMonth === 5 && !o.isBigShowWeek, note: 'March week 5 is an ordinary loop week' },
    { input: { week: 23 }, expected: (o) => o.month === 6 && o.weekOfMonth === 2 && !o.isBigShowWeek, note: 'the brief\'s worked week 23 is an ordinary June week' },
    { input: { week: 51 }, expected: (o) => o.month === 12 && o.isBigShowWeek && o.isTentpole, note: 'week 51 is December\'s big show: the tentpole' },
    { input: { week: 52 }, expected: (o) => o.month === 12 && o.weekOfMonth === 5 && !o.isBigShowWeek, note: 'week 52 closes the year with an ordinary week' },
    { input: { week: 53 }, expected: (o) => o.weekOfYear === 1 && o.month === 1, note: 'year 2 starts at week 53' },
  ],
});

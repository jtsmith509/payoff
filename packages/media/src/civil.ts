/**
 * The civil calendar under the simulation's weeks (I202). The simulation counts 52 weeks a year in months of 4, 4 and 5
 * weeks; the printed pieces and the desk give each night a real date. Year 1 is 1952 in both scenarios (Port Quinlan
 * Wrestling was founded in 1946), and each simulation year opens on the Monday on or before January 1 that year, so
 * every week keeps its weekday and every big Saturday (the fourth week of its month) falls in the month the game calls
 * it, in every year (any opening Monday from December 11 to January 3 would; this one keeps New Year's in week 1). The
 * 52 weeks end a few days short of the civil year; the next year simply starts on its own Monday. Pure: display only,
 * nothing simulated reads it.
 */
import { calendarWeek, type Weekday } from '@payoff/engine';

/** The civil year of the simulation's year 1. */
export const CIVIL_START_YEAR = 1952;

const DAY_MS = 86_400_000;
const DAY_INDEX: Readonly<Record<Weekday, number>> = { Mon: 0, Tue: 1, Wed: 2, Thu: 3, Fri: 4, Sat: 5 };
/** The newspaper's month abbreviations (March to July in full). */
const MONTH_SHORT = ['Jan.', 'Feb.', 'March', 'April', 'May', 'June', 'July', 'Aug.', 'Sept.', 'Oct.', 'Nov.', 'Dec.'] as const;
const MONTH_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] as const;
const DAY_SHORT = ['Mon.', 'Tues.', 'Wed.', 'Thurs.', 'Fri.', 'Sat.', 'Sun.'] as const;
const DAY_LONG = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] as const;

/** A simulation year's civil year: year 1 is 1952. */
export const civilYear = (simYear: number): number => CIVIL_START_YEAR + simYear - 1;
/** A simulation year as the desk names it: "1952". */
export const yearName = (simYear: number): string => String(civilYear(simYear));

/** The Monday that opens a civil year's simulation weeks: the Monday on or before January 1. */
function yearMonday(year: number): number {
  const jan1 = Date.UTC(year, 0, 1);
  return jan1 - ((new Date(jan1).getUTCDay() + 6) % 7) * DAY_MS;
}

/** The civil date of a night: an absolute week and its weekday (UTC midnight). */
export function nightDate(week: number, day: Weekday): Date {
  const c = calendarWeek(Math.max(1, week));
  return new Date(yearMonday(civilYear(c.year)) + ((c.weekOfYear - 1) * 7 + DAY_INDEX[day]) * DAY_MS);
}
/** A week's Saturday, the big show's night. */
export const saturdayOf = (week: number): Date => nightDate(week, 'Sat');
/** The Sunday after a week's nights: the morning paper's date. */
export const morningAfter = (week: number): Date => new Date(saturdayOf(week).getTime() + DAY_MS);

const dow = (d: Date) => (d.getUTCDay() + 6) % 7;
/** "Nov. 22" */
export const dateShort = (d: Date): string => `${MONTH_SHORT[d.getUTCMonth()]} ${d.getUTCDate()}`;
/** "Nov. 22, 1952" */
export const dateLong = (d: Date): string => `${dateShort(d)}, ${d.getUTCFullYear()}`;
/** "November 22, 1952" */
export const dateFull = (d: Date): string => `${MONTH_LONG[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`;
/** "Sat., Nov. 22" */
export const dayDate = (d: Date): string => `${DAY_SHORT[dow(d)]} ${dateShort(d)}`;
/** "Saturday" */
export const dayName = (d: Date): string => DAY_LONG[dow(d)]!;
/** The night a week opens on: Monday, or Tuesday in a career's quiet first week. */
export const firstNightOf = (_week: number, quietMonday?: boolean): Weekday => (quietMonday ? 'Tue' : 'Mon');
/** A week's nights, Monday to Saturday: "Nov. 17–22, 1952", or "Oct. 27–Nov. 1, 1952" across a month. */
export function weekSpan(week: number, quietMonday?: boolean): string {
  const a = nightDate(week, firstNightOf(week, quietMonday)), b = nightDate(week, 'Sat');
  const end = a.getUTCMonth() === b.getUTCMonth() ? String(b.getUTCDate()) : dateShort(b);
  return a.getUTCFullYear() === b.getUTCFullYear() ? `${dateShort(a)}–${end}, ${b.getUTCFullYear()}` : `${dateLong(a)}–${dateLong(b)}`;
}
/** A date as the save keeps it: "1952-11-22". */
export const isoDay = (d: Date): string => d.toISOString().slice(0, 10);
/** A kept date back as a date (UTC midnight). */
export const fromIsoDay = (s: string): Date => new Date(`${s}T00:00:00Z`);
/** The night's date beside its weekday in a report: "Sat., Nov. 22". */
export const nightLabel = (week: number, day: Weekday): string => dayDate(nightDate(week, day));
/**
 * The date a piece of mail bears (Parking lot 73): the night it came, or the Monday of a week's start, or the Saturday
 * of its end: "March 14, 1952".
 */
export function deliveredDate(it: { readonly deliveredWeek: number; readonly deliveredPhase: string; readonly deliveredDay: Weekday | null }): string {
  return dateFull(deliveredOn(it));
}

/** The day a piece of mail came, as a date (see `deliveredDate`). */
export function deliveredOn(it: { readonly deliveredWeek: number; readonly deliveredPhase: string; readonly deliveredDay: Weekday | null }): Date {
  const day: Weekday = it.deliveredPhase === 'night' && it.deliveredDay ? it.deliveredDay : it.deliveredPhase === 'end_of_week' ? 'Sat' : 'Mon';
  return nightDate(it.deliveredWeek, day);
}

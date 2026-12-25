/** The civil calendar lives in @payoff/media (the mail dates by it too); the page keeps this path. */
import { dateLong, dateFull, dayName, nightDate } from '@payoff/media/civil';

export * from '@payoff/media/civil';

/** The months in full, January first. */
export const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/**
 * A moment in the player's own life (a win's `at`), dated by their own calendar: "Dec. 17, 2026". The game's dates are
 * UTC midnights and read in UTC; a real moment read that way is a day late on an evening west of Greenwich (F6).
 */
export const dateLongLocal = (at: number): string => { const d = new Date(at); return dateLong(new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()))); };

/** The incident key names the original show, even if a finding crossed into a new year. */
export function incidentNight(id: string): string {
  const match = /^W(\d+)-(Mon|Tue|Wed|Thu|Fri|Sat)\//.exec(id);
  if (!match) return '';
  const d = nightDate(Number(match[1]), match[2] as Parameters<typeof nightDate>[1]);
  return dayName(d) + ', ' + dateFull(d).replace(/, \d{4}$/, '');
}

export const cardsBefore = (n: number) => n <= 0 ? 'This week' : n + (n === 1 ? ' card' : ' cards') + ' to book before it';

/** A night's day as the page says it, from the engine's short name. */
export const DAY_NAMES: Record<string, string> = { Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday', Sat: 'Saturday' };

/** Snow on the road: December to the end of February (I518). */
export const winter = (d: Date): boolean => [11, 0, 1].includes(d.getUTCMonth());

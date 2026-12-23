/** The civil calendar lives in @payoff/media (the mail dates by it too); the page keeps this path. */
import { dateLong } from '@payoff/media/civil';

export * from '@payoff/media/civil';

/** The months in full, January first. */
export const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/**
 * A moment in the player's own life (a win's `at`), dated by their own calendar: "Dec. 17, 2026". The game's dates are
 * UTC midnights and read in UTC; a real moment read that way is a day late on an evening west of Greenwich (F6).
 */
export const dateLongLocal = (at: number): string => { const d = new Date(at); return dateLong(new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()))); };

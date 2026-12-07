/**
 * When Play ahead stops for the cash (D135 S3, I286; the 0.53.0 review). Two rules, apart:
 *
 * - The runway warning: cash newly under `FLOOR_RUNWAY_WEEKS` of recurring costs, as before. Recurring means a week's
 *   outflow less its one-time items (the December budget, O104), so one big payment doesn't make a normal runway look
 *   short, or hide a short one.
 * - The emergency: a week that took a quarter or more of the cash it opened with, or cash newly under two weeks of
 *   recurring costs. Neither is excused by the cash at the press, so a disastrous first week always stops. A one-time
 *   refund in (the December budget's unspent part) doesn't hide a drop, and cash that climbs back over two weeks and
 *   falls under again is news again (the 0.54.0 review).
 */
export interface WeekBooks { readonly outflow: number; readonly oneTime?: number; readonly oneTimeIn?: number }

/** A week's recurring outflow: what it spent less its one-time items. */
export const recurring = (w: WeekBooks): number => Math.max(0, w.outflow - (w.oneTime ?? 0));

/** The recurring cost of a week, averaged over the last four played (0 before any). */
export function weeklyCost(history: readonly WeekBooks[]): number {
  const recent = history.slice(-4);
  return recent.length ? recent.reduce((x, w) => x + recurring(w), 0) / recent.length : 0;
}

/** A severe drop: a week whose loss (before one-time items, out and in) took this share of the cash it opened with. */
export const SEVERE_DROP = 0.25;
/** Cash under this many weeks of recurring costs is an emergency: the promotion can barely fund what's booked. */
export const EMERGENCY_WEEKS = 2;

/** Cash under `weeks` of recurring costs (never, before there are costs to judge by). */
export const under = (cash: number, cost: number, weeks: number): boolean => cost > 0 && cash < weeks * cost;

/**
 * The emergency after a played week, or null: `before` and `after` are its opening and closing cash, `week` its books,
 * `cost` the recurring weekly cost now, and `wasThin` whether cash was already under two weeks of costs before this week
 * (at the press, or after the week before): staying there isn't news; crossing under again, or a severe drop, is.
 */
export function emergency(before: number, after: number, week: WeekBooks, cost: number, wasThin: boolean): { kind: 'drop' | 'thin'; loss: number } | null {
  const loss = before - after - (week.oneTime ?? 0) + (week.oneTimeIn ?? 0);
  if (before > 0 && loss > 0 && loss >= SEVERE_DROP * before) return { kind: 'drop', loss };
  if (!wasThin && under(after, cost, EMERGENCY_WEEKS)) return { kind: 'thin', loss };
  return null;
}

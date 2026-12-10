/**
 * The hiring allowance's words (Parking lot 70): while the opening allowance is open, what's left, its last week and the
 * rule for departures, said in the table rather than a tooltip; a refund said where it happened; and once it's closed
 * (or in a game without one), the room to hire as weekly payroll against the weekly gate. Pure, so the wording is tested.
 */
import type { WeekRecord } from '@payoff/engine';

const dollars = (cents: number) => `$${Math.round(cents / 100).toLocaleString('en-US')}`;

/** How many recent weeks the room to hire averages. */
export const ROOM_WEEKS = 4;

/** Weekly averages, in cents. */
export interface Room { readonly gate: number; readonly payroll: number; readonly room: number; readonly weeks: number }

/** The last ROOM_WEEKS weeks' average gate (every show's) and payroll (every wrestler's pay), and the gap; null with no weeks. */
export function roomToHire(history: readonly WeekRecord[]): Room | null {
  const last = history.slice(-ROOM_WEEKS);
  if (!last.length) return null;
  const avg = (f: (w: WeekRecord) => number) => Math.round(last.reduce((s, w) => s + f(w), 0) / last.length);
  const gate = avg((w) => w.shows.reduce((s, x) => s + x.gate, 0));
  const payroll = avg((w) => Object.values(w.pay).reduce((s, p) => s + p, 0));
  return { gate, payroll, room: gate - payroll, weeks: last.length };
}

/** "Payroll $525 a week against a gate of $1,050 a week (the last 4 weeks): $525 a week of room to hire, before rent and costs." */
export function roomLine(r: Room): string {
  const when = r.weeks === 1 ? ' (last week)' : ` a week (the last ${r.weeks} weeks)`;
  const gap = r.room >= 0 ? `${dollars(r.room)} a week of room to hire` : `payroll is ${dollars(-r.room)} a week over the gate`;
  return `Payroll ${dollars(r.payroll)} a week against a gate of ${dollars(r.gate)}${when}: ${gap}, before rent and costs.`;
}

/** The Free agents caption while the allowance is open. `until` is the last week's label ("week 8"). */
export function allowanceCaption(left: number, until: string): string {
  return `Free agents · ${dollars(left)} of the hiring allowance left, for signings through ${until}`;
}

/** The rule for departures, shown beside the table while the allowance is open. */
export const ALLOWANCE_RULE = 'A release gives nothing back. A retirement, or a wrestler leaving without your say, returns the charge while the allowance is open.';

const WENT: Record<string, string> = { retired: 'retired', jumped: 'jumped to another office', departed: 'left the promotion' };

/** The week's line for a charge returned: "Sid Sabre retired: the $2,500 charge is back in the hiring allowance, $6,000 left through week 8." */
export function refundLine(name: string, r: { charge: number; left: number; until: string; why: string }): string {
  return `${name} ${WENT[r.why] ?? WENT.departed}: the ${dollars(r.charge)} charge is back in the hiring allowance, ${dollars(r.left)} left through ${r.until}.`;
}

/** What the Free agents show of the allowance: what's left and each one's charge. */
export interface ShownAllowance { readonly left: number; readonly charges: Readonly<Record<string, number>> }

/**
 * The allowance on any step, not only the Office's: the Office view's while it's on screen, else the world's (which holds
 * an allowance only while signings still draw on it), with each free agent's charge worked out. Undefined once closed.
 */
export function shownAllowance(view: ShownAllowance | undefined, world: { readonly left: number } | undefined, ids: readonly string[], chargeOf: (id: string) => number): ShownAllowance | undefined {
  if (view) return view;
  if (!world) return undefined;
  return { left: world.left, charges: Object.fromEntries(ids.map((id) => [id, chargeOf(id)])) };
}

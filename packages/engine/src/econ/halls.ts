/**
 * The hall rules (D198, docs/RENT-PLAN.md): each show's flat rent is set by its hall's seats, so a big room costs more
 * to open and a thin house in it loses money on the night. Every New Game takes them; an older world without them keeps
 * the flat `RENT_PER_SHOW`.
 */
import type { World } from '../model/world';

/** Dollars a seat a show (set by `sim rent`, step 2). */
export const HALL_PER_SEAT = 0.27;
/** The venue's share of the gate under the hall rules (set by `sim rent`, step 2). */
export const HALL_GATE_SHARE = 0;

/** The hall rules' terms: a rate a seat, and the venue's share of the gate. */
export interface HallRate { readonly perSeat: number; readonly gateShare: number }

export function withHalls<T extends Pick<World, 'halls'>>(world: T, rate: HallRate = { perSeat: HALL_PER_SEAT, gateShare: HALL_GATE_SHARE }): T {
  return Object.freeze({ ...world, halls: Object.freeze({ version: 1 as const, perSeat: rate.perSeat, gateShare: rate.gateShare }) });
}

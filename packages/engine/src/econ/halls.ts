/**
 * The hall rules (D198, docs/RENT-PLAN.md): each show's flat rent is set by its hall's seats, so a big room costs more
 * to open and a thin house in it loses money on the night. Every New Game takes them; an older world without them keeps
 * the flat `RENT_PER_SHOW`. A year from scratch under them opens with `HALL_OPENING_CASH`, not `STARTING_CASH`: the
 * designer's squeeze (D198) is a losing year's drift reaching the bottom of the bank before December repays it.
 */
import type { World } from '../model/world';

/**
 * The hall rules' calibrated defaults, by version (D199: versioned calibration values, kept out of `constants.json` so a
 * change never sends every save to a rebuild). A world names its version (`World.halls.version`) and carries its own
 * terms; a new version is a new row, and `sim rent` (docs/RENT-REPORT.md) is its check.
 */
export const HALL_RATES = {
  /** D198, set by `sim rent` (I284, I285): $0.27 a seat, no share of the gate, a year from scratch opens with $50,000. */
  1: { perSeat: 0.27, gateShare: 0, openingCash: 50_000 },
} as const;
/** The version a New Game takes. */
export const HALL_VERSION = 1;

/** Dollars a seat a show (the current version's). */
export const HALL_PER_SEAT = HALL_RATES[HALL_VERSION].perSeat;
/** The venue's share of the gate under the hall rules (the current version's). */
export const HALL_GATE_SHARE = HALL_RATES[HALL_VERSION].gateShare;
/** A year from scratch's opening cash under the hall rules, in dollars (the designer's choice, D198; `sim rent --cash`). */
export const HALL_OPENING_CASH = HALL_RATES[HALL_VERSION].openingCash;

/** The hall rules' terms: a rate a seat, and the venue's share of the gate. */
export interface HallRate { readonly perSeat: number; readonly gateShare: number }

export function withHalls<T extends Pick<World, 'halls'>>(world: T, rate: HallRate = { perSeat: HALL_PER_SEAT, gateShare: HALL_GATE_SHARE }): T {
  return Object.freeze({ ...world, halls: Object.freeze({ version: 1 as const, perSeat: rate.perSeat, gateShare: rate.gateShare }) });
}

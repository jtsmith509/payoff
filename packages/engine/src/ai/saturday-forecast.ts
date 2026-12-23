/**
 * The office's Saturday house forecast (the 0.54.0 review, D199; moved here for Three Saturdays' advice, D202): the paid
 * house at a price from a town's own Saturdays, the same figure the Office shows beside Saturday's price.
 */
import type { SaturdayHouse } from '../model/types';
import { demandBehind, priceFactor, type PriceTerms } from './books';

/** The price terms the forecast reads. */
export type SaturdayPricing = PriceTerms;

const Z80 = 1.2816;
/** A night's own noise (§5.3) and the change between Saturdays a month or more apart: their cards, the town's buzz. */
const NIGHT_NOISE = 0.1, SATURDAY_DRIFT = 0.16;

export interface SaturdayForecast {
  /** The middle 80% of the paid house and its centre. */
  readonly low: number; readonly mid: number; readonly high: number;
  /** Every Saturday on record sold out: demand above the hall is unknown, so `low` is a floor and `high` the hall. */
  readonly floorOnly: boolean;
  /** The latest Saturday it reads. */
  readonly last: SaturdayHouse;
}

/**
 * The paid house at `price` from a town's last Saturdays (the office's record, oldest first), or null with none: each
 * house worked back to demand at the reference price on the price curve, the latest weighted more, a sellout as a floor,
 * then moved to the new price and capped at the hall. It assumes the card draws like those Saturdays'. The range is wider
 * than the loop's (Saturdays are a month or more apart) and wider for a weaker owner, as the loop's is. `draw` scales the
 * demand for a card that draws more than those Saturdays' (a visiting star's lift, D202).
 */
export function saturdayForecast(houses: readonly SaturdayHouse[], price: number, capacity: number, c: SaturdayPricing, financialMgmt = 50, draw = 1): SaturdayForecast | null {
  if (!houses.length || price <= 0 || capacity <= 0) return null;
  const demand = demandBehind(houses, c) * priceFactor(price, c) * draw;
  const skill = Math.min(100, Math.max(0, financialMgmt)) / 100;
  const sigma = Math.hypot(NIGHT_NOISE, SATURDAY_DRIFT) * (0.8 + 0.4 * (1 - skill));
  const at = (z: number) => Math.round(Math.min(capacity, demand * Math.exp(z * sigma)));
  const floorOnly = !houses.some((s) => s.attendance < s.capacity);
  return { low: at(-Z80), mid: Math.round(Math.min(capacity, demand)), high: floorOnly ? capacity : at(Z80), floorOnly, last: houses.at(-1)! };
}


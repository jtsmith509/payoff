/**
 * Saturday's own price made legible (the 0.54.0 review, D199): the expected house at the chosen price from the town's own
 * Saturdays, the paid house that covers the hall, and the two prices in one phrase for the folded Office and the receipt.
 */
import type { SaturdayHouse } from '@payoff/engine';

/** The price terms the forecast reads. */
export type SaturdayPricing = { readonly LAMBDA: number; readonly PRICE_REF: number };

const priceFactor = (price: number, c: SaturdayPricing) => Math.exp(-c.LAMBDA * (price / 100 / c.PRICE_REF - 1));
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
 * than the loop's (Saturdays are a month or more apart) and wider for a weaker owner, as the loop's is.
 */
export function saturdayForecast(houses: readonly SaturdayHouse[], price: number, capacity: number, c: SaturdayPricing, financialMgmt = 50): SaturdayForecast | null {
  if (!houses.length || price <= 0 || capacity <= 0) return null;
  const open = houses.map((s, k) => ({ s, w: k + 1 })).filter(({ s }) => s.attendance < s.capacity);
  const floor = Math.max(0, ...houses.filter((s) => s.attendance >= s.capacity).map((s) => s.capacity / priceFactor(s.price, c)));
  const est = open.length ? Math.exp(open.reduce((a, { s, w }) => a + w * Math.log(Math.max(1, s.attendance) / priceFactor(s.price, c)), 0) / open.reduce((a, { w }) => a + w, 0)) : floor;
  const demand = Math.max(est, floor) * priceFactor(price, c);
  const skill = Math.min(100, Math.max(0, financialMgmt)) / 100;
  const sigma = Math.hypot(NIGHT_NOISE, SATURDAY_DRIFT) * (0.8 + 0.4 * (1 - skill));
  const at = (z: number) => Math.round(Math.min(capacity, demand * Math.exp(z * sigma)));
  const floorOnly = open.length === 0;
  return { low: at(-Z80), mid: Math.round(Math.min(capacity, demand)), high: floorOnly ? capacity : at(Z80), floorOnly, last: houses.at(-1)! };
}

/** The paid house that covers a hall's rent at `price` (cents): `flat` dollars plus `share` of the gate. Above the hall's seats, it can't. */
export const coverNeed = (flat: number, share: number, price: number): number => (price > 0 && share < 1 ? Math.ceil((flat * 100) / (price * (1 - share))) : Infinity);

/**
 * The week's admission in one phrase (the 0.54.0 review): "Saturday admission $2.25 · road $1.50" when Saturday has its
 * own price, else the one price ("$1.50 admission" on the Cards, "tickets $1.50" in the receipt, "$1.50" in the fold).
 */
export function admissionText(road: number, saturday: number, where: 'cards' | 'receipt' | 'fold', money: (c: number) => string): string {
  if (saturday !== road) return `Saturday admission ${money(saturday)} · road ${money(road)}`;
  return where === 'cards' ? `${money(road)} admission` : where === 'receipt' ? `tickets ${money(road)}` : money(road);
}

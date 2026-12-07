/**
 * Saturday's own price made legible (the 0.54.0 review, D199): the expected house at the chosen price from the town's own
 * Saturdays, the paid house that covers the hall, and the two prices in one phrase for the folded Office and the receipt.
 */

export { saturdayForecast, type SaturdayForecast, type SaturdayPricing } from '@payoff/engine';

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

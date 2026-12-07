/**
 * The admission rules (D199, docs/SATURDAY-PRICE-PLAN.md): Saturday's shows charge their own price. Under them every
 * big show (the monthly show, the Classic, an added Saturday, Port Adair's) charges `Promotion.saturdayPrice`, or the
 * road's `ticketPrice` while the owner hasn't set one; the loop charges the road's. Without them one price covers the
 * week, as before.
 */
import type { Cents } from '../core/money';
import type { World } from '../model/world';
import type { NightPlan } from './calendar';

export function withAdmission<T extends Pick<World, 'admission'>>(world: T): T {
  return Object.freeze({ ...world, admission: Object.freeze({ version: 1 as const }) });
}

/** A Saturday show: a big card (every big show is on a Saturday). */
export const saturdayNight = (night: Pick<NightPlan, 'card'>): boolean => night.card === 'big';

/** What a night charges: Saturday's own price on a big show when there is one, else the road's. */
export function nightPrice(prices: { readonly ticketPrice: Cents; readonly saturdayPrice?: Cents }, night: Pick<NightPlan, 'card'>): Cents {
  return saturdayNight(night) && prices.saturdayPrice !== undefined ? prices.saturdayPrice : prices.ticketPrice;
}

/** What a hall's own books say about how many want in: the office's forecasts and the broadcast's offers read it alike. */
import type { Cents } from '../core/money';
import type { SaturdayHouse, Town, WeekRecord } from '../model/types';
import { calendarWeek, weekNights, type AddedSaturday, type CalendarWeek } from '../sim/calendar';

/** The price terms a forecast reads. */
export type PriceTerms = { readonly LAMBDA: number; readonly PRICE_REF: number };

/** Demand at a price beside demand at the reference price (§5.3). */
export const priceFactor = (price: number, c: PriceTerms): number => Math.exp(-c.LAMBDA * (price / 100 / c.PRICE_REF - 1));

/** How many recent weeks of a town's loop shows the office reads. */
export const WEEKS_READ = 4;

/**
 * Demand at the reference price behind a hall's shows, oldest first: each crowd worked back through its price, the
 * latest weighted more. A sell-out only says demand was at least the hall, so it sets a floor. What a broadcast sold
 * there (`air`, I439) is taken out: it won't be there next time.
 */
export function demandBehind(houses: readonly { readonly attendance: number; readonly capacity: number; readonly price: number; readonly air?: number }[], c: PriceTerms): number {
  const usual = (s: (typeof houses)[number]) => priceFactor(s.price, c) * (1 + (s.air ?? 0));
  const open = houses.map((s, k) => ({ s, w: k + 1 })).filter(({ s }) => s.attendance < s.capacity);
  const floor = Math.max(0, ...houses.filter((s) => s.attendance >= s.capacity).map((s) => s.capacity / usual(s)));
  const est = open.length ? Math.exp(open.reduce((a, { s, w }) => a + w * Math.log(Math.max(1, s.attendance) / usual(s)), 0) / open.reduce((a, { w }) => a + w, 0)) : floor;
  return Math.max(est, floor);
}

/**
 * How many the office expects to want in, by `${week}/${day}`: this week's nights and next week's big Saturday, at
 * today's prices and the hall's size aside. A night whose hall has no books yet is left out.
 */
export function wantedByNight(i: {
  calendar: CalendarWeek; saturdays?: readonly AddedSaturday[]; towns: readonly Town[]; history: readonly WeekRecord[];
  saturdayHouses: Readonly<Record<string, readonly SaturdayHouse[]>>; ticketPrice: Cents; saturdayPrice?: Cents;
}, c: PriceTerms): Record<string, number> {
  const { week } = i.calendar, road = i.history.slice(-WEEKS_READ).flatMap((wk) => wk.shows).filter((s) => s.kind === 'loop'), out: Record<string, number> = {};
  const nights = [...weekNights(i.calendar).map((n) => ({ ...n, week })), ...weekNights(calendarWeek(week + 1, i.saturdays)).filter((n) => n.card === 'big').map((n) => ({ ...n, week: week + 1 }))];
  for (const n of nights) {
    const town = i.towns[n.townIndex], big = n.card === 'big';
    if (!town) continue;
    const houses = big ? i.saturdayHouses[town.id] ?? [] : road.filter((s) => s.townId === town.id);
    if (houses.length) out[`${n.week}/${n.day}`] = Math.round(demandBehind(houses, c) * priceFactor(big ? i.saturdayPrice ?? i.ticketPrice : i.ticketPrice, c));
  }
  return out;
}

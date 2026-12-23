/**
 * The office's ticket-price forecast (D125 E1): for a price, each loop town's expected crowd and gate as a range, and
 * the week's total with the take after payoffs and rent.
 *
 * Each town's demand is worked back from its recent loop crowds at their known prices through the price response
 * (§5.3: demand ∝ exp(−LAMBDA × (price/PRICE_REF − 1))), and projected to the new price, capped by the hall. A sold-out
 * show only says demand was at least the hall's size at that price, so a town that has only sold out gets a floor.
 * It assumes the coming week's cards draw like the recent ones. The range widens with fewer shows in the books and a
 * weaker owner (Financial Management), and covers about 80% of outcomes (calibrated in price-forecast.test). It reads
 * only the owner's own books and draws nothing, so the simulation is unchanged.
 */
import type { Constants } from '@payoff/constants';
import { clamp } from '../core/numeric';
import { cents, type Cents } from '../core/money';
import type { ShowRecord } from '../model/types';
import { hallFee, rent } from '../econ/settlement';
import type { OwnerView } from './view';

/** Week-to-week change in a town's crowd beyond the night's own noise: the card, the town's buzz (calibrated). */
export const PRICE_FORECAST_DRIFT = 0.08;
/** The night's own attendance noise (§5.3: × exp(0.10 z)). */
const NIGHT_NOISE = 0.1;
const Z80 = 1.2816;
/** How many recent weeks of a town's loop shows the office reads. */
const WEEKS_READ = 4;

export interface TownPriceForecast {
  readonly townId: string;
  readonly capacity: number;
  /** Expected crowd: the middle 80% and the centre. */
  readonly low: number;
  readonly mid: number;
  readonly high: number;
  /** Every show the office read here sold out, so demand above the hall is unknown: `low` is a floor. */
  readonly floorOnly: boolean;
  /** The latest crowd and price there. */
  readonly last: { readonly attendance: number; readonly price: Cents };
}

export interface PriceForecast {
  readonly price: Cents;
  readonly towns: readonly TownPriceForecast[];
  readonly crowd: { readonly low: number; readonly mid: number; readonly high: number };
  /** In cents. */
  readonly gate: { readonly low: number; readonly mid: number; readonly high: number };
  /** Gate and concessions, less the payoff pool and rent: the shows' contribution, in cents. */
  readonly take: { readonly low: number; readonly mid: number; readonly high: number };
  /** The range's relative half-width at the centre (e.g. 0.18 = ±18%). */
  readonly spread: number;
  /** Weeks of books it read. */
  readonly weeks: number;
}

const priceFactor = (price: Cents, c: Constants) => Math.exp(-c.LAMBDA * (price / 100 / c.PRICE_REF - 1));

/**
 * The office's forecast for the week's loop shows at `price`, or null with no loop shows in the books yet. `scheduled`
 * names this week's loop towns (from `weekNights`: a big-show week's loop skips Saturday's town, I126); towns without
 * books are left out. Without it, every town in the books is forecast. `draw` scales each town's demand for a card that
 * should draw more or less than recent ones (`drawFactor`, D125 E2 card level); 1 assumes cards like recent ones.
 */
export function priceForecast(view: OwnerView, price: Cents, c: Constants, scheduled?: readonly string[], draw = 1): PriceForecast | null {
  const weeks = view.history.slice(-WEEKS_READ);
  const byTown = new Map<string, ShowRecord[]>();
  for (const wk of weeks) for (const s of wk.shows) if (s.kind === 'loop' && (!scheduled || scheduled.includes(s.townId))) byTown.set(s.townId, [...(byTown.get(s.townId) ?? []), s]);
  if (byTown.size === 0) return null;
  const skill = clamp(view.owner.financialMgmt, 0, 100) / 100;
  // The payoff pool's share of the gate, as the books show it (it carries the owner's negotiation and the cap).
  const read = weeks.flatMap((wk) => wk.shows).filter((s) => s.gate > 0);
  const payoffShare = view.gateShare !== undefined ? view.payoffPct : read.length ? read.reduce((a, s) => a + s.payoffPool, 0) / read.reduce((a, s) => a + s.gate, 0) : view.payoffPct;
  const pfNew = priceFactor(price, c);
  const towns: TownPriceForecast[] = [];
  let sigmaSum = 0;
  for (const [townId, shows] of [...byTown.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1))) {
    const capacity = shows.at(-1)!.capacity;
    const open = shows.map((s, k) => ({ s, w: k + 1 })).filter(({ s }) => s.attendance < s.capacity);
    // Demand at the reference price: recent unsold shows weighted toward the latest; a sell-out sets a floor.
    const floor = Math.max(0, ...shows.filter((s) => s.attendance >= s.capacity).map((s) => s.capacity / priceFactor(s.price, c)));
    const est = open.length ? Math.exp(open.reduce((a, { s, w }) => a + w * Math.log(Math.max(1, s.attendance) / priceFactor(s.price, c)), 0) / open.reduce((a, { w }) => a + w, 0)) : floor;
    const demand = Math.max(est, floor) * Math.max(0, draw);
    const sigma = Math.hypot(NIGHT_NOISE, PRICE_FORECAST_DRIFT, NIGHT_NOISE / Math.sqrt(Math.max(1, open.length))) * (0.8 + 0.4 * (1 - skill));
    sigmaSum += sigma;
    const at = (z: number) => Math.round(Math.min(capacity, demand * pfNew * Math.exp(z * sigma)));
    const floorOnly = open.length === 0;
    const last = shows.at(-1)!;
    towns.push({ townId, capacity, low: at(-Z80), mid: floorOnly ? Math.min(capacity, Math.round(demand * pfNew)) : at(0), high: floorOnly ? capacity : at(Z80), floorOnly, last: { attendance: last.attendance, price: last.price } });
  }
  const sum = (f: (t: TownPriceForecast) => number) => towns.reduce((a, t) => a + f(t), 0);
  const crowd = { low: sum((t) => t.low), mid: sum((t) => t.mid), high: sum((t) => t.high) };
  const gateOf = (n: number) => n * price;
  const takeOf = (pick: (t: TownPriceForecast) => number) => sum((t) => {
    const gate = gateOf(pick(t));
    return gate + Math.round(pick(t) * c.CONCESSION_PER_HEAD * 100) - Math.round(gate * payoffShare) - rent(cents(Math.round(gate)), c, hallFee(view.halls, t.capacity));
  });
  return {
    price, towns, crowd,
    gate: { low: gateOf(crowd.low), mid: gateOf(crowd.mid), high: gateOf(crowd.high) },
    take: { low: takeOf((t) => t.low), mid: takeOf((t) => t.mid), high: takeOf((t) => t.high) },
    spread: Math.expm1(Z80 * sigmaSum / towns.length),
    weeks: weeks.length,
  };
}

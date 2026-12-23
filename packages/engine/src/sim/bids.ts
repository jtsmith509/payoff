/**
 * The Television Bids (D197, docs/TV-BIDS-PLAN.md): two networks want the office's proven local telecast.
 *
 * - **The offers.** Each is a network deal: several stations (the deal's reach in a town is the best of them), a slot
 *   (the episode's length, how many bouts it holds and how much an appearance teaches a viewer) and the weeks it
 *   guarantees, at a fee against the office's production. The challenger's early hour carries two bouts and an interview
 *   on a few stations; the network's late half-hour carries one bout and an interview on many, one of them in a city
 *   outside the circuit.
 * - **The answer.** The letters come in `letters`; the office accepts one, counters one term on one of them, or stays with
 *   Channel 6, by the end of `deadline`. A counter is sent in a week before the deadline and answered at that week's end
 *   by the office's record: Channel 6's audience since the letters, against COUNTER_BAR. A refusal leaves the original
 *   offer on the table. No answer by the deadline stays local.
 * - **Taking a network** ends Channel 6 after that week's episode; the network's first broadcast is the next week. What
 *   the signal made familiar carries over and fades from where it was.
 * - **The new market** (`World.market`): a town outside the circuit, reached only by the network's stations. Once a deal
 *   reaching it is taken, the office can add one Saturday there (an added Saturday at MARKET_INDEX). Its house depends
 *   only on what its viewers know: the card's leading wrestlers' recognition there (`marketHouse`).
 * - **Guaranteed dates** past the run count at their contracted fee less production (`guaranteedAfter`).
 *
 * A world without bids (every world before 0.51.0, and every world that never gets the letters) is unchanged.
 * The magnitudes are set by `sim bids` (the plan's step 2, I278; docs/BIDS-REPORT.md).
 */
import { cents, type Cents } from '../core/money';
import type { Constants } from '@payoff/constants';
import { HOME_TOWN } from '../gen/identity';
import type { Town } from '../model/types';
import { calendarWeek, type AddedSaturday } from './calendar';
import { openTelevision, withTvPresence, type NetworkTerms, type Slot, type Station, type Television } from './tv';

/** The added Saturday's town index for the new market: past the loop's five. */
export const MARKET_INDEX = 5;

export type OfferId = 'challenger' | 'network';
export type CounterId = 'station' | 'fee' | 'slot' | 'weeks';

/** One term the office can ask for, and what it changes in the offer. */
export interface CounterOption {
  readonly id: CounterId;
  /** "a fourth station, in Cedar Falls" */
  readonly label: string;
  readonly terms: Partial<Pick<NetworkOffer, 'stations' | 'slot' | 'weeks' | 'fee'>>;
}

/** A network's offer as its letter puts it. */
export interface NetworkOffer {
  readonly id: OfferId;
  readonly name: string;
  readonly stations: readonly Station[];
  readonly slot: Slot;
  /** Broadcast weeks guaranteed from the first. */
  readonly weeks: number;
  /** What the network pays per broadcast week. */
  readonly fee: Cents;
  /** What the office pays per broadcast week to put the show on. */
  readonly production: Cents;
  /** The terms the office may counter on (one of them, once). */
  readonly counters: readonly CounterOption[];
}

/** The bids as they stand (D197). */
export interface BidsState {
  /** The week the letters came. */
  readonly letters: number;
  /** The last week to answer: no answer by its end stays local. */
  readonly deadline: number;
  /** The run's last week (the Classic): the new market's Saturday falls before it. */
  readonly endWeek: number;
  readonly offers: readonly NetworkOffer[];
  /** The office's one counter: sent in `week`, answered at its end by the record (`score` against `bar`). */
  readonly counter?: { readonly offer: OfferId; readonly term: CounterId; readonly week: number; readonly bar: number; readonly score?: number; readonly agreed?: boolean };
  /** The office's answer: a network, or Channel 6 (`answered` false when the deadline passed without one). */
  readonly chosen?: { readonly offer: OfferId | 'local'; readonly week: number; readonly answered: boolean };
  /** The new market's Saturday, once booked. */
  readonly market?: { readonly week: number };
  /** The local deal a network replaced, as it stood at its last episode. */
  readonly left?: Television;
}

/** The owner's word on the bids this week: a counter, an answer, and/or the new market's Saturday. */
export interface BidsDecision {
  readonly counter?: { readonly offer: OfferId; readonly term: CounterId };
  readonly accept?: OfferId | 'local';
  /** The week of the new market's Saturday. */
  readonly market?: number;
}

// ---- magnitudes (`sim bids`, I278) ------------------------------------------------------------------------------------

/** The record a counter needs: Channel 6's average audience since the letters (RENEW_BAR is 20.5); about half the office's records reach it. */
export const COUNTER_BAR = 22.5;
/**
 * The new market's house (D197), as a share of its seats: a floor of the curious, plus `perKnown` × what its viewers know
 * of the card: the main event's two wrestlers' recognition there, and half the semi-main's.
 */
export const MARKET = { floor: 0.15, perKnown: 0.5 } as const;

/** The two offers' first-pass terms. */
export const OFFER_TERMS = {
  challenger: { name: 'the Keystone Television Network', fee: cents(110_000), production: cents(75_000), weeks: 26, feeCounter: cents(135_000) },
  network: { name: 'the Meridian Broadcasting Company', fee: cents(140_000), production: cents(60_000), weeks: 13, weeksCounter: 26 },
} as const;

export const SLOTS = {
  hour: { label: 'Saturday 7:00–8:00 p.m.', minutes: 60, bouts: 2, teach: 1 },
  late: { label: 'Saturday 11:00–11:30 p.m.', minutes: 30, bouts: 1, teach: 0.6 },
  earlier: { label: 'Saturday 10:00–10:30 p.m.', minutes: 30, bouts: 1, teach: 0.8 },
} as const satisfies Record<string, Slot>;

/** The new market as a new world gets it: a city of about 120,000 with a 3,000-seat hall, where the office has never run. */
export const MARKET_TOWN = { id: 'T-M', name: 'Port Adair', population: 120_000, capacity: 3_000 } as const;

const station = (name: string, callSign: string, reach: Record<string, number>): Station =>
  Object.freeze({ name, callSign, reach: Object.freeze(Object.fromEntries(Object.entries(reach).filter(([, v]) => v > 0).sort(([a], [b]) => (a < b ? -1 : 1)))) });

/** The network's affiliates outside the territory: they carry the show where the office never runs. Every station's letters
 * belong to no real station, then or now (D205). */
const FAR_AFFILIATES: ReadonlyArray<readonly [string, string]> = [
  ['WRLQ', 'Riverlee'], ['WGJT', 'Grantham'], ['KSZP', 'Spencer'], ['WNHQ', 'New Haverly'], ['KMJW', 'Marlowe'],
  ['WTQB', 'Thornbury'], ['KCDR', 'Cedarton'], ['WEZM', 'Elmhurst'], ['KWQB', 'Willow Bend'], ['WBQZ', 'Brookfield'],
];

/**
 * The two offers (D197) for a circuit's towns (Port Quinlan first) and the new market. The challenger's three stations
 * cover the circuit's first three towns from the inside; its counter adds Cedar Falls'. The network's flagship reaches
 * the circuit from Port Quinlan, its affiliate in the new market reaches there, and ten more carry it far away.
 */
export function bidOffers(townIds: readonly string[], marketId: string): NetworkOffer[] {
  const [a, b, cc, d, e] = townIds as ReadonlyArray<string | undefined>;
  const at = (pairs: Array<[string | undefined, number]>) => Object.fromEntries(pairs.filter(([k]) => k !== undefined) as Array<[string, number]>);
  const ch = OFFER_TERMS.challenger, nw = OFFER_TERMS.network;
  const challenger: NetworkOffer = {
    id: 'challenger', name: ch.name, slot: SLOTS.hour, weeks: ch.weeks, fee: ch.fee, production: ch.production,
    stations: [
      station(HOME_TOWN, 'WHQZ', at([[a, 0.9], [b, 0.4], [cc, 0.2]])),
      station('Millbrook', 'WMBK', at([[b, 0.85], [cc, 0.4], [d, 0.25]])),
      station('Fairview', 'WFVT', at([[cc, 0.85], [d, 0.45], [e, 0.3]])),
    ],
    counters: [],
  };
  const fourth = station('Cedar Falls', 'WCFZ', at([[d, 0.85], [e, 0.6]]));
  const network: NetworkOffer = {
    id: 'network', name: nw.name, slot: SLOTS.late, weeks: nw.weeks, fee: nw.fee, production: nw.production,
    stations: [
      station(HOME_TOWN, 'WZHC', at([[a, 0.85], [b, 0.45], [cc, 0.3], [d, 0.2], [e, 0.15]])),
      station(MARKET_TOWN.name, 'WPAJ', { [marketId]: 0.95 }),
      ...FAR_AFFILIATES.map(([call, city]) => station(city, call, {})),
    ],
    counters: [],
  };
  return [
    Object.freeze({ ...challenger, stations: Object.freeze(challenger.stations), counters: Object.freeze([
      Object.freeze({ id: 'station' as const, label: 'a fourth station, in Cedar Falls', terms: Object.freeze({ stations: Object.freeze([...challenger.stations, fourth]) }) }),
      Object.freeze({ id: 'fee' as const, label: `a fee of $${(ch.feeCounter / 100).toLocaleString('en-US')} a week`, terms: Object.freeze({ fee: ch.feeCounter }) }),
    ]) }),
    Object.freeze({ ...network, stations: Object.freeze(network.stations), counters: Object.freeze([
      Object.freeze({ id: 'slot' as const, label: `the earlier slot, ${SLOTS.earlier.label}`, terms: Object.freeze({ slot: SLOTS.earlier }) }),
      Object.freeze({ id: 'weeks' as const, label: `${nw.weeksCounter} weeks guaranteed`, terms: Object.freeze({ weeks: nw.weeksCounter }) }),
    ]) }),
  ];
}

/** The bids opened with the letters in `letters`, answered by the end of `deadline`, in a run ending in `endWeek`. */
export function openBids(townIds: readonly string[], marketId: string, letters: number, deadline: number, endWeek: number): BidsState {
  if (!(letters <= deadline && deadline < endWeek)) throw new Error('openBids: the weeks must run letters ≤ deadline < the run\'s end');
  return Object.freeze({ letters, deadline, endWeek, offers: Object.freeze(bidOffers(townIds, marketId)) });
}

/** An offer as it stands: its letter's terms, with the counter's term when the network agreed to it. */
export function offerTerms(bids: BidsState, id: OfferId): NetworkOffer {
  const o = bids.offers.find((x) => x.id === id);
  if (!o) throw new Error(`offerTerms: there's no offer ${id}`);
  const c = bids.counter;
  if (!c || c.offer !== id || !c.agreed) return o;
  const term = o.counters.find((x) => x.id === c.term);
  return term ? Object.freeze({ ...o, ...term.terms }) : o;
}

/** A network as one station: its name, its flagship's call letters, and in each town the best reach of its stations. */
export function networkStation(offer: Pick<NetworkOffer, 'name' | 'stations'>): Station {
  const reach: Record<string, number> = {};
  for (const s of offer.stations) for (const [t, r] of Object.entries(s.reach)) reach[t] = Math.max(reach[t] ?? 0, r);
  return Object.freeze({ name: offer.name.replace(/^the /, '').replace(/^./, (x) => x.toUpperCase()), callSign: offer.stations[0]?.callSign ?? '', reach: Object.freeze(Object.fromEntries(Object.entries(reach).sort(([x], [y]) => (x < y ? -1 : 1)))) });
}

/**
 * The network's deal, taken in `week` (D197): on the air from the next week for its guaranteed weeks, at its fee from
 * the first (no pilot). What the local signal made familiar carries over, and under the Presence rules the towns' exposure.
 */
export function networkDeal(offer: NetworkOffer, week: number, before?: Television, presence = false): Television {
  const from = week + 1, until = from + offer.weeks - 1;
  const network: NetworkTerms = Object.freeze({ id: offer.id, name: offer.name, stations: offer.stations, slot: offer.slot, weeks: offer.weeks });
  const deal = openTelevision({ station: networkStation(offer), offered: week, from, review: from, decide: from, until, production: offer.production, pilotFee: offer.fee, fee: offer.fee });
  const tv: Television = Object.freeze({ ...deal, status: 'renewed' as const, recognition: before?.recognition ?? deal.recognition, network, ...(before?.waiting ? { waiting: before.waiting } : {}) });
  return presence ? withTvPresence(tv, before) : tv;
}

/** Whether a deal's signal reaches the new market. */
export const reachesMarket = (tv: Pick<Television, 'station'> | undefined, marketId: string | undefined): boolean =>
  !!tv && marketId !== undefined && (tv.station.reach[marketId] ?? 0) > 0;

/** The record a counter is answered by: the average audience of the deal's episodes from the letters through `week`. */
export function counterScore(tv: Television | undefined, letters: number, week: number): number {
  const eps = (tv?.episodes ?? []).filter((e) => e.week >= letters && e.week <= week);
  return eps.length ? Math.round((eps.reduce((a, e) => a + e.audience, 0) / eps.length) * 100) / 100 : 0;
}

/**
 * What's wrong with the owner's word on the bids in `week` (empty: nothing). `tv` is the deal on the air, `endWeek` the
 * run's last week, `saturdays` the added Saturdays so far.
 */
export function bidsProblems(d: BidsDecision, bids: BidsState | undefined, week: number, opts: { tv?: Television; marketId?: string; endWeek: number; saturdays?: readonly AddedSaturday[] }): string[] {
  if (!bids) return ['there are no bids to answer'];
  const out: string[] = [];
  const open = week >= bids.letters && week <= bids.deadline && !bids.chosen;
  if (d.counter) {
    const o = bids.offers.find((x) => x.id === d.counter!.offer);
    if (!open || week >= bids.deadline) out.push('a counter has to go out before the deadline week');
    else if (bids.counter) out.push('the office has already countered');
    else if (!o) out.push(`there's no offer ${d.counter.offer}`);
    else if (!o.counters.some((x) => x.id === d.counter!.term)) out.push(`${o.name} takes no counter on ${d.counter.term}`);
    if (d.accept) out.push('a counter and an answer in the same week');
  }
  if (d.accept) {
    if (!open) out.push('the bids are closed');
    else if (d.accept !== 'local' && !bids.offers.some((x) => x.id === d.accept)) out.push(`there's no offer ${d.accept}`);
    else if (bids.counter && bids.counter.week === week) out.push('the counter is still out');
  }
  if (d.market !== undefined) {
    const taken = d.accept ?? (bids.chosen?.offer);
    const deal = taken && taken !== 'local' ? (bids.chosen ? opts.tv : networkDeal(offerTerms(bids, taken), week)) : undefined;
    if (bids.market) out.push('the new market already has its Saturday');
    else if (!reachesMarket(deal, opts.marketId)) out.push('no deal the office has taken reaches the new market');
    else if (!Number.isInteger(d.market) || d.market <= week || d.market >= opts.endWeek) out.push(`the new market's Saturday has to fall after week ${week} and before week ${opts.endWeek}`);
    else if (calendarWeek(d.market, opts.saturdays).isBigShowWeek) out.push(`week ${d.market} already has a big Saturday`);
  }
  return out;
}

/** The new market's Saturday as an added Saturday, among the others in week order. */
export function withMarketSaturday(saturdays: readonly AddedSaturday[] | undefined, week: number): readonly AddedSaturday[] {
  return Object.freeze([...(saturdays ?? []), Object.freeze({ week, townIndex: MARKET_INDEX })].sort((x, y) => x.week - y.week));
}

/** The town a night is in: the circuit's by index, or the new market at MARKET_INDEX. */
export function townAtIndex(world: { readonly towns: readonly Town[]; readonly market?: Town }, index: number): Town | undefined {
  return index === MARKET_INDEX ? world.market : world.towns[index];
}

/**
 * The new market's house (D197): what its viewers know of the card, and nothing else. `known(id)` is a wrestler's
 * recognition there; the card is in running order, the main event last.
 *
 * Under the admission rules (D199) `priced` sets that interest as the demand at the reference price, moves it by the
 * price on the same curve as every town (`exp(−λ(p / PRICE_REF − 1))`), then caps it at the hall: at $1.50 it draws
 * what it drew before. Without them the price doesn't reach it.
 */
export function marketHouse(capacity: number, card: ReadonlyArray<{ readonly wrestlers: readonly [string, string] }>, known: (id: string) => number, priced?: { readonly price: Cents; readonly c: Pick<Constants, 'LAMBDA' | 'PRICE_REF'> }): number {
  const main = card.at(-1), semi = card.length >= 2 ? card.at(-2) : undefined;
  const k = (main ? known(main.wrestlers[0]) + known(main.wrestlers[1]) : 0) + (semi ? 0.5 * (known(semi.wrestlers[0]) + known(semi.wrestlers[1])) : 0);
  const interest = Math.max(0, MARKET.floor + MARKET.perKnown * k);
  if (!priced) return Math.round(Math.min(1, interest) * capacity);
  const pf = Math.exp(-priced.c.LAMBDA * (priced.price / 100 / priced.c.PRICE_REF - 1));
  return Math.min(capacity, Math.round(interest * pf * capacity));
}

/** A deal's contracted weeks after `endWeek` (renewed, to its last broadcast week), each worth its fee less production. */
export function guaranteedAfter(tv: Television | undefined, endWeek: number): { weeks: number; net: Cents } {
  if (!tv || tv.status !== 'renewed' || tv.until <= endWeek) return { weeks: 0, net: cents(0) };
  const weeks = tv.until - Math.max(endWeek, tv.from - 1);
  return { weeks, net: cents(weeks * (tv.fee - tv.production)) };
}

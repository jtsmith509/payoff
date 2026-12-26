/**
 * The Television Bids' advice on Easy (D201, docs/BIDS-REPORT.md "The advice"): three plans, one per ending, a
 * recommendation among them, and each week's checkpoint for the plan followed, with its fix when it slips and a switch
 * when its ending is out of reach and another's isn't.
 *
 * Pure, and honest: it reads only `BidsFigures`, the figures the page shows the owner (the letters' terms, the record
 * against the counter's bar, who each town knows from the broadcast, the office's read of a wrestler's Look, the new
 * market's estimate at Saturday's price, the money so far and the deal's guaranteed weeks). The page shows what it says,
 * and `sim bids`' advice policies follow it.
 *
 * - **Money**: the deal that pays the most, countered on the term that adds the most money; the booker's broadcasts,
 *   which keep the Classic's pairing off a result on the air; the new market's Saturday only when its estimate clears
 *   the market's bar.
 * - **A face**: the challenger's hour, countered for its fourth station; one wrestler on the air every week, his bout and
 *   his interview, until he is known in enough towns.
 * - **A new market**: the network's half-hour, countered for the earlier slot; the main event and the card's biggest star
 *   on the air, unless the bout would settle the Classic's pairing; the new market's Saturday booked once its estimate
 *   clears the bar, in the last free week at the latest.
 */
import { COUNTER_BAR, MARKET, guaranteedAfter, marketHouse, offerTerms, type BidsDecision, type BidsState, type CounterId, type NetworkOffer, type OfferId } from '../sim/bids';
import { likelyHeadliners, type BroadcastPick, type Television } from '../sim/tv';
import { calendarWeek } from '../sim/calendar';
import { hallFee, production, rent, travel } from '../econ/settlement';
import { cents } from '../core/money';
import type { Constants } from '@payoff/constants';
import type { World } from '../model/world';
import { priceForecast } from './price-forecast';
import { WEEKS_READ } from './books';
import { bookerViewOf, type OwnerView } from './view';

export type BidsPlanId = 'money' | 'face' | 'market';
export const BIDS_PLANS: readonly BidsPlanId[] = ['money', 'face', 'market'];

/** The advice's thresholds, tuned on `sim bids` seeds 1–40 and judged once on 101–160 (D201; 41–100 were looked at three times and retired). */
export const BIDS_ADVICE = {
  /** The face plan's checkpoint: its wrestler's recognition in his `faceTowns`-th best town besides home, by week. */
  faceCheck: { week: 46, level: 0.3 },
  /** The market plan's checkpoint: the new market's estimate by this week, on the way to its bar by the last call. */
  marketCheck: { week: 46, house: 1_100 },
  /** The money plan's checkpoint: the net so far plus the deal's money to come, against the bar, from this week. */
  moneyCheck: { week: 46 },
  /** The money plan books the new market only when its estimate clears the market's bar by this much. */
  moneyMarketMargin: 1.15,
};

/** A wrestler as the page shows him: his Star Power, and the office's read of his Look and his Storytelling, his talk on the air (0–100). */
export interface BidsFigureWrestler { readonly id: string; readonly starPower: number; readonly look: number; readonly talk: number }

/**
 * What the Classic's figure reads from the office's books (I469), once November's big Saturday is in them: the Books show
 * the owner each week's net, and each show's gate, pay and rent. Television's money is left out: `moneyOnPace` counts it.
 */
export interface BidsBooks {
  /** What an ordinary road week clears (cents): the mean of the deal's weeks with no Saturday show. */
  readonly week: number;
  /** What the last big week would have cleared had its Saturday sold nothing (cents). The Classic's week costs the same. */
  readonly bigWeek: number;
  readonly repeatSellouts?: boolean;
  /** The share of a gate left after the wrestlers' pay and any share the hall takes. */
  readonly keep: number;
  /** What each ticket sold brings in besides its price (cents): the concessions. */
  readonly perHead: number;
  /** The home hall's seats. */
  readonly seats: number;
  /** What a Saturday in the new market costs before pay (cents): its rent, the travel and the production. */
  readonly marketCosts: number;
}

/** What the page shows the owner, all the advice reads. */
export interface BidsFigures {
  /** The week being decided (the next to play). */
  readonly week: number;
  readonly bids: BidsState;
  /** The deal on the air: its towns' recognition, its episodes and audiences, its money and dates. */
  readonly tv?: Television;
  /** The circuit's towns besides home. */
  readonly away: readonly string[];
  readonly market?: { readonly id: string; readonly capacity: number };
  readonly roster: readonly BidsFigureWrestler[];
  /** The endings' bars. */
  readonly bars: { readonly moneyGate?: number; readonly money: number; readonly faceRecognition: number; readonly faceTowns: number; readonly marketHouse: number };
  /** The office's cash change since the letters (cents). */
  readonly net: number;
  /** Saturday's price (cents) and the price curve, for the new market's estimate. */
  readonly saturdayPrice: number;
  readonly pricing: { readonly LAMBDA: number; readonly PRICE_REF: number };
  /** The weeks the new market's Saturday could still fall in (after this one, with no big Saturday). */
  readonly freeWeeks: readonly number[];
  /** The booker's likely Classic headliners: the pairs the air shouldn't settle. */
  readonly guard: ReadonlyArray<readonly [string, string]>;
  /** The books the Classic's figure reads (I469); absent until no big Saturday stands between this week and the Classic. */
  readonly books?: BidsBooks;
}

/**
 * The figures from a world, as the page shows them: the booker's read of each wrestler's Look, his likely Classic
 * headliners, the deal's recognition and money. `startCash` is the office's cash when the letters came; `bars` the
 * endings' bars (`bidsBars(scenario, world)`).
 */
export function bidsFiguresOf(world: World, c: Constants, startCash: number, bars: BidsFigures['bars']): BidsFigures | null {
  const b = world.bids, p = world.promotion;
  if (!b || !p) return null;
  const view = bookerViewOf(world, c);
  const week = world.week + 1;
  const freeWeeks: number[] = [], books = booksOf(world, c, b.endWeek);
  for (let wk = week + 1; wk < b.endWeek; wk++) if (!calendarWeek(wk, world.saturdays).isBigShowWeek) freeWeeks.push(wk);
  return {
    week, bids: b, ...(world.tv ? { tv: world.tv } : {}), away: world.towns.slice(1).map((t: { id: string }) => t.id),
    ...(world.market ? { market: { id: world.market.id, capacity: world.market.capacity } } : {}),
    roster: (view?.roster ?? []).filter((r) => !r.attraction).map((r) => ({ id: r.id, starPower: r.starPower, look: r.est.persona, talk: r.est.storytelling })),
    bars, net: p.cash - startCash, saturdayPrice: p.saturdayPrice ?? p.ticketPrice, pricing: { LAMBDA: c.LAMBDA, PRICE_REF: c.PRICE_REF },
    freeWeeks, guard: view ? likelyHeadliners(view.pairs) : [], ...(books ? { books } : {}),
  };
}

/** The books for `BidsBooks`, from the deal's weeks in the office's last eight; null while another big Saturday is due first. */
function booksOf(world: World, c: Constants, endWeek: number): BidsBooks | null {
  const p = world.promotion!, tv = world.tv, home = world.towns[0]!;
  // The new market's Saturday is counted on its own (`marketNight`), so it doesn't hold the figure back.
  for (let wk = world.week + 1; wk < endWeek; wk++) if (wk !== world.bids?.market?.week && calendarWeek(wk, world.saturdays).isBigShowWeek) return null;
  const weeks = world.history.filter((h) => h.week >= (tv?.from ?? 0));
  // A week's net without its broadcast's money, and without what the event budget took or gave back.
  const live = (h: (typeof weeks)[number]) => h.net - (tv ? tv.fee - tv.production : 0) + (h.oneTime ?? 0) - (h.oneTimeIn ?? 0);
  const road = weeks.filter((h) => h.shows.every((s) => s.kind === 'loop'));
  const big = [...weeks].reverse().find((h) => h.shows.some((s) => s.kind !== 'loop' && s.townId === home.id));
  const night = big?.shows.find((s) => s.kind !== 'loop' && s.townId === home.id);
  if (!road.length || !big || !night?.gate || !night.attendance) return null;
  const terms = (seats: number) => hallFee(world.halls, seats), share = (seats: number) => terms(seats)?.share ?? c.RENT_GATE_SHARE;
  const keep = 1 - night.payoffPool / night.gate - share(home.capacity), perHead = night.concessions / night.attendance;
  const crew = new Set(night.lineup.flatMap((m) => m.wrestlers)).size + 2;
  return {
    week: road.reduce((a, h) => a + live(h), 0) / road.length,
    bigWeek: live(big) - keep * night.gate - night.concessions,
    keep, perHead, seats: home.capacity,
    marketCosts: world.market ? rent(cents(0), c, terms(world.market.capacity)) + travel(crew, p.staff.owner.grades.financialMgmt, c) + production(p.dials.production, c) : 0,
  };
}

/**
 * On the last week replace November's road receipts with this week's at the draft price.
 * A sellout puts only a lower bound on demand. In those towns take the high end of the
 * existing forecast and state the assumption. Keep November's fixed costs in the estimate.
 */
export function classicRoad(f: BidsFigures, view: OwnerView, price: number, c: Constants): BidsFigures {
  if (!f.bars.moneyGate || !f.books || f.week !== f.bids.endWeek) return f;
  const big = [...view.history].reverse().find(h => h.shows.some(s => s.kind !== 'loop' && !f.away.includes(s.townId) && s.townId !== f.market?.id));
  const loop = big?.shows.filter(s => s.kind === 'loop');
  if (!loop?.length) return f;
  const road = priceForecast(view, cents(price), c, loop.map(s => s.townId));
  if (!road || road.towns.length !== loop.length) return f;
  const old = loop.reduce((sum, s) => sum + s.gate + s.concessions - s.payoffPool - s.rent, 0);
  const recent = view.history.slice(-WEEKS_READ).flatMap(h => h.shows);
  const extra = road.towns.reduce((sum, t) => sum + (recent.some(s => s.kind === 'loop' && s.townId === t.townId && s.attendance === t.capacity) ? t.high - t.mid : 0), 0);
  const take = road.take.mid + extra * (price * f.books.keep + f.books.perHead);
  return { ...f, books: { ...f.books, bigWeek: f.books.bigWeek + take - old, repeatSellouts: extra > 0 } };
}

/** A plan's checkpoint, as it stands this week. */
export interface BidsCheckpoint {
  readonly metric: 'record' | 'face' | 'market' | 'money';
  /** The week it should be met by. */
  readonly week: number;
  readonly target: number;
  /** Where it stands now (null before there's a figure). */
  readonly now: number | null;
  /** 'ahead' met already; 'on' still possible on the plan's pace; 'behind' slipping; 'lost' out of reach. */
  readonly state: 'ahead' | 'on' | 'behind' | 'lost';
}

export interface BidsPlanAdvice {
  readonly id: BidsPlanId;
  /** The deal the plan takes, and the counter it sends first (null: none). */
  readonly offer: OfferId | 'local';
  readonly counter: { readonly offer: OfferId; readonly term: CounterId } | null;
  /** The face plan's wrestler. */
  readonly face?: string;
  /** What the plan's deal is worth in the run and after it (cents), on the letter's terms and if the counter is agreed. */
  readonly money: { readonly letter: number; readonly countered: number };
  readonly checkpoint: BidsCheckpoint | null;
  /** Whether the plan can still be followed (a deal it needs has gone, or its ending is out of reach). */
  readonly open: boolean;
  /** This week's word on the bids for the plan (null: nothing to send). */
  readonly decision: BidsDecision | null;
}

/**
 * Why the advice recommends its plan: 'reach' the hour's strong towns against the face's need (and whether that counts
 * the fourth station: asked for, or agreed), before the answer or with no plan chosen; 'kept' the plan the owner chose,
 * still open; 'switch' the plan chosen can't make its ending, and another on the same deal still can; 'lost' the plan
 * chosen can't, and no plan can (the 0.57.0 review: never "kept" then); 'deal' no plan chosen, or one chosen for another
 * deal than the one taken: the plan the deal taken leaves open; 'none' no plan's ending is open on the deal taken.
 */
export type BidsWhy =
  | { readonly kind: 'reach'; readonly strong: number; readonly need: number; readonly countered: boolean }
  | { readonly kind: 'kept'; readonly plan: BidsPlanId }
  | { readonly kind: 'switch'; readonly from: BidsPlanId; readonly to: BidsPlanId }
  | { readonly kind: 'lost'; readonly plan: BidsPlanId }
  | { readonly kind: 'deal'; readonly plan: BidsPlanId }
  | { readonly kind: 'none' };

export interface BidsAdvice {
  readonly plans: Readonly<Record<BidsPlanId, BidsPlanAdvice>>;
  readonly recommended: BidsPlanId;
  readonly why: BidsWhy;
}

const DEAL_OF: Record<BidsPlanId, OfferId> = { money: 'network', face: 'challenger', market: 'network' };

/** A deal's money in the run and its guaranteed weeks after it (cents), taken in `week`: a week's net each broadcast week. */
export function dealMoney(o: Pick<NetworkOffer, 'fee' | 'production' | 'weeks'>, week: number, endWeek: number): number {
  const from = week + 1, until = from + o.weeks - 1;
  const inRun = Math.max(0, Math.min(until, endWeek) - from + 1), after = Math.max(0, until - Math.max(endWeek, from - 1));
  return (inRun + after) * (o.fee - o.production);
}

/** The counter on an offer that adds the most money (ties to the first), with what it would be worth. */
function richestCounter(o: NetworkOffer, week: number, endWeek: number): { term: CounterId; money: number } | null {
  let best: { term: CounterId; money: number } | null = null;
  for (const t of o.counters) {
    const m = dealMoney({ ...o, ...t.terms }, week, endWeek);
    if (!best || m > best.money) best = { term: t.id, money: m };
  }
  return best;
}

/** A wrestler's recognition in his k-th best town besides home. */
export function kthKnown(tv: Television | undefined, away: readonly string[], id: string, k: number): number {
  return away.map((t) => tv?.recognition[id]?.[t] ?? 0).sort((a, b) => b - a)[k - 1] ?? 0;
}

/**
 * The face plan's wrestler: among the roster's bottom third by Star Power, the best Look as the office reads it; once
 * the deal is on the air, whoever is nearest the face ending, if he's ahead of that pick.
 */
export function faceCandidate(f: BidsFigures, chosen?: string): string | null {
  const bySp = [...f.roster].sort((a, b) => a.starPower - b.starPower || (a.id < b.id ? -1 : 1));
  const low = bySp.slice(0, Math.max(1, Math.floor(bySp.length / 3)));
  const pick = chosen && f.roster.some((w) => w.id === chosen) ? chosen : [...low].sort((a, b) => b.look - a.look || (a.id < b.id ? -1 : 1))[0]?.id ?? null;
  if (!pick || !f.tv?.network) return pick;
  const k = f.bars.faceTowns, known = (id: string) => kthKnown(f.tv, f.away, id, k);
  const lead = [...f.roster].sort((a, b) => known(b.id) - known(a.id) || (a.id < b.id ? -1 : 1))[0];
  return lead && known(lead.id) > known(pick) ? lead.id : pick;
}

/** The roster's top third by Star Power: the Classic's likely headliners, whose decisive results the air shouldn't show. */
export function classicStars(f: Pick<BidsFigures, 'roster'>): Set<string> {
  const bySp = [...f.roster].sort((a, b) => b.starPower - a.starPower || (a.id < b.id ? -1 : 1));
  return new Set(bySp.slice(0, Math.max(1, Math.floor(bySp.length / 3))).map((w) => w.id));
}

/** The new market's house as its viewers know the roster today: its two best known on top, the next two below. */
export function marketToday(f: BidsFigures): number {
  if (!f.market) return 0;
  const known = (id: string) => f.tv?.recognition[id]?.[f.market!.id] ?? 0;
  const top = [...f.roster].sort((a, b) => known(b.id) - known(a.id) || (a.id < b.id ? -1 : 1)).map((w) => w.id);
  const card = [...(top.length >= 4 ? [{ wrestlers: [top[2]!, top[3]!] as const }] : []), ...(top.length >= 2 ? [{ wrestlers: [top[0]!, top[1]!] as const }] : [])];
  return marketHouse(f.market.capacity, card, known, { price: f.saturdayPrice as never, c: f.pricing });
}

/** The money so far with what the deal on the air still pays in the run and after it. */
export function moneyOnPace(f: BidsFigures): number {
  const tv = f.tv, end = f.bids.endWeek;
  if (!tv) return f.net;
  const left = Math.max(0, Math.min(tv.until, end) - Math.max(f.week, tv.from) + 1);
  return f.net + left * (tv.fee - tv.production) + guaranteedAfter(tv, end).net;
}

/** The new market's Saturday as it would come out today (I469): its house, its gate, what it costs and what it clears (cents). */
export interface MarketNight { readonly house: number; readonly gate: number; readonly costs: number; readonly net: number }
export function marketNight(f: BidsFigures): MarketNight | null {
  if (!f.books || !f.market) return null;
  const house = marketToday(f), gate = house * f.saturdayPrice;
  const net = Math.round(gate * f.books.keep + house * f.books.perHead - f.books.marketCosts);
  return { house, gate, costs: gate + Math.round(house * f.books.perHead) - net, net };
}

/**
 * What the Classic has to gross for the money ending (I469): what's in hand and still to come before its doors open (the
 * money on pace, the road weeks left at their average, the Classic's own week at November's costs, and the new market's
 * Saturday if one is booked), against the bar. `made`: the line every ending needs is enough. `house`: a house the hall
 * holds gets there at Saturday's price. `beyond`: not even a full one. `market` is what the new
 * market's Saturday is counted for (null: none is due). Null until the books can answer.
 */
export interface ClassicNeed {
  readonly kind: 'made' | 'house' | 'beyond';
  /** The run's net before the Classic sells a ticket, the deal's guaranteed weeks counted, and the ending's bar (cents). */
  readonly before: number;
  readonly bar: number;
  readonly gate: number;
  readonly tickets: number;
  readonly price: number;
  readonly seats: number;
  readonly market: number | null;
}
export function classicNeed(f: BidsFigures, line: number): ClassicNeed | null {
  const k = f.books, price = f.saturdayPrice, end = f.bids.endWeek;
  if (!k || price <= 0 || f.week > end) return null;
  const due = f.bids.market && f.bids.market.week >= f.week && f.bids.market.week < end;
  const market = due ? marketNight(f)?.net ?? null : null, bar = f.bars.money;
  const before = Math.round(moneyOnPace(f) + k.week * (end - f.week) + k.bigWeek + (market ?? 0));
  const money = Math.max(0, Math.ceil((bar - before) / (price * k.keep + k.perHead))) * price;
  line = Math.max(line, f.bars.moneyGate ?? 0);
  const gate = Math.max(line, money);
  return { kind: money <= line ? 'made' : gate > k.seats * price ? 'beyond' : 'house', before, bar, gate, tickets: Math.ceil(gate / price), price, seats: k.seats, market };
}

/** Whether this week's episode is the counter's record: the letters open, a counter out or still possible, no answer yet. */
export const recordWeek = (f: Pick<BidsFigures, 'week' | 'bids'>): boolean => {
  const b = f.bids;
  return !b.chosen && f.week >= b.letters && (b.counter ? b.counter.agreed === undefined : f.week < b.deadline);
};

/** The deal the office is on, once answered (null: the letters are open). */
const taken = (b: BidsState): OfferId | 'local' | null => b.chosen?.offer ?? null;

/**
 * A plan's checkpoint this week. Before the answer, the counter's record: Channel 6's last episodes against its bar.
 * After: the face plan's wrestler at `faceCheck.level` in his `faceTowns`-th town by `faceCheck.week`, then at the face
 * bar by the run's last loop week; the market plan's estimate at `marketCheck.house` by `marketCheck.week`, then at the
 * market's bar by the last call; the money plan's net on pace for its bar from `moneyCheck.week`. 'lost' is a checkpoint
 * that can no longer be met: the last loop week below the face's own checkpoint, the last call passed below the bar. At
 * the last call itself a market short of the bar is 'behind', not lost (the 0.58.0 review): the price can still change
 * and the date can still be booked.
 */
function checkpointOf(plan: BidsPlanId, f: BidsFigures, face: string | null): BidsCheckpoint {
  const b = f.bids, A = BIDS_ADVICE;
  if (!b.chosen) {
    const eps = (f.tv?.episodes ?? []).slice(-3);
    const now = eps.length ? eps.reduce((a, e) => a + e.audience, 0) / eps.length : null;
    return { metric: 'record', week: b.letters, target: COUNTER_BAR, now, state: now === null || now >= COUNTER_BAR ? 'on' : 'behind' };
  }
  const lastLoop = b.endWeek - 1;
  if (plan === 'face') {
    const now = face ? kthKnown(f.tv, f.away, face, f.bars.faceTowns) : 0;
    if (now >= f.bars.faceRecognition) return { metric: 'face', week: lastLoop, target: f.bars.faceRecognition, now, state: 'ahead' };
    if (f.week <= A.faceCheck.week) return { metric: 'face', week: A.faceCheck.week, target: A.faceCheck.level, now, state: f.week === A.faceCheck.week && now < A.faceCheck.level ? 'behind' : 'on' };
    return { metric: 'face', week: lastLoop, target: f.bars.faceRecognition, now, state: now >= A.faceCheck.level ? 'on' : f.week >= lastLoop ? 'lost' : 'behind' };
  }
  if (plan === 'market') {
    const now = marketToday(f), bar = f.bars.marketHouse;
    if (b.market) return { metric: 'market', week: b.market.week, target: bar, now, state: now >= bar ? 'ahead' : 'behind' };
    const lastCall = (f.freeWeeks.at(-1) ?? f.week) - 1;
    if (now >= bar) return { metric: 'market', week: lastCall, target: bar, now, state: 'ahead' };
    if (f.week <= A.marketCheck.week) return { metric: 'market', week: A.marketCheck.week, target: A.marketCheck.house, now, state: f.week === A.marketCheck.week && now < A.marketCheck.house ? 'behind' : 'on' };
    return { metric: 'market', week: lastCall, target: bar, now, state: !f.freeWeeks.length ? 'lost' : f.week < lastCall && now >= A.marketCheck.house ? 'on' : 'behind' };
  }
  // Once the books can say what the Classic still has to bring (I469), the state is theirs: there without it, there with a
  // house the hall holds, or not even with a full one. Before that, the pace alone.
  const now = moneyOnPace(f), need = classicNeed(f, 0);
  const state = need && f.bars.moneyGate && need.tickets > need.seats ? 'behind' : need ? ({ made: 'ahead', house: 'on', beyond: 'behind' } as const)[need.kind] : now >= f.bars.money ? 'ahead' : f.week >= A.moneyCheck.week ? 'behind' : 'on';
  return { metric: 'money', week: A.moneyCheck.week, target: f.bars.money, now, state };
}

/** How many towns besides home a deal's stations reach strongly (0.75 or more: the letters' "strong"). */
export const strongTowns = (o: Pick<NetworkOffer, 'stations'>, away: readonly string[]): number =>
  away.filter((t) => o.stations.some((s) => (s.reach[t] ?? 0) >= STRONG)).length;
const STRONG = 0.75;

/**
 * A plan's word on the bids this week: its counter in the letters' week, its answer after, and at the last call (the
 * week before the last free week) the new market's Saturday in that week, the broadcasts having taught its viewers the
 * faces until then: the market plan books it when its estimate clears the bar, the money plan only by
 * `moneyMarketMargin` more. Booked with the answer instead, it drew less (`sim bids`, seeds 1–40).
 */
function decisionOf(plan: BidsPlanId, f: BidsFigures): BidsDecision | null {
  const b = f.bids, deal = DEAL_OF[plan], counter = counterOf(plan, b);
  const last = f.freeWeeks.at(-1);
  if (!b.chosen) {
    if (counter && !b.counter && f.week < b.deadline) return { counter };
    if (b.counter && b.counter.week === f.week) return null;
    return { accept: deal };
  }
  if (b.chosen.offer !== 'network' || b.market || !f.market || last === undefined) return null;
  // The last call: the week before the last free week. The market plan books when its estimate clears the bar; the money
  // plan only with a margin (a second ending, at no risk to the first).
  if (f.week < last - 1) return null;
  const est = marketToday(f), bar = f.bars.marketHouse;
  return (plan === 'market' && est >= bar) || (plan === 'money' && est >= bar * BIDS_ADVICE.moneyMarketMargin) ? { market: last } : null;
}

/** The counter a plan sends in the letters' week (null: none it can send). */
function counterOf(plan: BidsPlanId, b: BidsState): BidsPlanAdvice['counter'] {
  const deal = DEAL_OF[plan], o = offerTerms(b, deal);
  const term = plan === 'money' ? richestCounter(o, b.letters, b.endWeek)?.term ?? null : plan === 'face' ? 'station' : 'slot';
  return term && o.counters.some((c) => c.id === term) ? { offer: deal, term } : null;
}

/**
 * The three plans, the recommendation, and each plan's checkpoint and word this week (D201). `face` keeps the face
 * plan's wrestler once chosen; `following` is the plan the office follows.
 *
 * Before the answer the advice recommends the face plan when the hour, as it would stand, reaches `faceTowns` towns
 * besides home strongly: in the letters' week, with the fourth station the face plan counters for; after the counter's
 * answer, on the terms it left. Otherwise the new market. After the answer it keeps to the plan chosen until that
 * plan's checkpoint is lost, then moves to a plan on the same deal that can still make its ending; with no plan chosen,
 * it recommends one the deal taken leaves open.
 */
export function bidsAdvice(f: BidsFigures, opts: { face?: string; following?: BidsPlanId } = {}): BidsAdvice {
  const b = f.bids, out = {} as Record<BidsPlanId, BidsPlanAdvice>;
  const face = faceCandidate(f, opts.face);
  const t = taken(b);
  for (const id of BIDS_PLANS) {
    // The money plan rides whichever network was taken (its broadcasts the booker's); before the answer, the richest.
    const deal = id === 'money' && t && t !== 'local' ? t : DEAL_OF[id], o = offerTerms(b, deal), counter = counterOf(id, b);
    const countered = counter ? dealMoney({ ...o, ...(o.counters.find((c) => c.id === counter.term)?.terms ?? {}) }, b.letters, b.endWeek) : dealMoney(o, b.letters, b.endWeek);
    const cp = checkpointOf(id, f, face);
    const open = (t === null || t === deal) && cp.state !== 'lost';
    out[id] = { id, offer: deal, counter, ...(id === 'face' && face ? { face } : {}), money: { letter: dealMoney(o, b.letters, b.endWeek), countered }, checkpoint: cp, open, decision: t === null || t === deal ? decisionOf(id, f) : null };
  }
  const following = opts.following;
  if (t !== null && following) {
    // Once the plan followed can't make its ending, the advice moves to one on the same deal that still can.
    if (!out[following].open) {
      const to = BIDS_PLANS.find((p) => p !== following && out[p].open && out[p].offer === out[following].offer);
      if (to) return { plans: out, recommended: to, why: { kind: 'switch', from: following, to } };
      // A plan chosen for one deal, with another taken by hand (the 0.57.0 review): the plans the deal taken leaves open.
      const open = BIDS_PLANS.find((p) => out[p].open);
      if (open) return { plans: out, recommended: open, why: { kind: 'deal', plan: open } };
      return { plans: out, recommended: following, why: { kind: 'lost', plan: following } };
    }
    return { plans: out, recommended: following, why: { kind: 'kept', plan: following } };
  }
  // The hour as it would stand: with the face plan's counter while it can still go out, else on the terms it left.
  const hour = offerTerms(b, 'challenger'), station = hour.counters.find((c) => c.id === 'station');
  const pending = !b.counter && f.week < b.deadline && !!station;
  const strong = strongTowns(pending ? { stations: station!.terms.stations ?? hour.stations } : hour, f.away);
  const reach: BidsAdvice = strong >= f.bars.faceTowns
    ? { plans: out, recommended: 'face', why: { kind: 'reach', strong, need: f.bars.faceTowns, countered: pending || b.counter?.agreed === true } }
    : { plans: out, recommended: 'market', why: { kind: 'reach', strong, need: f.bars.faceTowns, countered: false } };
  if (t === null || out[reach.recommended].open) return reach;
  // A deal taken with no plan chosen (the 0.57.0 review: a player who answered by hand): the plans that deal leaves open.
  const open = BIDS_PLANS.find((p) => out[p].open);
  return open ? { plans: out, recommended: open, why: { kind: 'deal', plan: open } } : { plans: out, recommended: reach.recommended, why: { kind: 'none' } };
}

/**
 * The plan's broadcast this week (null: the booker's). `card` is the week's loop card in running order, main event last,
 * with each bout's finish; `bouts` the slot's room.
 */
export function bidsBroadcast(plan: BidsPlanId, f: BidsFigures, card: ReadonlyArray<{ readonly id: string; readonly wrestlers: readonly [string, string]; readonly finish?: string }>, bouts: 1 | 2, opts: { face?: string; /** The plan's checkpoint is behind: the broadcast carries its fix. */ behind?: boolean } = {}): BroadcastPick | null {
  if (!card.length) return null;
  const same = (p: readonly [string, string], q: readonly [string, string]) => (p[0] === q[0] && p[1] === q[1]) || (p[0] === q[1] && p[1] === q[0]);
  const sp = (id: string) => f.roster.find((w) => w.id === id)?.starPower ?? 0;
  if (recordWeek(f)) {
    // Every plan's counter is answered by the record: this week's audience on Channel 6. The biggest stars' bout (the
    // main event too) that settles no likely headliner, and the best talker on the card.
    const pairSp = (m: (typeof card)[number]) => sp(m.wrestlers[0]) + sp(m.wrestlers[1]);
    const bout = [...card].filter((m) => !((m.finish === 'clean' || m.finish === 'dirty') && f.guard.some((p) => same(p, m.wrestlers))))
      .sort((a, b) => pairSp(b) - pairSp(a) || (a.id < b.id ? -1 : 1))[0] ?? null;
    const talk = (id: string) => f.roster.find((w) => w.id === id)?.talk ?? 0;
    const voice = [...new Set(card.flatMap((x) => [...x.wrestlers]))].sort((a, b) => talk(b) - talk(a) || (a < b ? -1 : 1))[0] ?? null;
    return { matchId: bout?.id ?? null, interview: voice, ...(bouts === 2 ? { second: null } : {}) };
  }
  if (plan === 'money' || !f.tv?.network) return null;
  // The market plan shows the main event whatever it settles: the new market's house is the main event's two (sim bids).
  // The face plan also keeps off a decisive result between two of the Classic's likely headliners (the top third).
  const stars = plan === 'face' ? classicStars(f) : new Set<string>();
  const guard = plan === 'market' ? [] : f.guard;
  const settles = (m: (typeof card)[number]) => (m.finish === 'clean' || m.finish === 'dirty') && (guard.some((p) => same(p, m.wrestlers)) || (stars.has(m.wrestlers[0]) && stars.has(m.wrestlers[1])));
  if (plan === 'face') {
    // Like the booker, never the main event (its result is the house's to sell, and the Classic's pairing is often
    // in it): the face's bout below it, and the hour's other bout the highest below it that settles nothing guarded.
    const face = faceCandidate(f, opts.face);
    const below = card.length >= 2 ? [...card].slice(0, -1).reverse() : [...card];
    const m = face ? below.find((x) => x.wrestlers.includes(face) && !settles(x)) : undefined;
    const top = below.find((x) => x.id !== m?.id && !settles(x)) ?? null;
    if (!face || (!m && !top)) return null;
    const first = m ?? top!, other = bouts === 2 ? (m ? top : below.find((x) => x.id !== first.id && !settles(x)) ?? null) : undefined;
    const voice = card.some((x) => x.wrestlers.includes(face)) ? face : null;
    return { matchId: first.id, interview: voice, ...(other !== undefined ? { second: other?.id ?? null } : {}) };
  }
  const main = [...card].reverse().find((x) => !settles(x)) ?? null;
  const star = [...new Set(card.flatMap((x) => [...x.wrestlers]))].sort((a, b) => sp(b) - sp(a) || (a < b ? -1 : 1))[0] ?? null;
  // The fix when the estimate slips: the main event's less known man in the new market talks, so both are known there.
  const known = (id: string) => (f.market ? f.tv?.recognition[id]?.[f.market.id] ?? 0 : 0);
  const voice = opts.behind && main ? [...main.wrestlers].sort((a, b) => known(a) - known(b) || (a < b ? -1 : 1))[0]! : star;
  return { matchId: main?.id ?? null, interview: voice, ...(bouts === 2 ? { second: null } : {}) };
}

/** The new market's floor as a house (for the page's lines): the curious who come knowing no one. */
export const marketFloorHouse = (capacity: number): number => Math.round(MARKET.floor * capacity);

/**
 * The Television Bids at the Office (D197, docs/TV-BIDS-PLAN.md step 3): the two letters' terms as the office reads
 * them, the owner's word on them from the page's draft to the engine's ask, the Classic's memory of what the air gave
 * away, and the lines the week's results tell. Pure, so it can be tested on its own.
 */
import { goalMoney } from './story-goals';
import {
  GIVEN_CAP, GIVEN_CLEAN, GIVEN_DIRTY, MARKET, bidsProblems, calendarWeek, counterScore, givenKey, givenSince, guaranteedAfter, marketHouse, offerTerms, reachesMarket,
  type AddedSaturday, type BidsDecision, type Cents, type BidsState, type ClassicNeed, type MarketNight, type CounterId, type FinishType, type NetworkOffer, type OfferId, type Television,
} from '@payoff/engine';

/** The Office's draft of the owner's word on the bids: an answer, a counter (instead of an answer), the new market's Saturday. */
export interface BidsDraft { accept?: OfferId | 'local'; counter?: { offer: OfferId; term: CounterId }; market?: number }

/** Saturday's stepper recentres after every click, so its current top step is not a cap. */
export function classicPriceWarning(seats: number, price: number, gate: number, step: number): string | null {
  if (seats * price >= gate) return null;
  const lowest = Math.ceil(gate / (seats * step)) * step;
  const at = (p: number) => `$${(p / 100).toFixed(2)}`;
  const next = Number.isSafeInteger(lowest) ? `${at(lowest)} is the lowest price that can reach it.` : 'No price can reach it.';
  return `A full house at ${at(price)} brings in ${goalMoney(seats * price)}. The money ending asks for ${goalMoney(gate)} at the Classic. ${next}`;
}

const dollars = (cents: number) => `${cents < 0 ? '−' : ''}$${Math.round(Math.abs(cents) / 100).toLocaleString('en-US')}`;

/**
 * The deal's broadcasts that air before a Saturday show in `week`, the deal starting in `from` (its first week). Each
 * airs on a Saturday, after that night's show, so the first week's Saturday comes before any (the 0.54.0 packet).
 */
export const broadcastsBefore = (week: number, from: number): number => Math.max(0, week - from);
/** "before the first broadcast", "after 1 broadcast", "after 3 broadcasts". */
export const broadcastsWord = (n: number): string => (n === 0 ? 'before the first broadcast' : `after ${n} broadcast${n === 1 ? '' : 's'}`);

/**
 * A Saturday in the new market with nobody there known yet (the 0.54.0 packet): its house is the market's floor, moved
 * by the price. Says so, with the gate against the hall's rent, and whether the gate falls short of it.
 */
export function marketFloorLine(capacity: number, price: number, rent: number, c: MarketPricing): { text: string; short: boolean } {
  const house = marketHouse(capacity, [], () => 0, { price: price as Cents, c });
  const gate = Math.round(house * price);
  const short = gate < rent;
  return { short, text: `Nobody there knows the faces before the first broadcast: about ${house.toLocaleString('en-US')} of ${capacity.toLocaleString('en-US')} at $${(price / 100).toFixed(2)} (${Math.round(MARKET.floor * 100)}% of the hall at $1.50), a gate of about ${dollars(gate)} against the hall's ${dollars(rent)}${short ? ': a loss before anyone is paid' : ''}.` };
}
/** "$7,400" to the nearest hundred: the money still to come is an estimate, and reads as one. */
const nearly = (cents: number) => dollars(Math.round(Math.abs(cents) / 10_000) * 10_000);

/**
 * What the Classic must gross for the money ending (I469): `hand`, what's there before it sells a ticket; `need`, what
 * that leaves the Classic, in dollars and in tickets at Saturday's price; `last`, the same after the week's own line has
 * said what every ending needs.
 */
export function classicLines(n: ClassicNeed, market: string, moneyGate?: number): { hand: string; need: string; last: string } {
  const at = `$${(n.price / 100).toFixed(2)}`, over = `more than a full house pays at ${at}.`;
  const counted = n.market === null ? '' : Math.abs(n.market) < 5_000 ? ` The Saturday in ${market} about pays for itself.`
    : ` That counts ${n.market > 0 ? `about ${nearly(n.market)} from` : `a loss of about ${nearly(n.market)} on`} the Saturday in ${market}.`;
  const hand = `About ${nearly(n.before)}${n.before < 0 ? ' down' : ''} before the Classic sells a ticket; the ending needs ${dollars(n.bar)}.${counted}`;
  if (moneyGate !== undefined) {
    const minimum = n.gate === moneyGate;
    const gate = minimum ? `the minimum gate of ${goalMoney(n.gate)}` : `about ${nearly(n.gate)} after allowing for pay`;
    const paid = n.tickets > n.seats ? `more than a full house at ${at}` : `${n.tickets.toLocaleString('en-US')} tickets at ${at}`;
    const need = `The Classic needs ${gate} (${paid}).`;
    return { hand, need, last: `To clear ${goalMoney(n.bar)} including guarantees, the money ending needs ${gate} (${paid}).` };
  }
  // The Saturday price's own row says that line in tickets.
  if (n.kind === 'made') return { hand, need: `So the Classic only has to gross the ${dollars(n.gate)} every ending needs.`, last: 'The money ending needs no more than that.' };
  const gate = nearly(n.gate), tickets = Math.min(n.seats, Math.ceil(n.tickets / 10) * 10).toLocaleString('en-US');
  if (n.kind === 'house') return { hand, need: `After the wrestlers' share, the Classic has to gross about ${gate}: ${tickets} tickets at ${at}.`, last: `The money ending needs about ${gate}: ${tickets} tickets.` };
  return { hand, need: `After the wrestlers' share, the Classic would have to gross about ${gate}, ${over}`, last: `The money ending needs about ${gate}, ${over}` };
}

/** Booking the new market at the last call with the house still short (I469): what it would bring and cost, no advice. */
export function marketAnyway(n: MarketNight): string {
  // The costs are the other two apart, so the three add up as printed.
  const hundreds = (cents: number) => Math.round(cents / 10_000) * 10_000, takes = hundreds(n.costs + n.net), net = hundreds(n.net);
  const out = net ? `about ${nearly(takes - net)}: a ${net > 0 ? 'profit' : 'loss'} of about ${nearly(net)}` : 'about the same';
  return `Booked anyway, it takes in about ${nearly(takes)} and costs ${out}.`;
}
/** The price terms `marketHouse` reads. */
export type MarketPricing = { readonly LAMBDA: number; readonly PRICE_REF: number };

/** Whether the letters are open in `week`: from the letters to the deadline, until the office has answered. */
export const bidsOpen = (bids: BidsState | undefined, week: number): boolean => !!bids && !bids.chosen && week >= bids.letters && week <= bids.deadline;
/** Whether a counter can still go out in `week`: the letters open, before the deadline week, and none sent. */
export const counterOpen = (bids: BidsState | undefined, week: number): boolean => bidsOpen(bids, week) && week < bids!.deadline && !bids!.counter;
/** Whether the counter sent this week is still out (answered at the week's end). */
export const counterOut = (bids: BidsState | undefined, week: number): boolean => !!bids?.counter && bids.counter.week === week && bids.counter.agreed === undefined;

/** The offer the office has taken, or would take with this draft: a network's id, or null (local, or no answer yet). */
export function takenOffer(bids: BidsState | undefined, d: BidsDraft | undefined): OfferId | null {
  const x = bids?.chosen?.offer ?? d?.accept;
  return x && x !== 'local' ? x : null;
}

/**
 * Whether the new market's Saturday can be booked in `week`: a deal reaching it taken (or being taken this week), and
 * no Saturday booked there yet.
 */
export function marketOpen(bids: BidsState | undefined, d: BidsDraft | undefined, marketId: string | undefined, week: number): boolean {
  if (!bids || bids.market || !marketId || week >= bids.endWeek - 1) return false;
  const id = takenOffer(bids, d);
  return !!id && reachesMarket({ station: { name: '', callSign: '', reach: reachOf(offerTerms(bids, id)) } }, marketId);
}

/** The weeks the new market's Saturday can fall in, after `week` and before the run's end, on a week without a big Saturday. */
export const marketWeeks = (bids: BidsState, week: number, isBigShowWeek: (wk: number) => boolean): number[] => {
  const out: number[] = [];
  for (let wk = week + 1; wk < bids.endWeek; wk++) if (!isBigShowWeek(wk)) out.push(wk);
  return out;
};

/**
 * The engine's ask from the Office's draft, or null when the draft changes nothing this week. A counter goes out alone
 * (no answer in the same week); the market Saturday rides along with an answer or on its own once a network is taken.
 */
export function bidsAskOf(d: BidsDraft | undefined, bids: BidsState | undefined, week: number, opts: { marketId?: string; tv?: Television; saturdays?: readonly AddedSaturday[] } = {}): BidsDecision | null {
  if (!d || !bids) return null;
  const counter = d.counter && counterOpen(bids, week) && !d.accept ? d.counter : undefined;
  const accept = !counter && d.accept && bidsOpen(bids, week) && !counterOut(bids, week) ? d.accept : undefined;
  const market = !counter && d.market !== undefined && marketOpen(bids, accept ? { accept } : undefined, opts.marketId, week) ? d.market : undefined;
  const ask: BidsDecision = { ...(counter ? { counter } : {}), ...(accept ? { accept } : {}), ...(market !== undefined ? { market } : {}) };
  if (!ask.counter && !ask.accept && ask.market === undefined) return null;
  return bidsProblems(ask, bids, week, { ...(opts.tv ? { tv: opts.tv } : {}), ...(opts.marketId ? { marketId: opts.marketId } : {}), endWeek: bids.endWeek, ...(opts.saturdays ? { saturdays: opts.saturdays } : {}) }).length ? null : ask;
}

/** The Office's draft from an ask already made, so Change reopens it as it was set. */
export const bidsDraftOf = (ask: BidsDecision): BidsDraft => ({
  ...(ask.accept ? { accept: ask.accept } : {}), ...(ask.counter ? { counter: { ...ask.counter } } : {}), ...(ask.market !== undefined ? { market: ask.market } : {}),
});

/** A deal's reach in each town: the best of its stations there. */
export function reachOf(offer: Pick<NetworkOffer, 'stations'>): Record<string, number> {
  const out: Record<string, number> = {};
  for (const s of offer.stations) for (const [t, r] of Object.entries(s.reach)) out[t] = Math.max(out[t] ?? 0, r);
  return out;
}

export const slotHours = (label: string): string => label.replace(/^Saturday /, '').replace(/:00\b/g, '');
export const slotLimit = (bouts: number): string => `${bouts === 2 ? 'Two bouts' : 'One bout'} and one interview`;

/** Pass the offer as it stands after the network's answer, never a proposed change. */
export function offerSummary(o: NetworkOffer, market?: { id: string; name: string }) {
  const count = o.stations.length;
  const extra = market && (reachOf(o)[market.id] ?? 0) > 0 ? `, including ${market.name}` : '';
  return {
    name: o.name.replace(/^the /i, '').replace(/ (Television Network|Broadcasting Company)$/, ''),
    slot: slotHours(o.slot.label), limit: slotLimit(o.slot.bouts),
    reach: `${count} station${count === 1 ? '' : 's'}${extra}`, weeks: `${o.weeks} week${o.weeks === 1 ? '' : 's'}`, fee: dollars(o.fee),
  };
}

/** The complete term stays beside the selector, including on a narrow phone. */
export function counterLabel(o: NetworkOffer, c: NetworkOffer['counters'][number]): string {
  const { slot, weeks, fee, stations } = c.terms;
  const term = slot ? slotHours(slot.label) : weeks ? `${weeks} weeks` : fee ? `${dollars(fee)}/week` : stations?.at(-1)?.name ?? c.label;
  return `${offerSummary(o).name} · ${term}`;
}

export const originalOffer = (deadline: number): string =>
  `The original offer stands through Week ${calendarWeek(deadline).weekOfYear}.`;

/** A reach in a word, as the letters put it: "strong", "fair", "weak". */
export const reachWord = (r: number): string => (r >= 0.75 ? 'strong' : r >= 0.4 ? 'fair' : 'weak');

/**
 * The new market apart from the circuit (backlog 67): whether a deal reaches it, and so whether its Saturday can be
 * booked, in a line: "Port Adair, fair: its Saturday can be booked once you sign", or "not reached: no Saturday there".
 */
export function marketReachText(reach: Readonly<Record<string, number>>, market: { id: string; name: string } | undefined, signed: boolean): string | null {
  if (!market) return null;
  const r = reach[market.id] ?? 0;
  return r > 0 ? `${market.name}, ${reachWord(r)}: its Saturday can be booked ${signed ? 'now' : 'once you sign'}` : `${market.name} not reached: no Saturday there on this deal`;
}

/** The towns an offer reaches in a line, strongest first: "Port Quinlan strong, Millbrook fair, Fairview weak". */
export function reachText(reach: Readonly<Record<string, number>>, towns: ReadonlyArray<{ id: string; name: string }>): string {
  return towns.filter((t) => (reach[t.id] ?? 0) > 0).sort((a, b) => (reach[b.id] ?? 0) - (reach[a.id] ?? 0)).map((t) => `${t.name} ${reachWord(reach[t.id]!)}`).join(', ') || 'none of the towns';
}

/** An offer's money in a line: the fee, the production, and the net each broadcast week. */
export function moneyText(o: Pick<NetworkOffer, 'fee' | 'production'>): string {
  const net = o.fee - o.production;
  return `${dollars(o.fee)} a week from the network against ${dollars(o.production)} to produce it: ${net >= 0 ? `${dollars(net)} a week to the office` : `${dollars(-net)} a week out of pocket`}`;
}

/** The guaranteed weeks an offer taken in `week` would still owe after the run's last week, and what they'd net. */
export function afterRun(o: Pick<NetworkOffer, 'weeks' | 'fee' | 'production'>, week: number, endWeek: number): { weeks: number; net: number } {
  const from = week + 1, until = from + o.weeks - 1;
  const weeks = Math.max(0, until - Math.max(endWeek, from - 1));
  return { weeks, net: weeks * (o.fee - o.production) };
}

/** The deal on the air's guaranteed weeks after the run (the money ending counts them), as the engine counts them. */
export const afterRunOf = (tv: Television | undefined, endWeek: number) => guaranteedAfter(tv, endWeek);

/** The record a counter is answered by, so far: Channel 6's average audience since the letters, through `week`. */
export const recordSoFar = (tv: Television | undefined, letters: number, week: number): number => counterScore(tv, letters, week);

/**
 * What the air has given away of a pairing's Classic (D197, I278): the share less the Classic draws for it in the deal's
 * strongest town, from the results it aired since the letters (the engine's `givenSince`, before the deal's reach).
 */
export function givenAway(tv: Television | undefined, letters: number, week: number, a: string, b: string): number {
  return tv ? givenSince(tv, letters, week)[givenKey(a, b)] ?? 0 : 0;
}

export const lossPct = (share: number): string => `${Math.round(share * 100_000) / 1_000}%`;

/** The Classic takes its own cut of this pairing's draw, separate from a rematch in the next two weeks. */
export function classicLoss(share: number, finish: FinishType, reach: number): string | null {
  if (!reach || (finish !== 'clean' && finish !== 'dirty')) return null;
  const next = Math.min(GIVEN_CAP, share + (finish === 'clean' ? GIVEN_CLEAN : GIVEN_DIRTY));
  const before = share > 0 && share < next ? `${lossPct(share * reach)} → ` : '';
  return `${before}${lossPct(next * reach)} less draw at the Classic${share >= GIVEN_CAP ? ' (at the cap)' : ''}`;
}

export const classicRules = (reach: number): string =>
  `A clean win costs that pairing ${lossPct(GIVEN_CLEAN)} of its Classic draw, a dirty win ${lossPct(GIVEN_DIRTY)}. The cap is ${lossPct(GIVEN_CAP)} before reach. At ${lossPct(reach)} reach in the Classic’s town the most it can lose is ${lossPct(GIVEN_CAP * reach)}. A draw or disqualification adds nothing to the loss.`;

/** Every pairing the air has given away since the letters, most first: [a, b, share]. */
export function givenList(tv: Television | undefined, letters: number, week: number): Array<{ a: string; b: string; share: number }> {
  if (!tv) return [];
  return Object.entries(givenSince(tv, letters, week)).filter(([, v]) => v > 0)
    .map(([k, share]) => { const [a, b] = k.split('|') as [string, string]; return { a, b, share }; })
    .sort((x, y) => y.share - x.share || (x.a < y.a ? -1 : 1));
}

/** The new market's house for a card's leading bouts, from what its viewers know (the engine's own rule). */
export const marketEstimate = (capacity: number, card: ReadonlyArray<{ readonly wrestlers: readonly [string, string] }>, known: (id: string) => number): number => marketHouse(capacity, card, known);

/** The week's word on the bids, as the results tell it (the tv_bid_* events). */
export function bidsEventLine(type: string, p: Record<string, unknown>, offerName: (id: string) => string, term: (offer: string, id: string) => string, marketName: string, weekLabel: (wk: number) => string, deadline?: number): string | null {
  const Name = (id: string) => offerName(id).replace(/^./, (x) => x.toUpperCase());
  // A term that ends in "p.m." ends the sentence itself.
  const stop = (s: string) => (s.endsWith('.') ? s : `${s}.`);
  switch (type) {
    case 'tv_bid_counter': return stop(`The office countered ${offerName(String(p.offer))}, asking for ${term(String(p.offer), String(p.term))}`);
    case 'tv_bid_answer': return p.agreed
      ? `${Name(String(p.offer))} agreed to ${term(String(p.offer), String(p.term))}: Channel 6's audience since the letters averaged ${Number(p.score).toFixed(2)}, ${p.score === p.bar ? 'matching' : 'over'} the ${Number(p.bar).toFixed(1)} it wanted.`
      : `${Name(String(p.offer))} turned the counter down: Channel 6's audience since the letters averaged ${Number(p.score).toFixed(2)}, under the ${Number(p.bar).toFixed(1)} it wanted. ${deadline ? originalOffer(deadline) : "The original offer stands."}`;
    case 'tv_bid_choice': return p.offer === 'local'
      ? (p.answered ? 'The office stayed with Channel 6.' : 'The deadline passed without an answer: the office stays with Channel 6.')
      : `The office took ${offerName(String(p.offer))}'s offer: its first broadcast is ${weekLabel(Number(p.from))}, and Channel 6's broadcast this week was the last.`;
    case 'tv_bid_market': return `The office booked a Saturday in ${marketName}, ${weekLabel(Number(p.week))}.`;
    default: return null;
  }
}

/**
 * What the booker would put on the air (I439): the audience while the station's number is in doubt, and once he has a
 * lead, whatever is worth the most to the office. He reckons on the office's own read of each broadcast.
 */
import type { AirReason } from '../sim/broadcast';
import { AIR, chancesOf, signalOf, sizesOf } from '../sim/broadcast';
import { reachesAt, type AirChoice, type AirOffer, type AirOption, type AirWhy, type OfferContext } from '../sim/broadcast-offers';
import { heatMoved, heatValue, pairKey } from '../rel/relationships';
import { RENEW_BAR, renewalCount } from '../sim/tv';
import { saturdayBump } from './owner';

export const PICK = {
  /** How far over the station's number he wants to be before he spends any of it. */
  LEAD: 0.4,
  /** Dollars: 1.00 of heat, a point of Star Power, a ticket sold at its price, a point of a town's popularity, a viewer point the station's count is short of. */
  WORTH: { heat: 900, power: 2, want: 1, popularity: 250, audience: 40 },
} as const;

/** Each result is weighed at this many marks, out to this many widths from the middle. */
const POINTS = 12, WIDE = 5;

/** Where the station's count stands this week, and the audience that keeps it where he wants it: null when this week isn't one it will judge. */
function counting(ctx: OfferContext): { average: number | null; need: number } | null {
  const r = renewalCount(ctx.tv, ctx.calendar.week);
  if (!r || ctx.calendar.week < r.first || ctx.calendar.week > r.by) return null;
  return { average: r.average, need: (r.counted.length + 1) * (RENEW_BAR + PICK.LEAD) - r.counted.reduce((a, e) => a + e.audience, 0) };
}

/** What more tickets at a show bring in, in dollars: seats still empty at its price, or a dearer Saturday when the office can still set it. */
function ticketsWorth(ctx: OfferContext, at: ReturnType<typeof reachesAt>[number], want: number): number {
  const lift = want * at.share, price = at.big ? ctx.prices.saturday : ctx.prices.road, c = ctx.constants;
  const more = at.ahead ? saturdayBump(lift, c) : 0;
  const crowd = (at.wanted * (1 + lift)) * Math.exp((-c.LAMBDA * more) / 100 / c.PRICE_REF);
  return (Math.min(at.seats, crowd) * (price + more) - Math.min(at.seats, at.wanted) * price) / 100;
}

/** What the office expects a broadcast to be worth to it, in dollars. */
export function airWorth(ctx: OfferContext, offer: AirOffer, option: AirOption): number {
  const { WORTH } = PICK, { reason } = offer, { mean, spread } = option.read, count = counting(ctx);
  const finish = option.matchId === null ? null : ctx.card.matches.find((m) => m.id === option.matchId)?.finish ?? null;
  const pair = option.names.length === 2 ? ctx.view.pairs.get(pairKey(option.names[0]!, option.names[1]!)) : undefined, feud = pair?.program ? pair : undefined;
  const shows = reachesAt(ctx, offer, option), signal = signalOf(ctx.tv.station.reach[offer.townId ?? ''] ?? 0);
  const at = (x: number): number => {
    const s = sizesOf(reason, option.form, x, finish);
    const heat = feud && s.heat !== undefined ? heatValue(feud.estBase, heatMoved({ base: feud.estBase, exponent: feud.exponent }, s.heat, ctx.constants)) - feud.estHeat : 0;
    const popularity = (s.popularity ?? 0) * signal, cost = AIR.ALSO.HATED * Math.max(0, popularity) * (option.hates?.length ?? 0);
    return WORTH.heat * heat + WORTH.power * (s.power ?? 0) + WORTH.popularity * (popularity - cost) + (count ? WORTH.audience * Math.min(0, s.audience! - count.need) : 0)
      + (s.want === undefined ? 0 : WORTH.want * shows.reduce((n, n1) => n + ticketsWorth(ctx, n1, s.want!), 0));
  };
  // Each result in turn, by its own chance: some of what a broadcast does jumps from one to the next.
  const edges = [mean - WIDE * spread, ...AIR.CUTS, mean + WIDE * spread], chances = chancesOf(mean, spread);
  return (['flop', 'fair', 'good', 'fire'] as const).reduce((worth, r, i) => {
    const low = Math.max(edges[i]!, edges[0]!), high = Math.min(edges[i + 1]!, edges[4]!);
    if (!(high > low)) return worth;
    let sum = 0, all = 0;
    for (let k = 0; k < POINTS; k++) {
      const x = low + ((high - low) * (k + 0.5)) / POINTS, w = Math.exp(-(((x - mean) / spread) ** 2) / 2);
      sum += w * at(x); all += w;
    }
    return all > 0 ? worth + (chances[r] * sum) / all : worth;
  }, 0);
}

/** His pick, and why. Of each offer he takes the one he'd put first. */
export function bookerAir(ctx: OfferContext, offers: readonly AirOffer[]): { choice: AirChoice; why: AirWhy } {
  const count = counting(ctx), average = count?.average ?? null, short = count !== null && (average === null || average < RENEW_BAR + PICK.LEAD);
  const pick = (short ? offers.find((o) => o.reason === 'audience') : undefined)
    ?? offers.map((offer) => ({ offer, worth: airWorth(ctx, offer, offer.options[0]!) })).reduce((a, b) => (b.worth > a.worth ? b : a)).offer;
  const first = pick.options[0]!, townId = pick.townId ?? pick.show?.townId, kind: AirWhy['kind'] = short ? 'station' : pick.reason satisfies AirReason;
  return {
    choice: { reason: pick.reason, option: first.id },
    why: { kind, ...(average !== null ? { average } : {}), names: first.names, ...(townId !== undefined ? { townId } : {}) },
  };
}

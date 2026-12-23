/**
 * The booker's pick for the air (I439): the station's number first, then whatever is worth the most to the office, on
 * what the office knows.
 */
import { describe, expect, it } from 'vitest';
import {
  AIR, DEFAULT_HOOKS, PICK, RENEW_BAR, airOffers, airWorth, bookerAir, pairKey, saturdayBump, signalOf, sizeAt, stepWeek, takeProposal, tick, weekNights,
  type AirChoice, type AirOffer, type AirOption, type AirReason, type Episode, type OfferContext, type WeekAnswers, type World,
} from '../src/index';
import { C, airCareer, cardOf, deskOf, feuding, playTo, spoke, tasting } from './air-career';

const worlds: World[] = [];
{ let w = playTo(airCareer(), 3); for (let k = 0; k < 18; k++) { worlds.push(w); w = playTo(w, w.week + 1); } }
const desks = worlds.map((w) => deskOf(w));
const plain = desks.find((d) => d.calendar.weekOfMonth === 1)!;
const pairOf = (ctx: OfferContext, k: number) => ctx.card.matches[k]!.wrestlers;
const of = (offers: readonly AirOffer[], reason: AirReason) => offers.find((o) => o.reason === reason)!;
/** The desk in the station's counted weeks, with these audiences on the board and nobody on it this week seen lately. */
const counting = (ctx: OfferContext, audiences: readonly number[]): OfferContext => {
  const now = ctx.calendar.week;
  const episodes = audiences.map((audience, k): Episode => ({ ...spoke(ctx, audiences.length - k + 1, 'nobody'), week: now - audiences.length + k, audience }));
  return { ...ctx, tv: { ...ctx.tv, status: 'pilot', from: now - 6, decide: now - audiences.length + 5, until: now + 40, episodes } };
};
/** The desk with the station's counted weeks still to come. */
const auditioning = (ctx: OfferContext, audience: number): OfferContext => ({ ...ctx, tv: { ...ctx.tv, status: 'pilot', from: ctx.calendar.week - 2, decide: ctx.calendar.week + 20, until: ctx.calendar.week + 40, episodes: [{ ...spoke(ctx, 1, 'nobody'), audience }] } });
/** Every hall full, so no road night is for sale. */
const full = (ctx: OfferContext): OfferContext => ({ ...ctx, wanted: Object.fromEntries(weekNights(ctx.calendar).map((n) => [`${ctx.calendar.week}/${n.day}`, ctx.towns[n.townIndex]!.capacity])) });
const reading = (o: AirOption, mean: number, spread = 1): AirOption => ({ ...o, read: { ...o.read, mean, spread } });

describe('the station’s number first', () => {
  it('below it he goes for the audience and says the number', () => {
    const ctx = counting(feuding(plain, pairOf(plain, 1)), [20, 19.2]), offers = airOffers(ctx), { choice, why } = bookerAir(ctx, offers);
    expect(choice).toEqual({ reason: 'audience', option: of(offers, 'audience').options[0]!.id });
    expect(why).toEqual({ kind: 'station', average: 19.6, names: of(offers, 'audience').options[0]!.names });
  });

  it('wants a little more than the number before he spends any', () => {
    const at = (average: number) => { const ctx = counting(feuding(plain, pairOf(plain, 1)), [average]); return bookerAir(ctx, airOffers(ctx)).why.kind; };
    expect(at(RENEW_BAR + PICK.LEAD - 0.01)).toBe('station');
    expect(at(RENEW_BAR + PICK.LEAD)).not.toBe('station');
  });

  it('goes for the audience on the first broadcast that counts, with no number to give', () => {
    const ctx = counting(plain, []), { choice, why } = bookerAir(ctx, airOffers(ctx));
    expect(choice.reason).toBe('audience');
    expect(why.kind).toBe('station');
    expect(why.average).toBeUndefined();
  });

  it('doesn’t mind the number while nothing counts', () => {
    const ctx = auditioning(full(feuding(plain, pairOf(plain, 1))), 12);
    expect(bookerAir(ctx, airOffers(ctx)).why.kind).not.toBe('station');
  });
});

describe('with a lead he spends it', () => {
  it('on a cool feud, with the big show three weeks off', () => {
    // The week as the booker booked it: his feuds are on the card, and a clean win on the air would cool one of them.
    const ctx = counting(full(plain), [24, 22]), offers = airOffers(ctx), { choice, why } = bookerAir(ctx, offers);
    expect(plain.calendar.weekOfMonth).toBe(1);
    expect(offers.map((o) => o.reason)).not.toContain('show');
    // The coolest of his feuds is the one he'd warm.
    const heat = (o: AirOption) => ctx.view.pairs.get(pairKey(o.names[0]!, o.names[1]!))!.estHeat;
    expect(of(offers, 'feud').options.map(heat)).toEqual(of(offers, 'feud').options.map(heat).sort((x, y) => x - y));
    expect(choice).toEqual({ reason: 'feud', option: of(offers, 'feud').options[0]!.id });
    expect(why).toEqual({ kind: 'feud', average: 23, names: of(offers, 'feud').options[0]!.names });
  });

  it('on whichever offer is worth most, by its own first option', () => {
    for (const d of desks) for (const ctx of [counting(d, [25, 25]), auditioning(d, 19)]) {
      const offers = airOffers(ctx), worth = offers.map((o) => airWorth(ctx, o, o.options[0]!)), top = offers[worth.indexOf(Math.max(...worth))]!, { choice, why } = bookerAir(ctx, offers);
      expect(choice).toEqual({ reason: top.reason, option: top.options[0]!.id });
      expect(why).toMatchObject({ kind: top.reason, names: top.options[0]!.names, ...(top.townId ?? top.show?.townId ? { townId: top.townId ?? top.show!.townId } : {}) });
    }
    // Not the same thing every week, with what has been on as it was.
    expect(new Set(desks.map((d) => { const ctx = { ...auditioning(d, 21), tv: { ...auditioning(d, 21).tv, episodes: d.tv.episodes } }; return bookerAir(ctx, airOffers(ctx)).choice.reason; })).size).toBeGreaterThan(1);
  });
});

describe('what a broadcast is worth to the office', () => {
  const [a, b] = pairOf(plain, 1), feud = feuding(plain, [a, b, 1.3]);
  const chance = (o: AirOption, size: (r: 'flop' | 'fair' | 'good' | 'fire') => number) => (['flop', 'fair', 'good', 'fire'] as const).reduce((n, r) => n + o.read.chances[r] * size(r), 0);

  it('doesn’t sell a full house he can’t charge more for', () => {
    // The week before the big Saturday, its hall sold three times over: only the price can move.
    const before = desks.find((d) => d.calendar.weekOfMonth === 3)!, ctx = auditioning(feuding(before, pairOf(before, 1)), 21);
    const show = of(airOffers(ctx), 'show'), option = show.options[0]!, { townId, day, seats } = show.show!, at = (offer: AirOffer, wanted: number, prices = ctx.prices) => airWorth({ ...ctx, prices, wanted: { [`${offer.show!.week}/${day}`]: wanted } }, offer, option);
    expect(show.show!.big).toBe(true);
    const signal = signalOf(ctx.tv.station.reach[townId]!), tonight: AirOffer = { ...show, show: { ...show.show!, week: ctx.calendar.week } };
    // In its own week the price is already set, so a full house has nothing left to sell.
    const rest = at(tonight, seats * 3);
    expect(at(tonight, seats * 3, { road: ctx.prices.road, saturday: ctx.prices.saturday * 10 } as never)).toBeCloseTo(rest, 6);
    const dearer = chance(option, (r) => (saturdayBump(AIR.SIZES.want[r][0] * signal, C) / 100) * seats);
    expect(dearer).toBeGreaterThan(0);
    expect(Math.abs(at(show, seats * 3) - rest - dearer)).toBeLessThan(dearer * 0.02);
    // With seats to fill, it's the seats.
    const half = Math.round(seats / 2), sold = chance(option, (r) => half * AIR.SIZES.want[r][0] * signal * (ctx.prices.saturday / 100));
    expect(Math.abs(at(tonight, half) - rest - sold)).toBeLessThan(sold * 0.02);
  });

  it('counts viewers only while the station does', () => {
    const o = airOffers(feud)[0]!, x = o.options[0]!, off = auditioning(feud, 21), on = counting(feud, [21]);
    const more = (ctx: OfferContext) => airWorth(ctx, o, reading(x, 1)) - airWorth(ctx, o, reading(x, 0));
    expect(more(on) - more(off)).toBeGreaterThan(PICK.WORTH.audience / 2);
    // Each point short of what keeps the count over the number he wants, and nothing for the rest: that's the lead he spends.
    const need = 2 * (RENEW_BAR + PICK.LEAD) - 21;
    for (const mark of [-0.9, -0.5, 0.2, 1]) expect(airWorth(on, o, reading(x, mark, 0.001)) - airWorth(off, o, reading(x, mark, 0.001))).toBeCloseTo(PICK.WORTH.audience * Math.min(0, sizeAt('audience', mark) - need), 1);
    const ahead = counting(feud, [27, 27]);
    expect(airWorth(ahead, o, reading(x, -0.5, 0.001))).toBeCloseTo(airWorth(off, o, reading(x, -0.5, 0.001)), 1);
  });

  it('counts the most two people can draw', () => {
    const o = of(airOffers(feud), 'feud'), x = o.options[0]!, ctx = auditioning(full(feud), 21);
    const at = (exponent: number) => {
      const pairs = new Map(ctx.view.pairs), p = pairs.get(pairKey(a, b))!;
      pairs.set(pairKey(a, b), { ...p, estBase: 1.5, exponent, estHeat: 1.5 ** exponent });
      return airWorth({ ...ctx, view: { ...ctx.view, pairs } }, o, reading(x, 1));
    };
    expect(at(0.5)).toBeGreaterThan(0);
    expect(at(C.HEAT_E_MAX)).toBeLessThanOrEqual(0);
  });

  it('counts a match given away against the feud and the big Saturday', () => {
    const ctx = auditioning(full(plain), 21), id = `match/${a}/${b}`, m = plain.card.matches[1]!;
    const as = (finish: 'clean' | 'dq', d: OfferContext) => {
      const c = { ...d, card: cardOf(d.card, d.card.matches.slice(0, 3).map((x, k) => (k === 1 ? { ...x, id: m.id, plannedWinner: a, finish } : x))) }, o = airOffers(c)[0]!, x = o.options.find((y) => y.id === id)!;
      return airWorth(c, o, reading(x, 0.3));
    };
    const cost = as('dq', feuding(ctx, [a, b, 1.3])) - as('clean', feuding(ctx, [a, b, 1.3]));
    expect(cost).toBeGreaterThan(PICK.WORTH.heat * 0.1);
    // Nothing between them, nothing to lose.
    expect(cost).toBeGreaterThan(as('dq', feuding(ctx)) - as('clean', feuding(ctx)));
    // The nearer the big Saturday, the more of it he can lose: four weeks out he's lost nothing there.
    const saturday = (n: number) => { const { ...d } = desks.find((x) => x.calendar.weekOfMonth === n)!, [p, q] = pairOf(d, 1), c = auditioning(full(feuding({ ...d, card: cardOf(d.card, d.card.matches.slice(0, 3).map((x) => ({ ...x, finish: 'clean' as const }))) }, [p, q, 1.3])), 21), o = airOffers(c)[0]!, x = o.options.find((y) => y.names.includes(p) && y.names.includes(q)); return { c, o, x }; };
    const { c, o, x } = saturday(3);
    if (!x) throw new Error('the pair is not one of the four');
    const big = c.calendar.week + 1, night = weekNights({ ...c.calendar, week: big, weekOfMonth: 4, isBigShowWeek: true } as never).find((n) => n.card === 'big')!;
    const with_ = (wanted: number) => airWorth({ ...c, wanted: { ...c.wanted, [`${big}/${night.day}`]: wanted } }, o, x);
    expect(with_(0) - with_(1000)).toBeGreaterThan(0);
  });

  it('counts a town won over by its signal, and the towns it puts off', () => {
    const near = plain.towns.findIndex((t) => signalOf(plain.tv.station.reach[t.id] ?? 0) === 1), towns = tasting(plain.towns, near, { love: 'talk', hate: 'action' } as never);
    const ctx = auditioning(full({ ...plain, towns, winOver: towns[near]!.id }), 21), o = of(airOffers(ctx), 'town'), x = reading(o.options[0]!, 0.3);
    const gain = airWorth(ctx, o, x);
    expect(gain).toBeGreaterThan(0);
    expect(airWorth(ctx, o, { ...x, hates: ['T-B'] })).toBeLessThan(gain);
    const far = plain.towns.find((t) => signalOf(plain.tv.station.reach[t.id] ?? 0) === 0.5)!;
    expect(airWorth(ctx, { ...o, townId: far.id }, x)).toBeCloseTo(gain / 2, 6);
  });
});

describe('his pick is the broadcast', () => {
  it('when it’s taken as it stands, and when nobody’s asked', () => {
    for (const w of worlds.slice(0, 6)) {
      let seen: { context: OfferContext; offers: readonly AirOffer[]; proposal: AirChoice } | null = null;
      const alone = tick(w, { constants: C, hooks: { ...DEFAULT_HOOKS, chooseAir: (i) => { seen = i; return null; } } });
      expect(seen!.proposal).toEqual(bookerAir(seen!.context, seen!.offers).choice);
      let answers: WeekAnswers = {}, r = stepWeek(w, C, answers);
      while (r.kind === 'decision') {
        if (r.decision.kind === 'air') expect(r.decision.why).toEqual(bookerAir(seen!.context, seen!.offers).why);
        answers = takeProposal(answers, r.decision);
        r = stepWeek(w, C, answers);
      }
      if (r.kind !== 'done') throw new Error(JSON.stringify(r));
      const row = r.result.world.tv!.episodes.at(-1)!;
      expect(row.pickedBy).toBe('booker');
      expect(row.offer!.reason).toBe(seen!.proposal.reason);
      expect(row).toEqual(alone.world.tv!.episodes.at(-1));
    }
  });
});


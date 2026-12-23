/**
 * The week's offers (I439, docs/superpowers/specs/2026-12-23-broadcast-offers-design.md): one for each reason to be on
 * television, only when it fits the week's card, built from what the office knows and nothing it doesn't.
 */
import { describe, expect, it } from 'vitest';
import {
  AIR, RngStream, TASTE_OF, airForecast, airOffers, bookerViewOf, boutAxes, boutTaste, calendarWeek, markOf, officeTalk, reachesAt, readOption, resultAt, seedKeyedStream, signalOf, stepWeek, weekNights,
  type AirOffer, type AirReason, type OfferContext, type World,
} from '../src/index';
import { C, airCareer, aired, bout, cardOf, deskOf, feuding, playTo, spoke, tasting } from './air-career';

const start = airCareer();
const worlds: World[] = [];
{ let w = playTo(start, 2); for (let k = 0; k < 20; k++) { worlds.push(w); w = playTo(w, w.week + 1); } }
const desks = worlds.map((w) => deskOf(w));
const of = (offers: readonly AirOffer[], reason: AirReason) => offers.find((o) => o.reason === reason);
/** The first desk in a week of the month: 3 is the week before the big Saturday, 4 is its own. */
const inWeek = (n: number) => desks.find((d) => d.calendar.weekOfMonth === n)!;
const plain = desks.find((d) => d.calendar.weekOfMonth === 1)!;
const pairOf = (ctx: OfferContext, k: number) => ctx.card.matches[k]!.wrestlers;
/** The same desk with a two-match card, short enough that nobody on it is left out of an offer. */
const short: OfferContext = { ...plain, card: cardOf(plain.card, plain.card.matches.slice(0, 2)) };
const ids = (ctx: OfferContext) => ctx.card.matches.flatMap((m) => [...m.wrestlers]);

describe('the week’s offers', () => {
  it('always offers the audience, and two to five in all on an ordinary week', () => {
    for (const d of desks) {
      const list = airOffers(d);
      expect(list[0]!.reason).toBe('audience');
      expect(new Set(list.map((o) => o.reason)).size).toBe(list.length);
      expect(list.length).toBeLessThanOrEqual(5);
      if (!d.calendar.isBigShowWeek) expect(list.length, `week ${d.calendar.week}`).toBeGreaterThanOrEqual(2);
    }
  });

  it('comes up only when it fits', () => {
    expect(of(airOffers(feuding(plain)), 'feud')).toBeUndefined();
    expect(of(airOffers(feuding(plain)), 'show')).toBeUndefined();
    expect(of(airOffers(feuding(plain, pairOf(plain, 1))), 'feud')!.options[0]!.names).toEqual(expect.arrayContaining([...pairOf(plain, 1)]));
    // Everybody below the four biggest names has been on in the last three broadcasts.
    const top = [...plain.view.roster].sort((a, b) => b.starPower - a.starPower || (a.id < b.id ? -1 : 1)).slice(0, 4).map((r) => r.id);
    const rest = ids(plain).filter((id) => !top.includes(id));
    const week = (ago: number, names: readonly string[]) => ({ ...spoke(plain, ago, names[0]!), offer: { ...spoke(plain, ago, names[0]!).offer!, names } });
    expect(of(airOffers(aired(plain, [week(3, rest.slice(0, 4)), week(2, rest.slice(4, 8)), week(1, rest.slice(8))])), 'star')).toBeUndefined();
    const star = of(airOffers(aired(plain, [])), 'star')!;
    for (const o of star.options) {
      expect(top).not.toContain(o.names[0]);
      // A match only when it should be a good one, and never one the newcomer is booked to lose.
      if (o.form === 'match') {
        const m = plain.card.matches.find((x) => x.id === o.matchId)!;
        expect(airForecast(plain, m.id)!.mid).toBeGreaterThanOrEqual(3);
        expect(m.finish === 'draw' || m.plannedWinner === o.names[0]).toBe(true);
      }
    }
    expect(of(airOffers({ ...plain, towns: tasting(plain.towns, -1, undefined) }), 'town')).toBeUndefined();
  });

  it('brawls when the two are matched against each other, and the better talker calls the other out when they aren’t', () => {
    const [a, b] = pairOf(plain, 1), x = pairOf(plain, 2)[0];
    expect(of(airOffers(feuding(plain, [a, b])), 'feud')!.options[0]!.form).toBe('brawl');
    const apart = of(airOffers(feuding(plain, [a, x])), 'feud')!.options[0]!;
    const talk = (id: string) => plain.view.roster.find((r) => r.id === id)!.est.storytelling;
    expect(apart).toMatchObject({ form: 'challenge', names: talk(a) >= talk(x) ? [a, x] : [x, a], matchId: null });
  });

  it('puts the coolest feud first, and the hottest pair on the show it sells', () => {
    const two = feuding(plain, [...pairOf(plain, 1), 1.9], [...pairOf(plain, 2), 1.1]);
    expect(of(airOffers(two), 'feud')!.options.map((o) => o.names[0])).toEqual([pairOf(plain, 2)[0], pairOf(plain, 1)[0]]);
    expect(of(airOffers(two), 'show')!.options.map((o) => o.names[0])).toEqual([pairOf(plain, 1)[0], pairOf(plain, 2)[0]]);
  });

  it('sells Saturday a week early, and this week only with 100 seats empty', () => {
    const before = inWeek(3), rivals = [pairOf(before, 1)[0], pairOf(before, 2)[1]] as const;
    // The week before, any two rivals on the road card will do, however full the hall.
    expect(of(airOffers(feuding(before, rivals)), 'show')!.show).toMatchObject({ week: before.calendar.week + 1, day: 'Sat', big: true });
    const own = inWeek(4), [a, b] = [pairOf(own, 1)[0], pairOf(own, 2)[1]] as const;
    const big = cardOf(own.big!, [bout(own, 0, [a, b])]), seats = own.towns[0]!.capacity, sat = `${own.calendar.week}/Sat`;
    const with_ = (empty: number, card = big) => of(airOffers({ ...feuding(own, [a, b]), big: card, wanted: { [sat]: seats - empty } }), 'show');
    expect(with_(100)!.show).toMatchObject({ week: own.calendar.week, day: 'Sat', townId: own.towns[0]!.id, big: true, wanted: seats - 100, seats });
    expect(with_(99)).toBeUndefined();
    // Two who don't meet there have nothing to sell.
    expect(with_(100, cardOf(own.big!, [bout(own, 0, [a, pairOf(own, 3)[0]])]))).toBeUndefined();
  });

  it('sells the later road night with the most to gain, inside the signal', () => {
    const d = feuding(plain, pairOf(plain, 1)), w = d.calendar.week, [, b, c, far] = d.towns;
    const at = (tue: number, wed: number, thu = 0) => of(airOffers({ ...d, wanted: { [`${w}/Tue`]: tue, [`${w}/Wed`]: wed, [`${w}/Thu`]: thu } }), 'show')?.show;
    expect(at(b!.capacity * 0.7, c!.capacity * 0.5)).toMatchObject({ week: w, day: 'Tue', townId: b!.id, big: false });
    expect(at(b!.capacity * 2, c!.capacity * 0.5)).toMatchObject({ day: 'Wed', townId: c!.id });
    expect(at(b!.capacity * 2, c!.capacity * 2, far!.capacity * 0.2)).toBeUndefined();
  });

  it('never sells a show that has already run', () => {
    for (const d of desks) {
      const all = feuding(d, ...d.card.matches.map((m) => [...m.wrestlers] as const)), nights = weekNights(d.calendar), show = of(airOffers(all), 'show')?.show;
      if (show && show.week === d.calendar.week) expect(nights.findIndex((n) => n.day === show.day)).toBeGreaterThan(0);
    }
    // A big-show week goes out live on Tuesday from the second town: neither Monday nor Tuesday is for sale.
    const own = inWeek(4), w = own.calendar.week, d = feuding(own, pairOf(own, 1));
    expect(weekNights(own.calendar)[0]!.day).toBe('Tue');
    expect(of(airOffers({ ...d, wanted: { [`${w}/Mon`]: 100, [`${w}/Tue`]: 100 } }), 'show')).toBeUndefined();
  });

  it('a two-match card with no feud still has the audience', () => {
    const d = feuding({ ...plain, card: cardOf(plain.card, plain.card.matches.slice(-2)) });
    const list = airOffers(d);
    expect(list[0]).toMatchObject({ reason: 'audience' });
    expect(list[0]!.options).toHaveLength(2);
    expect(list.map((o) => o.reason)).not.toContain('feud');
    expect(list.map((o) => o.reason)).not.toContain('show');
    expect(airOffers({ ...d, card: cardOf(plain.card, []) })).toEqual([]);
  });

  it('up to four options each, no two alike, all on the card', () => {
    for (const d of desks) for (const o of airOffers(d)) {
      expect(o.options.length).toBeGreaterThanOrEqual(1);
      expect(o.options.length).toBeLessThanOrEqual(4);
      expect(new Set(o.options.map((x) => x.id)).size).toBe(o.options.length);
      for (const x of o.options) {
        expect(ids(d)).toEqual(expect.arrayContaining([...x.names]));
        if (x.form === 'match') expect([...d.card.matches.find((m) => m.id === x.matchId)!.wrestlers].sort()).toEqual([...x.names].sort());
        else expect(x.matchId).toBeNull();
        const c = Object.values(x.read.chances);
        expect(c.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 9);
        expect(x.read.range[0]).toBeLessThanOrEqual(x.read.range[1]);
      }
    }
  });
});

describe('winning over a town on the air', () => {
  const at = (love: string, hate = 'talk', k = 1) => ({ ...plain, towns: tasting(plain.towns, k, { love, hate } as never) });

  it('needs a match that gives the town half of what it loves, or somebody to talk to it', () => {
    for (const love of ['wrestling', 'fight', 'faces', 'heels', 'stars', 'blood', 'feud', 'fresh'] as const) {
      const d = at(love), { pair, sign } = TASTE_OF[love], o = of(airOffers(d), 'town');
      const serves = d.card.matches.filter((m) => sign * boutAxes(boutTaste(d.view, m))[pair as 'style'] >= 0.5);
      expect(!!o, love).toBe(serves.length > 0);
      if (!o) continue;
      expect(o.townId).toBe(d.towns[1]!.id);
      for (const x of o.options) expect(serves.map((m) => m.id)).toContain(x.matchId);
    }
    expect(of(airOffers(at('talk')), 'town')!.options.every((o) => o.form === 'interview')).toBe(true);
  });

  it('is for the town the owner named, or for nobody when the signal can’t reach it', () => {
    const both = { ...plain, towns: tasting(plain.towns, 0, undefined).map((t, k) => (k === 1 || k === 2 || k === 3 ? { ...t, taste: { love: 'talk', hate: 'fresh' } as const } : t)) };
    for (const k of [1, 2]) expect(of(airOffers({ ...both, winOver: both.towns[k]!.id }), 'town')!.townId).toBe(both.towns[k]!.id);
    expect(of(airOffers({ ...both, winOver: both.towns[3]!.id }), 'town')).toBeUndefined();
  });

  it('names the towns in the signal that hate it', () => {
    const towns = plain.towns.map((t, k) => { const { taste: _t, ...rest } = t; return k === 1 ? { ...rest, taste: { love: 'talk', hate: 'fresh' } as const } : k === 2 || k === 3 ? { ...rest, taste: { love: 'stars', hate: 'talk' } as const } : rest; });
    const o = of(airOffers({ ...plain, towns, winOver: towns[1]!.id }), 'town')!;
    for (const x of o.options) { expect(x.hates).toEqual([towns[2]!.id]); expect(x.also.popularity![0]).toBeLessThan(0); }
  });
});

describe('what the office reads', () => {
  it('reads only what the office knows', () => {
    // Everybody's true Talk moves by 30 and the booker's view stays as it was: not a word changes.
    const k = 6, w = worlds[k]!, moved: World = { ...w, wrestlers: Object.fromEntries(Object.entries(w.wrestlers).map(([id, x]) => [id, { ...x, grades: { ...x.grades, storytelling: { ...x.grades.storytelling, value: (x.grades.storytelling.value + 30) % 100 } } }])) };
    const d = desks[k]!, after: OfferContext = { ...d, tv: moved.tv!, towns: moved.towns };
    expect(airOffers(after)).toEqual(airOffers(d));
    // The estimates he goes by do move the offers.
    const louder = { ...d, view: { ...d.view, roster: d.view.roster.map((r) => ({ ...r, est: { ...r.est, storytelling: 95 } })) } };
    expect(of(airOffers(louder), 'star')!.options[0]!.read.mean).toBeGreaterThan(of(airOffers(d), 'star')!.options[0]!.read.mean);
  });

  it('gives the booker his read of each face on the air, under the rule and a deal', () => {
    const w = worlds[6]!, v = bookerViewOf(w, C)!;
    expect(Object.keys(v.presence!).sort()).toEqual(v.roster.map((r) => r.id).sort());
    expect(Object.values(v.talkDoubt!).every((x) => x > 0 && x < 0.3)).toBe(true);
    const { tvRules: _r, ...old } = w, { tv: _t, ...off } = w;
    for (const x of [old, off]) { expect(bookerViewOf(x as World, C)!.presence).toBeUndefined(); expect(bookerViewOf(x as World, C)!.talkDoubt).toBeUndefined(); }
    expect(desks[6]!.view.presence).toEqual(v.presence);
    expect(desks[6]!.view.talkDoubt).toEqual(v.talkDoubt);
  });

  it('someone new has a wider range than someone on three times', () => {
    const d = aired(short, []), o = of(airOffers(d), 'star')!.options.find((x) => x.form === 'interview')!, id = o.names[0]!;
    const known = { ...aired(d, [...[9, 8, 7].map((ago) => spoke(d, ago, id)), ...[4, 3, 2].map((ago) => spoke(d, ago, pairOf(plain, 5)[0]))]), view: { ...d.view, presence: { ...d.view.presence, [id]: { low: 50, high: 50, exact: true, appearances: 3, reason: 'plain' as const } } } };
    const seen = of(airOffers(known), 'star')!.options.find((x) => x.names[0] === id)!;
    expect(o.read.spread).toBeGreaterThan(seen.read.spread * 1.25);
    expect(o.why.map((x) => x.fact)).toContain('first');
    expect(seen.why.map((x) => x.fact)).not.toContain('first');
    // Newcomer or not, a wider read is likelier to flop and likelier to catch fire at the same mean.
    expect(o.read.chances.fire + o.read.chances.flop).toBeGreaterThan(seen.read.chances.fire + seen.read.chances.flop);
  });

  it('names two weeks running mark lower, and so does the reason, but not for the audience', () => {
    const [a, b] = pairOf(short, 1), other = pairOf(short, 0)[0], d = feuding(short, [a, b]);
    const last = (reason: AirReason, names: readonly string[], ago = 1) => aired(d, [{ ...spoke(d, ago, names[0]!), offer: { ...spoke(d, ago, names[0]!).offer!, reason, names } }]);
    const mean = (ctx: OfferContext, reason: AirReason) => of(airOffers(ctx), reason)!.options.find((o) => o.names.includes(a) && o.names.includes(b))!.read.mean;
    const fresh = mean(last('town', [other]), 'feud');
    expect(mean(last('town', [a, b]), 'feud')).toBeCloseTo(fresh + AIR.SHIFT.SAME_NAMES, 9);
    expect(mean(last('feud', [other]), 'feud')).toBeCloseTo(fresh + AIR.SHIFT.SAME_REASON, 9);
    expect(mean(last('town', [a, b], 2), 'feud')).toBeCloseTo(fresh, 9);
    // One of the two coming back with somebody else is a new pairing.
    expect(mean(last('town', [a, other]), 'feud')).toBeCloseTo(fresh, 9);
    const crowd = mean(last('town', [other]), 'audience');
    expect(mean(last('audience', [other]), 'audience')).toBeCloseTo(crowd, 9);
    expect(mean(last('audience', [a, b]), 'audience')).toBeCloseTo(crowd + AIR.SHIFT.SAME_NAMES, 9);
  });

  it('reads a match as the night will mark it', () => {
    // The office's stars, drawn as its forecast draws them, through the night's own rule: the odds on the card.
    const o = airOffers(plain)[0]!.options[0]!, f = airForecast(plain, o.matchId!)!, rng = new RngStream(seedKeyedStream(1, 'broadcast', 'test/read')), n = 60_000;
    const sd = (f.high - f.low) / 2 / 1.2816, seen = { flop: 0, fair: 0, good: 0, fire: 0 };
    const mean = o.read.mean - AIR.MATCH.SHARE * (f.mid - AIR.MATCH.MID) / AIR.MATCH.SD;
    for (let k = 0; k < n; k++) seen[resultAt(markOf({ mean, spread: 1, roll: rng.normal(), stars: Math.min(4.74, f.mid + sd * rng.normal()) }))] += 1 / n;
    for (const r of ['flop', 'fair', 'good', 'fire'] as const) expect(Math.abs(seen[r] - o.read.chances[r]), r).toBeLessThan(0.01);
  });

  it('an answer widens or narrows what was read, and leaves its middle', () => {
    for (const reason of ['audience', 'star'] as const) {
      const offer = of(airOffers(plain), reason)!, o = offer.options[0]!;
      const [bold, safe] = (['bold', 'safe'] as const).map((a) => readOption(plain, offer, o, a));
      expect(readOption(plain, offer, o)).toEqual(o.read);
      expect(bold!.chances.flop).toBeGreaterThan(o.read.chances.flop);
      expect(bold!.chances.fire).toBeGreaterThan(o.read.chances.fire);
      expect(safe!.chances.fire).toBeLessThan(o.read.chances.fire);
      expect(safe!.range[1] - safe!.range[0]).toBeLessThanOrEqual(o.read.range[1] - o.read.range[0]);
    }
  });

  it('a match nobody wins draws fewer viewers and gives nothing away', () => {
    const k = 1, m = short.card.matches[k]!, d = feuding(short, m.wrestlers);
    const as = (finish: 'clean' | 'dirty' | 'dq') => airOffers({ ...d, card: cardOf(d.card, d.card.matches.map((x, i) => (i === k ? { ...x, finish } : x))) })[0]!.options.find((o) => o.matchId === m.id)!;
    const [clean, dirty, dq] = (['clean', 'dirty', 'dq'] as const).map(as);
    expect(dq!.read.mean).toBeCloseTo(clean!.read.mean + AIR.GIVEAWAY.NO_WINNER, 9);
    expect(dq!.also.heat).toBeUndefined();
    expect(dq!.also.want).toBeUndefined();
    expect(clean!.also.want).toEqual([-AIR.GIVEAWAY.ROAD * 0.75, -AIR.GIVEAWAY.ROAD * 0.75]);
    expect(dirty!.also.want).toEqual([(-AIR.GIVEAWAY.ROAD / 2) * 0.75, (-AIR.GIVEAWAY.ROAD / 2) * 0.75]);
    expect(clean!.also.heat![0]).toBeGreaterThanOrEqual(-AIR.GIVEAWAY.HEAT[1]);
    expect(clean!.also.heat![1]).toBeLessThanOrEqual(-AIR.GIVEAWAY.HEAT[0]);
    // Nobody's feud cools when the two aren't in one.
    expect(airOffers(feuding(plain))[0]!.options[0]!.also.heat).toBeUndefined();
  });

  it('claims tickets for a feud only at a big Saturday the two are on', () => {
    const seen = { on: 0, road: 0 };
    for (const d of desks) for (const o of airOffers(d).filter((x) => x.reason === 'feud')) for (const x of o.options) {
      const on = (card: { readonly matches: readonly { readonly wrestlers: readonly string[] }[] } | undefined) => !!card?.matches.some((m) => x.names.every((id) => m.wrestlers.includes(id)));
      // The night lifts a feud's crowd only there (`airLiftOn`), so the card says no more than that.
      expect(reachesAt(d, o, x).every((s) => s.big)).toBe(true);
      if (on(d.big)) { seen.on++; expect(x.also.want).toBeDefined(); expect(reachesAt(d, o, x)).toHaveLength(1); }
      else { if (on(d.card)) seen.road++; expect(x.also.want).toBeUndefined(); expect(reachesAt(d, o, x)).toEqual([]); }
    }
    expect(seen.on).toBeGreaterThan(0);
    expect(seen.road).toBeGreaterThan(0);
  });

  it('says what a match given away costs the next big Saturday they would meet at', () => {
    const three = inWeek(3), k = 1, [a, b] = pairOf(three, k), m = three.card.matches[k]!;
    const as = (finish: 'clean' | 'dirty' | 'dq', ctx: OfferContext) => airOffers({ ...ctx, card: cardOf(ctx.card, ctx.card.matches.slice(0, 3).map((x, i) => (i === k ? { ...x, finish } : x))) })[0]!.options.find((o) => o.matchId === m.id)!.also.saturday;
    const rivals = feuding(three, [a, b]), night = weekNights(calendarWeek(three.calendar.week + 1)).find((n) => n.card === 'big')!;
    const signal = signalOf(three.tv.station.reach[three.towns[night.townIndex]!.id]!);
    expect(as('clean', rivals)).toEqual([-AIR.GIVEAWAY.BIG * signal, -AIR.GIVEAWAY.BIG * signal]);
    expect(as('dirty', rivals)).toEqual([-AIR.GIVEAWAY.BIG / 2 * signal, -AIR.GIVEAWAY.BIG / 2 * signal]);
    expect(as('dq', rivals)).toBeUndefined();
    // Two who aren't in a feud aren't expected to meet there.
    expect(as('clean', feuding(three))).toBeUndefined();
  });

  it('says on the card what moved the chances, biggest first', () => {
    for (const d of desks) for (const o of airOffers(d)) for (const x of o.options) {
      expect(new Set(x.why.map((y) => y.fact)).size).toBe(x.why.length);
      if (x.form !== 'match') expect(x.why.map((y) => y.fact)).not.toContain('forecast');
    }
  });
});

describe('the office’s read of somebody’s Talk', () => {
  it('is the one its roster shows that week, and sharpens with time on the microphone', () => {
    const w = playTo(airCareer(7), 6), next = stepWeek(w, C, {});
    if (next.kind !== 'decision' || next.decision.kind !== 'owner') throw new Error('expected the office');
    for (const r of next.decision.view.roster) expect(officeTalk(w, r.id)).toBeCloseTo(r.est.storytelling, 9);
    expect(next.decision.view.roster.length).toBeGreaterThan(10);
  });
  it('is nothing for somebody it never read', () => {
    expect(officeTalk(playTo(airCareer(7), 2), 'nobody')).toBeNull();
  });
});

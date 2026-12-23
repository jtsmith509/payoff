/**
 * Saturday, sold a week ahead (I439): what a broadcast promises waits for its night, the booker keeps the promise, the
 * office charges for it, and a match already given away draws less there.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';

const dice = vi.hoisted(() => ({ roll: 0 }));
vi.mock('../src/sim/broadcast', async (original) => ({ ...(await original<typeof import('../src/sim/broadcast')>()), airRoll: () => dice.roll }));

import {
  AIR, DEFAULT_HOOKS, bookerViewOf, calendarWeek, cents, greedyBooker, nextSaturdayHouses, nextSaturdayPrice, offerFor, ownerPolicy, saturdayAir, saturdayBump, tick, weekNights,
  type AirWaiting, type MatchBooking, type OwnerView, type SaturdayHouse, type ShowRecord, type SimHooks, type TickResult, type WeekCards, type World,
} from '../src/index';
import { soldFor } from '../src/ai/view';
import { demandBehind } from '../src/ai/books';
import { C, airCareer, playTo } from './air-career';

const GOOD = 1.4, FLOP = -3;
const safe: Partial<SimHooks> = { rollInjuries: () => [] };
const run = (world: World, hooks: Partial<SimHooks> = {}): TickResult => tick(world, { constants: C, hooks: { ...DEFAULT_HOOKS, ...safe, ...hooks } });
afterEach(() => { dice.roll = 0; });

/** The same world with other things waiting. */
const holding = (world: World, ...held: AirWaiting[]): World => { const { waiting: _w, ...tv } = world.tv!; return { ...world, tv: { ...tv, ...(held.length ? { waiting: held } : {}) } }; };
/** The same world with nothing on the air for a while, so a Saturday is moved only by what was waiting for it. */
const hush = (world: World): World => ({ ...world, tv: { ...world.tv!, from: world.week + 5 } });
/** The eve of a week that can sell the next one's big Saturday, with seats to spare there so a lift can be counted. */
const eve = holding(((w: World): World => ({ ...w, towns: w.towns.map((t) => (t.id === 'T-A' ? { ...t, capacity: t.capacity * 3 } : t)) }))(playTo(airCareer(), 6)));
const SOLD = 7, SATURDAY = 8;
/** Sells next Saturday on two rivals, at this roll. */
const sell = (roll: number, world = eve): World => {
  dice.roll = roll;
  return run(world, { chooseAir: ({ offers }) => { const o = offers.find((x) => x.reason === 'show' && x.show!.week === SATURDAY)!; return { reason: 'show', option: o.options[0]!.id }; } }).world;
};
const aired = sell(GOOD), sold = hush(aired);
const waiting = sold.tv!.waiting?.[0] as AirWaiting, pair = waiting?.pair ?? ['', ''];
const row = (w: World, week = SOLD) => w.tv!.episodes.find((e) => e.week === week)!.offer!;
interface ShowEvent { townId: string; attendance: number; price: number; demand: number; air?: { lift: number; extra: number } }
const saturday = (r: TickResult) => r.events.filter((e) => e.type === 'show').map((e) => e.payload as unknown as ShowEvent & { kind: string }).find((s) => s.kind !== 'loop')!;
const has = (m: MatchBooking | undefined, names: readonly string[]) => !!m && names.every((id) => m.wrestlers.includes(id));
/** The booker's cards with the big show's running order changed. */
const reorder = (change: (matches: readonly MatchBooking[]) => readonly MatchBooking[]): Partial<SimHooks> => ({ bookCards: (i) => {
  const cards = greedyBooker(i.view, i.constants, i.rng, i.check);
  return { ...cards, big: { ...cards.big!, matches: change(cards.big!.matches) } } as WeekCards;
} });
const lastButOne = reorder((ms) => [...ms.slice(0, -2), ms.at(-1)!, ms.at(-2)!]);

describe('what a broadcast leaves waiting', () => {
  it('waits for the night it was for', () => {
    expect(sold.week).toBe(SOLD);
    expect(calendarWeek(SATURDAY).isBigShowWeek).toBe(true);
    expect(sold.tv!.waiting).toEqual([{ kind: 'sold', pair: row(sold).names, lift: row(sold).did.want, from: SOLD, week: SATURDAY }]);
    expect(waiting.lift).toBeGreaterThan(0.05);
    expect(row(sold).tickets).toBeUndefined();
    // A flop sells nothing, so nothing waits.
    expect(sell(FLOP).tv!.waiting).toBeUndefined();
  });

  it('counts a promise only for its own Saturday and its own main event', () => {
    const m = (a: string, b: string) => ({ wrestlers: [a, b] }) as unknown as MatchBooking, x: AirWaiting = { kind: 'sold', pair: ['a', 'b'], lift: 0.12, from: 7, week: 8 };
    expect(saturdayAir([x], 8, [m('c', 'd'), m('b', 'a')])).toEqual({ lift: 0.12, sold: 'kept' });
    expect(saturdayAir([x], 8, [m('a', 'b'), m('c', 'd')])).toEqual({ lift: 0, sold: 'lost' });
    expect(saturdayAir([x], 8, [])).toEqual({ lift: 0, sold: 'lost' });
    expect(saturdayAir([x], 12, [m('a', 'b')])).toEqual({ lift: 0, sold: null });
    expect(saturdayAir(undefined, 8, [m('a', 'b')])).toEqual({ lift: 0, sold: null });
    // A match already given away counts wherever they meet, and adds to the promise.
    const given: AirWaiting = { kind: 'given', pair: ['a', 'b'], lift: -0.1, from: 6, week: 9 };
    expect(saturdayAir([given], 8, [m('a', 'b'), m('c', 'd')])).toEqual({ lift: -0.1, sold: null });
    expect(saturdayAir([given], 8, [m('a', 'c'), m('b', 'd')])).toEqual({ lift: 0, sold: null });
    expect(saturdayAir([given], 10, [m('a', 'b')])).toEqual({ lift: 0, sold: null });
    expect(saturdayAir([given, x], 8, [m('a', 'b')]).lift).toBeCloseTo(0.02);
    // Seen free twice is still seen free once; two matches seen free are two.
    const again: AirWaiting = { ...given, pair: ['b', 'a'], lift: -0.05, from: 7, week: 10 }, other: AirWaiting = { ...given, pair: ['c', 'd'] };
    expect(saturdayAir([given, again], 8, [m('a', 'b'), m('c', 'd')]).lift).toBeCloseTo(-0.1);
    expect(saturdayAir([again, given, other], 8, [m('a', 'b'), m('c', 'd')]).lift).toBeCloseTo(-0.2);
  });
});

describe('the Saturday it sold', () => {
  it('a sold Saturday draws more when they meet in the main event', () => {
    // The price is held, so the two nights differ only by the broadcast.
    const flat: Partial<SimHooks> = { ownerDecisions: (i) => { const { saturdayPrice: _p, saturdayBy: _b, ...d } = DEFAULT_HOOKS.ownerDecisions(i); return d; } };
    const r = run(sold, flat), night = saturday(r);
    expect(night.air!.lift).toBeCloseTo(waiting.lift);
    expect(night.air!.extra).toBeGreaterThan(0);
    const plain = night.attendance - night.air!.extra;
    expect(night.attendance / plain).toBeCloseTo(1 + waiting.lift, 2);
    expect(row(r.world).tickets).toEqual({ count: night.air!.extra, cents: night.air!.extra * night.price });
    expect(row(r.world).lost).toBeUndefined();
    expect(r.world.tv!.waiting).toBeUndefined();
  });

  it('adds up with that week\'s own broadcast, each in its own row', () => {
    // The rivals of the promise brawl on the first road show, which sells some of their Saturday too.
    dice.roll = GOOD;
    const r = run(aired, { chooseAir: ({ offers }) => { const o = offers.find((x) => x.reason === 'feud')!.options.find((x) => pair.every((id) => x.names.includes(id)))!; return { reason: 'feud', option: o.id }; } });
    const night = saturday(r), own = row(r.world, SATURDAY), before = row(r.world);
    expect(own.did.want).toBeGreaterThan(0);
    expect(night.air!.lift).toBeCloseTo(waiting.lift + own.did.want!);
    expect(before.tickets!.count).toBeGreaterThan(own.tickets!.count);
    expect(before.tickets!.count + own.tickets!.count).toBeCloseTo(night.air!.extra, -1);
  });

  const [a] = pair;
  const between = weekNights(calendarWeek(SATURDAY))[0]!.day;
  it.each<[string, Partial<SimHooks>]>([
    ['booked second from the top', lastButOne],
    ['one of them hurt that week', { rollInjuries: ({ match, night }) => (night.day === between && match.wrestlers.includes(a!) ? [{ wrestlerId: a!, drop: C.INJURY_UNAVAILABLE_THRESHOLD }] : []) }],
    ['one of them released', { ownerDecisions: (i) => ({ ...DEFAULT_HOOKS.ownerDecisions(i), release: a!, hire: null }) }],
  ])('loses it when they don\'t: %s', (_why, hooks) => {
    const r = run(sold, hooks);
    expect(saturday(r).air?.lift ?? 0).toBeLessThanOrEqual(0);
    expect(row(r.world)).toMatchObject({ lost: true });
    expect(row(r.world).tickets).toBeUndefined();
    expect(row(r.world).did.want).toBeUndefined();
    expect(r.world.tv!.waiting).toBeUndefined();
    // The next Saturday doesn't start from the price it was sold at.
    expect(r.world.promotion!.saturdayPrice ?? r.world.promotion!.ticketPrice).toBe(run(holding(sold), hooks).world.promotion!.saturdayPrice ?? r.world.promotion!.ticketPrice);
  });

  it('the office waits until after Saturday to release a wrestler it sold the show on', () => {
    const release = (w: World) => {
      let pick: string | null = null;
      run(w, { ownerDecisions: (i) => {
        const soldPair = soldFor(w.tv, i.view.calendar.week);
        const d = ownerPolicy({ ...i.view, ...(soldPair ? { soldPair } : {}) }, i.constants);
        pick = d.release;
        return d;
      } });
      return pick;
    };
    const due = release(holding(sold));
    expect(due).toBeTruthy();
    const promise: AirWaiting = { ...waiting, pair: [due!, pair.find((id) => id !== due)!] };
    expect(release(holding(sold, promise))).toBeNull();
    // Giving the match away can offset the whole lift. The promise still stands.
    const free: AirWaiting = { ...promise, kind: 'given', lift: -0.1, from: SOLD - 1 };
    expect(release(holding(sold, free, { ...promise, lift: 0.05 }))).toBeNull();
    expect(release(holding(sold, free))).toBe(due);
    const others = sold.promotion!.roster.filter((id) => id !== due && sold.wrestlers[id]!.status === 'active');
    expect(release(holding(sold, { ...promise, pair: [others[0]!, others[1]!] }))).toBe(due);
    expect(release(holding(sold, { ...promise, week: SATURDAY - 1 }))).toBe(due);
  });

  it('the booker keeps the promise and the owner may break it', () => {
    // Every pair of rivals he could be asked to keep, whoever he'd have put on last.
    const plain = greedyBooker(bookerViewOf(holding(sold), C)!, C, { normal: () => 0, next: () => 0.5 } as never).big!;
    const stays = run(holding(sold)).world.promotion!.roster; // the office lets somebody go that week
    const others = plain.matches.slice(0, -1).map((m) => m.wrestlers).filter((p) => p.every((id) => stays.includes(id)));
    expect(others.length).toBeGreaterThan(2);
    for (const p of others) {
      const r = run(holding(sold, { ...waiting, pair: p }));
      expect(row(r.world).tickets!.count).toBeGreaterThan(0);
      expect(has(r.world.history.at(-1)!.shows.at(-1)!.lineup.at(-1) as unknown as MatchBooking, p)).toBe(true);
    }
    // Two who weren't going to meet at all: they do, and nobody is on the card twice.
    const swapped: [string, string] = [others[0]![0], others[1]!.find((id) => id !== others[0]![0])!];
    const view = bookerViewOf(holding(sold, { ...waiting, pair: swapped }), C)!;
    expect(view.sold).toEqual(swapped);
    const cards = greedyBooker(view, C, { normal: () => 0, next: () => 0.5 } as never), ids = cards.big!.matches.flatMap((m) => m.wrestlers);
    expect(has(cards.big!.matches.at(-1), swapped)).toBe(true);
    expect(new Set(ids).size).toBe(ids.length);
    expect(cards.notes!.big).toContain('on the air');
    // The owner's own running order stands.
    const mine = run(sold, lastButOne).world.history.at(-1)!.shows.at(-1)!.lineup;
    expect(has(mine.at(-2) as unknown as MatchBooking, pair)).toBe(true);
  });

  it('asks the booker for nothing he can\'t book', () => {
    const view = bookerViewOf(sold, C)!, without = bookerViewOf(holding(sold), C)!;
    expect(view.sold).toEqual(pair);
    expect(without.sold).toBeUndefined();
    const flat = { normal: () => 0, next: () => 0.5 } as never;
    // One of them is gone.
    const gone = { ...view, roster: view.roster.filter((r) => r.id !== a) }, was = { ...without, roster: gone.roster };
    expect(greedyBooker(gone, C, flat)).toEqual(greedyBooker(was, C, flat));
    // Next week isn't a big one: a promise for another week never moves the card.
    expect(bookerViewOf({ ...sold, week: SATURDAY }, C)!.sold).toBeUndefined();
  });
});

describe('what the office charges for it', () => {
  it('the office charges for it once', () => {
    expect([0.05, 0.12, 0.25].map((l) => saturdayBump(l, C) / 25)).toEqual([0, 1, 2]);
    expect(saturdayBump(0, C)).toBe(0);
    const r = run(holding(sold, { ...waiting, lift: 0.12 })), plain = run(holding(sold)), town = 'T-A';
    expect(saturday(r).price).toBe(saturday(plain).price + 25);
    expect(r.world.promotion!.saturdayPrice).toBe(plain.world.promotion!.saturdayPrice);
    expect(r.world.promotion!.saturdayHouses![town]!.at(-1)).toMatchObject({ price: saturday(r).price, bump: 25 });
    expect(plain.world.promotion!.saturdayHouses![town]!.at(-1)).not.toHaveProperty('bump');
  });

  it('charges nothing for a promise that can’t be kept', () => {
    const [a] = pair, away = (w: World): World => ({ ...w, wrestlers: { ...w.wrestlers, [a]: { ...w.wrestlers[a]!, status: 'suspended', suspendedWeeksLeft: 2 } } });
    const gone = (w: World): World => ({ ...w, promotion: { ...w.promotion!, roster: w.promotion!.roster.filter((id) => id !== a) } });
    for (const without of [away, gone]) {
      const r = run(without(holding(sold, { ...waiting, lift: 0.12 }))), plain = run(without(holding(sold)));
      expect(saturday(r).price).toBe(saturday(plain).price);
      expect(row(r.world).lost).toBe(true);
    }
  });

  it('counts what the dearer seats brought in, in a hall that would have filled anyway', () => {
    const full = (w: World): World => ({ ...w, towns: w.towns.map((t) => (t.id === 'T-A' ? { ...t, capacity: 1000 } : t)) });
    const r = run(full(holding(sold, { ...waiting, lift: 0.12 }))), plain = run(full(holding(sold)));
    expect([saturday(r).attendance, saturday(plain).attendance]).toEqual([1000, 1000]);
    expect(row(r.world).tickets).toEqual({ count: 0, cents: 1000 * 25, dearer: 25 });
    // Not at a price the office left alone, however many more want in.
    expect(row(run(full(holding(sold, { ...waiting, lift: 0.05 }))).world).tickets).toEqual({ count: 0, cents: 0 });
  });

  it('counts a dearer Saturday’s money against the same night at the usual price', () => {
    const r = run(holding(sold, { ...waiting, lift: 0.12 })), plain = run(holding(sold)), gate = (x: TickResult) => saturday(x).attendance * saturday(x).price;
    expect(row(r.world).tickets).toEqual({ count: saturday(r).air!.extra, cents: gate(r) - gate(plain), dearer: 25 });
  });

  const big = (over: Partial<OwnerView>) => ({ calendar: calendarWeek(SATURDAY), saturdayBy: 'office' as const, ...over });
  const house = (price: number, full: number, bump?: number): SaturdayHouse => ({ week: 4, price: cents(price), attendance: Math.round(4000 * full), capacity: 4000, ...(bump ? { bump: cents(bump) } : {}) });
  it('the next Saturday starts from the price without it', () => {
    const price = (over: Partial<OwnerView>) => nextSaturdayPrice(big(over), cents(125), C);
    expect(price({ saturdayHouses: [house(200, 0.9)], sold: 0.25 })).toBe(250);
    expect(price({ saturdayHouses: [house(250, 0.9, 50)] })).toBe(200);
    // Two full houses at one price, whatever a broadcast added to one of them.
    expect(price({ saturdayHouses: [house(200, 1), house(225, 1, 25)] })).toBe(225);
    expect(price({ saturdayHouses: [house(225, 1, 25), house(200, 1)], sold: 0.12 })).toBe(250);
    // No Saturday on record there: the price as it stands, or the road's, and the step on top.
    expect(price({ sold: 0.12 })).toBe(150);
    expect(price({ saturdayPrice: cents(175), sold: 0.12 })).toBe(200);
    // Not worth a step.
    expect(price({ saturdayHouses: [house(200, 0.9)], sold: 0.05 })).toBe(200);
  });

  it('leaves a price the owner set alone', () => {
    expect(nextSaturdayPrice(big({ saturdayBy: 'owner', saturdayPrice: cents(175), saturdayHouses: [house(200, 1)], sold: 0.25 }), cents(125), C)).toBe(175);
    const own = { ...sold, promotion: { ...sold.promotion!, saturdayPrice: cents(175), saturdayBy: 'owner' as const } }, r = run(own);
    expect(saturday(r).price).toBe(175);
    expect(r.world.promotion!.saturdayPrice).toBe(175);
    expect(r.world.promotion!.saturdayHouses!['T-A']!.at(-1)).not.toHaveProperty('bump');
    expect(row(r.world).tickets!.count).toBeGreaterThan(0);
  });

  it('reads a hall\'s books without what a broadcast sold there', () => {
    const usual = { attendance: 1000, capacity: 2000, price: 150 }, lifted = { attendance: 1250, capacity: 2000, price: 150, air: 0.25 };
    expect(demandBehind([lifted], C)).toBeCloseTo(demandBehind([usual], C));
    expect(demandBehind([{ ...lifted, attendance: 2000 }], C)).toBeCloseTo(1600);
    const r = run(sold), at = r.world.history.at(-1)!.shows.at(-1) as ShowRecord;
    expect(at.air).toBeCloseTo(waiting.lift);
    expect(r.world.promotion!.saturdayHouses!['T-A']!.at(-1)!.air).toBeCloseTo(waiting.lift);
    expect(nextSaturdayHouses({}, [at], cents(25))['T-A']).toEqual([{ week: at.week, price: at.price, attendance: at.attendance, capacity: at.capacity, bump: 25, air: at.air }]);
  });

  it('expects the promised crowd when it sells that week\'s Saturday', () => {
    let got = 0, usual = 0;
    run(aired, { chooseAir: ({ context }) => { got = context.wanted[`${SATURDAY}/Sat`]!; return null; } });
    run(holding(aired), { chooseAir: ({ context }) => { usual = context.wanted[`${SATURDAY}/Sat`]!; return null; } });
    const step = Math.exp(-C.LAMBDA * (saturdayBump(waiting.lift, C) / 100 / C.PRICE_REF));
    expect(got / usual).toBeCloseTo((1 + waiting.lift) * step, 2);
  });
});

describe('after the deal', () => {
  it('still counts after the station has passed', () => {
    const off = (w: World): World => ({ ...w, tv: { ...w.tv!, status: 'passed' as const } });
    const r = run(off(aired));
    expect(r.world.tv!.episodes).toHaveLength(sold.tv!.episodes.length);
    expect(saturday(r).air!.extra).toBeGreaterThan(0);
    expect(row(r.world).tickets!.count).toBeGreaterThan(0);
    expect(r.world.tv!.waiting).toBeUndefined();
    // A new letter from a station doesn't drop it either.
    expect(offerFor(sold.tvMarket!, SATURDAY, off(sold).tv).waiting).toEqual(sold.tv!.waiting);
    expect(offerFor(sold.tvMarket!, SATURDAY, holding(sold).tv)).not.toHaveProperty('waiting');
  });
});

describe('a match already seen free', () => {
  /** Two on the big card, not in the main event. */
  const under = run(holding(sold)).world.history.at(-1)!.shows.at(-1)!.lineup[1]!.wrestlers;
  const gave = (from: number): AirWaiting => ({ kind: 'given', pair: [under[0], under[1]], lift: -AIR.GIVEAWAY.BIG, from, week: from + AIR.GIVEAWAY.WEEKS });
  it('a match given away draws a fifth less at the next big Saturday, up to three weeks', () => {
    for (const from of [SATURDAY - 1, SATURDAY - 3]) {
      const night = saturday(run(holding(sold, gave(from))));
      expect(night.air!.lift).toBeCloseTo(-0.2);
      expect(night.attendance / (night.attendance - night.air!.extra)).toBeCloseTo(0.8, 2);
    }
    const late = run(holding(sold, gave(SATURDAY - 4)));
    expect(saturday(late).air?.lift ?? 0).toBe(0);
    expect(late.world.tv!.waiting).toBeUndefined();
    // Its own row carries what it cost, and that Saturday was the one it was waiting for.
    const r = run(holding(sold, gave(SOLD)));
    expect(row(r.world).tickets!.count).toBe(saturday(r).air!.extra);
    expect(r.world.tv!.waiting).toBeUndefined();
  });

  it('a clean win on the air is what gives it away', () => {
    const at = (finish: 'clean' | 'dq' | 'draw', world = playTo(airCareer(), 4)) => {
      dice.roll = GOOD;
      let id = '';
      const r = run(world, {
        bookCards: (i) => { const cards = greedyBooker(i.view, i.constants, i.rng, i.check); return { ...cards, loop: { ...cards.loop, matches: cards.loop.matches.map((m) => ({ ...m, finish: 'clean' as const, blowoff: undefined })) } } as unknown as WeekCards; },
        chooseAir: ({ offers }) => { const o = offers.find((x) => x.reason === 'audience')!.options[0]!; id = o.id; return { reason: 'audience', option: o.id }; },
      });
      return { r, id, finish };
    };
    const { r } = at('clean'), offer = r.world.tv!.episodes.at(-1)!.offer!, ep = r.world.tv!.episodes.at(-1)!;
    expect(ep.bout!.finish).toBe('clean');
    // No big Saturday that week: it waits up to three weeks for the next.
    expect(r.world.week).toBe(5);
    expect(r.world.tv!.waiting).toEqual([{ kind: 'given', pair: offer.names, lift: -AIR.GIVEAWAY.BIG, from: 5, week: 8 }]);
    // In a big week, that week's own Saturday is the next one: nothing is left waiting.
    const same = at('clean', holding(playTo(airCareer(), 7))).r;
    expect(same.world.week).toBe(SATURDAY);
    expect(same.world.tv!.waiting).toBeUndefined();
    const pairOf = same.world.tv!.episodes.at(-1)!.offer!.names, met = same.world.history.at(-1)!.shows.at(-1)!.lineup.some((m) => pairOf.every((x) => m.wrestlers.includes(x)));
    if (met) expect(saturday(same).air!.lift).toBeCloseTo(-AIR.GIVEAWAY.BIG);
  });
});

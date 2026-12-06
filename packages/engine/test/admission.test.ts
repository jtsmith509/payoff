/**
 * The admission rules (D199): Saturday's own price apart from the road's, Port Adair's demand answering to price, and
 * the AI owner's same-town comparison. Without the rules a world keeps one price and its books.
 */
import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import {
  CHANNEL_SIX, DEFAULT_HOOKS, ENGINE_VERSION, FIRST_CHAMPION, ROAD_TO_DECEMBER, RULESET_VERSION, SATURDAY_SELLOUTS, STANDARD_SCENARIO, THREE_SATURDAYS, TV_BIDS, barsOf, calendarWeek, cents, generateWorld, marketHouse, nextPrice, nextRoadPrice,
  nextSaturdayPrice, nightPrice, tick, withAdmission, worldHash,
  type Cents, type SimHooks, type ShowRecord, type WeekRecord, type World,
} from '../src';

const C = loadPinnedConstants();
const id = (seed: number) => ({ seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(C) });
const pricing = (saturdayPrice: Cents | null | undefined): SimHooks => ({
  ...DEFAULT_HOOKS,
  // undefined: no word on Saturday at all (the AI owner's own word is dropped too), so the price is kept.
  ownerDecisions: (a) => { const { saturdayPrice: _ai, ...d } = DEFAULT_HOOKS.ownerDecisions(a); return { ...d, ...(saturdayPrice !== undefined ? { saturdayPrice } : {}) }; },
});
const weeks = (w: World, n: number, hooks: SimHooks = DEFAULT_HOOKS) => { for (let i = 0; i < n; i++) w = tick(w, { constants: C, hooks }).world; return w; };

describe('Saturday\'s own price (D199)', () => {
  it('charges a night by its card: Saturday\'s price on the big show, the road\'s on the loop', () => {
    expect(nightPrice({ ticketPrice: cents(150) }, { card: 'big' })).toBe(150);
    expect(nightPrice({ ticketPrice: cents(150), saturdayPrice: cents(250) }, { card: 'big' })).toBe(250);
    expect(nightPrice({ ticketPrice: cents(150), saturdayPrice: cents(250) }, { card: 'loop' })).toBe(150);
  });

  it('settles the big show at its own price and the loop at the road\'s, under the rules', () => {
    const w0 = withAdmission(weeks(generateWorld(id(4), C), 3));
    expect(calendarWeek(w0.week + 1).isBigShowWeek).toBe(true);
    const w = tick(w0, { constants: C, hooks: pricing(cents(300)) }).world;
    const shows = w.history.at(-1)!.shows;
    const road = w.promotion!.ticketPrice;
    expect(w.promotion!.saturdayPrice).toBe(300);
    expect(shows.filter((s) => s.kind !== 'loop').map((s) => s.price)).toEqual([300]);
    for (const s of shows.filter((s) => s.kind === 'loop')) expect(s.price).toBe(road);
    for (const s of shows) expect(s.gate).toBe(s.attendance * s.price);
  });

  it('refuses a Saturday price without the rules, and keeps an older world\'s hash', () => {
    const w0 = weeks(generateWorld(id(4), C), 3);
    expect(() => tick(w0, { constants: C, hooks: pricing(cents(300)) })).toThrow(/without the admission rules/);
    expect(() => tick(withAdmission(w0), { constants: C, hooks: pricing(cents(301)) })).toThrow(/illegal Saturday price/);
    const { admission: _a, ...rest } = withAdmission(w0);
    expect(worldHash(rest as World)).toBe(worldHash(w0));
  });

  it('keeps the Saturday price week to week, and null sets Saturday back on the road\'s', () => {
    const w0 = withAdmission(weeks(generateWorld(id(4), C), 2));
    const set = tick(w0, { constants: C, hooks: pricing(cents(275)) }).world;
    const kept = tick(set, { constants: C, hooks: pricing(undefined) });
    expect(kept.world.promotion!.saturdayPrice).toBe(275);
    expect(kept.world.history.at(-1)!.shows.find((s) => s.kind !== 'loop')!.price).toBe(275);
    const cleared = tick(set, { constants: C, hooks: pricing(null) });
    expect(cleared.world.promotion!.saturdayPrice).toBeUndefined();
    expect(cleared.world.history.at(-1)!.shows.find((s) => s.kind !== 'loop')!.price).toBe(cleared.world.promotion!.ticketPrice);
    expect(cleared.events.some((e) => e.type === 'price_change' && (e.payload as { saturday?: boolean }).saturday === true)).toBe(true);
  });
});

describe('Port Adair answers to price under the rules (D199)', () => {
  const card = [{ wrestlers: ['a', 'b'] as const }];
  const known = (x: string) => (x === 'a' ? 0.8 : 0.5);
  const at = (p: number) => marketHouse(3_000, card, known, { price: cents(p), c: C });
  it('draws what it drew at the reference price, fewer above it and more below, never past the hall', () => {
    expect(at(Math.round(C.PRICE_REF * 100))).toBe(marketHouse(3_000, card, known));
    expect(at(275)).toBeLessThan(at(150));
    expect(at(100)).toBeGreaterThan(at(150));
    expect(marketHouse(3_000, card, () => 1, { price: cents(50), c: C })).toBe(3_000);
  });
});

const show = (townId: string, price: number, take: number, kind: ShowRecord['kind'] = 'loop', attendance = 500, capacity = 1000): ShowRecord =>
  ({ week: 1, townId, kind, capacity, attendance, price: cents(price), gate: cents(take), concessions: cents(0), payoffPool: cents(0), rent: cents(0), lineup: [] }) as unknown as ShowRecord;
const week = (shows: ShowRecord[]): WeekRecord => ({ week: 1, shows, outflow: cents(0), net: cents(0) }) as unknown as WeekRecord;

describe('the AI owner\'s two prices under the rules (D199)', () => {
  const cal = calendarWeek(5);
  // Four weeks at $1.50 then the current run at $1.75. The $1.75 run skipped Harbor (a big-show week), the town that
  // pays best; each town that played at both prices made more at $1.75.
  const history = [
    week([show('harbor', 150, 9_000), show('mill', 150, 3_000), show('lone', 150, 1_000)]),
    week([show('harbor', 150, 9_000), show('mill', 150, 3_000), show('lone', 150, 1_000)]),
    week([show('mill', 175, 3_200), show('lone', 175, 1_100)]),
    week([show('mill', 175, 3_200), show('lone', 175, 1_100)]),
  ];
  it('judges the road\'s price town by town, where the pooled climb is fooled by the mix', () => {
    expect(nextPrice(cents(175), cal, history, C)).toBe(150);
    expect(nextRoadPrice(cents(175), cal, history, C)).toBe(200);
  });
  it('holds the road\'s price when no town played at both', () => {
    const apart = [week([show('harbor', 150, 9_000)]), week([show('harbor', 150, 9_000)]), week([show('mill', 175, 3_200)]), week([show('mill', 175, 3_200)])];
    expect(nextRoadPrice(cents(175), cal, apart, C)).toBe(175);
  });
  it('moves Saturday\'s price on the last big shows, and only in a big show\'s week', () => {
    const big = calendarWeek(4), quiet = calendarWeek(5);
    const sat = (attendance: number) => show('harbor', 200, 0, 'big', attendance, 4000);
    const view = (shows: ShowRecord[], saturdayPrice?: Cents) => ({ calendar: big, history: shows.map((s) => week([s])), ticketPrice: cents(150), ...(saturdayPrice !== undefined ? { saturdayPrice } : {}) });
    expect(SATURDAY_SELLOUTS).toBe(2);
    expect(nextSaturdayPrice(view([sat(4000), sat(4000)]), cents(150), C)).toBe(175);
    expect(nextSaturdayPrice(view([sat(4000), sat(4000)], cents(200)), cents(150), C)).toBe(225);
    expect(nextSaturdayPrice(view([sat(4000), sat(3000)], cents(200)), cents(150), C)).toBe(175);
    expect(nextSaturdayPrice(view([sat(3000), sat(3800)], cents(200)), cents(150), C)).toBe(200);
    // A town without two Saturdays on the books goes at the road's price, whatever the last town sold.
    expect(nextSaturdayPrice(view([sat(4000)], cents(200)), cents(150), C)).toBeUndefined();
    expect(nextSaturdayPrice({ ...view([sat(4000), sat(4000)], cents(200)), saturdayTown: 'mill' }, cents(150), C)).toBeUndefined();
    expect(nextSaturdayPrice({ ...view([sat(4000), sat(4000)], cents(200)), saturdayTown: 'harbor' }, cents(150), C)).toBe(225);
    expect(nextSaturdayPrice({ ...view([sat(4000), sat(4000)], cents(200)), calendar: quiet }, cents(150), C)).toBe(200);
    // Held while following the road, Saturday keeps following it; a step down from the road sets its own price.
    expect(nextSaturdayPrice(view([sat(3000), sat(3800)]), cents(175), C)).toBeUndefined();
    expect(nextSaturdayPrice(view([sat(4000), sat(3000)]), cents(175), C)).toBe(150);
  });
  it('plays a year under the rules with a legal price on every night', () => {
    const w = weeks(withAdmission(generateWorld(id(9), C)), 30);
    expect(w.status).toBe('running');
    for (const s of w.history.flatMap((x) => x.shows)) expect(s.price).toBeGreaterThanOrEqual(Math.round(C.PRICE_FLOOR * 100));
  });
});

describe('the written scenarios\' bars under the admission rules (D199)', () => {
  const all = { moves: true, halls: true, admission: true }, halls = { moves: true, halls: true };
  it('takes each scenario\'s admission bars only with the move and hall rules too', () => {
    expect(barsOf(CHANNEL_SIX, all).houseGate).toBe(900_000);
    expect(barsOf(CHANNEL_SIX, halls).houseGate).toBe(CHANNEL_SIX.houseGate);
    expect(barsOf(CHANNEL_SIX, { admission: true }).houseGate).toBe(CHANNEL_SIX.houseGate);
    expect(barsOf(THREE_SATURDAYS, all).townHouse).toBe(2_000);
    expect(barsOf(THREE_SATURDAYS, all).money).toBe(barsOf(THREE_SATURDAYS, halls).money);
    expect(barsOf(THREE_SATURDAYS, halls).townHouse).toBe(2_200);
    expect(barsOf(TV_BIDS, all).marketHouse).toBe(1_300);
    expect(barsOf(TV_BIDS, halls).marketHouse).toBe(TV_BIDS.marketHouse);
    // The scenarios whose bars held keep the hall rules' bars.
    expect(barsOf(FIRST_CHAMPION, all)).toEqual(barsOf(FIRST_CHAMPION, halls));
    expect(barsOf(ROAD_TO_DECEMBER, all)).toEqual(barsOf(ROAD_TO_DECEMBER, halls));
  });
});

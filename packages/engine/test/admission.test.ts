/**
 * The admission rules (D199): Saturday's own price apart from the road's, Port Adair's demand answering to price, and
 * the AI owner's same-town comparison. Without the rules a world keeps one price and its books.
 */
import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import {
  CHANNEL_SIX, DEFAULT_HOOKS, ENGINE_VERSION, FIRST_CHAMPION, ROAD_TO_DECEMBER, RULESET_VERSION, SATURDAY_SELLOUTS, STANDARD_SCENARIO, THREE_SATURDAYS, TV_BIDS, barsOf, calendarWeek, cents, generateWorld, marketHouse, nextPrice, nextRoadPrice,
  nextSaturdayHouses, nextSaturdayPrice, nightPrice, officeSaturday, seedSaturdayHouses, tick, withAdmission, worldHash,
  type Cents, type SaturdayHouse, type SimHooks, type ShowRecord, type WeekRecord, type World,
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

describe('Who set Saturday\'s price (the 0.54.0 review)', () => {
  it('marks the office\'s own price and the owner\'s, and the office leaves the owner\'s alone in a big show\'s week', () => {
    const w0 = withAdmission(weeks(generateWorld(id(4), C), 2));
    // The owner's price: kept through week 4's big show, where the office would have priced it from the record.
    const own = tick(w0, { constants: C, hooks: pricing(cents(275)) }).world;
    expect(own.promotion).toMatchObject({ saturdayPrice: 275, saturdayBy: 'owner' });
    const big = tick(own, { constants: C, hooks: DEFAULT_HOOKS }).world;
    expect(big.week).toBe(4);
    expect(big.promotion).toMatchObject({ saturdayPrice: 275, saturdayBy: 'owner' });
    expect(big.history.at(-1)!.shows.find((s) => s.kind !== 'loop')!.price).toBe(275);
    // The office's own call is marked so, and the owner choosing the road's is the owner's too.
    const office = tick(w0, { constants: C, hooks: { ...DEFAULT_HOOKS, ownerDecisions: (a) => ({ ...DEFAULT_HOOKS.ownerDecisions(a), saturdayPrice: cents(225), saturdayBy: 'office' }) } }).world;
    expect(office.promotion).toMatchObject({ saturdayPrice: 225, saturdayBy: 'office' });
    const road = tick(office, { constants: C, hooks: pricing(null) }).world;
    expect(road.promotion!.saturdayPrice).toBeUndefined();
    expect(road.promotion!.saturdayBy).toBe('owner');
    // A mark goes with a price, and names the office only.
    expect(() => tick(w0, { constants: C, hooks: { ...DEFAULT_HOOKS, ownerDecisions: (a) => ({ ...DEFAULT_HOOKS.ownerDecisions(a), saturdayBy: 'office' }) } })).toThrow(/saturdayBy/);
    expect(() => tick(w0, { constants: C, hooks: { ...DEFAULT_HOOKS, ownerDecisions: (a) => ({ ...DEFAULT_HOOKS.ownerDecisions(a), saturdayPrice: cents(225), saturdayBy: 'owner' as 'office' }) } })).toThrow(/saturdayBy/);
  });
  it('marks every Saturday price the AI owner sets as its own', () => {
    let w = withAdmission(generateWorld(id(2), C));
    for (let k = 0; k < 30; k++) {
      w = tick(w, { constants: C, hooks: DEFAULT_HOOKS }).world;
      if (w.promotion!.saturdayPrice !== undefined) expect(w.promotion!.saturdayBy).toBe('office');
    }
    expect(w.promotion!.saturdayBy).toBe('office');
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
  it('moves Saturday\'s price on that town\'s own record, and only in a big show\'s week (the 0.54.0 review)', () => {
    const big = calendarWeek(4), quiet = calendarWeek(5);
    const h = (price: number, attendance: number, week = 1): SaturdayHouse => ({ week, price: cents(price), attendance, capacity: 4000 });
    const view = (houses: SaturdayHouse[], saturdayPrice?: Cents) => ({ calendar: big, saturdayHouses: houses, ...(saturdayPrice !== undefined ? { saturdayPrice, saturdayBy: 'office' as const } : {}) });
    expect(SATURDAY_SELLOUTS).toBe(2);
    // Two sellouts at the price the town last paid: a step up from it.
    expect(nextSaturdayPrice(view([h(150, 4000), h(150, 4000)]), cents(150), C)).toBe(175);
    expect(nextSaturdayPrice(view([h(200, 4000), h(200, 4000)], cents(250)), cents(150), C)).toBe(225);
    // Two sellouts at different prices say less: held at the last.
    expect(nextSaturdayPrice(view([h(175, 4000), h(200, 4000)]), cents(150), C)).toBe(200);
    // Under 85% full: a step down from what the town last paid; otherwise held there (the review's 3,927 of 4,000 at $2.75).
    expect(nextSaturdayPrice(view([h(200, 4000), h(200, 3000)]), cents(150), C)).toBe(175);
    expect(nextSaturdayPrice(view([h(275, 3800), h(275, 3927)], cents(225)), cents(225), C)).toBe(275);
    // One Saturday on record: held, or down if it was thin; none: the setting kept as it stands, not erased.
    expect(nextSaturdayPrice(view([h(275, 3927)]), cents(225), C)).toBe(275);
    expect(nextSaturdayPrice(view([h(275, 3000)]), cents(225), C)).toBe(250);
    expect(nextSaturdayPrice(view([h(250, 3000)]), cents(225), C)).toBeUndefined();
    expect(nextSaturdayPrice(view([], cents(275)), cents(225), C)).toBe(275);
    expect(nextSaturdayPrice({ calendar: big }, cents(225), C)).toBeUndefined();
    // Outside a big show's week the price is kept.
    expect(nextSaturdayPrice({ ...view([h(200, 4000), h(200, 4000)], cents(200)), calendar: quiet }, cents(150), C)).toBe(200);
    // A price the owner chose stands, and so does the road's when the owner chose it; an older world's price is the owner's.
    const sold = [h(200, 4000), h(200, 4000)];
    expect(nextSaturdayPrice({ ...view(sold, cents(250)), saturdayBy: 'owner' }, cents(150), C)).toBe(250);
    expect(nextSaturdayPrice({ ...view(sold), saturdayBy: 'owner' }, cents(150), C)).toBeUndefined();
    expect(nextSaturdayPrice({ calendar: big, saturdayHouses: sold, saturdayPrice: cents(250) }, cents(150), C)).toBe(250);
    expect([officeSaturday({}), officeSaturday({ saturdayBy: 'office', saturdayPrice: cents(200) }), officeSaturday({ saturdayPrice: cents(200) }), officeSaturday({ saturdayBy: 'owner' })]).toEqual([true, true, false, false]);
  });

  it('keeps each town\'s last two Saturdays, however far apart (the 0.54.0 review)', () => {
    const sat = (townId: string, week: number, price: number, attendance: number) => ({ ...show(townId, price, 0, 'big', attendance, 4000), week });
    let r = nextSaturdayHouses({}, [sat('harbor', 34, 275, 4000), show('mill', 150, 0)]);
    r = nextSaturdayHouses(r, [sat('mill', 36, 200, 2000)]);
    r = nextSaturdayHouses(r, [sat('harbor', 38, 275, 3927)]);
    r = nextSaturdayHouses(r, [sat('harbor', 47, 275, 3990)]);
    expect(Object.keys(r)).toEqual(['harbor', 'mill']);
    expect(r.harbor!.map((x) => [x.week, x.price, x.attendance])).toEqual([[38, 275, 3927], [47, 275, 3990]]);
    expect(r.mill!.map((x) => x.week)).toEqual([36]);
    expect(seedSaturdayHouses([week([sat('harbor', 34, 275, 4000)]), week([show('harbor', 150, 0)])])).toEqual({ harbor: [{ week: 34, price: 275, attendance: 4000, capacity: 4000 }] });
  });

  it('keeps the record through a played year: two Saturdays a town at most, and a town\'s price never down more than a step (the 0.54.0 review)', () => {
    let w = withAdmission(generateWorld(id(2), C));
    const seen: Array<{ week: number; town: string; price: number }> = [];
    for (let k = 0; k < 52; k++) {
      const r = tick(w, { constants: C, hooks: DEFAULT_HOOKS });
      for (const s of r.world.history.at(-1)!.shows.filter((x) => x.kind !== 'loop')) seen.push({ week: s.week, town: s.townId, price: s.price });
      w = r.world;
      for (const hs of Object.values(w.promotion!.saturdayHouses ?? {})) expect(hs.length).toBeLessThanOrEqual(2);
    }
    // A town's next Saturday starts from its own last price, however long ago: a step down at most.
    const byTown = new Map<string, typeof seen>();
    for (const x of seen) byTown.set(x.town, [...(byTown.get(x.town) ?? []), x]);
    const ok = [...byTown.values()].every((xs) => xs.every((x, k) => k === 0 || x.price >= xs[k - 1]!.price - 25));
    expect(ok).toBe(true);
    expect(w.promotion!.saturdayHouses).toBeDefined();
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
    expect(barsOf(CHANNEL_SIX, all).houseGate).toBe(950_000);
    expect(barsOf(CHANNEL_SIX, halls).houseGate).toBe(CHANNEL_SIX.houseGate);
    expect(barsOf(CHANNEL_SIX, { admission: true }).houseGate).toBe(CHANNEL_SIX.houseGate);
    expect(barsOf(THREE_SATURDAYS, all).townHouse).toBe(2_350);
    expect(barsOf(THREE_SATURDAYS, all).money).toBe(barsOf(THREE_SATURDAYS, halls).money);
    expect(barsOf(THREE_SATURDAYS, halls).townHouse).toBe(2_200);
    expect(barsOf(TV_BIDS, all).marketHouse).toBe(1_300);
    expect(barsOf(TV_BIDS, halls).marketHouse).toBe(TV_BIDS.marketHouse);
    // The scenarios whose bars held keep the hall rules' bars.
    expect(barsOf(FIRST_CHAMPION, all)).toEqual(barsOf(FIRST_CHAMPION, halls));
    expect(barsOf(ROAD_TO_DECEMBER, all)).toEqual(barsOf(ROAD_TO_DECEMBER, halls));
  });
});

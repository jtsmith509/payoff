/**
 * The hall rules (D198): each show's flat rent is set by its hall's seats; without them every hall pays the flat
 * `RENT_PER_SHOW`, so older worlds keep their books and hashes.
 */
import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import {
  DEFAULT_HOOKS, ENGINE_VERSION, FIRST_CHAMPION, ROAD_TO_DECEMBER, THREE_SATURDAYS, barsOf, startFirstChampion, startThreeSaturdays, HALL_GATE_SHARE, HALL_OPENING_CASH, HALL_PER_SEAT, RULESET_VERSION, STANDARD_SCENARIO, cents, createDraftWorld, generateDraftPool, generateWorld, hallFee, officeDraft, toCents, rent, startRoadToDecember, tick, withHalls, worldHash,
  type World,
} from '../src';

const C = loadPinnedConstants();
const id = (seed: number) => ({ seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(C) });
const week = (w: World) => tick(w, { constants: C, hooks: DEFAULT_HOOKS }).world;

describe('the hall rules (D198)', () => {
  it('rents a hall by its seats, plus the venue\'s share of the gate', () => {
    expect(hallFee(undefined, 4000)).toBeUndefined();
    expect(hallFee({ perSeat: 0.25, gateShare: 0 }, 4000)).toEqual({ flat: 1000, share: 0 });
    expect(hallFee({ perSeat: 0.25, gateShare: 0.05 }, 600)).toEqual({ flat: 150, share: 0.05 });
    expect(rent(cents(360_000), C, { flat: 1000, share: 0.1 })).toBe(cents(100_000 + 36_000));
    expect(rent(cents(360_000), C, { flat: 1000, share: 0 })).toBe(cents(100_000));
    expect(rent(cents(360_000), C)).toBe(rent(cents(360_000), C, { flat: C.RENT_PER_SHOW, share: C.RENT_GATE_SHARE }));
  });

  it('settles each night at its own hall\'s rent, and only under the rules', () => {
    const plain = week(generateWorld(id(3), C));
    const halls = week(withHalls(generateWorld(id(3), C), { perSeat: 0.5, gateShare: 0.05 }));
    for (const s of plain.history.at(-1)!.shows) expect(s.rent).toBe(rent(s.gate, C));
    const shows = halls.history.at(-1)!.shows;
    expect(shows.length).toBeGreaterThan(0);
    for (const s of shows) expect(s.rent).toBe(rent(s.gate, C, { flat: Math.round(0.5 * s.capacity), share: 0.05 }));
    // A bigger hall pays more for the same gate.
    const byCap = [...shows].sort((a, b) => b.capacity - a.capacity);
    expect(byCap[0]!.rent - Math.round(byCap[0]!.gate * 0.05)).toBeGreaterThan(byCap.at(-1)!.rent - Math.round(byCap.at(-1)!.gate * 0.05));
  });

  it('starts a scenario under them only when asked, at the default rate, and keeps the world\'s hash otherwise', () => {
    const plain = startRoadToDecember(id(2), C, {}).world;
    const halls = startRoadToDecember(id(2), C, { halls: true }).world;
    expect(plain.halls).toBeUndefined();
    expect(halls.halls).toEqual({ version: 1, perSeat: HALL_PER_SEAT, gateShare: HALL_GATE_SHARE });
    expect(worldHash({ ...halls, halls: undefined } as unknown as World)).not.toBe(worldHash(halls));
    const { halls: _h, ...rest } = halls;
    expect(worldHash(rest as World)).toBe(worldHash(plain));
  });
});

describe('a year from scratch under the hall rules (D198)', () => {
  it('opens with the smaller bank, and only under the rules', () => {
    const pool = generateDraftPool(id(5), C);
    const picks = officeDraft(pool, 'booker');
    const plain = createDraftWorld(pool, picks, C, { moves: true });
    const halls = createDraftWorld(pool, picks, C, { moves: true, halls: true });
    expect(plain.promotion!.cash).toBe(toCents(C.STARTING_CASH));
    expect(halls.promotion!.cash).toBe(toCents(HALL_OPENING_CASH));
    expect(halls.halls).toEqual({ version: 1, perSeat: HALL_PER_SEAT, gateShare: HALL_GATE_SHARE });
    expect(halls.promotion!.allowance).toEqual(plain.promotion!.allowance);
  });
});

describe('the written scenarios\' bars under the hall rules (D198)', () => {
  it('takes a scenario\'s hall bars only on a run with both the move and the hall rules', () => {
    expect(barsOf(FIRST_CHAMPION, {}).defenseStars).toBe(3);
    expect(barsOf(FIRST_CHAMPION, { moves: true }).defenseStars).toBe(3.25);
    expect(barsOf(FIRST_CHAMPION, { moves: true, halls: true }).defenseStars).toBe(3);
    expect(barsOf(THREE_SATURDAYS, { moves: true }).money).toBe(cents(200_000));
    expect(barsOf(THREE_SATURDAYS, { moves: true, halls: true })).toMatchObject({ money: cents(450_000), townHouse: 2_200, starGain: 10 });
    expect(barsOf(ROAD_TO_DECEMBER, { moves: true, halls: true })).toEqual(barsOf(ROAD_TO_DECEMBER, { moves: true }));
    // Halls without the move rules (the 0.53.0 review): no calibrated bars for that pair, so it keeps the old bars (the CLI says so).
    expect(barsOf(FIRST_CHAMPION, { halls: true })).toEqual(barsOf(FIRST_CHAMPION, {}));
    expect(barsOf(THREE_SATURDAYS, { halls: true })).toMatchObject({ money: THREE_SATURDAYS.money, townHouse: THREE_SATURDAYS.townHouse });
  });

  it('starts each written scenario under the hall rules only when asked, its own cash untouched', () => {
    for (const start of [startFirstChampion, startThreeSaturdays]) {
      const plain = start(id(7), C, { economy: { version: 1 }, moves: true }).world;
      const halls = start(id(7), C, { economy: { version: 1 }, moves: true, halls: true }).world;
      expect(plain.halls).toBeUndefined();
      expect(halls.halls?.perSeat).toBe(HALL_PER_SEAT);
      expect(halls.promotion!.cash).toBe(plain.promotion!.cash);
    }
  });
});

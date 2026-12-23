/**
 * The night decides (I411): one roll per match per town sets its length and its rating. The pure rule, away from the
 * ring: the roll, the clock, the pushes and the likely range.
 */
import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import {
  ENGINE_VERSION, NIGHT, NIGHT_Z80, RULESET_VERSION, RngStream, STANDARD_SCENARIO, createDraftWorld, generateDraftPool, isGamble,
  mainCutChance, nightDraw, nightMinutes, nightNoise, nightPushes, nightRange, nightValue, officeDraft, plannedMinutes, seedKeyedStream, skewedNoise,
} from '../src/index';

const c = loadPinnedConstants();
const stream = (key: string) => new RngStream(seedKeyedStream(11, 'night_test', key));
const DRAWS = 200_000;

describe('the clock', () => {
  it('keeps a length inside half and one and a half times the booking', () => {
    expect(nightMinutes(18, 9, { against: false })).toBe(27);
    expect(nightMinutes(18, -9, { against: false })).toBe(9);
    expect(nightMinutes(18, 9, { against: true })).toBe(9);
    expect(nightMinutes(18, 0, { against: false })).toBe(18);
  });

  it('never runs under 3 minutes, and a 1 or 2 minute booking runs as booked', () => {
    for (const b of [4, 5, 6]) expect(nightMinutes(b, -9, { against: false })).toBe(3);
    for (const v of [-9, 9]) expect([1, 2].map((b) => nightMinutes(b, v, { against: false }))).toEqual([1, 2]);
  });

  it('swings a falls match half as much again', () => {
    const v = 1;
    expect(nightMinutes(40, v, { against: false })).toBe(Math.round(40 * (1 + NIGHT.LENGTH)));
    expect(nightMinutes(40, v, { against: false, falls: true })).toBe(Math.round(40 * (1 + NIGHT.LENGTH * NIGHT.FALLS_LENGTH)));
  });

  it('runs a draw to its limit whatever the roll or the clock', () => {
    expect(nightMinutes(20, -9, { against: false, draw: true, left: 5 })).toBe(20);
    expect(plannedMinutes(20, { draw: true, left: 5 })).toBe(20);
  });

  it('cuts a main event to what is left, never under half', () => {
    expect(nightMinutes(20, 0, { against: false, left: 13 })).toBe(13);
    expect(nightMinutes(20, 0, { against: false, left: 4 })).toBe(10);
    expect(nightMinutes(20, 9, { against: false, left: 24 })).toBe(24);
    expect([plannedMinutes(20, { left: 13 }), plannedMinutes(20, { left: 4 }), plannedMinutes(20, { left: 30 }), plannedMinutes(20, {})]).toEqual([13, 10, 20, 20]);
  });
});

describe('the roll', () => {
  it('averages what a match averages today, for any skill and either swing', () => {
    for (const s of [0.2, 0.55, 0.9]) for (const swing of [1, NIGHT.GAMBLE]) {
      const rng = stream(`mean/${s}/${swing}`), old = stream(`old/${s}/${swing}`);
      let a = 0, b = 0;
      for (let i = 0; i < DRAWS; i++) {
        a += nightNoise(nightValue(rng.normal(), rng.nextFloat() < NIGHT.WIDE_CHANCE, NIGHT.PUSH_MEAN), s, swing, c);
        b += skewedNoise(s, c, old);
      }
      expect(Math.abs(a - b) / DRAWS).toBeLessThan(0.01);
    }
  });

  it('is narrower for a better storyteller, the bad side most', () => {
    const spread = (s: number, v: number) => Math.abs(nightNoise(v, s, 1, c) - nightNoise(0, s, 1, c));
    expect(spread(0.9, 1)).toBeLessThan(spread(0.2, 1));
    expect(spread(0.9, -1) / spread(0.2, -1)).toBeLessThan(spread(0.9, 1) / spread(0.2, 1));
  });

  it('never turns a match negative', () => {
    expect(nightNoise(-40, 0.2, NIGHT.GAMBLE, c)).toBe(-0.9);
    expect(nightNoise(40, 0.2, NIGHT.GAMBLE, c)).toBe(0.9);
  });

  it('is drawn from the bout key alone', () => {
    expect(nightDraw(7, '3/Mon/loop-5')).toEqual(nightDraw(7, '3/Mon/loop-5'));
    let wide = 0, against = 0;
    const n = 60_000;
    for (let i = 0; i < n; i++) { const d = nightDraw(7, `${i}/Mon/loop-5`); wide += Number(d.wide); against += Number(d.against); }
    expect(Math.abs(wide / n - NIGHT.WIDE_CHANCE)).toBeLessThan(0.005);
    expect(Math.abs(against / n - NIGHT.AGAINST)).toBeLessThan(0.007);
  });
});

describe('the pushes', () => {
  it('push only at the ends', () => {
    expect(nightPushes({ occupancy: 0.95, afterHot: false })).toEqual({ house: NIGHT.FULL, after: 0 });
    expect(nightPushes({ occupancy: 0.7, afterHot: true })).toEqual({ house: 0, after: NIGHT.AFTER });
    expect(nightPushes({ occupancy: 0.4, afterHot: false })).toEqual({ house: 0, after: 0 });
    expect(nightPushes({ occupancy: 0.39, afterHot: false })).toEqual({ house: NIGHT.THIN, after: 0 });
  });
});

describe('the likely range', () => {
  it('covers 80% of the values', () => {
    const rng = stream('z80');
    let inside = 0;
    for (let i = 0; i < DRAWS; i++) if (Math.abs(nightValue(rng.normal(), rng.nextFloat() < NIGHT.WIDE_CHANCE, NIGHT.PUSH_MEAN)) <= NIGHT_Z80) inside++;
    expect(Math.abs(inside / DRAWS - 0.8)).toBeLessThan(0.01);
  });

  it('gives minutes either side of the booking, wider for falls, none for a draw', () => {
    const r = nightRange(18, {})!;
    expect(r).toEqual({ low: Math.round(18 * (1 - NIGHT.LENGTH * NIGHT_Z80)), high: Math.round(18 * (1 + NIGHT.LENGTH * NIGHT_Z80)) });
    const falls = nightRange(24, { falls: true })!, plain = nightRange(24, {})!;
    expect(falls.high - falls.low).toBeGreaterThan(plain.high - plain.low);
    expect(nightRange(20, { draw: true })).toBeNull();
    expect(nightRange(4, {})!.low).toBeGreaterThanOrEqual(3);
  });

  it('counts No DQ and cage as gambles', () => {
    expect((['nodq', 'cage', 'falls', 'llt', undefined] as const).map((x) => isGamble(x))).toEqual([true, true, false, false, false]);
  });
});

describe('the flag', () => {
  it('goes on a drafted world only when asked', () => {
    const id = { seed: 7, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(c) };
    const pool = generateDraftPool(id, c), picks = officeDraft(pool, 'booker');
    expect(createDraftWorld(pool, picks, c, { nightRules: 'night-v1' }).nightRules).toBe('night-v1');
    expect(createDraftWorld(pool, picks, c, {})).not.toHaveProperty('nightRules');
  });
});

describe('a cut that would surprise the crowd', () => {
  const bout = { minutes: 25, finish: 'clean' } as const;
  const full = [bout, bout, bout, bout];
  it('counts the undercard, leaving the last booking intact until it runs short of time', () => {
    expect(mainCutChance(full, 100)).toBeGreaterThan(0.25);
    expect(mainCutChance(full, 115)).toBeLessThan(0.1);
    expect(mainCutChance(full, 140)).toBe(0);
    expect(mainCutChance([], 100)).toBe(0);
  });
  it('respects the limit for draws and the wider spread for falls', () => {
    const draw = { ...bout, finish: 'draw' } as const;
    expect(mainCutChance([bout, bout, bout, draw], 100)).toBe(0);
    expect(mainCutChance([draw, draw, draw, bout], 100)).toBe(0);
    // Six minutes over 25 starts at a roll of 5.5 / (25 × .27), with the wide tail about one night in twelve.
    expect(mainCutChance([bout, bout], 50)).toBeCloseTo(0.224, 2);
    expect(mainCutChance([{ ...bout, stip: 'falls' }, bout], 50)).toBeGreaterThan(0.29);
  });
});

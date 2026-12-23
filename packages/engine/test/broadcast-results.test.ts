/**
 * How a broadcast can go (I439, docs/superpowers/specs/2026-12-23-broadcast-offers-design.md): one mark gives the result
 * and the size of every measure, so the odds on the card and what the night does come from the same place.
 */
import { describe, expect, it } from 'vitest';
import { AIR, airRoll, chancesOf, markOf, rangeOf, resultAt, signalOf, sizeAt, type AirMeasure, type AirResult } from '../src/index';

const MEASURES: readonly AirMeasure[] = ['audience', 'heat', 'power', 'want', 'popularity'];
const RESULTS: readonly AirResult[] = ['flop', 'fair', 'good', 'fire'];

describe('the four results', () => {
  it('gives the approved chances', () => {
    const c = chancesOf(0, 1);
    expect(c.flop).toBeCloseTo(1 / 6, 3);
    expect(c.fair).toBeCloseTo(1 / 2, 3);
    expect(c.good).toBeCloseTo(1 / 4, 3);
    expect(c.fire).toBeCloseTo(1 / 12, 3);
  });

  it('bold widens both ends and safe all but closes them', () => {
    const bold = chancesOf(0, 1.6), safe = chancesOf(0, 0.45);
    expect(bold.flop).toBeCloseTo(0.273, 3);
    expect(bold.fire).toBeCloseTo(0.194, 3);
    expect(safe.flop).toBeLessThan(0.02);
    expect(safe.fire).toBeLessThan(0.002);
  });

  it('the chances always add up to one', () => {
    for (const mean of [-3, -0.7, 0, 0.4, 3]) for (const spread of [0.45, 1, 1.3, 2.4]) {
      const c = chancesOf(mean, spread);
      expect(c.flop + c.fair + c.good + c.fire).toBeCloseTo(1, 12);
      for (const r of RESULTS) expect(c[r]).toBeGreaterThanOrEqual(0);
    }
  });

  it('sizes stay in their bands and never fall as the mark rises', () => {
    for (const measure of MEASURES) {
      let before = -Infinity;
      for (let i = -400; i <= 400; i++) {
        const x = i / 100, size = sizeAt(measure, x), [low, high] = AIR.SIZES[measure][resultAt(x)];
        expect(size).toBeGreaterThanOrEqual(low);
        expect(size).toBeLessThanOrEqual(high);
        expect(size).toBeGreaterThanOrEqual(before);
        before = size;
      }
    }
  });

  it('uses the approved table', () => {
    expect(AIR.SIZES.audience).toEqual({ flop: [16, 19], fair: [20, 23], good: [24, 28], fire: [29, 34] });
    expect(AIR.SIZES.heat).toEqual({ flop: [-0.1, -0.05], fair: [0.05, 0.1], good: [0.15, 0.2], fire: [0.28, 0.32] });
    expect(AIR.SIZES.power).toEqual({ flop: [-20, -8], fair: [3, 10], good: [12, 25], fire: [40, 70] });
    expect(AIR.SIZES.want).toEqual({ flop: [0, 0], fair: [0.05, 0.05], good: [0.12, 0.12], fire: [0.25, 0.25] });
    expect(AIR.SIZES.popularity).toEqual({ flop: [-1, -1], fair: [0.5, 0.5], good: [1.2, 1.2], fire: [2.5, 2.5] });
  });

  it('charges what the measurements settled on', () => {
    expect(AIR.FEWER).toEqual({ audience: 0, feud: 3, show: 4, town: 4, star: 5 });
    expect(AIR.GIVEAWAY).toEqual({ HEAT: [0.2, 0.35], ROAD: 0.16, BIG: 0.2, WEEKS: 3, DIRTY: 0.5, NO_WINNER: -0.4 });
  });

  it('shows the range that holds eight in ten', () => {
    const [low, high] = rangeOf('audience', 0, 1);
    expect(low).toBeCloseTo(17.8, 2);
    expect(high).toBeCloseTo(27.73, 2);
  });
});

describe('the mark', () => {
  it('is the mean and the roll when nobody wrestles', () => {
    expect(markOf({ mean: 0.3, spread: 1.6, roll: -1 })).toBeCloseTo(-1.3, 12);
  });

  it('a match decides most of its own', () => {
    const at = (stars: number, roll: number) => markOf({ mean: 0, spread: 1, roll, stars });
    expect(at(AIR.MATCH.MID, 0)).toBeCloseTo(0, 12);
    // One standard deviation of stars moves it further than one of the roll.
    expect(at(AIR.MATCH.MID + AIR.MATCH.SD, 0)).toBeCloseTo(0.85, 12);
    expect(at(AIR.MATCH.MID, 1)).toBeCloseTo(Math.sqrt(1 - 0.85 ** 2), 12);
  });

  it('a five-star match can\'t flop', () => {
    for (const roll of [-3, 0, 3]) for (const mean of [-3, -1, 0]) for (const spread of [0.45, 1, 1.6, 2.4]) {
      expect(resultAt(markOf({ mean, spread, roll, stars: 5 }))).not.toBe('flop');
    }
  });

  it('one roll a week, the same each time', () => {
    expect(airRoll(7, 20)).toBe(airRoll(7, 20));
    expect(airRoll(7, 20)).not.toBe(airRoll(7, 21));
    expect(airRoll(7, 20)).not.toBe(airRoll(8, 20));
    let sum = 0, squares = 0;
    for (let week = 1; week <= 2000; week++) { const z = airRoll(7, week); sum += z; squares += z * z; }
    expect(Math.abs(sum / 2000)).toBeLessThan(0.07);
    expect(squares / 2000).toBeGreaterThan(0.9);
    expect(squares / 2000).toBeLessThan(1.1);
  });
});

it('a weaker signal does less', () => {
  expect([1, 0.9, 0.89, 0.5, 0.49, 0.01, 0].map(signalOf)).toEqual([1, 1, 0.75, 0.75, 0.5, 0.5, 0]);
});

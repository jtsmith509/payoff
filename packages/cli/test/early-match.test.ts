import { expect, it } from 'vitest';
import { loadPinnedConstants } from '@payoff/constants';
import { sandbox } from '../src/sameness-harness';
import { DEFAULT_HOOKS, tick, defaultAllocation, fTime, positionMult, withEarlyTrial } from '@payoff/engine';
import { bestSlot, career } from '../src/early-match';

it('moves only production and restores the normal split even after an error', () => {
  const shares = () => defaultAllocation(['opener', 'main'], loadPinnedConstants());
  const before = shares();
  expect(() => withEarlyTrial({ move: 0.5 }, () => {
    const [a, b] = shares();
    expect(b!.production).toBeCloseTo(before[1]!.production / 2);
    expect(a!.production + b!.production).toBeCloseTo(1);
    expect(a!.focus).toBe(before[0]!.focus);
    expect(b!.hype).toBe(before[1]!.hype);
    throw Error('end trial');
  })).toThrow('end trial');
  expect(shares()).toEqual(before);
});

it('relieves only the overlapping stamina charge, leaving paced draws alone', () => {
  const time = (paced = false) => fTime(30, 'main', 40, { low: 12, ideal: 16, high: 20 }, paced);
  const base = time(), draw = time(true);
  withEarlyTrial({ relief: 1 }, () => {
    expect(time()).toBeCloseTo(Math.exp(-10 / 12));
    expect(time()).toBeGreaterThan(base);
    expect(time(true)).toBe(draw);
    expect(fTime(30, 'main', 40, { low: 18, ideal: 24, high: 32 })).toBeCloseTo(Math.exp(-1));
  });
  withEarlyTrial({ opener: 1.2 }, () => {
    expect(positionMult('opener')).toBe(1.2);
    expect(time()).toBe(base);
  });
});

it('breaks ties in running order and skips unrated matches', () => {
  expect(bestSlot([null, 3, 3, 2])).toBe('middle');
  expect(bestSlot([2, 4, 3])).toBe('semi');
  expect(bestSlot([3, 3])).toBe('opener');
  expect(bestSlot([null])).toBeUndefined();
});

it('counts nights, not bookings, without charging trial replays to the books', () => {
  const r = career(1, 1);
  expect(r.weeks).toBe(1);
  expect(r.shows).toBe(5);
  expect(r.top.shows).toBe(5);
  const constants = loadPinnedConstants();
  const { summary } = tick(sandbox(1, 'night', constants), { constants, hooks: DEFAULT_HOOKS });
  expect(r.net).toBe((summary.closingCash - summary.openingCash) / 100);
});

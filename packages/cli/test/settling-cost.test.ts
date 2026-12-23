import { expect, it } from 'vitest';
import { withTastes } from '@payoff/engine';
import { opening } from '../src/one-trick';
import { study } from '../src/stop-the-trick';
import { carry, career, premium, stale } from '../src/settling-cost';

it('takes the oldest advertised payoff once and stops at twelve weeks', () => {
  expect(premium([])).toBe(0);
  expect(premium([4, 8])).toBeCloseTo(0.4);
  expect(premium([14])).toBeCloseTo(0.6);
});

it('moves only part of the heat above one, respecting the new base and cap', () => {
  expect(carry(1, 2, 2)).toBeCloseTo(1);
  expect(2 ** carry(3, 2, 2)).toBeCloseTo(3.2);
  expect(carry(90, 1.1, 1)).toBe(8);
});

it('caps only growth after the sixth week', () => {
  expect(stale(5, 2, 3)).toBe(3);
  expect(stale(6, 2, 3)).toBe(2);
  expect(stale(7, 2, 1)).toBe(1);
});

it('replays both original policies and awards no payoff to a holdout', () => {
  const start = withTastes(opening(581));
  for (const player of ['booker', 'keep'] as const) {
    const out = career(start, player, 'current', 13);
    expect(out.profit).toBe(study(start, player, {}, 13).profit);
    expect(out.changes).toBe(0);
  }
  expect(career(start, 'keep', 'sell', 13).changes).toBe(0);
  expect(career(start, 'booker', 'sell', 13).changes).toBeGreaterThan(0);
  expect(start.week).toBe(0);
}, 30000);

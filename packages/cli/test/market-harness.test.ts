import { expect, it } from 'vitest';
import { DEFAULT_HOOKS, tick, worldHash } from '@payoff/engine';
import { career, c } from '../../engine/test/market-fixtures';
import { measureMarket } from '../src/market-harness';

it('repeats the same half-year rows, with an unflagged career for today', () => {
  for (const seed of [1, 2]) {
    for (const mode of ['today', 'living', 'lift'] as const) {
      const row = measureMarket(seed, mode, 0.5, c);
      expect(measureMarket(seed, mode, 0.5, c)).toEqual(row);
      expect(row.weeks).toHaveLength(26);
      if (mode === 'living') {
        expect(row.retired).toBe(0);
        expect(row.dropped).toBeGreaterThanOrEqual(0);
        expect(row.arrivals + row.added).toBeGreaterThan(0);
      }
      if (mode === 'today') {
        let w = career(seed, false);
        for (let i = 0; i < 26; i++) w = tick(w, { constants: c, hooks: DEFAULT_HOOKS }).world;
        expect(row.hash).toBe(worldHash(w));
      }
      if (mode === 'lift') {
        expect(row.raisedGate).toBeGreaterThan(0);
        expect(row.raisedGate).not.toBe(row.gate);
        expect(row.gate).toBe(measureMarket(seed, 'living', 0.5, c).gate);
      }
    }
  }
}, 60_000);

it('counts a quarterly cut even when the wrestler left the list this week', () => {
  const row = measureMarket(1, 'living', 2, c);
  // Includes C0093 in week 78 and C0111 in week 104, both trimmed the week they signed away.
  expect(row.retired + row.dropped).toBe(24);
}, 30_000);

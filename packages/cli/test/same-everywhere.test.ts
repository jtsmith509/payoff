import { expect, it } from 'vitest';
import { compare, season } from '../src/same-everywhere';

it('distinguishes a hidden drift from changes seen mid-season, even if the last week agrees', () => {
  const a = season(7, 3);
  const b = structuredClone(a);
  b.end = 'different';
  expect(compare(a, b)).toEqual({ exact: false, winner: null, house: null, bank: null, rating: null });
  b.weeks[0]!.winner += 'changed';
  b.weeks[1]!.house[0]!++;
  b.weeks[1]!.bank++;
  expect(compare(a, b)).toEqual({ exact: false, winner: 1, house: 2, bank: 2, rating: null });
  expect(compare(a, season(7, 3)).exact).toBe(true);
});

it('instruments the replay without changing the host or the saved state', async () => {
  const { trace, promo, portable } = await import('../src/same-everywhere');
  const original = Math.cos;
  const { calls, hashes } = trace();
  expect(Math.cos).toBe(original);
  expect(promo().hashes).toEqual(hashes);
  expect(hashes).toHaveLength(11);
  const trial = { sqrt: Math.sqrt, ...portable() };
  for (const [name, args, expected] of calls) {
    const f = trial[name] as (...args: number[]) => number;
    expect(f(...args)).toBeCloseTo(expected, 12);
  }
});

import { expect, it } from 'vitest';
import { measure, impact } from '../src/what-worked';

it('counts only changes strictly beyond the threshold and preserves direction', () => {
  expect(impact([5, -5, 5.1, -8, 0], 5)).toEqual({ min: -8, max: 5.1, moved: 2, n: 5 });
  expect(impact([0.25, -0.25, -0.26], 0.25).moved).toBe(1);
});

it('reconstructs actual gates and official stars without moving the simulation', () => {
  const run = measure(7, 2, true);
  expect(run.weeks).toBe(2);
  expect(run.houses.length).toBe(10);
  expect(run.bouts.length).toBeGreaterThan(45);
  expect(run.bouts.every(b => (b.effects.length ?? Infinity) <= 0)).toBe(true);
});

/**
 * Play ahead's cash stops (the 0.53.0 review): the runway on recurring costs, and an emergency that a short runway at the
 * press doesn't excuse, so an ordinary first week plays on and a disastrous one stops.
 */
import { describe, expect, it } from 'vitest';
import { emergency, recurring, under, weeklyCost } from '../src/ahead';

describe('Play ahead\'s cash stops', () => {
  it('judges the runway on recurring costs: one-time items stay out', () => {
    expect(recurring({ outflow: 30_000, oneTime: 20_000 })).toBe(10_000);
    expect(weeklyCost([{ outflow: 9_000 }, { outflow: 30_000, oneTime: 21_000 }])).toBe(9_000);
    expect(weeklyCost([])).toBe(0);
    expect(under(50_000, 9_000, 8)).toBe(true);
    expect(under(50_000, 0, 8)).toBe(false);
  });
  it('an ordinary first week from $50,000 plays on', () => {
    // about $9,000 of costs against a $6,500 gate: down $2,500
    expect(emergency(50_000, 47_500, { outflow: 9_000 }, 9_000, false)).toBeNull();
  });
  it('a disastrous first week stops, even though the runway was already short at the press', () => {
    // an exceptional $20,000 bill that isn't a one-time budget item: a 40% drop
    expect(emergency(50_000, 30_000, { outflow: 29_000 }, 29_000, false)).toMatchObject({ kind: 'drop', loss: 20_000 });
    // a short runway at the press doesn't excuse the drop
    expect(emergency(50_000, 30_000, { outflow: 29_000 }, 29_000, true)).toMatchObject({ kind: 'drop' });
  });
  it('stops when cash newly falls under two weeks of costs, but not again for a thin start', () => {
    expect(emergency(20_000, 17_000, { outflow: 9_000 }, 9_000, false)).toMatchObject({ kind: 'thin' });
    expect(emergency(20_000, 17_000, { outflow: 9_000 }, 9_000, true)).toBeNull();
  });
  it('a planned one-time payment (the December budget) isn\'t a drop on its own', () => {
    expect(emergency(100_000, 70_000, { outflow: 40_000, oneTime: 28_000 }, 12_000, false)).toBeNull();
  });
});

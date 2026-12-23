import { expect, it } from 'vitest';
import { habits, play, opening, relative } from '../src/one-trick';

it('plays all fifteen habits against the same new Promotion Mode opening', () => {
  const w = opening(17);
  expect(w.career?.openingPay).toBe('trade-v1');
  expect(w.economy?.version).toBe(2);
  expect(w.promotion?.title).toBeFalsy();
  expect(habits).toHaveLength(15);
  const base = play(w, [], 8);
  for (const h of habits) {
    const r = play(w, [h], 8);
    expect(r.cash - r.profit).toBeCloseTo(50000);
    expect(r.rating).toBeGreaterThan(0);
    if (h === 'noPromos') expect(r.promos).toBe(0);
    if (h === 'fullPromos') expect(r.promos).toBeGreaterThan(base.promos);
    if (h === 'noRelease') expect(r.releases).toBe(0);
    if (h === 'fixed') expect(r.gate).toBeCloseTo(2.5 * r.paid);
  }
  expect(play(w, [], 8)).toEqual(base);
}, 20000);

it('compares paired cash, counts ties separately and keeps folds', () => {
  expect(relative([6, 0, 2], [2, 0, 4])).toEqual({ wins: 1, ties: 1, loss: 1, delta: [4, 0, -2] });
  expect(play(opening(3), ['cheap'], 52).fold).toBe(true);
});

it('keeps every scheduled settlement off the card, even when the booker chose loser leaves town', () => {
  expect(play(opening(1), ['keep'], 52).blocked).toBe(0);
}, 20000);

it('also refuses the firing after a double cross', () => {
  expect(play(opening(41), ['noRelease'], 52).releases).toBe(0);
}, 30000);

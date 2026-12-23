import { expect, it } from 'vitest';
import { opening, play } from '../src/one-trick';
import { adjust, study, type Rules } from '../src/stop-the-trick';

it('keeps the first draw, caps a repeat and never restores heat already lost', () => {
  const d = { draw: 1, escape: 0, share: 1, stars: 4, reset: 0, stale: false };
  expect(adjust(2, 3, { ...d, draw: 0 }, { cap: 1 })).toBe(3);
  expect(adjust(2, 3, d, { cap: 1 })).toBe(2);
  expect(adjust(2, 1, d, { cap: 1 })).toBe(1);
  expect(adjust(2, 3, d, { spend: 0.2 })).toBeCloseTo(2.85);
  expect(adjust(2, 3, { ...d, escape: 1 }, { escape: 0 })).toBe(2);
  expect(adjust(0.1, 3, { ...d, escape: 1 }, { escape: 0.2 })).toBe(0);
});

it('reproduces the original habits, scoring actual bouts and comparing like openings', () => {
  const world = opening(121);
  for (const plan of ['booker', 'draw', 'dq', 'keep', 'stars', 'drop', 'fixed'] as const) {
    const r = study(world, plan, {}, 10);
    const base = play(world, plan === 'booker' ? [] : [plan], 10);
    expect(r.profit).toBe(base.profit);
    expect(r.stars).toBeCloseTo(base.rating, 10);
    expect(r.draw).toBe(base.draws);
    expect(r.dq).toBe(base.disqualifications);
    expect(r.clean + r.dirty + r.draw + r.dq + r.nc).toBe(base.rated);
  }
}, 30000);

it('a last-visit penalty needs a previous main and the opening can be replayed', () => {
  const w = opening(124), r: Rules = { tickets: 0.04 };
  expect(study(w, 'draw', r, 1)).toEqual(study(w, 'draw', {}, 1));
  expect(study(w, 'draw', r, 10).profit).toBeLessThan(study(w, 'draw', {}, 10).profit);
  expect(w.week).toBe(0);
});

it('reduces just the repeat bonus and increases cooling only past the peak', () => {
  const e = { draw: 1, escape: 0, share: 0, stars: 2, reset: 0, stale: false };
  expect(adjust(1, 2, e, { cap: 0.5 })).toBe(1.5);
  expect(adjust(1, 2, e, { fade: 0.4 })).toBe(2);
  expect(adjust(1, 2, { ...e, stale: true }, { fade: 0.4 })).toBe(1.6);
  expect(adjust(1, 2, { ...e, share: 1 }, { spend: 0.2 })).toBe(2);
});

it('a promotion that refuses all blowoffs cannot collect the advertised bonus', () => {
  const w = opening(122);
  expect(study(w, 'keep', { payoff: 0.15 }, 12)).toEqual(study(w, 'keep', {}, 12));
  expect(study(w, 'booker', { payoff: 0.15 }, 12).triggers).toBeGreaterThan(0);
  const monthly = study(w, 'sensible', { tickets: 0.02 }, 12);
  expect(monthly.bouts).toBeGreaterThan(0);
  expect(monthly.clean + monthly.dirty + monthly.draw + monthly.dq + monthly.nc).toBe(monthly.bouts);
}, 30000);

it('takes the one-year control from the longer career, including early folds', () => {
  const rules = { cap: 1, escape: 0, fade: 0.4 };
  for (const player of ['booker', 'cheap'] as const) {
    const start = opening(126);
    const year = study(start, player, rules, 52);
    const snapshots: unknown[] = [];
    study(start, player, rules, 54, row => snapshots.push(row));
    expect(snapshots).toEqual([year]);
  }
}, 30000);

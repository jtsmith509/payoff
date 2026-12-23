import { expect, it } from 'vitest';
import { withTastes } from '@payoff/engine';
import { opening } from '../src/one-trick';
import { study } from '../src/stop-the-trick';
import { carry, career, dirty, paired, pickSlot, premium, stale } from '../src/settling-cost';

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

it('changes only the payoff and removes a condition that requires a payoff', () => {
  const m = { id: 'one', wrestlers: ['a', 'b'], finish: 'clean', minutes: 14, plannedWinner: 'b', blowoff: true } as const;
  const open = dirty({ ...m, stip: 'llt' });
  expect(open.blowoff).toBeUndefined();
  expect(open.stip).toBeUndefined();
  expect(dirty({ ...m, stip: 'cage' })).toEqual({ ...open, stip: 'cage' });
  expect(open.finish).toBe('dirty');
  expect(open.plannedWinner).toBe('b');
});

it('follows the same saved week either way and reconciles each later gate', () => {
  const start = withTastes(opening(581));
  const sample = paired(start, 1)[0]!;
  expect(start.week).toBe(0);
  expect(sample.closed.firstHeat).toBe(sample.open.firstHeat);
  expect(sample.closed.ended).toBe(true);
  expect(sample.open.ended).toBe(false);
  expect(sample.open.finish).toBe('dirty');
  for (const arm of [sample.closed, sample.open]) {
    expect(arm.windows.map(w => w.weeks)).toEqual([4, 12, 26]);
    for (const w of arm.windows) {
      expect(w.gate).toBeCloseTo(w.old + w.other + w.rest);
      expect(w.winner.top).toBeLessThanOrEqual(w.nights);
      expect(w.loser.top).toBeLessThanOrEqual(w.nights);
    }
  }
}, 30000);

it('cycles through the payoffs on a shared date, including the last match', () => {
  expect([581, 582, 583].map(seed => pickSlot(seed, 0, 3)).sort()).toEqual([0, 1, 2]);
  expect(pickSlot(581, 0, 2)).not.toBe(pickSlot(581, 1, 2));
});

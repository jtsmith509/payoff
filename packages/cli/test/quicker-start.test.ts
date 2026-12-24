import { expect, it } from 'vitest';
import { withTastes } from '@payoff/engine';
import { opening } from '../src/one-trick';
import { career } from '../src/settling-cost';
import { Credits, quicker, qualifies } from '../src/quicker-start';

it('requires the planned clean winner and a marked payoff', () => {
  const plan = { blowoff: true, plannedWinner: 'a', finish: 'clean' };
  expect(qualifies(plan, 'clean', 'a')).toBe(true);
  expect(qualifies(plan, 'dirty', 'a')).toBe(false);
  expect(qualifies(plan, 'clean', 'b')).toBe(false);
  expect(qualifies({ ...plan, finish: 'dirty' }, 'clean', 'a')).toBe(false);
  expect(qualifies({ ...plan, blowoff: false }, 'clean', 'a')).toBe(false);
});

it('uses the first declaration once, through week six, with no rematch or stacking', () => {
  const x = new Credits();
  x.award(8, 'a', 'b');
  expect(x.claim(9, 'b', 'c', 'declared')).toBe(false);
  expect(x.claim(11, 'a', 'c', 'grown')).toBe(false);
  expect(x.claim(14, 'c', 'a', 'declared')).toBe(true);
  expect(x.claim(14, 'a', 'd', 'declared')).toBe(false);
  x.award(8, 'a', 'b');
  expect(x.claim(15, 'a', 'c', 'declared')).toBe(false);
  x.award(15, 'a', 'b');
  expect(x.claim(16, 'b', 'a', 'declared')).toBe(false);
  expect(x.claim(17, 'a', 'd', 'declared')).toBe(false);
  x.award(20, 'a', 'b');
  x.award(20, 'd', 'c');
  expect(x.claim(21, 'a', 'd', 'declared')).toBe(true);
  expect(x.claim(22, 'd', 'e', 'declared')).toBe(false);
});

it('reproduces both earlier policies with and without the cap', () => {
  const start = withTastes(opening(581));
  for (const player of ['booker', 'keep'] as const) for (const cap of [false, true]) {
    const base = career(start, player, cap ? 'stale' : 'current', 26);
    const r = quicker(start, player, 0, cap, 26);
    expect([r.profit, r.gate, r.stars]).toEqual([base.profit, base.gate, base.stars]);
    expect(r.lifts).toBe(0);
    if (player === 'keep') expect(quicker(start, player, 2, cap, 26).hash).toBe(r.hash);
  }
});

it('counts actual main events and applies the boost only on a new declaration', () => {
  const start = withTastes(opening(41101));
  const trial = quicker(start, 'booker', 1, false, 52);
  expect(trial.comparisons).toBeGreaterThan(200);
  expect(trial.repeats).toBeGreaterThan(0);
  expect(trial.repeats).toBeLessThan(trial.comparisons);
  expect(trial.lifts).toBeGreaterThan(0);
  expect(trial.lifts).toBeLessThanOrEqual(Math.min(trial.declared, trial.cleanWins));
  const frequent = quicker(start, 'frequent', 1, false, 52);
  expect(frequent.payoffs).toBeGreaterThan(trial.payoffs);
});

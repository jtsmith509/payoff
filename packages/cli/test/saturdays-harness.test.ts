/**
 * The Three Saturdays harness (D192 step 2): one start per seed, each approach played from it the same way every
 * time; the baseline takes his dates away; cashing in raises the price on his dates only; the town policies move the
 * final Saturday to Millbrook; asking for the loss gets the manager's answer.
 */
import { describe, expect, it } from 'vitest';
import { loadPinnedConstants } from '@payoff/constants';
import { THREE_SATURDAYS } from '@payoff/engine';
import { adviceSection, renderSaturdaysReport, runSaturdays, saturdaysStart, type SaturdaysRun } from '../src/saturdays-harness';

const C = loadPinnedConstants();

describe('the Three Saturdays harness', () => {
  const start = saturdaysStart(2, C);
  const none = runSaturdays(2, C, 'none', 0, start, 0);
  const run = (policy: SaturdaysRun['policy'], price = 0) => runSaturdays(2, C, policy, price, start, none.net);
  const office = run('office'), cash = run('cash', 350), loss = run('local-loss'), town = run('town3');
  it('plays an approach the same way every time', () => {
    expect(run('cash', 350)).toEqual(cash);
  });
  it('takes his dates away for the baseline, and pays his cut on the others', () => {
    expect(none).toMatchObject({ dates: 0, fee: 0 });
    for (const r of [office, cash, loss]) expect(r).toMatchObject({ dates: THREE_SATURDAYS.dates.length, without: 3 * start.scenario.without! });
    expect(office.fee).toBeGreaterThanOrEqual(3 * THREE_SATURDAYS.deal.guarantee);
    expect(cash.fee).toBeGreaterThan(office.fee);
    expect(office.margin).toBeLessThan(0);
  });
  it('asks his manager for the loss at the last date, and moves the final Saturday to Millbrook', () => {
    expect(loss.manager).not.toBe('');
    expect(office.manager).toBe('');
    expect(town.finalTown).toBe('Millbrook');
    expect(town.demandMB).toBeGreaterThan(0);
  });
  it('reports every approach', () => {
    const report = renderSaturdaysReport([{ ...none, baseline: none.net }, office, cash, loss, town], [2], C);
    for (const p of ['none', 'office', 'cash at $3.50', 'local-loss', 'town3']) expect(report).toContain(`| ${p} |`);
  });
});

describe('a prospect who leaves on the last date\'s week (seed 582)', () => {
  it('asks no loss of him, and the advice plays on', () => {
    const start = saturdaysStart(582, C);
    const none = runSaturdays(582, C, 'none', 0, start, 0);
    for (const p of ['local-loss', 'advice-star'] as const) expect(() => runSaturdays(582, C, p, 0, start, none.net)).not.toThrow();
  });
});

describe('the advice\'s pass bar 1 (D219): ties or beats every fixed policy', () => {
  // Four seeds: `town2` wins two; the advice wins `won` of them.
  const runs = (won: number): SaturdaysRun[] => [1, 2, 3, 4].flatMap((seed) => [
    { seed, policy: 'town2', price: 0, won: seed <= 2, money: false, star: false, town: seed <= 2 },
    { seed, policy: 'advice', price: 0, won: seed <= won, money: false, star: false, town: seed <= won },
  ] as SaturdaysRun[]);
  const bar1 = (won: number) => adviceSection(runs(won)).find((l) => l.startsWith('1. '));
  it('is met when the advice ties the best fixed policy', () => {
    expect(bar1(2)).toMatch(/: met \(ties or beats every fixed policy, D219\)/);
  });
  it('is met when it beats it, by less than the old five points too', () => {
    expect(bar1(3)).toMatch(/: met/);
  });
  it('is missed when it trails', () => {
    expect(bar1(1)).toMatch(/: missed \(ties or beats every fixed policy, D219\)/);
  });
});

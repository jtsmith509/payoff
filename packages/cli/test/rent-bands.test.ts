/**
 * The hall defaults' band check (D199): a short `sim rent` on `HALL_RATES[1]`, under a New Game's rules with the admission
 * rules, against the bands of docs/RENT-REPORT.md (100 seeds: the median year ends about even, +$9,021 from $50,000 on engine 0.55.0, and
 * 4 in 100 fold). A change that moves a year from scratch out of the band fails `pnpm check` before a harness rerun.
 */
import { describe, expect, it } from 'vitest';
import { loadPinnedConstants } from '@payoff/constants';
import { HALL_RATES } from '@payoff/engine';
import { rentYear } from '../src/rent-harness';

const C = loadPinnedConstants();
const median = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b); const m = s.length >> 1; return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2; };

describe('the hall defaults against the rent report\'s bands', () => {
  it('ends the booker\'s year from scratch about even, with few folds, on seeds 1–25', () => {
    const r = HALL_RATES[1];
    expect(r).toEqual({ perSeat: 0.27, gateShare: 0, openingCash: 50_000 });
    const runs = Array.from({ length: 25 }, (_, i) => rentYear(i + 1, { perSeat: r.perSeat, gateShare: r.gateShare }, C, r.openingCash, true));
    const net = runs.map((x) => x.closingCash - x.startCash);
    for (const x of runs) expect(x.startCash).toBe(r.openingCash);
    expect(median(net)).toBeGreaterThan(-15_000);
    expect(median(net)).toBeLessThan(20_000);
    expect(runs.filter((x) => x.folded).length).toBeLessThanOrEqual(4);
    expect(Math.max(...net)).toBeGreaterThan(0);
    expect(Math.min(...net)).toBeLessThan(0);
  }, 120_000);
});

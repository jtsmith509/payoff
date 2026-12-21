import { describe, expect, it } from 'vitest';
import { loadPinnedConstants } from '@payoff/constants';
import { correlation, gatePerDollar, nearbyGaps, openingSeed, percentile } from '../src/opening-pay-harness';

describe('opening pay', () => {
  it('measures Pearson correlation and leaves a constant series undefined', () => {
    expect(correlation([1, 2, 3], [5, 7, 9])).toBeCloseTo(1);
    expect(correlation([1, 2, 3], [4, 1, 1])).toBeCloseTo(-Math.sqrt(3) / 2);
    expect(correlation([1, 2, 3], [1, 0, 1])).toBeCloseTo(0);
    expect(correlation([1, 1], [1, 2])).toBeNaN();
    expect(correlation([2], [1])).toBeNaN();
  });

  it('interpolates between ordered seeds like sim pay without reordering the runs', () => {
    const xs = [40, 10, 30, 20];
    expect([0, 0.1, 0.5, 0.9, 1].map(q => percentile(xs, q))).toEqual([10, 13, 25, 37, 40]);
    expect(xs).toEqual([40, 10, 30, 20]);
    expect(percentile([6], 0.9)).toBe(6);
    expect(percentile([], 0.5)).toBeNaN();
  });

  it('counts both shares of a main event once and includes pay for non-headliners', () => {
    const rows = [
      { headlineGateY1: 500, payY1: 100 },
      { headlineGateY1: 500, payY1: 300 },
      { headlineGateY1: 0, payY1: 100 },
    ];
    expect(gatePerDollar(rows)).toBe(2);
    expect(gatePerDollar([rows[2]!])).toBe(0);
    expect(gatePerDollar([{ headlineGateY1: 0, payY1: 0 }])).toBeNull();
  });

  it('compares each pair once, within one unrounded rating point', () => {
    expect(nearbyGaps([
      { rating: 50, guarantee: 100 }, { rating: 51, guarantee: 110 }, { rating: 51.1, guarantee: 90 },
    ])).toEqual([10, 20]);
  });

  it('pairs legal drafts, checks every restarted deal and follows the first year through the books', () => {
    const cases = openingSeed(1, 1, loadPinnedConstants());
    expect(cases.map(({ run }) => [run.world, run.economy, run.rosterSize])).toEqual([
      ['sandbox', 1, 10], ['sandbox', 1, 14], ['sandbox', 1, 18],
      ['promotion', 2, 10], ['promotion', 2, 14], ['promotion', 2, 18],
    ]);
    for (const { run, wrestlers } of cases) {
      const paired = cases.find(x => x.run.rosterSize === run.rosterSize)!;
      expect(wrestlers.map(x => x.id)).toEqual(paired.wrestlers.map(x => x.id));
      expect(wrestlers).toHaveLength(run.rosterSize);
      expect(run.openingWeeklyPayroll).toBe(wrestlers.reduce((s, x) => s + x.guarantee, 0));
      expect(run.reloadDifferences).toBe(0);
      expect(wrestlers.every(x => x.guarantee === x.marketValue && x.points === x.marketPoints)).toBe(true);
      expect(run.payY1).toBeCloseTo(run.guaranteesY1 + run.payoffsY1);
      expect(run.payOverRevenueY1).toBeCloseTo(run.payY1 / run.revenueY1);
      expect(run.lowestCashY1).toBeLessThanOrEqual(Math.min(50_000, run.closingCashY1));
      expect(run.weeks).toBe(52);
      expect(wrestlers.some(x => x.headlinesY1 > 0 && x.headlineGateY1 > 0)).toBe(true);
      expect(wrestlers.reduce((s, x) => s + x.headlineGateY1, 0)).toBeLessThanOrEqual(run.gateY1 + 0.01);
    }
    // Territory 1 through the page's scenario starts, including the shorter first week of a promotion.
    const booker = cases.filter(x => x.run.rosterSize === 14);
    expect(booker.map(x => x.run.closingCashY1)).toEqual([156491.98, 61789.66]);
    expect(booker[1]!.run).toMatchObject({
      payY1: 433943.33, revenueY1: 757886, departuresY1: 0, releasesY1: 4, renewalsY1: 9, raisesY1: 5, refusalsY1: 1,
    });
    const star = booker.map(x => x.wrestlers.find(w => w.id === 'C0025')!);
    expect(star.map(w => w.weeklyCost)).toEqual([1034.81, 731.97]);
    // Sum of the last bout's half-gates by show, including repeat dates of the same loop card.
    expect(star[1]).toMatchObject({ headlinesY1: 114, headlineGateY1: 135492.25, payY1: 69111.03 });
    expect(booker[1]!.wrestlers.some(x => x.experience === 'veteran' && x.role === 'prospect')).toBe(true);
  });
});

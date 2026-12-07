/**
 * The Television Bids harness (D197 step 2): one start per seed, each policy played from it the same way every time;
 * staying local keeps Channel 6; a counter is answered; the half-hour's policies book the new market's Saturday.
 */
import { describe, expect, it } from 'vitest';
import { loadPinnedConstants } from '@payoff/constants';
import { guaranteedAfter } from '@payoff/engine';
import { BIDS_POLICIES, bidsProspect, bidsStart, forecastMoney, forecastPlan, playBids, renderBidsReport } from '../src/bids-harness';

const C = loadPinnedConstants();

describe('the Television Bids harness', () => {
  const start = bidsStart(2, C);
  const prospect = bidsProspect(start.world);
  const run = (p: (typeof BIDS_POLICIES)[number]) => playBids(start, p, C, prospect);
  const local = run('local'), station = run('hour-station'), market = run('late-market');
  it('plays a policy the same way every time', () => {
    expect(run('hour-station')).toEqual(station);
  });
  it('stays local without guaranteed network weeks, and counters only when the policy does', () => {
    expect(local).toMatchObject({ counter: '', market: 0, face: 0 });
    expect(['agreed', 'refused']).toContain(station.counter);
    expect(station.record).toBeGreaterThan(0);
    expect(station.after).toBeGreaterThan(local.after);
  });
  it('books the new market for the half-hour, and judges every run', () => {
    expect(market.market).toBeGreaterThan(0);
    expect(prospect).not.toBeNull();
    for (const r of [local, station, market]) expect(r.won).toBe(r.floor && (r.money || r.faceMet || r.marketMet));
  });
  it('the forecast policy takes the offer with the most deal money by the page\'s figures (backlog 67)', () => {
    const b = start.world.bids!, tv = start.world.tv!, money = forecastMoney(start.world);
    expect(money.local).toBe((tv.fee - tv.production) * (b.endWeek - b.letters) + guaranteedAfter(tv, b.endWeek).net);
    for (const o of b.offers) expect(money[o.id]).toBe((o.fee - o.production) * o.weeks);
    const best = (['local', 'challenger', 'network'] as const).reduce((a, k) => (money[k] > money[a] ? k : a), 'local' as 'local' | 'challenger' | 'network');
    const plan = forecastPlan(start.world)[b.letters]!;
    expect(plan.accept).toBe(best);
    const r = run('forecast');
    expect(r.took).toBe(best);
    expect(run('forecast')).toEqual(r);
  });
  it('reports every policy', () => {
    const report = renderBidsReport([local, station, market], [2]);
    for (const p of BIDS_POLICIES) expect(report).toContain(`| ${p} |`);
  });
});

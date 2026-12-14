/**
 * The Television Bids harness (D197 step 2): one start per seed, each policy played from it the same way every time;
 * staying local keeps Channel 6; a counter is answered; the half-hour's policies book the new market's Saturday.
 */
import { describe, expect, it } from 'vitest';
import { loadPinnedConstants } from '@payoff/constants';
import { DEFAULT_HOOKS, guaranteedAfter, tick, type World } from '@payoff/engine';
import { BIDS_POLICIES, bestClassic, bidsProspect, bidsStart, forecastMoney, forecastPlan, playBids, renderBidsReport, rulesProfile } from '../src/bids-harness';

const C = loadPinnedConstants();

describe('the Television Bids harness', () => {
  const start = bidsStart(2, C);
  const prospect = bidsProspect(start.world);
  const run = (p: (typeof BIDS_POLICIES)[number]) => playBids(start, p, C, prospect);
  const local = run('local'), station = run('hour-station'), market = run('late-market');
  it('starts under a new game\'s rules, the finishes rules among them', () => {
    expect(start.world.finishes).toBeTruthy();
    expect(start.world.moves).toBeFalsy();
  });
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
  it('starts as the page\'s New Game, and prices the Classic on Saturday\'s own price, the road\'s left as set (the 0.54.0 review)', () => {
    expect(start.world).toMatchObject({ admission: { version: 1 } });
    expect(start.world.moves).toBeUndefined();
    expect(start.world.halls).toBeDefined();
    expect(start.world.feuds).toEqual({ version: 1 });
    expect(start.world.promos).toEqual({ version: 1 });
    expect(rulesProfile()).toBe('moves off, halls on, admission on, finishes on, feuds on, promos on, promo ends on (the page\'s New Game)');
    let w: World = start.world;
    while (w.week < start.scenario.endWeek - 1) w = tick(w, { constants: C, hooks: DEFAULT_HOOKS }).world;
    const plain = tick(w, { constants: C, hooks: DEFAULT_HOOKS }), best = bestClassic(w, C, DEFAULT_HOOKS);
    const shows = (r: typeof plain) => r.world.history.at(-1)!.shows;
    // The road: the same price on every loop night, and the office's price after it, as without the sweep.
    expect(best.world.promotion!.ticketPrice).toBe(plain.world.promotion!.ticketPrice);
    expect(shows(best).filter((s) => s.kind === 'loop').map((s) => s.price)).toEqual(shows(plain).filter((s) => s.kind === 'loop').map((s) => s.price));
    // The Classic: its own price, at least the plain week's gate.
    const classic = (r: typeof plain) => shows(r).find((s) => s.kind === 'tentpole')!;
    expect(classic(best).price * classic(best).attendance).toBeGreaterThanOrEqual(classic(plain).price * classic(plain).attendance);
    expect(best.world.promotion!.saturdayPrice ?? best.world.promotion!.ticketPrice).toBe(classic(best).price);
  });
  it('reports every policy', () => {
    const report = renderBidsReport([local, station, market], [2]);
    expect(report).toContain('Rules: moves off, halls on, admission on, finishes on, feuds on, promos on, promo ends on (the page\'s New Game).');
    expect(report).toContain('upper bound');
    for (const p of BIDS_POLICIES) expect(report).toContain(`| ${p} |`);
  });
});

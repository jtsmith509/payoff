import { it, expect, beforeAll } from 'vitest';
import { observer, type Observed } from '../../src/television/observe';
import { history } from '../../src/television/history';
let earlier: Observed[], renewal: Observed[], empty: Observed[];
beforeAll(async () => {
  const go = await observer();
  earlier = go('earlier');
  renewal = go('renewal');
  empty = go('empty');
}, 30000);
it('uses the original deal through the final local week and resolves the signed counter to a distinct offer version', () => {
  const h = history(earlier);
  expect(h[0]!.offers.filter((o) => o.parent)).toHaveLength(1);
  expect(h[1]!.terms?.offer).toBe(h[0]!.offers.find((o) => o.parent)!.id);
  expect(h[1]!.broadcast!.terms).toBe(h[0]!.opening?.id);
  expect(h[2]!.broadcast!.terms).toBe(h[1]!.terms!.id);
  expect(h[1]!.actions.find((a) => a.event === 'tv_bid_market')!.terms).toBe(h[1]!.terms!.id);
  expect(h[6]!.market).toMatchObject({ attendance: 1407, gate: 281400, scheduledBy: 'earlier/E2798' });
});
it('retains an empty second position and a skipped interview without fictitious exposure', () => {
  const b = history(empty).at(-1)!.broadcast!;
  expect(b.items.map((i) => i.aired)).toEqual([true, false, false]);
  expect(b.items[0]!.bout).toBeTruthy();
  expect(b.items[1]!.faces).toEqual([]);
});
it('keeps counted broadcasts separate from the seven early broadcasts, then starts a new window', () => {
  const rows = history(renewal);
  expect(rows.find((r) => r.week === 20)?.review?.counted).toEqual([]);
  expect(rows.find((r) => r.week === 26)?.review?.counted).toEqual([21, 22, 23, 24, 25, 26]);
  expect(rows.find((r) => r.week === 39)?.review?.counted).toEqual([34, 35, 36, 37, 38, 39]);
  expect(rows.find((r) => r.week === 26)?.broadcast?.rights).toBe(40000);
  expect(rows.find((r) => r.week === 27)?.broadcast?.rights).toBe(90000);
});
it('checks observations independently even when settlement is intact', () => {
  for (const [i, change, reason] of [
    [0, (x: Observed) => (x.trace.counter = []), /counter window/],
    [1, (x: Observed) => (x.trace.charges[0]!.source = 'network'), /charge/],
    [2, (x: Observed) => x.trace.gains.pop(), /exposure/],
    [6, (x: Observed) => x.trace.market!.attendance++, /market/],
  ] as const) {
    const a = structuredClone(earlier);
    change(a[i]!);
    expect(() => history(a)).toThrow(reason);
  }
  const b = structuredClone(renewal);
  delete b[1]!.trace.due;
  expect(() => history(b)).toThrow(/station check/);
});

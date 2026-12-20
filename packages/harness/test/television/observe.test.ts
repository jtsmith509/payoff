import { it, expect } from 'vitest';
import { observer } from '../../src/television/observe';
it('attaches this week’s charges to the departing local station before new terms take effect', async () => {
  const run = await observer();
  const [_, last, next] = run('fee');
  expect(last!.trace.charges.map((p) => p.account)).toEqual(['tv_production', 'tv_rights']);
  expect(last!.trace.charges[1]).toMatchObject({ amount: 90000, source: 'local' });
  expect(next!.trace.charges[1]).toMatchObject({ amount: 135000, source: 'challenger' });
  expect(next!.trace.air?.pick.second).toBeTruthy();
  expect(next!.trace.gains.length).toBeGreaterThan(0);
  expect(last!.trace.audience?.raw).toBeGreaterThan(0);
}, 20000);
it('records even the negative station checks without duplicate entries from decision retries', async () => {
  const run = await observer();
  const [letter, decline, quiet] = run('decline');
  expect(letter!.trace.due?.due).toBe(true);
  expect(decline!.trace.due?.due).toBe(false);
  expect(quiet!.trace.due?.next).toBe(64);
  expect(quiet!.trace.charges).toEqual([]);
});

import { it, expect } from 'vitest';
import { catalog, validate } from '../../src/history-trial/source-map';
import { incidentCase } from '../../src/history-trial/fixtures';
import { referenceCase } from '../../src/history-trial/reference';

it('referenceCatalogIsClosed', () => {
  const a = catalog();
  expect(validate(a)).toEqual([61, 18, 36, 3, 194]);
  expect(() => validate([...a.slice(1), a[1]!])).toThrow();
});
it('shadowHasOneMovement', () => {
  const { expected } = incidentCase();
  expect(expected.inventory.filter((i) => i.kind === 'cash').map((i) => i.value)).toEqual([
    { amount: -137154, cause: 'remedy', seq: 1972 },
  ]);
  expect(expected.inventory.find((i) => i.key === 'offer')?.value).toMatchObject({ forecast: 255707.5, cost: 55775 });
  expect(expected.pages.public).toEqual(['no contest', 'no contest', 'no contest']);
  expect(expected.pages.owner).toEqual(['refusal', '4 weeks', 'clearance']);
  expect(expected.pages.booker).toEqual(['plan', 'plan', 'plan']);
});
it('reproduces the pinned weekly streams and tour', () => {
  const ref = referenceCase(19688, 416);
  expect(ref.workload.origin).toBe('bc902dd / Promotion 19688');
  expect(ref.workload.requests[0]!.state).toMatchObject({
    world: { identity: { engineVersion: '0.69.1' }, promotion: { name: 'Port Quinlan Wrestling' } },
  });
  for (const [weeks, counts] of [
    [52, [3219, 2678, 4686, 1315]],
    [416, [27493, 22796, 40582, 11819]],
  ] as const) {
    const items = ref.workload.requests.slice(0, weeks).flatMap((r) => r.items);
    expect(
      ['event', 'fact', 'ledger', 'match_result'].map((k) => items.filter((i) => i.kind === k || i.type === k).length),
    ).toEqual(counts);
  }
  const week = (n: number) => ref.workload.requests[n - 1]!.items;
  expect(ref.offer).toEqual({ cost: 55775, forecast: 255707.5 });
  expect(week(21).find((i) => i.key === 'E1291')?.value).toMatchObject({
    payload: { matchId: 'C21-B-1', finish: 'no_contest' },
  });
  expect(week(22).find((i) => i.key === 'E1310')?.value).toMatchObject({ payload: { weeks: 4 } });
  expect(week(7).filter((i) => i.type === 'show')).toHaveLength(5);
  expect(
    week(7)
      .filter((i) => i.type === 'match_dropped')
      .map((i) => i.value),
  ).toMatchObject([{ day: 'Tue' }]);
  expect(
    week(22)
      .filter((i) => i.type === 'make_it_right')
      .map((i) => i.value),
  ).toMatchObject([{ seq: 1972, amount: -137154 }]);
  expect(week(1).some((i) => i.type === 'staff_booker')).toBe(true);
}, 120000);

import { tick, DEFAULT_HOOKS } from '@payoff/engine';
import { C, fixtureWorld, hooks, WRESTLERS } from '../../../engine/test/fixtures/territory';
it('cancellation is positive evidence and causes no refusal check', () => {
  const r = tick(fixtureWorld({ wrestlers: WRESTLERS.slice(0, 1) }), { constants: C, hooks: DEFAULT_HOOKS });
  expect(r.events.filter((e) => e.type === 'show_cancelled')).toHaveLength(5);
  expect(r.events.some((e) => e.type === 'refusal_check' || e.type === 'match_result')).toBe(false);
});
it('records the paired reference decisions independently of a future sampling policy', () => {
  const wrestlers = WRESTLERS.map((w) =>
    ['W08', 'W13'].includes(w.id) ? { ...w, doBusiness: 10, promoterLoyalty: 15 } : w,
  );
  for (const [seed, choice] of [
    [1964, 'call_bluff'],
    [1965, 'threaten'],
    [2685, 'pay'],
  ] as const) {
    const outcomes = (['change_finish', 'call_bluff'] as const).map((first) => {
      const r = tick(fixtureWorld({ seed, week: 3, wrestlers }), {
        constants: C,
        hooks: hooks({
          refusalResponse: ({ situation: s }) => (s.wrestlerId === 'W08' ? first : choice),
        }),
      });
      expect(r.events.filter((e) => e.type === 'refusal').map((e) => e.payload.wrestlerId)).toEqual(['W08', 'W13']);
      if (seed === 2685)
        expect(r.ledger.filter((l) => l.account === 'refusal_payoff')).toMatchObject([{ seq: 104, amount: -15000 }]);
      return r.events.some(
        (e) => e.type === 'double_cross_decision' && e.payload.doubleCross && e.participants.includes('W13'),
      );
    });
    expect(outcomes).toEqual(seed === 1964 ? [true, false] : [false, true]);
  }
});
it('requires every pinned binding even if another known source has replaced it', () => {
  const a = catalog();
  const read = a.find((b) => b.role === 'Read')!;
  read.name = 'fictional';
  expect(() => validate(a)).toThrow();
});

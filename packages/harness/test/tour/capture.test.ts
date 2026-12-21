import { beforeAll, expect, it } from 'vitest';
import { runTours, type Trials } from '../../src/tour/capture';
import { instrument } from '../../src/tour/instrument';
let runs: Trials;
beforeAll(async () => {
  runs = await runTours();
}, 30000);
it('follows the same opponent, injury and one failed search across a five-date lock', () => {
  const { trace: t, settled } = runs.reference;
  expect(t.dates.map((d) => d.day)).toEqual(['Mon', 'Tue', 'Wed', 'Thu', 'Fri']);
  const main = t.lock.bookings.find((r) => r.plan.id === 'C7-L-5')!;
  const rr = t.resolutions.filter((r) => r.booking === main.id);
  expect(rr).toHaveLength(2);
  expect(rr[0]!.performance).toMatchObject({
    event: 'E409',
    credits: [{ person: 'C0006' }, { person: 'C0015' }],
    injuries: ['E411'],
  });
  expect(rr[1]!.sides[1]).toMatchObject({ original: 'C0015', cause: 'E411', search: { pick: null } });
  expect(rr[1]!.removal).toMatchObject({ event: 'E413', side: 2, through: t.dates[4]!.id });
  expect(t.nights.map((n) => n.live.includes(main.id))).toEqual([true, true, false, false, false]);
  expect(settled.summary.appearances.C0015).toBe(1);
  expect(t.resolutions).toHaveLength(22);
});
it('retains a carried choice only while eligible, then credits the new performer', () => {
  const rr = runs.carry.trace.resolutions.filter((r) => r.alias === 'C7-L-1');
  const original = rr[1]!.sides[0]!.search!;
  expect(original.pick).toBe('C0006');
  expect(rr[2]!.sides[0]!.carry).toMatchObject({ origin: original.id, eligible: true });
  expect(rr[2]!.sides[0]!.search).toBeUndefined();
  expect(rr[3]!.sides[0]!.carry).toMatchObject({ origin: original.id, eligible: false, cause: 'E418' });
  expect(rr[3]!.sides[0]!.search!.id).not.toBe(original.id);
  expect(rr[3]!.performance!.credits[0]!.person).toBe('C0015');
  expect(rr[4]!.sides[0]!.carry!.origin).toBe(rr[3]!.sides[0]!.search!.id);
});
it('records two different opponents for one decision and distinguishes a released pick from a skipped side', () => {
  const dual = runs.double.trace.resolutions[4]!.sides[1]!.search!;
  expect(dual.other).toBe('C0006');
  expect(dual.tiers.flatMap((t) => t.scores.map((s) => s.opponent))).toEqual(['C0014']);
  const r = runs.release.trace.resolutions;
  expect(r[5]!.sides[0]).toMatchObject({ use: 'released', selection: 'C0015' });
  expect(r[5]!.performance).toBeUndefined();
  expect(r[6]!.sides[0]).toMatchObject({ use: 'confirmed', selection: 'C0015' });
  expect(runs.stop.trace.resolutions[5]!.sides[1]).toMatchObject({ original: 'C0027', use: 'skipped', stoppedBy: 1 });
});
it('rejects a missing or ambiguous source anchor', () => {
  expect(() => instrument('sim/hooks.ts', '')).toThrow(/anchor/);
});

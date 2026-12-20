import { expect, it } from 'vitest';
import { play, trustProbe, plans, type Path } from '../../src/angle/scenarios';
import { play as prior } from '../../src/recovery/scenarios';
const cases = new Map<Path, ReturnType<typeof play>>();
function at(path: Path, w: number) {
  if (!cases.has(path)) cases.set(path, play(path));
  const f = cases.get(path)!.find((q) => q.week === w)!;
  const { events, ledger, world } = f.result;
  const pair = world.relationships.find((r) => r.key === plans[path].pair);
  return {
    f,
    pair,
    rec: events.filter((e) => e.type === 'recovery'),
    money: ledger.filter((l) => l.account === 'make_it_right').map((l) => l.amount),
  };
}
it('retains the real Shadow incident and distinguishes policy, advice and the settled choice', () => {
  const g = prior('shadowNow');
  expect(at('story', 21).f.result).toStrictEqual(g[0]!.result);
  expect(at('discipline', 22).f.result).toStrictEqual(g[1]!.result);
  const x = at('story', 22);
  expect(x.f.reviews[0]).toMatchObject({
    incident: { id: 'W21-Sat/C21-B-1', victim: 'C0015' },
    proposal: { suspendWeeks: 4 },
    advice: { plan: { storyAngle: true, makeItRight: false } },
    reply: { storyAngle: true, makeItRight: true },
  });
  expect(x.money).toEqual([-137154]);
  expect(at('advice', 22).money).toEqual([]);
  expect(at('advice', 22).rec[0]!.payload.popularity).toBe(-8);
});
it('starts next week, runs for eight weeks and shifts by one with verification', () => {
  expect(at('story', 22).pair!.heat).toStrictEqual(at('town', 22).pair!.heat);
  expect(at('story', 23).pair!.heat!.exponent).toBeGreaterThan(at('town', 23).pair!.heat!.exponent);
  expect(at('story', 30).pair!.storyAngleWeeksLeft).toBe(0);
  expect(at('wait', 22).rec).toHaveLength(0);
  expect(at('wait', 23).f.reviews[0]!.incident.phase).toBe('after_finding');
  expect(at('wait', 30).pair!.storyAngleWeeksLeft).toBe(1);
  expect(at('wait', 31).pair!.storyAngleWeeksLeft).toBe(0);
});
it('keeps invalid and superseded plans out of the official history', () => {
  const x = at('edit', 22);
  expect(x.f.rejected.length).toBeGreaterThanOrEqual(2);
  expect(x.f.previews).toHaveLength(1);
  expect(x.f.result).toStrictEqual(at('town', 22).f.result);
});
it.each(['mutual', 'gone', 'missing', 'divided'] as const)('refuses an illegal story in %s', (path) => {
  const a = at(path, 24);
  expect(a.f.reviews[0]!.incident.legal.storyAngle).toBe(false);
  expect(a.f.rejected[0]!.answer.kind).toBe('invalid');
  expect(a.rec.every((r) => r.payload.storyAngle === false)).toBe(true);
});
it('keeps two same-pair incidents and equal payments, and refreshes instead of stacking weeks', () => {
  expect(at('double', 24).money).toEqual([-56000, -56000]);
  expect(at('double', 24).pair!.storyAngleWeeksLeft).toBe(8);
  expect(at('double', 25).pair!.storyAngleWeeksLeft).toBe(7);
  expect(at('refresh', 25).pair!.storyAngleWeeksLeft).toBe(8);
  expect(at('showman', 24).f.reviews.every((r) => r.proposal.storyAngle)).toBe(true);
});
it('captures the existing same-band advice divergence without qualifying it as V4.2 compliant', () => {
  const t = trustProbe();
  const a = t.find((x) => x.accuracy === 0.75)!,
    b = t.find((x) => x.accuracy === 0.8)!;
  expect(a.label).toBe(b.label);
  expect(a.belief).toBeCloseTo(0.5625);
  expect(b.belief).toBeCloseTo(0.63158);
  expect([a.advice.plan.storyAngle, b.advice.plan.storyAngle]).toEqual([false, true]);
  expect(new Set(t.map((r) => r.label)).size).toBe(3);
});

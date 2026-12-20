import { expect, it, beforeAll } from 'vitest';
import { observer } from '../../src/angle/observe';
let run: Awaited<ReturnType<typeof observer>>;
beforeAll(async () => {
  run = await observer();
});
it('records the applied incident, not an abandoned preview', () => {
  const f = run('edit')[1]!;
  expect(f.trace.applied).toEqual([]);
  expect(f.trace.charges).toHaveLength(1);
});
it('sees real ordered risk checks, dated uses in the draw and the match, and pre-spend buildup', () => {
  const [, first, next] = run('story');
  expect(first!.trace.applied[0]).toMatchObject({ worker: 'C0034', incident: 'W21-Sat/C21-B-1' });
  expect(first!.trace.checks.length).toBeGreaterThan(0);
  expect(first!.trace.bouts).toHaveLength(5);
  expect(first!.trace.bouts.every((b) => !b.enabled)).toBe(true);
  expect(next!.trace.bouts.every((b) => b.enabled && b.matchHype === b.drawHype)).toBe(true);
  expect(next!.trace.growth[0]).toMatchObject({ storyAngle: true });
  expect(next!.trace.growth[0]!.built).toBeCloseTo(5.07774882);
});
it('does not coalesce identical pairs or replay charges', () => {
  const [a] = run('double');
  expect(a!.trace.assignments.map((x) => [x.prior, x.set])).toEqual([
    [0, 8],
    [8, 8],
  ]);
  expect(a!.trace.charges).toHaveLength(2);
});

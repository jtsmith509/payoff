import { it, expect, beforeAll } from 'vitest';
import { observer } from '../../src/opener/observe';
let run: Awaited<ReturnType<typeof observer>>;
beforeAll(async () => {
  run = await observer();
});
it('separates the booker’s comparison at issue, the actual rating and the weekly mean', () => {
  const f = run('booker')[1]!;
  expect(f.trace.worth[0]).toMatchObject({ slot: 'C11-L-S1', after: 0 });
  expect(f.trace.worth[0]!.opening).toBeCloseTo(0.134);
  expect(f.trace.ratings.filter((r) => r.opener !== null)).toHaveLength(5);
  expect(f.trace.credits.at(-1)).toMatchObject({ count: 5 });
  expect(f.trace.credits.at(-1)!.sum / 5).toBeCloseTo(0.09278786138);
});
it('keeps all contributors while applying one multiplier to the actual bout', () => {
  const t = run('duet')[0]!.trace;
  expect(t.credits).toHaveLength(10);
  expect(t.ratings.filter((r) => r.opener === 1.08 && r.heat === 1.05)).toHaveLength(5);
  expect(t.segments.filter((s) => s.opened)).toHaveLength(10);
  expect(t.exposure).toHaveLength(10);
});
it('captures the capped and uncapped measures and never commits an abandoned preview', () => {
  const t = run('cap').at(-1)!.trace;
  expect(t.ratings.find((q) => q.day === 'Sat' && q.index === 0)).toMatchObject({ stars: 2, opener: 1.08 });
  expect(t.credits[0]!.added).toBe(0);
  expect(run('edit')[0]!.trace.credits).toEqual([]);
});
it('captures the actual substitute alongside the proposed target', () => {
  const t = run('target')[0]!.trace;
  expect(t.shows[1]!.effective[0]!.wrestlers).toContain('C0007');
  expect(t.segments[1]).toMatchObject({ ran: true, target: null, placed: false, opened: false });
});

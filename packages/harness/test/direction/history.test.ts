import { beforeAll, it, expect } from 'vitest';
import { capture, type Recorded } from '../../src/direction/observe';
import { people, sentiments, programs, championship } from '../../src/direction/history';
let x: Recorded[];
beforeAll(async () => {
  x = (await capture()).filter((v) => v.lane === 'league');
}, 20000);
it('remaps every local key, preserving both directions before sorting and null staff memory', () => {
  const w = x[0]!.before;
  const ids = people(w, 'league');
  const rekey = ids.toReversed().map((s, i) => ({ ...s, local: i + 500 }));
  const a = sentiments(w, ids);
  expect(sentiments(w, rekey)).toEqual(a);
  const p = a.find((r) => r.engineKey === 'W01|W08')!;
  expect(p.first).toBe(ids.find((i) => i.alias === 'W08')!.key);
  expect(p.values.map((v) => [v.affinity, v.cooperation])).toEqual([
    [12, 0.7],
    [4, 0.2],
  ]);
  expect(a.find((r) => r.a === 'S-OWN' || r.b === 'S-OWN')?.values[0]?.cooperation).toBeNull();
  expect(() =>
    sentiments(
      w,
      ids.map((p) => ({ ...p, local: 4 })),
    ),
  ).toThrow(/local/);
});
it('ties ordered beats to each start, keeping the real declaration sides across a restart', () => {
  const h = programs(x);
  expect(h.runs.map((r) => [r.start, r.members])).toEqual([
    [23, ['W01', 'W08']],
    [33, ['W08', 'W01']],
  ]);
  expect(h.runs[1]!.previous).toBe(h.runs[0]!.id);
  expect(h.ends.map((r) => [r.week, r.reason])).toEqual([
    [32, 'dropped'],
    [36, 'lapsed'],
  ]);
  expect(h.beats.filter((b) => b.type === 'bout').map((b) => b.week)).toEqual([
    ...Array(5).fill(23),
    ...Array(5).fill(33),
  ]);
  expect(h.beats.filter((b) => b.type === 'paused')).toHaveLength(8);
  expect(programs(x.slice(0, 9)).ends).toEqual([]);
  const bad = structuredClone(x);
  bad[10]!.trace.memory.reverse();
  expect(() => programs(bad)).toThrow(/memory/);
});
it('keeps the belt through a defense and a vacant DQ, closes each recognized holder exactly once', () => {
  const h = championship(x);
  expect(h.reigns.map((r) => r.holder)).toEqual(['W02', 'W03', 'W08']);
  const [first, defense, vacancy, dq, crown, change] = h.actions;
  expect(defense!.previous).toBe(first!.resulting);
  expect(defense!.resulting).toBe(first!.resulting);
  expect(vacancy!.resulting).toBeNull();
  expect(dq).toMatchObject({ kind: 'still_vacant', previous: null, resulting: null, defense: null });
  expect(crown!.previous).toBeNull();
  expect(change!.previous).toBe(crown!.resulting);
  expect(championship(x.slice(0, 9)).reigns).toHaveLength(1);
  const bad = structuredClone(x);
  bad[11]!.trace.title!.kind = 'defended';
  expect(() => championship(bad)).toThrow(/verdict/);
});

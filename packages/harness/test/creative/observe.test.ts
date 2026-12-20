import { beforeAll, it, expect } from 'vitest';
import { observer } from '../../src/creative/observe';
let run: Awaited<ReturnType<typeof observer>>;
beforeAll(async () => {
  run = await observer();
});
it('keeps the order of two turns and two switches before a single public commission', () => {
  const t = run('combined')[0]!.trace;
  expect(t.turns.map((x) => x.id)).toEqual(['C0011', 'C0004']);
  expect(t.switches.map((x) => x.id)).toEqual(['C0004', 'C0011']);
  expect(t.belt!.after).toMatchObject({ holder: null, lineage: [], crowning: 21 });
  expect(t.gate?.problems).toEqual([]);
});
it('can recover a first-week assignment overwritten before any bout', () => {
  const t = run('seed')[0]!.trace;
  expect(t.seeds.find((s) => s.id === 'C0004')!.move).toEqual(t.switches[0]!.before);
  expect(t.switches[0]!.after).toMatchObject({ tries: 0, hits: 0, wins: 0, towns: {}, since: 14 });
});
it('separates saved calls from keyed hits and resolves a held match by occurrence', () => {
  const x = run('try')[0]!.trace,
    y = run('save')[0]!.trace;
  const moves = (t: typeof x) => t.moves.filter((m) => m.id === 'C0004' && m.source === 'explicit');
  expect(moves(x).map((m) => m.hit)).toEqual([true, false, true, true]);
  expect(moves(y).map((m) => m.tried)).toEqual([false, false, false, false]);
  expect(x.draws.length - y.draws.length).toBe(4);
  expect(new Set(moves(x).map((m) => m.event)).size).toBe(4);
});
it('captures the actual rematch cost including a waiver with no event', () => {
  const cost = (lane: 'turn' | 'still') => run(lane)[1]!.trace.pairs.find((x) => x.key === 'C0007|C0018')!.cost;
  expect(cost('turn')).toBe(0);
  expect(cost('still')).toBeGreaterThan(0);
});
it('observes a rejected late commission and a revised offer without promoting either', () => {
  const f = run('revise')[0]!,
    a = f.attempts[f.superseded[0]!.call - 1]!;
  expect(a.belt).toBeTruthy();
  expect(f.trace.belt).toBeNull();
  expect(f.attempts.some((t) => t.gate?.problems.length && t.switches.length === 2)).toBe(true);
});
it('binds the native verdict even for a failed crowning with a named winner', () => {
  const f = run('vacant')[0]!;
  expect(f.trace.resolutions[0]!.result.kind).toBe('still_vacant');
  expect(f.result.events.find((e) => e.id === f.trace.resolutions[0]!.match)?.payload.winnerId).toBe('C0011');
});

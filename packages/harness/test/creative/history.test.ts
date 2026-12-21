import { it, expect, beforeAll } from 'vitest';
import { observer } from '../../src/creative/observe';
import { history, publicFacts } from '../../src/creative/history';
let run: Awaited<ReturnType<typeof observer>>;
beforeAll(async () => {
  run = await observer();
});
it('links the share on performed nights to the day of the turn', () => {
  const p = history(run('turn'));
  expect(p.slice(1, 6).map((x) => x.sides.find((s) => s.id === 'C0007')?.share)).toEqual([
    0.7, 0.7749999999999999, 0.85, 0.925, 1,
  ]);
  expect(p[1]!.pairs.find((r) => r.key === 'C0007|C0018')!.reopened).toBe('turn');
  expect(p[1]!.sides.find((s) => s.id === 'C0007')?.next).toBe(22);
});
it('keeps each change separate even when returning to the same name', () => {
  const r = history(run('back'));
  const a = r[0]!.switches[0]!,
    b = r[1]!.switches[0]!;
  expect(a.to).toBe(b.from);
  expect(a.from).not.toBe(b.to);
  expect(b.after.towns).toEqual({});
});
it('records missing attempts as saves only with matching producer evidence', () => {
  const r = history(run('switch'));
  const calls = r.flatMap((x) => x.calls).filter((m) => m.id === 'C0004');
  expect(calls.filter((m) => m.tried)).toHaveLength(41);
  expect(calls.filter((m) => m.cross)).toHaveLength(8);
  expect(calls.filter((m) => m.deciding)).toHaveLength(1);
  expect(calls.filter((m) => m.source === 'routine' && !m.tried).every((m) => m.draw === null)).toBe(true);
});
it('keeps the raw commission private and distinguishes a title from its reigns', () => {
  const rows = history(run('release'));
  expect(rows[0]!.title.key).toBe(rows[4]!.title.key);
  expect(rows[0]!.titles[0]!.to).not.toEqual(rows[4]!.titles[0]!.to);
  expect(rows[1]!.titles[0]!.from).toEqual(rows[0]!.titles[0]!.to);
  expect(rows[4]!.titles[0]!.from).toBeNull();
  const g = history(run('combined'));
  expect(publicFacts(g, 16)).toEqual([]);
  expect(publicFacts(g, 17).map((q) => q.claim)).toEqual(['turn', 'turn', 'title_commissioned']);
});
it('refuses a redirected town, an impossible recognition balance and a private leak', () => {
  const a = run('try');
  a[0]!.trace.matches[0]!.town = 'fiction';
  expect(() => history(a)).toThrow(/occurrence/);
  const b = structuredClone(run('back'));
  b[0]!.trace.moves[0]!.after = { ...b[0]!.trace.moves[0]!.after, hits: 900 };
  expect(() => history(b)).toThrow(/learning/);
  const g = JSON.parse(JSON.stringify(run('combined')));
  g[0].result.facts.find((q: { claim: string }) => q.claim === 'move_change').audience = 'public';
  expect(() => history(g)).toThrow(/disclosure/);
});

import { it, expect, beforeAll } from 'vitest';
import { observer } from '../../src/retirement/observe';
let run: Awaited<ReturnType<typeof observer>>;
beforeAll(async () => {
  run = await observer();
});
it('keeps both injury draws on every side and the negative result before the hit', () => {
  const f = run('injury')[2]!,
    t = f.trace;
  expect(t.rolls.length).toBe(f.result.events.filter((e) => e.type === 'match_result').length * 2);
  const [a, b] = t.rolls.filter((r) => r.worker === 'C0011');
  expect(a?.day).toBe('Mon');
  expect(a!.u).toBeGreaterThanOrEqual(a!.chance);
  expect(b!.day).toBe('Tue');
  expect(b!.u).toBeLessThan(b!.chance);
  expect(b!.drop).toBeCloseTo(8.029315052234525, 12);
  expect(t.searches).toEqual([{ day: 'Wed', match: 'C40-L-5', out: 'C0011', kept: null, candidates: [] }]);
  expect(t.nights.map((n) => n.effective.length)).toEqual([5, 5, 4, 4, 4]);
});
it('records the first crossing separately from the final rating and skips a departure draw', () => {
  const t = run('rebound')[0]!.trace;
  const d = t.drift.find((v) => v.worker === 'C0011')!;
  expect(d.pendingBefore).toBe(true);
  expect(d.result.next).toBeGreaterThan(100 / 15);
  expect(d.pendingAfter).toBe(true);
  expect(t.gates.find((v) => v.worker === 'C0011')).toMatchObject({ reason: 'retirement', draw: null });
  expect(t.gates.some((v) => v.draw !== null)).toBe(true);
});
it('separates the pre-booking vacancy from the later match in the very same week', () => {
  const t = run('working')[1]!.trace;
  expect(t.vacancies[0]!.after.holder).toBeNull();
  expect(t.vacancies[0]!.before.holder).toBe('C0019');
  expect(t.vacancies[0]!.after.prestige).toBe(t.vacancies[0]!.before.prestige - 10);
  expect(t.mail.some((m) => m.claim === 'title_vacated')).toBe(true);
  expect(t.mail.some((m) => m.claim === 'retirement')).toBe(false);
});
it('records both pending reasons before the retirement branch clears them', () => {
  const f = run('both')[1]!;
  expect(f.trace.exits[0]).toMatchObject({
    worker: 'C0023',
    retirement: true,
    departure: true,
    leaving: 'not_renewed',
  });
  expect(f.result.world.wrestlers.C0023!.leaving).toBe('not_renewed');
});

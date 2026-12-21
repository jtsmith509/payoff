import { expect, it, beforeAll } from 'vitest';
import { observer } from '../../src/retirement/observe';
import { paths } from '../../src/retirement/scenarios';
import { qualify } from '../../src/retirement/proof';
let run: Awaited<ReturnType<typeof observer>>;
beforeAll(async () => {
  run = await observer();
});
it('reconstructs all checks from separate ordinary careers and compares before encoding', () => {
  for (const path of paths) {
    const g = run(path),
      ref = qualify(g);
    expect(ref[0]!.trace).not.toBe(g[0]!.trace);
    expect(ref).toStrictEqual(g);
  }
}, 45000);
it('rejects a coherent false planned winner on both the trace and ordinary event copy', () => {
  const g = structuredClone(run('injury')),
    f = g[2]!;
  const m = f.trace.nights[0]!.effective.find((m) => m.id === 'C40-L-5')!;
  const b = f.result.events.find((e) => e.id === 'E2412')!.payload.booked as { winner: string };
  b.winner = 'C0039';
  Object.assign(m, { plannedWinner: b.winner });
  expect(() => qualify(g)).toThrow('injury/40/session');
});
it('detects hidden losses even if closing state and pay are unchanged', () => {
  const g = run('rebound'),
    f = g[0]!;
  f.trace.drift.find((d) => d.worker === 'C0011')!.pendingBefore = false;
  expect(() => qualify(g)).toThrow('rebound/40/drift');
  const b = run('injury');
  b[2]!.trace.rolls[0]!.v = 0;
  expect(() => qualify(b)).toThrow('injury/40/rolls');
  const a = run('both');
  a[1]!.trace.exits[0]!.departure = false;
  expect(() => qualify(a)).toThrow('both/37/exits');
});
it('rejects backdating the press item to the week of the vacancy', () => {
  const g = structuredClone(run('wear')),
    mail = g[3]!.trace.mail.find((m) => m.claim === 'title_vacated')!;
  expect(mail.deliveredWeek).toBe(42);
  Object.assign(mail, { deliveredWeek: 41 });
  expect(() => qualify(g)).toThrow('wear/41/mail');
});

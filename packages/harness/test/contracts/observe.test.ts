import { beforeAll, expect, it } from 'vitest';
import { observer } from '../../src/contracts/observe';
import { champ, play, rival } from '../../src/contracts/scenarios';
let run: Awaited<ReturnType<typeof observer>>;
beforeAll(async () => {
  run = await observer();
});
it('counter offers use one protected variate per expiring deal with different chances', () => {
  const [win, loss] = (['counter', 'refused'] as const).map((k) => run(k)[6]!.trace.rounds[0]!.check!);
  expect(win!.u).toBe(loss!.u);
  expect(win!.p).toBeGreaterThan(win!.u);
  expect(loss!.p).toBeLessThanOrEqual(loss!.u);
  expect(win!.u).toBeCloseTo(0.345, 3);
  expect(run('accept')[6]!.trace.rounds[0]!.check).toBeNull();
});
it('separates three rejected replies and the superseded evaluation from the actual use', () => {
  const f = run('revise')[0]!;
  expect(f.attempts.filter((a) => a.status === 'invalid').map((a) => a.rounds[0]!.check)).toEqual([null, null, null]);
  expect(f.attempts.find((a) => a.call === f.previews[0]!.call)!.rounds[0]!.check!.u).toBeCloseTo(0.345, 3);
  expect(f.trace.rounds[0]!.answer.kind).toBe('accept');
  expect(f.result).toStrictEqual(play('accept')[6]!.result);
});
it('takes payment identities at posting and captures the silent weekly departure gate', () => {
  const w = run('counter')[6]!;
  expect(w.trace.pay.filter((l) => l.worker === champ).map((l) => [l.deal.key, l.account])).toEqual([
    ...Array(5).fill(['C0023/2', 'payoff']),
    ['C0023/2', 'guarantee'],
  ]);
  expect(w.trace.risk.find((r) => r.worker === champ)!.without).toBeNull();
  expect(w.trace.pressure.find((r) => r.worker === champ)!.weeks).toBe(0);
  const v = run('wire')[0]!.trace.risk.find((r) => r.worker === rival)!;
  expect(v.without!).toBeLessThanOrEqual(v.u);
  expect(v.u).toBeLessThan(v.p);
  expect(v.office).toBe('X1');
});
it('captures the notice, original deal at separation and routed documents before pruning', () => {
  const frames = run('let_go');
  expect(frames[2]!.trace.notices[0]!.worker).toBe(champ);
  expect(frames[7]!.trace.exits[0]).toMatchObject({ worker: champ, leaving: 'not_renewed', deal: 'C0023/1' });
  expect(frames[7]!.trace.mail.some((m) => m.claim === 'title_vacated')).toBe(true);
});

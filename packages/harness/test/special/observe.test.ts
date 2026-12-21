import { expect, it } from 'vitest';
import { observer } from '../../src/special/observe';
it('separates the permission fee from the booking and actual result in three matched branches', async () => {
  const run = await observer();
  const [plain, permitted, used] = (['plain', 'permission', 'honor'] as const).map((k) => run(k)[4]!);
  for (const x of [permitted, used]) expect(x!.before).toStrictEqual(plain!.before);
  expect(plain!.answers.cards).toEqual(permitted!.answers.cards);
  expect([plain, permitted, used].map((x) => x!.trace.fees[0]!.bonus)).toEqual([0, 50000, 50000]);
  expect(used!.trace.ask?.first?.id).toBe('C0015');
  expect(
    used!.result.events.find((e) => e.type === 'match_result' && e.participants.includes('C0032'))?.payload.winnerId,
  ).toBe('C0015');
}, 25000);
it('observes the budget rates before they disappear and binds each signed entry at posting', async () => {
  const run = await observer(),
    f = run('wash')[1]!;
  expect(f.trace.adjust?.rates).toEqual({ raise: 0.9, refund: 0.85 });
  expect(f.trace.lines.filter((l) => l.account === 'event_budget').map((l) => l.amount)).toEqual([-42500, 42500]);
});
it('retains the negative allowance eligibility test and uncharged balance', async () => {
  const f = (await observer())('decline')[0]!;
  expect(f.trace.exits[0]).toMatchObject({ id: 'C0004', charge: 500000, leaving: 'not_renewed' });
  expect(f.trace.hiring?.left).toBe(0);
});

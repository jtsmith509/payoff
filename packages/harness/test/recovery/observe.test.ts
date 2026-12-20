import { expect, it } from 'vitest';
import { observer } from '../../src/recovery/observe';
it('records the intervening draws and the discarded preview on their actual attempts', async () => {
  const run = await observer(),
    f = run('edit')[2]!;
  const trial = f.attempts[f.superseded[0]!.call - 1]!;
  expect(trial.findings[1]!.correct).toBe(true);
  expect(f.trace.findings[1]!.correct).toBe(false);
  expect(f.trace.room).toHaveLength(13);
  expect(f.trace.findings[1]!.offset - trial.findings[1]!.offset).toBe(26);
});
it('retains the incident created and closed in one tick', async () => {
  const f = (await observer())('fold')[1]!;
  expect(f.trace.opened).toHaveLength(1);
  expect(f.trace.pending.map((p) => p.verifying)).toEqual([true, false]);
  expect(f.result.world.pendingRecoveries).toHaveLength(0);
});
it('binds each identical charge to the original request and posting', async () => {
  const f = (await observer())('overlap')[1]!;
  expect(f.trace.charges.map((c) => c.incident)).toEqual(['W23-Wed/C23-L-6', 'W23-Fri/C23-L-6']);
  expect(f.trace.charges[0]!.amount).toBe(f.trace.charges[1]!.amount);
  expect(f.trace.charges[1]!.seq - f.trace.charges[0]!.seq).toBe(1);
});

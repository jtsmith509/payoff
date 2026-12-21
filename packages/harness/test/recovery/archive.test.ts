import { expect, it } from 'vitest';
import { join } from 'node:path';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { archive, resumeCases, pack, admit } from '../../src/recovery/archive';
import { observer } from '../../src/recovery/observe';
it('restores the interrupted week with both findings due, replays and retries once', async () => {
  const run = await observer(),
    a = run('keep');
  const dir = mkdtempSync(join(tmpdir(), 'payoff-recovery-'));
  const { restored, failures } = await archive(dir, [a]);
  expect(restored).toStrictEqual([a]);
  expect(failures.length).toBeGreaterThan(0);
  const r = resumeCases(join(dir, 'pending.sqlite'), 'keep');
  expect(r.before.pendingRecoveries).toHaveLength(2);
  expect(r.result).toStrictEqual(a[2]!.result);
});
it('detects cross-case attribution even with equal restitution amounts', async () => {
  const r = pack([(await observer())('overlap')])[1]!;
  const copy = structuredClone(r),
    bills = copy.items.filter((v) => v.kind === 'remedy');
  const first = bills[0]!,
    second = bills[1]!;
  const c = (v: typeof first) => (v.value as { cost: { posting: string } }).cost;
  c(first).posting = c(second).posting;
  expect(() => admit(r, copy)).toThrow('evidence ' + first.key);
});

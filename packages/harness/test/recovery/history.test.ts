import { expect, it } from 'vitest';
import { observer } from '../../src/recovery/observe';
import { history, ownerReports, band } from '../../src/recovery/history';
it('links each completed or canceled subject to one authorization and preserves the town remedy', async () => {
  const run = await observer(),
    p = history(run('partial'));
  expect(p[1]!.commissions[0]!.subjects).toHaveLength(2);
  expect(p[2]!.resolutions.map((r) => r.status)).toEqual(['reported', 'ineligible']);
  expect(p[2]!.resolutions[1]!.finding).toBeNull();
  expect(p[2]!.remedies[0]!.cost?.amount).toBe(56000);
  expect(history(run('retire'))[2]!.remedies[0]!.outcome).toBe('offenders_gone');
});
it('distinguishes same-week and outstanding matters from matters already answered at failure', async () => {
  const run = await observer();
  const f = history(run('fold'))[1]!;
  expect(f.closures.map((c) => c.previous)).toEqual(['verifying', 'opened']);
  expect(f.resolutions.map((r) => r.status)).toEqual(['fold']);
  expect(f.remedies).toHaveLength(0);
  expect(history(run('foldDone'))[1]!.closures).toHaveLength(0);
});
it('keeps released reports available privately after inbox expiry, with no protected sampling metadata', async () => {
  const r = history((await observer())('expire'));
  expect(r.at(-1)!.inbox).toBe(0);
  expect(ownerReports(r, 24).map((v) => v.kind)).toEqual(['outside_account']);
  expect(ownerReports(r, 25).map((v) => v.kind)).toEqual(['outside_account', 'booker_finding']);
  expect(ownerReports(r, 34)).toEqual(ownerReports(r, 25));
  expect(JSON.stringify(ownerReports(r, 34))).not.toMatch(/accuracy|correct|sample|honest|disposition/i);
  expect([0.69999, 0.7, 0.84999, 0.85].map(band)).toEqual([
    'Hit and miss',
    'Right more often than not',
    'Right more often than not',
    'Usually right',
  ]);
});
it('never counts a discarded preview as another delivery or commission', async () => {
  const r = history((await observer())('edit'));
  expect(r[2]!.discarded[0]!.account).toBe('reliable');
  expect(
    ownerReports(r, 25)
      .filter((e) => e.subject === 'W09' && e.kind === 'booker_finding')
      .map((e) => e.account),
  ).toEqual(['unreliable']);
});
it('detects observation loss with no change to game results', async () => {
  const run = await observer();
  for (const [lane, loss, reason] of [
    ['foldNew', 'opened', 'incident population'],
    ['both', 'subject', 'commission subjects'],
    ['fire', 'room', 'locker room'],
    ['overlap', 'charge', 'expense link'],
    ['fold', 'delivery', 'new deliveries'],
    ['keep', 'sample', 'finding population'],
    ['retire', 'retired', 'review population'],
    ['fold', 'pending', 'pre-fold queue'],
  ] as const)
    expect(() => history(run(lane, loss))).toThrow(reason);
}, 30000);
it('rejects a swapped subject or draw even when the reported verdict still matches', async () => {
  const run = await observer(),
    a = run('keep'),
    b = run('both');
  a[2]!.trace.findings[1]!.sample = 0.5;
  expect(() => history(a)).toThrow('sample');
  b[1]!.trace.assigned.reverse();
  expect(() => history(b)).toThrow('commission subjects');
});

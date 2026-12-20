import { expect, it } from 'vitest';
import { join } from 'node:path';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { observer } from '../../src/contracts/observe';
import { archive, read, replay } from '../../src/contracts/archive';
import { play } from '../../src/contracts/scenarios';
import { DatabaseSync } from 'node:sqlite';
it('rejects false links in a real transaction, then resumes a paid but still reigning champion', async () => {
  const run = await observer(),
    dir = mkdtempSync(join(tmpdir(), 'payoff-contracts-'));
  const g = [run('accept'), run('let_go')];
  const r = await archive(dir, g);
  expect(r.restored).toStrictEqual(g);
  expect(r.failures.some((q) => q.key === 'let_go/37' && q.kind === 'interruption')).toBe(true);
  expect(r.failures.some((q) => q.kind === 'posting')).toBe(true);
  for (const path of ['accept', 'counter', 'refused', 'let_go', 'policy', 'revise'] as const) {
    const saved = replay(join(dir, 'expiry.sqlite'), path);
    expect(saved).toStrictEqual(play(path).filter((f) => f.week >= 36));
  }
  const f = replay(join(dir, 'pending.sqlite'), 'let_go');
  expect(f).toStrictEqual(play('let_go').slice(-2));
  const file = join(dir, 'snapshot.sqlite');
  const db = new DatabaseSync(file);
  try {
    db.exec("UPDATE evidence SET body='{}' WHERE address='let_go/37/result'");
  } finally {
    db.close();
  }
  await expect(read(file, ['accept', 'let_go'])).rejects.toThrow();
}, 60000);
it('rejects any prior-to-packing loss and does not open a file', async () => {
  const g = (await observer())('wire'),
    dir = mkdtempSync(join(tmpdir(), 'payoff-contacts-'));
  g[0]!.trace.risk.pop();
  await expect(archive(dir, [g])).rejects.toThrow('wire/31/risk');
  expect(() => new DatabaseSync(join(dir, 'study.sqlite'), { readOnly: true })).toThrow();
});

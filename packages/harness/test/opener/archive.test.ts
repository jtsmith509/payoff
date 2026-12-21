import { expect, it } from 'vitest';
import { join } from 'node:path';
import { mkdtempSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { DatabaseSync } from 'node:sqlite';
import { archive, read, replay } from '../../src/opener/archive';
import { observer } from '../../src/opener/observe';
import { play } from '../../src/opener/scenarios';
it('rolls back bad histories and resumes from before each altered show', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'opener-')),
    run = await observer(),
    paths = ['booker', 'absent', 'drop', 'shadow', 'cap'] as const;
  const groups = paths.map(run);
  const a = await archive(dir, groups);
  expect(a.restored).toStrictEqual(groups);
  expect(a.failures.filter((x) => x.kind === 'interruption')).toHaveLength(6);
  expect(a.failures.find((x) => x.key === 'booker/11' && x.kind === 'effect')).toBeDefined();
  for (const [name, path, week] of [
    ['choice', 'booker', 11],
    ['return', 'booker', 12],
    ['injured', 'absent', 7],
    ['moved', 'drop', 23],
    ['repeat', 'shadow', 21],
    ['capped', 'cap', 21],
  ] as const)
    expect(replay(join(dir, name + '.sqlite'), name)).toStrictEqual(play(path).filter((f) => f.week >= week));
  const file = join(dir, 'snapshot.sqlite');
  const db = new DatabaseSync(file);
  try {
    db.exec("UPDATE evidence SET body='{}' WHERE address='booker/11/result'");
  } finally {
    db.close();
  }
  await expect(read(file, [...paths])).rejects.toThrow();
}, 90000);
it('keeps a lost capped zero out of storage', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'opener-')),
    g = (await observer())('cap');
  g[1]!.trace.credits.pop();
  await expect(archive(dir, [g])).rejects.toThrow('cap/21/credits');
  expect(readdirSync(dir)).toEqual([]);
});

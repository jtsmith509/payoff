import { expect, it } from 'vitest';
import { join } from 'node:path';
import { mkdtempSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { DatabaseSync } from 'node:sqlite';
import { archive, read, replay } from '../../src/retirement/archive';
import { observer } from '../../src/retirement/observe';
import { play } from '../../src/retirement/scenarios';
it('rolls back staged exits and bad links, then resumes a pending retirement and an empty title', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'retirement-')),
    run = await observer(),
    paths = ['injury', 'both'] as const;
  const groups = paths.map(run);
  const a = await archive(dir, groups);
  expect(a.restored).toStrictEqual(groups);
  expect(a.failures.filter((x) => x.kind === 'interruption')).toHaveLength(3);
  expect(a.failures.find((x) => x.key === 'injury/41' && x.kind === 'title')).toBeDefined();
  for (const [name, path, week] of [
    ['pending', 'injury', 41],
    ['vacant', 'injury', 42],
    ['collision', 'both', 37],
  ] as const)
    expect(replay(join(dir, name + '.sqlite'), name)).toStrictEqual(play(path).filter((f) => f.week >= week));
  const file = join(dir, 'snapshot.sqlite');
  const db = new DatabaseSync(file);
  try {
    db.exec("UPDATE evidence SET body='{}' WHERE address='injury/41/result'");
  } finally {
    db.close();
  }
  await expect(read(file, [...paths])).rejects.toThrow();
}, 45000);
it('keeps an invented talent draw out of storage', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'retirement-')),
    g = (await observer())('wear');
  g[2]!.trace.gates.find((v) => v.worker === 'C0016')!.draw = 0;
  await expect(archive(dir, [g])).rejects.toThrow('wear/40/gates');
  expect(readdirSync(dir)).toEqual([]);
});

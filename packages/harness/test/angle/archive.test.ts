import { expect, it } from 'vitest';
import { join } from 'node:path';
import { mkdtempSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { DatabaseSync } from 'node:sqlite';
import { archive, read, replay } from '../../src/angle/archive';
import { observer } from '../../src/angle/observe';
import { play } from '../../src/angle/scenarios';
it('rolls back bad histories and resumes before settlement, benefits, findings, expiry and refresh', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'angle-')),
    run = await observer(),
    paths = ['story', 'wait', 'refresh'] as const;
  const groups = paths.map(run);
  const a = await archive(dir, groups);
  expect(a.restored).toStrictEqual(groups);
  expect(a.failures.filter((x) => x.kind === 'interruption')).toHaveLength(5);
  expect(a.failures.find((x) => x.key === 'story/22' && x.kind === 'ruling')).toBeDefined();
  for (const [name, path, week] of [
    ['pending', 'story', 22],
    ['active', 'story', 23],
    ['inquiry', 'wait', 23],
    ['last', 'wait', 31],
    ['refresh', 'refresh', 25],
  ] as const)
    expect(replay(join(dir, name + '.sqlite'), name)).toStrictEqual(play(path).filter((f) => f.week >= week));
  const file = join(dir, 'snapshot.sqlite');
  const db = new DatabaseSync(file);
  try {
    db.exec("UPDATE evidence SET body='{}' WHERE address='story/22/result'");
  } finally {
    db.close();
  }
  await expect(read(file, [...paths])).rejects.toThrow();
}, 90000);
it('keeps an invented growth input out of storage', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'angle-')),
    g = (await observer())('advice');
  Object.assign(g[2]!.trace.growth[0]!, { storyAngle: false });
  await expect(archive(dir, [g])).rejects.toThrow('advice/23/growth');
  expect(readdirSync(dir)).toEqual([]);
});

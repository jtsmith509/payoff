import { it, expect } from 'vitest';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { observer } from '../../src/television/observe';
import { archive, read, pack } from '../../src/television/archive';
it('restores both empty choices and all rejected answers without making private data public', async () => {
  const frames = (await observer())('empty');
  const dir = mkdtempSync(join(tmpdir(), 'tv-trial-'));
  const result = await archive(dir, [frames]);
  expect(result.failures.some((f) => f.title.includes('second'))).toBe(true);
  const copy = await read(join(dir, 'snapshot.sqlite'), ['empty']);
  expect(copy).toStrictEqual([frames]);
  const rows = pack(copy).flatMap((p) => p.items);
  expect(rows.every((row) => row.release === undefined)).toBe(true);
  expect(rows.filter((row) => row.kind === 'rejection')).toHaveLength(2);
}, 20000);
it('rejects missing and reordered records and release changes with a re-counted inventory', async () => {
  const frames = (await observer())('silence');
  const batches = pack([frames]);
  const { admit } = await import('../../src/television/archive');
  const original = batches[1]!;
  for (const damage of ['missing', 'reorder', 'release']) {
    const copy = structuredClone(original);
    if (damage === 'missing') copy.items.pop();
    if (damage === 'reorder') copy.items.reverse();
    if (damage === 'release') copy.items[0]!.release = 'public';
    expect(() => admit(original, copy)).toThrow(/evidence/);
  }
});

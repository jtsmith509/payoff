import { it, expect } from 'vitest';
import { mkdtempSync, rmSync, copyFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { record, readTrial } from '../../src/direction/archive';
it('keeps temporal cutoffs independent, verifies retries, and detects a changed private record', async () => {
  const root = mkdtempSync(join(tmpdir(), 'wh14-'));
  try {
    const { dir, report } = await record(root);
    expect(report.weeks).toBe(31);
    expect(report.missingOverride).toBeNull();
    expect(report.runs).toHaveLength(2);
    expect(report.reigns).toHaveLength(3);
    const earlier = await readTrial(join(dir, 'pending.sqlite'), 27);
    expect(earlier.report.clearances.filter((e) => e.restriction.startsWith('import/'))).toEqual([]);
    expect(earlier.report.runs).toHaveLength(1);
    const bad = join(dir, 'bad.sqlite');
    copyFileSync(join(dir, 'blocked.sqlite'), bad);
    const db = new DatabaseSync(bad);
    db.exec(
      "UPDATE evidence SET body=json_set(body,'$.values[0].affinity',97) WHERE kind='pair' AND type='league' AND n=1",
    );
    db.close();
    await expect(readTrial(bad, 30)).rejects.toThrow(/manifest/);
    await expect(readTrial(join(dir, 'pending.sqlite'), 30)).rejects.toThrow();
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}, 60000);

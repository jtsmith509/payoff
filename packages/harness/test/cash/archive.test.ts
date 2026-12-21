import { beforeAll, afterAll, it, expect } from 'vitest';
import { mkdtempSync, copyFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { writeTrial, readTrial } from '../../src/cash/archive';
const root = mkdtempSync(join(tmpdir(), 'payoff-wh05-'));
let recorded: Awaited<ReturnType<typeof writeTrial>>;
beforeAll(async () => {
  recorded = await writeTrial(root);
}, 45000);
afterAll(() => rmSync(root, { force: true, recursive: true }));
it('preserves the sealed backup before any findings and verifies both cutoffs after a detached reopen', async () => {
  const saved = join(root, 'copy.sqlite');
  copyFileSync(recorded.snapshot, saved);
  const original = await readTrial(recorded.backup, 10);
  const later = await readTrial(saved);
  expect(later.trials).toEqual(original.trials);
  expect(later.timeline.slice(0, 4)).toEqual(original.timeline);
  expect(later.timeline).toHaveLength(16);
  expect(later.timeline.filter((x) => x.cutoff === 13).map((x) => x.status)).toEqual([
    'corrected',
    'compensated',
    'contained',
    'reversed',
  ]);
  await expect(readTrial(recorded.backup)).rejects.toThrow();
}, 30000);
it('contains damaged charge, receipt, approval, state and disclosure records', async () => {
  for (const sql of [
    "UPDATE evidence SET body=json_set(body,'$.incident','wrong') WHERE kind='charge' AND n=7",
    "UPDATE evidence SET body=json_set(body,'$.seq',1973) WHERE kind='discharge' AND n=7",
    "UPDATE evidence SET body=json_set(body,'$.actor','staff') WHERE address='cleared/consent'",
    "UPDATE evidence SET release='exposed' WHERE address='reverse/boundary2'",
    "UPDATE evidence SET body=json_set(body,'$.after.cash',0) WHERE address='cleared/boundary2'",
    "UPDATE points SET body='{}' WHERE n=13",
    "DELETE FROM evidence WHERE address='link/correction'",
  ]) {
    const path = join(root, 'damaged.sqlite');
    copyFileSync(recorded.snapshot, path);
    const db = new DatabaseSync(path);
    try {
      expect(db.prepare(sql).run().changes).toBe(1);
    } finally {
      db.close();
    }
    await expect(readTrial(path)).rejects.toThrow();
  }
}, 30000);

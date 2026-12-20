import { it, beforeAll, afterAll, expect } from 'vitest';
import { DatabaseSync } from 'node:sqlite';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { mkdtempSync, copyFileSync, rmSync } from 'node:fs';
import { writeTrial, readTrial } from '../../src/identity/archive';
import { audit } from '../../src/identity/audit';
const dir = mkdtempSync(join(tmpdir(), 'payoff-wh02-'));
let trial: Awaited<ReturnType<typeof writeTrial>>;
beforeAll(async () => {
  trial = await writeTrial(dir);
}, 45000);
afterAll(() => rmSync(dir, { recursive: true, force: true }));
it('has a stand-alone schedule-only checkpoint before drafts, with one durable registration even after retry', () => {
  const raw = new DatabaseSync(trial.planned, { readOnly: true });
  try {
    expect(raw.prepare('select count(*) as n from ops').get()?.n).toBe(1);
    expect(
      raw.prepare("select count(*) as n from evidence where kind='schedule' and type='schedule_assignment'").get()?.n,
    ).toBe(13);
    expect(raw.prepare("select count(*) as n from evidence where kind<>'schedule'").get()?.n).toBe(0);
  } finally {
    raw.close();
  }
});
it('rebuilds the draft, lock, host, schedule and every result from the detached file alone', async () => {
  const file = join(dir, 'external.sqlite');
  copyFileSync(trial.snapshot, file);
  for (const path of [trial.live, file]) {
    const saved = await readTrial(path);
    expect(audit(saved.rows, saved.runs)).toEqual(trial.report);
    expect(saved.runs).toEqual(trial.runs);
    expect(saved.rows).toHaveLength(18);
  }
}, 30000);
it('rejects early, interrupted and plausible but altered records', async () => {
  await expect(readTrial(trial.planned)).rejects.toThrow();
  for (const statement of [
    "UPDATE evidence SET body=json_set(body,'$.host','B') WHERE address='main/office-A/w4/big/r1'",
    "UPDATE evidence SET body=json_set(body,'$.booking','wrong') WHERE kind='check' AND n=5 AND type='C4-B-1'",
    "UPDATE evidence SET body='null' WHERE kind='card' AND type='delete'",
    "UPDATE evidence SET release='unsafe' WHERE n=5 AND kind='posting' AND pos=(SELECT min(pos) FROM evidence WHERE n=5 AND kind='posting')",
    "UPDATE ops SET id='wrong' WHERE n=12",
    "UPDATE points SET body='{}' WHERE n=1",
    'UPDATE evidence SET pos=1000 WHERE n=3 AND pos=0',
  ]) {
    const path = join(dir, 'damage.sqlite');
    copyFileSync(trial.snapshot, path);
    const db = new DatabaseSync(path);
    try {
      expect(db.prepare(statement).run().changes).toBe(1);
    } finally {
      db.close();
    }
    await expect(readTrial(path)).rejects.toThrow();
  }
}, 30000);

import { afterAll, beforeAll, expect, it } from 'vitest';
import { copyFileSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { DatabaseSync } from 'node:sqlite';
import { runShadow, type ShadowRun } from '../../src/shadow/capture';
import { history, roles, cutoffs } from '../../src/shadow/evidence';
import { readTrial, saveTrial } from '../../src/shadow/archive';

let original: ShadowRun;
const dir = mkdtempSync(join(tmpdir(), 'payoff-shadow-'));
beforeAll(async () => {
  original = await runShadow();
}, 30000);
afterAll(() => rmSync(dir, { recursive: true, force: true }));

it('refuses silent loss of a booker map before creating any history', async () => {
  const bad = JSON.parse(JSON.stringify(original)) as ShadowRun;
  await expect(saveTrial(dir, bad)).rejects.toThrow(/pairs/);
  expect(readdirSync(dir)).toEqual([]);
});
it('reconstructs all 26 settlements and role views from a detached export, with no borrowed state', async () => {
  const { live, snapshot } = await saveTrial(dir, original);
  const view = history(original);
  const detached = join(dir, 'detached.sqlite');
  copyFileSync(snapshot, detached);
  for (const path of [live, detached]) {
    const decoded = await readTrial(path, original);
    expect(decoded).not.toBe(original);
    expect(decoded.weeks[20]!.actions[1]!.offer).not.toBe(original.weeks[20]!.actions[1]!.offer);
    const replay = history(decoded);
    for (const role of roles) for (const at of cutoffs) expect(replay(role, at)).toEqual(view(role, at));
    for (const [n, w] of decoded.weeks.entries()) {
      const d = w.actions.find((a) => a.kind === 'cards')!.offer;
      const o = original.weeks[n]!.actions.find((a) => a.kind === 'cards')!.offer;
      if (d.kind !== 'cards' || o.kind !== 'cards') throw Error('wrong offer');
      expect(d.view.pairs).toBeInstanceOf(Map);
      expect([...d.view.pairs]).toEqual([...o.view.pairs]);
    }
  }
  const damage = join(dir, 'damage.sqlite');
  const changes = [
    "UPDATE evidence SET body='null' WHERE type='charge'",
    "UPDATE points SET body='{}' WHERE n=13",
    "UPDATE ops SET id='orphan' WHERE n=5",
    "UPDATE evidence SET release='private' WHERE type='callDraw'",
  ];
  for (const statement of changes) {
    copyFileSync(snapshot, damage);
    const db = new DatabaseSync(damage);
    try {
      expect(db.prepare(statement).run().changes).toBe(1);
    } finally {
      db.close();
    }
    await expect(readTrial(damage, original)).rejects.toThrow(/manifest|checkpoint/);
  }
}, 60000);
it('builds review material only from a qualified archive, with one export per audience', async () => {
  const { summarize } = await import('../../src/shadow/report');
  const review = summarize(original);
  expect(review.summary.counts.decisions).toBe(57);
  expect(review.summary.orderedPairs).toBeGreaterThan(0);
  expect(review.weeks).toHaveLength(26);
  expect(review.summary.sources).toBe(27);
  expect(review.views.map((x) => x.role)).toEqual(roles);
  for (const { role, frames } of review.views) {
    expect(frames).toHaveLength(7);
    expect(frames.every((f) => f.role === role)).toBe(true);
    expect(JSON.stringify(frames)).not.toMatch(/prior|sample|belief|grudge|honesty|honest|loyalty|disposition/i);
  }
  expect(review.internal.recovery.offer).toMatchObject({ kind: 'recovery' });
  const edited = structuredClone(original);
  edited.weeks[21]!.actions[0]!.policyAtIssue = null;
  expect(() => summarize(edited)).toThrow(/issuance/);
});

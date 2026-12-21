import { it, expect } from 'vitest';
import { openNative } from '../../src/history-trial/native';
import { incidentCase } from '../../src/history-trial/fixtures';
import { variants } from '../../src/history-trial/layouts';
import { verifyStore } from './store-contract';
import { mkdtempSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const dir = () => mkdtempSync(join(tmpdir(), 'payoff-study-'));
const base = dir();
const config = { ...variants[0]!, locator: join(base, 'db') };
const rs = incidentCase().workload.requests;
it('retryAfterLaterCommit', async () => {
  const a = await openNative(config);
  for (const r of rs.slice(0, 4)) await a.commit(r);
  await a.close();
  const b = await openNative(config);
  await b.commit(rs[4]!);
  expect(await b.commit(rs[3]!)).toEqual({ id: 'r4', head: 4 });
  await expect(b.commit({ ...rs[3]!, input: 'new' })).rejects.toThrow(/conflict/);
  expect((await b.inspect()).head).toBe(5);
  await b.close();
});
it('oneWriterPerGeneration', async () => {
  const c = { ...config, locator: join(base, 'other') };
  const a = await openNative(c),
    b = await openNative(c);
  const writes = await Promise.allSettled([a.commit(rs[0]!), b.commit({ ...rs[0]!, id: 'r2' })]);
  expect(writes.filter((w) => w.status === 'fulfilled')).toHaveLength(1);
  await a.close();
  await b.close();
});
it('portableSnapshotHasNoSidecars', async () => {
  const a = await openNative({ ...config, locator: join(base, 'origin') });
  await a.commit(rs[0]!);
  const snapshot = await a.exportSnapshot();
  await a.close();
  const target = dir();
  const b = await openNative({ ...config, locator: join(target, 'copy'), snapshot });
  expect((await b.inspect()).head).toBe(1);
  await b.close();
  expect(readdirSync(target)).toEqual(['copy']);
});
it('restores every prefix across both layouts', async () => {
  await verifyStore((c) => openNative({ ...c, locator: join(base, c.locator) }));
});
it('will not silently reopen a lost career as a new game', async () => {
  const empty = join(base, 'missing');
  const db = await openNative({ ...config, locator: empty });
  await db.commit(rs[0]!);
  await db.close();
  const { writeFileSync } = await import('node:fs');
  writeFileSync(empty, new Uint8Array());
  await expect(openNative({ ...config, locator: empty })).rejects.toThrow(/empty|lost|missing/);
});
it('refuses a missing file on explicit reopen before creating it', async () => {
  const locator = join(base, 'deleted');
  await expect(openNative({ ...config, locator, existing: true })).rejects.toThrow(/missing/);
  expect(readdirSync(base)).not.toContain('deleted');
});
it('compares intermediate data and reconstructs the answers from the recorded values', async () => {
  const copy = structuredClone(rs);
  copy[1]!.input = 'altered';
  copy[2]!.items.find((i) => i.key === 'term')!.value = { weeks: 40, cause: 'result' };
  const db = await openNative({ ...config, locator: join(base, 'changed') });
  for (const r of copy) await db.commit(r);
  const actual = await db.inspect();
  expect(actual.pages.owner).toEqual(['refusal', '40 weeks', 'clearance']);
  await expect(db.inspect(8, rs)).rejects.toThrow(/mismatch r2/);
  await db.close();
});

import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { strict as assert } from 'node:assert';
import type { Cut, TrialConfig, Variant, TrialStore } from './layouts';
import { openNative } from './native';
import { incidentCase } from './fixtures';
import type { createProbe } from './probe';
import { compareCase, prefix } from './oracle';

export type TrialRun = { dir: string; variant: Variant; probe?: Awaited<ReturnType<typeof createProbe>> };
const cuts: Cut[] = ['before', 'evidence', 'checkpoint', 'precommit', 'committed', 'ack', 'export'];
const requests = incidentCase().workload.requests;
async function interrupt(db: TrialStore, point: Cut) {
  if (point === 'export') {
    await db.exportSnapshot();
    return;
  }
  const r = requests[3]!;
  await db.commit(point === 'checkpoint' ? { ...r, boundary: 'conversion' } : r);
  if (point === 'ack') process.kill(process.pid, 'SIGKILL');
}
async function child(c: TrialConfig, point: Cut) {
  const db = await openNative({
    ...c,
    cut: (at) => {
      if (at === point) process.kill(process.pid, 'SIGKILL');
    },
  });
  await interrupt(db, point);
  throw Error('failed to hit cut');
}
const here = fileURLToPath(import.meta.url);
if (process.argv[1] === here && process.argv[2] === 'kill-child') {
  child(JSON.parse(process.argv[3]!), process.argv[4] as Cut).catch(() => {
    process.exitCode = 2;
  });
}
async function killChild(c: TrialConfig, point: Cut) {
  const proc = spawn(process.execPath, ['--import', 'tsx', here, 'kill-child', JSON.stringify(c), point], {
    stdio: 'ignore',
  });
  const signal = await new Promise((resolve, reject) => {
    proc.on('exit', (_, sig) => resolve(sig));
    proc.on('error', reject);
  });
  assert.equal(signal, 'SIGKILL');
}
export async function exerciseRecovery({ probe, dir, variant }: TrialRun) {
  const results = [];
  const open = probe?.openBrowser ?? openNative;
  for (const at of cuts) {
    const name = 'fault-' + variant.layout + variant.interval + at;
    const c = { ...variant, locator: probe ? name : join(dir, name) };
    let db = await open(c);
    for (const r of requests.slice(0, 3)) await db.commit(r);
    if (probe) {
      if (at === 'ack') {
        await db.commit(requests[3]!);
        await probe.call('kill');
      } else {
        await probe.arm(at);
        await assert.rejects(interrupt(db, at), new RegExp('cut ' + at));
      }
    } else {
      await db.close();
      await killChild(c, at);
    }
    let tabRestart = false;
    try {
      db = await open({ ...c, existing: true });
    } catch (e) {
      // A killed worker can leave a SyncAccessHandle busy until the tab is closed.
      // Reopen the SAME directory and check the receipt. Never replay a write here.
      if (!probe || !String(e).includes('NoModificationAllowedError')) throw e;
      await probe.replaceTab();
      tabRestart = true;
      db = await open({ ...c, existing: true });
    }
    const n = at === 'committed' || at === 'ack' ? 4 : 3;
    assert.deepEqual(compareCase(prefix(n), await db.inspect()), []);
    if (n === 3) await db.commit(requests[3]!);
    await db.commit(requests[4]!);
    assert.deepEqual(await db.commit(requests[3]!), { id: 'r4', head: 4 });
    await assert.rejects(db.commit({ ...requests[3]!, input: 'changed' }), /conflict/);
    await assert.rejects(db.commit({ ...requests[3]!, id: 'stale' }), /stale/);
    assert.deepEqual(compareCase(prefix(5), await db.inspect()), []);
    await db.close();
    results.push({ at, n, head: 5, tabRestart });
  }
  return results;
}

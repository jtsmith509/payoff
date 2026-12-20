import { it, expect, afterAll } from 'vitest';
import { createProbe } from '../../src/history-trial/probe';
import { incidentCase } from '../../src/history-trial/fixtures';
import { variants } from '../../src/history-trial/layouts';
import { verifyStore } from './store-contract';
import { compareCase, prefix } from '../../src/history-trial/oracle';

const browser = process.env.TRIAL_BROWSER;
const run = browser ? it : it.skip;
const start = () => createProbe(browser as 'chromium' | 'firefox' | 'webkit');
let probe: Awaited<ReturnType<typeof start>>;
afterAll(async () => {
  await probe?.close();
});
run(
  'ackSurvivesWorkerRestart',
  async () => {
    probe ??= await start();
    expect((await probe.probeHost()).vfs).toBe('opfs-sahpool');
    await verifyStore(probe.openBrowser);
  },
  240000,
);
run(
  'quotaFailurePreservesHead',
  async () => {
    probe ??= await start();
    const c = { ...variants[0]!, locator: 'quotafull' };
    const db = await probe.openBrowser(c);
    const { requests } = incidentCase().workload;
    for (const r of requests.slice(0, 2)) await db.commit(r);
    await db.limit();
    await expect(db.commit({ ...requests[2]!, input: 'X'.repeat(512000) })).rejects.toThrow(/full|SQLITE_FULL/i);
    await db.close();
    const reopened = await probe.openBrowser(c);
    expect(compareCase(prefix(2), await reopened.inspect())).toEqual([]);
    await reopened.close();
  },
  30000,
);
run(
  'snapshot transport respects a bounded message size',
  async () => {
    probe ??= await start();
    const db = await probe.openBrowser({ ...variants[3]!, locator: 'snapshot' });
    const first = incidentCase().workload.requests[0]!;
    await db.commit({ ...first, input: 'X'.repeat(10 * 1024 ** 2) });
    const bytes = await db.exportSnapshot();
    expect(bytes.length).toBeGreaterThan(10 * 1024 ** 2);
    expect(probe.largestPart()).toBeLessThanOrEqual(4 * 1024 ** 2);
    await db.close();
  },
  60000,
);
it.skipIf(browser !== 'chromium')(
  'a limited disposable origin preserves its previously acknowledged draft',
  async () => {
    probe ??= await start();
    const c = { ...variants[3]!, locator: 'originquota' };
    const db = await probe.openBrowser(c);
    const { requests } = incidentCase().workload;
    for (const r of requests.slice(0, 2)) await db.commit(r);
    const clearLimit = await probe.restrictOrigin();
    try {
      await expect(db.commit({ ...requests[2]!, input: 'Z'.repeat(4 * 1024 ** 2) })).rejects.toThrow(
        /full|IOERR|I\/O|quota|SQLITE_ERROR/i,
      );
      await db.close();
      const reopened = await probe.openBrowser(c);
      expect(compareCase(prefix(2), await reopened.inspect())).toEqual([]);
      await reopened.close();
    } finally {
      await clearLimit();
    }
  },
  60000,
);
run(
  'never creates a blank replacement after origin loss',
  async () => {
    probe ??= await start();
    const c = { ...variants[2]!, locator: 'lostdirectory' };
    const db = await probe.openBrowser(c);
    await db.commit(incidentCase().workload.requests[0]!);
    const snapshot = await db.exportSnapshot();
    await db.close();
    const backup = await probe.openBrowser({ ...c, locator: 'verifiedcopy', snapshot });
    expect(compareCase(prefix(1), await backup.inspect())).toEqual([]);
    await backup.close();
    await probe.erase(c.locator);
    await expect(probe.openBrowser(c)).rejects.toThrow(/empty|missing/);
  },
  60000,
);

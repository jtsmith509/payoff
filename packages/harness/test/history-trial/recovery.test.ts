import { it, expect } from 'vitest';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { variants } from '../../src/history-trial/layouts';
import { createProbe, type BrowserName } from '../../src/history-trial/probe';
import { exerciseRecovery } from '../../src/history-trial/faults';
import { roundTrip, damage, profileTest } from '../../src/history-trial/transfer';

// Each transfer matrix reuses the same deterministic filenames. Give each its own native store.
const freshStore = () => mkdtempSync(join(tmpdir(), 'payoff-faults-'));
it('crashMatrixIsAtomic', async () => {
  const dir = freshStore();
  for (const variant of variants) {
    expect(await exerciseRecovery({ dir, variant })).toHaveLength(7);
    await damage(dir, variant);
  }
}, 180000);
it('returnedImportCannotEarn', () => {
  expect(profileTest()).toEqual({ grants: 1, launches: 1, imports: 0 });
});
const host = process.env.TRIAL_BROWSER as BrowserName | undefined;
it.skipIf(!host)(
  'interrupts a real worker and moves careers in both directions',
  async () => {
    const dir = freshStore();
    const probe = await createProbe(host!);
    try {
      for (const variant of variants) {
        const cuts = await exerciseRecovery({ dir, variant, probe });
        console.log(host, variant.layout, variant.interval, 'tab restarts', cuts.filter((r) => r.tabRestart).length);
        expect(cuts).toHaveLength(7);
        expect(await roundTrip({ dir, variant, probe })).toHaveLength(10);
      }
    } finally {
      await probe.close();
    }
  },
  600000,
);
it('a pending win in a playable draft stays inert on its return to a registered profile', async () => {
  const copies = mkdtempSync(join(tmpdir(), 'payoff-loop-'));
  const { openNative } = await import('../../src/history-trial/native');
  const probe = {
    openBrowser: (cfg: Parameters<typeof openNative>[0]) => openNative({ ...cfg, locator: join(copies, cfg.locator) }),
    erase: async () => {},
  };
  const transfers = await roundTrip({ dir: freshStore(), variant: variants[2]!, probe });
  expect(transfers.filter((t) => t.playablePending && t.continued && t.localGrants === 1)).toHaveLength(2);
});

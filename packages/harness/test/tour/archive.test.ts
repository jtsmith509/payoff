import { beforeAll, afterAll, it, expect } from 'vitest';
import { mkdtempSync, rmSync, copyFileSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { modes, runTours, type Trials } from '../../src/tour/capture';
import { project } from '../../src/tour/audit';
import { readTour, archive } from '../../src/tour/archive';

const work = mkdtempSync(join(tmpdir(), 'payoff-tour-'));
let runs: Trials;
beforeAll(async () => {
  runs = await runTours();
}, 30000);
afterAll(() => rmSync(work, { recursive: true, force: true }));
it('rebuilds each isolated branch with just a standalone snapshot, no view files or oracle', async () => {
  for (const mode of modes) {
    const original = runs[mode];
    const { snapshot, live } = await archive(work, original);
    const detached = join(work, mode + '.sqlite');
    copyFileSync(snapshot, detached);
    const raw = new DatabaseSync(detached, { readOnly: true });
    try {
      expect(raw.prepare("SELECT count(*) AS n FROM evidence WHERE kind='resolution'").get()?.n).toBe(
        original.trace.resolutions.length,
      );
      expect(
        raw
          .prepare(
            "SELECT count(*) AS n FROM evidence WHERE kind IN ('omission','report','public') OR release IS NOT NULL",
          )
          .get()?.n,
      ).toBe(0);
    } finally {
      raw.close();
    }
    for (const path of [live, detached]) {
      const decoded = await readTour(path, mode);
      expect(decoded).not.toBe(original);
      expect(project(decoded)).toEqual(project(original));
      expect(decoded).toEqual(original);
    }
  }
}, 30000);
it('rejects a changed item, corrupt checkpoint, unknown history or wrong branch', async () => {
  const { snapshot } = await archive(work, runs.reference);
  await expect(readTour(snapshot, 'double')).rejects.toThrow(/branch/);
  for (const change of [
    "UPDATE evidence SET body='{}' WHERE kind='resolution' AND json_extract(body,'$.removal.event')='E413'",
    "UPDATE points SET body='{}'",
    "UPDATE evidence SET release='leaked' WHERE address='E411'",
    "UPDATE ops SET id='other'",
    "INSERT INTO evidence VALUES(1,999,'extra','resolution','performed','{}',NULL)",
  ]) {
    const dest = join(work, 'damaged.sqlite');
    copyFileSync(snapshot, dest);
    const db = new DatabaseSync(dest);
    try {
      expect(db.prepare(change).run().changes).toBe(1);
    } finally {
      db.close();
    }
    await expect(readTour(dest, 'reference')).rejects.toThrow();
  }
  const bytes = join(work, 'invalid.sqlite');
  writeFileSync(bytes, 'bad');
  await expect(readTour(bytes, 'reference')).rejects.toThrow();
});
it('does not start a write with an incomplete source or lossy input', async () => {
  const before = readdirSync(work);
  const bad = structuredClone(runs.double);
  bad.trace.resolutions[4]!.sides[1]!.search!.tiers[0]!.scores.length = 0;
  await expect(archive(work, bad)).rejects.toThrow(/Tour evidence rejected/);
  const lost = structuredClone(runs.reference);
  Object.assign(lost.calls[0]!.offer.view, { loss: new Map([['a', 1]]) });
  await expect(archive(work, lost)).rejects.toThrow(/codec/);
  expect(readdirSync(work)).toEqual(before);
});
it('publishes a comparison of the five restored trials without combining their histories', async () => {
  const { report } = await import('../../src/tour/report');
  const evidence = modes.map((m) => report(runs[m]));
  expect(evidence.map((r) => r.controlled)).toEqual([false, true, true, true, true]);
  expect(evidence[0]!.nights.map((n) => n.matches)).toEqual([5, 4, 4, 4, 4]);
  expect(evidence[0]!.names['C0006']).toBe('Pyotr Zaitsev');
  expect(evidence[0]!.names['C0015']).toBe('Stan Fenton');
  expect(evidence[0]!.totals.valuations).toBe(0);
  expect(evidence[2]!.totals.valuations).toBe(3);
  expect(evidence[1]!.totals.rejected).toBe(1);
  expect(evidence.every((r) => r.streams === 12 && r.opening + r.net === r.closing)).toBe(true);
});

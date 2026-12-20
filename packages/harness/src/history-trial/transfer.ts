import { strict as assert } from 'node:assert';
import { join } from 'node:path';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { openNative } from './native';
import { incidentCase } from './fixtures';
import { prefix, compareCase } from './oracle';
import type { TrialRun } from './faults';
import type { Variant, Opener } from './layouts';
import type { Observation } from './protocol';

const requests = incidentCase().workload.requests;
// Simulated admission is a device record. A file alone never establishes local continuity.
class Profile {
  launches = new Set<string>();
  grants = new Map<string, string>();
  admit(path: string, origin: 'local' | 'import' | 'test' | 'conflict', verified: boolean) {
    if (origin === 'local' && verified) this.launches.add(path);
  }
  deliver(path: string, proof: Observation, replyLost = false) {
    if (!this.launches.has(path) || !proof.inventory.some((i) => i.key === 'intent' && i.kind === 'win')) return false;
    if (!this.grants.has('story')) this.grants.set('story', path);
    if (replyLost) throw Error('reply lost');
    return this.grants.get('story') === path;
  }
}
export function profileTest() {
  const profile = new Profile();
  for (const origin of ['import', 'conflict', 'test'] as const) profile.admit('other', origin, true);
  profile.admit('local', 'local', false);
  assert(!profile.deliver('local', prefix(8)));
  for (let n = 0; n < 3; n++) profile.admit('local', 'local', true);
  assert(!profile.deliver('local', prefix(7)));
  assert.throws(() => profile.deliver('local', prefix(8), true));
  assert(profile.deliver('local', prefix(8)));
  return {
    launches: profile.launches.size,
    grants: profile.grants.size,
    imports: Number(profile.deliver('other', prefix(8))),
  };
}
export async function damage(dir: string, v: Variant) {
  const path = join(dir, 'damage' + v.layout + v.interval);
  const db = await openNative({ ...v, locator: path });
  for (const r of requests) await db.commit(r);
  const clean = await db.exportSnapshot();
  await db.close();
  const raw = new DatabaseSync(path);
  raw.exec(
    v.layout === 'detail'
      ? "UPDATE evidence SET body='null' WHERE address='motive'"
      : "UPDATE bundles SET members=json_set(members,'$.items[1].value',NULL) WHERE n=2",
  );
  raw.close();
  const damaged = readFileSync(path);
  await assert.rejects(openNative({ ...v, locator: path + '-lost', snapshot: damaged }), /manifest/);
  await assert.rejects(openNative({ ...v, locator: path + '-partial', snapshot: clean.slice(0, 512) }));
  const repaired = await openNative({ ...v, locator: path + '-exact', snapshot: clean });
  assert.deepEqual(compareCase(prefix(8), await repaired.inspect()), []);
  await repaired.close();
  assert(damaged.equals(readFileSync(path)));
}
export async function roundTrip({ dir, probe, variant }: TrialRun) {
  if (!probe) throw Error('browser required');
  const transfers = [];
  for (const n of [1, 2, 3, 7, 8])
    for (const web of [false, true]) {
      const id = 'travel' + variant.layout + variant.interval + n + Number(web);
      const profile = new Profile();
      profile.admit('origin', 'local', true);
      let snapshot: Uint8Array | undefined;
      for (let leg = 0; leg <= 2; leg++) {
        const browser = leg === 1 ? !web : web;
        const open: Opener = browser ? probe.openBrowser : openNative;
        const locator = browser ? id + leg : join(dir, id + leg);
        const db = await open({ ...variant, locator, snapshot });
        if (!leg) for (const r of requests.slice(0, n)) await db.commit(r);
        const observed = await db.inspect();
        assert.deepEqual(compareCase(prefix(n), observed), []);
        if (leg) {
          profile.admit('arrival', 'import', true);
          assert(!profile.deliver('arrival', observed));
        }
        snapshot = await db.exportSnapshot();
        if (leg === 2 && n < 8) await db.commit(requests[n]!);
        await db.close();
        if (web && leg === 1) {
          // The independent native copy has been reopened and checked before deleting the trial file.
          await probe.erase(id + '0');
        }
      }
      assert.equal(profile.grants.size, 0);
      transfers.push({ n, web });
    }
  return transfers;
}

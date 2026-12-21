import { strict as assert } from 'node:assert';
import { join } from 'node:path';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { openNative } from './native';
import { incidentCase } from './fixtures';
import { prefix, compareCase } from './oracle';
import type { TrialRun } from './faults';
import type { Variant, Opener } from './layouts';
import type { Observation, TrialRequest } from './protocol';

const requests = incidentCase().workload.requests;
// Simulated admission is a device record. A file alone never establishes local continuity.
class Profile {
  launches = new Set<string>();
  grants = new Map<string, string>();
  admit(path: string, origin: 'local' | 'import' | 'test' | 'conflict', verified: boolean) {
    if (origin === 'local' && verified) this.launches.add(path);
  }
  deliver(path: string, proof: Observation, replyLost = false) {
    if (
      !this.launches.has(path) ||
      !proof.inventory.some(
        (i) => i.key === 'intent' && i.kind === 'win' && (i.value as { pending?: string })?.pending === 'grant1',
      )
    )
      return false;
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

type TravelProbe = { openBrowser: Opener; erase: (name: string) => Promise<unknown> };
export async function roundTrip({ dir, probe, variant }: Omit<TrialRun, 'probe'> & { probe: TravelProbe }) {
  const transfers = [];
  for (const n of [1, 2, 3, 7, 8])
    for (const web of [false, true]) {
      const id = 'travel' + variant.layout + variant.interval + n + Number(web);
      const source = new Profile(),
        away = new Profile();
      const playablePending = n === 3;
      const intent = requests[7]!.items[0]!;
      // This extra synthetic path has both an unresolved inquiry and a pending award.
      const batch = (index: number): TrialRequest => {
        const r = requests[index]!;
        return playablePending && index === 2 ? { ...r, items: [...r.items, intent] } : r;
      };
      const expectedAt = (head: number) => {
        const e = prefix(head);
        if (playablePending) e.inventory.splice(prefix(3).inventory.length, 0, intent);
        return e;
      };
      let snapshot: Uint8Array | undefined;
      let original: Observation | undefined;
      let localPath = '';
      let continued = false;
      for (let leg = 0; leg <= 2; leg++) {
        const browser = leg === 1 ? !web : web;
        const open: Opener = browser ? probe.openBrowser : openNative;
        const locator = browser ? id + leg : join(dir, id + leg);
        const db = await open({ ...variant, locator, snapshot });
        if (!leg) for (let i = 0; i < n; i++) await db.commit(batch(i));
        const observed = await db.inspect();
        assert.deepEqual(compareCase(expectedAt(n), observed), []);
        const opening = await db.read(1);
        assert.equal(opening.world, requests[0]!.world);
        assert.equal(opening.branch, requests[0]!.branch);
        const path = JSON.stringify([opening.world, opening.branch, locator]);
        const device = leg === 1 ? away : source;
        device.admit(path, leg ? 'import' : 'local', true);
        if (!leg) {
          original = observed;
          localPath = path;
        } else {
          assert(!device.deliver(path, observed));
          assert.equal(device.grants.size, 0);
        }
        snapshot = await db.exportSnapshot();
        if (leg === 2 && n < 8) {
          await db.commit(batch(n));
          await db.close();
          const again = await open({ ...variant, locator, existing: true });
          const next = await again.inspect();
          assert.deepEqual(compareCase(expectedAt(n + 1), next), []);
          assert(!device.deliver(path, next));
          await again.close();
          continued = true;
        } else await db.close();
        if (web && leg === 1) await probe.erase(id + '0');
      }
      assert.equal(source.grants.size, 0);
      assert.equal(away.grants.size, 0);
      if (playablePending || n === 8) {
        assert(source.deliver(localPath, original!));
        assert(source.deliver(localPath, original!));
        assert.equal(source.grants.size, 1);
      }
      transfers.push({ n, web, playablePending, continued, localGrants: source.grants.size });
    }
  return transfers;
}

/**
 * Golden digests (Promotion Mode, Task 1): every authored start and a sandbox draft world, two seeds each, ticked 8 weeks
 * with the default hooks. A world with no career record must run byte-identically across engine changes.
 * UPDATE_DIGESTS=1 rewrites the fixture.
 */
import { createHash } from 'node:crypto';
import { earlierWorldJSON } from './fixtures/earlier-world';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { loadPinnedConstants, sha256Hex } from '@payoff/constants';
import {
  DEFAULT_HOOKS, RULESET_VERSION, STANDARD_SCENARIO, createDraftWorld, generateDraftPool, officeDraft, tick,
  startChannelSix, startFirstChampion, startRoadToDecember, startThreeSaturdays, startTelevisionBids, startVacantBelt, type World,
} from '../src/index';

const c = loadPinnedConstants();
// Pin the engine and constants that were part of the recorded identities. Keep every pre-existing setting in the hash.
const oldHash = sha256Hex(JSON.stringify(Object.fromEntries(Object.entries(c)
  .filter(([k]) => !k.startsWith('WALK_') && k !== 'CONTRACT_POINT_CAP' && k !== 'CONTRACT_POINT_SCALE' && k !== 'CONTRACT_GUARANTEE_BASE').sort(([a], [b]) => a < b ? -1 : 1))));
const identity = (seed: number) => ({ seed, scenarioId: STANDARD_SCENARIO, engineVersion: '0.67.0', rulesetVersion: RULESET_VERSION, constantsHash: oldHash });
const OPTS = { halls: true, admission: true, finishes: true, feuds: true, promos: true, promoEnds: true };
const WEEKS = 8;
const FIXTURE = join(__dirname, 'fixtures', 'storyline-digests.json');

const starts: Record<string, (seed: number) => World> = {
  roadToDecember: (s) => startRoadToDecember(identity(s), c, OPTS).world,
  firstChampion: (s) => startFirstChampion(identity(s), c, OPTS).world,
  channelSix: (s) => startChannelSix(identity(s), c, OPTS).world,
  vacantBelt: (s) => startVacantBelt(identity(s), c, OPTS).world,
  threeSaturdays: (s) => startThreeSaturdays(identity(s), c, OPTS).world,
  televisionBids: (s) => startTelevisionBids(identity(s), c, OPTS).world,
  sandbox: (s) => { const pool = generateDraftPool(identity(s), c, { recipe: 2 }); return createDraftWorld(pool, officeDraft(pool, 'booker'), c, OPTS); },
};

function digest(make: (seed: number) => World, seed: number): string {
  let w = make(seed);
  for (let k = 0; k < WEEKS && w.status === 'running'; k++) w = tick(w, { constants: c, hooks: DEFAULT_HOOKS }).world;
  return createHash('sha256').update(earlierWorldJSON(w)).digest('hex');
}

describe('golden storyline digests', () => {
  const got: Record<string, string> = {};
  for (const [name] of Object.entries(starts)) for (const seed of [1, 7]) got[`${name}:${seed}`] = '';
  it('matches the recorded digests', () => {
    for (const [name, make] of Object.entries(starts)) for (const seed of [1, 7]) got[`${name}:${seed}`] = digest(make, seed);
    if (process.env.UPDATE_DIGESTS) { writeFileSync(FIXTURE, JSON.stringify(got, null, 2) + '\n'); return; }
    expect(got).toEqual(JSON.parse(readFileSync(FIXTURE, 'utf8')));
  }, 300_000);
});

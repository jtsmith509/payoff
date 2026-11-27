/**
 * Step-1 smoke test (brief §6, step 1):
 *  1. loads the pinned constants (validated);
 *  2. executes real registry entries with their boundary cases, and with a real seeded stream;
 *  3. proves that drawing from one named stream leaves another stream's sequence unchanged.
 * Property tests for ranges, band edges and noise skew live in core.property.test.ts.
 */
import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import {
  ENGINE_VERSION,
  RULESET_VERSION,
  RngStream,
  STREAM_NAMES,
  buildRegistry,
  createWorldShell,
  runBoundaryCases,
  runIdentityKey,
  seedStreams,
  skewedNoise,
  dynamicUpdate,
  withRng,
} from '@payoff/engine';

const log = (msg: string): void => console.log(`[smoke] ${msg}`);

describe('step-1 smoke test', () => {
  const c = loadPinnedConstants();
  const hash = constantsHash(c);

  it('loads and validates the pinned constants', () => {
    const keys = Object.keys(c).sort();
    log(`constants: ${keys.length} keys validated (${keys.map((k) => `${k}=${c[k as keyof typeof c]}`).join(', ')})`);
    log(`constants hash: ${hash}`);
    expect(keys.length).toBeGreaterThan(0);
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
  });

  it('executes every registry entry with its boundary cases', () => {
    const registry = buildRegistry();
    expect(registry.checkConstantReferences(c)).toEqual([]);
    let total = 0;
    for (const entry of registry.list()) {
      const results = runBoundaryCases(entry, c);
      const failed = results.filter((r) => !r.passed);
      total += results.length;
      log(`${entry.id} (§${entry.specSection}): ${results.length - failed.length}/${results.length} boundary cases pass`);
      for (const f of failed) log(`  FAIL ${f.note}: expected ${JSON.stringify(f.expected)}, got ${JSON.stringify(f.actual)} ${f.error ?? ''}`);
      expect(failed).toEqual([]);
    }
    log(`registry: ${registry.list().length} entries, ${total} boundary cases, all pass`);
  });

  it('executes real entries on a real seeded stream', () => {
    const world = createWorldShell({ seed: 1950, scenarioId: 'smoke', engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: hash });
    log(`run identity: ${runIdentityKey(world.identity)}`);
    const { world: w1, result } = withRng(world, (rng) => ({
      noise: [0, 0.5, 1].map((s) => skewedNoise(s, c, rng.match)),
      grade: dynamicUpdate({ g: 50, floor: 35, ceiling: 70, drivers: 0.2, sigma: 0.3 }, c, rng.talent),
    }));
    log(`skewed_noise on stream "match" at s = 0, 0.5, 1: ${result.noise.map((n) => n.toFixed(6)).join(', ')}`);
    log(`dynamic_update on stream "talent" (g=50, drivers=+0.2, σ=0.3): ${result.grade.toFixed(6)}`);
    expect(result.grade).toBeGreaterThanOrEqual(0);
    expect(result.grade).toBeLessThanOrEqual(100);
    // Same input world → same output (pure), and the input world is untouched.
    const again = withRng(world, (rng) => ({
      noise: [0, 0.5, 1].map((s) => skewedNoise(s, c, rng.match)),
      grade: dynamicUpdate({ g: 50, floor: 35, ceiling: 70, drivers: 0.2, sigma: 0.3 }, c, rng.talent),
    }));
    expect(again.result).toEqual(result);
    expect(again.world.rng).toEqual(w1.rng);
    expect(world.rng).toEqual(seedStreams(1950));
    expect(w1.rng.match).not.toEqual(world.rng.match);
    expect(w1.rng.draw).toEqual(world.rng.draw); // untouched streams keep their state
    log('withRng: same world in → same result and same advanced RNG state out; input world unchanged');
  });

  it('drawing from one named stream leaves every other stream unchanged', () => {
    const states = seedStreams(424242);
    const reference = Object.fromEntries(STREAM_NAMES.map((n) => [n, take(new RngStream(states[n]), 1000)]));
    for (const heavy of STREAM_NAMES) {
      const streams = Object.fromEntries(STREAM_NAMES.map((n) => [n, new RngStream(states[n])])) as Record<string, RngStream>;
      for (let i = 0; i < 10_000; i++) streams[heavy]!.normal(); // hammer one stream
      for (const other of STREAM_NAMES) {
        if (other === heavy) continue;
        expect(take(streams[other]!, 1000)).toEqual(reference[other]);
      }
    }
    log(`stream independence: for each of ${STREAM_NAMES.length} streams, 10,000 normals drawn from it left the next 1,000 outputs of all ${STREAM_NAMES.length - 1} other streams identical`);
    const firsts = STREAM_NAMES.map((n) => reference[n]![0]);
    expect(new Set(firsts).size).toBe(STREAM_NAMES.length);
    log(`streams are distinct: first outputs ${STREAM_NAMES.map((n, i) => `${n}=${firsts[i]}`).join(', ')}`);
  });
});

function take(s: RngStream, n: number): number[] {
  const out: number[] = [];
  for (let i = 0; i < n; i++) out.push(s.nextUint32());
  return out;
}

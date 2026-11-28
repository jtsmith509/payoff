/**
 * Regression tests for the steps 0–1 external review (Codex, 2026-11-27).
 * Each case reproduced the reported failure before its fix.
 */
import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { loadPinnedConstants } from '@payoff/constants';
import {
  ENGINE_VERSION,
  RULESET_VERSION,
  STREAM_NAMES,
  addCents,
  approxEqual,
  cents,
  createWorldShell,
  defineEntry,
  matchesExpected,
  runBoundaryCases,
  seedStream,
  seedStreams,
  splitLargestRemainder,
} from '@payoff/engine';

describe('largest remainder: tied cents go to the earlier recipient (review #2)', () => {
  it('[1, 3, 10] splitting 2¢: recipients 2 and 3 tie exactly → [0, 1, 1]', () => {
    // Quotas 1/7, 3/7, 10/7: remainders 1/7, 3/7, 3/7. The tie must go to index 1.
    expect(splitLargestRemainder(cents(2), [1, 3, 10])).toEqual([0, 1, 1]);
  });

  it('equal weights tie: earliest indices get the leftover cents', () => {
    expect(splitLargestRemainder(cents(5), [0.15, 0.15, 0.15])).toEqual([2, 2, 1]);
    expect(splitLargestRemainder(cents(1), [0.3, 0.3])).toEqual([1, 0]);
  });

  it('property: weights that are equal at the fixed scale get parts differing by at most 1¢, earlier ≥ later', () => {
    fc.assert(
      fc.property(fc.nat({ max: 1_000_000 }), fc.integer({ min: 1, max: 2_000_000 }), fc.integer({ min: 2, max: 12 }), (pool, wMicro, n) => {
        const w = wMicro / 1_000_000;
        const parts = splitLargestRemainder(cents(pool), Array.from({ length: n }, () => w));
        return parts.every((p, i) => i === 0 || (parts[i - 1]! >= p && parts[i - 1]! - p <= 1));
      }),
    );
  });

  it('property: scaling all weights by an integer factor never changes the split', () => {
    fc.assert(
      fc.property(fc.nat({ max: 100_000 }), fc.array(fc.integer({ min: 0, max: 1000 }), { minLength: 1, maxLength: 10 }).filter((a) => a.some((x) => x > 0)), fc.integer({ min: 2, max: 50 }), (pool, ws, k) => {
        const a = splitLargestRemainder(cents(pool), ws);
        const b = splitLargestRemainder(cents(pool), ws.map((w) => w * k));
        return JSON.stringify(a) === JSON.stringify(b);
      }),
    );
  });

  it('rejects non-finite and over-scale weights', () => {
    expect(() => splitLargestRemainder(cents(5), [1, Infinity])).toThrow();
    expect(() => splitLargestRemainder(cents(5), [1, Number.NaN])).toThrow();
    expect(() => splitLargestRemainder(cents(5), [1e308, 1e308])).toThrow();
  });
});

describe('RNG seeding uses the full (seed, stream) pair (review #3)', () => {
  it('seeds 27,475 and 48,253 no longer share a talent stream', () => {
    expect(seedStream(27_475, 'talent')).not.toEqual(seedStream(48_253, 'talent'));
  });

  it('no stream-state collisions across 20,000 seeds × every stream', () => {
    const seen = new Set<string>();
    for (let seed = 0; seed < 20_000; seed++) {
      for (const name of STREAM_NAMES) seen.add(seedStream(seed, name).join(','));
    }
    expect(seen.size).toBe(20_000 * STREAM_NAMES.length);
  });

  it('large seeds that differ only in high bits are distinct', () => {
    expect(seedStream(2 ** 40, 'match')).not.toEqual(seedStream(2 ** 40 + 2 ** 32, 'match'));
    expect(seedStream(Number.MAX_SAFE_INTEGER, 'match')).not.toEqual(seedStream(Number.MAX_SAFE_INTEGER - 1, 'match'));
  });

  it('rejects stream names outside [a-z_]+ (keeps the encoding unambiguous)', () => {
    expect(() => seedStream(1, 'talent|seed=2')).toThrow();
    expect(() => seedStream(1, '')).toThrow();
  });

  it('engine version was bumped for the new mapping (and again, to 0.3.0, for the M1a review fixes)', () => {
    expect(ENGINE_VERSION).not.toBe('0.1.0');
  });
});

describe('world identity is copied and frozen (review #4)', () => {
  it("editing the caller's identity object after construction leaves the world unchanged", () => {
    const id = { seed: 1950, scenarioId: 's', engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: 'h' };
    const world = createWorldShell(id);
    id.seed = 7;
    id.scenarioId = 'changed';
    expect(world.identity.seed).toBe(1950);
    expect(world.identity.scenarioId).toBe('s');
    expect(world.rng).toEqual(seedStreams(1950));
    expect(Object.isFrozen(world.identity)).toBe(true);
    expect(() => {
      (world.identity as { seed: number }).seed = 9;
    }).toThrow();
  });
});

describe('numeric comparator rejects non-finite near-misses (review: smaller fixes)', () => {
  it('Infinity does not match a finite expectation; NaN never matches', () => {
    expect(approxEqual(Infinity, 1)).toBe(false);
    expect(matchesExpected(Infinity, 1)).toBe(false);
    expect(matchesExpected(-Infinity, Infinity)).toBe(false);
    expect(matchesExpected(Infinity, Infinity)).toBe(true);
    expect(approxEqual(Number.NaN, Number.NaN)).toBe(false);
  });

  it('a registry boundary case whose compute returns Infinity fails', () => {
    const e = defineEntry<number, number>({
      id: 'test.infinite', specSection: '1', description: 'd', formulaText: 'f', constants: [],
      compute: () => Infinity,
      boundaryCases: [{ input: 0, expected: 1, note: 'finite expected' }],
    });
    expect(runBoundaryCases(e as never, loadPinnedConstants())[0]!.passed).toBe(false);
  });
});

describe('cent sums never lose a cent (review: smaller fixes)', () => {
  it('an unsafe intermediate sum throws instead of rounding', () => {
    expect(() => addCents(cents(Number.MAX_SAFE_INTEGER), cents(2), cents(-Number.MAX_SAFE_INTEGER))).toThrow();
    expect(addCents(cents(Number.MAX_SAFE_INTEGER), cents(-Number.MAX_SAFE_INTEGER), cents(2))).toBe(2);
  });
});

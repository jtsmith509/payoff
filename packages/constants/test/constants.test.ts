import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  CONSTANT_SCHEMA,
  ConstantsValidationError,
  PINNED_CONSTANTS_RAW,
  canonicalConstantsJson,
  constantsHash,
  loadPinnedConstants,
  sha256Hex,
  validateAgainstSchema,
  validateConstants,
  type ConstantSpec,
} from '@payoff/constants';

const problemsOf = (fn: () => unknown): readonly string[] => {
  try {
    fn();
  } catch (e) {
    if (e instanceof ConstantsValidationError) return e.problems;
    throw e;
  }
  return [];
};

describe('constants loader and validation (brief §4)', () => {
  it('the pinned constants validate', () => {
    const c = loadPinnedConstants();
    expect(Object.keys(c).sort()).toEqual(Object.keys(CONSTANT_SCHEMA).sort());
    expect(Object.isFrozen(c)).toBe(true);
  });

  it('pinned values are the Formula Spec initial values', () => {
    expect(loadPinnedConstants()).toEqual({ K_CEIL: 0.2, K_FLOOR: 0.2, SIGMA_BASE: 0.1, KAPPA: 1.0 });
  });

  it('missing keys are fatal', () => {
    const raw = { ...(PINNED_CONSTANTS_RAW as object) } as Record<string, unknown>;
    delete raw.K_CEIL;
    expect(problemsOf(() => validateConstants(raw))).toEqual(['missing key K_CEIL (spec §1.4)']);
  });

  it('unknown keys (typos) are fatal', () => {
    const raw = { ...(PINNED_CONSTANTS_RAW as object), K_CIEL: 0.2 };
    expect(problemsOf(() => validateConstants(raw))).toEqual(['unknown key K_CIEL (not in the constants schema)']);
  });

  it('non-numeric, NaN-like and null values are fatal', () => {
    for (const bad of ['0.2', null, true, [0.2], { v: 0.2 }]) {
      const raw = { ...(PINNED_CONSTANTS_RAW as object), KAPPA: bad };
      expect(problemsOf(() => validateConstants(raw))).toHaveLength(1);
    }
    expect(problemsOf(() => validateConstants({ ...(PINNED_CONSTANTS_RAW as object), KAPPA: Number.NaN }))).toHaveLength(1);
    expect(problemsOf(() => validateConstants({ ...(PINNED_CONSTANTS_RAW as object), KAPPA: Infinity }))).toHaveLength(1);
  });

  it('out-of-range values are fatal', () => {
    expect(problemsOf(() => validateConstants({ ...(PINNED_CONSTANTS_RAW as object), K_FLOOR: 1.5 }))).toEqual(['K_FLOOR = 1.5 is out of range [0, 1]']);
    expect(problemsOf(() => validateConstants({ ...(PINNED_CONSTANTS_RAW as object), SIGMA_BASE: -0.1 }))).toHaveLength(1);
  });

  it('all problems are reported together', () => {
    expect(problemsOf(() => validateConstants({ K_CEIL: 'x', K_FLOOR: 9, EXTRA: 1 }))).toHaveLength(5); // K_CEIL type, K_FLOOR range, KAPPA & SIGMA_BASE missing, EXTRA unknown
  });

  it('non-object input is fatal', () => {
    for (const bad of [null, 3, 'x', [1, 2]]) expect(problemsOf(() => validateConstants(bad))).toHaveLength(1);
  });

  it('inverted relationships are fatal (synthetic schema)', () => {
    const spec = (s: string): ConstantSpec => ({ section: s, cal: true, description: 'test', min: 0, max: 100 });
    const schema = { FLOOR_X: spec('9.9'), CEIL_X: spec('9.9') };
    const rel = [{ lower: 'FLOOR_X' as const, upper: 'CEIL_X' as const, strict: false, note: 'floor must not exceed ceiling' }];
    expect(validateAgainstSchema({ FLOOR_X: 10, CEIL_X: 20 }, schema, rel)).toEqual({ FLOOR_X: 10, CEIL_X: 20 });
    expect(validateAgainstSchema({ FLOOR_X: 20, CEIL_X: 20 }, schema, rel)).toEqual({ FLOOR_X: 20, CEIL_X: 20 });
    expect(problemsOf(() => validateAgainstSchema({ FLOOR_X: 30, CEIL_X: 20 }, schema, rel))).toEqual([
      'inverted: FLOOR_X (30) must be ≤ CEIL_X (20) — floor must not exceed ceiling',
    ]);
    const strict = [{ ...rel[0]!, strict: true }];
    expect(problemsOf(() => validateAgainstSchema({ FLOOR_X: 20, CEIL_X: 20 }, schema, strict))).toHaveLength(1);
  });

  it('every schema entry is documented and has a sane range', () => {
    for (const [k, s] of Object.entries(CONSTANT_SCHEMA) as Array<[string, ConstantSpec]>) {
      expect(s.description.length, k).toBeGreaterThan(10);
      expect(s.section, k).toMatch(/^\d+(\.\d+)*$/);
      expect(s.min, k).toBeLessThanOrEqual(s.max);
    }
  });
});

describe('constants hash', () => {
  it('pure SHA-256 matches node:crypto', () => {
    for (const s of ['', 'abc', 'a'.repeat(55), 'a'.repeat(56), 'a'.repeat(64), 'a'.repeat(1000), 'héllo ★ 𝄞']) {
      expect(sha256Hex(s)).toBe(createHash('sha256').update(s, 'utf8').digest('hex'));
    }
  });

  it('hash is canonical: independent of key order in the file, sensitive to any value change', () => {
    const c = loadPinnedConstants();
    const reordered = validateConstants(Object.fromEntries(Object.entries(PINNED_CONSTANTS_RAW as object).reverse()));
    expect(constantsHash(reordered)).toBe(constantsHash(c));
    const tweaked = validateConstants({ ...(PINNED_CONSTANTS_RAW as object), KAPPA: 1.0000001 });
    expect(constantsHash(tweaked)).not.toBe(constantsHash(c));
    expect(canonicalConstantsJson(c)).toBe('{"KAPPA":1,"K_CEIL":0.2,"K_FLOOR":0.2,"SIGMA_BASE":0.1}');
  });

  it('constants.json on disk is what the package exports', () => {
    const disk = JSON.parse(readFileSync(new URL('../constants.json', import.meta.url), 'utf8'));
    expect(disk).toEqual(PINNED_CONSTANTS_RAW);
  });
});

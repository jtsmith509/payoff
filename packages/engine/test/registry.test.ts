import { describe, expect, it } from 'vitest';
import { CONSTANT_SCHEMA, constantsHash, loadPinnedConstants } from '@payoff/constants';
import { Registry, buildRegistry, defineEntry, renderRegistryMarkdown, runBoundaryCases, compareSections } from '@payoff/engine';

const c = loadPinnedConstants();

describe('formula registry (brief §4)', () => {
  const registry = buildRegistry();

  for (const entry of registry.list()) {
    describe(`${entry.id} (§${entry.specSection})`, () => {
      it('has documentation alongside compute', () => {
        expect(entry.description.length).toBeGreaterThan(10);
        expect(entry.formulaText.length).toBeGreaterThan(5);
        expect(entry.boundaryCases.length).toBeGreaterThan(0);
      });
      for (const r of runBoundaryCases(entry, c)) {
        it(`boundary: ${r.note}`, () => {
          expect(r.error, r.error).toBeUndefined();
          expect(r.passed, `expected ${JSON.stringify(r.expected)}, got ${JSON.stringify(r.actual)}`).toBe(true);
        });
      }
    });
  }

  it('every referenced constant exists, and every constant is used by some entry', () => {
    expect(registry.checkConstantReferences(c)).toEqual([]);
    const used = registry.referencedConstants();
    expect([...Object.keys(CONSTANT_SCHEMA)].filter((k) => !used.has(k as never))).toEqual([]);
  });

  it('rejects duplicate and malformed ids', () => {
    const r = new Registry();
    const e = defineEntry<number, number>({ id: 'test.x', specSection: '1.1', description: 'd', formulaText: 'f', constants: [], compute: (x) => x, boundaryCases: [] });
    r.register(e);
    expect(() => r.register(e)).toThrow(/Duplicate/);
    expect(() => r.register({ ...e, id: 'NoDots' })).toThrow(/Malformed/);
    expect(() => r.register({ ...e, id: 'test.y', specSection: 'x' })).toThrow(/Malformed/);
  });

  it('a boundary case that does not consume its scripted draws fails', () => {
    const e = defineEntry<number, number>({
      id: 'test.unused_draws', specSection: '1', description: 'd', formulaText: 'f', constants: [],
      compute: (x) => x,
      boundaryCases: [{ input: 1, expected: 1, note: 'n', rng: { normals: [0] } }],
    });
    expect(runBoundaryCases(e as never, c)[0]!.passed).toBe(false);
  });

  it('sections sort numerically', () => {
    expect(['4.12', '1.4', '4.2', '1.10', '10'].sort(compareSections)).toEqual(['1.4', '1.10', '4.2', '4.12', '10']);
  });

  it('REGISTRY.md rendering is deterministic and lists every entry', () => {
    const md = renderRegistryMarkdown(registry, c, constantsHash(c));
    expect(renderRegistryMarkdown(buildRegistry(), c, constantsHash(c))).toBe(md);
    for (const e of registry.list()) expect(md).toContain(`## ${e.id}`);
  });
});

import type { ConstantKey, Constants } from '@payoff/constants';
import { approxEqual } from '../core/numeric';
import { ScriptedRng } from './scripted-rng';
import type { AnyRegistryEntry, BoundaryCase, RegistryEntry } from './types';

/** Holds every registry entry, keyed by id. */
export class Registry {
  private readonly byId = new Map<string, AnyRegistryEntry>();

  register<I, O>(entry: RegistryEntry<I, O>): void {
    if (this.byId.has(entry.id)) throw new Error(`Duplicate registry id: ${entry.id}`);
    if (!/^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/.test(entry.id)) throw new Error(`Malformed registry id: ${entry.id}`);
    if (!/^\d+(\.\d+)*$/.test(entry.specSection)) throw new Error(`Malformed spec section on ${entry.id}: ${entry.specSection}`);
    this.byId.set(entry.id, entry as unknown as AnyRegistryEntry);
  }

  get(id: string): AnyRegistryEntry {
    const e = this.byId.get(id);
    if (!e) throw new Error(`Unknown registry id: ${id}`);
    return e;
  }

  /** All entries, sorted by spec section then id (stable order). */
  list(): AnyRegistryEntry[] {
    return [...this.byId.values()].sort(compareEntries);
  }

  /** Every constant an entry names must exist in the validated table. Returns problems (empty = OK). */
  checkConstantReferences(c: Constants): string[] {
    const problems: string[] = [];
    for (const e of this.list()) {
      for (const k of e.constants) {
        if (!Object.prototype.hasOwnProperty.call(c, k)) problems.push(`${e.id} references unknown constant ${k}`);
      }
    }
    return problems;
  }

  /** Constants referenced by at least one entry. */
  referencedConstants(): Set<ConstantKey> {
    const s = new Set<ConstantKey>();
    for (const e of this.byId.values()) for (const k of e.constants) s.add(k);
    return s;
  }
}

export function compareSections(a: string, b: string): number {
  const pa = a.split('.').map(Number), pb = b.split('.').map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] ?? -1) - (pb[i] ?? -1);
    if (d !== 0) return d;
  }
  return 0;
}

function compareEntries(a: AnyRegistryEntry, b: AnyRegistryEntry): number {
  return compareSections(a.specSection, b.specSection) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
}

export interface BoundaryResult {
  readonly entryId: string;
  readonly note: string;
  readonly passed: boolean;
  readonly actual: unknown;
  readonly expected: unknown;
  readonly error?: string;
}

/** Deep equality with numeric tolerance. */
export function matchesExpected(actual: unknown, expected: unknown): boolean {
  if (typeof actual === 'number' && typeof expected === 'number') return approxEqual(actual, expected);
  if (Array.isArray(actual) && Array.isArray(expected)) {
    return actual.length === expected.length && actual.every((v, i) => matchesExpected(v, expected[i]));
  }
  if (actual && expected && typeof actual === 'object' && typeof expected === 'object') {
    const ka = Object.keys(actual).sort(), ke = Object.keys(expected).sort();
    return ka.length === ke.length && ka.every((k, i) => k === ke[i] && matchesExpected((actual as Record<string, unknown>)[k], (expected as Record<string, unknown>)[k]));
  }
  return Object.is(actual, expected);
}

/** Run one entry's boundary cases. Scripted draws must be consumed exactly. */
export function runBoundaryCases(entry: AnyRegistryEntry, c: Constants): BoundaryResult[] {
  return entry.boundaryCases.map((bc: BoundaryCase<unknown, unknown>) => {
    try {
      const rng = bc.rng ? new ScriptedRng(bc.rng) : undefined;
      const actual = entry.compute(bc.input, c, rng);
      if (rng && !rng.exhausted()) {
        return { entryId: entry.id, note: bc.note, passed: false, actual, expected: bc.expected, error: 'not every scripted draw was used' };
      }
      const passed = typeof bc.expected === 'function' ? (bc.expected as (o: unknown) => boolean)(actual) : matchesExpected(actual, bc.expected);
      return { entryId: entry.id, note: bc.note, passed, actual, expected: bc.expected };
    } catch (err) {
      return { entryId: entry.id, note: bc.note, passed: false, actual: undefined, expected: bc.expected, error: String(err) };
    }
  });
}

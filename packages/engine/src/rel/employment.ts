import type { RngSource } from '../core/rng';
import type { Character, Promotion, Relationship, WrestlerState } from '../model/types';
import { createRelationship, pairKey } from './relationships';

/** Sort relationships into key order. */
export function byKey(x: Relationship, y: Relationship): number {
  return x.key < y.key ? -1 : x.key > y.key ? 1 : 0;
}

/** Find the relationship between two characters in a key-ordered list (binary search), or undefined. */
export function findRelationship(list: readonly Relationship[], x: string, y: string): Relationship | undefined {
  const key = pairKey(x, y);
  let lo = 0, hi = list.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const k = list[mid]!.key;
    if (k === key) return list[mid];
    if (k < key) lo = mid + 1;
    else hi = mid - 1;
  }
  return undefined;
}

/** Current employees: the roster plus the three staff, sorted by ID. */
export function employees(promotion: Pick<Promotion, 'roster' | 'staff'>): string[] {
  const s = promotion.staff;
  return [...new Set([...promotion.roster, s.owner.id, s.booker.id, s.announcer.id])].sort();
}

/** Freeze a relationship and the objects it owns (cheaper than a recursive deep freeze). */
export function freezeRelationship(r: Relationship): Relationship {
  if (Object.isFrozen(r)) return r;
  Object.freeze(r.affinity);
  if (r.coopMemory) Object.freeze(r.coopMemory);
  if (r.heat) Object.freeze(r.heat);
  if (r.program) Object.freeze(r.program);
  return Object.freeze(r);
}

/**
 * Create the missing relationships among people who share employment (spec
 * §3.1: "created at first interaction (match, segment, or shared employment)")
 * [override O31]. Pairs are visited in sorted order so the `relationship`
 * stream advances deterministically. Mutates and returns `rels`.
 *
 * `newcomers`, when given, limits the scan to pairs involving at least one of
 * them: the only pairs that can be missing when everyone else was already
 * employed together.
 */
export function ensureRelationships(
  rels: Map<string, Relationship>,
  ids: readonly string[],
  characters: Readonly<Record<string, Character>>,
  wrestlers: Readonly<Record<string, Pick<WrestlerState, 'grades' | 'doBusiness'>>>,
  week: number,
  rng: RngSource,
  newcomers?: ReadonlySet<string>,
): Map<string, Relationship> {
  const sorted = [...ids].sort();
  for (let i = 0; i < sorted.length; i++) {
    for (let j = i + 1; j < sorted.length; j++) {
      const a = sorted[i]!, b = sorted[j]!;
      if (newcomers && !newcomers.has(a) && !newcomers.has(b)) continue;
      const key = pairKey(a, b);
      if (rels.has(key)) continue;
      const ca = characters[a], cb = characters[b];
      if (!ca || !cb) throw new Error(`ensureRelationships: no character for ${ca ? b : a}`);
      rels.set(key, freezeRelationship(createRelationship({ a: ca, b: cb, wa: wrestlers[a] ?? null, wb: wrestlers[b] ?? null, week }, rng)));
    }
  }
  return rels;
}

/** Re-employment revives personal history. A program and its momentum belong to the old run. */
export function restoreRelationships(live: Map<string, Relationship>, archive: readonly Relationship[],
  id: string, employed: ReadonlySet<string>): readonly Relationship[] {
  return archive.filter(r => {
    if ((r.a !== id && r.b !== id) || !employed.has(r.a) || !employed.has(r.b)) return true;
    const { lastLoopStars: _last, ...kept } = r;
    live.set(r.key, freezeRelationship({ ...kept, program: null, heat: r.heat ? { ...r.heat, exponent: 0 } : null, storyAngleWeeksLeft: 0 }));
    return false;
  });
}

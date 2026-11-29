import type { RngSource } from '../../core/rng';
import { nameKey } from './text';

/**
 * Draw helpers for the naming generator. Every helper consumes the stream in a
 * fixed pattern, so the same stream state and inputs always give the same output.
 */

/** Uniform index in [0, length). One `nextFloat` draw. */
export function randomIndex(rng: RngSource, length: number): number {
  if (!(length > 0)) throw new Error('randomIndex: empty range');
  const i = Math.floor(rng.nextFloat() * length);
  return i >= length ? length - 1 : i;
}

/** Uniform pick from a non-empty list. One `nextFloat` draw. */
export function pick<T>(rng: RngSource, items: readonly T[]): T {
  const item = items[randomIndex(rng, items.length)];
  if (item === undefined) throw new Error('pick: empty list');
  return item;
}

/** True with probability `p`. One `nextFloat` draw. */
export function chance(rng: RngSource, p: number): boolean {
  return rng.nextFloat() < p;
}

export interface Weighted<T> {
  readonly value: T;
  readonly weight: number;
}

/** Weighted pick (weights ≤ 0 are never chosen). One `nextFloat` draw. */
export function pickWeighted<T>(rng: RngSource, items: readonly Weighted<T>[]): T {
  let total = 0;
  for (const it of items) if (it.weight > 0) total += it.weight;
  if (!(total > 0)) throw new Error('pickWeighted: no positive weight');
  let r = rng.nextFloat() * total;
  let last: T | undefined;
  for (const it of items) {
    if (!(it.weight > 0)) continue;
    if (r < it.weight) return it.value;
    r -= it.weight;
    last = it.value;
  }
  // Only reachable through floating-point rounding at the very top of the range.
  return last as T;
}

/**
 * A frozen, frequency-weighted list of strings with O(log n) draws and O(1)
 * membership tests.
 */
export class NamePool {
  readonly names: readonly string[];
  readonly weights: readonly number[];
  private readonly cumulative: readonly number[];
  private readonly total: number;
  private readonly members: ReadonlySet<string>;

  constructor(entries: readonly Weighted<string>[]) {
    if (entries.length === 0) throw new Error('NamePool: empty');
    const names: string[] = [];
    const weights: number[] = [];
    const cumulative: number[] = [];
    let total = 0;
    for (const e of entries) {
      if (!(e.weight > 0)) throw new Error(`NamePool: non-positive weight for ${e.value}`);
      total += e.weight;
      names.push(e.value);
      weights.push(e.weight);
      cumulative.push(total);
    }
    this.names = Object.freeze(names);
    this.weights = Object.freeze(weights);
    this.cumulative = Object.freeze(cumulative);
    this.total = total;
    this.members = new Set(names);
  }

  get size(): number {
    return this.names.length;
  }

  has(name: string): boolean {
    return this.members.has(name);
  }

  /** One `nextFloat` draw. */
  draw(rng: RngSource): string {
    const r = rng.nextFloat() * this.total;
    let lo = 0;
    let hi = this.cumulative.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (r < this.cumulative[mid]!) hi = mid;
      else lo = mid + 1;
    }
    return this.names[lo]!;
  }

  /** Probability mass of the most likely name (used to measure repetition). */
  maxShare(): number {
    let max = 0;
    for (const w of this.weights) if (w > max) max = w;
    return max / this.total;
  }
}

/** Weights of the three frequency tiers in a `tiered()` spec: common, regular, rare. */
export const TIER_WEIGHTS = [5, 2, 1] as const;

/**
 * Build a pool from a compact spec: up to three whitespace-separated tiers
 * split by `|` (common | regular | rare). An underscore stands for a space
 * inside one name ("De_la_Cruz", "Willie_Mae").
 */
export function tiered(spec: string): NamePool {
  const tiers = spec.split('|');
  if (tiers.length > TIER_WEIGHTS.length) throw new Error('tiered: at most three tiers');
  const entries: Weighted<string>[] = [];
  tiers.forEach((tier, i) => {
    for (const raw of tier.split(/\s+/)) {
      if (raw) entries.push({ value: raw.replace(/_/g, ' '), weight: TIER_WEIGHTS[i]! });
    }
  });
  return new NamePool(entries);
}

/** Split a whitespace-separated word list ("_" means a space inside an entry). */
export function words(spec: string): readonly string[] {
  return Object.freeze(spec.split(/\s+/).filter(Boolean).map((w) => w.replace(/_/g, ' ')));
}

/**
 * Draw until the result's name is not in `taken`. Names are compared by
 * `nameKey`, so case, accents and punctuation do not let a near-duplicate
 * through. Deterministic for a given stream state and `taken`. Throws after
 * `maxAttempts` clashes, which means the name space for that context is
 * effectively exhausted.
 */
export function drawUnique<T>(
  rng: RngSource,
  taken: ReadonlySet<string>,
  draw: (rng: RngSource) => T,
  nameOf: (value: T) => string,
  maxAttempts = 500,
): T {
  const keys = new Set<string>();
  for (const t of taken) keys.add(nameKey(t));
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const value = draw(rng);
    if (!keys.has(nameKey(nameOf(value)))) return value;
  }
  throw new Error(`drawUnique: no unused name after ${maxAttempts} attempts`);
}

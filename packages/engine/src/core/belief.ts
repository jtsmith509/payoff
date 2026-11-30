import type { Constants } from '@payoff/constants';
import { defineEntry } from '../registry/types';
import type { RngSource } from './rng';
import { assertFinite, clamp } from './numeric';

/**
 * Fog of war, M1a version (spec §1.6): estimate = true value + a persistent
 * error that shrinks with exposure.
 *
 * For each (observer, target, attribute) an error e ~ N(0, 1) is drawn once, on
 * first need, from the `belief` stream, and kept. Then
 *   σ = σ0(skill) / sqrt(1 + n_obs / 10),   σ0 = 20 × (1.2 − skill),   skill ∈ [0, 1]
 *   estimate = clamp(true + e × σ, 0, 100)
 * so the estimate tracks true changes and its error shrinks as the observer
 * watches the target work. Skills: owner Talent Evaluation; booker Talent Eval
 * (creative); announcer Framing (alignment aptitudes); public 0.5.
 */
export interface EstimateRecord {
  /** The persistent N(0, 1) error draw. */
  readonly e: number;
  /** Matches the observer has seen the target work. */
  readonly nObs: number;
}

export function estimateKey(observer: string, target: string, attribute: string): string {
  for (const part of [observer, target, attribute]) if (part.includes('|')) throw new Error(`estimateKey: "|" is not allowed in ${part}`);
  return `${observer}|${target}|${attribute}`;
}

export function estimateSigma(skill01: number, nObs: number): number {
  assertFinite(skill01, 'estimate skill');
  if (skill01 < 0 || skill01 > 1) throw new Error(`estimate skill must be in [0, 1], got ${skill01}`);
  if (!Number.isInteger(nObs) || nObs < 0) throw new Error(`n_obs must be a non-negative integer, got ${nObs}`);
  return (20 * (1.2 - skill01)) / Math.sqrt(1 + nObs / 10);
}

export function estimateValue(trueValue: number, rec: EstimateRecord, skill01: number): number {
  return clamp(assertFinite(trueValue, 'true value') + rec.e * estimateSigma(skill01, rec.nObs), 0, 100);
}

/**
 * A store of estimate records that draws missing errors lazily. Callers must ask
 * in a stable order (sorted IDs) so the belief stream advances deterministically.
 */
/** A stored estimate record with its key (`observer|target|attribute`); the world keeps them sorted by key. */
export interface EstimateEntry extends EstimateRecord {
  readonly key: string;
}

/** The estimate records of a world, sorted by key, as a key → record map (for lookups outside the tick). */
export function estimateIndex(entries: readonly EstimateEntry[]): ReadonlyMap<string, EstimateRecord> {
  return new Map(entries.map((x) => [x.key, x]));
}

/**
 * The Map behind each snapshot `snapshot` returned, so the next week's book starts from a Map copy instead of
 * rebuilding one (a pure memo: same contents either way).
 */
const SNAPSHOT_MAPS = new WeakMap<object, ReadonlyMap<string, EstimateRecord>>();

export class EstimateBook {
  private readonly recs: Map<string, EstimateRecord>;
  /** True once a record is added: the snapshot must be re-sorted. Existing keys keep their (sorted) order. */
  private added = false;
  constructor(initial: readonly EstimateEntry[], private readonly rng: RngSource) {
    const cached = SNAPSHOT_MAPS.get(initial);
    this.recs = cached ? new Map(cached) : new Map(initial.map((x) => [x.key, { e: x.e, nObs: x.nObs }]));
  }

  record(observer: string, target: string, attribute: string): EstimateRecord {
    const key = estimateKey(observer, target, attribute);
    let r = this.recs.get(key);
    if (!r) {
      r = { e: this.rng.normal(), nObs: 0 };
      this.recs.set(key, r);
      this.added = true;
    }
    return r;
  }

  estimate(observer: string, target: string, attribute: string, trueValue: number, skill01: number): number {
    return estimateValue(trueValue, this.record(observer, target, attribute), skill01);
  }

  /** The estimate if the observer already has a record, else null: never adds a record, so it draws nothing. */
  peek(observer: string, target: string, attribute: string, trueValue: number, skill01: number): number | null {
    const r = this.recs.get(estimateKey(observer, target, attribute));
    return r ? estimateValue(trueValue, r, skill01) : null;
  }

  /**
   * Add observations: every record whose target worked gains that many matches
   * seen (n_obs). In M1a every observer sees every match the promotion runs
   * [override O40].
   */
  observe(matchesWorked: Readonly<Record<string, number>>): void {
    for (const [key, r] of this.recs) {
      const target = key.slice(key.indexOf('|') + 1, key.lastIndexOf('|'));
      const n = matchesWorked[target];
      if (n) this.recs.set(key, { e: r.e, nObs: r.nObs + n });
    }
  }

  /**
   * Drop every record about someone who has left the territory (as the target, or either side of a pair target
   * `a&b`): nobody estimates them again, so the records only cost time [override O75].
   */
  forget(gone: ReadonlySet<string>): void {
    if (gone.size === 0) return;
    for (const key of [...this.recs.keys()]) {
      const target = key.slice(key.indexOf('|') + 1, key.lastIndexOf('|'));
      const amp = target.indexOf('&');
      if (amp < 0 ? gone.has(target) : gone.has(target.slice(0, amp)) || gone.has(target.slice(amp + 1))) this.recs.delete(key);
    }
  }

  /** Snapshot sorted by key, for the world state (assumes the initial records were in key order, as every snapshot is). */
  snapshot(): readonly EstimateEntry[] {
    const keys = [...this.recs.keys()];
    if (this.added) keys.sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
    const out = Object.freeze(keys.map((key) => { const r = this.recs.get(key)!; return Object.freeze({ key, e: r.e, nObs: r.nObs }); }));
    // Cache the map in the snapshot's (sorted) order, exactly what a book rebuilt from the snapshot would hold:
    // a world reloaded from JSON must evolve identically (Codex review #1).
    SNAPSHOT_MAPS.set(out, new Map(out.map((x) => [x.key, { e: x.e, nObs: x.nObs }])));
    return out;
  }

}

export const beliefEntry = defineEntry<{ trueValue: number; skill: number; nObs: number }, number>({
  id: 'core.belief',
  specSection: '1.6',
  description: "An observer's estimate of a hidden value: the truth plus a persistent error that shrinks as he watches the target work.",
  formulaText: [
    'e ~ N(0,1) drawn once per (observer, target, attribute);  σ0 = 20 × (1.2 − skill);  σ = σ0 / sqrt(1 + n_obs/10)',
    'estimate = clamp(true + e × σ, 0, 100);  skill on [0, 1] (grade / 100; the public uses 0.5)',
  ].join('\n'),
  constants: [],
  compute: ({ trueValue, skill, nObs }: { trueValue: number; skill: number; nObs: number }, _c: Constants, rng?: RngSource) => {
    if (!rng) throw new Error('core.belief needs an RNG stream for the error draw');
    return estimateValue(trueValue, { e: rng.normal(), nObs }, skill);
  },
  boundaryCases: [
    { input: { trueValue: 50, skill: 0.5, nObs: 0 }, rng: { normals: [1] }, expected: 64, note: 'skill 0.5, unseen: σ = 20 × 0.7 = 14' },
    { input: { trueValue: 50, skill: 1, nObs: 0 }, rng: { normals: [1] }, expected: 54, note: 'perfect skill still errs: σ = 20 × 0.2 = 4' },
    { input: { trueValue: 50, skill: 0, nObs: 0 }, rng: { normals: [-1] }, expected: 26, note: 'no skill: σ = 24' },
    { input: { trueValue: 50, skill: 0.5, nObs: 30 }, rng: { normals: [1] }, expected: 57, note: '30 matches seen: σ halves to 7' },
    { input: { trueValue: 95, skill: 0.5, nObs: 0 }, rng: { normals: [1] }, expected: 100, note: 'estimates stay on the grade scale' },
    { input: { trueValue: 50, skill: 0.5, nObs: 0 }, rng: { normals: [0] }, expected: 50, note: 'a zero error draw is exact' },
  ],
});

import type { ConstantKey, Constants } from '@payoff/constants';
import type { RngSource } from '../core/rng';
import type { Cents } from '../core/money';

/** Expected values in boundary cases may state cents as plain numbers. */
export type Unbrand<T> = T extends Cents ? number : T extends readonly (infer U)[] ? Unbrand<U>[] : T extends object ? { [K in keyof T]: Unbrand<T[K]> } : T;

/**
 * Scripted draws for a boundary case of a stochastic entry: the values that
 * successive `normal()` / `nextFloat()` calls return.
 */
export interface ScriptedDraws {
  readonly normals?: readonly number[];
  readonly floats?: readonly number[];
}

export interface BoundaryCase<I, O> {
  readonly input: I;
  /** Expected output (numbers compared with tolerance 1e-9), or a predicate. */
  readonly expected: Unbrand<O> | ((o: O) => boolean);
  readonly note: string;
  /** For stochastic entries: the draws the RNG returns, in order. */
  readonly rng?: ScriptedDraws;
}

/**
 * One formula of the Formula Spec (brief §4). `formulaText` and `compute` are
 * defined together in the same file; boundary cases run as tests.
 */
export interface RegistryEntry<I, O> {
  /** e.g. "rel.heat.weekly_buildup" — matches spec ids where given. */
  readonly id: string;
  /** e.g. "3.2". */
  readonly specSection: string;
  /** One plain-English sentence. */
  readonly description: string;
  /** Human-readable formula, as in the spec. */
  readonly formulaText: string;
  /** Keys into constants.json used by this formula. */
  readonly constants: readonly ConstantKey[];
  /** Method syntax so heterogeneous entries can share one registry. */
  compute(input: I, c: Constants, rng?: RngSource): O;
  readonly boundaryCases: readonly BoundaryCase<I, O>[];
}

/** Identity helper that keeps entry types precise at definition sites. */
export function defineEntry<I, O>(entry: RegistryEntry<I, O>): RegistryEntry<I, O> {
  return Object.freeze(entry);
}

export type AnyRegistryEntry = RegistryEntry<unknown, unknown>;

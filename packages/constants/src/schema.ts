/**
 * Constants schema: the list of every tunable constant, with its spec section,
 * calibration status, documentation and the valid range used by startup validation.
 *
 * Values live ONLY in `constants.json` (brief §4). This file holds metadata and
 * validation rules, never values.
 */

export interface ConstantSpec {
  /** Formula Spec section that defines the constant. */
  readonly section: string;
  /** True when the spec marks the value [CAL] (a calibration placeholder). */
  readonly cal: boolean;
  /** One plain-English sentence. */
  readonly description: string;
  /** Inclusive lower bound. */
  readonly min: number;
  /** Inclusive upper bound. */
  readonly max: number;
  /** Optional unit label for docs. */
  readonly unit?: string;
}

/** A required ordering between two constants, e.g. a floor must not exceed a ceiling. */
export interface ConstantRelation<K extends string = string> {
  readonly lower: K;
  readonly upper: K;
  /** If true, lower < upper is required; otherwise lower ≤ upper. */
  readonly strict: boolean;
  readonly note: string;
}

export const CONSTANT_SCHEMA = {
  K_CEIL: {
    section: '1.4',
    cal: false,
    description: 'Weekly pull back toward the hidden ceiling, per point a grade sits above it.',
    min: 0,
    max: 1,
    unit: 'per week',
  },
  K_FLOOR: {
    section: '1.4',
    cal: false,
    description: 'Weekly push back toward the hidden floor, per point a grade sits below it.',
    min: 0,
    max: 1,
    unit: 'per week',
  },
  SIGMA_BASE: {
    section: '1.5',
    cal: true,
    description: 'Upside standard deviation of skewed execution noise at skill 0.',
    min: 0,
    max: 1,
  },
  KAPPA: {
    section: '1.5',
    cal: true,
    description: 'Extra downside spread of skewed noise at low skill (σ_down = σ_up × (1 + KAPPA × (1 − s))).',
    min: 0,
    max: 10,
  },
} as const satisfies Record<string, ConstantSpec>;

export type ConstantKey = keyof typeof CONSTANT_SCHEMA;

/** Ordering rules between constants. None apply to the step-1 set yet; the checker is tested with a synthetic schema. */
export const CONSTANT_RELATIONS: readonly ConstantRelation<ConstantKey>[] = [];

/** A validated constants table. Only produced by `validateConstants`. */
export type Constants = Readonly<Record<ConstantKey, number>>;

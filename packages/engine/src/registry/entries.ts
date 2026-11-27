import { dynamicUpdateEntry } from '../core/dynamic-update';
import { gradeScaleEntry } from '../core/grades';
import { skewedNoiseEntry } from '../core/skewed-noise';
import { standingScaleEntry } from '../core/standing';
import { Registry } from './registry';
import type { AnyRegistryEntry } from './types';

/**
 * Every registry entry, grouped by Formula Spec section. Each entry's
 * formulaText and compute live together in the module that defines it.
 */
export const ENTRIES_BY_SECTION: Readonly<Record<string, readonly AnyRegistryEntry[]>> = {
  '1 Foundations': [gradeScaleEntry, standingScaleEntry, dynamicUpdateEntry, skewedNoiseEntry] as unknown as AnyRegistryEntry[],
};

export function buildRegistry(): Registry {
  const r = new Registry();
  for (const group of Object.values(ENTRIES_BY_SECTION)) for (const e of group) r.register(e);
  return r;
}

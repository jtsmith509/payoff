import { dynamicUpdateEntry } from '../core/dynamic-update';
import { gradeScaleEntry } from '../core/grades';
import { skewedNoiseEntry } from '../core/skewed-noise';
import { standingScaleEntry } from '../core/standing';
import {
  overheadEntry,
  payoffPoolEntry,
  payoffSplitEntry,
  priceValidEntry,
  productionEntry,
  promotionSpendEntry,
  rentEntry,
  retainerEntry,
  revenueEntry,
  staffEntry,
  travelEntry,
} from '../econ/settlement';
import { calendarEntry } from '../sim/calendar';
import { cardLegalEntry, cardPositionEntry, refusalStakesEntry } from '../sim/card';
import { injuryUnavailableEntry } from '../sim/injury';
import { Registry } from './registry';
import type { AnyRegistryEntry } from './types';

const group = (...entries: unknown[]): readonly AnyRegistryEntry[] => entries as AnyRegistryEntry[];

/**
 * Every registry entry, grouped by Formula Spec section. Each entry's
 * formulaText and compute live together in the module that defines it.
 */
export const ENTRIES_BY_SECTION: Readonly<Record<string, readonly AnyRegistryEntry[]>> = {
  '1 Foundations': group(gradeScaleEntry, standingScaleEntry, dynamicUpdateEntry, skewedNoiseEntry),
  '4 Matches': group(refusalStakesEntry),
  '5 Calendar, Draw & Money': group(
    calendarEntry, cardPositionEntry, revenueEntry, payoffPoolEntry, payoffSplitEntry, rentEntry, travelEntry,
    productionEntry, retainerEntry, staffEntry, promotionSpendEntry, overheadEntry,
  ),
  '6 Development & Ratings': group(injuryUnavailableEntry),
  '7 AI Decision Rules': group(cardLegalEntry),
  '12 Definitions': group(priceValidEntry),
};

export function buildRegistry(): Registry {
  const r = new Registry();
  for (const g of Object.values(ENTRIES_BY_SECTION)) for (const e of g) r.register(e);
  return r;
}

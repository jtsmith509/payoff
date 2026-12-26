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
import { contractPointsEntry, counterEntry, judgedWorthEntry, marketEntry, underpayEntry, worthEntry } from '../econ/payroll';
import { talksEntry } from '../econ/talks';
import { calendarEntry } from '../sim/calendar';
import { appealEntry, attendanceEntry } from '../econ/draw';
import { buzzEntry, popularityEntry } from '../econ/town';
import { cardLegalEntry, cardPositionEntry, refusalStakesEntry, showTimeEntry } from '../sim/card';
import { injuryUnavailableEntry } from '../sim/injury';
import { beliefEntry } from '../core/belief';
import { generateEntry } from '../gen/character';
import { deriveStaffEntry, deriveWrestlerEntry } from '../gen/derive';
import { startingWorldEntry } from '../gen/world';
import { agingEntry, devEntry } from '../dev/development';
import { doBusinessEntry, injuryEntry, longevityEntry, loyaltyEntry, payoffEntry, prestigeEntry, starPowerEntry } from '../dev/ratings';
import { debutAlignmentEntry } from '../ai/announcer';
import { ownerBudgetEntry, ownerEventBudgetEntry, ownerPriceEntry } from '../ai/owner';
import { eventAdjustEntry, eventPromotionEntry, occasionEntry, reputationEntry } from '../econ/event';
import { bookerEntry } from '../ai/booker';
import { recoveryPolicyEntry, refusalPolicyEntry } from '../ai/backstage';
import { arrivalsEntry, departureEntry } from '../sim/talent';
import { methodBEntry } from '../score/method-b';
import { doubleCrossEntry, recoveryEntry, refusalEntry, responseEntry } from '../sim/refusal';
import { baseEntry, dilemmaEntry, multipliersEntry, starsEntry } from '../match/quality';
import { styleFitEntry } from '../match/fit';
import { moveGrowthEntry, moveHitEntry, moveLiftEntry } from '../sim/moves';
import { cooperationEntry } from '../match/dilemma';
import { boothEntry, sellEntry } from '../match/booth';
import { allocationEntry } from '../match/allocation';
import { turnEntry } from '../rel/turn';
import { affinityMatchEntry, affinityWeeklyEntry, buildupEntry, coopEntry, createEntry, finishBuildEntry, heatEntry, spendEntry, stalenessEntry } from '../rel/relationships';
import { townRepeatEntry } from '../rel/towns';
import { bookerFindingEntry, contactAccountEntry, contactTieEntry, lockerRoomReadEntry, unjustFiringEntry } from '../info/contacts';
import { Registry } from './registry';
import type { AnyRegistryEntry } from './types';

const group = (...entries: unknown[]): readonly AnyRegistryEntry[] => entries as AnyRegistryEntry[];

/**
 * Every registry entry, grouped by Formula Spec section. Each entry's
 * formulaText and compute live together in the module that defines it.
 */
export const ENTRIES_BY_SECTION: Readonly<Record<string, readonly AnyRegistryEntry[]>> = {
  '1 Foundations': group(gradeScaleEntry, standingScaleEntry, dynamicUpdateEntry, skewedNoiseEntry, beliefEntry),
  '2 Characters': group(generateEntry, deriveWrestlerEntry, agingEntry, deriveStaffEntry, startingWorldEntry),
  '3 Relationships': group(createEntry, heatEntry, buildupEntry, finishBuildEntry, spendEntry, stalenessEntry, townRepeatEntry, affinityMatchEntry, affinityWeeklyEntry, coopEntry),
  '4 Matches': group(baseEntry, styleFitEntry, moveHitEntry, moveLiftEntry, dilemmaEntry, cooperationEntry, boothEntry, sellEntry, multipliersEntry, turnEntry, allocationEntry, starsEntry, refusalStakesEntry, refusalEntry, responseEntry, doubleCrossEntry, recoveryEntry),
  '5 Calendar, Draw & Money': group(
    calendarEntry, cardPositionEntry, appealEntry, attendanceEntry, buzzEntry, popularityEntry, revenueEntry, payoffPoolEntry, payoffSplitEntry, rentEntry, travelEntry,
    productionEntry, retainerEntry, worthEntry, contractPointsEntry, marketEntry, counterEntry, talksEntry, judgedWorthEntry, underpayEntry, staffEntry, promotionSpendEntry, overheadEntry, reputationEntry,
  ),
  '6 Development & Ratings': group(devEntry, moveGrowthEntry, payoffEntry, doBusinessEntry, longevityEntry, injuryEntry, injuryUnavailableEntry, starPowerEntry, loyaltyEntry, prestigeEntry),
  '7 AI Decision Rules': group(ownerPriceEntry, ownerBudgetEntry, ownerEventBudgetEntry, occasionEntry, eventPromotionEntry, eventAdjustEntry, refusalPolicyEntry, recoveryPolicyEntry, bookerFindingEntry, unjustFiringEntry, lockerRoomReadEntry, bookerEntry, cardLegalEntry, showTimeEntry, debutAlignmentEntry),
  '9 Talent Flow': group(arrivalsEntry, departureEntry, contactTieEntry, contactAccountEntry),
  '10 Scoring': group(methodBEntry),
  '12 Definitions': group(priceValidEntry),
};

export function buildRegistry(): Registry {
  const r = new Registry();
  for (const g of Object.values(ENTRIES_BY_SECTION)) for (const e of g) r.register(e);
  return r;
}

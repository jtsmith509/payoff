import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import {
  careerOpening, createDraftWorld, draftContracts, ENGINE_VERSION, generateDraftPool, officeDraft,
  RULESET_VERSION, STANDARD_SCENARIO, withTvMarket, type World,
} from '../src';

export const c = loadPinnedConstants();
export const draft = (seed: number) => generateDraftPool({ seed, engineVersion: ENGINE_VERSION,
  scenarioId: STANDARD_SCENARIO, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(c) }, c);

export function career(seed: number, living = true, pool = draft(seed)): World {
  const economy = { version: 2 } as const;
  const opening = careerOpening([]);
  const picks = officeDraft(pool, 'booker', draftContracts(pool, c, economy, opening.openingPay));
  return withTvMarket(createDraftWorld(pool, picks, c, {
    career: living ? { ...opening, market: 'living-v1', draw: 'names-v1' } : opening,
    economy, style: { featureStyle: 'balanced', rosterStyle: 'mixed' }, premises: true, presence: true,
    townMemory: true, styleFit: true, settledMemory: true, halls: true, admission: true, finishes: true,
    feuds: true, promos: true, promoEnds: true, starPowerRules: 'walk-v1', repeatRules: 'rotate-v1', nightRules: 'night-v1',
  }));
}

/**
 * The fixed regression seed set (brief §8, §10): ten seeds to 30 years on the
 * real AI. Each reaches the horizon or ends in a valid fold with a settlement
 * record, and cash reconciles to the cent over the whole run.
 */
import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import { DEFAULT_HOOKS, ENGINE_VERSION, RULESET_VERSION, STANDARD_SCENARIO, generateWorld, tick } from '@payoff/engine';

const C = loadPinnedConstants();
export const REGRESSION_SEEDS = [1, 2, 3, 5, 8, 13, 21, 34, 55, 89] as const;

describe('regression seeds: 30 years', () => {
  for (const seed of REGRESSION_SEEDS) {
    it(`seed ${seed} reaches 30 years or a valid fold; cash reconciles to the cent`, () => {
      let w = generateWorld({ seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(C) }, C);
      const opening = w.promotion!.cash;
      let ledgerSum = 0;
      let foldEvent = false;
      while (w.week < 1560 && w.status === 'running') {
        const r = tick(w, { constants: C, hooks: DEFAULT_HOOKS });
        for (const e of r.ledger) ledgerSum += e.amount;
        if (r.events.some((e) => e.type === 'fold' && (e.payload as { settlement?: unknown }).settlement)) foldEvent = true;
        w = r.world;
      }
      expect(w.status === 'running' ? w.week === 1560 : foldEvent).toBe(true);
      expect(opening + ledgerSum).toBe(w.promotion!.cash);
    }, 120_000);
  }
});

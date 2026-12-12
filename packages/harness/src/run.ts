/**
 * One harness run: generate a seed's world, run it to the horizon (or a fold)
 * in summary mode, and collect its observations. Variants:
 *   owner        the real AI (default)
 *   fixed-price  the same, but the owner never reprices (occupancy "at fixed prices", spec §11.2)
 * Pure apart from timing, which the caller measures.
 */
import { constantsHash, type Constants } from '@payoff/constants';
import { DEFAULT_HOOKS, ENGINE_VERSION, RULESET_VERSION, STANDARD_SCENARIO, generateWorld, tick, withFinishes, withPromos, type SimHooks } from '@payoff/engine';
import { SeedCollector, type SeedObservations } from './collect';

export type Variant = 'owner' | 'fixed-price';

export const FIXED_PRICE_HOOKS: SimHooks = {
  ...DEFAULT_HOOKS,
  ownerDecisions: (input) => ({ ...DEFAULT_HOOKS.ownerDecisions(input), ticketPrice: input.view.ticketPrice }),
};

/** `finishes`: the stock world under the finishes rules (D207), for `sim harness --finishes on`. */
export function runSeed(seed: number, years: number, variant: Variant, c: Constants, label: string = variant, finishes = false, promos = false): SeedObservations {
  const identity = { seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(c) };
  let w = generateWorld(identity, c);
  if (finishes) w = withFinishes(w);
  if (promos) w = withPromos(w);
  const col = new SeedCollector(w, label, c);
  const hooks = variant === 'fixed-price' ? FIXED_PRICE_HOOKS : DEFAULT_HOOKS;
  const horizon = Math.round(years * 52);
  while (w.week < horizon && w.status === 'running') {
    const r = tick(w, { constants: c, hooks });
    col.week(w, r);
    w = r.world;
  }
  return col.finish(w);
}

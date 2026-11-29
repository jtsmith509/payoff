/**
 * The stock booker's cards fit their show's running time (D116, I116): an invariant over many territories and weeks, for
 * every card size and show kind the booker actually produces, with the margin he leaves.
 */
import { describe, expect, it } from 'vitest';
import { constantsHash } from '@payoff/constants';
import { DEFAULT_HOOKS, ENGINE_VERSION, RULESET_VERSION, STANDARD_SCENARIO, cardMinutes, generateWorld, showMinutes, tick, type SimHooks } from '@payoff/engine';
import { C } from './fixtures/territory';

const identity = (seed: number) => ({ seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(C) });

describe('the stock booker plans within the running time (I116)', () => {
  it('every card he books, of every size and kind, fits its show', () => {
    const seen = new Map<string, number>(); // "kind/size" -> the least minutes to spare
    const watching: SimHooks = {
      ...DEFAULT_HOOKS,
      bookCards: (input) => {
        const wc = DEFAULT_HOOKS.bookCards(input);
        for (const card of [wc.loop, wc.big]) {
          if (!card) continue;
          const spare = showMinutes(card.kind, C) - cardMinutes(card, C);
          const key = `${card.kind}/${card.matches.length}`;
          seen.set(key, Math.min(seen.get(key) ?? Infinity, spare));
        }
        return wc;
      },
    };
    for (let seed = 1; seed <= 12; seed++) {
      let w = generateWorld(identity(seed), C);
      for (let k = 0; k < 104 && w.status === 'running'; k++) w = tick(w, { constants: C, hooks: watching }).world;
    }
    for (const [key, spare] of seen) expect(spare, key).toBeGreaterThanOrEqual(0);
    const kinds = new Set([...seen.keys()].map((k) => k.split('/')[0]));
    expect([...kinds].sort()).toEqual(['big', 'loop', 'tentpole']);
  });
});

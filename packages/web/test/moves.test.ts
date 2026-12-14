/**
 * Signature moves parked (D203): a new game starts without the move rules, a wrestler's file still names his move as
 * information, and a run saved under the rules keeps them and the bars it was tuned on.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import { barsOf, ENGINE_VERSION, RULESET_VERSION, signatureMoveId, THREE_SATURDAYS } from '@payoff/engine';
import { NEW_GAME, SANDBOX, SCENARIOS, scenarioIds } from '../src/scenarios';
import { moveName } from '../src/moves';
import { checkSave, COMPATIBLE_ENGINES } from '../src/save';

const C = loadPinnedConstants();

describe('signature moves, parked (D203)', () => {
  it('a new game starts without the move rules', () => {
    expect(NEW_GAME).toEqual({ halls: true, admission: true, finishes: true, feuds: true, promos: true, promoEnds: true });
    for (const def of SCENARIOS) {
      if (def === SANDBOX) continue;
      const { world } = def.start(4, C, undefined, { economy: { version: 1 }, ...NEW_GAME });
      expect(world.moves, def.id).toBeUndefined();
      expect(world.feuds, def.id).toEqual({ version: 1 });
      expect(world.promos, def.id).toEqual({ version: 1 });
      expect(world.promoEnds, def.id).toEqual({ version: 1 });
      expect(world.halls, def.id).toBeDefined();
    }
    const { world } = SANDBOX.start(4, C, undefined, { economy: { version: 1 }, ...NEW_GAME });
    expect(world.moves).toBeUndefined();
    expect(world.feuds).toEqual({ version: 1 });
    expect(world.promos).toEqual({ version: 1 });
    expect(world.promoEnds).toEqual({ version: 1 });
  });
  it('every start passes the bookable newcomer through (BACKLOG 52a, I331), and leaves it off unless asked', () => {
    for (const def of SCENARIOS) {
      expect(def.start(4, C, undefined, { economy: { version: 1 }, ...NEW_GAME, bookableNewcomer: true }).world.bookableNewcomer, def.id).toEqual({ version: 1 });
      expect(def.start(4, C, undefined, { economy: { version: 1 }, ...NEW_GAME }).world.bookableNewcomer, def.id).toBeUndefined();
    }
  });
  it('the file\'s line names his move', () => {
    const { world } = SCENARIOS[0]!.start(4, C, undefined, { economy: { version: 1 }, ...NEW_GAME });
    for (const id of world.promotion!.roster) expect(moveName(signatureMoveId(world, id)!)).toMatch(/^[a-z][a-z' -]+$/i);
  });
  it('a saved run under the rules keeps them and its bars', () => {
    const raw = JSON.parse(readFileSync(new URL('./fixtures/three-saturdays-0.57.0.json', import.meta.url), 'utf8')) as Record<string, unknown>;
    const today = { engine: ENGINE_VERSION, compatible: [...COMPATIBLE_ENGINES], constantsHash: constantsHash(C), rulesetVersion: RULESET_VERSION, scenarioIds: scenarioIds() };
    const s = checkSave(raw, today);
    if (typeof s === 'string') throw new Error(s);
    expect(s.world.moves).toEqual({ version: 1 });
    expect(barsOf(THREE_SATURDAYS, s.world).townHouse).toBe(2_350);
  });
  it('a run saved on 0.59.0 loads as it is', () => {
    expect(COMPATIBLE_ENGINES).toContain('0.59.0');
  });
});

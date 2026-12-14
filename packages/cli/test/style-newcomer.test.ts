/** `sim style` under Develop prospects' bookable newcomer (BACKLOG 52a, I331): on as a new game has it, off as before. */
import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import { ENGINE_VERSION, RULESET_VERSION, STANDARD_SCENARIO, generateWorld } from '@payoff/engine';
import { armWorld, setStyleNewcomerCheck } from '../src/style-harness';

const c = loadPinnedConstants();
const world = generateWorld({ seed: 2, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(c) }, c);

describe('the style harness\'s Develop arm (BACKLOG 52a)', () => {
  it('takes the bookable newcomer by default, and not when asked off; no other arm takes it', () => {
    expect(armWorld(world, 'develop').bookableNewcomer).toEqual({ version: 1 });
    expect(armWorld(world, 'veteran').bookableNewcomer).toBeUndefined();
    expect(armWorld(world, 'legacy').bookableNewcomer).toBeUndefined();
    setStyleNewcomerCheck(false);
    try { expect(armWorld(world, 'develop').bookableNewcomer).toBeUndefined(); } finally { setStyleNewcomerCheck(true); }
  });
});

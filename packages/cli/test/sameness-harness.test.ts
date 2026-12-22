import { describe, expect, it } from 'vitest';
import { loadPinnedConstants, sha256Hex } from '@payoff/constants';
import { DEFAULT_HOOKS, tick } from '@payoff/engine';
import { measureSeed, sandbox } from '../src/sameness-harness';

const c = loadPinnedConstants();

describe('Star Power calibration', () => {
  it('retains every Star Power summary and closing roster value from seed 3 on 6a2ff06 without the flag', () => {
    let world = sandbox(3, false, c);
    expect(world).not.toHaveProperty('starPowerRules');
    const history = [];
    for (let week = 1; week <= 52; week++) {
      const result = tick(world, { constants: c, hooks: DEFAULT_HOOKS });
      world = result.world;
      history.push([result.summary.starPower, world.promotion!.roster.map(id => world.wrestlers[id]!.starPower)]);
    }
    expect(sha256Hex(JSON.stringify(history))).toBe('20bf1534d70372564a0210eece116842f5ebd496f99732e99d5e90ab482a0b3b');
    expect(measureSeed(3, false, c, 1).cash).toBe(world.promotion!.cash / 100);
  });
});

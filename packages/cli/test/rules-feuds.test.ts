/**
 * The harnesses' rules switch for the feud rules (D209): `--feuds on|off` asked alone brings a new game's other rules (the
 * hall, admission and finishes rules, no moves). Its own file: the switch is module state.
 */
import { describe, expect, it } from 'vitest';
import { loadPinnedConstants } from '@payoff/constants';
import { pageRules, pageWorld, setHarnessFeuds } from '../src/rules';
import { saturdaysStart } from '../src/saturdays-harness';

describe('the harnesses\' feud switch', () => {
  it('runs a new game\'s rules with the feud rules on', () => {
    setHarnessFeuds(true);
    expect(pageRules()).toMatchObject({ halls: true, admission: true, finishes: true, feuds: true });
    expect(pageRules().moves).toBeUndefined();
    expect(pageWorld()).toEqual({ halls: true, admission: true, finishes: true, feuds: true });
  });
  it('and without them, off', () => {
    setHarnessFeuds(false);
    expect(pageRules().feuds).toBeUndefined();
    expect(pageWorld()).toEqual({ halls: true, admission: true, finishes: true });
  });
  it('reaches the Three Saturdays start, which lists its rules by hand', () => {
    setHarnessFeuds(true);
    expect(saturdaysStart(1, loadPinnedConstants()).world.feuds).toEqual({ version: 1 });
    setHarnessFeuds(false);
    expect(saturdaysStart(1, loadPinnedConstants()).world.feuds).toBeUndefined();
  });
});

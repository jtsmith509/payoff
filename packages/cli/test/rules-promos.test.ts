/**
 * The harnesses' rules switch for the promo rules (D211): `--promos on|off` asked alone brings a new game's other rules
 * (the hall, admission, finishes and feud rules, no moves). Its own file: the switch is module state.
 */
import { describe, expect, it } from 'vitest';
import { loadPinnedConstants } from '@payoff/constants';
import { pageRules, pageWorld, setHarnessPromos } from '../src/rules';
import { saturdaysStart } from '../src/saturdays-harness';
import { bidsStart, rulesProfile } from '../src/bids-harness';

describe('the harnesses\' promo switch', () => {
  it('runs a new game\'s rules with the promo rules on', () => {
    setHarnessPromos(true);
    expect(pageRules()).toMatchObject({ halls: true, admission: true, finishes: true, feuds: true, promos: true });
    expect(pageRules().moves).toBeUndefined();
    expect(pageWorld()).toEqual({ halls: true, admission: true, finishes: true, feuds: true, promos: true });
    expect(rulesProfile()).toBe('moves off, halls on, admission on, finishes on, feuds on, promos on, promo ends off (0.65.0\'s New Game)');
  });
  it('and without them, off', () => {
    setHarnessPromos(false);
    expect(pageRules().promos).toBeUndefined();
    expect(pageWorld()).toEqual({ halls: true, admission: true, finishes: true, feuds: true });
    expect(rulesProfile()).toBe('moves off, halls on, admission on, finishes on, feuds on, promos off, promo ends off (0.64.0\'s New Game)');
  });
  it('reaches the Three Saturdays start, which lists its rules by hand, and the bids start', () => {
    const C = loadPinnedConstants();
    setHarnessPromos(true);
    expect(saturdaysStart(1, C).world.promos).toEqual({ version: 1 });
    expect(bidsStart(1, C).world.promos).toEqual({ version: 1 });
    setHarnessPromos(false);
    expect(saturdaysStart(1, C).world.promos).toBeUndefined();
  });
});

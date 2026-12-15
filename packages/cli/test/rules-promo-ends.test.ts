/**
 * The harnesses' rules switch for the promo ends (D218): `--promo-ends on|off` asked alone brings a new game's other rules
 * (the hall, admission, finishes, feud and promo rules, no moves). Its own file: the switch is module state.
 */
import { describe, expect, it } from 'vitest';
import { loadPinnedConstants } from '@payoff/constants';
import { pageRules, pageWorld, setHarnessPromoEnds } from '../src/rules';
import { saturdaysStart } from '../src/saturdays-harness';
import { bidsStart, rulesProfile } from '../src/bids-harness';

describe('the harnesses\' promo ends switch', () => {
  it('runs a new game\'s rules with the ends on', () => {
    setHarnessPromoEnds(true);
    expect(pageRules()).toMatchObject({ halls: true, admission: true, finishes: true, feuds: true, promos: true, promoEnds: true });
    expect(pageRules().moves).toBeUndefined();
    expect(pageWorld()).toEqual({ halls: true, admission: true, finishes: true, feuds: true, promos: true, promoEnds: true });
    expect(rulesProfile()).toBe('moves off, halls on, admission on, finishes on, feuds on, promos on, promo ends on (the page\'s New Game)');
  });
  it('and without them, off', () => {
    setHarnessPromoEnds(false);
    expect(pageRules().promoEnds).toBeUndefined();
    expect(pageWorld()).toEqual({ halls: true, admission: true, finishes: true, feuds: true, promos: true });
    expect(rulesProfile()).toBe('moves off, halls on, admission on, finishes on, feuds on, promos on, promo ends off (0.65.0\'s New Game)');
  });
  it('reaches the Three Saturdays start, which lists its rules by hand, and the bids start', () => {
    const C = loadPinnedConstants();
    setHarnessPromoEnds(true);
    expect(saturdaysStart(1, C).world.promoEnds).toEqual({ version: 1 });
    expect(bidsStart(1, C).world.promoEnds).toEqual({ version: 1 });
    setHarnessPromoEnds(false);
    expect(saturdaysStart(1, C).world.promoEnds).toBeUndefined();
  });
});

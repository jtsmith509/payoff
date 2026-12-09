/** The road price row (the text pilot, TEXT-PLAN §3): the steps, the consequence at each level, the rent warning. */
import { describe, expect, it } from 'vitest';
import { priceChange, rentWarning, roadConsequence, stepPrice } from '../src/price-row';

describe('the road price row', () => {
  it('steps along the price list and stops at its ends', () => {
    expect(stepPrice([150, 175, 200], 175, 1)).toBe(200);
    expect(stepPrice([150, 175, 200], 200, 1)).toBe(200);
    expect(stepPrice([150, 175, 200], 150, -1)).toBe(150);
    expect(stepPrice([150, 200], 175, -1)).toBe(150);
    expect(stepPrice([150, 200], 175, 1)).toBe(200);
  });
  it('says the change only when there is one', () => {
    expect(priceChange(175, 175)).toBeNull();
    expect(priceChange(175, 200)).toBe('$1.75 → $2.00');
  });
  it('gives the consequence at each level, and Hard only last week', () => {
    expect(roadConsequence('easy', { mid: 7217.4, low: 6000, high: 8000, gateLow: 1148200, gateHigh: 1318700 }, { paid: 7104, price: 175 }, true)).toBe('~7,217 paid · $11,482–$13,187 at the gate');
    expect(roadConsequence('standard', { mid: 7217, low: 6900, high: 7600, gateLow: 0, gateHigh: 0 }, { paid: 7104, price: 175 }, true)).toBe('6,900–7,600 paid');
    expect(roadConsequence('hard', null, { paid: 7104, price: 175 }, true)).toBe('last week 7,104 at $1.75');
    for (const lvl of ['easy', 'standard', 'hard'] as const) expect(roadConsequence(lvl, null, null, false)).toBe("Opening price. We'll have attendance to go on next week.");
    // Weeks played but no loop nights last week: not the opening price any more.
    expect(roadConsequence('easy', null, null, false)).toBe("Opening price. We'll have attendance to go on next week.");
    expect(roadConsequence('easy', { mid: 7217.4, low: 6000, high: 8000, gateLow: 1148200, gateHigh: 1318700 }, null, true)).toBe('~7,217 paid · $11,482–$13,187 at the gate');
    expect(roadConsequence('standard', { mid: 7217, low: 6900, high: 7600, gateLow: 0, gateHigh: 0 }, null, true)).toBe('6,900–7,600 paid');
    expect(roadConsequence('hard', null, null, true)).toBe('no loop nights ran last week');
  });
  it('warns of a town short of its rent on the same test on Easy and Normal, and never on Hard', () => {
    expect(rentWarning('easy', 'Lone Pine', 600, { low: 50, mid: 70 }, 93)).toBe('Lone Pine: ~70 paid, 23 short of the rent');
    expect(rentWarning('easy', 'Lone Pine', 600, { low: 80, mid: 105 }, 93)).toBe("Lone Pine: ~105 paid; a thin night falls short of the rent's 93");
    expect(rentWarning('standard', 'Lone Pine', 600, { low: 80, mid: 105 }, 93)).toBe('Lone Pine may not cover the rent');
    for (const lvl of ['easy', 'standard', 'hard'] as const) expect(rentWarning(lvl, 'Lone Pine', 600, { low: 93, mid: 120 }, 93)).toBeNull();
    expect(rentWarning('hard', 'Lone Pine', 600, { low: 50, mid: 70 }, 93)).toBeNull();
  });
  it('says a town that cannot cover its rent even full, without a crowd figure', () => {
    expect(rentWarning('easy', 'Lone Pine', 600, { low: 50, mid: 70 }, 700)).toBe("Lone Pine can't cover the rent at this price, even full");
    expect(rentWarning('standard', 'Lone Pine', 600, { low: 50, mid: 70 }, 700)).toBe("Lone Pine can't cover the rent at this price, even full");
    expect(rentWarning('hard', 'Lone Pine', 600, { low: 50, mid: 70 }, 700)).toBeNull();
  });
});

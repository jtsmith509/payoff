/** The road price row (the text pilot, TEXT-PLAN §3): the steps, the consequence at each level, the rent warning. */
import { describe, expect, it } from 'vitest';
import { outputUnits, priceChange, priceCompare, satMode, rentWarning, roadConsequence, stepPrice } from '../src/price-row';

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
  it('compares the draft against the forecast at the price in force, never last week', () => {
    const at = (p: number) => (p === 200 ? { mid: 2140, low: 1900, high: 2380 } : { mid: 1980, low: 1760, high: 2200 });
    expect(priceCompare('easy', 200, 200, at)).toBeNull();
    expect(priceCompare('easy', 200, 225, at)).toBe('$2.00 → $2.25 · about 160 fewer paid than at $2.00');
    expect(priceCompare('standard', 200, 225, at)).toBe('$2.00 → $2.25 · about 160 fewer paid than at $2.00');
    expect(priceCompare('easy', 225, 200, at)).toBe('$2.25 → $2.00 · about 160 more paid than at $2.25');
    expect(priceCompare('hard', 200, 225, at)).toBe('$2.00 → $2.25');
    expect(priceCompare('easy', 200, 225, () => null)).toBe('$2.00 → $2.25');
    expect(priceCompare('standard', 200, 225, () => ({ mid: 2000, low: 1800, high: 2200 }))).toBe('$2.00 → $2.25 · about the same paid as at $2.00');
  });
  it("says which Saturday price is in force: the office's, the road's, or a price of the owner's own", () => {
    expect(satMode(true, 300)).toBe('office');
    expect(satMode(false, null)).toBe('road');
    expect(satMode(false, 250)).toBe('own');
    // The office's price wins when it equals the road's: only the toggle the owner pressed shows pressed.
    expect(satMode(true, null)).toBe('office');
  });

  it('keeps a figure with its label but lets a sentence wrap (final review: Easy scrolled sideways at 390px)', () => {
    expect(outputUnits('~6,923 paid · $14,275–$16,863 at the gate')).toEqual([
      { text: '~6,923 paid', keep: true }, { text: '$14,275–$16,863 at the gate', keep: true }]);
    expect(outputUnits('5,823–8,010 paid')).toEqual([{ text: '5,823–8,010 paid', keep: true }]);
    // A sentence without a figure, or a long one, wraps like prose.
    expect(outputUnits('Opening price. We\'ll have attendance to go on next week.').every((u) => !u.keep)).toBe(true);
    expect(outputUnits('No estimate: the office\'s Saturdays are monthly shows, and the Classic draws above them.')[0]?.keep).toBe(false);
    expect(outputUnits('').length).toBe(0);
  });
});


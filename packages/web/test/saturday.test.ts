/**
 * Saturday's own price made legible (the 0.54.0 review): the expected house from the town's own Saturdays, the house that
 * covers the hall, and both prices in one phrase.
 */
import { describe, expect, it } from 'vitest';
import { loadPinnedConstants } from '@payoff/constants';
import { cents } from '@payoff/engine';
import { admissionText, coverNeed, saturdayForecast } from '../src/saturday';

const C = loadPinnedConstants();
const house = (week: number, price: number, attendance: number, capacity = 4000) => ({ week, price: cents(price), attendance, capacity });
const money = (c: number) => `$${(c / 100).toFixed(2)}`;

describe('Saturday at the Office', () => {
  it('expects less at a higher price, from the town\'s own Saturdays, capped at the hall', () => {
    const hs = [house(30, 175, 3200), house(34, 200, 3000)];
    const at200 = saturdayForecast(hs, 200, 4000, C)!, at250 = saturdayForecast(hs, 250, 4000, C)!;
    expect(at200.mid).toBeGreaterThan(2900);
    expect(at200.mid).toBeLessThan(3200);
    expect(at250.mid).toBeLessThan(at200.mid);
    expect(at200.low).toBeLessThan(at200.mid);
    expect(at200.high).toBeGreaterThan(at200.mid);
    expect(at200.high).toBeLessThanOrEqual(4000);
    expect(at200).toMatchObject({ floorOnly: false, last: { week: 34 } });
    // A weaker owner reads a wider range.
    const weak = saturdayForecast(hs, 200, 4000, C, 10)!, strong = saturdayForecast(hs, 200, 4000, C, 90)!;
    expect(weak.high - weak.low).toBeGreaterThan(strong.high - strong.low);
  });
  it('reads sellouts as a floor, and nothing with no Saturday on record', () => {
    const f = saturdayForecast([house(30, 275, 4000), house(34, 275, 4000)], 275, 4000, C)!;
    expect(f).toMatchObject({ floorOnly: true, mid: 4000, high: 4000 });
    expect(saturdayForecast([], 200, 4000, C)).toBeNull();
  });
  it('counts the paid house that covers the hall', () => {
    // $1,080 at $2.25: 480 paid; a $162 hall at $0.50 and 10% of the gate: 360.
    expect(coverNeed(1080, 0, 225)).toBe(480);
    expect(coverNeed(162, 0.1, 50)).toBe(360);
    expect(coverNeed(100, 1, 200)).toBe(Infinity);
  });
  it('says both prices when Saturday has its own, one otherwise', () => {
    expect(admissionText(150, 225, 'fold', money)).toBe('Saturday admission $2.25 · road $1.50');
    expect(admissionText(150, 225, 'receipt', money)).toBe('Saturday admission $2.25 · road $1.50');
    expect(admissionText(150, 150, 'cards', money)).toBe('$1.50 admission');
    expect(admissionText(150, 150, 'receipt', money)).toBe('tickets $1.50');
    expect(admissionText(150, 150, 'fold', money)).toBe('$1.50');
  });
});

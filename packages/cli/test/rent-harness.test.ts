/**
 * The hall rent harness (D198 step 2): the booker's year from scratch, on the flat rent and at a rate a seat, played the
 * same way every time; a dearer hall costs the year money and charges each town by its seats.
 */
import { describe, expect, it } from 'vitest';
import { loadPinnedConstants } from '@payoff/constants';
import { rateLabel, rentYear } from '../src/rent-harness';

const C = loadPinnedConstants();

describe('the hall rent harness', () => {
  const flat = rentYear(4, null, C);
  const dear = rentYear(4, { perSeat: 0.6, gateShare: 0 }, C);

  it('plays the same year the same way, and a dearer hall costs it money', () => {
    expect(rentYear(4, null, C)).toEqual(flat);
    expect(flat.startCash).toBe(dear.startCash);
    expect(dear.closingCash).toBeLessThan(flat.closingCash);
  });

  it('charges each town its seats at the rate, with no share of the gate', () => {
    for (const t of Object.values(dear.towns)) if (t.nights) expect(t.rent / t.nights).toBeCloseTo(0.6 * t.seats, 0);
    expect(rateLabel(null, C)).toBe('flat $250 + 10%');
    expect(rateLabel({ perSeat: 0.27, gateShare: 0 }, C)).toBe('$0.27 a seat + 0%');
  });

  it('opens the same year with less cash when asked', () => {
    const lean = rentYear(4, null, C, 30_000);
    expect(lean.startCash).toBe(30_000);
    expect(lean.lowestCash).toBeLessThanOrEqual(30_000);
    expect(flat.startCash).toBe(C.STARTING_CASH);
  });

  it('counts the week a promotion folds (the 0.53.0 review: territory 44 folded at -$909 with +$384 recorded)', () => {
    const fold = rentYear(44, { perSeat: 0.27, gateShare: 0 }, C, 50_000);
    expect(fold.folded).toBe(true);
    expect(fold.foldWeek).toBe(29);
    expect(fold.closingCash).toBeLessThan(0);
    expect(fold.lowestCash).toBe(fold.closingCash);
  });
});

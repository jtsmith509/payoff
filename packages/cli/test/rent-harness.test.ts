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
});

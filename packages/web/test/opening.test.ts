/**
 * The week's opening (BACKLOG 78, the first three minutes): when the Office still needs an answer, the Office line on
 * the call, and the call's button.
 */
import { describe, expect, it } from 'vitest';
import { callButton, officeLine, officeOwed, type OfficeOwed } from '../src/opening';

const price = (cents: number) => `$${(cents / 100).toFixed(2)}`;
const none: OfficeOwed = { firstWeek: false, budgetWeek: false, tvOffer: false, commission: false, visitor: false, bids: false, held: false };

describe('officeOwed', () => {
  it('is false when nothing is owed', () => {
    expect(officeOwed(none)).toBe(false);
  });
  for (const k of Object.keys(none) as Array<keyof OfficeOwed>) {
    it(`is true for ${k} alone`, () => {
      expect(officeOwed({ ...none, [k]: true })).toBe(true);
    });
  }
});

describe('officeLine', () => {
  it('says the price stands', () => {
    expect(officeLine({ price: 150, was: 150 }, price)).toBe('Ticket $1.50, as last week');
  });
  it('says the office changed it', () => {
    expect(officeLine({ price: 175, was: 150 }, price)).toBe('Ticket $1.50 → $1.75, the office\'s suggestion');
  });
  it('names a Saturday price the office changed (BACKLOG 79)', () => {
    expect(officeLine({ price: 150, was: 150, sat: { price: 250, was: 200 } }, price)).toBe('Ticket $1.50, as last week · Saturday $2.00 → $2.50');
    expect(officeLine({ price: 150, was: 150, sat: { price: 200, was: 200 } }, price)).toBe('Ticket $1.50, as last week');
  });
  it('names the rest of what the office took (BACKLOG 79)', () => {
    expect(officeLine({ price: 150, was: 150, also: ['sign Ed Easton', 'turn Sid Tully'] }, price)).toBe('Ticket $1.50, as last week · sign Ed Easton · turn Sid Tully');
  });
});

describe('callButton', () => {
  it('counts the bouts the booker fills', () => {
    expect(callButton(false, 5)).toBe('Lock & fill five bouts');
    expect(callButton(false, 1)).toBe('Lock & fill one bout');
  });
  it('fills both cards on a big week', () => {
    expect(callButton(true, 6)).toBe('Lock & fill both cards');
  });
});

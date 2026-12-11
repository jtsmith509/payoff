import { describe, expect, it } from 'vitest';
import { RAISE_HELP, fixLine, raiseCostLine, underpayFix } from '../src/underpay-copy';

const dollars = (c: number) => `$${Math.round(c / 100).toLocaleString('en-US')}`;
const base = { atOffice: true, canRaise: true, active: true, leaving: false, endsWeek: 40, week: 10, clearWeeks: 4, payAbove: true };

describe('which fix the Underpaid mark offers', () => {
  it('a raise at the Office when he can be raised', () => expect(underpayFix(base)).toBe('raise'));
  it('next week outside the Office', () => expect(underpayFix({ ...base, atOffice: false })).toBe('next-week'));
  it('the renewal when his deal ends within the clear weeks', () => {
    expect(underpayFix({ ...base, canRaise: false, endsWeek: 14 })).toBe('renewal');
    expect(underpayFix({ ...base, atOffice: false, endsWeek: 14 })).toBe('renewal');
  });
  it('outside the Office, the renewal when the deal ends within the clear weeks of next week\'s Office', () => {
    // Week 10's Office has passed: the next is week 11's, where a deal ending week 15 is inside the 4 clear weeks.
    expect(underpayFix({ ...base, atOffice: false, endsWeek: 15 })).toBe('renewal');
    expect(underpayFix({ ...base, atOffice: false, endsWeek: 16 })).toBe('next-week');
    expect(underpayFix({ ...base, endsWeek: 15 })).toBe('raise');
  });
  it('no promise when the Office can\'t raise him now', () => {
    expect(underpayFix({ ...base, canRaise: false })).toBeNull();
  });
  it('no promise when his worth is no longer above his pay', () => {
    expect(underpayFix({ ...base, canRaise: false, payAbove: false })).toBeNull();
    expect(underpayFix({ ...base, atOffice: false, payAbove: false })).toBeNull();
  });
  it('raising once the Office has gone in with his raise', () => {
    expect(underpayFix({ ...base, atOffice: false, canRaise: false, raising: true })).toBe('raising');
  });
  it('nothing for a wrestler away or leaving', () => {
    expect(underpayFix({ ...base, active: false, canRaise: false })).toBeNull();
    expect(underpayFix({ ...base, leaving: true, canRaise: false })).toBeNull();
  });
});

describe('what a raise adds to the payroll', () => {
  it('Easy: a figure', () => expect(raiseCostLine('easy', 7900, 5000, dollars)).toBe('+$29 a week on the payroll, for a year'));
  it('Normal: a range from the worth range, never below zero', () =>
    expect(raiseCostLine('standard', 7900, 5000, dollars)).toBe('+$15–$40 a week on the payroll, for a year'));
  it('Hard: no figure', () => expect(raiseCostLine('hard', 7900, 5000, dollars)).toBe('More on the payroll, for a year'));
});

describe('the fix line when there is no button', () => {
  it('raising', () => expect(fixLine('raising', { him: 'him', His: 'His' }, 30)).toBe('Raising him this week: the new deal starts when the week runs.'));
  it('next week', () => expect(fixLine('next-week', { him: 'him', His: 'His' }, 30)).toBe('You can raise him at the Office, at the start of next week.'));
  it('the renewal', () => expect(fixLine('renewal', { him: 'him', His: 'His' }, 30)).toBe('His deal comes up in week 30: settle it at the renewal.'));
});

it('the help card explains a raise', () => {
  expect(RAISE_HELP.title).toBe('Raises');
  expect(RAISE_HELP.text).toMatch(/year/);
  expect(RAISE_HELP.text).toMatch(/settles/);
  expect(RAISE_HELP.text).not.toMatch(/\$/);
});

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
  it('a closed Office can reopen even on the last possible week for a raise', () => {
    expect(underpayFix({ ...base, atOffice: false, canReopen: true, endsWeek: 15 })).toBe('raise');
    expect(underpayFix({ ...base, atOffice: false, beforeOffice: true, endsWeek: 15 })).toBe('before-office');
    expect(underpayFix({ ...base, atOffice: false, canReopen: true, endsWeek: 14 })).toBe('renewal');
    expect(underpayFix({ ...base, atOffice: false, canReopen: true, leaving: true, raising: true })).toBeNull();
    expect(underpayFix({ ...base, endsWeek: 10 })).toBeNull(); // today's renewal has its own memo
  });
  it('no promise when the Office can\'t raise him now', () => {
    expect(underpayFix({ ...base, canRaise: false })).toBeNull();
  });
  it('no promise when his worth is no longer above his pay', () => {
    expect(underpayFix({ ...base, canRaise: false, payAbove: false })).toBeNull();
    expect(underpayFix({ ...base, atOffice: false, payAbove: false })).toBeNull();
  });
  it('raising once the Office has gone in with his raise', () => {
    expect(underpayFix({ ...base, atOffice: false, canRaise: false, raising: true })).toBe('raised');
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
  it('keeps approval, waiting and the civil renewal date distinct', () => {
    expect(fixLine('raised', '')).toBe('Raise approved · Starts when the week runs');
    expect(fixLine('next-week', '')).toBe('Revisit next week');
    expect(fixLine('before-office', '')).toBe('At the Office after the first decisions');
    expect(fixLine('renewal', '45 · Mon. Nov. 3')).toBe('Renewal in Week 45 · Mon. Nov. 3');
  });
});

it('the help card explains a raise', () => {
  expect(RAISE_HELP.title).toBe('Raises');
  expect(RAISE_HELP.text).toMatch(/year/);
  expect(RAISE_HELP.text).toMatch(/settles/);
  expect(RAISE_HELP.text).not.toMatch(/\$/);
});

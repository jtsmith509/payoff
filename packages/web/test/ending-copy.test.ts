// The story endings' cash line and loss headings (copy audit §1, Version 231): the cash line takes its pass or fail
// from the judge, says "Broke even" for a tie and keeps cents that rounding would erase; a heading names the miss that
// decided the story, not a guess.
import { describe, expect, it } from 'vitest';
import { amount, bidsHeading, cashCell, championHeading } from '../src/ending-copy';

describe('the cash line on a story ending', () => {
  it('says "Broke even" for an exact tie, and a goal that needed a gain marks it missed', () => {
    expect(cashCell(0, false)).toEqual({ text: 'Broke even', tone: 'bad' });
  });
  it('takes its colour from the judge, not the sign', () => {
    expect(cashCell(61_600, true)).toEqual({ text: '+$616', tone: 'good' });
    expect(cashCell(-120_000, false)).toEqual({ text: '−$1,200', tone: 'bad' });
  });
  it('keeps cents when rounding would erase a win or a loss', () => {
    expect(cashCell(1, true).text).toBe('+$0.01');
    expect(cashCell(-49, false).text).toBe('−$0.49');
    expect(amount(150)).toBe('$2');
  });
  it('with no cash goal, a tie is neither good nor bad', () => {
    expect(cashCell(0)).toEqual({ text: 'Broke even', tone: 'even' });
    expect(cashCell(500)).toEqual({ text: '+$5', tone: 'good' });
  });
});

describe('The First Champion\'s loss heading', () => {
  const goals = (crowned: boolean, defense: boolean, cash: boolean, defenseDetail = '3.5★, 4,000 of 4,000 (100%)') => [
    { id: 'crowned', met: crowned, detail: '' }, { id: 'defense', met: defense, detail: defenseDetail }, { id: 'cash', met: cash, detail: '' }];
  const base = { won: false, folded: false, titled: true, crowned: true, defenseMonth: 'June' };
  it('blames the cash, not the defense, when cash was the only miss (the audit\'s case: 3.5★ against 3★, cash flat)', () => {
    expect(championHeading({ ...base, goals: goals(true, true, false), gained: 0 })).toBe('The office broke even');
    expect(championHeading({ ...base, goals: goals(true, true, false), gained: -250_000 })).toBe('The office lost $2,500');
  });
  it('tells a missing defense from a poor one', () => {
    expect(championHeading({ ...base, goals: goals(true, false, true, 'no champion defended the title on the third Saturday'), gained: 100 })).toBe('No title defense in June');
    expect(championHeading({ ...base, goals: goals(true, false, true, '2.5★, 3,900 of 4,000 (98%)'), gained: 100 })).toBe('The first defense fell short');
  });
  it('leads with the decisive miss when several missed', () => {
    expect(championHeading({ ...base, goals: goals(true, false, false, '2.5★, 3,900 of 4,000 (98%)'), gained: -100 })).toBe('The first defense fell short');
  });
  it('keeps the win, fold and vacant headings', () => {
    expect(championHeading({ ...base, won: true, goals: goals(true, true, true), gained: 100 })).toBe('The territory has its champion');
    expect(championHeading({ ...base, folded: true, goals: goals(true, true, false), gained: -1 })).toBe('The promotion went out of business');
    expect(championHeading({ ...base, titled: false, crowned: false, goals: goals(false, false, true), gained: 1 })).toBe('The territory never had a champion');
    expect(championHeading({ ...base, crowned: false, goals: goals(false, false, true), gained: 1 })).toBe('The belt never found its champion');
  });
});

describe('The Television Bids\' loss heading', () => {
  const base = { won: false, folded: false, left: '', houseMet: false, floor: 1_000_000 };
  it('says how far the Classic fell short instead of blaming the air', () => {
    expect(bidsHeading({ ...base, classicGate: 876_000 })).toBe('The Classic fell $1,240 short');
    expect(bidsHeading({ ...base, classicGate: 999_970 })).toBe('The Classic fell $0.30 short');
  });
  it('says the Classic didn\'t run when it didn\'t', () => {
    expect(bidsHeading({ ...base, classicGate: undefined })).toBe('The Classic didn\'t run');
  });
  it('keeps the held-Classic, win and fold headings', () => {
    expect(bidsHeading({ ...base, houseMet: true, classicGate: 1_100_000 })).toBe('The Classic held, but the deal didn\'t pay');
    expect(bidsHeading({ ...base, won: true, left: 'money in the bank', houseMet: true, classicGate: 1_100_000 })).toBe('The deal left money in the bank');
    expect(bidsHeading({ ...base, folded: true, classicGate: undefined })).toBe('The promotion went out of business');
  });
});

import { describe, expect, it } from 'vitest';
import { weekMoneyLine } from '../src/week-money';

describe('weekMoneyLine (the 0.66.0 playtest, proposal A)', () => {
  it('names the week\'s other costs when the week differs from the nights', () => {
    expect(weekMoneyLine(498500, 171700)).toBe('Nights +$4,985 · the week\'s guarantees, staff and office −$3,268 · week +$1,717');
  });
  it('says nothing of other costs when the two are equal', () => {
    expect(weekMoneyLine(498500, 498500)).toBe('Nights +$4,985 · week +$4,985');
  });
  it('reads a loss week, and the figures still add up in whole dollars', () => {
    expect(weekMoneyLine(-120000, -450000)).toBe('Nights −$1,200 · the week\'s guarantees, staff and office −$3,300 · week −$4,500');
    expect(weekMoneyLine(10050, -10049)).toBe('Nights +$101 · the week\'s guarantees, staff and office −$201 · week −$100');
  });
  it('does not call a gain a cost when the week made more than the nights', () => {
    expect(weekMoneyLine(498500, 548500)).toBe('Nights +$4,985 · the week\'s other money +$500 · week +$5,485');
  });
});

import { describe, expect, it } from 'vitest';
import { weekMoneySummary } from '../src/week-money';

// The 0.66.0 playtest (proposal A), final review: the generic cost was once worded "guarantees, staff and office", which
// is false in a week the December budget or the broadcast moves the cash; the neutral wording and named parts replace it.
describe('weekMoneySummary (the 0.66.0 playtest, proposal A)', () => {
  it('keeps the Channel 6 week 38 loss at the negative half dollar and flags the rounded parts (1281)', () => {
    expect(weekMoneySummary(182780, -59550, { tv: 90000 - 60000 })).toEqual({
      line: "Nights +$1,828 · television, rights less production +$300 · the week's other costs −$2,723 · week −$596",
      rounded: true,
    });
  });
  it('does not warn when independent rounding leaves the total alone', () => {
    expect(weekMoneySummary(10050, -10049).rounded).toBe(false);
  });
  it('names the week\'s other costs when the week differs from the nights', () => {
    expect(weekMoneySummary(498500, 171700).line).toBe('Nights +$4,985 · the week\'s other costs −$3,268 · week +$1,717');
  });
  it('says nothing of other costs when the two are equal', () => {
    expect(weekMoneySummary(498500, 498500).line).toBe('Nights +$4,985 · week +$4,985');
  });
  it('reads a loss week, and the figures still add up in whole dollars', () => {
    expect(weekMoneySummary(-120000, -450000).line).toBe('Nights −$1,200 · the week\'s other costs −$3,300 · week −$4,500');
    expect(weekMoneySummary(10050, -10049).line).toBe('Nights +$101 · the week\'s other costs −$201 · week −$100');
  });
  it('does not call a gain a cost when the week made more than the nights', () => {
    expect(weekMoneySummary(498500, 548500).line).toBe('Nights +$4,985 · the week\'s other money +$500 · week +$5,485');
  });
  it('names the December budget and the remainder, and they add up', () => {
    // Road to December's week: nights +$3,000, week −$20,400, budget $20,000 paid, $3,400 of other costs.
    expect(weekMoneySummary(300000, -2040000, { budget: 2000000 }).line).toBe('Nights +$3,000 · the December budget −$20,000 · the week\'s other costs −$3,400 · week −$20,400');
    expect(weekMoneySummary(300000, -2000000, { budget: 2300000 }).line).toBe('Nights +$3,000 · the December budget −$23,000 · week −$20,000');
  });
  it('names a broadcast week\'s television', () => {
    expect(weekMoneySummary(500000, 380000, { tv: 50000 }).line).toBe('Nights +$5,000 · television, rights less production +$500 · the week\'s other costs −$1,700 · week +$3,800');
    expect(weekMoneySummary(500000, 380000, { tv: -20000 }).line).toBe('Nights +$5,000 · television, rights less production −$200 · the week\'s other costs −$1,000 · week +$3,800');
  });
});

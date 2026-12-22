import { describe, expect, it } from 'vitest';
import { loadPinnedConstants } from '@payoff/constants';
import {
  FEUD_PAY_FINAL_SHARE, FEUD_PAY_WIN_SHARE, addWeek, challengerOf, fansBrought, feudLift, finalShare, hasNumber, openPay, splitPool, weekWinner,
  type FeudPay,
} from '../src';

const c = loadPinnedConstants();

describe('feud pay: what a feud brought', () => {
  it('lifts a bout by the share of its appeal the heat supplies', () => {
    expect(feudLift(10, 2, c)).toBeCloseTo(10 * (1 - 2 ** -c.HEAT_APPEAL_EXP), 9);
    expect(feudLift(10, 1, c)).toBe(0);
    expect(feudLift(10, 0.5, c)).toBe(0);
  });
  it('counts the fans brought as the night\'s house times the lift over the advertised appeal', () => {
    expect(fansBrought(1800, 3, 12)).toBe(450);
    expect(fansBrought(1800, 3, 0)).toBe(0);
  });
});

describe('feud pay: who won the week', () => {
  it('goes to the side with more of the meetings, and an even week to nobody', () => {
    expect(weekWinner([{ winner: 'a' }, { winner: 'b' }, { winner: 'a' }], 'a', 'b')).toBe('a');
    expect(weekWinner([{ winner: 'a' }, { winner: 'b' }], 'a', 'b')).toBeNull();
    expect(weekWinner([{ winner: null }, { winner: 'b' }], 'a', 'b')).toBe('b');
    expect(weekWinner([{ winner: null }], 'a', 'b')).toBeNull();
  });
});

describe('feud pay: the split', () => {
  it('gives the winner its share and splits the rest by work', () => {
    const s = splitPool(100, 'a', 'b', 'a', { a: 0.6, b: 0.4 });
    expect(FEUD_PAY_WIN_SHARE).toBe(0.6);
    expect(s.a).toBeCloseTo(60 + 40 * 0.6, 9);
    expect(s.b).toBeCloseTo(40 * 0.4, 9);
  });
  it('splits the winner\'s share evenly in an even week', () => {
    const s = splitPool(100, 'a', 'b', null, { a: 0.6, b: 0.4 });
    expect(s.a).toBeCloseTo(30 + 40 * 0.6, 9);
    expect(s.b).toBeCloseTo(30 + 40 * 0.4, 9);
  });
  it('splits the work share evenly with no performance', () => {
    const s = splitPool(100, 'a', 'b', 'b', { a: 0, b: 0 });
    expect(s.a).toBeCloseTo(20, 9);
    expect(s.b).toBeCloseTo(80, 9);
  });
});

describe('feud pay: the challenger', () => {
  const rank = (r: Record<string, number>) => (id: string) => r[id]!;
  it('is the bottom-half side against a top-three rival', () => {
    expect(challengerOf('a', 'b', rank({ a: 2, b: 7 }), 10)).toBe('b');
    expect(challengerOf('a', 'b', rank({ a: 7, b: 2 }), 10)).toBe('a');
    expect(challengerOf('a', 'b', rank({ a: 4, b: 7 }), 10)).toBeUndefined();
    expect(challengerOf('a', 'b', rank({ a: 1, b: 5 }), 10)).toBeUndefined();
  });
  const pay = (won: Record<string, number>, challenger?: string): FeudPay => ({ opening: { a: 400, b: 150 }, paid: 0, won, ...(challenger ? { challenger } : {}) });
  it('has the star\'s number after two winning weeks and more than the star', () => {
    expect(hasNumber(pay({ a: 1, b: 2 }, 'b'))).toBe(true);
    expect(hasNumber(pay({ a: 0, b: 2 }, 'b'))).toBe(true);
    expect(hasNumber(pay({ a: 0, b: 1 }, 'b'))).toBe(false);
    expect(hasNumber(pay({ a: 2, b: 2 }, 'b'))).toBe(false);
    expect(hasNumber(pay({ a: 0, b: 3 }))).toBe(false);
    expect(hasNumber(undefined)).toBe(false);
  });
});

describe('feud pay: the running record', () => {
  it('opens with both sides\' power and nothing paid', () => {
    const p = openPay('a', 'b', (id) => (id === 'a' ? 400 : 150), 'b');
    expect(p).toEqual({ opening: { a: 400, b: 150 }, paid: 0, won: { a: 0, b: 0 }, challenger: 'b' });
    expect(Object.isFrozen(p)).toBe(true);
    expect(openPay('a', 'b', () => 1, undefined).challenger).toBeUndefined();
  });
  it('adds the week\'s take and the winner\'s week, leaving the opening alone', () => {
    const p0 = openPay('a', 'b', (id) => (id === 'a' ? 400 : 150), 'b');
    const p1 = addWeek(p0, { a: 10, b: 30 }, 'b');
    expect(p1.paid).toBe(40);
    expect(p1.won).toEqual({ a: 0, b: 1 });
    expect(p1.opening).toEqual(p0.opening);
    expect(Object.isFrozen(p1)).toBe(true);
    const p2 = addWeek(p1, { a: 5, b: 5 }, null);
    expect(p2.won).toEqual({ a: 0, b: 1 });
    expect(p2.paid).toBe(50);
  });
  it('pays the blowoff winner half of what the feud paid', () => {
    const p = addWeek(openPay('a', 'b', () => 100, undefined), { a: 30, b: 50 }, 'b');
    expect(FEUD_PAY_FINAL_SHARE).toBe(0.5);
    expect(finalShare(p)).toBe(40);
  });
});

import { describe, expect, it } from 'vitest';
import { loadPinnedConstants } from '@payoff/constants';
import { PROMOTION, NEW_GAME } from '../src/scenarios';
import { bookerViewOf, PREMISE_PAYOFF, SWEEP_TRANSFER, starPowerTransfer, winTransfer } from '@payoff/engine';
import { powerForecast, SP_NOTE, spHead, spMoved, spNowAfter, spNum, spSides, spSigned } from '../src/sp-numbers';

const C = loadPinnedConstants();

describe('Drawing Power in numbers', () => {
  it('signs a change with a plus or the heat column\'s minus, and reads zero bare', () => {
    expect(spSigned(10.46, true)).toBe('+10.5');
    expect(spSigned(-10.46, true)).toBe('−10.5');
    expect(spSigned(10.5, false)).toBe('+11');
    expect(spSigned(0.04, true)).toBe('0');
    expect(spSigned(-0.4, false)).toBe('0');
  });
  it('rounds Easy to a tenth and Normal to whole numbers', () => {
    expect(spNum(38, true)).toBe('38.0');
    expect(spNum(38.4, false)).toBe('38');
  });
  it('gives each wrestler their own side', () => {
    expect(spSides('Reilly', 'Mangler', 10.46, true)).toEqual(['Reilly +10.5', 'Mangler −10.5']);
    expect(spSides('Reilly', 'Mangler', 0, false)).toEqual(['Reilly 0', 'Mangler 0']);
    expect(spSides('Reilly', 'Mangler', 10.46, true, 0.58)).toEqual(['Reilly +10.5', 'Mangler +0.6']);
    expect(spSides('Reilly', 'Mangler', 0.3, false)).toEqual(['Reilly 0', 'Mangler 0']);
  });
  it('heads the column with whose win it assumes', () => {
    expect(spHead('Reilly')).toBe('Drawing Power, if Reilly wins');
    expect(spHead(null)).toBe('Drawing Power');
  });
  it('shows a wrestler\'s Drawing Power now and after the win', () => {
    expect(spNowAfter(38, 10.5, 'clean', true)).toBe('Drawing Power 38.0 → 48.5 with a clean win');
    expect(spNowAfter(38.4, 2.1, 'dq', false)).toBe('Drawing Power 38 → 41 winning by DQ');
    expect(spNowAfter(38, 3, 'dirty', false)).toBe('Drawing Power 38 → 41 with a dirty win');
    expect(spNowAfter(38, 0, 'draw', false)).toBe('Drawing Power 38');
    expect(spNowAfter(38, 0.01, 'clean', false)).toBe('Drawing Power 38');
  });
  it('keeps the exact note', () => {
    expect(SP_NOTE).toBe('Drawing Power before gains from the match itself.');
  });
  it('rounds the card as the table does: no arrow when both ends read the same', () => {
    expect(spNowAfter(38, 0.3, 'clean', false)).toBe('Drawing Power 38');
    expect(spNowAfter(38, 0.3, 'clean', true)).toBe('Drawing Power 38.0 → 38.3 with a clean win');
  });
  describe('the figure is the week\'s own', () => {
    const x = { sWinner: 30, sLoser: 50, finish: 'clean', kind: 'loop', blowoff: false, paidOff: false } as const;
    const bare = starPowerTransfer(30, 50, 'clean', 'loop', C);
    it('is the engine\'s transfer, times the nights', () => {
      expect(spMoved(3, x, C)).toBeCloseTo(3 * bare, 12);
      expect(spMoved(3, x, C)).toBeCloseTo(3 * winTransfer(x, C), 12);
    });
    it('takes the 2-0 sweep\'s extra', () => {
      expect(spMoved(2, { ...x, falls: '2-0' }, C)).toBeCloseTo(2 * bare * SWEEP_TRANSFER, 12);
      expect(spMoved(2, { ...x, falls: '2-0' }, C)).toBeCloseTo(2 * winTransfer({ ...x, falls: '2-0' }, C), 12);
    });
    it('takes a premise blowoff\'s payoff', () => {
      expect(spMoved(1, { ...x, blowoff: true, paidOff: true }, C)).toBeCloseTo(bare * (1 + PREMISE_PAYOFF), 12);
      expect(spMoved(1, { ...x, blowoff: true, paidOff: true }, C)).toBeCloseTo(winTransfer({ ...x, blowoff: true, paidOff: true }, C), 12);
    });
  });
});


it('uses the booker’s estimates, the town and the current mark without seeing a draw', () => {
  const { world } = PROMOTION.start(2, C, undefined, NEW_GAME);
  const view = bookerViewOf(world, C)!;
  const roster = [...view.roster].sort((a, b) => a.starPower - b.starPower);
  const a = roster[0]!, b = roster.at(-1)!;
  const bout = { kind: 'loop', sWinner: a.starPower, sLoser: b.starPower, finish: 'clean', blowoff: false, paidOff: false } as const;
  const forecast = (seed: number, home = false, mark?: 'hot' | 'cold') => powerForecast(
    { ...view, seed }, [a.id, b.id], a.id, 'semi', 16,
    [{ attendance: 1000, local: id => ({ home: home && id === a.id, remembered: false }) }],
    id => ({ age: 27, nights: 15, ...(id === a.id && mark ? { crowd: {
      mark: { direction: mark, first: 1, week: 1, count: 1, reason: 'luck' }, run: 0, badLosses: 0, lastWeek: 1, recent: [],
    } } : {}) }), bout, C);
  const neutral = forecast(1);
  expect(forecast(2)).toEqual(neutral);
  expect(forecast(1, true).winner).toBeGreaterThan(neutral.winner);
  expect(forecast(1, false, 'hot').winner).toBeGreaterThan(neutral.winner);
  expect(forecast(1, false, 'cold').winner).toBeLessThan(neutral.winner);
  expect(forecast(1, true, 'hot').loser).toBe(neutral.loser);
});

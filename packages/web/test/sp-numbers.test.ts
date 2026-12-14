import { describe, expect, it } from 'vitest';
import { SP_NOTE, spHead, spNowAfter, spNum, spSides, spSigned } from '../src/sp-numbers';

describe('star power in numbers', () => {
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
    expect(spSides('Reilly', 'Mangler', 0.3, false)).toEqual(['Reilly 0', 'Mangler 0']);
  });
  it('heads the column with whose win it assumes', () => {
    expect(spHead('Reilly')).toBe('Star Power, if Reilly wins');
    expect(spHead(null)).toBe('Star Power');
  });
  it('shows a wrestler\'s star power now and after the win', () => {
    expect(spNowAfter(38, 10.5, 'clean', true)).toBe('Star power 38.0 → 48.5 with a clean win');
    expect(spNowAfter(38.4, 2.1, 'dq', false)).toBe('Star power 38 → 41 winning by DQ');
    expect(spNowAfter(38, 3, 'dirty', false)).toBe('Star power 38 → 41 with a dirty win');
    expect(spNowAfter(38, 0, 'draw', false)).toBe('Star power 38');
    expect(spNowAfter(38, 0.01, 'clean', false)).toBe('Star power 38');
  });
  it('keeps the exact note', () => {
    expect(SP_NOTE).toBe('Star power before what the match itself earns them.');
  });
});

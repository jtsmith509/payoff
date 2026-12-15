import { describe, expect, it } from 'vitest';
import { classicChips, roadChip } from '../src/crowd-scope';

describe('roadChip (the 0.66.0 playtest (proposal A))', () => {
  it('a range says the road week it covers, in nights', () => {
    expect(roadChip({ kind: 'range', lo: 6345, hi: 7495, nights: 5 })).toEqual({ label: 'Road crowd', value: '6,345–7,495 · 5 nights' });
  });
  it('one night says 1 night', () => {
    expect(roadChip({ kind: 'range', lo: 1200, hi: 1400, nights: 1 })).toEqual({ label: 'Road crowd', value: '1,200–1,400 · 1 night' });
  });
  it('a range that has closed to one figure prints it once', () => {
    expect(roadChip({ kind: 'range', lo: 4000, hi: 4000, nights: 4 }).value).toBe('4,000 · 4 nights');
  });
  it('words (Hard) pass through', () => {
    expect(roadChip({ kind: 'words', text: 'A bigger draw than his card' })).toEqual({ label: 'Road crowd', value: 'A bigger draw than his card' });
  });
});

describe('classicChips (the 0.66.0 playtest (proposal A))', () => {
  it('the hall\'s seats and the gate at a sellout, in whole dollars', () => {
    expect(classicChips(4000, 175)).toEqual({ seats: '4,000 seats', take: '$7,000 at a sellout' });
  });
});

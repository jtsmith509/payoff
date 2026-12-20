import { describe, expect, it } from 'vitest';
import { classicChips, roadChip } from '../src/crowd-scope';

describe('roadChip (the 0.66.0 playtest (proposal A))', () => {
  it('a complete range names its nights and says paid (copy pass release 1)', () => {
    expect(roadChip({ kind: 'range', lo: 6450, hi: 7319, nights: 5 })).toEqual({ label: 'Forecast for 5 nights', value: '6,450–7,319 paid' });
    expect(roadChip({ kind: 'range', lo: 6450, hi: 7319, nights: 5, towns: 5, missing: [] })).toEqual({ label: 'Forecast for 5 nights', value: '6,450–7,319 paid' });
  });
  it('one night: Forecast alone', () => {
    expect(roadChip({ kind: 'range', lo: 1200, hi: 1400, nights: 1 })).toEqual({ label: 'Forecast', value: '1,200–1,400 paid' });
  });
  it('a range that has closed to one figure prints it once', () => {
    expect(roadChip({ kind: 'range', lo: 4000, hi: 4000, nights: 4 }).value).toBe('4,000 paid');
  });
  it('an incomplete week names the towns it covers and the gap (audit A02)', () => {
    expect(roadChip({ kind: 'range', lo: 1910, hi: 2780, nights: 4, towns: 5, missing: ['Port Quinlan'] }))
      .toEqual({ label: 'Forecast for 4 of 5 towns', value: '1,910–2,780 paid', gap: 'No estimate yet for Port Quinlan' });
    expect(roadChip({ kind: 'range', lo: 900, hi: 1300, nights: 3, towns: 5, missing: ['Port Quinlan', 'Lone Pine'] }).gap)
      .toBe('No estimate yet for Port Quinlan and Lone Pine');
  });
  it('words (Hard) pass through', () => {
    expect(roadChip({ kind: 'words', text: 'A bigger draw than his card' })).toEqual({ label: 'Forecast', value: 'A bigger draw than his card' });
  });
});

describe('classicChips (the 0.66.0 playtest (proposal A))', () => {
  it('the hall\'s seats and the gate at a sellout, in whole dollars', () => {
    expect(classicChips(4000, 175)).toEqual({ seats: '4,000 seats', take: '$7,000 at a sellout' });
  });
});

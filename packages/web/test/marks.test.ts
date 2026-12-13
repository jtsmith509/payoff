import { describe, expect, it } from 'vitest';
import { contractDue, markDetail } from '../src/marks';

describe('contractDue (the Office rule: a deal running out within four weeks)', () => {
  it('is due inside the four weeks ahead, not after them or this week', () => {
    expect(contractDue(45, 41)).toBe(true);
    expect(contractDue(46, 41)).toBe(false);
    expect(contractDue(41, 41)).toBe(false);
  });
  it('never marks a wrestler who has left (the final review: a departed wrestler\'s file showed W45)', () => {
    expect(contractDue(45, 41, 'departed')).toBe(false);
    expect(contractDue(45, 41, 'released')).toBe(false);
    expect(contractDue(45, 41, 'active')).toBe(true);
    expect(contractDue(45, 41, 'suspended')).toBe(true);
  });
});

describe('markDetail (the six marks, UI polish §7)', () => {
  it('words each kind', () => {
    expect(markDetail('booked')).toEqual({ word: 'Booked', detail: 'booked on a card this week' });
    // The word stays short (the running order's row has room for it beside Change); the winner is in the detail.
    expect(markDetail('locked', { winner: 'Ray Bell' })).toEqual({ word: 'Locked', detail: 'locked in: Ray Bell wins' });
    expect(markDetail('locked')).toEqual({ word: 'Locked', detail: 'locked in' });
    expect(markDetail('winner')).toEqual({ word: 'Winner', detail: 'won the bout' });
    expect(markDetail('contract', { week: 45 })).toEqual({ word: 'W45', detail: 'deal runs out in week 45' });
    expect(markDetail('sides', { side: 'face' })).toEqual({ word: 'Two faces', detail: 'both work as faces' });
    expect(markDetail('sides', { side: 'heel' })).toEqual({ word: 'Two heels', detail: 'both work as heels' });
    expect(markDetail('due', { count: 2 })).toEqual({ word: '2', detail: '2 to answer this week' });
    expect(markDetail('due', { count: 1 })).toEqual({ word: '1', detail: '1 to answer this week' });
    expect(markDetail('due')).toEqual({ word: 'Due', detail: 'to answer this week' });
  });
});

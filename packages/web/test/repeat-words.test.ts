/** The rotate loop's words (I410): what the page says about a pairing that met last week, one that didn't, and a feud short of its matches. */
import { describe, expect, it } from 'vitest';
import { MEETINGS_KEPT } from '@payoff/engine';
import { freshNote, matchesShort, repeatNote, repeatResultLine, withRepeat } from '../src/repeat-words';

describe('repeatNote', () => {
  it('says how many weeks in a row, and the cost as a figure', () => {
    expect(repeatNote(1, 0.9, true)).toBe('Met last week · −10%');
    expect(repeatNote(2, 0.8, true)).toBe('Met two weeks running · −20%');
    expect(repeatNote(3, 0.7, true)).toBe('Met three or more weeks running · −30%');
    expect(repeatNote(1, 0.95, true)).toBe('Met last week · −5%');
  });
  it('says "or more" at three, since a pair\'s record keeps only its last three meetings', () => {
    expect(repeatNote(MEETINGS_KEPT, 0.88, true)).toBe('Met three or more weeks running · −12%');
    expect(MEETINGS_KEPT).toBe(3);
  });
  it('keeps the figure off Hard', () => {
    expect(repeatNote(1, 0.9, false)).toBe('Met last week');
    expect(repeatNote(3, 0.7, false)).toBe('Met three or more weeks running');
  });
});

describe('the other lines', () => {
  it('names a fresh match\'s lift, in words only on Hard', () => {
    expect(freshNote(1.1, true)).toBe('Fresh match · +10%');
    expect(freshNote(1.08, true)).toBe('Fresh match · +8%');
    expect(freshNote(1.1, false)).toBe('Fresh match');
  });
  it('explains a result', () => {
    expect(repeatResultLine()).toBe('The crowd saw them last week too.');
  });
  it('adds the line to a featured bout\'s reason, or stands alone, and leaves the undercard be', () => {
    expect(withRepeat(null, 'main', true)).toBe('The crowd saw them last week too.');
    expect(withRepeat('Under the booker\'s read.', 'semi', true)).toBe('Under the booker\'s read. The crowd saw them last week too.');
    expect(withRepeat('Under the booker\'s read.', 'main', false)).toBe('Under the booker\'s read.');
    expect(withRepeat(null, 'opener', true)).toBeNull();
  });
  it('says what a feud still needs before its blowoff', () => {
    expect(matchesShort(0)).toBeNull();
    expect(matchesShort(1)).toBe('needs one more weeknight match');
    expect(matchesShort(2)).toBe('needs two more weeknight matches');
  });
});

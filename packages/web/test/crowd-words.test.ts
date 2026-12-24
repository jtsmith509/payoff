import { describe, expect, it } from 'vitest';
import { crowdWords, latelyCause } from '../src/crowd-words';

describe('heavy bookings from before the player arrived (I488)', () => {
  const line = 'Lone Pine went quiet for The Phantom Terror after four weeks of heavy bookings.';
  it('says the town had seen plenty before you took over, for the first four weeks', () => {
    for (const week of [40, 41, 42, 43]) {
      expect(crowdWords(line, week, 40)).toBe('Lone Pine went quiet for The Phantom Terror. The town had seen plenty of that act before you took over.');
    }
    expect(crowdWords(line, 44, 40)).toBe(line);
    expect(crowdWords(line, 5, 1)).toBe(line);
  });
  it('speaks for every town that shares the line', () => {
    expect(crowdWords(line + ' So did Fairview and Millbrook.', 1, 1))
      .toBe('Lone Pine went quiet for The Phantom Terror. So did Fairview and Millbrook. They’d seen plenty of that act before you took over.');
  });
  it('speaks for the crowds when the line names no town', () => {
    expect(crowdWords('The Phantom Terror moved down in Drawing Power after four weeks of heavy bookings.', 2, 1))
      .toBe('The Phantom Terror moved down in Drawing Power. The crowds had seen plenty of that act before you took over.');
  });
  it('leaves every other reason alone', () => {
    const wins = 'Fairview cheered The Cougar after 6 straight wins.';
    expect(crowdWords(wins, 1, 1)).toBe(wins);
  });
  it('gives the Talent File the same reason', () => {
    expect(latelyCause('stale', 1, 1)).toBe('a heavy schedule before you took over');
    expect(latelyCause('stale', 4, 1)).toBe('a heavy schedule before you took over');
    expect(latelyCause('stale', 5, 1)).toBe('four weeks of heavy bookings');
    expect(latelyCause('wins', 1, 1)).toBe('a winning streak');
    expect(latelyCause('upset', 1, 1, 'The Cougar')).toBe('the upset of The Cougar');
    expect(latelyCause('upset', 1, 1)).toBe('an upset');
    expect(latelyCause('luck', 1, 1)).toBe('');
  });
});

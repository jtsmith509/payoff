import { describe, expect, it } from 'vitest';
import { plainName } from '../src/plain-name';

describe('plainName', () => {
  it('drops a nickname\'s straight quotes', () => {
    expect(plainName('"Sunny" Sam Hale')).toBe('Sunny Sam Hale');
  });
  it('drops every nickname\'s quotes in a quoted line', () => {
    expect(plainName('Put "Sunny" Sam Hale and "Red" Gil Boyle on: keep the main event for the house.'))
      .toBe('Put Sunny Sam Hale and Red Gil Boyle on: keep the main event for the house.');
  });
  it('leaves a name without a nickname alone', () => {
    expect(plainName('The Weasel')).toBe('The Weasel');
  });
});

import { describe, expect, it } from 'vitest';
import { averages, changeText, readingText } from '../src/roster-history';

const pyotr = { star: 668, ring: 57, talk: 83, look: 56, age: 38 };
const jake = { star: 644, ring: 61, talk: 52, look: 56, age: 31 };
describe('Draft and Office readings', () => {
  it('averages the figures on the two lines in territory 19688, regardless of order', () => {
    const a = averages([pyotr, jake], 'easy');
    expect(a).toEqual({ count: 2, star: 656, ring: 59, talk: 67.5, look: 56, age: 34.5 });
    expect(averages([jake, pyotr], 'easy')).toEqual(a);
    expect(readingText(a, 'talk', 'easy')).toBe('67.5');
    expect(changeText(a, averages([jake], 'easy'), 'star', 'easy')).toBe('−12');
  });
  it('leaves an empty selection and an unknown age blank', () => {
    const empty = averages([], 'standard');
    expect(readingText(empty, 'ring', 'standard')).toBe('—');
    expect(changeText(empty, empty, 'age', 'easy')).toBe('—');
    expect(averages([{ ...jake, age: null }, pyotr], 'easy').age).toBeNull();
  });
  it.each(['standard', 'hard'] as const)('uses only the visible bands on %s', level => {
    const a = averages([pyotr, jake], level);
    expect(a).toEqual(averages([{ ...pyotr, ring: 54 }, { ...jake, ring: 66 }], level));
    expect(readingText(a, 'ring', level)).toBe('B−');
    expect(readingText(a, 'star', level)).toBe('656');
    expect(changeText(a, averages([pyotr], level), 'ring', level)).toBe('↓');
  });
});

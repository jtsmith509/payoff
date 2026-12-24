/** The opening letter, once put away, stays away for that career (I473). */
import { describe, expect, it } from 'vitest';
import { putAway, wasPutAway, type Shelf } from '../src/opening-letter';

const shelf = (start: string | null = null): Shelf & { at: string | null } => ({ at: start, getItem() { return this.at; }, setItem(_k, v) { this.at = v; } });
const id = (n: number) => n.toString(16).padStart(32, '0');

describe('the opening letter', () => {
  it('stays away for the career it was put away in, and only that one', () => {
    const s = shelf();
    expect(wasPutAway(id(1), s)).toBe(false);
    putAway(id(1), s); putAway(id(1), s);
    expect(wasPutAway(id(1), s)).toBe(true);
    expect(wasPutAway(id(2), s)).toBe(false);
    expect(s.at).toBe(id(1));
  });
  it('remembers the last twenty careers', () => {
    const s = shelf();
    for (let n = 1; n <= 25; n++) putAway(id(n), s);
    expect([5, 6, 25].map((n) => wasPutAway(id(n), s))).toEqual([false, true, true]);
  });
  it('shows the letter when the browser keeps nothing, or keeps something else', () => {
    const full: Shelf = { getItem: () => { throw new Error('off'); }, setItem: () => { throw new Error('full'); } };
    expect(() => putAway(id(1), full)).not.toThrow();
    expect(wasPutAway(id(1), full)).toBe(false);
    expect(wasPutAway(id(1), shelf('nonsense'))).toBe(false);
    expect(wasPutAway(undefined, shelf())).toBe(false);
  });
});

import { describe, expect, it } from 'vitest';
import { draftRow, draftSides } from '../src/draft-controls';

describe('Draft keyboard and footer', () => {
  it('enters from the heading at either end and stops there', () => {
    expect(draftRow('ArrowDown', null, 4)).toBe(0);
    expect(draftRow('ArrowUp', null, 4)).toBe(3);
    expect(draftRow('ArrowUp', 0, 4)).toBe(0);
    expect(draftRow('ArrowDown', 3, 4)).toBe(3);
    expect(draftRow('Home', 2, 4)).toBe(0);
    expect(draftRow('End', 1, 4)).toBe(3);
    expect(draftRow('ArrowDown', 1, 4)).toBe(2);
    expect(draftRow('ArrowUp', 1, 4)).toBe(0);
  });

  it('leaves selection and tabbing to native controls', () => {
    for (const key of [' ', 'Tab', 'Enter']) expect(draftRow(key, 1, 4)).toBeNull();
    expect(draftRow('End', null, 0)).toBeNull();
  });

  it('counts both sides even in a small or cleared draft', () => {
    expect(draftSides([])).toEqual({ faces: 0, heels: 0 });
    expect(draftSides(['heel', 'face'])).toEqual({ faces: 1, heels: 1 });
    expect(draftSides(['heel', 'face', 'heel'])).toEqual({ faces: 1, heels: 2 });
  });
});

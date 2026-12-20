import { describe, expect, it } from 'vitest';
import { draftRow, draftScroll, draftSides } from '../src/draft-controls';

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

describe('Draft focus above the live totals', () => {
  it('clears a partially covered row, rounding outwards and leaving a visible row still', () => {
    const pick = { top: 359, bottom: 377 };
    expect(draftScroll({ top: 340, bottom: 404.5 }, pick, 404)).toBe(1);
    expect(draftScroll({ top: 340, bottom: 404 }, pick, 404)).toBe(0);
    expect(draftScroll({ top: -3.2, bottom: 64 }, { top: 12, bottom: 30 }, 404)).toBe(-4);
  });

  it('keeps the actual control reachable when the row is taller than the space left', () => {
    const row = { top: -10, bottom: 186 };
    expect(draftScroll(row, { top: 10, bottom: 54 }, 140)).toBe(0);
    expect(draftScroll(row, { top: 122, bottom: 166 }, 140)).toBe(26);
  });
});

import { describe, expect, it } from 'vitest';
import { strayPress, STRAY_TAP_MS, type BarPress } from '../src/tapguard';

const review: BarPress = { at: 1000, x: 141, y: 818, touch: true, id: 'confirm-owner' };
const run = (over: Partial<BarPress> = {}): BarPress => ({ at: 1250, x: 141, y: 818, touch: true, id: 'run-booker', ...over });

describe('a stray second press on the action bar (the mobile playtest, High 01)', () => {
  it('ignores a quick second tap in the same place that lands on a different button', () => {
    expect(strayPress(review, run(), 1)).toBe(true);
  });
  it('lets a tap through once the moment has passed', () => {
    expect(strayPress(review, run({ at: review.at + STRAY_TAP_MS + 1 }), 1)).toBe(false);
  });
  it('lets a quick tap through somewhere else on the bar', () => {
    expect(strayPress(review, run({ x: 300 }), 1)).toBe(false);
  });
  it('lets a repeat press on the same button through', () => {
    expect(strayPress(review, run({ id: 'confirm-owner' }), 1)).toBe(false);
  });
  it('leaves quick mouse clicks alone unless they are a double-click', () => {
    const mouse = { ...review, touch: false };
    expect(strayPress(mouse, run({ touch: false }), 1)).toBe(false);
    expect(strayPress(mouse, run({ touch: false }), 2)).toBe(true);
  });
  it('lets a keyboard or assistive press through (no pointer, so no click count)', () => {
    expect(strayPress(review, run(), 0)).toBe(false);
  });
  it('lets the first press through', () => {
    expect(strayPress(null, run(), 1)).toBe(false);
  });
});

import { describe, expect, it } from 'vitest';
import { faceLine, faceProgress, markPct, knownTier, pctUnder } from '../src/face-goal';

const away = ['a', 'b', 'c', 'd'];
const name = (id: string) => (id === 'x' ? 'Sid Tully' : id === 'y' ? 'Bob Zane' : id);
const town = (id: string) => id.toUpperCase();

describe('markPct', () => {
  it('rounds as usual away from the mark, never up to it from under', () => {
    expect(markPct(0.2499, 0.45)).toBe('25%');
    expect(markPct(0.4499, 0.45)).toBe('under 45%');
    expect(markPct(0.45, 0.45)).toBe('45%');
    expect(markPct(0.5, 0.45)).toBe('50%');
    expect(markPct(0.42, 0.45)).toBe('42%');
  });
});

describe('faceProgress and faceLine', () => {
  it('home over the mark does not count', () => {
    expect(faceProgress({ x: { home: 0.9, a: 0.5, b: 0.5 } }, away, 0.45).towns).toEqual(['a', 'b']);
  });
  it('two wrestlers covering three towns together do not meet it', () => {
    const p = faceProgress({ x: { a: 0.5, b: 0.5 }, y: { c: 0.5 } }, away, 0.45);
    expect(p.id).toBe('x');
    expect(p.towns).toHaveLength(2);
    expect(faceLine(p, 3, 0.45, name, town)).toContain('2 of 3 towns');
  });
  it('one wrestler with three lists them', () => {
    const p = faceProgress({ x: { a: 0.45, b: 0.5, c: 0.6, d: 0.1 } }, away, 0.45);
    expect(p.towns).toHaveLength(3);
    expect(faceLine(p, 3, 0.45, name, town)).toBe('Sid Tully · 3 of 3 towns: A, B and C.');
  });
  it('names the closest town under the mark', () => {
    const p = faceProgress({ x: { a: 0.5, b: 0.5, c: 0.42, d: 0.3 } }, away, 0.45);
    expect(p.closest).toEqual({ town: 'c', v: 0.42 });
    expect(faceLine(p, 3, 0.45, name, town)).toBe('Sid Tully · 2 of 3 towns. C is closest at 42%.');
  });
  it('nobody at the mark', () => {
    expect(faceLine(faceProgress({}, away, 0.45), 3, 0.45, name, town)).toBe('No wrestler reached 45% in an away town.');
    const p = faceProgress({ x: { a: 0.4499, b: 0.2 } }, away, 0.45);
    expect(faceLine(p, 3, 0.45, name, town)).toContain('closest at under 45%');
    expect(faceLine(p, 3, 0.45, name, town)).toMatch(/^No wrestler reached 45% in an away town\./);
  });
  it('on Hard, no figure: the closest town goes unsaid', () => {
    const p = faceProgress({ x: { a: 0.5, b: 0.5, c: 0.42 } }, away, 0.45);
    expect(faceLine(p, 3, 0.45, name, town, false)).toBe('Sid Tully · 2 of 3 towns.');
    expect(faceLine(faceProgress({ x: { a: 0.3 } }, away, 0.45), 3, 0.45, name, town, false)).toBe('No wrestler reached 45% in an away town.');
  });
  it('with no one at the mark, closest names the single highest away town of any wrestler', () => {
    const p = faceProgress({ x: { a: 0.31, b: 0.3, c: 0.3 }, y: { d: 0.44 } }, away, 0.45);
    expect(faceLine(p, 3, 0.45, name, town)).toBe('No wrestler reached 45% in an away town. Bob Zane comes closest at 44%, in D.');
  });
});

describe('tier words and percents (Version 227)', () => {
  it('names the tier from the percent it shows', () => {
    expect(knownTier(0.2499)).toBe('known'); // shown as 25%
    expect(knownTier(0.2449)).toBe('a familiar face');
    expect(knownTier(0.4951)).toBe('well known');
  });
  it('never rounds onto any target from under it', () => {
    expect(pctUnder(0.296, 0.30, 0.45)).toBe('under 30%');
    expect(pctUnder(0.446, 0.30, 0.45)).toBe('under 45%');
    expect(pctUnder(0.30, 0.30, 0.45)).toBe('30%');
    expect(pctUnder(0.2, 0.30, 0.45)).toBe('20%');
  });
});

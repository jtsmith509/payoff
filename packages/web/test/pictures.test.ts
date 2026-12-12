import { describe, expect, it } from 'vitest';
import { barWidths, plotScale, stripGeometry, stripLabel } from '../src/pictures';

describe('the house-fill strip (UI polish §4)', () => {
  it('draws an actual fill as its share of the house', () => {
    expect(stripGeometry(2000, 1620, null)).toEqual({ fill: 0.81, lo: null, hi: null, open: false });
  });
  it('draws a forecast as a bracket from its low to its high share', () => {
    expect(stripGeometry(2000, null, [1400, 1800])).toEqual({ fill: null, lo: 0.7, hi: 0.9, open: false });
  });
  it('runs a bracket that reaches the house to the end, drawn open', () => {
    const g = stripGeometry(2000, null, [1800, 2600]);
    expect(g.hi).toBe(1);
    expect(g.open).toBe(true);
  });
  it('clamps a bracket below zero to the start', () => {
    expect(stripGeometry(2000, null, [-50, 300]).lo).toBe(0);
  });
  it('draws nothing for a hall with no seats rather than dividing by zero', () => {
    expect(stripGeometry(0, 10, null).fill).toBe(0);
  });
  it('labels the paid house, the seats and the share', () => {
    expect(stripLabel(1620, 2000)).toBe('1,620 of 2,000 · 81%');
  });
});

describe('plotScale', () => {
  it('tops the scale at the highest high, rounded up to the next half star, and marks the columns over the room', () => {
    const s = plotScale([{ min: 12, lo: 2, hi: 2.6, mid: 2.3 }, { min: 15, lo: 2.2, hi: 3.1, mid: 2.6 }], (m) => m > 14);
    expect(s.yMax).toBe(3.5);
    expect(s.cols[0]!.over).toBe(false);
    expect(s.cols[1]!.over).toBe(true);
  });
  it('marks every column when every length is over', () => {
    expect(plotScale([{ min: 10, lo: 1, hi: 2, mid: null }, { min: 20, lo: 1, hi: 2, mid: null }], () => true).cols.every((c) => c.over)).toBe(true);
  });
  it('is at least one star tall, even with no columns', () => {
    expect(plotScale([], () => false).yMax).toBe(1);
    expect(plotScale([{ min: 5, lo: 0.2, hi: 0.4, mid: null }], () => false).yMax).toBe(1);
  });
});

describe('barWidths', () => {
  it('gives each value as a share of the largest', () => {
    expect(barWidths([1, 0.5, 0.2, 0])).toEqual([1, 0.5, 0.2, 0]);
    const w = barWidths([0.4, 0.9]);
    expect(w[0]).toBeCloseTo(0.4444, 3);
    expect(w[1]).toBe(1);
  });
  it('is all zero when every value is zero', () => {
    expect(barWidths([0, 0])).toEqual([0, 0]);
  });
});

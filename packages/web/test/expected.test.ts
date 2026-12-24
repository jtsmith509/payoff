import { describe, expect, it } from 'vitest';
import { againstForecast, heatNote, powerNote, weekVerdict, type BoutRead } from '../src/expected';

const f = { low: 2.7, mid: 3.1, high: 3.55 };

describe('a match beside its forecast', () => {
  it('uses the range the booking page printed', () => {
    expect(againstForecast(f, [3.25])).toEqual({ low: 2.75, high: 3.5, got: 3.25, landed: 'in', off: 0 });
  });
  it('averages the nights to the quarter star, as the card prints it', () => {
    expect(againstForecast(f, [3, 3.5, 3.5, 4])?.got).toBe(3.5);
    expect(againstForecast(f, [3.5, 4, 4, 4])).toMatchObject({ got: 4, landed: 'above', off: 0.5 });
  });
  it('counts either end as expected, and says how far outside a miss fell', () => {
    expect(againstForecast(f, [3.5])?.landed).toBe('in');
    expect(againstForecast(f, [2.75])?.landed).toBe('in');
    expect(againstForecast(f, [2])).toMatchObject({ landed: 'below', off: -0.75 });
  });
  it('reads the narrower range Easy prints', () => {
    expect(againstForecast(f, [3.5], 0.5)).toMatchObject({ low: 3, high: 3.25, landed: 'above', off: 0.25 });
  });
  it('has nothing to say about an unrated match', () => {
    expect(againstForecast(f, [])).toBeNull();
  });
});

const row = (label: string, off: number): BoutRead => ({ label, low: 3, high: 3.5, got: 3.25 + off, landed: off > 0 ? 'above' : off < 0 ? 'below' : 'in', off });

describe('the week against the plan', () => {
  const line = (...offs: number[]) => weekVerdict(offs.map((off, i) => row(`M${i}`, off)))?.line;
  it('counts the matches that came out as expected, did better or fell short', () => {
    expect(line(0, 0, 0, 0, 0, 0)).toBe('All six matches came out as expected.');
    expect(line(0, 0, 0, 0, 0.25, 0)).toBe('Five of six matches came out as expected and one did better.');
    expect(line(0, 0, -0.5)).toBe('Two of three matches came out as expected and one fell short.');
    expect(line(0, 0, 0.25, 0.5, -0.5, 0)).toBe('Three of six matches came out as expected, two did better and one fell short.');
    expect(line(0, 0)).toBe('Both matches came out as expected.');
  });
  it('says so when none came out as expected', () => {
    expect(line(0.5, 0.25, 0.25)).toBe('All three matches did better than expected.');
    expect(line(-0.5, -0.25)).toBe('Both matches fell short of what was expected.');
    expect(line(0.5, -0.25, 0.25)).toBe('Two of three matches did better than expected and one fell short.');
  });
  it('speaks of one match alone', () => {
    expect([line(0), line(0.25), line(-0.25)]).toEqual(['The match came out as expected.', 'The match did better than expected.', 'The match fell short of what was expected.']);
  });
  it('counts how many beat it and fell short, so one alone is never called the most', () => {
    expect(weekVerdict([row('A vs B', 0.25), row('C vs D', -0.5), row('E vs F', 0.75)])).toMatchObject({ above: 2, below: 1 });
  });
  it('names the biggest surprise and the biggest disappointment only when a match left its range', () => {
    const v = weekVerdict([row('A vs B', 0.25), row('C vs D', -0.5), row('E vs F', 0.75), row('G vs H', -0.25)])!;
    expect(v.best?.label).toBe('E vs F');
    expect(v.worst?.label).toBe('C vs D');
    const calm = weekVerdict([row('A vs B', 0), row('C vs D', 0)])!;
    expect([calm.best, calm.worst]).toEqual([null, null]);
  });
  it('says nothing with nothing to compare', () => {
    expect(weekVerdict([])).toBeNull();
  });
});

describe('heat beside its forecast', () => {
  it('speaks only when the heat landed somewhere else', () => {
    expect(heatNote(1.14, 1.15)).toBe('as expected');
    expect(heatNote(1.25, 1.31)).toBe('expected 1.25');
    // By the figures printed: 1.20 beside 1.25 is as expected.
    expect(heatNote(1.196, 1.2546)).toBe('as expected');
    expect(heatNote(1.31, 1.25)).toBe('expected 1.31');
    expect(heatNote(undefined, 1.25)).toBeNull();
  });
});

describe('Drawing Power beside its forecast', () => {
  it('speaks only when the matches surprised everybody', () => {
    expect(powerNote(78, 110)).toBeNull();
    expect(powerNote(8, 14)).toBeNull();
    expect(powerNote(-4, 0)).toBeNull();
  });
  it('gives what the booking page promised', () => {
    expect(powerNote(27, 49)).toBe('Expected +27 in the ring');
    expect(powerNote(38.8, -35)).toBe('Expected +39 in the ring');
    expect(powerNote(-5.6, -53)).toBe('Expected −6 in the ring');
    expect(powerNote(0.3, 45)).toBe('No change expected');
  });
  it('has nothing to say without a forecast', () => {
    expect(powerNote(undefined, 12)).toBeNull();
    expect(powerNote(12, undefined)).toBeNull();
  });
});

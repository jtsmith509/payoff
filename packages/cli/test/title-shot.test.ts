import { expect, it } from 'vitest';
import { opening, play, record, seats, summarize } from '../src/title-shot';

it('uses eight completed weeks, splitting draws and counting official DQ decisions', () => {
  const results = [1, 0, 0.5, 1, 1, 0].map((points, i) => ({ week: [1, 2, 5, 9, 9, 10][i]!, points }));
  expect(record(results, 10)).toEqual({ games: 4, wins: 2, score: 0.625, streak: true });
  expect(record(results, 11).streak).toBe(false);
  expect(record([], 10).streak).toBe(false);
});

it('rounds admissions once and respects capacity', () => {
  expect(seats(105, 10, 120)).toBe(116);
  expect(seats(105, 10, 110)).toBe(110);
  expect(seats(105, 0, 110)).toBe(105);
});

it('runs a real qualifier before a defense and never lends a bonus to a vacancy', () => {
  const w = opening(3);
  const p = play(w, 'playoff', 32);
  expect(p.qualifiers).toBeGreaterThan(0);
  expect(p.shots).toBeGreaterThan(0);
  expect(p.shots).toBeLessThanOrEqual(p.qualifiers);
  expect(play(w, 10, 8)).toMatchObject({ extra: 0, shots: 0 });
  expect({ ...play(w, 'today', 32), plan: 'apart8' }).toEqual(play(w, 'apart8', 32));
  expect(w.week).toBe(0);
});

it('pairs price experiments with zero lift and separation with today within seed', () => {
  const start = opening(4);
  const row = play(start, 'today', 8);
  const rows = [row, { ...row, plan: 0 as const, gate: row.gate - 50 },
    { ...row, plan: 3 as const, gate: row.gate + 75 }, { ...row, plan: 'apart4' as const, gate: row.gate - 75 }];
  const out = summarize([rows]);
  expect(out[2]?.deltaGate.mean).toBe(125);
  expect(out[3]?.deltaGate.mean).toBe(-75);
});

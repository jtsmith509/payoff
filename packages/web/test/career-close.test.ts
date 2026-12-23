import { describe, expect, it } from 'vitest';
import { closeLines } from '../src/career-close';
import type { Win } from '../src/wins';
import type { YearReview } from '../src/year';

const review = (year: number, over: Partial<YearReview> = {}): YearReview => ({
  year, weeks: 52, first: (year - 1) * 52 + 1, last: year * 52, cashStart: 0, cashEnd: 1_234_500 * year, gate: 0, best: null, crowd: null,
  classic: { week: year * 52 - 2, town: 'Port Quinlan', attendance: 4200, capacity: 5000, main: { week: year * 52 - 2, a: 'Rex Tanner', b: 'Mick Doyle', winner: 'Rex Tanner', finish: 'clean', official: 3.5, blowoff: true } },
  blowoffs: 0, apart: 0, plans: [], folded: false, profit: null, prestige: null, ...over,
});
const eight = Array.from({ length: 8 }, (_, i) => review(i + 1));

describe('closeLines', () => {
  it('a finished promotion: its name, January 1, 1960 and a line for each of eight years', () => {
    const c = closeLines({ name: 'Port Quinlan Wrestling', reviews: eight, winsSince: [] });
    expect(c.title).toBe('Port Quinlan Wrestling');
    expect(c.dateLine).toBe('January 1, 1960');
    expect(c.years).toHaveLength(8);
    expect(c.years[0]).toMatch(/^1952 · cash \$12,345 · the Classic: Rex Tanner vs Mick Doyle · 4,200 of 5,000 · champion none$/);
    expect(c.years[7]).toMatch(/^1959 · /);
  });
  it('names the champion when the review has one, and says so when the Classic was not held', () => {
    const c = closeLines({ name: 'X', winsSince: [], reviews: [
      review(1, { title: { name: 'Heavyweight Championship', holder: 'Rex Tanner', since: 30, changes: 1, prestige: 40 } }),
      review(2, { classic: null }),
    ] });
    expect(c.years[0]).toMatch(/ · champion Rex Tanner$/);
    expect(c.years[1]).toBe('1953 · cash $24,690 · the Classic: not held · champion none');
  });
  it('a negative cash line uses the true minus sign', () => {
    const c = closeLines({ name: 'X', winsSince: [], reviews: [review(1, { cashEnd: -250_000 })] });
    expect(c.years[0]).toMatch(/^1952 · cash −\$2,500 · /);
    expect(c.years[0]).not.toContain('-');
  });
  it('a fold: the title carries the civil month of the fold week, years run to the last closed year', () => {
    const c = closeLines({ name: 'Port Quinlan Wrestling', reviews: [review(1)], folded: { week: 70 }, winsSince: [] });
    expect(c.title).toBe('Port Quinlan Wrestling closed its doors in May 1953');
    expect(c.years).toHaveLength(1);
    expect(c.dateLine).toBe('May 2, 1953');
  });
  it('earned: one line for each win since the promotion began; none when empty', () => {
    const win: Win = { story: 'first-champion', at: new Date(2026, 11, 17).getTime(), difficulty: 'standard', rulesVersion: 'x' };
    expect(closeLines({ name: 'X', reviews: eight, winsSince: [] }).earned).toEqual([]);
    const e = closeLines({ name: 'X', reviews: eight, winsSince: [win], difficultyName: () => 'Veteran level' }).earned;
    expect(e).toEqual(['The First Champion · won Dec. 17, 2026, Veteran level']);
  });
  it('no line says his, her or him', () => {
    const win: Win = { story: 'road', at: 1, difficulty: 'hard', rulesVersion: 'x' };
    const c = closeLines({ name: 'X', reviews: eight, winsSince: [win] });
    expect([c.title, c.dateLine, ...c.years, ...c.earned].join('\n')).not.toMatch(/\b(his|her|him|himself|herself)\b/i);
  });
});

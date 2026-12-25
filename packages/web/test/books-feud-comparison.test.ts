import { describe, expect, it } from 'vitest';
import { feudGrade } from '@payoff/engine';
import { booksComparison, feudComparison } from '../src/then-now';
import type { WeekReport } from '../src/report';

const week = (week: number, cashAfter: number, paid: number, gate: number) => ({
  week, cashAfter, nights: [{ attendance: paid, gate, matches: [] }],
}) as unknown as WeekReport;

describe('Weeks in the Books', () => {
  const opening = [1, 2, 3, 4].map(i => week(i, i * 10000, i * 100, i * 25000));
  opening[3]!.nights.push({ kind: 'monthly', attendance: 500, gate: 50050 } as WeekReport['nights'][number]);
  const current = [17, 18, 19, 20].map(i => week(i, -1550, 400, 25050));
  it('takes closing cash and averages complete weekly totals, including Saturday, before comparing printed figures', () => {
    expect(booksComparison([...opening, ...current], 1)?.rows).toMatchObject([
      { label: 'Opening · Weeks 1–4, 1952', cells: ['$400', '$750', '375'] },
      { label: 'Current · Weeks 17–20, 1952', cells: ['−$16', '$251', '400'] },
      { label: 'Change', cells: ['−$416', '−$499', '+25'] },
    ]);
  });
  it('prints crowds as whole people, thousands and all (I522)', () => {
    const busy = [1, 2, 3, 4, 17, 18, 19, 20].map(i => week(i, 0, i < 5 ? 6984 : 7204 + i % 2, 0));
    expect(booksComparison(busy, 1)?.rows.map(r => r.cells.at(-1))).toEqual(['6,984', '7,205', '+221']);
  });
  it('lines up the same four weeks a year ago, even across New Year', () => {
    const all = Array.from({ length: 106 }, (_, i) => week(i + 1, 100 * (i + 1), 100 + i, 1000 * i));
    expect(booksComparison(all, 1)?.rows).toMatchObject([
      { label: 'Last year · Weeks 51–52, 1952 and 1–2, 1953', cells: ['$54', '$515', '152'] },
      { label: 'Current · Weeks 51–52, 1953 and 1–2, 1954', cells: ['$106', '$1,035', '204'] },
      { cells: ['+$52', '+$520', '+52'] },
    ]);
    expect(booksComparison(all.slice(0, 55), 1)?.rows[0]?.label).toContain('Opening');
    expect(booksComparison(all.slice(0, 56), 1)?.rows[0]?.label).toBe('Last year · Weeks 1–4, 1952');
  });
  it('keeps a short run or missing opening honest and never bridges a hole', () => {
    expect(booksComparison([], 1)).toBeNull();
    expect(booksComparison(opening, 1)?.rows).toHaveLength(1);
    expect(booksComparison(current, 1)?.rows).toHaveLength(1);
    expect(booksComparison([...opening, ...current.slice(1)], 1)?.rows).toMatchObject([
      { label: 'Current · Weeks 18–20, 1952' },
    ]);
    expect(booksComparison(opening.slice(0, 1), 1)?.rows).toMatchObject([{ label: 'Current · Week 1, 1952' }]);
  });
});

describe('Matches in one running feud', () => {
  const night = (attendance: number, critic: number | null, heat?: number, ids = ['b', 'a']) => ({
    attendance, matches: [{ a: 'B', b: 'A', ids, critic, weekly: heat ? { heat: [1, heat] } : undefined }],
  });
  const first = { week: 8, nights: [night(200, 2.5), night(300, 3, 1.123), night(800, 5, 2, ['b', 'c'])] };
  const last = { week: 10, nights: [night(210, 1, undefined, ['a', 'b']), night(191, 2.25, 1.986)] };
  const compare = (weeks: unknown[], hard = false) =>
    feudComparison(weeks as WeekReport[], 8, 'a|b', 'A|B', hard);
  it('excludes an earlier feud and another pair, reads week-end heat even on early nights, and subtracts rounded averages', () => {
    const old = { ...last, week: 7 };
    expect(compare([old, first, last])?.rows).toMatchObject([
      { label: 'First two', cells: ['1.12', '250', '2.75★'] },
      { label: 'Last two', cells: ['1.99', '201', '1.63★'] },
      { label: 'Change', cells: ['+0.87', '−49', '−1.12★'] },
    ]);
  });
  it('uses the first and latest of three and never invents a second match', () => {
    const one = { week: 8, nights: [night(150, 4, 1.32)] };
    expect(compare([])).toBeNull();
    expect(compare([one])?.rows).toMatchObject([{ label: 'First match', cells: ['1.32', '150', '4.00★'] }]);
    expect(compare([one, last])?.rows).toMatchObject([
      { label: 'First match', cells: ['1.32', '150', '4.00★'] },
      { label: 'Latest', cells: ['1.99', '191', '2.25★'] },
      { cells: ['+0.67', '+41', '−1.75★'] },
    ]);
  });
  it('uses billed names only without IDs and omits missing estimates and unrated comparisons', () => {
    const older = { week: 8, nights: [{ attendance: 42, matches: [{ a: 'B', b: 'A', critic: null }] }] };
    expect(compare([older, { week: 9, nights: [night(80, 3)] }])?.rows.map(r => r.cells))
      .toEqual([['42', '—'], ['80', '3.00★'], ['+38', '—']]);
    expect(compare([older], true)).toBeNull();
  });
  it('on Champion shows the public stars and heat grades only, with no change inside a grade', () => {
    const grade = feudGrade(1.123).replace('-', '−');
    expect(compare([first], true)?.rows.map(r => r.cells)).toEqual([
      [grade, '2.50★'], [grade, '3.00★'], ['=', '+0.50★'],
    ]);
  });
});

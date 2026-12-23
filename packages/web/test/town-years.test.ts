import { describe, expect, it } from 'vitest';
import { recordTowns, townBooksOf, turnsNow, yearLine, yearMovers, type TownBooks, type TownYear } from '../src/town-years';

const taste = { show: 'loop' as const, score: { style: 0, side: 0, names: 0, story: 0, talk: 0 }, love: 0, hate: 0, points: 0 };
/** A played week with no nights in it, for what doesn't need them. */
const wk = (n: number) => ({ week: n, nights: [] });
const week = (townId: string, popularityBefore: number, popularityAfter = popularityBefore + 1) => ({ townId, popularityBefore, popularityAfter, taste });

describe('a town\'s record (I418)', () => {
  it('remembers how each town felt at the start of the last eight weeks, oldest first', () => {
    let books = recordTowns(undefined, [week('T-A', 50), week('T-B', 40)], wk(1));
    expect([books['T-A']!.recent, books['T-B']!.recent]).toEqual([[50], [40]]);
    for (let k = 1; k <= 9; k++) books = recordTowns(books, [week('T-A', 50 + k)], wk(1 + k));
    expect(books['T-A']!.recent).toEqual([52, 53, 54, 55, 56, 57, 58, 59]);
    expect(books['T-B']!.recent).toEqual([40]);
  });

  it('reads back what it wrote and drops a damaged record', () => {
    const books = recordTowns(undefined, [week('T-A', 50.25), week('T-B', 64, 66)], wk(3));
    expect(townBooksOf(JSON.parse(JSON.stringify(books)))).toEqual(books);
    for (const x of [undefined, null, 'x', [], { 'T-A': null }, { 'T-A': { recent: 'x' } }, { 'T-A': { recent: [50, null] } }, { 'T-A': { recent: [50], said: 'x' } }, { 'T-A': { recent: [50], said: { hot: 'x' } } },
      { 'T-A': { recent: [50] } }, { 'T-A': { recent: [50], years: [{ year: 1 }] } }, { 'T-A': { ...books['T-A'], years: [{ ...books['T-A']!.years[0], best: [3] }] } }]) expect(townBooksOf(x)).toBeNull();
  });

  it('tells of a town turning once each way in half a year', () => {
    const up = [week('T-B', 64, 65.5)], down = [week('T-B', 35.2, 34)];
    expect(turnsNow(undefined, [...up, week('T-A', 50)], 10)).toEqual({ 'T-B': 'hot' });
    const books = recordTowns(undefined, up, wk(10));
    expect(books['T-B']!.said).toEqual({ hot: 10 });
    expect(turnsNow(books, up, 35)).toEqual({});
    expect(turnsNow(books, up, 36)).toEqual({ 'T-B': 'hot' });
    expect(turnsNow(books, down, 20)).toEqual({ 'T-B': 'cold' });
    // A turn not told isn't counted from: the half year runs from the week the player read it.
    expect(recordTowns(books, up, wk(30))['T-B']!.said).toEqual({ hot: 10 });
    expect(recordTowns(books, down, wk(20))['T-B']!.said).toEqual({ hot: 10, cold: 20 });
  });

  it('says nothing of a town with no show that week', () => {
    const { taste: _none, ...quiet } = week('T-B', 64, 66);
    expect(turnsNow(undefined, [quiet], 10)).toEqual({});
  });
});

describe('a town\'s years (I418)', () => {
  const say = { date: (_w: number, day: string) => (day === 'Tue' ? 'October 10' : '?') };
  const night = (townId: string, attendance: number, a: string, b: string, day = 'Tue') => ({ townId, day, attendance, capacity: 2500, matches: [{ a: 'Al Opener', b: 'Bo Opener' }, { a, b }] });
  const year = (x: Partial<TownYear>): TownYear => ({ year: 1, from: 1, to: 52, start: 50, end: 58, shows: 52, full: 0, ...x });

  it('counts a year\'s shows and full houses, and keeps the best house with who filled it', () => {
    let books: TownBooks | undefined;
    const crowds = [900, 2340, 2340, 1200];
    crowds.forEach((n, k) => { books = recordTowns(books, [week('T-B', 50 + 2 * k, 52 + 2 * k)], { week: 1 + k, nights: [night('T-B', n, 'Iron Mike Boyle', '"Rawhide" Curt Becker'), night('T-A', 4000, 'X', 'Y')] }); });
    books = recordTowns(books, [week('T-B', 58, 58)], { week: 5, nights: [] });
    expect(books['T-B']!.years).toEqual([{ year: 1, from: 1, to: 5, start: 50, end: 58, shows: 4, full: 0, left: 1, best: [2, 'Tue', 2340, 'Boyle', 'Becker'] }]);
    books = recordTowns(books, [week('T-B', 58, 57)], { week: 53, nights: [night('T-B', 2500, 'Cy Young', 'Ed Old')] });
    expect(books['T-B']!.years.map((y) => [y.year, y.from, y.start, y.end, y.shows, y.full])).toEqual([[1, 1, 50, 58, 4, 0], [2, 53, 58, 57, 1, 1]]);
  });

  it('tells a year in a sentence or two', () => {
    const best: TownYear['best'] = [41, 'Tue', 2340, 'Boyle', 'Becker'];
    expect(yearLine(year({ left: 1, best }), say)).toBe('Fair in January, warm by December. Best house: 2,340 for Boyle and Becker, October 10.');
    expect(yearLine(year({ start: 70, end: 81, full: 11, best }), say)).toBe('Hot all year. Full eleven times.');
    expect([1, 2, 3, 12, 40].map((full) => yearLine(year({ start: 70, end: 70, full }), say))).toEqual(['once', 'twice', 'three times', 'twelve times', '40 times'].map((x) => `Hot all year. Full ${x}.`));
    // A town that left and came back wasn't the same all year.
    expect(yearLine(year({ start: 50, end: 51, left: 1 }), say)).toBe('Fair in January and again by December.');
    expect(yearLine(year({ to: 25, left: 1 }), say)).toBe('Fair in January, warm by June.');
  });

  it('names the month by the season\'s calendar, in the years that begin in December too', () => {
    // Week 1 of 1955 and of 1956 ends on December 31 and December 30.
    for (const n of [1, 2, 3, 4, 5, 6]) expect(yearLine(year({ year: n, from: 52 * (n - 1) + 1, to: 52 * n, left: 1 }), say), `year ${n}`).toBe('Fair in January, warm by December.');
  });

  it('speaks of a year still running as it stands now', () => {
    expect(yearLine(year({ to: 25, left: 1 }), say, true)).toBe('Fair in January, warm now.');
    expect(yearLine(year({ to: 25, end: 51 }), say, true)).toBe('Fair so far.');
    expect(yearLine(year({ to: 25, end: 51, left: 1 }), say, true)).toBe('Fair in January and again now.');
  });

  it('names the towns that moved most, from three points', () => {
    const book = (start: number, end: number) => ({ recent: [], years: [year({ start, end })] });
    expect(yearMovers({ 'T-A': book(50, 53), 'T-B': book(50, 56), 'T-C': book(50, 46), 'T-D': book(50, 47) }, 1)).toEqual({ warmed: 'T-B', cooled: 'T-C' });
    expect(yearMovers({ 'T-A': book(50, 52.9), 'T-B': book(50, 47.1) }, 1)).toEqual({});
    expect(yearMovers({ 'T-A': book(50, 60) }, 2)).toEqual({});
    expect(yearMovers(undefined, 1)).toEqual({});
  });

  it('stays under 8 KB for ten years of five towns', () => {
    let books: TownBooks | undefined;
    const ids = ['T-A', 'T-B', 'T-C', 'T-D', 'T-E'];
    for (let w = 1; w <= 520; w++) books = recordTowns(books, ids.map((id, k) => week(id, 48.123 + k + (w % 15), 49.456 + k + (w % 15))), { week: w, nights: ids.map((id) => night(id, 1000 + w, 'Bartholomew Featherstone', 'Maximilian Hollingsworth')) });
    expect(books!['T-A']!.years).toHaveLength(10);
    expect(JSON.stringify(books).length).toBeLessThan(8192);
    expect(townBooksOf(JSON.parse(JSON.stringify(books)))).toEqual(books);
  });
});

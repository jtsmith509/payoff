import { describe, expect, it } from 'vitest';
import { recordTowns, townBooksOf, turnsNow } from '../src/town-years';

const taste = { show: 'loop' as const, score: { style: 0, side: 0, names: 0, story: 0, talk: 0 }, love: 0, hate: 0, points: 0 };
const week = (townId: string, popularityBefore: number, popularityAfter = popularityBefore + 1) => ({ townId, popularityBefore, popularityAfter, taste });

describe('a town\'s record (I418)', () => {
  it('remembers how each town felt at the start of the last eight weeks, oldest first', () => {
    let books = recordTowns(undefined, [week('T-A', 50), week('T-B', 40)], 1);
    expect(books).toEqual({ 'T-A': { recent: [50] }, 'T-B': { recent: [40] } });
    for (let k = 1; k <= 9; k++) books = recordTowns(books, [week('T-A', 50 + k)], 1 + k);
    expect(books['T-A']!.recent).toEqual([52, 53, 54, 55, 56, 57, 58, 59]);
    expect(books['T-B']!.recent).toEqual([40]);
  });

  it('reads back what it wrote and drops a damaged record', () => {
    const books = recordTowns(undefined, [week('T-A', 50.25), week('T-B', 64, 66)], 3);
    expect(townBooksOf(JSON.parse(JSON.stringify(books)))).toEqual(books);
    for (const x of [undefined, null, 'x', [], { 'T-A': null }, { 'T-A': { recent: 'x' } }, { 'T-A': { recent: [50, null] } }, { 'T-A': { recent: [50], said: 'x' } }, { 'T-A': { recent: [50], said: { hot: 'x' } } }]) expect(townBooksOf(x)).toBeNull();
  });

  it('tells of a town turning once each way in half a year', () => {
    const up = [week('T-B', 64, 65.5)], down = [week('T-B', 35.2, 34)];
    expect(turnsNow(undefined, [...up, week('T-A', 50)], 10)).toEqual({ 'T-B': 'hot' });
    const books = recordTowns(undefined, up, 10);
    expect(books['T-B']!.said).toEqual({ hot: 10 });
    expect(turnsNow(books, up, 35)).toEqual({});
    expect(turnsNow(books, up, 36)).toEqual({ 'T-B': 'hot' });
    expect(turnsNow(books, down, 20)).toEqual({ 'T-B': 'cold' });
    // A turn not told isn't counted from: the half year runs from the week the player read it.
    expect(recordTowns(books, up, 30)['T-B']!.said).toEqual({ hot: 10 });
    expect(recordTowns(books, down, 20)['T-B']!.said).toEqual({ hot: 10, cold: 20 });
  });

  it('says nothing of a town with no show that week', () => {
    const { taste: _none, ...quiet } = week('T-B', 64, 66);
    expect(turnsNow(undefined, [quiet], 10)).toEqual({});
  });
});

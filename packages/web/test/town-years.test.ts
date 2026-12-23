import { describe, expect, it } from 'vitest';
import { recordTowns, townBooksOf } from '../src/town-years';

const week = (townId: string, popularityBefore: number) => ({ townId, popularityBefore, popularityAfter: popularityBefore + 1 });

describe('a town\'s record (I418)', () => {
  it('remembers how each town felt at the start of the last eight weeks, oldest first', () => {
    let books = recordTowns(undefined, [week('T-A', 50), week('T-B', 40)]);
    expect(books).toEqual({ 'T-A': { recent: [50] }, 'T-B': { recent: [40] } });
    for (let k = 1; k <= 9; k++) books = recordTowns(books, [week('T-A', 50 + k)]);
    expect(books['T-A']!.recent).toEqual([52, 53, 54, 55, 56, 57, 58, 59]);
    expect(books['T-B']!.recent).toEqual([40]);
  });

  it('reads back what it wrote and drops a damaged record', () => {
    const books = recordTowns(undefined, [week('T-A', 50.25)]);
    expect(townBooksOf(JSON.parse(JSON.stringify(books)))).toEqual(books);
    for (const x of [undefined, null, 'x', [], { 'T-A': null }, { 'T-A': { recent: 'x' } }, { 'T-A': { recent: [50, null] } }]) expect(townBooksOf(x)).toBeNull();
  });
});

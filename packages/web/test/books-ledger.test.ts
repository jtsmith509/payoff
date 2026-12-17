import { describe, expect, it } from 'vitest';
import { countLine, currentSection, groupChoices, JUMP_NAMES, type LedgerRow, ledgerRows, shortName } from '../src/books-ledger';

const r = (key: string, group: string, week: number, order: number, values: Record<string, number | null>, label = group): LedgerRow => ({ key, group, label, week, order, values });
const rows = [
  r('a', 'Millbrook', 50, 0, { fullest: 80, seats: 2000 }), r('b', 'Cedar Falls', 50, 1, { fullest: 100, seats: 1500 }),
  r('c', 'Millbrook', 51, 0, { fullest: 80, seats: 1800 }), r('d', 'Lone Pine', 51, 1, { fullest: null, seats: 900 }),
  r('e', 'Millbrook', 51, 2, { fullest: 95, seats: 2500 }, 'Millbrook · Saturday'),
];

describe('the Books\' long lists (Version 228)', () => {
  it('newest is week descending, then route order', () => expect(ledgerRows(rows, { group: null, sort: 'newest', all: true }).shown.map((x) => x.key)).toEqual(['c', 'd', 'e', 'a', 'b']));
  it('a value sort is descending, ties by newest week then label', () => expect(ledgerRows(rows, { group: null, sort: 'fullest', all: true }).shown.map((x) => x.key)).toEqual(['b', 'e', 'c', 'a', 'd']));
  it('missing values last', () => expect(ledgerRows(rows, { group: null, sort: 'fullest', all: true }).shown.at(-1)!.key).toBe('d'));
  it('a group keeps all of that town\'s rows, Saturdays too, and total counts after the filter', () => {
    const x = ledgerRows(rows, { group: 'Millbrook', sort: 'newest', all: false });
    expect(x.shown.map((y) => y.key)).toEqual(['c', 'e', 'a']);
    expect(x.total).toBe(3);
  });
  it('the first 10 unless all', () => {
    const many = Array.from({ length: 23 }, (_, i) => r(`k${i}`, 'T', i, 0, {}));
    expect(ledgerRows(many, { group: null, sort: 'newest', all: false })).toMatchObject({ total: 23 });
    expect(ledgerRows(many, { group: null, sort: 'newest', all: false }).shown).toHaveLength(10);
    expect(ledgerRows(many, { group: null, sort: 'newest', all: true }).shown).toHaveLength(23);
  });
  it('an unknown sort falls back to newest', () => expect(ledgerRows(rows, { group: null, sort: 'nope', all: true }).shown[0]!.key).toBe('c'));
  it('the input is not reordered', () => {
    const copy = rows.slice();
    ledgerRows(copy, { group: null, sort: 'fullest', all: true });
    expect(copy.map((x) => x.key)).toEqual(['a', 'b', 'c', 'd', 'e']);
  });
  it('groups in first-met order', () => expect(groupChoices(rows)).toEqual(['Millbrook', 'Cedar Falls', 'Lone Pine']));
  it('count lines', () => {
    expect(countLine(10, 23, 'nights')).toBe('Showing 10 of 23 nights.');
    expect(countLine(7, 7, 'nights')).toBe('Showing all 7 nights.');
    expect(countLine(1, 1, 'broadcasts')).toBe('Showing the 1 broadcast.');
  });
  it('short names', () => {
    expect(shortName('Channel 6', 'TV')).toBe('Channel 6');
    expect(shortName('Harbor City Heavyweight Championship', 'Title')).toBe('Title');
  });
  it('jump names', () => expect(JUMP_NAMES).toEqual({ 'books-visits': 'Returns', 'books-money': 'Accounts', 'books-crowds': 'Crowds', 'books-tv': 'TV', 'books-draws': 'Draws', 'books-records': 'Records', 'books-title': 'Title', 'books-years': 'Years' }));
  it('the current section is the last whose top is at or above the line', () => {
    const tops = [{ id: 'a', top: -400 }, { id: 'b', top: 90 }, { id: 'c', top: 700 }];
    expect(currentSection(tops, 100)).toBe('b');
    expect(currentSection(tops, 50)).toBe('a');
    expect(currentSection([{ id: 'a', top: 300 }], 100)).toBe('a');
    expect(currentSection([], 100)).toBe(null);
  });
});

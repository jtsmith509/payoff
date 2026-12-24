/**
 * Several saves in one file (BACKLOG 179, I503): what Export writes for the saves ticked on Load Game, what Import reads
 * back, and what the page says came in.
 */
import { describe, expect, it } from 'vitest';
import { bundleName, bundleText, importNotice, readBundle } from '../src/save-bundle';

describe('one file of several saves', () => {
  it('reads back every save as it went in, in order, with its name', () => {
    const file = bundleText([{ name: 'Before the Classic', text: '{"world":{"week":50},"name":"Before the Classic"}' }, { name: 'Port Quinlan Wrestling', text: '{"world":{"week":2}}' }]);
    expect(readBundle(JSON.parse(file))).toEqual([
      { name: 'Before the Classic', save: { world: { week: 50 }, name: 'Before the Classic' } },
      { name: 'Port Quinlan Wrestling', save: { world: { week: 2 } } },
    ]);
  });
  it('carries a damaged save as it stands, and says it can\'t be read back', () => {
    const file = JSON.parse(bundleText([{ name: 'Broken "one"', text: '{"world":{"we' }, { name: 'Fine', text: '{"world":1}' }])) as { saves: unknown[] };
    expect(file.saves[0]).toEqual({ name: 'Broken "one"', text: '{"world":{"we' });
    expect(readBundle(file)).toEqual([{ name: 'Broken "one"', save: null }, { name: 'Fine', save: { world: 1 } }]);
  });
  it('is told apart from a single save, a progress file and anything else', () => {
    for (const x of [null, 7, 'saves', [], {}, { world: {}, saves: [] }, { payoffSaves: 'yes', saves: [] }, { payoffSaves: 1 }]) expect(readBundle(x)).toBeNull();
    expect(readBundle({ payoffSaves: 1, saves: [] })).toEqual([]);
  });
  it('never trusts an entry: a bad one is a save that can\'t be read, and a name is short text', () => {
    expect(readBundle({ payoffSaves: 1, saves: [null, 'x', { name: 9, save: { a: 1 } }, { name: `  ${'n'.repeat(90)} `, save: [] }] })).toEqual([
      { name: 'Save 1', save: null }, { name: 'Save 2', save: null }, { name: 'Save 3', save: { a: 1 } }, { name: 'n'.repeat(60), save: null },
    ]);
  });
  it('is named for how many it holds and the day', () => {
    expect(bundleName(3, new Date(2026, 11, 5, 23, 10).getTime())).toBe('payoff-3-saves-2026-12-05.json');
  });
});

describe('what the page says came in', () => {
  const ok = (name: string) => ({ name, why: null }), no = (name: string, why = 'it\'s damaged') => ({ name, why });
  it('counts them', () => {
    expect(importNotice([ok('A'), ok('B')])).toBe('Imported 2 saves.');
    expect(importNotice([ok('A')])).toBe('Imported “A”.');
    expect(importNotice([])).toBe('That file has no saves in it.');
  });
  it('names the ones that didn\'t, and why', () => {
    expect(importNotice([ok('A'), no('B'), ok('C')])).toBe('Imported 2 of 3 saves. “B” can\'t be imported: it\'s damaged.');
    expect(importNotice([no('A'), no('B', 'there\'s no room left in this browser')])).toBe('None of the 2 saves could be imported. “A” can\'t be imported: it\'s damaged. “B” can\'t be imported: there\'s no room left in this browser.');
  });
  it('stops naming them after three', () => {
    expect(importNotice([ok('A'), no('B'), no('C'), no('D'), no('E'), no('F')])).toBe('Imported 1 of 6 saves. “B” can\'t be imported: it\'s damaged. “C” can\'t be imported: it\'s damaged. “D” can\'t be imported: it\'s damaged. 2 more couldn\'t be, either.');
  });
});

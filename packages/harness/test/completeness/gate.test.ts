import { it, expect } from 'vitest';
import { DatabaseSync } from 'node:sqlite';
import { initialize, attempt, policy, head } from '../../src/completeness/gate';
import { sweep, type Pack } from '../../src/completeness/contract';
it('preserves a durable draft on rejection, retries once, and refuses a conflicting request', () => {
  const db = new DatabaseSync(':memory:');
  try {
    initialize(db);
    const before = head(db);
    expect(() =>
      attempt(db, 'one', 'a', () => {
        throw Error('missing cause');
      }),
    ).toThrow(/missing cause/);
    expect(head(db)).toEqual(before);
    expect(db.prepare('select count(*) as c from receipts').get()?.c).toBe(0);
    expect(attempt(db, 'one', 'a', () => {})).toBe(1);
    expect(attempt(db, 'one', 'a', () => {})).toBe(1);
    expect(() => attempt(db, 'one', 'b', () => {})).toThrow(/conflict/);
    expect(() => attempt(db, 'two', 'b', () => {}, 'official')).toThrow(/unqualified/);
    expect(head(db).generation).toBe(1);
  } finally {
    db.close();
  }
});
it('requires a precise notice only for the predeclared optional field', () => {
  expect(() => policy('optional', null)).toThrow(/notice/);
  expect(() => policy('optional', { path: 'motive', reason: 'unavailable' })).toThrow(/notice/);
  expect(() => policy('essential', { path: 'diagnostic.elapsedMs', reason: 'unavailable' })).toThrow();
  expect(() => policy('optional', { path: 'diagnostic.elapsedMs', reason: 'unavailable' })).not.toThrow();
});
it('runs real omissions at every small row field, including false, null and zero', () => {
  const p: Pack = {
    key: 'direction',
    ops: [],
    rows: [
      {
        n: 1,
        pos: 0,
        address: 'a',
        kind: 'coverage',
        type: 'import',
        body: '{"a":false,"b":null,"c":0}',
        release: null,
      },
    ],
  };
  expect(sweep(p)).toMatchObject({ omitted: 1, fields: 3, skipped: 0 });
});

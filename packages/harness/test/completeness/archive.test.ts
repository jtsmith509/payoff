import { it, expect } from 'vitest';
import { DatabaseSync } from 'node:sqlite';
import { attempt, head } from '../../src/completeness/gate';
import { install, writePack, restore, blocked } from '../../src/completeness/archive';
import type { Pack } from '../../src/completeness/contract';
it('rolls back staged evidence along with the candidate receipt and retains explicit empties on success', () => {
  const db = new DatabaseSync(':memory:');
  try {
    install(db);
    const p: Pack = {
      key: 'shadow',
      ops: [{ n: 1, id: 'r1', meta: '{}', point: null, patch: '[]' }],
      rows: [{ n: 1, pos: 0, address: 'E1', kind: 'event', type: 'contact_call', body: '{}', release: null }],
    };
    const start = head(db);
    expect(
      blocked(db, 'bad', 'wrong', () => {
        throw Error('WH01 · expected');
      }),
    ).toBe('expected');
    expect(() =>
      attempt(db, 'broken', 'changed', () => {
        writePack(db, p);
        throw Error('missing cause');
      }),
    ).toThrow('missing cause');
    expect(head(db)).toEqual(start);
    expect(db.prepare('select count(*) as n from evidence').get()?.n).toBe(0);
    attempt(db, 'one', 'ok', () => writePack(db, p));
    expect(restore(db, 'shadow')).toEqual(p);
    expect(Number(db.prepare('select count(*) as n from inventories where size=0').get()?.n)).toBeGreaterThan(0);
  } finally {
    db.close();
  }
});

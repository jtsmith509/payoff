import { describe, expect, it } from 'vitest';
import { contractsDue, rosterImpact } from '../src/contracts';

describe('Contracts due', () => {
  const roster = [
    { id: 'C', status: 'active', deal: { guarantee: 8000 } },
    { id: 'B', status: 'active', deal: { guarantee: 9600 } },
    { id: 'A', status: 'active', deal: { guarantee: 8500 } },
    { id: 'D', status: 'suspended' }, { id: 'E', status: 'active' }, { id: 'F', status: 'away' },
  ];
  const deal = (key: string, endsWeek = 14) => ({ deal: { key, endsWeek, guarantee: 8000, points: 1.5 } });
  const people = { A: deal('A/1'), B: deal('B/2', 13), C: deal('C/1'), D: deal('D/1'), E: deal('E/1', 15), F: deal('F/1') };

  it('keeps the old terms after a renewal, in negotiation order, including an overdue deal', () => {
    const group = contractsDue(roster, people, 14, { 'renewal:A/1': { kind: 'accept' } });
    expect(group.rows.map(x => [x.key, x.deal.guarantee, x.answer?.kind])).toEqual([
      ['renewal:A/1', 8000, 'accept'], ['renewal:B/2', 8000, undefined], ['renewal:C/1', 8000, undefined],
    ]);
    expect(group.left).toBe(2);
    expect(group.change).toBe(500);
  });

  it('counts the settled payroll, keeps the counter an offer and pays the old deal through departure', () => {
    const group = contractsDue(roster, people, 14, {
      'renewal:A/1': { kind: 'accept' }, 'renewal:B/2': { kind: 'counter', guarantee: 9600, points: 1.2 },
      'renewal:C/1': { kind: 'let_go' },
    });
    expect(group.left).toBe(0);
    expect(group.change).toBe(2100);
    expect(group.rows[1]?.answer?.kind).toBe('counter');
  });

  it('waits on a man who has named his last price, and knows who walked out (D253)', () => {
    const offer = { kind: 'counter' as const, guarantee: 7000, points: 1.2 };
    const named = contractsDue(roster, people, 14, { 'renewal:A/1': { kind: 'accept' }, 'renewal:B/2': offer }, 'renewal:B/2');
    expect(named.rows.map((x) => x.answer?.kind)).toEqual(['accept', undefined, undefined]);
    expect(named.left).toBe(2);
    const gone = contractsDue(roster.map((r) => (r.id === 'B' ? { ...r, leaving: true as const } : r)), people, 14, { 'renewal:B/2': offer });
    expect(gone.rows.map((x) => x.left)).toEqual([false, true, false]);
  });
});

describe('Signing and releasing in the same review', () => {
  const roster = [{ id: 'A', deal: { guarantee: 8300, points: 1.2 } }, { id: 'B' }];
  const pool = [{ id: 'C', ask: { guarantee: 2600, points: 1.14 } }, { id: 'D' }];
  const moves = { hire: 'C', release: 'A' };
  const none = { hire: null, release: null };
  it('subtracts a release from weekly guarantees but gives nothing back to the allowance', () => {
    const r = rosterImpact(roster, pool, { C: 100000 }, none, moves);
    expect(r).toMatchObject({ count: 2, change: -5700, charge: 100000, withdrawn: [], dirty: true });
  });
  it('counts the approved pair only once and can withdraw both', () => {
    expect(rosterImpact(roster, pool, undefined, moves, moves)).toMatchObject({ dirty: false, count: 2, change: -5700, charge: null });
    expect(rosterImpact(roster, pool, undefined, moves, none)).toMatchObject({ dirty: true, count: 2, change: 0, withdrawn: ['C', 'A'] });
  });
  it('projects headcount without inventing guarantees for older contracts', () => {
    expect(rosterImpact(roster, pool, undefined, none, { hire: 'D', release: null })).toMatchObject({ count: 3, change: null });
    expect(rosterImpact(roster, pool, undefined, none, { hire: null, release: 'A' })).toMatchObject({ count: 1, change: -8300 });
  });
});

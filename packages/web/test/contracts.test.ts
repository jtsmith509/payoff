import { describe, expect, it } from 'vitest';
import { contractsDue } from '../src/contracts';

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
});

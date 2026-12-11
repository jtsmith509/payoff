/**
 * The hiring allowance's words (Parking lot 70): the rule said plainly while it's open, a refund said where it happened,
 * and from the week it closes the room to hire, weekly payroll against the weekly gate.
 */
import { describe, expect, it } from 'vitest';
import type { WeekRecord } from '@payoff/engine';
import { ALLOWANCE_RULE, allowanceLine, refundLine, roomLine, roomToHire, shownAllowance } from '../src/allowance-copy';

const week = (wk: number, gates: number[], pay: Record<string, number>): WeekRecord => ({ week: wk, shows: gates.map((gate) => ({ gate })), outflow: 0, net: 0, pay } as unknown as WeekRecord);

describe('room to hire', () => {
  it('averages the last 4 weeks: the gate is every show\'s, the payroll every man\'s pay', () => {
    const h = [week(5, [900_00], { A: 999_00 }), week(6, [400_00, 600_00], { A: 300_00, B: 200_00 }), week(7, [1_000_00], { A: 500_00 }), week(8, [800_00, 400_00], { A: 600_00 }), week(9, [1_000_00], { A: 400_00, B: 100_00 })];
    expect(roomToHire(h)).toEqual({ gate: 1_050_00, payroll: 525_00, room: 525_00, weeks: 4 });
  });
  it('uses what there is when fewer than 4 weeks are known, and nothing with none', () => {
    expect(roomToHire([week(9, [700_00], { A: 200_00 })])).toEqual({ gate: 700_00, payroll: 200_00, room: 500_00, weeks: 1 });
    expect(roomToHire([])).toBeNull();
  });
  it('says it as figures, not a sentence, and says plainly when payroll is over the gate', () => {
    expect(roomLine({ gate: 1_050_00, payroll: 525_00, room: 525_00, weeks: 4 })).toBe('Room to hire: $525 a week · gate $1,050, payroll $525 (the last 4 weeks)');
    expect(roomLine({ gate: 700_00, payroll: 200_00, room: 500_00, weeks: 1 })).toBe('Room to hire: $500 a week · gate $700, payroll $200 (last week)');
    expect(roomLine({ gate: 500_00, payroll: 800_00, room: -300_00, weeks: 2 })).toBe('Room to hire: none, $300 a week short · gate $500, payroll $800 (the last 2 weeks)');
  });
});

describe('the allowance said plainly', () => {
  it('names what\'s left and its last week, and the rule for departures without a tooltip', () => {
    expect(allowanceLine(1_250_000, 'week 8')).toBe('Hiring allowance: $12,500 left, for signings through week 8');
    expect(ALLOWANCE_RULE).toBe('A release gives nothing back. A retirement, or a wrestler leaving without your say, returns the charge while the allowance is open.');
  });
  it('says a refund where it happened, by how he went', () => {
    expect(refundLine('Sid Sabre', { charge: 250_000, left: 600_000, until: 'week 8', why: 'retired' })).toBe('Sid Sabre retired: the $2,500 charge is back in the hiring allowance, $6,000 left through week 8.');
    expect(refundLine('Sid Sabre', { charge: 100_000, left: 100_000, until: 'week 8', why: 'jumped' })).toMatch(/^Sid Sabre jumped to another office: the \$1,000 charge/);
    expect(refundLine('Sid Sabre', { charge: 100_000, left: 100_000, until: 'week 8', why: 'departed' })).toMatch(/^Sid Sabre left the promotion: /);
  });
});

describe('the allowance the Free agents show, on any step (the review of Parking lot 70)', () => {
  const charge = (id: string) => (id === 'a' ? 250000 : 100000);
  it('takes the Office view while the Office step is on screen', () => {
    expect(shownAllowance({ left: 500000, charges: { a: 1 } }, { left: 900000 }, ['a'], charge)).toEqual({ left: 500000, charges: { a: 1 } });
  });
  it('off the Office step, takes what is left from the world and works out each charge', () => {
    expect(shownAllowance(undefined, { left: 600000 }, ['a', 'b'], charge)).toEqual({ left: 600000, charges: { a: 250000, b: 100000 } });
  });
  it('is closed when the world has no allowance', () => {
    expect(shownAllowance(undefined, undefined, ['a'], charge)).toBeUndefined();
  });
});

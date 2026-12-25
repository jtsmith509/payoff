/**
 * The hiring allowance's words (Parking lot 70): the rule said plainly while it's open, a refund said where it happened,
 * and from the week it closes what the last weeks kept after every cost (I517), beside the gate and the pay.
 */
import { describe, expect, it } from 'vitest';
import type { WeekRecord } from '@payoff/engine';
import { ALLOWANCE_RULE, allowanceLine, refundLine, roomLine, roomToHire, shownAllowance } from '../src/allowance-copy';

const week = (wk: number, gates: number[], pay: Record<string, number>): WeekRecord => ({ week: wk, shows: gates.map((gate) => ({ gate })), outflow: 0, net: 100_00, pay } as unknown as WeekRecord);

describe('room to hire', () => {
  it('averages the last 4 weeks: the gate is every show\'s, the payroll every man\'s pay', () => {
    const h = [week(5, [900_00], { A: 999_00 }), week(6, [400_00, 600_00], { A: 300_00, B: 200_00 }), week(7, [1_000_00], { A: 500_00 }), week(8, [800_00, 400_00], { A: 600_00 }), week(9, [1_000_00], { A: 400_00, B: 100_00 })];
    expect(roomToHire(h)).toEqual({ gate: 1_050_00, payroll: 525_00, room: 525_00, weeks: 4, net: 100_00 });
  });
  it('uses what there is when fewer than 4 weeks are known, and nothing with none', () => {
    expect(roomToHire([week(9, [700_00], { A: 200_00 })])).toEqual({ gate: 700_00, payroll: 200_00, room: 500_00, weeks: 1, net: 100_00 });
    expect(roomToHire([])).toBeNull();
  });
  it('leaves a one-time cost or refund out of what a week kept', () => {
    expect(roomToHire([{ ...week(9, [700_00], { A: 200_00 }), net: -400_00, oneTime: 500_00 } as WeekRecord])!.net).toBe(100_00);
    expect(roomToHire([{ ...week(9, [700_00], { A: 200_00 }), net: 400_00, oneTimeIn: 300_00 } as WeekRecord])!.net).toBe(100_00);
  });
  it('says what was kept after every cost, not the gate less the pay alone (I517)', () => {
    expect(roomLine({ gate: 10_050_00, payroll: 5_250_00, room: 4_800_00, weeks: 4, net: 312_00 })).toBe('Kept $312 a week after every cost (the last 4 weeks) · gate $10,050, pay $5,250');
    expect(roomLine({ gate: 700_00, payroll: 200_00, room: 500_00, weeks: 1, net: 100_00 })).toBe('Kept $100 a week after every cost (last week) · gate $700, pay $200');
    expect(roomLine({ gate: 10_000_00, payroll: 6_000_00, room: 4_000_00, weeks: 2, net: -750_00 })).toBe('Lost $750 a week after every cost (the last 2 weeks) · gate $10,000, pay $6,000');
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

import { expect, it } from 'vitest';
import { meetings, summary } from '../src/second-meeting';

it('isolates changes in the same town and keeps the two repeat clocks separate', () => {
  const rows = meetings(7)!;
  const [same, better, worse, dq, clean, other, rest] = rows;
  expect(rows).toHaveLength(7);
  expect(new Set(rows.map(r => r.pair)).size).toBe(1);
  expect(new Set(rows.slice(0, 6).map(r => r.paid)).size).toBe(1);
  expect(better!.stars).toBeGreaterThan(same!.stars);
  expect(worse!.stars).toBeLessThan(same!.stars);
  expect([same, dq, clean, other, rest].map(r => r!.count)).toEqual([2, 2, 1, 1, 2]);
  expect(other!.winner).not.toBe(same!.winner);
  expect(rest!.week).toBe(3);
  expect(rest!.repeat).toBeGreaterThan(1);
  expect(same!.repeat).toBeLessThan(1);
  expect(clean!.returnGate).toBeGreaterThan(0);
});

it('counts a changed call even if the booker still wants the pairing', () => {
  const rows = meetings(15)!;
  expect(rows[0]!.booked).toBe(true);
  expect(rows[5]!.booked).toBe(true);
  expect(summary([rows])[5]).toMatchObject({ booked: 1, changed: 1, returnPaid: 1542 });
});

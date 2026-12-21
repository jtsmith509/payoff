import { it, expect } from 'vitest';
import { Scheduler, calendarTrial, validateSchedule } from '../../src/identity/schedule';

it('reopens the original assignment, keeps host identities apart and gives pre-issue forks distinct sources', () => {
  const s = new Scheduler();
  const a = s.issue('main', 'A', 4, 'big');
  expect(a.calendarVersion).toBe('255');
  const b = s.issue('main', 'B', 4, 'big');
  expect(a.identity).not.toBe(b.identity);
  expect(a.dates.map((d) => d.day)).toEqual(b.dates.map((d) => d.day));
  const restored = new Scheduler(structuredClone(s.rows));
  expect(restored.issue('main', 'A', 4, 'big')).toEqual(a);
  expect(restored.rows).toHaveLength(2);
  const fork = restored.issue('edited', 'A', 4, 'big');
  expect(fork.identity).toBe(a.identity);
  expect(fork.id).not.toBe(a.id);
  expect(fork.bill).not.toBe(a.bill);
  expect(() => s.issue('main', 'A', 7, 'big')).toThrow(/unscheduled/);
});
it('archives the tentpole on big, one unbooked cancellation and dated changes without new bills', () => {
  const rows = calendarTrial();
  validateSchedule(rows);
  const annual = rows.filter((r) => r.week === 51);
  expect(annual.map((r) => [r.slot, r.kind, r.dates.length])).toEqual([
    ['loop', 'loop', 4],
    ['big', 'tentpole', 1],
  ]);
  const empty = rows.filter((r) => r.week === 8);
  expect(empty.map((r) => r.status)).toEqual(['planned', 'canceled']);
  expect(new Set(empty.map((r) => r.bill)).size).toBe(1);
  const moved = rows.filter((r) => r.week === 12 && r.slot === 'big');
  expect(moved.map((r) => r.action)).toEqual(['schedule_assignment', 'relocate']);
  expect(moved[0]!.dates[0]!.townIndex).toBe(0);
  expect(moved[1]!.dates[0]!.townIndex).toBe(3);
  expect(moved[0]!.dates[0]!.key).toBe(moved[1]!.dates[0]!.key);
  expect(rows.filter((r) => r.branch === 'edited' && r.slot === 'big').map((r) => r.action)).toEqual([
    'schedule_assignment',
    'cancel',
    'reinstate',
  ]);
});
it('refuses duplicate or skipped revisions, renamed slots, orphaned predecessors and invalid transitions', () => {
  const rows = calendarTrial();
  const s = new Scheduler(rows);
  expect(() => s.change(s.issue('calendar', 'A', 8, 'big'), 'cancel')).toThrow();
  for (const edit of [
    { previous: null },
    { revision: 7 },
    { identity: 'wrong' },
    { host: 'B' },
    { kind: 'tentpole' },
    { dates: [] },
  ]) {
    const bad = structuredClone(rows);
    Object.assign(bad.at(-1)!, edit);
    expect(() => validateSchedule(bad)).toThrow();
  }
  expect(() => validateSchedule([...rows, rows[0]!])).toThrow();
});

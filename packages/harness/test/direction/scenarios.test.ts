import { expect, it } from 'vitest';
import { run, opening } from '../../src/direction/scenarios';
it('reaches two same-pair starts, one drop, a defense, a vacancy, a new champion and a transfer', () => {
  const weeks = run('league');
  const events = weeks.flatMap((t) => t.result.events);
  expect(events.filter((e) => e.type === 'program_start' && e.payload.key === 'W01|W08')).toHaveLength(2);
  expect(events.filter((e) => e.type === 'program_end' && e.payload.reason === 'dropped')).toHaveLength(1);
  expect(events.filter((e) => e.type.startsWith('title_')).map((e) => e.type)).toEqual([
    'title_change',
    'title_defense',
    'title_vacated',
    'title_defense',
    'title_change',
    'title_change',
  ]);
  expect(events.filter((e) => e.type === 'suspension').map((e) => [e.payload.weeks, e.payload.returnWeek])).toEqual([
    [8, 32],
    [2, 32],
  ]);
});
it('enters with a running counter and an open case, then resolves a shorter sentence', () => {
  const w = opening('import');
  expect(w.wrestlers.W08).toMatchObject({ status: 'suspended', suspendedWeeksLeft: 7 });
  expect(w.pendingRecoveries).toHaveLength(1);
  const weeks = run('import');
  expect(weeks[0]!.result.events.find((e) => e.type === 'suspension')?.payload).toMatchObject({
    weeks: 4,
    returnWeek: 31,
  });
  expect(weeks.at(-1)!.result.events.some((e) => e.type === 'suspension_end')).toBe(true);
});
it('produces a real exception in a separate trial', () => {
  const r = run('fired').at(-1)!.result;
  expect(r.events.filter((e) => ['release', 'suspension'].includes(e.type)).map((e) => e.type)).toEqual([
    'suspension',
    'release',
  ]);
  expect(r.world.wrestlers.W08).toMatchObject({ status: 'released', suspendedWeeksLeft: 0 });
});

import { beforeAll, expect, it } from 'vitest';
import { capture, type Recorded } from '../../src/direction/observe';
import { availability, prove } from '../../src/direction/availability';
let weeks: Recorded[];
beforeAll(async () => {
  weeks = await capture();
}, 20000);
const sample = (name: string) => weeks.filter((w) => w.lane === name);
it('records eight then two without counting a second absence', () => {
  const h = availability(sample('league'));
  expect(h.restrictions.map((t) => [t.weeks, t.nominal, t.projected])).toEqual([
    [8, 32, 32],
    [2, 26, 32],
  ]);
  expect(h.clearances.map((c) => c.week)).toEqual([26, 32]);
  expect(h.days.find((t) => t.week === 26)).toMatchObject({
    eligible: false,
    reasons: [{ status: 'blocking' }, { status: 'ended' }],
    appearances: [],
  });
  expect(h.days.find((t) => t.week === 31)).toMatchObject({ left: 0, eligible: false });
  expect(h.days.find((t) => t.week === 32)?.appearances.length).toBeGreaterThan(0);
});
it('keeps the inherited blocker after a proved individual end and withholds the proof for a relevant gap', () => {
  const h = availability(sample('import'));
  const [baseline, added] = h.restrictions;
  expect(baseline).toMatchObject({ origin: 'inherited', weeks: null, nominal: null, incident: null, imposed: null });
  expect(added).toMatchObject({ origin: 'imposed', weeks: 4, nominal: 28, projected: 31 });
  expect(h.clearances).toHaveLength(1);
  expect(h.clearances[0]).toMatchObject({ week: 28, restriction: added!.id, basis: 'rule_proved' });
  expect(h.days.find((t) => t.week === 30)).toMatchObject({
    eligible: false,
    left: 0,
    reasons: [{ status: 'blocking' }, { status: 'ended' }],
  });
  expect(
    prove(
      added!,
      h.checks.filter((t) => t.week !== 27),
    ),
  ).toBeNull();
  expect(
    prove(
      added!,
      h.checks.filter((t) => t.week !== 29),
    ),
  ).toEqual(h.clearances[0]);
  expect(
    prove(
      added!,
      h.checks.map((t) => (t.week === 27 ? { ...t, overrides: null } : t)),
    ),
  ).toBeNull();
  expect(prove(added!, h.checks.slice(0, 4))).toBeNull();
  expect(prove(baseline!, h.checks)).toBeNull();
  expect(h.days.at(-1)).toMatchObject({
    eligible: true,
    reasons: [{ status: 'aggregate_released' }, { status: 'ended' }],
  });
});
it('a dismissal overrides the term and removes eligibility without proving natural expiry', () => {
  const h = availability(sample('fired'));
  expect(h.days.at(-1)).toMatchObject({ eligible: false, left: 0, reasons: [{ status: 'superseded' }] });
  expect(h.clearances).toEqual([]);
  expect(h.checks.at(-1)?.overrides).toHaveLength(1);
});
it('refuses a crossed same-person case or a missing clock observation', () => {
  const x = structuredClone(sample('league'));
  const a = x[1]!.trace.actions;
  [a[0]!.incident, a[1]!.incident] = [a[1]!.incident, a[0]!.incident];
  expect(() => availability(x)).toThrow(/case/);
  const y = structuredClone(sample('import'));
  const clock = y[2]!.trace.clock;
  y[2]!.trace.clock = { ...clock, suspendedWeeksLeft: clock.suspendedWeeksLeft + 1 };
  expect(() => availability(y)).toThrow(/clock/);
});

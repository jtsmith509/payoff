import { it, expect } from 'vitest';
import { play } from '../../src/recovery/scenarios';

it('reproduces the V4.2 two-inquiry example from identical week 25 states', () => {
  const [a, b] = [play('keep')[2]!, play('fire')[2]!];
  expect(a.before).toStrictEqual(b.before);
  const accounts = (x: typeof a) =>
    x.result.events
      .filter((e) => e.type === 'booker_finding' && e.payload.about === 'W09')
      .map((e) => e.payload.account);
  expect(accounts(a)).toEqual(['reliable']);
  expect(accounts(b)).toEqual(['unreliable']);
  expect(a.before.pendingRecoveries.map((p) => p.verifying)).toEqual([true, true]);
});
it('keeps a superseded report at issue and settles only the second submission', () => {
  const f = play('edit')[2]!;
  expect(f.superseded).toHaveLength(1);
  expect(f.superseded[0]!.issue.incident.findings.W09).toBe('reliable');
  expect(f.result.events.filter((e) => e.type === 'booker_finding')).toHaveLength(2);
  expect(f.result.events.find((e) => e.type === 'booker_finding' && e.payload.about === 'W09')!.payload.account).toBe(
    'unreliable',
  );
});
it('gets a town remedy even if the subject retires during verification', () => {
  const r = play('retire')[2]!.result;
  expect(r.events.some((e) => e.type === 'booker_finding')).toBe(false);
  expect(r.events.find((e) => e.type === 'recovery')!.payload.closed).toBe('offenders_gone');
  expect(r.ledger.filter((l) => l.account === 'make_it_right')).toHaveLength(1);
});
it('closes both a deferred case and a new one on a fold', () => {
  const f = play('fold')[1]!;
  expect(f.result.world.pendingRecoveries).toEqual([]);
  expect(f.result.events.filter((e) => e.type === 'case_closed').map((e) => e.payload.incident)).toEqual([
    'W23-Wed/C23-L-6',
    'W24-Fri/C24-L-5',
  ]);
  expect(f.result.events.some((e) => e.type === 'recovery')).toBe(false);
});
it('can commission a real inquiry from the original Shadow opening', () => {
  const q = play('shadowWait'),
    now = play('shadowNow');
  expect(q[1]!.before).toStrictEqual(now[1]!.before);
  expect(q[1]!.invalid).toHaveLength(1);
  expect(q[2]!.result.events.filter((e) => e.type === 'booker_finding')).toHaveLength(1);
  expect(now[1]!.result.events.some((e) => e.type === 'suspension')).toBe(true);
});
it('allows one investigation after a call, never a second or one without evidence', () => {
  for (const k of ['silent', 'keep'] as const)
    expect(
      play(k)
        .flatMap((x) => x.invalid)
        .some((a) => a.result.message.includes('only')),
    ).toBe(true);
});

it('closes the same two pending matters at minus one cent but preserves both at zero', () => {
  const edge = play('fold')[1]!.result,
    safe = play('foldZero')[1]!.result;
  expect([edge.summary.closingCash, safe.summary.closingCash]).toEqual([-1, 0]);
  expect(edge.ledger).toEqual(safe.ledger);
  expect(safe.world.pendingRecoveries.map((p) => p.verifying)).toEqual([true, false]);
  expect(safe.world.status).toBe('running');
});

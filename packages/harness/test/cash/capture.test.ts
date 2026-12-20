import { it, expect, beforeAll } from 'vitest';
import { capture, type Trial } from '../../src/cash/capture';
import { attachTaps } from '../../src/cash/observe';
let all: Trial[];
beforeAll(async () => {
  all = await capture();
}, 45000);
it('matches all native weeks and records only the accepted pass through the payment queues', () => {
  expect(all.map((x) => x.name)).toEqual([
    'shadow',
    'original',
    'paid',
    'failed',
    'setup',
    'both',
    'second',
    'free',
    'reordered',
  ]);
  expect(all.map((x) => x.trace.admissions.length)).toEqual([0, 1, 1, 1, 0, 2, 1, 0, 2]);
  for (const t of all) {
    expect(t.trace.movements.map((x) => x.line)).toEqual(t.result.ledger);
    expect(t.trace.discharges.map((d) => d.charge)).toEqual(t.trace.admissions.map((a) => a.id));
    expect(t.trace.movements.filter((x) => x.charge).length).toBe(t.trace.admissions.length);
  }
});
it('changes attribution for otherwise indistinguishable original debits', () => {
  const a = all[5]!,
    b = all[8]!;
  expect(a.result.ledger).toEqual(b.result.ledger);
  expect(a.result.world).toEqual(b.result.world);
  expect(a.trace.admissions.map((x) => x.incident)).toEqual(['W21-Sat/C21-B-2', 'W21-Sat/C21-B-3']);
  expect(b.trace.admissions.map((x) => x.incident)).toEqual(['W21-Sat/C21-B-3', 'W21-Sat/C21-B-2']);
  for (const t of [a, b]) {
    expect(t.trace.admissions.map((x) => x.amount)).toEqual([-137154, -137154]);
    expect(t.trace.discharges.map((x) => x.seq)).toEqual([1972, 1973]);
    for (const [i, d] of t.trace.discharges.entries()) {
      const q = t.trace.admissions[i]!;
      expect([d.use, d.action, d.charge]).toEqual([q.use, q.action, q.id]);
      expect(t.trace.movements.find((x) => x.id === d.posting)?.charge).toEqual(q.id);
    }
  }
});
it('distinguishes a quote, successful and failed payments, a paid remedy and free or declined action', () => {
  expect(all[0]!.trace.actions[0]!.quoted).toBe(55775);
  expect(all[2]!.trace.actions[0]!.outcome).toBe('paid_off');
  expect(all[3]!.trace.actions[0]!.outcome).toBe('bluff_called');
  expect(all[2]!.trace.admissions[0]).toMatchObject({ party: 'C0034', amount: -55775, incident: null });
  expect(all[3]!.trace.admissions[0]).toMatchObject({ party: 'C0016', amount: -234243, incident: null });
  expect(all[1]!.trace.admissions[0]!.inputs).toMatchObject({
    crew: 12,
    rent: 108000,
    travel: 19154,
    production: 10000,
  });
  expect(all[7]!.trace.actions.map((x) => x.outcome)).toEqual(['free', 'declined']);
  expect(all[6]!.trace.admissions[0]!.incident).toBe('W21-Sat/C21-B-3');
});
it('refuses missing or ambiguous producer sites', () => {
  expect(() => attachTaps('')).toThrow(/anchor/);
});
it('retains the live guarantee terms and status at the payroll call site', () => {
  for (const t of all) {
    const pay = t.trace.payroll;
    expect(pay.map((x) => [x.id, -x.deal.guarantee])).toEqual(
      t.result.ledger.filter((l) => l.account === 'guarantee').map((l) => [l.party, l.amount]),
    );
    expect(pay.every((x) => x.deal.key && x.status !== 'away' && x.status !== 'suspended')).toBe(true);
  }
  expect(all[1]!.trace.payroll.find((x) => x.id === 'C0034')).toBeUndefined();
});

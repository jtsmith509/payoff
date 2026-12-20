import { it, expect } from 'vitest';
import { play } from '../../src/special/scenarios';
it('keeps mixed raises and cuts in order even with no net cash movement', () => {
  const r = play('wash')[1]!.result;
  expect(r.ledger.filter((e) => e.account === 'event_budget').map((l) => l.amount)).toEqual([-42500, 42500]);
  expect(r.world.history.at(-1)).toMatchObject({ oneTime: 42500, oneTimeIn: 42500 });
});
it('loses the revised promotional effect when a booked Classic cannot run without charging twice', () => {
  const final = play('cancel').at(-1)!;
  expect(
    final.result.events.find((e) => e.type === 'show_cancelled' && e.day === 'Sat')?.payload.prepaidEventBudget,
  ).toBe(245000);
  expect(final.result.ledger.some((l) => l.day === 'Sat' || l.account === 'event_budget')).toBe(false);
  expect(final.result.summary.cards.big!.matches.length).toBeGreaterThan(0);
});
it('captures a manager fee even when the permitted result never occurred', () => {
  const a = play('permission')[4]!;
  expect(a.result.events.find((e) => e.type === 'visitor')?.payload).toMatchObject({ agreed: true, fee: 50000 });
  expect(a.result.ledger.find((l) => l.account === 'attraction_fee')?.amount).toBe(-75000);
  expect(
    a.result.events.find((e) => e.type === 'match_result' && e.participants.includes('C0032'))?.payload.winnerId,
  ).toBe('C0032');
});
it('uses an actual return match for an agreed loss', () => {
  const x = play('return')[4]!;
  const a = x.result.events.find((e) => e.type === 'visitor')!.payload;
  expect(a.agreed).toBe(true);
  expect(
    x.result.events.find((e) => e.type === 'match_result' && e.participants.includes(String(a.wrestlerId)))?.payload
      .winnerId,
  ).toBe(a.local);
});
it('refunds hiring authority before a new charge, with no equivalent cash entry', () => {
  const x = play('replace')[0]!;
  expect(
    x.result.events.filter((e) => ['retirement', 'allowance_refund', 'hire'].includes(e.type)).map((e) => e.type),
  ).toEqual(['retirement', 'allowance_refund', 'hire']);
  expect(x.result.world.promotion!.allowance!.left).toBe(0);
  expect(x.result.ledger.some((l) => Math.abs(l.amount) === 500000 && l.party)).toBe(false);
});
it('retains an invalid overdraft separately from a decision not to hire', () => {
  const x = play('release')[0]!;
  expect(x.invalid[0]!.result.message).toMatch(/allowance/);
  expect(x.result.events.some((e) => e.type === 'allowance_refund')).toBe(false);
});

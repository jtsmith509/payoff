import { it, expect } from 'vitest';
import { prepare, native, shadowEdit } from '../../src/replies/reference';
it('reproduces the existing 49/51 discrepancy on the same legal refusal', () => {
  const a = prepare(49),
    b = prepare(51);
  expect([a.decision.key, b.decision.key]).toEqual(['refusal:C23-L-6:W08', 'refusal:C23-L-6:W08']);
  expect(a.terms).toEqual(b.terms);
  expect(a.terms).toMatchObject({ reliability: 'doubts', payoffCost: 15000 });
  expect(a.advice.suggests).toBe('threaten');
  expect(a.advice).toEqual(b.advice);
  expect([a.decision.proposal, b.decision.proposal]).toEqual(['threaten', 'call_bluff']);
  for (const p of [a, b]) {
    const m = native(p, 'manual'),
      d = native(p, 'delegate');
    expect(m.response).toBe('threaten');
    expect(d.response).toBe(p.decision.proposal);
    expect(m.event.payload.response).toBe(m.response);
    expect(Object.keys(d.result.world.rng)).toHaveLength(12);
  }
});
it('shows that the Shadow edit reuses the lookup key on a materially different offer', () => {
  const x = shadowEdit();
  expect(x.before.key).toBe(x.after.key);
  expect(x.before.situation).toMatchObject({ opponentId: 'C0015', finish: 'clean', payoffCost: 55775 });
  expect(x.after.situation).toMatchObject({ opponentId: 'C0031', finish: 'dirty', payoffCost: 55775 });
  expect(x.debit.amount).toBe(-55775);
  expect(x.disposition).toBe('requires-new-reply');
});

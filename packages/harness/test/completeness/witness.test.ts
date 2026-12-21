import { it, expect } from 'vitest';
import { capture } from '../../src/cash/capture';
import { probe, reconcile } from '../../src/completeness/witness';
it('rejects a missing modeled motive, a silent check and a crossed same-value cause before writing', async () => {
  const weeks = await capture();
  const replay = await probe();
  const inputs = weeks.map((x) => ({ name: x.name, opening: x.opening, answers: x.answers, result: x.result }));
  const a = inputs[0]!,
    both = inputs[5]!;
  for (const x of [a, both]) reconcile(x, replay(x));
  const missing = replay(a, 'motive');
  expect(() => reconcile(a, missing)).toThrow(/stake/);
  const silent = replay(a, 'silent');
  expect(() => reconcile(a, silent)).toThrow(/check/);
  expect(() => reconcile(both, replay(both, 'cause'))).toThrow(/origin/);
  const bad = replay(both);
  [bad.payments[0]!.origin, bad.payments[1]!.origin] = [bad.payments[1]!.origin, bad.payments[0]!.origin];
  expect(() => reconcile(both, bad)).toThrow(/origin/);
}, 30000);

import { it, expect } from 'vitest';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { observer } from '../../src/special/observe';
import { archive, pack, admit } from '../../src/special/archive';
it('rejects a detached origin even if the amount is right', async () => {
  const r = pack([(await observer())('road')])[0]!;
  const copy = structuredClone(r);
  (copy.items.find((i) => i.kind === 'posting' && i.type === 'attraction_fee')!.value as { cause: string }).cause =
    'road/W1-Tue';
  expect(() => admit(r, copy)).toThrow('evidence road/book/');
});
it('checks negative evidence in a transaction and reconstructs on a new connection', async () => {
  const frames = (await observer())('decline');
  const r = await archive(mkdtempSync(join(tmpdir(), 'payoff-special-')), [frames]);
  expect(r.failures.some((f) => f.path === 'exits.0.leaving')).toBe(true);
  expect(r.restored).toStrictEqual([frames]);
}, 15000);

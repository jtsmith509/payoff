import { beforeAll, expect, it } from 'vitest';
import { observer } from '../../src/contracts/observe';
import { qualify } from '../../src/contracts/proof';
import { paths, champ } from '../../src/contracts/scenarios';
let run: Awaited<ReturnType<typeof observer>>;
beforeAll(async () => {
  run = await observer();
});
it('checks every session and all producer records against clean sources before packing', () => {
  for (const path of paths) {
    const f = run(path);
    const refs = qualify(f);
    expect(refs).toStrictEqual(f);
    expect(refs[0]!.trace).not.toBe(f[0]!.trace);
  }
}, 30000);
it('detects a missing private draw even when a counter still signs at the same price', () => {
  const f = run('counter');
  f[6]!.trace.rounds[0]!.check = null;
  expect(() => qualify(f)).toThrow('counter/36/rounds');
});
it('rejects a false issuer and a false deal identity with the same cash close', () => {
  const a = run('wire');
  a[1]!.trace.mail = a[1]!.trace.mail.filter((m) => m.claim !== 'jumped');
  expect(() => qualify(a)).toThrow('wire/32/mail');
  const b = run('let_go');
  b[6]!.trace.pay.find((x) => x.worker === champ)!.deal = {
    ...b[6]!.trace.pay.find((x) => x.worker === champ)!.deal,
    key: 'C0023/2',
  };
  expect(() => qualify(b)).toThrow('let_go/36/pay');
});
it('rejects a coherent pre-pack substitution of the scripted negotiation, including its output', () => {
  const a = run('accept');
  a[6] = { ...run('counter')[6]!, path: 'accept' };
  expect(() => qualify(a)).toThrow('accept/36/session');
});

import { expect, it } from 'vitest';
import { source } from '../../src/contracts/proof';
import { history } from '../../src/contracts/history';
import { champ } from '../../src/contracts/scenarios';

it('follows the paid champion through actual departure, vacancy and succession', () => {
  const a = history(source('refused'));
  const w = a[6]!;
  expect(w.actions[0]).toMatchObject({
    id: 'refused/E2212',
    worker: champ,
    notice: 'refused/E1938',
    method: 'refused',
    decision: 'refused/36/choice/1',
    replacement: null,
  });
  const pay = w.postings.filter((p) => p.worker === champ);
  expect(pay.every((p) => p.authority === 'refused/C0023/1')).toBe(true);
  expect(pay.filter((p) => p.matches.length)).toHaveLength(5);
  expect(a[7]!.exits[0]).toMatchObject({
    trigger: 'refused/E2212',
    id: 'refused/E2276',
    lastPay: pay.map((p) => p.seq),
  });
  expect(a[7]!.titles[0]).toMatchObject({ trigger: 'refused/E2276', prior: 'refused/E1853' });
  expect(a[8]!.titles[0]).toMatchObject({ prior: 'refused/E2281', holder: 'C0025' });
});
it('keeps repeated native signing keys scoped to their own path and never bills the unsent ask', () => {
  const b = history(source('counter'))[6]!,
    c = history(source('raise'))[1]!;
  expect(b.actions[0]!.replacement).toBe('counter/C0023/2');
  expect(c.actions[0]!.replacement).toBe('raise/C0023/2');
  expect(b.postings.find((p) => p.worker === champ && p.account === 'guarantee')).toMatchObject({
    amount: -28000,
    origin: 'counter/E2212',
    authority: 'counter/C0023/2',
  });
  expect(b.actions[0]!.reply?.situation.ask.guarantee).toBe(30000);
});
it('links an attributed departure to a private risk test and the right delivered fact', () => {
  const h = history(source('wire'))[1]!;
  expect(h.exits[0]).toMatchObject({ trigger: 'wire/31/risk/C0025', office: 'X1' });
  expect(h.claims.find((m) => m.claim === 'jumped')).toMatchObject({
    sender: 'X1',
    source: h.exits[0]!.id,
    channel: 'telegram',
  });
});
it('retains earned gate shares even if the worker is away by payroll', () => {
  const w = history(source('accept'))[4]!;
  expect(w.postings.filter((p) => p.worker === 'C0042').map((p) => p.account)).toEqual(Array(5).fill('payoff'));
});

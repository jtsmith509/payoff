import { expect, it } from 'vitest';
import { seal, admit, manifest, validatePolicy, type Pack } from '../../src/completeness/contract';
const example = (): Pack => ({
  key: 'shadow',
  ops: [{ n: 1, id: 'r1', meta: '{}', patch: '[]', point: '{}' }],
  rows: [
    {
      n: 1,
      pos: 0,
      address: 'motives',
      kind: 'source',
      type: 'call',
      body: '{"stake":"grudge","counter":0,"who":null}',
      release: null,
    },
    {
      n: 1,
      pos: 1,
      address: 'E1',
      kind: 'event',
      type: 'contact_call',
      body: '{"id":"E1","type":"contact_call"}',
      release: null,
    },
  ],
});
const families = ['source', 'event', 'delivery'];
it('binds the version before play and cannot certify a self-consistent omission', () => {
  expect(() => seal(example())).toThrow(/reference/);
  expect(() => validatePolicy('legacy', 'source')).toThrow(/policy/);
  expect(() => validatePolicy('optional', 'source')).toThrow(/policy/);
});
it('requires explicit empty families, exact content, presence, scope and order', () => {
  const m = manifest(example(), families);
  expect(m.map((x) => x.count)).toEqual([1, 1, 0]);
  expect(() => admit(example(), example(), m.slice(0, 2), families)).toThrow(/inventory/);
  for (const body of ['{"counter":0,"who":null}', '{"stake":"grudge","who":null}', '{"stake":"grudge","counter":0}']) {
    const x = example();
    x.rows[0]!.body = body;
    expect(() => admit(example(), x, manifest(x, families), families)).toThrow(/motives/);
  }
  const x = example();
  x.rows.reverse();
  expect(() => admit(example(), x, m, families)).toThrow(/order/);
  const bad = example();
  bad.key = 'cash';
  expect(() => admit(example(), bad, m, families)).toThrow(/scope/);
});
it('accepts a lossless isolated comparison and rejects a private release or a state change', () => {
  const x = example(),
    m = manifest(x, families);
  expect(() => admit(x, example(), m, families)).not.toThrow();
  const leaked = example();
  leaked.rows[0]!.release = 'owner';
  expect(() => admit(x, leaked, m, families)).toThrow(/release/);
  const changed = example();
  changed.ops[0]!.point = '{"week":1}';
  expect(() => admit(x, changed, m, families)).toThrow(/checkpoint/);
});

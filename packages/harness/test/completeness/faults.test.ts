import { it, expect } from 'vitest';
import { corrupt, examples } from '../../src/completeness/faults';
import { admit, keys, type Pack } from '../../src/completeness/contract';
it('recounts damaged candidates without touching the source and challenges all ten exports', () => {
  expect([...new Set(examples.map((t) => t.key))].sort()).toEqual([...keys].sort());
  const p: Pack = {
    key: 'shadow',
    ops: [{ n: 1, id: 'r1', meta: '{}', patch: '[]', point: null }],
    rows: [
      {
        n: 1,
        pos: 0,
        address: 'w21/source/call',
        kind: 'source',
        type: 'call',
        body: '{"stake":"grudge"}',
        release: null,
      },
    ],
  };
  const x = corrupt(p, examples.find((e) => e.address === 'w21/source/call')!);
  expect(x.p.rows[0]!.body).toBe('{}');
  expect(p.rows[0]!.body).toContain('grudge');
  expect(() => admit(p, x.p, x.index)).toThrow(/stake/);
});

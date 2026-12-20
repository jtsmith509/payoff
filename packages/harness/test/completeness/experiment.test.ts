import { it, expect } from 'vitest';
import { crossCheck } from '../../src/completeness/experiment';
import type { Pack } from '../../src/completeness/contract';
it('rejects a balanced but incorrectly linked discharge against the independent queue', () => {
  const cash: Pack = {
    key: 'cash',
    ops: [],
    rows: [
      {
        n: 1,
        pos: 0,
        address: 'both/books/1972',
        kind: 'posting',
        type: 'make_it_right',
        release: null,
        body: JSON.stringify({ line: { seq: 1972, amount: -137154 }, charge: 'both/charge/other' }),
      },
    ],
  };
  expect(() =>
    crossCheck(cash, 'both', { calls: [], checks: [], payments: [{ seq: 1972, amount: -137154, origin: 'case' }] }),
  ).toThrow(/queue/);
});

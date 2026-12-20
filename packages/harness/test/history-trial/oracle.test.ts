import { it, expect } from 'vitest';
import { incidentCase } from '../../src/history-trial/fixtures';
import { compareCase } from '../../src/history-trial/oracle';
import { variants } from '../../src/history-trial/layouts';
import { scale, trialMatrix } from '../../src/history-trial/workloads';
it('sameCountWrongCauseFails', () => {
  const { expected: e } = incidentCase();
  const o = structuredClone(e);
  for (const [id, other] of [
    ['debitA', 'debitB'],
    ['debitB', 'debitA'],
  ] as const) {
    const row = { kind: 'debit', key: id, type: 'debit', value: { amount: -50, cause: id + '-act' } };
    e.inventory.push(row);
    o.inventory.push({ ...row, value: { amount: -50, cause: other + '-act' } });
  }
  o.inventory.find((i) => i.key === 'pair')!.value = { from: 'Rain', to: 'Jade', value: -7 };
  expect(compareCase(e, o).map((d) => d.address)).toEqual(['pair', 'debitA', 'debitB']);
  for (const key of ['motive', 'cancel', 'tour', 'absence', 'lineage', 'replyB', 'term']) {
    const bad = structuredClone(e);
    bad.inventory.find((i) => i.key === key)!.value = null;
    expect(compareCase(e, bad)).toEqual([{ name: e.name, address: key, condition: 'value' }]);
  }
});
it('orderAndPresenceSurvive', () => {
  const e = incidentCase().expected;
  for (const val of [null, 0, false]) {
    const o = structuredClone(e);
    o.state.extra = val;
    expect(compareCase(e, o).map((d) => d.address)).toEqual(['state']);
  }
  const copy = structuredClone(e);
  copy.inventory.reverse();
  expect(compareCase(e, copy)[0]?.condition).toBe('order');
  expect(compareCase(e, { ...e, disposableIds: [7] })).toEqual([]);
  expect(compareCase(e, { ...e, pages: { public: ['private'] } }).map((d) => d.address)).toEqual(['pages']);
  expect(variants).toHaveLength(6);
  expect(trialMatrix().length).toBeGreaterThanOrEqual(9);
  const [first, second] = [...scale(2, 10)];
  expect(first!.items.length).toBeGreaterThan(2000);
  expect(second!.prior).toBe(1);
});
it('delegation does not use private willingness', () => {
  const cases = incidentCase().expected.inventory.filter((i) => i.kind === 'advice');
  expect(cases.map((i) => i.value)).toEqual(
    [49, 51].map((w) => ({ private: w, band: 'Doubts', method: 'Old-Schooler', action: 'threaten' })),
  );
});
it('preserves actual people and draw order at the first checkpoint', async () => {
  const { prefix } = await import('../../src/history-trial/oracle');
  const e = prefix(1);
  expect(e.state).toEqual({ roster: ['Jade', 'Rain', 'Shadow'], rng: [8, 5] });
  for (const state of [
    { ...e.state, roster: ['Jade', 'Rain', 'Rain'] },
    { ...e.state, rng: [5, 8] },
  ]) {
    expect(compareCase(e, { ...e, state }).map((d) => d.address)).toEqual(['state']);
  }
});

import { it, expect } from 'vitest';
import { summarize, percentiles, type TrialResult } from '../../src/history-trial/report';

const samples = Array.from({ length: 30 }, (_, n) => n + 1);
const valid: TrialResult = {
  host: 'native',
  build: '22',
  layout: 'group',
  interval: 13,
  workload: 'reference-416',
  errors: [],
  integrity: true,
  metrics: { resume: samples, page: samples, settle: samples },
  checked: 416,
  required: 416,
};
it('failedTrialCannotWin', () => {
  const [bad, incomplete, short, slow] = summarize([
    { ...valid, integrity: false },
    { ...valid, checked: 415 },
    { ...valid, metrics: { ...valid.metrics, page: [1] } },
    { ...valid, metrics: { ...valid.metrics, page: samples.map(() => 400) } },
  ]);
  expect([bad!.decision, incomplete!.decision, short!.decision, slow!.decision]).toEqual([
    'reject',
    'unproved',
    'unproved',
    'measure again',
  ]);
  expect(summarize([{ ...valid, errors: ['bad link'] }])[0]!.decision).toBe('reject');
});
it('percentilesArePerHost', () => {
  expect(percentiles(samples)).toEqual({ count: 30, median: 15, p95: 29, max: 30 });
  expect(
    summarize([valid, { ...valid, host: 'other', metrics: { ...valid.metrics, page: samples.map(() => 4) } }]).map(
      (x) => x.timings.page?.p95,
    ),
  ).toEqual([29, 4]);
});
it('a lone fast run cannot qualify a configuration', () => {
  expect(summarize([valid])[0]!.decision).toBe('within timing budget');
  const edited = { ...valid, workload: 'edited-416', errors: ['missing settlement'] };
  expect(summarize([valid, edited]).map((r) => r.decision)).toEqual(['within timing budget', 'reject']);
});
it('reports missing mandatory runs and isolates verification files per host', async () => {
  const { omitted, checkName } = await import('../../src/history-trial/report');
  expect(omitted(['reference-416', 'edited-416'], [valid])).toEqual(['edited-416']);
  expect(checkName('webkit', 'case', 52)).not.toBe(checkName('firefox', 'case', 52));
});

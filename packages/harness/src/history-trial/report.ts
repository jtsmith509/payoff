import type { Variant } from './layouts';

export type Metric = 'resume' | 'page' | 'settle';
export type TrialResult = Variant & {
  host: string;
  build: string;
  workload: string;
  checked: number;
  required: number;
  integrity: boolean;
  errors: string[];
  metrics: Record<Metric, number[]>;
  notes?: Record<string, unknown>;
};
export function percentiles(ms: number[]) {
  if (!ms.length) return null;
  const sorted = [...ms].sort((a, b) => a - b);
  const q = (p: number) => sorted[Math.ceil(p * sorted.length) - 1]!;
  return { count: ms.length, median: q(0.5), p95: q(0.95), max: q(1) };
}
export const checkName = (host: string, locator: string, n: number) => locator + '-check-' + host + '-' + n;
export const omitted = (cases: string[], observed: TrialResult[]) =>
  cases.filter((name) => !observed.some((r) => r.workload === name));
export function summarize(results: TrialResult[]) {
  return results.map((r) => {
    const timings = {
      resume: percentiles(r.metrics.resume),
      page: percentiles(r.metrics.page),
      settle: percentiles(r.metrics.settle),
    };
    const invalid = Object.values(r.metrics)
      .flat()
      .some((t) => !Number.isFinite(t) || t < 0);
    const bad = !r.integrity || r.errors.length || invalid;
    const missing = !r.required || r.checked !== r.required;
    const timed = r.workload.endsWith('-416');
    const short = timed && Object.values(timings).some((t) => !t || t.count < 30);
    const slow =
      timed &&
      timings.resume &&
      timings.page &&
      timings.settle &&
      (timings.resume.p95 > 3000 || timings.page.p95 > 150 || timings.settle.p95 > 300);
    const decision = bad
      ? 'reject'
      : missing || short
        ? 'unproved'
        : slow
          ? 'measure again'
          : timed
            ? 'within timing budget'
            : 'integrity only';
    return { ...r, timings, decision };
  });
}

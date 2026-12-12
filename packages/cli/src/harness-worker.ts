/** A harness worker thread: runs jobs `{ seed, years, variant, overrides, label }` and posts back each run's observations and time. */
import { parentPort } from 'node:worker_threads';
import { loadPinnedConstants, validateConstants } from '@payoff/constants';
import { runSeed, type Variant } from '@payoff/harness';

export interface HarnessJob {
  readonly seed: number;
  readonly years: number;
  readonly variant: Variant;
  readonly label: string;
  readonly overrides: Readonly<Record<string, number>>;
  /** The stock world under the finishes rules (D207). */
  readonly finishes?: boolean;
  /** The stock world under the promo rules (D211). */
  readonly promos?: boolean;
}

const base = loadPinnedConstants();
parentPort!.on('message', (job: HarnessJob | null) => {
  if (job === null) { parentPort!.close(); return; }
  const c = Object.keys(job.overrides).length ? validateConstants({ ...base, ...job.overrides }) : base;
  const t0 = performance.now();
  const obs = runSeed(job.seed, job.years, job.variant, c, job.label, job.finishes === true, job.promos === true);
  parentPort!.postMessage({ job, obs, ms: performance.now() - t0 });
});

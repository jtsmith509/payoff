/**
 * `sim harness` (brief §6 step 13, §7, §7a): many seeds in summary mode on
 * parallel worker threads, then the calibration report.
 *
 *   pnpm sim harness --seeds 1-100 [--years 30] [--workers 4] [--fixed-price-seeds 1-20]
 *                    [--rerun KEY=VALUE ...] [--rerun-seeds 1-20] [--out out/harness]
 *
 * Writes harness.csv (a row per run), observations.jsonl (each run's raw observations), metrics.json,
 * calibration-report.md and benchmark.json. Controlled reruns change the listed constants on the same seeds.
 */
import { writeFileSync } from 'node:fs';
import { cpus, platform, release } from 'node:os';
import { join } from 'node:path';
import { Worker } from 'node:worker_threads';
import { loadPinnedConstants, constantsHash, validateConstants } from '@payoff/constants';
import { ENGINE_VERSION, RULESET_VERSION, STANDARD_SCENARIO } from '@payoff/engine';
import { aggregate, controlledAging, renderReport, type Aggregate, type SeedObservations } from '@payoff/harness';
import { CsvWriter, ensureDir } from './outputs';
import type { HarnessJob } from './harness-worker';

export interface HarnessOptions {
  readonly seeds: readonly number[];
  readonly years: number;
  readonly workers: number;
  readonly fixedPriceSeeds: readonly number[];
  /** Each rerun changes one or more constants together. */
  readonly reruns: ReadonlyArray<Readonly<Record<string, number>>>;
  readonly rerunSeeds: readonly number[];
  readonly out: string;
  /** Every run under the finishes rules (D207). */
  readonly finishes?: boolean;
  /** Every run under the promo rules (D211). */
  readonly promos?: boolean;
}

interface Done { job: HarnessJob; obs: SeedObservations; ms: number }

async function runJobs(jobs: readonly HarnessJob[], workers: number, onDone: (d: Done) => void): Promise<void> {
  const queue = [...jobs];
  const n = Math.max(1, Math.min(workers, queue.length));
  await Promise.all(Array.from({ length: n }, () => new Promise<void>((resolve, reject) => {
    const w = new Worker(new URL('./harness-worker.ts', import.meta.url), { execArgv: ['--import', 'tsx'] });
    const next = () => w.postMessage(queue.shift() ?? null);
    w.on('message', (d: Done) => { onDone(d); next(); });
    w.on('error', reject);
    w.on('exit', () => resolve());
    next();
  })));
}

export async function runHarness(o: HarnessOptions): Promise<Aggregate> {
  const c = loadPinnedConstants();
  const out = ensureDir(o.out);
  const rules = { ...(o.finishes ? { finishes: true } : {}), ...(o.promos ? { promos: true } : {}) };
  const jobs: HarnessJob[] = [
    ...o.seeds.map((seed) => ({ seed, years: o.years, variant: 'owner' as const, label: 'base', overrides: {}, ...rules })),
    ...o.fixedPriceSeeds.map((seed) => ({ seed, years: o.years, variant: 'fixed-price' as const, label: 'fixed-price', overrides: {}, ...rules })),
    ...o.reruns.flatMap((set) => o.rerunSeeds.map((seed) => ({ seed, years: o.years, variant: 'owner' as const, label: rerunLabel(set), overrides: set, ...rules }))),
  ];
  const results: Done[] = [];
  const t0 = performance.now();
  let done = 0;
  await runJobs(jobs, o.workers, (d) => {
    results.push(d);
    done++;
    if (done % 10 === 0 || done === jobs.length) process.stdout.write(`  ${done}/${jobs.length} runs\r`);
  });
  const wall = performance.now() - t0;
  process.stdout.write('\n');
  const order = (a: Done, b: Done) => (a.job.label < b.job.label ? -1 : a.job.label > b.job.label ? 1 : a.job.seed - b.job.seed);
  results.sort(order);
  const of = (label: string) => results.filter((r) => r.job.label === label).map((r) => r.obs);
  const base = of('base');
  const agingBase = controlledAging(c);
  const agg = aggregate(base, of('fixed-price'), agingBase);
  const seedsUsed = new Set(o.rerunSeeds);
  const baselineSubset = aggregate(base.filter((r) => seedsUsed.has(r.identity.seed)), [], agingBase);
  const reruns = o.reruns.map((set) => {
    const keys = Object.keys(set);
    return {
      key: keys.join(', '), value: keys.length === 1 ? set[keys[0]!]! : NaN, set, from: keys.length === 1 ? (c[keys[0] as keyof typeof c] as number) : NaN,
      fromSet: Object.fromEntries(keys.map((k) => [k, c[k as keyof typeof c] as number])), baseline: baselineSubset, variant: aggregate(of(rerunLabel(set)), [], controlledAging(validateConstants({ ...c, ...set }))),
    };
  });

  // outputs
  const identity = { scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(c) };
  const csv = new CsvWriter(out, 'harness.csv', ['label', 'seed', 'scenario', 'engine', 'ruleset', 'constants', 'archetype', 'competent_owner', 'weeks_run', 'status', 'fold_week', 'final_cash_cents', 'refusals', 'called_bluffs', 'double_crosses', 'retirements', 'departures', 'releases', 'signings', 'unsigned', 'roster_shortages'], `harness: one row per run; ${identityText(identity)}`);
  for (const r of results) {
    const x = r.obs;
    const exits = (e: string) => x.careers.filter((k) => k.exit === e).length;
    csv.row({
      label: r.job.label, seed: x.identity.seed, scenario: x.identity.scenarioId, engine: x.identity.engineVersion, ruleset: x.identity.rulesetVersion, constants: x.identity.constantsHash,
      archetype: x.archetype, competent_owner: x.competentOwner, weeks_run: x.weeksRun, status: x.status, fold_week: x.foldWeek, final_cash_cents: x.finalCashCents,
      refusals: Object.values(x.refusals).reduce((a, b) => a + b, 0), called_bluffs: x.calledBluffs, double_crosses: x.doubleCrosses,
      retirements: exits('retirement'), departures: exits('departure'), releases: exits('release'), signings: Object.values(x.signings).reduce((a, b) => a + b, 0), unsigned: x.unsignedExpiries, roster_shortages: x.rosterShortages,
    });
  }
  csv.close();
  writeFileSync(join(out, 'observations.jsonl'), results.map((r) => JSON.stringify({ label: r.job.label, ...r.obs })).join('\n') + '\n');
  writeFileSync(join(out, 'metrics.json'), JSON.stringify({ identity, seeds: o.seeds.length, years: o.years, aggregate: agg, reruns }, null, 2) + '\n');
  const perWorld = results.filter((r) => r.job.label === 'base').map((r) => (r.ms / Math.max(1, r.obs.weeksRun)) * 1560 / 1000);
  const bench = {
    note: 'Timings are not deterministic and are not part of the run outputs.',
    machine: { cpu: cpus()[0]?.model ?? 'unknown', cores: cpus().length, platform: platform(), release: release(), node: process.version },
    workers: o.workers, mode: 'summary (harness)', runs: results.length, wallSeconds: wall / 1000,
    secondsPer30YearWorld: { median: [...perWorld].sort((a, b) => a - b)[Math.floor(perWorld.length / 2)] ?? null, mean: perWorld.reduce((a, b) => a + b, 0) / Math.max(1, perWorld.length) },
  };
  writeFileSync(join(out, 'benchmark.json'), JSON.stringify(bench, null, 2) + '\n');
  writeFileSync(join(out, 'calibration-report.md'), renderReport({ identity, constants: c, years: o.years, aggregate: agg, reruns, benchmark: bench, rerunSeeds: o.rerunSeeds.length, fixedPriceSeeds: o.fixedPriceSeeds.length }));
  return agg;
}

export function rerunLabel(set: Readonly<Record<string, number>>): string {
  return Object.entries(set).map(([k, v]) => `${k}=${v}`).join(',');
}

function identityText(id: { scenarioId: string; engineVersion: string; rulesetVersion: string; constantsHash: string }): string {
  return `scenario=${id.scenarioId} engine=${id.engineVersion} ruleset=${id.rulesetVersion} constants=${id.constantsHash}`;
}

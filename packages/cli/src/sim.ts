/**
 * The `sim` command (brief §7, §6 step 12).
 *
 *   pnpm sim run --seed 1 [--seeds 1-10 | 1,4,9] [--years 30] [--mode full|summary] [--out out]
 *   pnpm sim replay --dir out/seed-1 --week 523
 *
 * `run` writes each seed to <out>/seed-<n>/ and, in summary mode, a harness.csv row per seed to
 * <out>/harness.csv. Timings go to <out>/benchmark.json (with the machine, worker count and mode);
 * every other output is byte-identical for the same run identity.
 */
import { writeFileSync } from 'node:fs';
import { cpus, platform, release } from 'node:os';
import { join } from 'node:path';
import { loadPinnedConstants } from '@payoff/constants';
import { CsvWriter, ensureDir, identityLine } from './outputs';
import { HARNESS_COLUMNS, harnessRow, parseSeeds, runWorld, type OutputMode } from './run';
import { replay } from './replay';

function arg(args: readonly string[], name: string): string | undefined {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : undefined;
}

function main(argv: readonly string[]): number {
  const [cmd, ...args] = argv;
  const c = loadPinnedConstants();
  if (cmd === 'run') {
    const seeds = parseSeeds(arg(args, 'seeds') ?? arg(args, 'seed') ?? '1');
    const years = Number(arg(args, 'years') ?? 30);
    const mode = (arg(args, 'mode') ?? (seeds.length > 1 ? 'summary' : 'full')) as OutputMode;
    if (mode !== 'full' && mode !== 'summary') throw new Error(`--mode must be full or summary, got ${mode}`);
    if (!(years > 0)) throw new Error(`--years must be positive, got ${years}`);
    const out = ensureDir(arg(args, 'out') ?? 'out');
    const harness = mode === 'summary' ? new CsvWriter(out, 'harness.csv', HARNESS_COLUMNS, `harness: one row per run; seeds ${seeds.length}; each row carries its run identity`) : null;
    const timings: Array<{ seed: number; ms: number; weeks: number }> = [];
    for (const seed of seeds) {
      const t0 = performance.now();
      const s = runWorld({ seed, years, mode, dir: join(out, `seed-${seed}`), constants: c });
      const ms = performance.now() - t0;
      timings.push({ seed, ms: Math.round(ms), weeks: s.weeksRun });
      harness?.row(harnessRow(s));
      console.log(`seed ${seed}: ${s.status} after ${s.weeksRun} weeks, cash $${(s.finalCashCents / 100).toFixed(2)}, owner ${s.archetype} (${(ms / 1000).toFixed(2)} s)  [${identityLine(s.identity)}]`);
    }
    harness?.close();
    writeFileSync(join(out, 'benchmark.json'), JSON.stringify({
      note: 'Timings are not deterministic and are not part of the run outputs.',
      machine: { cpu: cpus()[0]?.model ?? 'unknown', cores: cpus().length, platform: platform(), release: release(), node: process.version },
      workers: 1, mode, years, runs: timings,
      meanSecondsPer30Years: timings.reduce((a, t) => a + t.ms / Math.max(1, t.weeks), 0) / timings.length * 1560 / 1000,
    }, null, 2) + '\n');
    return 0;
  }
  if (cmd === 'replay') {
    const dir = arg(args, 'dir');
    const week = Number(arg(args, 'week'));
    if (!dir) throw new Error('replay needs --dir <run directory>');
    const r = replay(dir, week, c);
    for (const x of r.checks) console.log(`ok  ${x}`);
    for (const x of r.problems) console.error(`FAIL ${x}`);
    console.log(r.ok ? `replay of week ${week}: identical (${r.events.length} events → ${join(dir, `replay-week-${week}.jsonl`)})` : `replay of week ${week}: NOT identical`);
    return r.ok ? 0 : 1;
  }
  console.error('usage:\n  sim run --seed N | --seeds 1-10 [--years 30] [--mode full|summary] [--out out]\n  sim replay --dir <run dir> --week W');
  return 2;
}

try {
  process.exitCode = main(process.argv.slice(2));
} catch (e) {
  console.error(`sim: ${(e as Error).message}`);
  process.exitCode = 2;
}

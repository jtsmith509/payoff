# Payoff: A Pro Wrestling Promotion Sim — M1a headless engine

Deterministic, headless TypeScript simulation of a 1950s wrestling territory.
Source documents are in `/design`, in order of precedence: `m1a-overrides.md` (the designer's
confirmed rulings), formula spec v0.3 (behavior), build brief v1.1 (implementation), design doc v0.9 (intent).
Status: **build steps 0–7 complete** (scaffold, core, one complete week with the ledger, world generation, relationships, the match, the economy, ratings over time).

```
pnpm install
pnpm check       # typecheck, lint, tests, generated-docs freshness check
pnpm smoke       # step-1 smoke test with its log output
pnpm gen:docs    # regenerate docs/REGISTRY.md and packages/constants/constants.md
```

- `packages/engine` — pure simulation (no I/O, no host clock or randomness; enforced by tsconfig and ESLint)
- `packages/constants` — `constants.json` (the only place tunable values live), schema, validation, hash
- `packages/cli` — all file I/O (currently the docs generator)
- `packages/harness` — multi-seed harness (step 13)
- `docs/DECISIONS.md` — every resolved ambiguity; *Needs designer decision* first
- `docs/REGISTRY.md` — generated list of every formula

## Running worlds (`sim`)

```bash
pnpm sim run --seed 7 --years 30
```

Runs one seed on the real AI and writes a **full trace** to `out/seed-7/`: `shows.csv`, `matches.csv`, `characters.csv` (weekly snapshots with each observer's estimates), `relationships.csv`, `refusals.csv`, `ledger.csv` (cents), `events.jsonl` and `summary.json`.

```bash
pnpm sim run --seeds 1-100 --years 30 --mode summary
```

Runs many seeds in **summary mode**: a `summary.json` per seed and one `harness.csv` row per seed in `out/`.

```bash
pnpm sim replay --dir out/seed-7 --week 523
```

Re-simulates a recorded run from its identity and checks it reproduces exactly: the world at every year end up to week 523, and week 523's events line for line against `events.jsonl`. It writes `replay-week-523.jsonl` and exits non-zero on any difference. It refuses a run made with another engine version, ruleset, scenario or constants.

Every output records the run identity (seed, scenario, engine and ruleset versions, constants hash): CSVs on a leading `#` line (pandas: `comment='#'`), `events.jsonl` on its first line, and `summary.json` in `identity`. Outputs are byte-identical for the same identity. Timings go to `out/benchmark.json` (machine, worker count, mode), which is not part of the deterministic set.

## The calibration harness

```bash
pnpm sim harness --seeds 1-100 --years 30 --workers 4 --fixed-price-seeds 1-20 --rerun DEPART_BASE=0.0005 --rerun-seeds 1-20
```

Runs every seed in summary mode on worker threads (about 2 minutes for 100 × 30 years on 4 cores) and writes `out/harness/`:
- `harness.csv`: a row per run;
- `observations.jsonl`: each run's raw observations;
- `metrics.json`;
- `calibration-report.md`: every Formula Spec §11.2 measure with its target, value, counts and status, a diagnosis of each miss, and the controlled reruns;
- `benchmark.json`.

`--rerun KEY=VALUE` (repeatable) reruns the `--rerun-seeds` with one constant changed, for controlled comparisons. The current report is [`docs/CALIBRATION-REPORT.md`](docs/CALIBRATION-REPORT.md).


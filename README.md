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

Runs one seed on the real AI and writes a **full trace** to `out/seed-7/`: `shows.csv`, `matches.csv`, `characters.csv` (weekly snapshots with each observer's estimates), `relationships.csv`, `refusals.csv`, `ledger.csv` (cents), `events.jsonl` (the truth log), `facts.jsonl` (what each event discloses and to whom: public, the office, or only those involved) and `summary.json` (with a closing-state digest for every week), plus `runtime.json` (Node/V8 version, platform, arch).

```bash
pnpm sim run --seeds 1-100 --years 30 --mode summary
```

Runs many seeds in **summary mode**: a `summary.json` per seed and one `harness.csv` row per seed in `out/`.

```bash
pnpm sim replay --dir out/seed-7 --week 523
```

Re-simulates a recorded run from its identity and checks what it can against the recording: the closing-state digest of every week up to 523, the full world at every year end, and week 523's events line for line against `events.jsonl`. Each result is labelled **verified** (compared and equal) or **reconstructed** (produced with nothing recorded to compare against, e.g. the events of a summary-mode run). It warns if the recording was made on a different runtime, since float results can differ between Node versions. It writes `replay-week-523.jsonl` (events), `replay-week-523-world.json` (the reconstructed closing world) and `replay-week-523.json` (the manifest), and exits non-zero on any difference. It refuses a run made with another engine version, ruleset, scenario or constants.

Every output records the run identity (seed, scenario, engine and ruleset versions, constants hash): CSVs on a leading `#` line (pandas: `comment='#'`), `events.jsonl` on its first line, and `summary.json` in `identity`. Outputs are byte-identical for the same identity. Timings go to `out/benchmark.json` (machine, worker count, mode) and the runtime to each run's `runtime.json`; neither is part of the deterministic set.

## The three-channel incident (owner prototype)

```bash
pnpm sim incident --seed 7 --week 104
```

Plays one broken finish the way the owner would live it. A wrestler with a past at an outside office breaks a finish. The owner then gets three items:
- the booker's memo that night;
- the town paper the next morning, reporting the result as sport;
- a phone call from his old office, which may or may not be honest.

At the start of the next week the owner decides: fire, suspend, story angle, make it right, or have the booker look into it first (the finding arrives a week later). The run ends with what happened to that case and a labelled panel of the truth the owner never sees: his hidden disposition, the caller's honesty and stake, whether the finding was right, and the exact effects. Without `--choose` it prompts on a terminal (or lets the AI owner decide). With flags: `--choose verify --then fire`, or `--choose suspend:4+right`.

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

`--rerun KEY=VALUE` (repeatable) reruns the `--rerun-seeds` with one constant changed, for controlled comparisons. The current report is [`docs/CALIBRATION-REPORT.md`](docs/CALIBRATION-REPORT.md); `pnpm check:docs` fails if its engine, ruleset or constants hash differs from what ships, so copy a fresh harness report after changing any of them.


## License

Proprietary: © 2026 Joshua Smith, all rights reserved. See [LICENSE](LICENSE). The web build bundles three typefaces under the SIL Open Font License 1.1; their notices and licences are in [third-party/fonts](third-party/fonts). It also bundles Preact (MIT); its licence is in [third-party/preact](third-party/preact).

# World history storage trial

This disposable P0 and P1 study runs separately from the game. It uses trusted generated inputs only. Never load a player save, serve the probe publicly or copy its storage policy into production. The probe uses fresh profiles with a local HTTPS certificate and a loopback-only server. Its ephemeral port stays fixed throughout a given session.

See [Version 255 sources and verified pins](SOURCES-255.md) for the current study baseline and the changes since Version 247. [Review 35A](REVIEW-35A.md) maps cross-device transfer to Part 2.

## Reproduce

Use Node 22.23.5, pnpm 10.28.0, OpenSSL and the workspace lockfile. Install the Playwright browser binaries and their host libraries for the engines being evaluated. Run from the repository root.

```sh
pnpm install --frozen-lockfile
pnpm exec playwright install chromium firefox webkit
pnpm exec vitest run packages/harness/test/history-trial
pnpm check
for host in chromium firefox webkit; do
  TRIAL_BROWSER=$host pnpm exec vitest run packages/harness/test/history-trial/browser.test.ts packages/harness/test/history-trial/recovery.test.ts
done
pnpm exec tsx packages/harness/src/history-trial/measure.ts
TRIAL_MODE=scale TRIAL_VARIANTS=detail13 TRIAL_HOSTS=native pnpm exec tsx packages/harness/src/history-trial/measure.ts
```

The browser tests are opt-in. A normal unit run reports them as skipped. Run each supported browser explicitly before interpreting any timing. A failing or missing check takes precedence over a good measurement. Reproduce time-sensitive observations with other work stopped.

## Controls

- `TRIAL_HOSTS` selects a comma-separated list from `native,chromium,firefox,webkit`. The default runs all four in sequence.
- `TRIAL_VARIANTS` limits the combinations. The six choices are `detail1,detail13,detail52,group1,group13,group52`. The number is the checkpoint interval in weeks. Both layouts preserve the same ordered requests. Detail uses typed columns and a serialized payload per item. Group uses a versioned array per operation and positions for the public history query.
- Default runs include 52 and 416 weeks for the original streams and for those streams with 64 extra synthetic edits each week. The generator uses the pinned Promotion Mode defaults from V4.2 with seed 19688. Display, motive and advice examples in the difficult-week tests are illustrative. The benchmark uses engine world states and events, facts, bookings in submitted answers and signed ledger records. It does not capture everything V4.2 will require at P2.
- `TRIAL_MODE=scale` selects synthetic cases only. `TRIAL_WEEKS=520,1300,2600,1560` can narrow those cases. The 1,560-week case uses ten simultaneous promotions. The others use one. These cases exercise evidence volume with simplified state. Compare capacity separately from reference-engine storage.
- Each run writes its revision, settings, coverage, host capabilities, size breakdowns and timings into a new `out/history-trial/run-*` directory. All career files are disposable. A browser profile can contain hidden synthetic information, so keep it out of shared reports and version control. Treat a row as a timing or integrity observation only. Inspect all sibling workloads and the recovery and transfer tests before recommending any configuration. An unavailable host can appear only in `hosts.json`. Restart the host before evaluating more variants if the browser exits.

## Interpretation

The last 30 settlements span weeks 387 through 416. Each sample opens a new native connection or a new browser worker on the existing file and checks the latest state digest. A cold open includes startup for that connection or worker. OS caches and browser resources may be warm. Read the 25 latest public match claims, compare them with the input stream, stage the next input outside the timer, then time settlement through the returned receipt. Fixture creation, the simulation and transport of fixture input are separate. Report nearest-rank median, p95 and maximum milliseconds per host and workload.

Measure a checked export independently. The probe exports via the local test server with a 4 MiB message limit and a 1 GiB file guard. Export duration includes test transport. This test still buffers the file in memory. Restore duration includes writing a separate file, opening stock native SQLite and validating the resume state. Full historical comparison is timed separately. The browser lag sample estimates the largest excess delay of a 20 ms page timer across the workload. The memory sample is the Node runner's resident set, including fixtures. Neither is a measurement of in-game UI or a device limit.

The fixture contract covers exact retries, stale generations, directed relationships, privacy examples and individual dates. Real OS process kills and worker terminations exercise seven points. A worker that cannot reacquire its own file after termination gets a replacement tab on the same profile and origin. Recovery checks the existing file and receipt before any action. Tests of local admission, handoff and grants use a simulated device profile. No production conversion or award is performed. The full rules and later release conditions remain in [the roadmap](../../../docs/superpowers/plans/2026-12-20-world-history-roadmap.md).

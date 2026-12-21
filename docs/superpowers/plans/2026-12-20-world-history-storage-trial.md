# Payoff world history · Storage trial implementation plan

> **For agentic workers** — After implementation is authorized, use the executing-plans or subagent-driven-development skill for the selected execution method. Track steps with the checkboxes. This plan grants no permission to start.

**Goal** — Establish reproducible reference evidence and find out whether one portable career format can protect acknowledged work and remain practical on actual target devices.

**Architecture** — Keep the trial in the harness. An independent fixture oracle, two candidate physical representations and two adapters share the same inputs. A worker owns browser writes. Native SQLite provides a reference outside the game. The comparison measures exact recovery before speed.

**Tech stack** — Reference Node 22.23.5, pnpm 10.28.0, TypeScript, Vitest, Playwright, native SQLite and SQLite compiled to WebAssembly with origin-private file storage. Initial evaluation choices are Node’s `node:sqlite` and the official SQLite WASM distribution. Confirm their available capabilities and versions during the trial. No production dependency decision is implied.

**Spec** — [V4.2 design and field guide](../specs/2026-12-20-world-history-v4-2-design.md) and [acceptance register WH01–WH18](2026-12-20-world-history-roadmap.md).

## Global constraints

- Scope is P0 and P1 only. No player data, production origin, live save, public bundle, release pipeline or engine behavior change. Use disposable directories and a dedicated browser test origin and profile. Do not exercise loss cases on the user’s real storage.
- Work on a branch with explicit file staging. Check the reference revision against the checkout. Respect the project’s minimum dependency age of 20,160 minutes. Test changes under the pinned build and record actual runtime and SQLite versions for every run.
- Use the same career format per candidate across both adapters, including units, presence, ordering and version checks. Keep device profile authority outside the world. A stock SQLite implementation must be able to open an exported snapshot without a live worker or a database sidecar file.
- Keep no statistic at the expense of original evidence. A modeled omission and a rule that did not run have different meanings. Test outcomes must come from independently declared fixture expectations.
- Run commands below from the repository root only during authorized execution. The paths under `packages/harness/src/history-trial/` and `packages/harness/test/history-trial/` are prospective. Check off a task only with the named evidence. Commit each passing task by its exact files listed below. Do not stage generated databases, test profiles, raw traces or local reports.

## Review focus

1. A writer commits and dies before the result returns. A later retry must return the same receipt after the next week has started. Test in T3 and T5.
2. An omitted roster member and a renamed pair leave row counts plausible. The oracle must reject the altered record or direction. Test in T1 and T2.
3. A browser may accept a persistence request yet fail its next write. The adapter must preserve the prior acknowledged head and permit recovery. Test in T4 and T5.
4. A transferred draft with a pending win reaches its original device again. Play continues with the correct evidence and no revived claim. Test in T5.
5. The fastest layout may have skipped evidence, collapsed null into absence or timed a cached response. Exclude that result. Test in T2 and T6.

---

## Proposed file boundaries and shared contract

In tasks below **src** means `packages/harness/src/history-trial/` and **test** means `packages/harness/test/history-trial/`. Keep trial-only dependencies in `packages/harness/package.json` and `pnpm-lock.yaml`. Existing Vitest discovery includes `packages/*/test/**/*.test.ts`. The probe page and worker are built independently of `packages/web/build.ts`. Scope tooling changes to the harness and make any trial output directory disposable.

| Unit | Responsibility |
|---|---|
| `protocol.ts`, `source-map.ts`, `reference.ts`, `fixtures.ts` | Define case identities, source map and immutable fixture batches. Explicitly separate observed and synthetic content. |
| `oracle.ts`, `workloads.ts`, `layouts.ts` | Independently expected answers and scaling, canonical logical comparison and variant selection |
| `native.ts`, `browser-worker.ts`, `probe.ts` | Isolated host adapters with exactly the same logical operations |
| `faults.ts`, `transfer.ts`, `measure.ts`, `report.ts` | Kill points, validation, workload timing and per-host verdicts |

**Shared vocabulary.** A `TrialCase` pairs an immutable `Workload` with separately specified `ExpectedAnswers`. A workload contains versioned start data and ordered `TrialRequest` values. Each request names its world, branch, prior boundary, generation, request identity, canonical input and required evidence. Each `Observation` contains recovered head, state, draft, receipts, permitted answers and independent item inventory. A `TrialResult` carries case, adapter, layout, interval, versions, repetitions, integrity verdict, failure reason and recorded metrics. Store request identity independently of any auto-incremented row number.

The proposed `TrialStore` contract consists of asynchronous `commit(request: TrialRequest) → Receipt`, `inspect() → Observation`, `exportSnapshot() → Uint8Array` and `close() → void`. Its trial-only open operation accepts an isolated locator, format, host configuration and optional standalone snapshot. Read the actual receipt before retrying. A failed write must distinguish a rejected input, storage failure and an uncertain reply. In the uncertain case reopen and check the old key. Do not submit an alternative action to find out whether the first succeeded.

### T1 · P0 reference inventory and difficult week

**Files** — Create src `protocol.ts`, `source-map.ts`, `reference.ts`, `fixtures.ts` and test `reference.test.ts`. Read the pinned `packages/engine/src/sim/events.ts` and `packages/engine/test/fixtures/territory.ts`. Consume V4.2 Parts 1 and 3. Produce `referenceCase(seed: number, weeks: 52 | 416) → TrialCase` and `incidentCase() → TrialCase`.

- [ ] Write `referenceCatalogIsClosed` to require all 61 event kinds, 18 accounts, 36 career and 3 profile source entries. Each binding must declare its producer, timing, authority, expected independent evidence and any missing native hook. Require all 194 disposable definitions to resolve to original sources. Delete a subject from the expected inventory without changing its count and assert rejection.
- [ ] Write `shadowHasOneMovement` for WH03. Expect the 255,707.5-cent forecast, a 55,775-cent unspent option, one −137,154-cent movement, one no contest and four-week sanction. Withhold the private cause from the public answer. Test role cutoffs after the incident, after discipline and at clearance.
- [ ] Run `pnpm exec vitest run packages/harness/test/history-trial/reference.test.ts`. Confirm failure for missing bindings or an incomplete reference answer.
- [ ] Populate the baseline from the recorded configuration in section 3.4 and separately author the small illustrative fixture. Keep true source aliases apart from synthetic causal links. Include a canceled bill with no checks, direction-sensitive pair values, accepted and superseded replies, private motives, a pending inquiry, one unanswered offer and a working draft.
- [ ] Re-run the test. At 52 weeks compare 10,583 events plus disclosed facts plus postings, including 1,315 match results. At 416 weeks compare 90,871 and 11,819 respectively. Report and investigate any divergence before using the counts. Log the exact configuration and revision. Never synthesize a matching reference count.
- [ ] Commit the reference cases and mapping after independent comparison. Use the message “Define source coverage and reference histories for the storage trial”.

### T2 · P0 independent oracle and workload set

**Files** — Create src `oracle.ts`, `workloads.ts`, `layouts.ts` and test `oracle.test.ts`. Consume T1. Produce `compareCase(expected: ExpectedAnswers, observed: Observation) → Difference[]` and `trialMatrix() → TrialCase[]`. A difference identifies the stable address, failed condition and case without placing hidden values in public logs.

- [ ] Write `sameCountWrongCauseFails` and `orderAndPresenceSurvive`. Swap two equal debit links, reverse Jade and Rain, reorder an RNG-sensitive list and replace an absent value with zero or null. Each must produce a specific difference. Remapping disposable IDs alone must produce none. Exercise WH01–WH06 and WH14.
- [ ] Run `pnpm exec vitest run packages/harness/test/history-trial/oracle.test.ts`. Confirm a corrupted example initially escapes or the comparator is absent.
- [ ] Build the comparator from the declared logical inventory and separate expected outputs. Compare original typed values and references, state, disclosure, receipts and versions. Do not use an adapter’s count or digest as the expected answer. Include an explicit no-check bill, a five-date tour, a pending local grant and an offline draft.
- [ ] Define ordinary and edit-heavy 52 and 416 week fixtures. In the heavy version model repeated reorders, two supersessions, an interrupted display, a withdrawal and acknowledged replacement. Scale to 520, 1,300 and 2,600 weeks of synthetic history. Add a separate 1,560-week ten-host case with simultaneous shows, transfers and shared identities. Preserve causal ordering and give additional occurrences distinct identities. Generate incrementally to avoid measuring fixture allocation as database memory.
- [ ] Use two experimental layouts, typed detail rows and compact versioned child groups with selective citations. Cross each with checkpoint intervals of 1, 13 and 52 weeks, retaining ordered transitions in all variants. Keep required opening and conversion checkpoints. These intervals are trial parameters. Re-run the test with each deliberate fault and require the exact expected difference set.
- [ ] Commit the oracle and workloads as “Compare storage candidates against the same historical answers”.

### T3 · P1 native reference and writer behavior

**Files** — Create src `native.ts`, test `native.test.ts` and `store-contract.ts`. Extend src `layouts.ts` with the candidate representations. Consume T1 requests and T2 variants. Produce `openNative(config: TrialConfig) → Promise<TrialStore>` and reusable `verifyStore(open: TrialOpener) → Promise<ContractResult>`.

- [ ] Write `retryAfterLaterCommit`, `oneWriterPerGeneration` and `portableSnapshotHasNoSidecars`. Commit week 24, lose the reply, start week 25 and retry. Expect the old receipt and current head. Reject changed input at the same key. Race two request keys against one expected generation. Exactly one new request can win. Open an exported snapshot in a clean directory with no supporting files.
- [ ] Run `pnpm exec vitest run packages/harness/test/history-trial/native.test.ts`. Verify the missing behavior before building the adapter.
- [ ] Bind the native reference to temporary storage. Use a single durable transaction for all members of each accepted operation, with original receipt, manifest, control checks and state. Keep profile delivery independent. Record the SQLite version, options, persistence settings and physical layout. Never disable durability to improve timings.
- [ ] Exercise WH07 and WH08. Restore selected and terminal heads from checkpoints and transitions. Use the small fixture to check every durable boundary, including failed writes. Compare decoded answers with T2 after removing every derived view and after closing all connections. Re-run the native test against all six variants.
- [ ] Commit as “Prove native trial commits, retries and independent restore”.

### T4 · P1 browser worker and device probe

**Files** — Create src `browser-worker.ts`, `probe.ts`, harness `packages/harness/history-trial/probe.html` and test `browser.test.ts`. Extend test `store-contract.ts`. Update only the harness manifest and lockfile for approved trial dependencies. The harness test owns the isolated probe build and server. Consume the T3 contract. Produce `openBrowser(config: TrialConfig) → Promise<TrialStore>` and `probeHost() → Promise<HostEvidence>`.

- [ ] Write `ackSurvivesWorkerRestart` and `quotaFailurePreservesHead`. Require a real persistent write, close, new worker, reopen and verified read. Interrupt a later write under deliberately limited storage. The prior head and acknowledged draft must remain accessible.
- [ ] Run `pnpm exec vitest run packages/harness/test/history-trial/browser.test.ts`. Distinguish missing capability or a skipped browser from a passing adapter.
- [ ] Resolve and pin a supported official SQLite WASM package, worker bundler and served assets under the existing release-age policy. Run the trial behind a dedicated secure test origin. Record any required headers, isolation or worker restrictions, actual VFS, quota estimate, permission state, persistence request result and reopen outcome. Do not route test writes to the game’s own origin. No silent fallback to memory.
- [ ] Run the same contract and identical snapshots as T3. Record desktop Chromium, Firefox and WebKit automation separately from real Safari and physical phones. Include one real phone early where available. A browser engine simulation cannot certify a device. Treat private mode, denied storage, OPFS missing and downloaded HTML as distinct configurations.
- [ ] Re-run the browser test, verify the main page bundle is untouched and commit as “Measure real browser persistence against the native trial contract”.

### T5 · P1 failure and transfer matrix

**Files** — Create src `faults.ts`, `transfer.ts` and test `recovery.test.ts`. Consume both adapters and T2’s expectations. Produce `exerciseRecovery(run: TrialRun) → RecoveryEvidence` and `roundTrip(run: TrialRun, destination: TrialConfig) → TransferEvidence` as asynchronous trial operations.

- [ ] Write `crashMatrixIsAtomic` and `returnedImportCannotEarn`. Interrupt before write, during evidence, before commit, after commit before acknowledgment, after acknowledgment and during checkpoint or export. A pre-commit fault leaves only the prior head. An ambiguous commit can yield either complete head, reconciled by request key. A confirmed commit survives on surviving storage.
- [ ] Run `pnpm exec vitest run packages/harness/test/history-trial/recovery.test.ts` and confirm the missing recovery outcomes.
- [ ] Exercise process and worker termination, storage full, stale writer, interrupted conversion, lost profile reply and a corrupted snapshot. Distinguish injected faults from actual host interruption. Preserve the damaged fixture. Use a clean independent copy for exact repair, then remove indispensable proof and require rejection. An essential gap cannot be declared optional.
- [ ] Travel native → web → native and web → native → web at opening, a working refusal, pending inquiry, season boundary and terminal win. Compare canonical history and the working draft. Mark the transported path ineligible before any delivery attempt. Independently verify local restoration and one effective grant. Use simulated profile and registration records for the trial, followed by actual conversion tests in P3.
- [ ] Re-run the suite. Require WH07–WH12 outcomes on the relevant synthetic cases. For simulated origin loss, verify an independent export first, then exercise deletion only on the disposable test origin. Record whether play, authority and evidence each recovered.
- [ ] Commit as “Exercise interrupted writes and transfers without duplicating career progress”.

### T6 · P1 measurement and decision report

**Files** — Create src `measure.ts`, `report.ts` and test `report.test.ts`. Use the adapters, workload selector and recovery evidence above. Produce `summarize(results: TrialResult[]) → HostReport[]` and a local report in a disposable output directory. A reviewed, redacted summary may later become a project document.

- [ ] Write `failedTrialCannotWin` and `percentilesArePerHost`. A faster run with a single broken link, missing mandatory case or unreported failure is disqualified. Separate cache hits, cold starts and hosts. With 30 sorted timings, nearest-rank p95 is observation 29. A missing real device remains untested.
- [ ] Run `pnpm exec vitest run packages/harness/test/history-trial/report.test.ts`. Check the verdict fails deliberately incomplete input.
- [ ] For correct configurations record at least 30 trials per common 416-week performance case. Measure cold open through usable verified state including worker startup, history query through an authorized page of results, and database settlement through durable acknowledgment. List warm runs separately. Report median, p95, maximum, counts and every error. Compare the 3 s, 150 ms and 300 ms targets. Record setup and warm-up separately. Do not remove failed samples from the verdict.
- [ ] Run all six representations on the small and reference cases. Screen integrity before scaling. Run surviving candidates on the long and multi-host cases, recording any resource failure and every skipped combination with a reason. Include logical counts, file and index sizes, peak temporary and migration space, memory, growth, worker payloads, main-thread stalls and offline export and restore times.
- [ ] Run `pnpm exec vitest run packages/harness/test/history-trial` and `pnpm check`. Then run the future trial entry point `pnpm exec tsx packages/harness/src/history-trial/measure.ts` against the disposable defaults. Keep the explicit device checklist open for any untested host. Record exact commands, versions and results. Check that no production origin or bundled page was touched.
- [ ] Commit the measurement and reporting tools as “Report storage reliability and performance by host and layout”. Submit the evidence report for the next design decision. The trial cannot authorize a rollout.

## Decision report format

One row per host, build, layout, interval and workload. Keep raw runs available for verification without recording private career material.

| Decision | Required evidence | Consequence |
|---|---|---|
| Reject | Lost acknowledged write on surviving storage, partial outcome, invalid link, privacy failure, leaked claim or incompatible export | Exclude this configuration. Retain the failing fixture. |
| Unproved | Required test absent, environment unavailable or representative workload missing | State the exact gap. Do not claim host support. |
| Measure again | Correctness established but targets missed, resource peaks unsafe or setup materially unlike the target | Compare alternatives and rerun unchanged cases. |
| Continue investigation | Correctness, independent restore, portability and trial targets demonstrated on named configurations | Recommend one candidate for production capture planning. Repeat under full instrumentation in P6. |

**Handoff.** End the report with the preferred candidate, rejected alternatives and evidence, unmet cases, safe device limits, platform implications, and the next producer work to specify. Keep results and recommendations separate. No code execution is part of the V4.2 freeze.

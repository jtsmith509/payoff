# Payoff world history · Phased implementation roadmap

**Planning baseline · V4.2 · 20 December 2026**

**First milestone.** Recover one difficult week exactly on two storage engines after an interrupted save. Prove which facts survive, how much space they cost and whether a browser can protect them. Preserve the existing game and existing careers throughout the trial.

**Status.** The logical design is frozen. No implementation phase has started. This is the delivery sequence and the decision criteria for each phase. The companion storage plan details the first two phases. Later phases receive their own build plans after the trial settles the storage constraints.

## Scope and sequence

Read the [frozen specification](../specs/2026-12-20-world-history-v4-2-design.md) and [first storage trial plan](2026-12-20-world-history-storage-trial.md) together. The case IDs below are stable references for planning, workbooks and future tests. Current behavior is pinned to game revision `471fe8227b5873c68ac1e6a175260e787cae377d`. Check changes since that revision before touching any production path. Keep unrelated ongoing work separate.

| Phase | Depends on | Main deliverable |
|---|---|---|
| P0 · Reference evidence | Frozen V4.2 | Pin the existing behavior, assign every source and assemble reviewable cases. |
| P1 · Portable storage trial | P0 | Use the same synthetic histories on native SQLite and browser SQLite in an isolated worker. |
| P2 · Record the world | P0 for source work, P1 for integration | Capture original interactions and accepted outcomes in parallel with the reference engine. |
| P3 · Save and recover | P1 and P2 | Prove atomic settlement, exact resume, legacy admission, export and profile delivery on isolated copies. |
| P4 · Read and disclose history | P2 for read contracts, P3 for recovery tests | Reconstruct permitted history from sources and test every audience and cutoff. |
| P5 · Activate future rules in tests | P2–P4 | Exercise exact payment consent, stable draws, original investigators and permitted advice in a separate rules version. |
| P6 · Qualify platforms | P1–P5 | Repeat the trial with full capture and target devices, including long careers and forced failures. |
| P7 · Controlled adoption | P6 plus separate release authorization | Rehearse conversion on copies, then enable only the paths and builds that qualified. |

P0 and P1 form an isolated feasibility study. P2 can identify missing producers while P1 runs, without selecting physical tables. P3 and P4 share the stable source contract. P4 may build read examples before migration finishes, but its recovery checks need P3. P5 uses a new rules version only after the archive can explain the current game. P6 tests the complete candidate on each host. P7 is a separate release decision.

**First decision for the owner.** After P1, compare a busy browser career with a native reference. Decide which storage layout warrants further work, which hosts remain candidates and whether desktop needs priority. A failed browser trial can change platform priority without changing the single logical format. It cannot lower the standard for history.

## How to run each phase

- Each change starts with a failing case. Verify why it fails, make the smallest change that satisfies the contract, run the relevant suite and record a named-file commit. Batch related checks with the feature that owns them.
- Keep the engine deterministic and free of I/O. Persistence belongs outside the tick. Keep gameplay changes behind a separate rules transition. Record tunable weights only in `packages/constants/constants.json`. Leave the public build and the legacy writer alone during the trial.
- Give each phase an evidence report with the revision, owners, exact runtime, rule versions, fixtures, input counts, passing and failing cases, missing coverage, host details, measurements and rollback result. Record unknown values as unknown. Failure or missing evidence keeps the relevant decision open.
- Treat measurements, implementation choices and approval of a release as separate decisions. No automatically advancing save format. Retain independent verified originals through any later conversion. Never enable two writers for one career.

## Delivery phases

### P0 · Reference evidence

**Lead** — Engine and recordkeeping. **Output** — A dated baseline and fixture inventory covering the 18 cases.

- [ ] Map the 36 career source and control entries and 3 profile entries to producers, durable boundaries, failure rules and independent checks. Trace every read and deferred definition back to those sources. Include producers without events.
- [ ] Reproduce reference behavior for the Shadow incident, an ordinary payroll week, a canceled assignment, the five-night tour and paired refusal decisions. Preserve only evidence the engine actually emits. Label supplemental examples of missing facts as synthetic.
- [ ] Establish independent expected answers and fault cases for two promotions, critical save boundaries, transfer, role changes and private evidence. Keep fixtures free of player data.

**Exit** — All 61 event kinds and 18 accounts are mapped. Every missing native binding has an owning phase and a failing example or a recorded qualification gap. The first trial can use explicitly modeled stand-ins. Official capture cannot.

**Failure response** — Correct source definitions or fixtures. No storage benchmark based on unexplained omissions can guide a production decision.

### P1 · Portable storage trial

**Lead** — Storage and platform. **Output** — A comparison report and a replayable, disposable benchmark suite. See the companion plan for the task list.

- [ ] Run one common logical fixture through native SQLite and browser SQLite in a worker. Compare typed details with compact groups and alternative checkpoint intervals while preserving exactly the same evidence.
- [ ] Cut power or interrupt execution at durable boundaries, race two writers, exhaust space, reopen after an acknowledgment is lost, export an independent snapshot and verify transfer both ways.
- [ ] Measure a single season, the existing eight-season horizon, 10, 25 and 50 simulated years, and a separate 30-season, ten-promotion stress case. Include a heavily edited week with rejected and abandoned choices. Label scaled years synthetic.

**Exit** — For each adapter and layout record pass, fail or untested by host. Select a candidate only from configurations that preserve every expected fact, resume value, permission boundary and receipt. The native reference is a storage benchmark. No desktop application framework is selected here.

**Failure response** — Discard the trial database. Change the physical representation or adapter and repeat against the unchanged fixtures. If no adapter passes, continue only evidence mapping and diagnosis.

### P2 · Capture current play without changing it

**Lead** — Engine, session and page. **Output** — A parallel recorder and independent comparison report. The legacy save remains the only player-facing writer.

- [ ] Establish scheduler, subject, tenure, booking, case, assignment and occurrence identities. Carry candidate tokens through `packages/engine/src/sim/calendar.ts`, `sim/card.ts`, `ai/booker.ts` and `sim/tick.ts`. Reordering must never redirect a link. Retain positional aliases where they still drive gameplay.
- [ ] Instrument the six decision families in `packages/engine/src/play/session.ts` and `packages/web/src/main.ts`. Preserve the actual offer, issue, render, choice, method, activation, handoff, supersession and closure. Cover Delegate, Play Ahead, manual edits and a terminal plan stop.
- [ ] Capture typed evidence at the authoritative producers in `sim/tick.ts`, `sim/hooks.ts`, `sim/events.ts`, `sim/disclosure.ts`, `info/channels.ts` and the relevant domain modules. Carry money identities through queue and posting. Record checks that never emit an event.
- [ ] Compare candidate inventories with independently observed schedules, books, decisions, event counts, case state and published records. Exercise each applicable field variant. Place every unimplemented source behind an explicit qualification failure.

**Exit** — Identical pinned game input yields identical engine state, stream positions, decisions, results and cash with recording enabled or disabled under the old rules. Reconcile every native mandatory path. Test WH01–WH06 and WH14. Design-only fixtures can no longer stand in for applicable native capture.

**Failure response** — Disable parallel recording. Contain its invalid output. Keep the existing save system authoritative. Do not repair missing causal links by inference.

### P3 · Exact saving, migration and recovery

**Lead** — Storage and player progress. **Output** — A candidate career adapter exercised on isolated new games and copies of fixtures.

- [ ] Bind immutable operations, request receipts, manifests, closures, verified checkpoints and ordered changes to the candidate store. Prove retry-before-generation handling and stale-writer exclusion. Preserve the acknowledged working state separately from accepted history.
- [ ] Map the current `packages/web/src/save.ts`, `slots.ts`, `finish-load.ts`, `load-list.ts`, `main.ts` and `wins.ts` paths. Preserve typed gaps on legacy admission, register validated local runs exactly once and handle a missing profile independently. Verify named saves, rolling backups, stale slots and imported copies.
- [ ] Exercise portable export, coexisting branches, profile reconciliation and non-replaying upgrades. Test original pending awards against substituted answers. Compare repair from exact evidence, restoration before a defect and an independently verified incomplete recovery.

**Exit** — WH05 and WH07–WH12 pass on candidate copies. An interrupted conversion retains usable originals. Repeated imports cannot claim a win. No cross-device transfer changes sealed history. Cases requiring source repairs are quarantined.

**Failure response** — Discard the invalid candidate. Keep the original path and independent backup. A profile outage defers credit without discarding the world. Never switch an active pointer to an unverified destination.

### P4 · Recover history for the right reader

**Lead** — Query service and game interface. **Output** — Authorized responses for a match and tour, a person, a case, a feud, a title and the books, with supporting source addresses available to diagnostics.

- [ ] Require the reader, role, tenure, purpose, branch, cutoffs, query definition, policy and source generation. Bind release rules before indexing or summarizing player-visible material. Include the entire response, such as labels, exports, ordering and pause behavior.
- [ ] Replace every disposable generation in the fixture. Reconstruct using only retained sources with the historical simulation unavailable. Start with `packages/web/src/records.ts`, `year.ts` and `report.ts` as consumer references. Keep the 8 deferred structures optional. Their modeled source evidence remains required.
- [ ] Compare the Shadow views at three cutoffs, including subsequent corrections. Exercise an office handover, expired authority, hidden-only results, uncertain renders, missing evidence and damaged caches. A rule needing an unavailable input waits unless it has a declared lawful fallback.

**Exit** — WH03, WH06, WH12–WH15 and WH17 pass for historical reads. A salary query and a backstage explanation have separate permission proofs. No query needs the previous engine binary, a current roster name or a recomputed proposal.

**Failure response** — Withdraw the affected projection. Rebuild only from verified evidence under correct permissions. Never use a stale cache or erase a sound week to fix a report.

### P5 · Introduce future behavior under a version boundary

**Lead** — Gameplay and simulation. **Output** — An opt-in test rules bundle, independent of storage conversion.

- [ ] In `packages/engine/src/sim/refusal.ts`, `sim/tick.ts` and the seeded RNG boundary, isolate all seven purposes using the original scheduled loss identity. Declare the remaining streams’ consumption. Preserve old snapshots, sealed results, legacy commitments and the move resolver’s original aliases.
- [ ] Bind investigation evidence at commission, preserve authorship across staff changes and audit routing through `info/contacts.ts`, `info/channels.ts` and `sim/disclosure.ts`. Compare subject cancellation with failed delivery. Verify an existing pending commission survives a rule change.
- [ ] Align `ai/advice.ts`, `ai/backstage.ts`, `packages/web/src/main.ts` and the six decision handlers with authorized inputs. Pin approved trust weights, test exact cents and displayed shares separately, and use actual choice methods on Ready. Test live and automatic decisions at each difficulty.
- [ ] Assign a future engine version in `packages/engine/src/version.ts` for behavior changes. Approve new regression expectations separately from the reference fixtures. Convert only after a verified backup at a safe boundary. If an open decision cannot be converted equivalently, retain it under compatible rules.

**Exit** — WH02, WH06, WH15–WH17 pass including cross-host threshold cases on each candidate runtime. No hidden input changes an office decision outside an explicit release. Every changed outcome can be attributed to a new rule or a genuine dependency.

**Failure response** — Retain the old rules for old careers. Stop activation on incompatible hosts. Never load new state into an older engine that cannot validate it.

### P6 · Qualify actual platforms and long careers

**Lead** — Reliability and device testing. **Output** — A dated support matrix and release recommendation.

- [ ] Repeat P1 with full producer output, real workflows and the intended application packaging. Compare native desktop, desktop Chromium, Firefox and Safari, physical Android Chrome and iPhone Safari. Treat a downloaded HTML file as a separate target from hosted HTTPS. Test background suspension, offline restart where supported, eviction, origin deletion, denied persistence, concurrent tabs, low space and interrupted migration.
- [ ] Record bytes per source family and index, deltas and checkpoint size, peak memory, worker and download cost, temporary migration and compaction space, export and verified restore time. Record UI stalls, sustained growth, worst weeks, cold and warm history access, and rebuild cost. Include other careers and the independent backup in the space budget.
- [ ] For the eight-season case, target p95 of 3 s cold resume including runtime startup, 150 ms per common history page and 300 ms per database settlement. Run at least 30 trials per case on a documented modest phone. Report first download, simulation and any work after commit separately. Report failures alongside timings.

**Exit** — WH01–WH18 have evidence at the right level. Each advertised host demonstrates zero partial outcomes, lost acknowledged actions on surviving storage, duplicate settlements or grants, hidden disclosure and undocumented native gaps. Require a tested backup route for lost storage. Record any performance miss and resolve it or obtain an explicit revised product target before claiming success.

**Failure response** — Withhold support for the failing configuration and preserve safe export. A native pass never qualifies a browser. A browser failure does not justify reducing evidence.

### P7 · Controlled adoption

**Lead** — Release owner and support. **Output** — A separate, reversible adoption decision for qualified hosts.

- [ ] Rehearse new careers first, then explicit conversion of verified copies, then opt-in use. Before any production activation, record the scope, successor runtime, backup location, supported readers and tested recovery action. Keep redacted reports separate from private backups.
- [ ] Run the project checks in `AGENTS.md`, including `pnpm check` and `pnpm test:web`. For changed UI test 320, 390 and 430 px, keyboard focus and both themes. Never rebuild the web output while a browser run is consuming it. Record any future release in the project decision and backlog files only when it actually ships.
- [ ] Rehearse an interrupted switch and a problem discovered after new weeks have been played. Demonstrate the player can identify the latest verified head, the independent original and any missing history or earning restriction. Retain evidence for a support decision without sending private files automatically.

**Exit** — A separate release authorization follows a completed support matrix, clean checks and verified recovery rehearsal. A release is outside the scope of the current roadmap.

**Stop rule** — Before new writes, return to the verified original if activation fails. After new writes, stop the affected writer and preserve the newest file, receipts, journal and backups. Use a compatible reader and repair or extract the latest verified head. Rolling back the application must never silently roll back the career. A player-selected earlier prefix creates a distinct path.

## Acceptance register

Every entry is a future test. Historical observations establish the setup and the existing limits. They do not count as a pass for V4.2.

| ID and question | Phases | Exercise | Pass condition |
|---|---|---|---|
| WH01 · Source completeness | P0, P2 | Omit a modeled motive or a ledger cause while leaving totals unchanged. | Reject a native official write. Never turn a missing required field into an optional gap. |
| WH02 · Schedule identity | P0, P2 | Create two hosts on the same date, a canceled unbooked bill, a deleted and remade match and a tentpole. | One durable assignment per host and bill. A new document preserves the same assignment. A canceled bill needs no contest or check. |
| WH03 · Shadow across time | P0, P2, P4 | Read weeks 21, 22 and 26 from the public, owner and booker perspectives after deleting every view. | One no contest and an unpaid 55,775-cent option. One −137,154-cent restitution posting and one four-week term. No invented delivery or return bout. |
| WH04 · Tour and substitution | P2, P4 | Fail a carried substitute, keep the two opponent roles distinct and drop a match partway through five dates. | One contest, two credits, one removal and three later omissions in the reference case. Preserve each reached check, skipped side and released provisional pick. |
| WH05 · Cash and amendments | P2, P3, P4 | Cross equal payments, reverse a charge and correct a wrong obligation. | Detect incorrect attribution even when totals agree. Require compensation when state was affected. Preserve both historical cutoffs. |
| WH06 · Reply and delegation | P2, P4, P5 | Confirm A, interrupt B, carry a reply across a restore, compare willingness 49 and 51 in Doubts. | No inferred render, advice or authorship. Manual remains Player. Old-Schooler delegation threatens in both worlds. |
| WH07 · Durability and contention | P1, P3, P6 | Interrupt draft, settlement and receipt writes. Retry after a lost reply, launch a stale tab, close a terminal week. | One writer and one result. Same key with changed input conflicts. Reopen the latest committed head without replay or partial effects. |
| WH08 · Exact resume | P1, P3, P6 | Restore all supported states including a paused plan, pending case, closed season, committed week 24 and pre-24 draft. | Restore state, ordering, RNG, pending samples and working context exactly. Replaying week 24 requires a new file with only the earlier prefix. |
| WH09 · Legacy registration | P3, P6 | Migrate a valid local story, named save and backup. Interrupt between file and profile. Retry with an import, a test and a conflicting origin. | One verified legacy launch for proven copies, no earned win from migration. Unproved origins stay ineligible. A profile outage defers credit. |
| WH10 · Upgrade and awards | P3, P6 | Convert faithfully, substitute one answer in an alternate, crash after grant and deliver a second branch’s earlier win later. | Only verified continuity retains rights. One effective unlock in profile order. An independently proven original pending win survives exactly once. |
| WH11 · Portable travel | P1, P3, P6 | Travel in both directions with a draft, pending grant and case, then transfer previously earned progress twice. | Preserve in-world play, knowledge and draft. No active claims from imports or their return. Supported prior progress merges once. |
| WH12 · Damaged evidence | P3, P4, P7 | Lose one week 3 fact by week 350. Try an exact repair, an independent later state, then a missing essential dependency. | Restore the latest verified history when repair succeeds. Otherwise only a proved, incomplete alternate or a verified earlier prefix is playable. |
| WH13 · Knowledge and broken views | P4, P6 | Compare no match with a hidden-only match, before and after handover, correction, permission revocation and a cache failure. | No private count, label, order, receipt or cache difference. Distinguish permitted unknown from zero. Pause a dependent action without a lawful answer. |
| WH14 · Direction and availability | P2, P4 | Reverse IDs, restart a feud, vacate a title, and add a shorter term to a blocking inherited absence. | Preserve the true holder and target, distinct runs and reigns. Prove an individual end only with complete relevant exceptions. The aggregate still blocks. |
| WH15 · Price and advice | P4, P5 | Change $255.70 to $255.74. Vary only a hidden forecast. Test all four example pairs, 10.5%, zero gate and Hard. | Require new payment authority for changed cents. No prompt for a hidden-only change. Use one whole share on Easy and Normal. Hard omits the comparison. |
| WH16 · Refusal sequence | P5, P6 | Exercise seeds 1964, 1965 and 2685, all three routes to a bluff, missed dates, different stakes and a restored draft. | All seven reached purposes reproduce for matching identities across hosts. Record payment even on failure. Only genuine dependencies can change a reached decision. |
| WH17 · Commission and trust | P4, P5, P6 | Departing booker, subject leaving, failed delivery, keep/fire W08, 75% versus 80% and both band boundaries. | One frozen basis per commission. Attribute the original assessor. Preserve authorized delivery only. Same permitted band and evidence give identical office advice. |
| WH18 · Capacity and adoption | P1, P6, P7 | Compare ordinary, edited and multi-promotion worlds, constrained hosts, failed backup, origin deletion and an update interruption. | Document each host verdict. No conversion without a verified independent original. No history truncation or switch back to a stale writer. |

## Coverage and evidence handoff

| Frozen contract | Primary work | Required evidence |
|---|---|---|
| Part 1, sections 1.1–1.5 and appendix | P0, P2 | Source inventory, schedule and party identities, per-field qualification, accepted manifests and independent comparisons |
| Part 1, sections 1.6–1.8 | P2, P5 | Issued choices, reached purposes, terms, outcomes, full tours, clearances and attributed ledger movements |
| Part 2, sections 2.1–2.3 | P1, P3, P7 | Exact reconstruction, acknowledged drafts, crash and contention results, corrected and damaged paths |
| Part 2, sections 2.4–2.5 | P3, P6, P7 | Transfer matrix, first registration and grant evidence, independent backup and recovery drills |
| Part 3, sections 3.1–3.3 | P2, P4, P5 | Shadow and other reconstructions, privacy pairs, approval boundaries, original and new behavior fixtures |
| Part 3, section 3.4 | P1, P6 | Reproducible workloads, device evidence, measured cost and per-host decision |

**Next planning boundary.** Use the trial report to write a concrete production capture plan and choose an adapter for additional investigation. Retain the V4.2 fixture IDs even when an implementation proposal changes. Schedule estimates and platform commitments depend on the observed effort to qualify producers and the measured storage limits.

# Payoff world history · P2 / the interrupted tour

This is an isolated native WH04 experiment against V4.2 Part 1 `1.7 and Part 3 `3.3. The P1 SQLite adapter is used only after play settles. No production engine, web, constants, existing recorder, save or schema file changes. Keep the databases, comparison outputs and private search evidence outside the game.

## Repeat the study

Use Node 22.23.5 and pnpm 10.28.0. The pinned game is Version 255 at `bc902dd`. The study follows the earlier isolated Shadow branch at `95bd15f`. Run from the repository root.

```sh
pnpm install --frozen-lockfile
pnpm exec vitest run packages/harness/test/tour
node --import tsx packages/harness/src/tour/study.ts
pnpm check
```

Use only successful runs with `out/tour-study/run-*/summary.json`. Each subdirectory represents one independent fork, with private `trial.sqlite` and `snapshot.sqlite`, private observations, a coverage reconstruction and a separate list of public claims. Discard partial or failed outputs. Supplied databases are private synthetic research data. Open them read-only. The harness is for its own files only.

## What was measured

Two fresh careers use standard Promotion Mode seed 19688 and P1 settings. Both take the game’s proposals through week 6. Their week 6 boundaries must agree. Each fork starts from that same state. The first set uses the ordinary session. The second uses an in-memory copy instrumented only for week 7. No application or browser runs. For each pair compare both offered decisions, submitted answers, ordered booker estimates, events, facts, ledger, summary and full world including all 12 random streams. No carry choice, substitution, winner, removal or credit is supplied to the resolver.

| File label | Intervention in both halves of the pair | Observed behavior |
| --- | --- | --- |
| reference | None. Accept all proposals. | Stan Fenton beats Pyotr Zaitsev Monday, then Fenton is hurt. Tuesday’s two empty tiers lead to one removal and three later omissions. |
| carry | Four bouts. Injure Tom Decker on Monday, then the wrestler in his place on Wednesday. | Pyotr Zaitsev is selected Tuesday and retained Wednesday. His injury rejects the old choice Thursday. A new search picks Fenton, retained Friday. |
| double | Four bouts. Injure both opening opponents Monday. | For the second vacancy the tier uses provisional Zaitsev. Scoring uses Decker, the original opponent. |
| release | Four bouts. Injure Decker, Pat Hadley, Lefty Becker and Fred Boyle Monday. | A provisional Fenton is released when the second side cannot be filled. Fenton then works another bout that night. |
| stop | Five bouts. Injure Decker Monday. | Failure on the first side leaves the other side unevaluated. There is no second search. |

For the controlled four-bout trials the harness submits the first four proposed matches without the promos. All controlled trials replace the injury hook with the named injuries at a drop of 12 and suppress other injuries. The normal decision, roster, substitution, match, injury handling and settlement paths run. Every alternate trial has its own identities and its own database. Identical event numbers in other trials have no cross-trial meaning.

## Evidence path

- `capture.ts` establishes the common boundary and branch scope. The trial issues object keys on the proposed match objects before editing. The original positional aliases are retained. Unbound copies or unexpected decision families fail the run.
- `instrument.ts` bundles a second session in memory and requires each source site in `sim/tick.ts` and `sim/hooks.ts` exactly once. The taps retain the actual short-circuit order and scores. They run only in this harness. `recorder.ts` uses one scratch recorder per attempt, direct object bindings for performances, prior selections indexed by original member within a booking, and actual injury and credit sites. Skipped predicates do not acquire inputs or results.
- `eligibility.ts` reconstructs the expected checks from the independent roster, released worker, earlier injuries, occupied slots and original booker estimates. It checks both opponent roles, candidate order, skipped tiers, valuations, lower-ID tie policy and provisional dispositions. It uses the pinned game’s value formula and does not make random draws. The study did not generate an exact score tie.
- `audit.ts` checks the schedule, known native inputs, both sides, facts, event order, causal links, credit increments, signed postings, final roster, held shows and published lineups. Only the locked schedule, a proved continuing removal and subsequent held shows establish omissions. Later dates have no new resolver output for that booking. Public claims come from the engine’s disclosure stream. They provide no evidence of inbox receipt or actual knowledge.
- `archive.ts` stores one opening and one completed operation per file in the native P1 detail layout. It checks lossless serialization, manifests, resume state, checkpoint, receipts, SQLite integrity, and exact reconstruction from the working file and a detached copy. No derived omissions or view rows are required. `inspect.sql` reads coverage, credits, replacement history and valuation evidence with SQLite 3.38+.
- `report.ts` and `study.ts` generate the study files only after comparison. All personal names in the review use the billed name from the decision. Identity joins use keys.

## Limits

The result applies to these five held loop dates, singles matches and the specified roster. The trial identifiers are local to each branch and do not solve global identity across restarts. No cancellation before lock, multi-host scheduling, mixed division, visitor rejection, alternative late card edits, UI delegation, browser durability, production migration or full P2 qualification is claimed. A future recorder must qualify such cases separately. Keep the current save system authoritative.

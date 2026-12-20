# P2 · Investigations, recovery and case closure

Private parallel recording experiment on the special events study at `f9dcbb3`. The game, its save writer, player views and the frozen V4.2 design stay unchanged. Keep the outputs private. They include hidden truth, staff evaluations, random samples and provisional answers.

## Reproduce

From the study root with the previous studies and frozen design in place, use Node 22.23.5 and pnpm 10.28.0.

```sh
pnpm install --frozen-lockfile
pnpm exec vitest run packages/harness/test/recovery
node --import tsx packages/harness/src/recovery/study.ts
```

Each invocation creates a fresh directory under `out/recovery-study`. Use `inspect.sql` read-only with the detached `snapshot.sqlite`. The interrupted prefix is `pending.sqlite`. The working file is `study.sqlite`. See `controls.json` for the ordinary sessions and constants and `summary.json` for comparisons, fault results, source counts and versions. Monetary entries are signed cents.

## What to reproduce

The 19 paths overlap. Each starts in a fresh world. The two Shadow paths use Promotion Mode with seed 19688, pinned constants, default hooks and ordinary proposals through week 20. The other paths use the seed 1950 territory fixture with its fixed booking and attendance, fixture constants, an old-school owner and a neutral outside contact with honesty 60 unless specified. The match hook forces selected loop finishes to break. All interventions and replies are in `scenarios.ts`.

| Paths | Test | What survived |
| --- | --- | --- |
| keep, fire, again, edit | Reproduce the two investigations in V4.2 Part 3. The Sabre breaks Wednesday’s main event and Gus Vronsky breaks Friday’s semifinal in week 23. Commission both in week 24. Change the answer to the first in week 25. | The same second inquiry produces reliable, unreliable, reliable and unreliable respectively. In the edit path the first preview of reliable survives only as provisional evidence. Only the final account has a committed receipt. |
| shadowNow, shadowWait | The Sinister Shadow breaks the finish in week 21. Accept the proposal in week 22 or seek verification and impose the same four weeks in week 23. | The return moves from week 26 to 27. Each return week has five actual matches for Shadow. Each town remedy costs $1,371.54. A rejected attempt to verify and pay together incurs no cost. |
| silent, automatic | Remove outside ties, or set a hostile tie with honesty zero, willingness 45 and follow the proposal. | The first case cannot be verified. In the second the booker investigates and incorrectly calls the subject reliable. Preserve the caller’s account separately. |
| early, retire, both, partial | Retire the subject before review or during investigation, and investigate two subjects with or without a retirement. | A retired subject receives no finding. The surviving subject can still be assessed. Even when both discipline and verification are unavailable the town can receive a $560 remedy. |
| overlap, mixed, expire | Repeat the same booked bout in two towns, combine first review with a follow-up, or wait for live inbox expiry. | Separate eight and two week sanctions lead to one week 32 return. Two $560 payments have distinct ledger references. All five archived deliveries remain when the live count reaches zero in week 33. |
| fold, foldZero, foldNew, foldDone | Force zero attendance in the critical week. Compare $5,849.99 with $5,850 before identical expenses, fold on the incident week, or answer before folding. | At minus one cent the office closes a deferred and a new case without a finding or remedy. At zero both remain pending when observation stops. A same-week case can close immediately. An answered case receives no second closure. |

## What the evidence means

1. `observe.ts` instruments a source-checked build in memory. The observer uses the same scripted inputs and hooks as a separate ordinary engine run. Compare the full session including decisions, rejected attempts, superseded preview, world, RNG and results. The harness knows what it requested and received. It cannot say that a human read a preview.
2. `evidence.ts` and `history.ts` link the match occurrence to its incident, outside calls, evidence per subject, eligibility, findings, routed accounts, responses, charges, suspensions, returns and terminal status. A missing finding needs an explanation. Across 27 incidents there were 22 final answers, three closures on folding and two pending at cutoff. Eighteen commissions covered 20 subjects with 16 findings, three cancellations and one pending. A case and its subjects have different counts.
3. The paired fixture isolates a shared information stream. Firing The Sabre consumes 13 locker-room reaction samples before the Vronsky inquiry. The actual draw moves from 55.26% to 80.03% across the unchanged 75% accuracy threshold. The comparison key ties together the scenario, seed, incident, subject, investigator and round. It cannot stabilize the current simulation. V4.2 calls for binding the investigator, grade, evidence and protected draw at authorization and checking eligibility later. This study records existing behavior. It implements no new sampling policy or trust weights and tests no staff handover.
4. `archive.ts` records one operation per week using the existing experimental SQLite protocol. Each of 74 operations inventories 21 evidence families including explicit empties. All rows are private. This is deliberately redundant review material. The stored controls and world data are unsuitable as player views.
5. Eight deliberately missing observations must be detected while the ordinary result remains unchanged. SQLite must reject 39 altered submissions at the damaged address and roll back. Interrupt `keep/25` before commit, reopen at operation two through `keep/24` and replay all four choices from that file with the ordinary engine. Compare each with its uninterrupted control. Check clean retries, changed retries and the entire detached archive.
6. `prior.json` retains the special events snapshot hash and cumulative counts. These runs add `recovery_deferred`, `case_closed` and `fold`. Across studies 58 of 61 event kinds and 18 of 18 ledger accounts have appeared. The missing kinds are `turn`, `move_change` and `title_commissioned`.

P2 stays open. The study establishes behavior on one host with selected interventions. It leaves player access, browser storage reliability, concurrency, power loss, long careers and production sizing unqualified.

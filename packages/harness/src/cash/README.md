# Payoff · WH05 · Cash and amendments

**P2 result.** All nine paired trials matched the unchanged engine. Both same-town recovery payments were attributable even when swapping the cases produced an identical ledger and closing world. The experiment also tested four separate correction scenarios against a real single-payment reference. These are isolated developer records, never career saves. The existing save path remains authoritative.

## Reproduce

From the Payoff Version 247 study worktree with Node 22.23.5, pnpm 10.28.0 and the pinned dependencies installed, run

```sh
pnpm exec vitest run packages/harness/test/cash
node --import tsx packages/harness/src/cash/study.ts
```

A fresh `out/cash-study/run-*` contains the working file, a separate `sealed.sqlite` backup made before any correction, a detached `snapshot.sqlite`, and private JSON reports. Inspect the standalone snapshot with SQLite 3.38 or newer.

```sh
sqlite3 -readonly PATH/TO/snapshot.sqlite < packages/harness/src/cash/inspect.sql
```

The archive uses P1 detail storage for measurement. The evidence carries protected decisions, raw events, private terms, and opening and closing worlds. No item is released to a game audience. Operation numbers order a comparative archive. Several alternatives share an opening. Never add them as one career. Currency is USD under the study contract, with signed integer cents throughout.

## Evidence from native play

Each row has a control and an in-memory instrumented counterpart. `capture.ts` runs the unmodified simulation first. It compares openings, actual offers including ordered booker pairs, submitted answers and the entire tick result including events, disclosures, ledger, summary, the 12 random streams and closing state. The observer discards work from interrupted attempts. All actions are driven by proposals or study choices. Human rendering and approval are unobserved.

| Operation | Trial | Source and observed effect |
| --- | --- | --- |
| 1 | shadow | Seed 19688 week 21. Call the bluff. The $557.75 quote costs nothing. |
| 2 | original | Continue the original case to week 22. Restitution costs $1,371.54. No guarantee for the suspended Shadow. |
| 3 | paid | Alternate week 21. Pay $557.75 and settle the refusal without requiring a recovery case. |
| 4 | failed | Seed 19696 week 25. Paying $2,342.43 still leads to a called bluff and a broken finish. One debit remains. |
| 5 | setup | Controlled week 21 opening. For C0013 and C0017 set doBusiness to 1 and refusalPrecedent to 2. Call the bluffs. The engine itself creates two cases on Saturday. |
| 6 | both | Continue that opening. Make it right for both, without suspending anyone. Fred Boyle’s incident owns 1972, “Tex” Ray Sawyer’s owns 1973. |
| 7 | second | Decline the first remedy. The second case alone owns 1972. |
| 8 | free | Fire the first offender and decline the second remedy. The first remedy is free and neither produces a debit. |
| 9 | reordered | Reverse the pending cases at the opening of week 22, then pay both. Ownership swaps. The ledger and closing game world match operation 6 exactly. |

`observe.ts` installs exact-source taps in a memory-only build of `sim/tick.ts`. Anchor drift stops the study. Each affected use has an address containing the trial and native decision key. The action records its source match, response, actual event and outcome. An assessment gets a unique key before queue admission. A WeakMap binds the engine queue object to that key. Only the exact object handed to the posting function can discharge it. No pairing by price, party, match label, town or sequence can fill a gap.

`audit.ts` independently builds expected charges from submitted responses and native event evidence. Pay uses the four prior weekly payments. Make-it-right uses the original crew, venue capacity, hall terms, owner grade and production dial. Each assessed payment must match its issuer, period, use, account, currency, sign, amount, town or party and discharge. Direct lines reference a separate source item. These trials exercise gate, concessions, deal points, rent, travel, production, guarantees, staff pay, promotion and overhead. The audit checks live recipient and payroll inputs against the published lineup and boundary terms, recalculates with pinned finance functions, then verifies every balance and all 45 night and nine week settlements. Unsupported additional paths fail the pinned inventory. An assessment is never counted as cash.

The SQL queries show the actions, equal receipts, week closes, original and amended readings, and the separate control reversal. Queries 6 and 7 should return no rows. The last check tests Version 247 ordering against recorded links. It cannot reconstruct a missing producer token.

## Four hypothetical books

`amend.ts` uses the verified debit in operation 7 as a reference. Each hypothetical book is separate and has two controlled obligations A and B. A is the first case and B the second. A declined remedy creates no real debt in Version 247. The extra obligation, wrong links, simulated controller authorizations, and refund exist only in the controls. There is no production amendment or refund action.

| Route | Before | Resolution |
| --- | --- | --- |
| link | Claim A, B actually cleared | With exact proof and unaffected state, append a field correction to B. No state change. |
| cleared | Claim A, A wrongly cleared | Require verified backup, proof, isolated effects and scoped confirmation. Reopen A and clear B prospectively. Original payment stands. |
| blocked | Claim A, downstream effects unverifiable | Preserve the original and withhold the disputed reading. No state repair. |
| reverse | Correctly charged B | Confirm a controlled refund. Append an equal and opposite posting referencing the original. Reopen B. |

Operation 10 seals all four originals. Operation 11 records the findings. Operation 12 appends the relationship correction, containment and two scoped confirmations. SQLite closes and reopens before operation 13 appends the compensating action and reversal. Retrying the last operation must return the same receipt. A new state boundary records each actual state change. The original field and prior understanding remain intact at every cutoff. A SHA-256 digest identifies evidence and the original record. It does not authenticate a user. The approvals in this experiment are scripted.

`archive.ts` reopens and validates the pre-change backup before advancing. The detached reader checks SQLite integrity, operation manifests, contiguous positions, checkpoint state, all evidence, typed source links and all four historical cutoffs. P1 checkpoints cover operations 1 and 13. Sealed and final files permit independent prefix comparisons. This does not implement general-purpose career recovery.

## Qualification limits

This isolates the WH05 examples in the frozen V4.2 design. Additional economies, television, attractions, event budgets, less common payment paths, arbitrary amendment chains, multi-host books, real player confirmation, a genuine recovery workflow, UI disclosure and browser durability still need separate coverage. No new price-consent rule was applied. P2 stays open.

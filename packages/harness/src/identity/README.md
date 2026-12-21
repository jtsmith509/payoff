# Payoff · P2 · WH02 schedule and booking identity

**Result** — Five paired Version 255 simulations agreed with recording off and on. The harness also tested pre-booking schedule changes and host collisions. This qualifies the bounded experiment only. The existing save system stays authoritative. No engine, web, constants, gameplay rules or V4.2 design changes.

## Run from the repository root

Use Node 22.23.5 with the locked workspace dependencies (pnpm 10.28.0).

```sh
pnpm exec vitest run packages/harness/test/identity
node --import tsx packages/harness/src/identity/study.ts
```

Each execution creates a fresh directory under `out/identity-study/`. Keep these developer records private. They include internal state, proposals, decisions and raw events. The recording has no player disclosure channel. Never import it as a save.

- `planned.sqlite` is an independent snapshot of the original schedule. The first operation has 13 planned assignments and no cards or results. This is a valid early file. The complete-study reader rejects it as incomplete.
- `snapshot.sqlite` is the standalone completed archive. `record.sqlite` is the working copy. Both pass `readTrial` before a report is published.
- `summary.json` counts all five comparisons, including alternate histories. `calendar.json` preserves the ordered schedule rows. `history.json` contains card versions and observation links rebuilt from the detached file. The complete answers, worlds and outcomes live in SQLite.
- Run `sqlite3 -readonly PATH/TO/snapshot.sqlite < packages/harness/src/identity/inspect.sql` with SQLite 3.38 or later. The five queries cover money by host, schedule changes, deletion, continuity through edits and tentpole coverage.

## What the study controls

The current engine simulates a single player promotion. The harness registers **independent** Promotion scenarios as office A (seed 19688) and office B (19689). They share a local P1 label, name, week, town, Saturday show and card labels. Each has a separate world, book and result. This tests two hosts in one archive. It says nothing about interactions between two promotions inside the same tick. Person, town and event aliases are local to the source world.

Use the prior study settings with signature moves enabled. Accept proposals for the prelude. Only the target weeks are recorded. The main, remade and edited A4 cases share an opening. They fork before issuance. Counts describe evidence across trials, never season totals.

| Case | Change or control | Expected evidence |
| --- | --- | --- |
| Main A4 and B4 | Play the same Saturday on each host | Separate W4-Sat shows. 17 linked postings each, net +262,714 and +279,636 cents. |
| Main A51 | Play the native tentpole | Two assignments. Four loop dates and one big date. C51-B carries kind tentpole. |
| Remade A4 | Delete the proposed opener and recreate the same pairing and terms | Retire doc2/booking10. A different match briefly occupies C4-B-1. Only doc2/booking16 plays the recreated bout. Complete native result equals main A4. |
| Edited A4 | Cancel and reinstate, then replace the document, reorder, swap opponents and edit minutes | Same bill through revision 3. Six fresh bookings on doc3. Its booking16 follows Tom Decker from position 1 to 3, 14 to 13 minutes. |
| Calendar A8 and A12 | Cancel an unbooked Saturday, then separately relocate a later Saturday | A8 has a history without a card, check, show, performance or posting. A12 retains both bill keys while the itinerary changes. |

The harness uses `calendarOf` and `weekNights` for the dates. Registration, cancellation, restoration, relocation and the explicit edit commands are controlled inputs. `cardSlots` and `boutsToMatches` rebuild real cards. The engine consumes those exact submissions. No UI delivery, human edits, native cancellation feature or player authorship is implied.

## What can be joined

1. `schedule.ts` issues a simulation identity from stable host, absolute week and slot (loop or big). The source bill adds the branch. A schedule revision has its own address and previous link. Reopening returns the assignment already issued. There are nine simulation identities, 13 branch-specific bills and 18 schedule rows including the initial 13.
2. `booking.ts` carries the exact revision into each card version. A replacement points to the superseded version, closes old keys and starts a document. Explicit edit commands identify the carried entries. New entries and recreations have fresh keys. Keys printed as short suffixes in examples always require the full enclosing path.
3. `capture.ts` runs the unchanged engine first. A second, independently prepared run uses `instrument.ts` to observe an in-memory build of the pinned tick. Source anchors fail closed on changes. Object references bind checks before lock, nightly occurrences and move trials to the actual entries. A performance joins show and booking. The positional move input is still the one the game sampled. Postings have scoped book and sequence, plus a show link for nightly lines.
4. `audit.ts` checks command history, closure and replacement, before/after identities, approved and locked terms, dated coverage, native events and facts, published lineups, moves, checks, ledger and cash. The ordinary and instrumented runs also compare actual offers, ordered pairs, submitted answers, all 12 stream positions and the entire tick result. Changes in game input can legitimately change events.
5. `archive.ts` reuses P1 detail storage as a measuring tool. Operations 1–3 establish assignments, cancellations and later schedule changes. Operations 4–13 alternate approved work and settlement for the five trials in order. Each approved batch contains the full edit sequence to that point. The writer closes and reopens SQLite before settlement. The running game stays in memory. This measures archive recovery, not exact game resume or crash recovery between keystrokes.

The fixture reader checks inventory, receipts, checkpoints, operation order, links and semantic expectations. It compares both copies against the recorded run. These are integrity tests for this experiment. The file is neither a tamper-proof record nor a proposed final physical schema.

## Remaining boundaries

The calendar controls need native scheduler integration. The edit commands need real editor lifecycle evidence. Generalized repeated shows on the same day, multi-promotion simulation, further check paths, cross-week carry, migration, concurrent writers, browser durability and audience projections require their own tests. Use the separate Shadow and tour studies for the incident and interrupted tour. Broad P2 qualification stays open under the frozen roadmap.

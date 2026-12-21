# P2 · Television, bidding and the new market

Private parallel recording study for V4.2. Start from WH01 `5236089`. This directory and its tests have no callers in the game. All observed sessions use the existing game rules. The old save is the sole player writer. No migration, official advancement, player page, production schema or game instrumentation ships here.

## Reproduction

From the repository root with the study dependencies and frozen V4.2 documentation available, run the following. The reference host used Node 22.23.5, pnpm 10.28.0 and the Node SQLite binding. The game and rules versions and exact source fingerprints are in the output.

```sh
pnpm install --frozen-lockfile
pnpm exec vitest run packages/harness/test/television
node --import tsx packages/harness/src/television/study.ts
```

Each run creates a fresh `out/television-study/run-*` folder. Keep `summary.json`, `controls.json`, `handover.sqlite` and `snapshot.sqlite` together. The extra `study.sqlite` is scratch. Use `inspect.sql` read-only against the final snapshot with SQLite 3.38+ and JSON support. The final query should return no unlinked posting. The files contain hidden state. Never offer them to a player as a save or in-game report.

## What is controlled

`scenarios.ts` supplies study answers through the normal `stepWeek` interface. Unedited decisions take the proposal. We retain issued engine decisions, subsequent answer sets, invalid attempts and the actual closing tick. A tagged representation retains ordered maps, sets, negative zero and explicit undefined in decision views. The script supplies inputs. An engine proposal proves neither that a particular page rendered it nor that a human read it. The broadcast credit comes from the engine. A kept proposal can be credited to the booker.

| Path | Recorded weeks | Question |
| --- | --- | --- |
| renewal | 11–40 | Which broadcasts count toward the first renewal and the following extension? |
| pass | 11–27 | Does a failed verdict stop next week’s rights and expenses? |
| cancel | 11–21 | Does an office cancellation on review day suppress the letter while keeping that week’s broadcast? |
| decline, silence | 11–13 each | Can the file distinguish an express refusal from no answer? |
| earlier, refused, original | 40–47 each | What changes after the same network request succeeds, fails or is never sent? |
| fee | 40–43 | Does the increased weekly payment start with the challenger? |
| station | 40–42 | Which extra affiliate and coverage entered the deal? |
| weeks | 40–42 | Does the 26-week guarantee remain distinct from money already posted? |
| empty | 40–41 | Can a valid reply leave two positions empty after an invalid one? |
| local, deadline | 40–42 each | Was the decision to keep Channel 6 explicit or automatic? |

- **Local starts.** A sandbox with a TV market, seed 2 except seed 12 for `pass`. Advance through week 10 with the ordinary default hooks. Eligibility at the end of week 11 produces an offer for the week 12 office. The first broadcast is week 14. The review uses weeks 14–20, the first renewal uses 21–26 and the later extension uses 34–39. The final trial week pays the old fee.
- **Bids starts.** The existing Television Bids scenario supplies the week 39 world with seed 2, economy version 1 and Presence enabled. Its inherited local renewal is authored by the scenario. It cannot prove a prior natural renewal. The two letters are opening evidence. No event is fabricated for a letter already present. The three Meridian paths accept in week 41 and schedule the week 46 Saturday. The earlier and original paths use the same main event edit in week 40. The refused path keeps the booker’s pick. The new market is priced at $2 with the admission option off. The attendance check uses recognition at the beginning of the week. Each run has its own identity space even when a native event number repeats.
- **Invalid attempts.** Booking an unreachable town, countering in the deadline week and featuring the same match twice receive native rejections. These are separate from deliberate recorder damage. The later accepted reply and its outcome are retained.
- **Accounting.** Signed integer cents only. The actual week’s broadcast points to the active terms, its first loop show and exact match events. The last local broadcast and the new-market assignment resolve to different contracts in week 41. A projected guarantee beyond the scenario horizon uses `guaranteedAfter` separately from posted money. The market gate is ordinary gate income, outside the TV net.

## How to audit a week

1. `observe.ts` checks the four engine source hashes. It uses a separate in-memory build to capture the locked selection, protected pair list, rating inputs, individual recognition gains, charges, station eligibility, counter and review windows, accepted terms and market card. Only a completed attempt contributes a trace. Each path also runs from a fresh opening with the normal engine. A difference in the returned state, stream positions, choices, invalid replies, ordered events, facts, summaries or ledger stops the experiment.
2. `broadcast.ts` reconciles the aired items with the first loop occurrence, separating an unused second slot from a one-bout slot. It independently expands exposure gains by face, order and town. Some checks reuse the engine’s own functions for final recognition and town exposure. `history.ts` checks the original and amended offers, review pools, renewal timing, schedule, market card, recognition inputs, gate and cash. Early review broadcasts and counted renewal broadcasts are separate lists. Dated terms retain the previous version. A negative disposition records the status change without creating a payment.
3. `archive.ts` uses the earlier native detail layout. One operation per path-week holds 16 ordered family inventories in its checkpoint. `evidence` stores original results, sessions, source traces and linked TV projections, so counts of evidence rows and simulated events differ. Addresses carry the path prefix. Raw IDs for people and promotions resolve within that path’s opening or result. The station register uses distinct call signs inside a path. An empty footprint is retained when a station has no reach in the modeled towns. The whole tick is available under `kind='result'`, including non-TV events, ledger, world and disclosures.
4. `challenges.ts` submits 28 damaged requests. Before commit, the harness compares each staged submission to the independent undamaged packet. Every mismatch must identify the intended address. Three additional live suppressions remove quiet station checks, charge provenance or individual exposure from observation only. The engine still has to agree with the control. An interrupted checkpoint before the first Meridian broadcast reopens at operation 66. The clean retry commits once. Reusing a key with changed content conflicts. Reopening the detached file verifies its integrity, unchanged bytes, receipt chain, order, source inventory, rebuilt history and equality to the controls.
5. `report.ts` checks the existing source catalog. `prior.json` holds prior counts and the fingerprint of the WH01 snapshot. New counts come only from native events and postings of these 106 comparisons. Eight new television event kinds and two TV accounts raise the earlier 41/61 and 14/18 to 49/61 and 16/18. Ten event-budget entries also exercise one more kind and one more account. Observed coverage is therefore 50/61 and 17/18.

## Boundaries

P2 stays open. This covers selected alternatives, not a continuous career, all producer variants or an estimate of natural outcome frequency. The guard compares known inputs and is specific to this harness. Controlled interruptions cannot establish device crash durability, multiple-writer safety, public projections, general migration support or browser parity. The schedule and source links here exercise the selected examples. They do not qualify a permanent registry for every world. The dedicated special-event study still needs to test budgets, canceled bills and refunds. Visiting talent can exercise the remaining `attraction_fee` account.

# WH01 · Could an apparently correct week be missing its cause?

Isolated P2 parallel recording study against the frozen V4.2 completeness rule (`1.5, `1.8, Part 2 and the WH01 acceptance row). Based on game revision `471fe82` and the six earlier experiments through `53ed2bb`. The existing game and player save path have no dependency on this harness. Nothing in this study can authorize official progression. Treat every export as **private developer evidence**. It contains hidden state and choices.

## Run from the repository root

Use the study tree including the frozen design and source map. The reference run used Node 22.23.5, pnpm 10.28.0, SQLite 3.54.1 through Node and Playwright Chromium 153.0.8010.12. Chromium must be able to launch for the reply controls.

```sh
pnpm install --frozen-lockfile
pnpm exec playwright install chromium
pnpm exec vitest run packages/harness/test/completeness
node --import tsx packages/harness/src/completeness/study.ts
```

Each invocation creates a fresh `out/completeness-study/run-*` folder. Keep `prior.sqlite` (blank study file with a sealed starting point and an acknowledged draft), `snapshot.sqlite` (closed, reopened and verified) and `summary.json` together. Nested trial files and `study.sqlite` are scratch material. Run `inspect.sql` read-only on the snapshot with SQLite 3.38+ and JSON support. The query checking inventory sizes should return no rows. A count alone cannot verify completeness.

## What was compared

| Earlier study | Files | Completed comparisons | Source for the event and money counts |
| --- | ---: | ---: | --- |
| WH02 booking | 1 | 5 | Settlements only, excluding edits and calendar controls |
| WH03 Shadow | 1 | 26 | Weeks 1 through 26 |
| WH04 tour | 5 | 5 | Five separate runs with different controls |
| WH05 cash | 1 | 9 | Settlements only, excluding amendment operations |
| WH06 replies | 1 | 6 | Nested settlement results only, excluding pauses |
| WH14 direction | 1 | 31 | Native result per simulated week, excluding duplicate detail rows |

These are overlapping alternatives including deliberately controlled scenarios. Never concatenate them as one career or use their totals to estimate frequency. See the sibling study READMEs for their input choices, hooks and coverage boundaries.

1. `pins.json` fixes ten ordered export fingerprints, operation counts, row counts and family lists from the earlier studies before the new runs. In `contract.ts` the root covers the study key, ordered operations (including metadata, patches and optional checkpoints) and ordered evidence with raw JSON strings and explicit nulls. Only those columns are in scope. Maintain these pins independently of candidate writes. A mismatch requires investigation, never automatic replacement.
2. `sources.ts` reruns all six studies with their comparisons, including the isolated reply browser. It checks the original export projections against the pins before using them as reference. The frozen P0 catalog validates 61 event kinds, 18 accounts, 36 career roots, three profile roots and 194 read or deferred definitions. Only the first two receive occurrence counts here. The inherited owner and gap text describes design obligations.
3. `manifest` declares each source family for each operation, including applicable groups with zero records. It binds ordered addresses and exact content to the study, operation, family and contract revision. The comparator checks candidate values against a separate reference even when the candidate regenerates a consistent inventory. An explicit empty group only says that this operation exported no such row. It cannot establish that the engine evaluated a condition.
4. `witness.ts` observes nine WH05 inputs again in a separate in-memory build of the original tick. It compares the complete result to unmodified `stepWeek` and the saved result. No new draws. It records each injury evaluation, checks contacts against opening ties and emitted stakes, and follows each queued object by identity to its posting. Expected matches, case decisions and ledger entries provide independent checks. It also compares the Shadow contact across studies. The 225 evaluations in this sample all yielded no injury. Positive injury evidence needs a separate test.
5. `faults.ts` and `experiment.ts` run three live observation losses, 42 altered export submissions and six controls. A queue check detects a swap of both charges and both receipts even when the amounts, town, totals and local links agree. `gate.ts` rolls back each failed attempt. A staged full export interruption separately exercises rollback of actual rows. Reopen verifies the unchanged head, seal, draft and empty tables before one private trial is committed. The only optional omission is a deliberately absent timing diagnostic with an exact notice. A repeat request reuses the receipt and a changed digest conflicts. The official switch always rejects, independently of these checks.
6. `archive.ts` checks each staged export by reading it back, verifies the detached copy, links, roots, inventories, reports and receipt. `summary.json` lists reasons for the rejected submissions. The additional fast sweep calls the row comparator directly once per missing record and once per missing immediate property on JSON object bodies up to 16 KiB. It skips 150 larger or non-object bodies for the property sweep. All rows are still compared in full. Nested fault cases are selective. These sweep totals are not transaction counts.

## Decision

The WH01 rejection examples pass on these inputs. The ten projections cover 17,129 records, 86 operations and 1,083 operation-family groups including 521 explicit empties. The 82 comparisons contain 4,795 events, 7,824 postings and 3,974 facts. Their 41 event kinds and 14 accounts leave 20 and four unobserved respectively. Use `coverage` for the exact list. The references can share blind spots with earlier recorders, and a hit cannot certify variants, missing non-event sources, private audience handling, policy, upgrades, durability or host parity. A transaction rollback is not a simulated power loss.

Keep P2 open. A useful next test is the TV market, bids, broadcast obligations and settlement. Eight unobserved event kinds and two unobserved accounts concern TV. Include suppressed choices and due payments even when no event is emitted. Retain the existing controls and give any new inputs their own reviewed contracts.

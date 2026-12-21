# P2 · The Bison at contract expiry

Private experiment on the B01 worktree at `869735e`. V4.2 stays frozen. No writer, migration, dependency or observer is installed in the game. Only the isolated harness uses these modules. Preserve the original save. Keep the SQLite files, reports and control sessions private. They include undisclosed inputs, offers, randomness, role-specific facts and full simulation state.

## Reproduce

Use the complete study tree and a fresh output directory. The tested tools were Node 22.23.5 and pnpm 10.28.0.

```sh
pnpm install --frozen-lockfile
pnpm exec vitest run packages/harness/test/contracts packages/harness/test/creative/b01.test.ts
node --import tsx packages/harness/src/contracts/study.ts
```

A successful run prints the unique folder under `out/contracts-study`. Use `inspect.sql` on a read-only connection to `snapshot.sqlite`. The file `study.sqlite` is the working database. Detached copies `expiry.sqlite` and `pending.sqlite` end just before renewal and just after the final paid week respectively. Each is a prefix of the combined experiment, with the last operation identifying the path to resume. `controls.json` holds the ordinary sessions, independent calculations and constants. `summary.json` gives totals, focus records, failures, replays and versions. Money is in cents. Gate points are percentages. Zero and absent values have distinct meanings.

## Scenarios

The standard draft, recipe 3 and personal deals v2 with seed 1 produce The Bison (C0023), a week 30 title win and a week 36 expiry. The ordinary prelude takes proposals. The paths reuse a cloned opening and scripted replies. The 61 week comparisons overlap and span weeks 30–38. Native event IDs and signing keys recur. Resolve them within one path. A pre-existing agreement points to the opening, with no invented signing or notice event.

| Paths | Setup and observation |
| --- | --- |
| accept, counter, refused, let_go | Identical world through week 35. The expiring champion requests $300 and 4.18 points. Accept, offer $280 and 4, offer $240 and 3.5, or decline renewal. Both unsigned paths pay five dates plus $154 on the old terms, then remove the champion in week 37. The vacancy precedes a week 38 succession. The accept path also tests the invalid week 32 raise. |
| raise | Reject a duplicate raise, then pay $291 and 4.09 points from week 31. No week 32 notice or week 36 negotiation follows. The agreement lasts to week 83. A later loss in the ring ends this reign. |
| policy, revise | From week 35, allow the $255 and 3.85 proposal, or reject three invalid offers, supersede an evaluated counter and accept. Retain each attempt. Only the final submission settles. |
| together, decline | Set C0025's expiry to week 36 in the opening. The second negotiation sees $146 of new weekly commitments when the first signs and zero when the first leaves. |
| late | Give the champion one week of suspension. Record zero pay, no renewal and a fresh $293 and 4.17 ask in week 37. |
| wire, memo, plain | Separate controls on Sergei Morozov (C0025). Set starting promoter loyalty to 16, prior pay pull to 15, and remove contacts only in memo. Plain retains contacts with zero prior pull. The original departure gate determines each outcome. No exit, destination, draw or message is preloaded. |

## Evidence boundaries

1. `observe.ts` checks nine source hashes and probes an in-memory build at the original decision, payment and departure sites. It reuses the existing draw. Compare the entire session, previews, invalid attempts, RNG state and settlement with uninstrumented play. The script records choices, not human clicks. An issued document demonstrates routing, without asserting anyone read it.
2. `proof.ts` starts from a scenario name and the clean prelude. It recomputes terms, offer checks, underpay using pre-decay star power, departure probabilities and the final talent draw suffix. It also checks payments and the disclosed and delivered records. The formulas and scenario definitions are shared with the engine. This is an independent source for detecting observation errors, not a second implementation of game policy. The suffix assumption, guarantee eligibility, one belt and one payoff per match participant apply to these weeks. Requalify before using this method on other schedules.
3. `history.ts` links decisions, signed terms, work, ledger entries, weekly risks, pending exits, actual removals, title changes and claim origins. A retained contract object on a departed wrestler does not establish roster membership. The weekly guarantee can be absent even when earlier gate shares were earned. Trace and result rows preserve the raw inputs behind the projections.
4. `archive.ts` records 15 ordered family inventories per week, including empty ones. Independently generated expected sessions pass through the same projection code. Compare the full candidate and source before writing, at precommit and on reopening. Eleven altered input observations must fail before packing. Twenty-one changed records with rebuilt inventories must fail at the named address and roll back. Inject two further stops after checkpoint staging, check the prior state, reject changed retries and verify duplicate receipts. Reopen the detached files, then compare six week 36 continuations and one departure replay against clean sessions. The prior contradictory planned winner regression remains mandatory in the normal suite.
5. B05 gains specific deal, departure and vacancy variants. Unrelated retirement vacancies, opening promos and story-angle recovery still require dedicated evidence. B08 and B09 retain their broader attribution and interaction questions. This study exercises neither browser saving nor system power loss. It cannot qualify career-scale capacity, world-wide identity, full disclosure boundaries or a production transition. P2 stays open.

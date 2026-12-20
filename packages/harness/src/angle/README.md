# P2 · Story-angle recovery

Private parallel recording study on the reigning-champion retirement branch at `d0fe9d2`. Only the new harness directories belong to this change. The V4.2 design stays frozen. The game does not import this module, create a new database, or change an existing save. Study files contain private simulated evidence and are unsuitable for player distribution or loading as careers.

## Run

Use the full study tree with the previous recovery, television and history-trial modules. Tested with Node 22.23.5 and pnpm 10.28.0.

```sh
pnpm install --frozen-lockfile
pnpm exec vitest run packages/harness/test/angle packages/harness/test/creative/b01.test.ts packages/harness/test/recovery
node --import tsx packages/harness/src/angle/study.ts
```

Each invocation makes a fresh directory under `out/angle-study`. Use `inspect.sql` on a read-only copy of `snapshot.sqlite` with SQLite 3.38+ and JSON functions. The private comparison sessions and constants are in `controls.json`. `summary.json` holds the path definitions, counts, per-week focus, source pins, deliberately damaged records, interruptions and separate trust probe. Monetary amounts are cents. This is the disposable native detail layout. Inventory counts do not measure the size of a production season.

## What was held fixed

Eight paths use Shadow's promotion seed 19688 and the earlier pinned constants. A clean proposal prelude ends in week 20. The actual week 21 refusal, call of the bluff, double-cross decision, no contest and outside account run again. The recovery key is W21-Sat/C21-B-1. The Sinister Shadow is C0034 and Stan Fenton is C0015. A trial script drives real decision sessions. It accepts proposals except for the recovery choices below. The proposals, advice calculations, submitted answers, rejected attempts, superseded preview and settled results have distinct records. A script following a recommendation proves no player click.

| Path | Weeks | Choice or test |
| --- | --- | --- |
| story | 21–31 | Story plus town remedy in week 22 |
| town | 21–31 | Same reply with the angle switched off |
| wait | 21–32 | Investigate in week 22, then choose story plus remedy in week 23 |
| discipline | 21–26 | Original owner proposal with four weeks out and town repair |
| suspend | 21–31 | Add a story to that suspension and remedy |
| fire | 21–23 | Dismissal, story and free remedy |
| advice | 21–23 | Take the booker's story without town repair |
| edit | 21–23 | Try two illegal plans, abandon a valid preview and settle the town remedy |

Seven controlled paths continue the prior recovery experiment. Its fixture deliberately staged broken finishes in week 23. `origin` retains that prior result for each path, separately from its actual opening state. The earlier incident creation is outside the observation window. Every new week from 24 onward uses native hooks. In the overlap fixture The Sabre (W08) and Jack Dolan (W01) shared the booking C23-L-6 on Wednesday and Friday. Each incident has its own date, parties and posting.

| Path | Weeks | Opening and reply |
| --- | --- | --- |
| double | 24–26 | Overlap, accept both stories with remedies |
| refresh | 24–26 | Overlap, investigate Friday and settle it a week later |
| showman | 24 | Overlap with showman owner, take both proposals |
| mutual | 24 | Earlier both-offender fixture, no victim |
| gone | 24 | Earlier forced retirement of the offender |
| missing | 24 | Overlap with W01 pending retirement |
| divided | 24 | Overlap with divisions enabled and W01 in a different division |

The last four paths attempt an illegal angle for each case, retain the rejection and submit legal town remedies. Equal costs or shared booking aliases cannot substitute for incident identities. The delayed branch requests a finding and makes a new choice on receipt. It imposes no immediate personnel, popularity, precedent or spending consequence for the deferred case.

## Source and readback checks

1. `scenarios.ts` fixes the paths. `observe.ts` instruments an in-memory copy of the pinned engine using single-match source replacements. The clean and observed sessions must agree on every result and choice. Only completed calls contribute settled observations. A partial or rejected call keeps its own response. No extra game random draws are taken.
2. `proof.ts` replays from a path identifier without reading candidate records. It forks the ordinary refusal RNG for each reached check, replays the final finish and report draws, recomputes charges in incident order, and reconstructs each buildup input from the ordinary chapter, premise verdict and actual finishes. Independent hook observations check the dated plan, match and appeal calculations. These fixtures have no newly opened focus premise or return multiplier. The checks depend on existing rules and fixture-specific stream order. They verify recording fidelity. They share the game’s rules and cannot certify those rules.
3. `history.ts` links the refusal, sampled finish, actual result and deviation to the pending case, office opportunity, selected terms, ordered personnel actions, exact posting, decision fact and matching inbox items. It follows the queued assignment separately from the relationship surviving close. Each subsequent week keeps its opening sources, availability, closing clock, both precedents, eligible dates, recorded draw and match hype, chapter buildup and reset. The fixed-chapter calculation removes only the story multiplier. A separate full replay without an angle can also change the chapter itself.
4. `archive.ts` prepares independent and observed packets with the same projection code. It checks all 16 families including empty sets, validates staged rows against the clean packet, and compares the reopened archive to a fresh replay. Sixteen changes before encoding and 36 re-inventoried changes before commit must be rejected. The contradictory planned winner is mandatory even when the candidate's dated plan and recorded booking agree with each other. The earlier B01 regression remains in the focused suite.
5. Interrupt immediately before the week 22 decision, first active week, finding, last eligible week and later refresh. The five SQLite files preserve each exact earlier prefix. Reopen, verify no orphan rows, retry, check duplicate and conflicting requests, and continue from the stored world to the end of the path. These are transaction-hook interruptions. Process death, browser persistence and device loss require other tests.

## What the study establishes

The immediate reply costs $1,371.54 for restitution. It adds 0.8 personal and 0.2 roster precedent before booking. Both decay on the active path. The angle sets eight weeks at close. It is available during weeks 23–30, including five weeks with no rematch. Each qualifying match uses +0.05 before clamping the hype factor. A rated chapter gets 1.3 times the incremental buildup before any reset. The town-only control drew the same 7,724 people across the five week 23 shows. One comparison cannot support a general revenue claim.

Two accepted stories for one pair generate separate precedent changes and two $560 postings. They leave a single eight-week clock. A later ruling resets seven to eight. Suspension consumes time. Release can remove a relationship even in the week the engine assigns the angle. Retain each cause and assignment in order, then the surviving interval and realized uses.

## V4.2 status

- **Verified within these paths.** Positive story-angle recovery for B05 and related WH01 and WH03 evidence. Check the native sources in `sim/tick.ts` around the recovery, refusal, frozen pair, card appeal, heat and end-of-week sections. The corresponding rules are in `sim/refusal.ts`, `rel/relationships.ts`, `econ/attendance-model.ts` and `match/quality.ts`.
- **Open.** Week 23 `bookerViewOf` includes the angle. The live cards decision's pair entry omits it. The actual draw and performance use it. The study distinguishes the helper from the issued decision. It makes no claim about a screen render or what the player saw. Opening promo effects, other refusal paths, full routing, general source validation and annual coverage remain separate.
- **Open policy issue.** The separate Part 3 trust regression holds Doubts, an adverse outside account and a favorable finding fixed. The same middle-band label at 75% and 80% produces different advice under current rules. Exact beliefs and samples remain private. No replacement band weights were chosen. Preserve old behavior under its original version.
- **Deferred.** No production schema, migration, gameplay correction, policy release, browser parity, exact power-loss recovery or player-authorized reconstruction is established. P2 stays open.

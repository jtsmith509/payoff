# PAYOFF integration plan

**Approved by the owner · 20 December 2026.** This plan joins two streams of work: the booking review (backlog 117, Reviews 00–40 and 35A) and the V4.2 world-history database. Every chat working on PAYOFF follows it. Where it disagrees with an earlier handoff, this plan wins. Where it is silent, the [booking review plan](https://github.com/jtsmith509/payoff/blob/docs/booking-review-backlog/docs/BOOKING-REVIEW-PLAN.md) and the [V4.2 roadmap](https://github.com/jtsmith509/payoff/blob/study/angle-p2/docs/superpowers/plans/2026-12-20-world-history-roadmap.md) still apply.

[Rules for every chat](#rules-for-every-chat) · [What is in flight](#what-is-in-flight) · [Track 1 · Releases](#track-1--releases) · [Track 2 · World history](#track-2--world-history) · [Gates between the tracks](#gates-between-the-tracks) · [Reservations](#reservations) · [Open items](#open-items)

## The shape

Two tracks run at once and meet at gates.

- **Track 1** ships the booking reviews on today's save file, one release at a time, in the order below.
- **Track 2** proves and builds the V4.2 world-history database. It records play alongside today's save before it replaces anything.
- **The gates.** History reviews wait until the database is capturing play. Save reviews hand over to the database's exact saves once they qualify. Simulation reviews wait for the database's versioned rules.

This is the order the V4.2 roadmap already sets out (P2 records play in parallel, P3 replaces the save writer, P4 reads history, P5 changes rules). It means no history feature is designed twice, and capture starts as early as it safely can. History a career plays before capture starts is recorded only as "unavailable".

## Rules for every chat

1. **Branches only.** Push your work to its own branch. Never push to `main`, merge, rebase someone else's branch or force-push. The release owner merges.
2. **Take numbers from the release owner.** Version numbers, decision IDs (`I…`, `D…`) and browser check numbers come from the [reservation table](#reservations). Do not claim one yourself. A job from [the queue](queue/README.md) comes with its numbers. Otherwise ask the owner through the coordinator.
3. **One owner per shared file at a time.** See [Shared files](#shared-files). Work on examples, tests and new files in your own area freely.
4. **Report in the standard form** when asked: assignment, branch, base and head, state, tests, shared files, claimed numbers, saved data, conflicts, owner decisions, next step.
5. **Say what saved data you change.** Any new field in a save, career record or history needs its default for older saves in your report.
6. **Start from current `main`.** Before asking for a merge, merge the latest `main` into your branch and rerun your focused tests and browser checks. Don't rebase a pushed branch.

## What is in flight

Checked against GitHub on 23 December 2026. `main` is Version 278.

**Codex works from [the job queue](queue/README.md),** in four lanes: Build, Test, Study and Art. Build and Test start first. The queue holds the briefs, and each job's branch holds its state. The coordinator chat designs with the owner, writes briefs, reviews and merges.

| Work | Branch | State | Notes |
|---|---|---|---|
| Sameness step 3, one-sided feuds | `build/feud-pays` · `1d2acc7d` | Parked by the owner | Backlog 123. Keep the branch. |
| Phone and tablet audit 35 | `audit/phone-35` · `f353b6b` | Done, all fixes shipped | 14 findings. 1–4 shipped in 259, 10 and 12–14 in 261 (Codex 16), 5–9 and 11 in 263 (Codex 19). Physical-device checks stay open in Review 35. |
| World history study on 255 | `study/history-on-255` · `88d93e9` | Reference | Track 2 step 3 and the Review 35A mapping. Stays off `main`. |
| World history studies (earlier) | `study/angle-p2`, `study/opener-p2` | Reference | Superseded by `study/history-on-255`. |

Merged to `main` since 256: the page size audit (Codex 12, `docs/superpowers/specs/2026-12-21-page-size-audit.md` and `packages/web/scripts/size-report.mjs`; Version 261 has 705,090 bytes free under 4.5 MiB, and moving the scenes leaves about 267 KB under 3 MiB), the opening salary study (Codex 18, `docs/OPENING-PAY-REPORT.md`, BACKLOG 118; harness and report only), the Stroud vs. Slade art, the world history reference, GitHub's five browser shards, Design review 40, Review 17's design, the card advice wording, each with the owner's decisions, the card advice text builders (Codex 10, not wired) and the platform plan (`docs/PLATFORM-PLAN.md`). Version 257 then shipped Review 04. Version 258 shipped Classic lettering (Codex 7), the two draw fixes (engine 0.69.2 and 0.69.3), the booker's reasons without his or him, and the unwired calendar reader (Codex 6) and reservations store (Codex 11). Version 259 shipped draft safety (Codex 9, audit 35 findings 1–4). Then Review 17's screens and copy deck (Codex 13, `80e7aed`), with the owner's approval of all five wording calls. Then Codex 17's seven New Game paintings (`design/new-game/`, BACKLOG 112, art only, not yet wired into the page). Version 260 then moved the painted portraits into files beside the page (Codex 14, platform A1, I393). Version 261 shipped the phone layout fixes ahead of the opening, on the owner's call (Codex 16, audit 35 findings 10 and 12–14, I395). Version 262 shipped the opening sequence (BACKLOG 113, I394), with Codex 15's opening paintings. Version 263 shipped the second part of the phone audit fixes (Codex 19, audit 35 findings 5–9 and 11, I396). Version 264 moved the painted scenes, except the two titles, into files beside the page and set the page budget to 3 MiB (Codex 20, platform A2, I397). With the opening included the page is 2,887,346 bytes. Codex 17's New Game paintings can now be wired. Version 266 then wired them in, ahead of 265 on the owner's call (Codex 19, BACKLOG 112, I399): each New Game choice has its own painting, three with a brief movement, and the scene limit rose to 1.5 MiB. Version 265 then shipped the opening's eight minor fixes (Codex 21, BACKLOG 113, I398): the crowd fades under the closing bell, a focused skip button that says "Tap" on touch screens, phone crops on the action, sound that waits for the first press, and the build enforcing the opening's 1 MiB budget. Version 267 shipped offline play (Codex 20, platform A3, I400): after one online visit, the beta and the demo open with no connection, with the art already seen.

Shipped in Version 256 and safe to delete: `review/117-coaching-check`, `review/06-first-week-coaching`, `fix/117-save-header`, `review/117-biographies-and-opening` and `docs/booking-review-backlog`. Also finished: `ci/branch-build-check`, `ci/worker-previews`, `ci/browser-shards`, `design/review-40`, `design/review-17`, `copy/card-advice`, `docs/world-history-reference`, `art/stroud-slade-match`, `docs/platform-plan`, `build/card-advice-text`, `review/04-booker-reports` and, once 258 is on `main`, `release-257`, `release-258`, `build/classic-lettering`, `build/booking-calendar`, `build/reservations`, `fix/draw-no-loser`, `claude/eager-darwin-oib3od`, `claude/zealous-lamport-qllv0g` and, once 259 is on `main`, `release-259` and `fix/draft-safety`. Also `design/review-17-screens`, `art/new-game-pictures`, `claude/diag-398-1797840582` and, once 260 is on `main`, `release-260` and `build/portrait-files` and, once 261 is on `main`, `release-261` and `fix/phone-layout-35`. The owner deletes branches; coordinator sessions cannot.

## Track 1 · Releases

The coordinator chat is the **release owner**. It merges, numbers, publishes and keeps this plan and the reservation table current.

### Version 256 · the release candidate

`review/117-coaching-check` ships as Version 256, decision I389.

1. Fold `docs/booking-review-backlog` into the branch. The coordinator owns both, and both edit `docs/BACKLOG.md`.
2. Keep Review 06's font-packaging change in `packages/web/build.ts`. Drop the other two copies (`6bada58` on the Round 3 branch, `0e9ce16`'s packaging part on Review 04).
3. **Gate.** `VITEST_MAX_WORKERS=1 pnpm check` and the full browser suite pass, the two slow original tests pass in isolation, and the web build stays within the 6 MiB page limit. After the merge, **both Cloudflare builds (`payoff` and `payoff-demo`) pass on `main`** and the public site reports the new commit. A failing Cloudflare check on a branch does not block a merge: see [Cloudflare branch builds](#cloudflare-branch-builds).
4. After it ships, close the branches it replaces: `review/06-first-week-coaching`, `fix/117-save-header` and `review/117-biographies-and-opening`.

### Version 257 · Review 04

`review/04-booker-reports` shipped as Version 257, decision I390.

1. Rebase onto Version 256.
2. Renumber its browser checks from 398–403 to 404–409.
3. Drop its own font-packaging change in favour of the one already in 256.
4. Rerun the focused tests and the full browser suite. Both Cloudflare builds must pass on `main` after the merge.

### After 257

Continue the booking review's ranked list, ranks 1–12 first: save safety (36), the design review (40), phone and tablet play (35), Stan's reports and advice (04, 29) and the first week. One release at a time, numbered by the release owner.

- **Review 35A (moving careers between devices)** adopts V4.2 Part 2, transfers and import, as its design. It does not write a separate one.
- **Review 36 (save recovery)** keeps protecting today's save file. When V4.2 P3 qualifies, the database's exact saves take over the writer and map 36's recovery paths ([roadmap P3](https://github.com/jtsmith509/payoff/blob/study/angle-p2/docs/superpowers/plans/2026-12-20-world-history-roadmap.md#p3--exact-saving-migration-and-recovery)).
- **Art** (`art/stroud-slade-match`) merges whenever it is finished. It needs a version number only when it is wired into the game.

## Track 2 · World history

**Where it stands, 24 December 2026.** Step 1 is done. Step 2 has trial code on `study/history-on-255` but no written result, and nothing has been pushed to it since 20 December. Steps 3 to 5 haven't started. Backlog 189 holds the next steps.

The world-history chat leads this track. The design is the frozen [V4.2](https://github.com/jtsmith509/payoff/blob/study/angle-p2/docs/superpowers/specs/2026-12-20-world-history-v4-2-design.md). It closes every open decision from the V4.1 review.

1. **Put the reference on `main`.** Copy the V4.2 brief, its three parts, the field guide, the roadmap and the storage trial plan to `main`, documents only, in their existing `docs/superpowers/` paths. Earlier editions stay on `study/angle-p2`. The release owner merges it like any other branch.
2. **P0 and P1 continue in isolation.** This includes the opening-promo experiment. Study code stays in `packages/harness/` and touches no game file.
3. **Move to current `main` before P2 touches game code.** Rebase or rebuild the study on the latest release and re-pin the reference version from 247. Record every change since 247 that affects a source (the Port Quinlan rename, introductions, biographies and career records, campaign Goals, the opening call, `demoOpening`, `introductions`, `recovery`, `bookerMail`).
4. **P2 capture lands in a reserved window.** Capture edits `packages/engine/src/sim/tick.ts`, `play/session.ts` and `packages/web/src/main.ts`. The release owner reserves those files for it. It ships as its own release with no change in behaviour: identical results with recording on or off, and today's save stays the only writer.
5. **P3 onward follow the roadmap,** each as a separate release decision.

## Gates between the tracks

| Booking reviews | Waits for | Why |
|---|---|---|
| 13 · 14, 15, 34, 30, 24, 23, 16, 19, 27, 32, 33 (development, feud files, record book, accounts, towns, Courier, year end) | P2 capture live and the P4 read rules | These features read history. Building them on today's save would mean designing every record twice. |
| 36, 35A (saves and transfer) | Nothing now. They hand over at P3 | Today's save needs protecting until the exact saves qualify. |
| 08, 09, 10, 11, 12, 13, 20, 21, 26, 28 (ambitions, promises, negotiations, objections, relationships, incidents, shows, prices, crowd memory) | P5 versioned rules | They change simulation results. Each must ship with its own capture and a rules version. Review 11 builds on P5's stable refusal draws. |
| Everything else in ranks 1–12 and 17, 18, 22, 25, 29, 31, 37–40 | Nothing beyond their listed needs | They read facts the game already keeps. Where they add history, they record it through the same writer once P2 is live. |

## Reservations

The release owner edits this table. Everyone else reads it.

| Item | Version | Decision | Browser checks |
|---|---:|---|---|
| Release candidate: 00, 06, 31, 35, 36 · **shipped** | 256 | I389 | 398–403 (06: 398–402, recovery: 403) |
| Review 04 · **shipped** | 257 | I390 | 404–409 |
| Classic lettering and three small fixes · **shipped** | 258 | I391 | none |
| Draft safety (Codex 9) · **shipped** | 259 | I392 | 410–413 |
| Portraits as files (Codex 14, platform A1) · **shipped** | 260 | I393 | 430–433 |
| Phone layout fixes (Codex 16) · **shipped** | 261 | I395 | 460–479 |
| Opening sequence (BACKLOG 113) · **shipped** | 262 | I394 | 450 |
| Phone audit fixes, part 2 (Codex 19) · **shipped** | 263 | I396 | 480–499 |
| Scenes as files (Codex 20, platform A2) · **shipped** | 264 | I397 | 500–519 |
| Opening minors (Codex 21) · **shipped** | 265 | I398 | 520–539 |
| New Game paintings (Codex 19) · **shipped** | 266 | I399 | 540–559 |
| Offline play (Codex 20, platform A3) · **shipped** | 267 | I400 | 560–579 |
| Flaky checks and the reopening file · **shipped** | 268 | I401 | 600 |
| Finish paintings (Codex 24, BACKLOG 110) · **shipped** | 269 | I402 | 580–599 |
| Inked heads for the match pictures (Codex 25, BACKLOG 126) · **shipped** | 270 | I403 | 620–639 |
| Trade for points in new Promotion Mode careers, with the underpay fix (Codex 26, BACKLOG 118) · **shipped** | 271 | I404 | 640–659 |
| The road picture repainted (Codex 27, BACKLOG 124) · **shipped** | 272 | I405 | 660–679 |
| Star Power as a random walk: uneven wins and crowd reactions (Codex 28, BACKLOG 123 step 1) · **shipped** | 273 | I406 | 680–699 |
| A week on the road told as one town's night (BACKLOG 127) · **shipped** | 274 | I407 | 700–719 |
| Pictures that flash an older version first (Codex 29, BACKLOG 124) · **shipped** | 275 | I408 | 720–739 |
| A wrestler's file from the draft (Codex 30, BACKLOG 121) · **shipped** | 276 | I409 | 740–759 |
| Engine audit, report only (Codex 31, BACKLOG 128) | — | — | — |
| The rotate loop: a repeat costs the match (BACKLOG 123 step 4) · **shipped** | 277 | I410 | 760–764 |
| The night decides: match times and stipulations (BACKLOG 123 step 5) · **shipped** | 278 | I411 | 765–784 |
| [Q1 · Clear the leftovers from 274 to 278](queue/Q1-leftovers.md) · **shipped** | 279 | I412 | 785–794 |
| [Q2 · Split the page file, part 1](queue/Q2-split-page.md) · **shipped** | 280 | I413 | 795–799 |
| [Q3 · Download the wall poster](queue/Q3-poster-download.md) (Review 37) · **shipped** | 281 | I414 | 800–819 |
| [Q8 · The last six finish views in ink](queue/Q8-finish-views.md) (BACKLOG 110) · **shipped** | 282 | I415 | 820–829 |
| [Q9 · Stop the writing repeating itself](queue/Q9-no-repeats.md) (BACKLOG 129) · **shipped** | 283 | I416 | 830–839 |
| [Q10 · Inked heads in the finish pictures](queue/Q10-finish-heads.md) (BACKLOG 126) · **shipped** | 284 | I417 | 840–849 |
| [Towns with tastes](superpowers/plans/2026-12-23-town-tastes.md) (BACKLOG 123 step 6, Review 23) · **shipped** | 285 | I418 | 850–879 |
| [Q11 · The booker says one thing at a time](queue/Q11-one-booker.md) (BACKLOG 78, 91) · **shipped** | 286 | I419 | 880–889 |
| [Q12 · Keyboard play in a short window](queue/Q12-keyboard-short-window.md) (BACKLOG 61) · **shipped** | 287 | I420 | 890–899 |
| [Q14 · Paint the five halls and the big night](queue/Q14-five-halls.md) (BACKLOG 124) · **shipped** | 288 | I421 | 900–909 |
| [Q15 · What this town saw last time](queue/Q15-last-time-here.md) (BACKLOG 123) · **shipped** | 289 | I422 | 910–919 |
| [Q16 · Run Classic week again](queue/Q16-classic-retry.md) (BACKLOG 31) · **shipped** | 290 | I423 | 920–929 |
| [Q17 · Sixty lives, eighty stories and the halls](queue/Q17-new-writing.md) (BACKLOG 129) · **shipped** | 291 | I424 | 930–939 |
| [Q21 · Pick wrestlers from a wall of faces](queue/Q21-face-wall.md) (BACKLOG 132) · **shipped** | 292 | I425 | 940–949 |
| [Q22 · Jobber, Veteran, Champion](queue/Q22-level-names.md) (BACKLOG 136) · **shipped** | 293 | I426 | 950–959 |
| [Q23 · The approved cards as printed bills](queue/Q23-approved-cards.md) (BACKLOG 137) · **shipped** | 294 | I427 | 960–969 |
| [Q24](queue/Q24-living-market.md) and [Q25](queue/Q25-living-market-page.md) · A living market and names that draw (BACKLOG 139, release 1) · **shipped** | 295 | I428 | 970–979 |
| [Q50](queue/Q50-gate-share.md) and [Q51](queue/Q51-gate-share-page.md) · [A share of the gate you set](superpowers/plans/2026-12-23-gate-share.md) (BACKLOG 139, shelved by D239 until rival promotions) | 296 | I429 | 980–989 |
| [Q26 · A draft that's the same on every machine](queue/Q26-draft-check.md) (BACKLOG 145) · **shipped** | 297 | I430 | 990–999 |
| [Q31 · Play ahead in Safari](queue/Q31-safari-play-ahead.md) (BACKLOG 146) · **shipped** | 298 | I431 | 1000–1009 |
| [Q32 · Six small fixes from the next-ten playtest](queue/Q32-playtest-fixes.md) (BACKLOG 147) · **shipped** | 299 | I432 | 1010–1019 |
| [Q33 · What five years wore out](queue/Q33-year-five-fixes.md) (BACKLOG 149) · **shipped** | 300 | I433 | 1020–1029 |
| [Q37 · Make room in the page](queue/Q37-page-room.md) · **shipped** | 301 | I434 | 1030–1039 |
| [Q38 · Split the page file, part 2](queue/Q38-split-page-2.md) · **shipped** | 302 | I435 | 1040–1049 |
| [Q39 · Undo the last change to a card](queue/Q39-undo-last-edit.md) (BACKLOG 30) · **shipped** | 303 | I436 | 1050–1059 |
| [Q40 · Bigger text and roomier tables](queue/Q40-text-size.md) (BACKLOG 29) · **shipped** | 304 | I437 | 1060–1069 |
| [Q41 · One inked body for each build](queue/Q41-inked-bodies.md) (BACKLOG 110) · **shipped** | 305 | I438 | 1070–1079 |
| [The broadcast offers](superpowers/plans/2026-12-23-broadcast-offers.md) (BACKLOG 133) · **shipped** | 306 | I439 | 1080–1099 |
| [Three lines from the towns playtest](queue/reports/Q36.md) (BACKLOG 151) · **shipped** | 307 | I440 | 1100–1109 |
| [Q42 · Everything this week will do, on one list](queue/Q42-before-the-week-runs.md) (BACKLOG 30) · **shipped** | 308 | I441 | 1110–1119 |
| [Q43 · Split the page file, part 3](queue/Q43-split-page-3.md) · **shipped** | 309 | I442 | 1120–1129 |
| [Q44 · Finish the table work from the Polish Audit](queue/Q44-tables-tidy.md) (BACKLOG 97, 138) · **shipped** | 310 | I443 | 1130–1139 |
| [Q45 · Close the small gaps that are left](queue/Q45-small-gaps.md) (BACKLOG 55) · **shipped** | 311 | I444 | 1140–1149 |
| [Q48 · A street for every town](queue/Q48-five-streets.md) (BACKLOG 111) · **shipped** | 312 | I445 | 1150–1159 |
| [A plan's finish that can always run](queue/reports/play-299.md) (BACKLOG 152) · **shipped** | 313 | I446 | 1160–1169 |
| [Q52 · A payoff stays on its date](queue/Q52-payoff-stays-on-its-date.md) (BACKLOG 153) · **shipped** | 314 | I447 | 1170–1179 |
| [Q53 · A memo from the bookkeeper](queue/Q53-bookkeepers-memo.md) (BACKLOG 53) · **shipped** | 315 | I448 | 1180–1189 |
| [Q54 · Then and now, for towns and wrestlers](queue/Q54-then-and-now.md) (BACKLOG 138) · **shipped** | 316 | I449 | 1190–1199 |
| [Q59 · The last of the old art](queue/Q59-last-of-the-old-art.md) (BACKLOG 124) · **shipped** | 317 | I450 | 1200–1209 |
| Heat in the face-off, `build/face-off-heat` (BACKLOG 132) · **shipped** | 318 | I451 | 1210–1219 |
| [Q60 · Matchups as a face-off, not a table](queue/Q60-matchups-face-off.md) (BACKLOG 155) · **shipped** | 319 | I452 | 1220–1229 |
| [Q61 · Stop the obvious repeats](queue/Q61-stop-the-repeats.md) (BACKLOG 129) · **shipped** | 320 | I453 | 1230–1239 |
| [Q62 · Faster weeks](queue/Q62-faster-weeks.md) (BACKLOG 154) · **shipped** | 321 | I454 | 1240–1249 |
| [Q63 · The giant, inked](queue/Q63-inked-giant.md) · **shipped** | 322 | I455 | 1250–1259 |
| [Q64 · The women's finishes, inked](queue/Q64-inked-women.md) · **shipped** | 323 | I456 | 1260–1269 |
| [Q65 · Split the page file, part 4](queue/Q65-split-page-4.md) · **shipped** | 324 | I457 | 1270–1279 |
| [What the last two playtests found](queue/Q68-play-318-fixes.md) · **shipped** | 325 | I458 | 1280–1289 |
| [Split the page file, part 5](queue/Q72-split-page-5.md) · **shipped** | 326 | I459 | 1290–1299 |
| [A damaged save says so](queue/Q73-damaged-saves.md) · **shipped** | 327 | I460 | 1300–1309 |
| [Three small gaps around the broadcast](queue/Q76-broadcast-gaps.md) (BACKLOG 133) · **shipped** inside Version 306 | 328 | I461 | 1310–1319 |
| [Quicker weeks, second pass](queue/Q79-quicker-weeks-2.md) (BACKLOG 154) · **shipped** | 329 | I462 | 1320–1329 |
| [Then and now, in the Books and on a feud](queue/Q80-then-and-now-in-the-books.md) (BACKLOG 138) · **shipped** | 330 | I463 | 1330–1339 |
| [Six things the last two playtests found](queue/Q85-first-hour-fixes.md) (BACKLOG 156) · **shipped** | 331 | I464 | 1340–1349 |
| [A payoff the visitor can reach](queue/Q86-payoff-in-reach.md) (BACKLOG 157) · **shipped** | 332 | I465 | 1350–1359 |
| [The show's controls](queue/Q87-show-controls.md) (BACKLOG 93) · **shipped** | 333 | I466 | 1360–1369 |
| [The booker and the paper remember](queue/Q88-booker-remembers.md) (BACKLOG 59, 52 and 57) · **shipped** | 334 | I467 | 1370–1379 |
| [Theme, Back and safe keys](queue/Q89-theme-back-and-keys.md) (BACKLOG 29 and 78) · **shipped** | 335 | I468 | 1380–1389 |
| [What the Classic must gross](queue/Q90-what-the-classic-must-gross.md) (BACKLOG 69 and 58) · **shipped** | 336 | I469 | 1390–1399 |
| The farewell (BACKLOG 192, 98 and part of 59), in place of [Q91](queue/Q91-last-edition.md) · **shipped** | 337 | I470 | 1400–1409 |
| [The town's card](queue/Q92-town-card-grades.md) (BACKLOG 65) · **shipped** | 338 | I471 | 1410–1419 |
| [Two more picture cards](queue/Q93-two-more-cards.md) (BACKLOG 63) · **shipped** | 339 | I472 | 1420–1429 |
| [Three small leftovers](queue/Q94-three-leftovers.md) (BACKLOG 52, 60 and 94) · **shipped** | 340 | I473 | 1430–1439 |
| [The Circuit Report](queue/Q95-circuit-report.md) (BACKLOG 117, Review 24), with room in the page (BACKLOG 199) · **shipped** | 341 | I474, I505 | 1440–1449, 1740 |
| [When a pairing wears thin](queue/Q96-when-a-pairing-wears-thin.md) (BACKLOG 117, Review 19) · **shipped** | 342 | I475 | 1450–1459 |
| [Compare two periods](queue/Q97-compare-two-periods.md) (BACKLOG 117, Review 30) · **shipped** | 343 | I476 | 1460–1469 |
| [A wrestler's career record](queue/Q98-career-record.md) (BACKLOG 117, Review 34) · **shipped** | 344 | I477 | 1470–1479 |
| [A date you pinned is a date he keeps](queue/Q104-the-dropped-feud.md) (BACKLOG 160) · **shipped** | 345 | I478 | 1480–1489 |
| [Book the bout face to face](queue/Q105-book-the-bout.md) (BACKLOG 158) · **shipped** | 346 | I479 | 1490–1499 |
| [A finished card worth looking at](queue/Q106-the-finished-card.md) (BACKLOG 159) · **shipped** | 347 | I480 | 1500–1509 |
| [Why it went that way](queue/Q107-why-it-went-that-way.md) (BACKLOG 130) · **shipped** | 348 | I481 | 1510–1519 |
| [The paper in pictures](queue/Q108-the-paper-in-pictures.md) (BACKLOG 130) · **shipped** | 349 | I482 | 1520–1529 |
| [Repair the phone](queue/Q110-repair-the-phone.md) (BACKLOG 162) · **shipped** | 350 | I483 | 1530–1539 |
| [Drawing Power](queue/Q111-drawing-power.md) (BACKLOG 134) · **shipped** | 351 | I484 | 1540–1549 |
| [The opener can steal the show](queue/Q112-the-opener-can-steal-it.md) (BACKLOG 144, closed by D242, won't be built) | 352 | I485 | 1550–1559 |
| [A stub from Millbrook](queue/Q113-a-stub-from-millbrook.md) (BACKLOG 111) · **shipped** | 353 | I486 | 1560–1569 |
| [The office music](queue/Q114-the-office-music.md) (BACKLOG 143) · **shipped** | 354 | I487 | 1570–1579 |
| [One answer on every page](queue/Q115-one-answer.md) (BACKLOG 168) · **shipped** | 355 | I488 | 1580–1589 |
| [A payoff at every December Classic](queue/Q117-a-payoff-in-december.md) (BACKLOG 161) · **shipped** | 356 | I489 | 1590–1599 |
| Your main event stays, and the paper pictures its headline (from [Q116](queue/reports/Q116.md)) · **shipped** | 357 | I490 | 1600–1609 |
| [Reasons you can act on](queue/Q118-reasons-you-can-act-on.md) (BACKLOG 169) · **shipped** | 358 | I491 | 1610–1619 |
| Heat as a number in the list of matches (BACKLOG 171) · **shipped** | 359 | I492 | 1620–1629 |
| Faces that match their bodies (BACKLOG 172) · **shipped** | 360 | I493 | 1630–1639 |
| Results that open on the headline (BACKLOG 173) · **shipped** | 361 | I494 | 1640–1649 |
| Advice that follows the match you tap (BACKLOG 174) · **shipped** | 362 | I495 | 1650–1659 |
| A card for every wrestler (BACKLOG 129) · **shipped** | 363 | I496 | 1660–1669 |
| The music plays on (BACKLOG 187) · **shipped** | 364 | I497 | 1573 changed |
| The office follows the December plan (BACKLOG 190) · **shipped** | 365 | I498 | 1670–1679 |
| The station has more to say (BACKLOG 191) · **shipped** | 366 | I499 | 1680–1689 |
| The booking page on one screen (BACKLOG 180, 181, 185) · **shipped** | 367 | I500 | 1690–1699 |
| Tell the truth, and don't trap the player (BACKLOG 193–197: the refusal loop, a stale best start, false cash warnings, the crowd estimate and match types, buried news), before 366 and 367 · **shipped** | 368 | I501 | 1700–1709 |
| Smaller fixes from the owner's testing (BACKLOG 198: contract memos, undone feuds, the hero cast as the cheat, one match in both lists, the Points column) · **shipped** | 369 | I502 | 1710–1719 |
| Export or delete several saves at once (BACKLOG 179) · **shipped** | 370 | I503 | 1720–1729 |
| The halls' signs are painted on (BACKLOG 184) · **shipped** | 371 | I504 | 1730–1739 |
| The sound of show night (BACKLOG 170) · **shipped** | 372 | I506 | 1750–1759 |
| Portraits on the finished card (BACKLOG 182, the quick step) · **shipped** | 373 | I507 | 1760–1769 |
| How Payoff was made, in Credits (BACKLOG 165) · **shipped** | 374 | I508 | 1770–1779 |
| Road to December's goals (BACKLOG 161, D249) · **shipped** | 375 | I509 | 1780–1789 |
| Pages that fit the window (BACKLOG 205) · **shipped** | 376 | I510 | 1790–1799 |
| One press picks a wrestler and his opponent (BACKLOG 206) · **shipped** | 377 | I511 | 1800–1809 |
| One wrestler, one skin (BACKLOG 207) · **shipped** | 378 | I512 | 1810–1819 |
| Pictures that stay put (BACKLOG 209) · **shipped** | 379 | I513 | 1820–1829 |
| What a loss does to Drawing Power (BACKLOG 208) | 380 | I514 | 1830–1839 |
| The Office opens as the Office (BACKLOG 210) · **shipped** | 381 | I515 | 1840–1849 |
| What the game says is what happened (BACKLOG 213) · **shipped** | 382 | I516 | 1850–1859 |
| Buttons, numbers and one booker (BACKLOG 214) · **shipped** | 383 | I517 | 1860–1869 |
| Pictures that agree (BACKLOG 215) · **shipped** | 384 | I518 | 1870–1879 |
| The Office, in pictures (BACKLOG 211) · **shipped** | 385 | I519 | 1880–1899 |
| The Books as a ledger (BACKLOG 218) · **shipped** | 386 | I520 | 1900–1919 |
| The Inbox as a desk (BACKLOG 219) · **shipped** | 387 | I521 | 1920–1939 |
| The paper remembers: the approved stories in the game (BACKLOG 129), with whole crowds (BACKLOG 221) · **shipped** | 388 | I522 | 1940–1959 |
| Salary talks: he names his last price, and three answers to a raise (BACKLOG 212 and 236) · **shipped** | 389 | I523 | 1960–1979 |
| The Office as a page, buttons on paper, the Roster's names (BACKLOG 222) · **shipped** | 390 | I524 | 1980–1989 |
| Your own cap on points (BACKLOG 224) · **shipped** | 391 | I525 | 1990–1999 |
| The ticket logo in the game (BACKLOG 217) · **shipped** | 392 | I526 | 2000–2009 |
| The circuit's map and the company's file (BACKLOG 203 and 216) · **shipped** | 393 | I527 | 2010–2029 |
| The full card, in pictures (BACKLOG 200) · **shipped** | 394 | I528 | 2030–2039 |
| Start a feud, in pictures (BACKLOG 201) · **shipped** | 395 | I529 | 2040–2049 |
| The Roster (BACKLOG 202) · **shipped** | 396 | I530 | 2050–2059 |
| The television studio (BACKLOG 204) | 397 | I531 | 2060–2069 |
| The Feuds tab, in pictures (BACKLOG 225) · **shipped** | 398 | I532 | 2070–2079 |
| The Classic decides the money ending in Television Bids (BACKLOG 226) · **shipped** | 399 | I533 | 2080–2089 |
| What the Safari playtest found (BACKLOG 228) · **shipped** | 400 | I534 | 2090–2099 |
| More tunes, and the radio and Channel 6 on the air (BACKLOG 231 and 233) · **shipped** | 401 | I535 | 2100–2109 |
| Straining faces, joined necks and a referee who matches (BACKLOG 182 and 235) · **shipped** | 402 | I536 | 2110–2119 |
| The show opens on the hall its matches are drawn in (BACKLOG 234) · **shipped** | 403 | I537 | 2120–2129 |
| The game's code travels squeezed (BACKLOG 238) · **shipped** | 404 | I538 | 2130–2139 |
| Your card, as the town sees it (BACKLOG 232) | 405 | I539 | 2140–2149 |
| The promoter's desk, painted (BACKLOG 230) · **shipped** | 406 | I540 | 2150–2159 |
| Every date on Start a feud (BACKLOG 240) · **shipped** | 407 | I541 | 2160–2169 |
| What the second Safari playtest found (BACKLOG 241) · **shipped** | 408 | I542 | 2170–2179 |
| The Broadcast Pick as a page of its own (BACKLOG 244) · **shipped** | 409 | I543 | 2180–2189 |
| A raise letter from each wrestler (BACKLOG 243), if the owner says yes | 410 | I544 | 2190–2199 |
| Streets in the right season (BACKLOG 220) | 411 | I545 | 2200–2209 |
| The paper's last lines (129) · **shipped** | 412 | I546 | 2210–2219 |
| The show remembers (242) · **shipped** | 413 | I547 | 2220–2229 |
| What a skeptic said about the paper (BACKLOG 245) | 414 | I548 | 2230–2239 |
| The paper, the radio and Channel 6 (BACKLOG 237) | 415 | I549 | 2240–2249 |
| Next free | 416 | I550 | 2250 onward |

## Shared files

| Area | Owner now |
|---|---|
| `packages/web/src/main.ts`, `page.html`, `ui/*`, `packages/web/test-browser/smoke.cjs` | The queue's Build lane, one job at a time. The Art lane may add its own checks to `smoke.cjs`. The release owner settles overlaps at the merge. P2 capture gets a reserved window. |
| `packages/web/src/save.ts`, `slots.ts`, migration and backups | Saves (Review 36) until V4.2 P3 takes over. |
| `packages/web/build.ts` and page packaging | Release owner. |
| `packages/engine/src/sim/*`, `play/session.ts`, `packages/engine/src/version.ts`, `packages/constants/constants.json` | World history, for P2 capture only. Rule changes wait for P5. |
| `docs/DECISIONS.md`, `docs/BACKLOG.md`, `docs/BOOKING-REVIEW-PLAN.md`, this plan | Release owner. |
| `packages/harness/*` studies | World history. |
| `design/*` art | Art. |

## Open items

- **Cloudflare branch builds.** <a id="cloudflare-branch-builds"></a>Cause found on 20 December 2026. Every non-`main` push has failed on both Workers since about 15 December, including documents-only and art-only branches. The failures were not caused by Reviews 04 or 06. Both Workers had moved to Cloudflare's Worker Previews, whose branch command `npx wrangler preview` stops with ``Your Wrangler configuration is missing a `previews` block``. Setting `npx wrangler versions upload` instead didn't take (checked 21 December on `ci/branch-build-check`): Worker Previews accepts only commands that call `wrangler preview`. The fix is the `previews` block in both Wrangler files (branch `ci/worker-previews`) and the demo's Preview command `npx wrangler preview -c wrangler.demo.jsonc`, as [HOSTING.md](HOSTING.md) now says. Branches will then get preview links. Until a branch has both, ignore red Cloudflare checks on branches. They never gated a merge, because `main` runs `npx wrangler deploy`. **Fixed 21 December 2026:** both branch builds pass on `ci/worker-previews`, and `main` deploys again since each Worker's production Deploy command went back to `npx wrangler deploy` (HOSTING.md, Notes).
- **The world-history study's base** is Version 247, eight releases behind. Step 3 of Track 2 must happen before any capture work in game code.
- **Owner decisions.** None outstanding. V4.2 settled the database questions. Backlog 118 (salary) and 119 (match scripting) stay deferred.
- **A browser check that fails only in some containers.** Check 373 (the first draft pick fits above the running costs at 320×568) fails in a Claude Code cloud container on both Version 255 and 256, by 7.5 px, and passes in GitHub's `browser` job. The fonts render taller there. Treat a lone 373 failure at 320 px as environmental when GitHub's run on the same commit passes, and say so in the release record.


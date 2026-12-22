# PAYOFF production order for the booking review

[Open all 42 decisions](BACKLOG.md#117-booking-review) · [Assignment register](#assignment-register) · [First assignments](#first-assignments) · [Ranked list](#ranked-list) · [Integration order](#integration-order) · [Release checks](#release-checks)

**First outcome.** A player can open the public demo, recognise Port Quinlan Wrestling, call a finish, leave mid-booking, come back to the same card and understand the result. Existing careers must survive the trip. Save safety comes before adding years of new history.

The owner accepted all 42 directions in backlog 117, numbered 00–40 plus 35A. The ranking gives integration priority. The register below supersedes the original briefs. The [integration plan](INTEGRATION-PLAN.md#shared-files) sets current ownership. Use the review numbers in every handoff. Backlog 118 is a separate salary decision and 119 remains deferred.

## Assignment register

**Version 267 · [main at `1780670`](https://github.com/jtsmith509/payoff/tree/1780670d12b2ff435e0a7822f1e158d9be3dcbdf).** A–D and the opening and Goals handoffs are closed. Status covers the named delivery. The full reviews for 31, 35 and 36 remain **partly shipped**. See [remaining work in suggested order](BOOKING-REVIEW-STATUS.md) and [backlog 117](BACKLOG.md#117-booking-review).

Each release lists the version, [decision](DECISIONS.md) and [browser checks](../packages/web/test-browser/smoke.cjs). See the [integration plan](INTEGRATION-PLAN.md#what-is-in-flight) for ownership.

| Review and delivery | Status | Evidence on main or branch | Next step |
|---|---|---|---|
| 36 · A · Retry, live export and [recovery](../packages/web/src/recovery.ts) | Shipped | V256 I389 · 4, 403 · `aae7e9ab`, `3f487960` | Extend recovery beyond playable earlier weeks of the same run. |
| 35 · B · [Booking controls and Books](../packages/web/src/page.html) | Shipped | V256 I389 · 209, 260, 294, 312 · `e2796fa3`, `009fade1` | Preserve the edited finish and focus on return. |
| 35 · [Phone audit](https://github.com/jtsmith509/payoff/blob/f353b6b44ef2fdcb78e2b70cba99031a4581075e/docs/superpowers/specs/2026-12-21-phone-audit-35.md#ranked-findings) | Shipped | 1–4 in V259 I392 · 410–413. 10, 12–14 in V261 I395 · 460–463. 5–9, 11 in V263 I396 · 480–487, 375. | Run physical-device and five-player trials. |
| 00 · C · [Names in older saves](../packages/web/src/port-quinlan.ts) | Shipped | V250 I383 · 378–379. Archived names fixed in V256 I389 · 379 · `e88c0d0e` | Keep original backups and test custom billing through export and import. |
| 31 · D · [Verdict and scorecard](superpowers/specs/review-31-verdict-evidence-design.md) | Shipped | V256 I389 · 1, 15, 101, 322 · `20336aa0` | Add the optional review, Stan’s assessment and attempt comparisons. |
| 35/36 · Round 2 [header](../packages/web/src/ui/frame.css) at 1280 px | Shipped | V256 I389 · 125 · `c249fb5a` matches `fix/117-save-header` (`dfac4573f`). | Keep the 450 px limit. No patch needed. |
| 02/07/36 · Combined branch | Partly shipped | V254–255 I387–I388 · 389–397, V256 I389 · 403. Only the font patch on `review/117-biographies-and-opening` (`6bada58cb`) was omitted. | Keep Review 06’s packaging. No integration left. |
| 01 · Public cover | Shipped | V251 I384 · 110, 320, 380–381 | Keep the demo beside Continue. |
| 02 · First call | Shipped | V254 I387 · 389–393 | Preserve edits across reload and approve once. |
| 03 · [Wrestler introductions](../packages/web/src/booking-intros.ts) | Shipped | V253 I386 · 385–388 | Preserve the career record on retry. |
| 04 · [Stan’s reports](../packages/web/src/booker-reports.ts) | Shipped | V257 I390 · 404–408, 409 for packaging | Leave Ask Stan to 29. |
| 05 · [Goals](../packages/web/src/campaign-goals.ts) | Shipped | V252 I385 · 382–384, 322 | Share the same evidence with 04 and 31. |
| 06 · [First-week coaching](../packages/web/src/coaching.ts) | Shipped | V256 I389 · 398–402 · `review/117-coaching-check` at `2708b9d36` | Keep tips optional. Recovery uses 403. |
| 07 · [Biographies](../packages/web/src/biography.ts) | Shipped | V255 I388 · 394–397 | Extend dated records under 14 and 34. |
| 35A · Platforms and transfers | Partly shipped | V260 I393 · 430–433, V264 I397 · 500–506, V267 I400 · 560–567. [Transfer study](https://github.com/jtsmith509/payoff/blob/88d93e9d20cc8d3bd35cb217679fed0b08c3be83/packages/harness/history-trial/REVIEW-35A.md) only. | Verify the device round trip. Desktop is unscheduled. |
| 40 · Design | Partly shipped | [Six decisions](superpowers/specs/2026-12-21-design-review-40.md#owner-calls). Wide Classic in V258 I391 · `art.test.ts`. | Fit the stacked bill and implement the remaining layouts. |
| 14, 15, 34 · E · Historical records | Not shipped | Unassigned. [Brief](#e-historical-records) and existing roster history (I380). | After P2 capture and P4 read rules, trace a tour and two feuds. |
| 23, 24 · F · Millbrook and the five towns | Not shipped | Unassigned. [Brief](#f-millbrook-and-the-five-towns), 111 and I371. | After the same gates, extend the venue file and compare all five stops. |

**Local commits.** No `round3/*` branch is on GitHub. None of the five handoff commits is reachable from any remote branch — A `8ad3f7efe`, B `62dbdd8cf` and `ab35bb87c`, C `1b6ceaa1a`, D `3a2e11b8e`. The table cites the implementations on main. [History](#history) preserves the original handoffs.

**Branch differences.** The header and biographies branches each have one commit outside main. The header patches have identical Git patch IDs. The biographies branch and coaching integration share the base `f2bfd2d7`. The game files at `2708b9d36` match [Version 256 at `b5f70f93`](https://github.com/jtsmith509/payoff/commit/b5f70f935b68ca237d1c2e03585b0e2fc0094cc9). The [release owner chose](INTEGRATION-PLAN.md#version-256--the-release-candidate) Review 06’s `91a332e1` for the [font notices](../packages/web/build.ts). Neither branch needs merging.

## Work already visible

- **00 and 01 shipped.** [Review 00, Version 250](https://github.com/jtsmith509/payoff/blob/27283e39f3ef70c523ba309eb71a8ae66a7946b6/docs/DECISIONS.md#L5854-L5862) settled Port Quinlan Wrestling, PQW and the Tidewater Circuit. Read standard names from the engine and custom names from the open career. [Review 01, Version 251](https://github.com/jtsmith509/payoff/blob/27283e39f3ef70c523ba309eb71a8ae66a7946b6/docs/DECISIONS.md#L5863-L5868) added the persistent demo action. The cover checks are 110, 320 and 380–381. Checks 378–379 cover identity and old saves. The opening montage in 113 is separate from 02’s booking decision.
- **05 shipped.** [Version 252](https://github.com/jtsmith509/payoff/commit/b32b3689e23ed027f2445a0ad5877932f6bdd96c) made Goals available while booking. The same saved evidence is available for 04 and 31 in [campaign-goals.ts](https://github.com/jtsmith509/payoff/blob/b32b3689e23ed027f2445a0ad5877932f6bdd96c/packages/web/src/campaign-goals.ts). Preserve a draft on opening and closing the panel.
- **03 shipped.** [Version 253](https://github.com/jtsmith509/payoff/commit/f87e687909d338ff4cd259481a1fb4a38ab9ae27) introduces the pair in the actual call, builder or running order. Keep the record with the career through recovery.
- **History has a design.** Read the [weekly record, town file and annual edition](https://github.com/jtsmith509/payoff/blob/2e9d03187e759923a02ad68d2180c89af1de3b9f/docs/superpowers/specs/2026-12-14-progress-design.md) alongside the shipped roster history in I380. Reconcile 14, 15, 23, 31, 33 and 34 with that design. Use Review 33's separate official and critic awards. Check the [week and plan design](https://github.com/jtsmith509/payoff/blob/a3502e9008fdbc84cf1e9475143a6dcc64e3625b/docs/superpowers/specs/2026-12-14-game-hub-design.md) against current Home, proposal and forecast code when extending 02, 04 or 17. Both linked branches contained design or planning changes. Read the relevant decisions without merging the old branches.
- **Millbrook has earlier work.** Coordinate 23, 24, 27 and 28 with 101, 111, I371 and the [Millbrook exercise](https://github.com/jtsmith509/payoff/blob/ec0d52ee4a92ffc5ebbb3b59c9f3aa9bbd3eb90f/docs/superpowers/plans/2026-12-18-playtest-releases.md#L77-L81). Reuse Circuit Returns and the venue file. Reserve the town file with one owner before editing it.
- **Retain work already shipped.** Check I365–I375 for the guide, results, Courier, goals, matchups and review screens, I377–I380 for raises, payroll, hiring and roster history, and I381–I382 for match art and first-week approval. The earlier playtest plan used provisional version numbers. Read the current decisions before allocating any release or test number.

## First assignments

These are the original briefs. The local and suggested branch names describe the early plan. For new work use the [register](#assignment-register) and [current reservations](INTEGRATION-PLAN.md#reservations).

> Read AGENTS.md on current main, then open the [review decisions](BACKLOG.md#117-booking-review) and [this coordination plan](#assignment-register). Verify the current branch, commits, open work and approved specs for your area. For a new assignment, start from current main in a separate checkout. For an existing assignment, keep its branch and check for newer changes before integration. The documentation branch is a reference. Reuse existing work and follow the repository's spec, approval and test process. Start with the limited assignment below. Coordinate shared edits before extending it. Apply Reviews 40 and 35 to every visible change. Compare type, layout and colour against a specific period reference. Show what you replaced or deliberately kept and why, with before and after views at playing size on phone and desktop. Return the branch, base revision, files touched, evidence, remaining blockers and exact handoff to the next owner. Leave integration and deployment to the release owner.

### A. Save safety and portability

**36 and 35A · local branch `review/36-save-safety`**

> Establish the last confirmed local write for both story and promotion saves. Read slots.ts, save.ts and load-list.ts under packages/web/src. Use isolated storage tests and a save-status helper first. Preserve a previous valid save when a write is blocked, full or unchanged. Verify the time cannot advance falsely, and identify how to export newer work still in memory. Include old saves without timestamps, a second tab and a failed backup with a successful main write. Return the small status and recovery interface that 02, 14 and 15 need. Reserve save.ts, slots.ts and the week commit with the integrator before changing stored data. Leave cloud accounts, launchers and store builds for later.

### B. Design direction and mobile checks

**40 and 35 · local branch `review/40-design-guide`**

> Read docs/art/README.md, all four approved paintings, docs/TEXT-PLAN.md and the existing type and colour definitions in packages/web. Produce a proposed docs/PAYOFF-DESIGN-GUIDE.md and a phone and tablet audit. Compare the cover, booking sheet, Books, Courier and Classic poster at playing size. Show a distinct alternative for the booking sheet and ledger first. Identify the generic font treatment, layout or colour choice being improved and what becomes easier to read or decide. Keep the PAYOFF wordmark. Report touch, contrast and navigation failures separately from taste. No global restyle or changes to the shared CSS in this assignment.

### C. Port Quinlan and demo regression checks

**00 and 01 · local branch `review/00-port-quinlan`**

> Verify the shipped names and demo across the Version 251 build. Check the standard world, generated towns, earlier careers, custom names, labelled backups and exported saves. Trace old references before proposing a change. Confirm both demo and Continue remain available, including with a promotion and a draft. Report any reproducible regression separately. Preserve the Tidewater Circuit, stable identifiers and player labels.

### D. Campaign verdict evidence

**31 · local branch `review/05-goal-evidence`**

> Use existing judge output and the saved report for Review 31. Check a 3.75-star headliner with a separate 2.25-star feud payoff against 3.25 required, a tie, a one-cent miss, alternate paths and Hard with no numerical forecast. Write down what 31 must receive from 05. Reserve only a verdict design and isolated tests. Leave the Goals implementation, judge, Home and shared tests to their owners.

### E. Historical records

**14, 15 and 34 · suggested branch `review/15-bout-history`**

> Check the progress-over-time design and I380 first. Use the existing records.ts occurrence keys, report.ts and compacted reports as inputs. Build an isolated query and tests, such as bout-history.ts and bout-history.test.ts. Trace one five-night tour with a substitute from both participants, then two separate feuds with an intervening bout. Require four appearances for the original, one for the replacement and five for the opponent. Report which history actually disappears at compaction. Propose any missing dated fields to A. Do not add a second weekly writer or edit the save schema in parallel.

### F. Millbrook and the five towns

**23 and 24 · suggested branch `review/24-circuit-evidence`**

> Check item 111, the progress-over-time town design and the latest branch work for overlaps. Read places.ts, towns.ts and the existing circuitReturns and townNights functions. Work in a separate report helper and test, for example circuit-evidence.ts and circuit-evidence.test.ts. Reproduce the Millbrook example of 1,179 and 1,405 paid, a gain of 226, and open the correct dates. Compare the five actual stops, distinguish ticket sales from reactions after the bell and flag insufficient evidence. Return data for one shared venue file. Leave the simulation, prices, final artwork and main.ts untouched in this pass.

## Ranked list

Use **Rank** to decide which work gets scarce integration time. **Review** links to the full approved scope. **Owner** names the role for planning. **Needs** lists earlier work for the first deliverable. All rows remain subject to the [integration gates](INTEGRATION-PLAN.md#gates-between-the-tracks). Tests and designs can begin sooner. A later feature mentioned in a row can be added when that feature is ready. Reviews 35, 35A, 36 and 40 supply early decisions and continue throughout the project.

The first twelve protect careers and make the first week playable. Next, record what actually happened before changing the rules that caused it. With reliable records, expand booking and public materials. Test new simulation effects last so that a change in results has a traceable cause.

### 1. Protect saves, identity and the cover

| Rank | Review | Owner | Needs | First deliverable and check |
|---:|:---:|---|---|---|
| 1 | [01](BACKLOG.md#review-01-improve-the-title-screen-and-communicate-the-games-premise) | Cover | — | **Shipped in Version 251.** Keep the demo visible beside Continue. Retain the guide, replacement prompt and backup checks. |
| 2 | [36](BACKLOG.md#review-36-improve-save-and-recovery-visibility) | Saves | — | **First delivery shipped in 256.** Keep failed edits exportable and recovered careers separate. Extend recovery and conversion under 36. |
| 3 | [40](BACKLOG.md#review-40-establish-a-consistent-historical-brand-identity) | Design | — | **Six decisions approved.** The wide Classic bill shipped in 258. The stacked bill and the remaining document layouts are open. |
| 4 | [00](BACKLOG.md#review-00-replace-harbor-city-and-harbor-city-wrestling) | Names | — | **Shipped in Version 250.** Keep Port Quinlan, PQW and the Tidewater Circuit consistent. Preserve IDs, player names and older careers. |
| 5 | [05](BACKLOG.md#review-05-make-campaign-victory-conditions-permanently-accessible) | Goals | — | **Shipped in Version 252.** Preserve one-action Goals, saved targets, eligible results and the difficulty rules. Reuse the facts in 04 and 31. |
| 6 | [35](BACKLOG.md#review-35-review-mobile-usability-throughout-the-game) | Design | — | **Booking controls shipped in 256.** The 14 phone findings followed in 259, 261 and 263. Test on physical devices and repeat the five-player exercise. |
| 7 | [35A](BACKLOG.md#review-35a-platform-architecture-and-distribution-strategy) | Saves | — | **Transfer design mapped.** Verify the device round trip against V4.2 Part 2. Offline play shipped in 267. Desktop distribution remains unscheduled. |

### 2. Complete the first week

| Rank | Review | Owner | Needs | First deliverable and check |
|---:|:---:|---|---|---|
| 8 | [31](BACKLOG.md#review-31-clarify-campaign-victory-and-defeat-explanations) | Verdicts | 05 | **Verdict shipped in 256.** Keep exact margins and the qualifying bout. The optional review, assessment and attempt comparisons remain open. |
| 9 | [03](BACKLOG.md#review-03-introduce-each-wrestler-at-first-booking-and-revisit-significant-changes) | Opening | — | **Shipped in Version 253.** Keep the actual pair, significant-change tracking and once-per-career record intact when changing booking or saves. |
| 10 | [02](BACKLOG.md#review-02-make-the-first-meaningful-decision-a-wrestling-decision) | Opening | 01, 03, 36 | **Shipped in Version 254.** Preserve the first call, price edits and unfinished booking. Charge the budget once. Leave New Game and beta flows intact. |
| 11 | [06](BACKLOG.md#review-06-explain-the-consequences-of-the-first-weeks-decisions) | Opening | 02, 05 | **Shipped in Version 256.** Keep explanations optional and tied to recorded results. |
| 12 | [04](BACKLOG.md#review-04-give-new-players-a-recommended-opening-strategy) | Advice | 05 | **Shipped in Version 257.** Preserve the first call and prevent duplicate reports on reload. Leave Ask Stan to 29. |

### 3. Connect career, town and financial records

| Rank | Review | Owner | Needs | First deliverable and check |
|---:|:---:|---|---|---|
| 13 | [14](BACKLOG.md#review-14-make-individual-wrestler-development-more-visible) | History | 36 | **Record dated development.** Adapt the approved weekly history design to existing roster history. Preserve assessments at the time and mark older gaps. Start here for shared history writes. |
| 14 | [15](BACKLOG.md#review-15-create-a-visual-feud-history) | History | 36 | **Open a permanent feud file.** Prove a stable bout link, then distinguish separate feuds from the whole rivalry. Use one weekly heat reading and every actual performance. |
| 15 | [34](BACKLOG.md#review-34-improve-wrestler-history-and-statistical-records) | History | 15 | **Expand the Territory Record Book.** Use the feud ledger for career and opponent records. Retain earnings before checks expire. Add development from 14, financial reconciliation from 30 and honours from 33 in later passes. |
| 16 | [23](BACKLOG.md#review-23-give-each-town-a-stronger-individual-identity) | Circuit | — | **Give each town a recognisable file.** Start with the existing Millbrook sheet and actual visits. Preserve generated towns. Defer changes in taste or demand to measured trials. |
| 17 | [24](BACKLOG.md#review-24-explain-why-the-same-card-drew-differently-in-five-towns) | Circuit | 23 | **Explain the five houses.** Compare actual dates on one tour, link the settlement and separate ticket sales from reactions. Keep attendance and scoring unchanged. |
| 18 | [30](BACKLOG.md#review-30-improve-historical-financial-comparisons) | Books | 36 | **Reconcile weekly and annual accounts.** Reconcile settlements, overhead, guarantees and cash in cents before adding comparisons. Preserve the missing history needed by 34 and 33. |
| 19 | [25](BACKLOG.md#review-25-explain-the-full-consequences-of-ticket-prices) | Books | 24, 30 | **Explain admission and break-even.** Show price effects and the three break-even measures from the same accounts. Preserve the current demand model and exact cents. |
| 20 | [29](BACKLOG.md#review-29-expand-stan-colters-analytical-advice) | Advice | 04, 05 | **Give Stan a consistent memory.** Use shared observations and difficulty limits. Add Ask Stan and dated follow-ups through 14. Other areas can supply facts without waiting for all advice features. |
| 21 | [19](BACKLOG.md#review-19-explain-when-repeated-booking-hurts-interest) | Booking | 15 | **Explain rematch warnings.** Show local history behind existing warnings. Test justified returns and repeated finishes before changing any simulation rule. |
| 22 | [16](BACKLOG.md#review-16-give-feuds-identifiable-stages-of-development) | Booking | 15 | **Show how a feud is developing.** Use recorded encounters and interest for Stan’s judgment. Keep the engine’s eligibility rules and expose uncertainty. |

### 4. Expand booking and share the history

| Rank | Review | Owner | Needs | First deliverable and check |
|---:|:---:|---|---|---|
| 23 | [07](BACKLOG.md#review-07-expand-individual-wrestler-biographies) | Talent | 03 | **Shipped in Version 255.** Retain the shared profile, authored and generated backgrounds, and dated milestones. Extend the record through 14 and 34. Keep the future editor separate. |
| 24 | [17](BACKLOG.md#review-17-expand-long-term-booking-plans) | Booking | 36 | **Reserve future dates and bookings.** Expand the calendar around the saved draft and actual dates. Preserve manual reservations. Add feud context from 16 and promise checks from 09 as available. |
| 25 | [18](BACKLOG.md#review-18-make-booking-conflicts-into-creative-opportunities) | Booking | 17, 19 | **Resolve a conflict without losing the card.** Preview legal alternatives, show consequences and restore the exact draft. Add objections from 11 when that behaviour exists. |
| 26 | [27](BACKLOG.md#review-27-make-local-drawing-power-visible) | Circuit | 24, 34 | **Show local drawing evidence.** Compare advertised appearances, opponents, price and capacity. Credit the actual substitute for performance. Measure confidence before introducing fatigue. |
| 27 | [32](BACKLOG.md#review-32-expand-the-port-quinlan-courier) | Press | 36 | **Separate the public Courier from the Office.** First protect private information. Freeze editions at publication, then link stories to 15 and 34. Share one scrapbook with 37 and item 111. |
| 28 | [22](BACKLOG.md#review-22-give-major-feud-conclusions-a-stronger-presentation) | Show | 15, 16 | **Give major conclusions more weight.** Use a recorded turning point, a skippable payoff and the actual aftermath. Retain evidence for replay. This can ship before interactive shows. |
| 29 | [33](BACKLOG.md#review-33-create-memorable-end-of-season-summaries) | History | 14, 15, 30, 32 | **Close the year once.** Combine the annual paper and private statement. Use 27 for supported draw awards, 29 for Stan and 34 for recipients. Omit unsupported honours. |
| 30 | [37](BACKLOG.md#review-37-create-downloadable-event-posters) | Press | 40, 00 | **Export the advertised bill.** Use existing Show File data for a spoiler-free PNG. Preserve original and changed cards. Add public results and link the scrapbook through 32. |
| 31 | [39](BACKLOG.md#review-39-improve-the-public-website-and-search-visibility) | Website | 01, 00, 40 | **Prepare the public site without opening search.** Keep the demo immediately playable. Preserve both hostnames’ saves with 36, test metadata and crawler files, and retain noindex and beta protection. |
| 32 | [38](BACKLOG.md#review-38-introduce-shareable-booking-challenges) | Challenges | 05, 31, 36, 35A | **Reproduce a challenge offline.** Start with Road to December, territory 2, Easy. Validate identical openings and independent scores. Add 37 invitations later. Defer public rankings. |

### 5. Change simulation rules in measured steps

| Rank | Review | Owner | Needs | First deliverable and check |
|---:|:---:|---|---|---|
| 33 | [08](BACKLOG.md#review-08-give-wrestlers-personal-ambitions) | Talent | 07, 36 | **Give wrestlers individual ambitions.** Store a first ambition and what Stan knows. Test the difference between an advertised opportunity and actually working it. |
| 34 | [12](BACKLOG.md#review-12-develop-relationships-between-wrestlers) | Talent | 07, 36 | **Develop relationships between individuals.** Keep private relationships distinct from on-screen rivalry. Test one-sided resentment, mentoring and departure before adding groups. |
| 35 | [09](BACKLOG.md#review-09-introduce-promises-made-by-the-promoter) | Talent | 08, 36 | **Track and settle promises.** Use dated terms, renegotiation and actual appearances. Integrate with 17 once, including injury or substitution on the deadline. |
| 36 | [10](BACKLOG.md#review-10-expand-wrestler-negotiations) | Contracts | 08, 09 | **Allow meaningful counteroffers.** Build on existing raises and renewals. Test costs and one acceptance per deal. Agree pay fields with 118 before changing starting pay. |
| 37 | [11](BACKLOG.md#review-11-expand-resistance-to-booking-decisions) | Talent | 08, 09, 12 | **Handle objections and refusals.** Give a specific reason, a legal response and a recorded outcome. Apply negotiated terms from 10 when relevant. Protect delegated play. |
| 38 | [13](BACKLOG.md#review-13-expand-the-consequences-of-backstage-incidents) | Talent | 11, 12 | **Resolve backstage incidents.** Test a routine incident and a serious follow-up. Persist private findings and apply consequences once. Keep them out of public exports. |
| 39 | [20](BACKLOG.md#review-20-expand-match-psychology-options) | Show | 36 | **Offer match objectives and broad phases.** Keep quick booking intact. Compare planned intent with actual execution and test unchanged outcomes when unused. Exclude detailed beat scripting. |
| 40 | [21](BACKLOG.md#review-21-offer-occasional-decisions-during-a-show) | Show | 18, 20, 36 | **Manage selected Saturday decisions.** Pause only while a decision can matter. Resume once after interruption. Integrate 11 and 13 events when available. Keep delegation viable. |
| 41 | [26](BACKLOG.md#review-26-investigate-individual-town-ticket-prices) | Books | 25 | **Allow optional local prices.** Keep standard road pricing as the default. Validate price, advertised amount, receipt and delegation under unchanged demand before testing local sensitivity. |
| 42 | [28](BACKLOG.md#review-28-expand-persistent-local-crowd-memory) | Circuit | 19, 23, 27 | **Balance persistent crowd memory.** Trace existing local effects first. Test one effect at a time against matched saves. Add media reach with 32 only after checking for double counting. |

## Integration order

Follow the [gates](INTEGRATION-PLAN.md#gates-between-the-tracks) and [reservations](INTEGRATION-PLAN.md#reservations) before starting work. Keep today’s save writer until the V4.2 exact saves qualify at P3. History features need P2 capture and P4 read rules. Simulation changes wait for P5.

**First playable checkpoint.** Test the splash page with an existing save and a draft. The public demo button must stay visible. Cancel replacement and confirm the old career still opens. Start the demo twice, once with the guide off. Both fresh runs should open on the actual main event with a finish to call. Change the pairing, leave, reload and finish booking. Check the bill, charge the budget once, then find what changed and the goal it affected. Repeat with a blocked save and recover the current work. Confirm that New Game still opens in the Office and Continue resumes the saved step.

| As soon as this is ready | Work that can proceed together | Bring it together here |
|---|---|---|
| Versions 250–256 shipped | Preserve Goals, the first call, introductions, biographies, coaching, recovery and verdict evidence together. | A–D and the 02 and 05 handoffs are closed. Retain the first playable checkpoint as a regression check. |
| Reports shipped in 257 | Preserve the player’s booking when checking advice, campaign targets and reports. | Keep the evidence from 05 consistent across 04 and 31. Avoid duplicate letters on reload. |
| Stable dates, bout IDs, old-save defaults and one agreed weekly write | History prepares 14 and 15. Circuit prepares 23 and 24. Books checks 30. Press tests public and private facts for 32. | Add each record through the same writer. Prove one tour survives compaction and replay. Then connect 34, 25 and 29 to the evidence they need. |
| Proven bout links and town files | Booking prepares 19 and 16. Talent can expand 07. Circuit can calculate 27. Press can lay out 37. Show can stage 22 once 16 is clear. | Share the original bill, revised bill and actual result. Connect 17 before 18. Connect 33 once the annual records reconcile. |
| Reliable portable saves and stable public names | Prepare 39's copy and route checks against the actual cover. Test 38 with two independent starts. Audit candidate packaging under 35A. | Keep public indexing, rankings, cloud accounts and store releases separate owner decisions. Verify saves on both public hosts before any routing change. |
| A baseline season and repeatable tests | Design 08 alongside 12. Test 20 in isolation. Compare 26 and 28 separately against the same unchanged season. | Add 09 after 08. Test 10 and 11 against the same promises, bring 12 into 11, then add 13. Connect 21 to 18 and 20. Change one simulation rule at a time. |

**Keep later decisions separate.** The profile in 07 should accommodate a future wrestler creator. Existing pay and renewals can support 10 while 118 awaits a salary decision. Recheck 25 and 30 if starting pay changes. Review 20 covers objectives and broad phases. Detailed match scripting stays in 119. Review 35A uses V4.2 for transfers. Desktop distribution is unscheduled. Mobile stores remain outside the [platform plan](PLATFORM-PLAN.md#not-doing).

### Who edits shared files

Name one integration owner at a time for each row. Other chats can work on examples, data readers, designs and tests in their own files. A handoff ends when the receiver checks the examples against the agreed revision.

| Shared area | Edit ownership and safe handoff |
|---|---|
| Web screens | One chat connects changes to `packages/web/src/main.ts`, `page.html`, `ui/Frame.tsx`, `ui/Home.tsx` and `ui/frame.css` at a time. Keep Goals available during the first call. Preserve the shipped cover and verify interrupted booking. Design supplies reviewed examples. The screen owner applies them. |
| Save and weekly records | Saves owns `save.ts`, `slots.ts`, migration and the weekly write. History proposes the dated fields, keys and defaults. Agree on missing values, correction and retention before editing `records.ts`, `report.ts` or `year.ts`. Reuse the same record for both participants, towns and awards. |
| Places and promotion | Use the defaults released in I383. One Circuit owner reconciles item 111, `places.ts` and the Millbrook venue file. Record attendance separately from local opinions. |
| Goals and correspondence | Goals owns the judge's inputs and verdict rows. Opening and Advice consume the same results. Advice owns Stan's delivery, memory and difficulty limits. Press owns the public selection. Test that private facts stay private. |
| Planning and shows | One Booking owner edits the draft, schedule, legal alternatives and conflict rules. Talent supplies promise and objection examples. Show owns execution and interruption recovery. Agree on one recorded result per bout before adding live decisions. |
| Money and simulation | Books owns settlement examples and exact cents. Contracts and Circuit supply scenarios. Reserve engine rules, `packages/constants/constants.json` and version changes in turn. Compare the same starting save and choices, including delegated play, before and after each rule. |
| Tests and release records | Take browser checks, versions and decision IDs from the [release owner’s reservations](INTEGRATION-PLAN.md#reservations). Coordinate browser suite and release record edits with that owner. Recheck on current main. |

## Release checks

1. **Claim the work.** Check the current branch list, recent main commits and any local work in other chats. Record the review, owner, base revision, reserved files, dependency being consumed and handoff example in a shared note. If a file is already held, start with a separate test or reader.
2. **Prove the change.** Follow the owner-approved spec and reproduce the case before coding. Check an existing career, a fresh run, delegation and an interrupted save where applicable. For new records, verify missing historical data stays unknown and two reloads cannot duplicate the result.
3. **Review the design every time.** Give the booker an editable running order with the current decision marked, the accountant a ruled ledger with cents aligned and the Courier a lead story with columns. Replace generic font stacks, identical card grids and interchangeable accent colours where they obscure the task. Cover the headings and check whether a player can recognise the document and find the next action. Compare both themes, long names, large text and the 320 px view. Use the full 35 device matrix for shared controls.
4. **Verify together.** Run focused checks, then `pnpm check` and `pnpm test:web` on the combined branch before merging. Keep the build output stable during browser tests. Record checks run, observed results, unresolved failures and whether the change affects simulation, saves or presentation.
5. **Hand over deliberately.** Return the branch and revision, proof of the agreed example, remaining work and files released. Recheck the next dependency against that revision. A review stays open until the approved behaviour is verified. Pushing to main deploys the game. Keep this planning branch separate.

**Suggested shared note**

```text
117 / Review __  |  owner __  |  branch and base __  |  reserved files __
Needs __  |  example and check __  |  result __  |  next owner __
Design reference and visible change __  |  files released __
```

<a id="history"></a>
<details>
<summary>History</summary>

These notes describe the revisions tested at the time. Use the register above for current work and check numbers.

**21 December 2026 · Handoffs closed.** The [follow-up notes at `08a349be`](https://github.com/jtsmith509/payoff/commit/08a349be449eaff8b3796f9afeb75a18443c4f4e) report that both Round 2 builds passed 3,436 tests in isolation. The economy and ratings seeds passed at their original limits. The [corrected browser run](https://github.com/jtsmith509/payoff/runs/156422855811) also passed. Recovery was 394 on the Version 254 trial and 398 with Version 255. Version 256 kept 398–402 for coaching and released recovery as 403.

**Version 256 · Release evidence.** The handoff records [3,477 passing tests](https://github.com/jtsmith509/payoff/runs/156493801430), [876 passing browser assertions](https://github.com/jtsmith509/payoff/runs/156493801828) and [both production builds](https://github.com/jtsmith509/payoff/commit/b5f70f935b68ca237d1c2e03585b0e2fc0094cc9/checks). I389 records a separate local miss on 373 at 320 × 568, also seen on Version 255. The [integration plan](INTEGRATION-PLAN.md#cloudflare-branch-builds) traces the earlier preview failures to Worker configuration and records the fix. A–D released their shared files and hold no release numbers.

**Phone follow-up through Version 263.** After filtering at 390 px, check 375 [failed on main](https://github.com/jtsmith509/payoff/runs/156927391929) and [passed on the Version 260 branch](https://github.com/jtsmith509/payoff/runs/156927361567) with the same tree. I396 now waits for the visible week button after resizing before measuring the label, overflow and 44 px height. The layout changes tested at [`876ddc483`](https://github.com/jtsmith509/payoff/commit/876ddc48316f63a578143fc18afaff529f4c47c4/checks) shipped in **261** (I395). The opening sequence in 262 and 265 belongs to backlog 113, separate from 02’s first decision.

### Original register and test notes

In addition to the five Round 3 returns, no remote branch contains the earlier local commits `7bf203a0`, `bf110447`, `91899a1a7`, `4c3a579f` or `2b41c1716`.

**Current work · 20 December 2026.** The corrected Round 2 build passed all 798 browser assertions. Local project checks are running separately. The coordinator pushed the tested Round 2 and Round 3 branches and the coaching compatibility branch. No release was made from them.

All four original assignments started from [Version 251 on main](https://github.com/jtsmith509/payoff/tree/27283e39f3ef70c523ba309eb71a8ae66a7946b6) on 20 December 2026. Branches in A–D are local working copies. One coordinator updates this register and [backlog 117](BACKLOG.md#117-booking-review). A local test or design can close an assignment while the feature remains open.

| Assignment | Reviews and responsibility | Evidence and next step |
|---|---|---|
| A · Saves | 36 · recovery | `round3/36-recovery` · Returned at `8ad3f7efe`. All 160 focused tests and 53 browser assertions passed. Named saves and backups reopened the copy, with the original intact. |
| B · Design | 35 · booking controls | `round3/35-booking-touch` · Returned at `62dbdd8cf` and `ab35bb87c`. Checks 209, 260 and 312 passed. All 14 headliner return trials kept the edited finish. Check 125 is covered by the coordinator’s correction. |
| C · Regression | 00 · custom names in older saves | `round3/00-legacy-names` · Returned at `1b6ceaa1a`. All 175 focused tests and four browser assertions passed. The original 14 fixtures stayed intact. |
| D · Verdicts | 31 · campaign results | `round3/31-verdicts` · Returned at `3a2e11b8e` with 51 focused tests and browser checks 1, 15, 101 and 322 passing. Six campaigns fit both themes at four widths. |
| Opening | 02 · released separately | [Version 254](https://github.com/jtsmith509/payoff/commit/a48ff4b7b96e4c894b2049b3017f65d427407ee3) includes checks 389–393. Keep the first call, interrupted draft, guide, and single week approval in sync with saves. |
| Introductions | 03 · released separately | [Version 253](https://github.com/jtsmith509/payoff/commit/f87e687909d338ff4cd259481a1fb4a38ab9ae27) includes checks 385–388. Preserve the optional career record when an edit is retried. Use the program profile for 07. |
| Biographies | 07 · released separately | [Version 255](https://github.com/jtsmith509/payoff/commit/bc902dd6454fd76b47c91e4cca91b49788c3afff) includes checks 394–397. Both hosting builds succeeded and the public site reported `bc902dd`. The release tree matches `f8a23ba72`. Recovery is 398 on the combined local branch. |
| Coaching | 06 · separate assignment | [Review 06](https://github.com/jtsmith509/payoff/commit/4daf2f8b7dcc4cdeae56bafcf93caf6223894afc) has its own font packaging change and checks 398–402. `2708b9d36` retains that packaging and moves the recovery test to 403. |
| Goals | 05 · released separately | [Version 252](https://github.com/jtsmith509/payoff/commit/b32b3689e23ed027f2445a0ad5877932f6bdd96c) includes checks 382–384. Reuse [campaign-goals.ts](https://github.com/jtsmith509/payoff/blob/b32b3689e23ed027f2445a0ad5877932f6bdd96c/packages/web/src/campaign-goals.ts) for 04 and 31. Retain the phone dock and the ability to return to the same edit. |

**Round 2 release tests · fb691218e.** The original full browser run passed 797 assertions and failed 125 at 451.58 px, beyond the 450 px limit. A six-line header correction on `dfac4573f` puts save status beside the date at 1280 px and above. The same test passed at 437.84 px, with all 798 browser assertions passing. On the original build, 3,434 unit tests passed while two property checks hit their 10-second limits with another browser running. Run both project suites in isolation and replay the two seeds at the original limits.

**Round 3 integration.** `009fade1a` on the Version 253 base passed the web build, web typecheck, focused lint, 229 tests across 15 suites and all 103 assertions from 25 browser checks. The four patches plus the header correction produced the same tree. Both hosting builds for Version 254 succeeded and the public site reported `a48ff4b`. On `review/117-round-3` at `b80da5144`, all 231 focused tests and 126 assertions across 29 browser checks passed. The first call and price edits survived a reload and one approval ran once. Checks 389–393 stayed intact. Recovery is 394 on this build.

**Published code.** [Round 2](https://github.com/jtsmith509/payoff/tree/fix/117-save-header) · `dfac4573f`, [Round 3 with Version 255](https://github.com/jtsmith509/payoff/tree/review/117-biographies-and-opening) · `6bada58cb` and [coaching compatibility](https://github.com/jtsmith509/payoff/tree/review/117-coaching-check) · `2708b9d36` are separate branches. GitHub project CI passed on all three. The [Round 3 checks](https://github.com/jtsmith509/payoff/commit/6bada58cb2d62bdcc83214886564c03259f444bd/checks) report failures for both Cloudflare preview builds, with no error details on GitHub. Investigate before release. Neither public site was changed by these pushes.

**Round 2 handoffs.** A added status, retry and backup cleanup on `review/36-save-safety` at `91899a1a7`, with 123 focused unit tests passing. B fixed Books on `review/40-design-guide` at `4c3a579f`. All 40 links passed in 22 cases. See the compatibility and release results below.

**Version 255 compatibility.** On the Version 253 base, adding the first biography preview exceeded the 6 MiB page limit by 630 bytes. The isolated build at `2b41c1716` passed 240 focused tests and 82 browser assertions. With Version 254 and Review 07 at `f8a23ba72`, the original packaging exceeded the same limit by 7,536 bytes. `6bada58cb` keeps each copyright and declaration, prints identical font licence terms once, and retains the two library licences. The page fits at 6,261,808 bytes. Browser checks 389–393 cover the opening, 394–397 cover biographies and 398 covers recovery. All 242 tests in 17 focused suites and 146 assertions across 37 browser checks passed on `review/117-biographies-and-opening`. The web build, typecheck, scoped lint, source notices and hosted font check passed too. Applying the complete patch to `bc902dd64` and testing a Git merge with Version 255 both produced the exact tree tested on `6bada58cb`. The earlier builds keep the original packaging.

**First assignments returned.** A delivered an isolated helper with 12 new cases and 104 focused tests passing. B delivered a design proposal and audit of five screens in both themes at nine sizes. C checked the released build and D supplied a verdict specification and tests. A and C supplied separate probes for the blocked save retry and the custom-name import defect on Version 251. No screen, save writer or scoring change has shipped from these assignments.

**Follow-up build · 25c3acfa9.** The save helper, interrupted booking flow, Books repair and backup safeguard applied cleanly on top of the two original repairs. The separate web build and all 17 assertions in browser checks 4, 260, 294 and 312 passed with both follow-ups present. Keep the original release tests isolated. The Opening work is separate.

**Introductions compatibility · fb691218e.** Both hosting builds for Version 253 succeeded and the public site reported f87e687. The release merged cleanly into the local follow-up branch. Its web build, 135 tests across seven focused suites and all 44 browser assertions passed. Checks 4, 260, 294, 312 and 382–388 covered the save, booking, Books, Goals and introduction paths together. Different careers received fresh introductions. A rematch stayed quiet and five wins prompted one update. See the Round 2 release checks above for this revision.

**Goals compatibility · e00f5bd4d.** Both hosting builds for Version 252 succeeded and the public site reported b32b368. Version 252 merged cleanly into the local follow-up branch. All 21 assertions passed across checks 4, 260, 294, 312 and 382–384. Closing Goals returned to the unfinished draw at the same scroll position and focus. Every tab offered Goals. The sellout stayed provisional and the cash margin stayed exact. Both the combined patch and the two stages applied to Version 252 produced this same local tree. This build remains separate from the original release test branch.

**First two repairs.** A’s `7bf203a0` is isolated as `23f28b95` on the combined branch. All 16 new retry tests passed. B’s `bf110447` is isolated as `3cf70cb1`. Check 260 went from 28 failures in 36 combinations to zero, including a separate 320 px trial at 150% text.

**Release tests · 3cf70cb1.** Passed on Node 22.23.5, pnpm 10.28.0 and Playwright Chromium 153. The full `pnpm test:web` run passed all 762 assertions in 2 h 5 min. The build stayed unchanged throughout. After Chromium finished, `VITEST_MAX_WORKERS=1 pnpm check` passed type checking, lint, all 3,409 tests in 235 files and generated documentation in 14 min 24 s. All release time limits were unchanged.

A run with two workers alongside Chromium timed out in naming, economy and ratings. One worker alongside Chromium timed out in naming and economy. All three recorded random inputs passed with additional time during diagnosis. On this machine, run the full project and browser commands sequentially to avoid resource contention. No test or timeout changes were needed for the successful runs.

**Combined checks.** The web build, scoped lint and all 157 tests across nine focused suites passed on Node 22.23.5. Chromium preserved the draft, last save and backup when a mid-booking write was denied. A subsequent edit survived reload. With Chromium filled to its native quota, the autosave advanced to week index 43 and rolling copies went from three to two. Named saves, export, import and resuming an old backup passed. Checks 4, 37, 125, 260, 261, 312 and 379, plus the full-storage portion of 40, covered the save and display changes, including both themes, changed finishes, 44 × 44 px targets, keyboard focus and zoom.

**Integration priorities.** Recheck current main and Opening. Run `pnpm check` and `pnpm test:web` on the final integrated revision before merging, then verify on physical devices. Keep the interrupted booking and narrow layout checks for 02. C owns the custom-name import. Coordinate any save validation changes with A. Reviews 04 and 31 can now use `roadEvidence`, `cashProgress` and the other saved evidence from 05.

**Reproducible verdict.** For 31, use Road to December, territory 2, opening 3. Take each proposal through the Office path and reload twice. Check 4,000 paid and a $33,045.34 gain. The decisive bout is `51.Sat.3` at 2.25, one star short of 3.25. `51.Sat.5` is a 3.75 headliner without a qualifying payoff. The weekly shortcut produces a different cash result on this build. Preserve the saved cents and the official grade from the qualifying bout.

**Verification boundary.** Keep performance and verification results attached to the specific revision tested. Use Node 22.23.5 from `.nvmrc`. Five engine snapshots differed on Node 24 and passed on Node 22. The 10,000-name test passed on its own after timing out under concurrent load. Retain C’s custom-name probe as a regression for older careers. A’s new unit tests and B’s expanded browser check now travel with the two repairs.

**Shared edits.** Opening needs to preserve the released Goals navigation. Take turns with the shared page, browser checks and release records. Recheck current main and the next free numbers at integration. A–D have no release reservation. E and F have no active assignment.

**Updating the register.** On each handoff, compare against the current branch, record what was tested and identify the next owner. Mark shipped only with release evidence. Keep unverified findings separate. The coordinator reconciles the two documents on the planning branch. Leave game releases with their assigned owners.

</details>

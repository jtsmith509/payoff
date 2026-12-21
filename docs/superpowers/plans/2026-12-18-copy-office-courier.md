# Copy pass release 3 Implementation Plan

**Goal** — Give the player precise terms, dates and results with less repeated explanation.

**Architecture** — Keep decisions and records in the existing page. Give presentation decisions pure helpers. Integrate independently tested changes against Version 236 on a single release branch.

**Tech Stack** — Node 22, pnpm 10, TypeScript, DOM, Preact, Vitest, Playwright.

**Spec** — `docs/superpowers/specs/2026-12-18-copy-office-courier-design.md` (approved).

## Global constraints

Use AGENTS.md, deck §§6–8 and the applicable §10 checks. Paths below are relative to packages/web. For each task first run the changed test files with `pnpm exec vitest run` and the numbered checks in test-browser/smoke.cjs against the existing build. Verify the intended failures. After each implementation rerun the units and rebuild with `pnpm build:web` for the browser checks and their neighbours. Keep existing checks, migrate their assertions and name the changes in the commit. Never rebuild while that copy is under test. Use both palettes and 320, 390, 430 px and desktop. Keep focus, announced changes, difficulty limits and the October regression.

## Review focus

Check a closed Office that can reopen, a counter changing a single term, distinct payments of equal value, a held feud on its first eligible date and a replacement in the middle of a loop. Older saves lack some evidence.

## Task 1. Pay and correspondence

- [ ] Extend test/desk-letters.test.ts, underpay-copy, renewal-copy and hub-calls tests and check 324. Cover short and grouped pay, a dated signed complaint, approval, waiting, reopening, ineligibility, zero points and the three levels.
- [ ] Update src/desk-letters.ts, underpay-copy.ts, renewal-copy.ts, hub/calls.ts and main.ts. Use the same pay state for each route. Preserve the reply, Undo and focus.
- [ ] Run the checks including 254 and 259. Commit the letters and Office summary.

## Task 2. Television and visitor

- [ ] Extend broadcast-copy, bids and saturdays tests and check 325. Separate trials and judged counts, rejection and a one-term agreement, slots, costs and affected pair.
- [ ] Use renewalCount, offerTerms and the actual visitor deal in src/broadcast-copy.ts, bids.ts, saturdays.ts and main.ts. Keep dates and limits where the choice is made.
- [ ] Verify the broadcast and Office screens and their older checks. Commit the comparison and advice.

## Task 3. Talent, Circuit and Books

- [ ] Add coverage for one payment versus equal amounts, filtered totals, progress, dates, entries and an empty shelf in test/ and check 326.
- [ ] Edit src/main.ts, paper.ts, potential.ts, help-copy.ts and places.ts as needed. Keep roster and payment identity, actual venue and ledger facts, and official ratings.
- [ ] Check selection, Sign, opening a check and returning from a record. Commit the territory screens.

## Task 4. Feuds and the headliner

- [ ] Test statusWords, the deadline and freshness in test/feud-table.test.ts and check 327. Include a hold, an active block, ready now, no fresh option and a missed deadline.
- [ ] Update src/feud-table.ts and main.ts from the actual path and available starts. Keep help, planning controls and the dated next action.
- [ ] Verify adjacent feud checks and commit the timing changes.

## Task 5. Reporting and the paper

- [ ] Extend test/results-copy.test.ts and report tests. Add checks 328 onward for the series, history, links and next action. Reject a changed pair or finish, an unsupported injury and a tie for most wins.
- [ ] Update src/report.ts, results-copy.ts, main.ts and page.html. Derive the lead and supporting facts from WeekReport. Give verified major events priority. Keep old reports usable. Reduce the review to useful comparisons and actions.
- [ ] Check consecutive weeks, shorter loops, a Saturday, reloads, return focus and the October regression. Commit the Courier and its checks.

## Release

- [ ] Review the integrated work. Fix findings test first. Record I370 and update BACKLOG 99 and 100. Verify `pnpm check` and the full `pnpm test:web` on the release tree.
- [ ] Fetch main, merge with --no-ff and push. Confirm both Workers Builds on the merge and payoffwrestling.com's payoff-build value. Report the changes, decisions and deferrals.

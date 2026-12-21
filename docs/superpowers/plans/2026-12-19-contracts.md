# Manage contracts without losing your place implementation plan

Follow the [approved design](../specs/2026-12-19-contracts-design.md) from Version 244, `255d134`. Use the execution plan and test-first workflow on the release branch.

**Goal** — Work through expiring deals in the Inbox and review a signing and a release together from Talent.
**Architecture** — Derive the due list from this week's roster and original deals. Read the actual renewal answers. Keep the proposed pair of moves local to Talent until Apply. Use the existing Office and Change paths.
**Tools** — TypeScript, Vitest, Playwright, Node 22 and pnpm 10.

## Constraints and review

Follow AGENTS.md. Page only. Guard against a counter described as accepted, a changed answer losing other negotiations, an approved signing counted twice, replacing a hidden choice without asking and losing a booked bout without warning. Preserve the weekly limits and the allowance.

## Contracts due

- [x] Add renewal cases in `packages/web/test/contracts.test.ts` for active expiring deals in key order, a counter, a departure and later or suspended deals. Add check 351 in `packages/web/test-browser/smoke.cjs` for answering several memos, changing an earlier answer, the total and resuming.
- [x] Run `pnpm exec vitest run packages/web/test/contracts.test.ts` and the new check after `pnpm build:web`. See the missing list fail.
- [x] In `packages/web/src/contracts.ts` build `contractsDue` from the roster, original deals, current week and answers. In `packages/web/src/main.ts` show the group on the current memo and its final receipt. Reopen just the selected answer. Preserve the individual slip and counter rules.
- [x] Style the list in `packages/web/src/page.html`. Verify the units and checks 253 and 351. Commit.

## Sign, release and review

- [x] Extend the unit file for `rosterImpact` with a signing, release, charge, unchanged size, withdrawals and old deals without terms. Add numbered browser checks from 352 for direct choices, limits, search, sorting, Undo, Back, Apply, held bookings and the closed Office.
- [x] Run the focused tests on the old controls. See the missing review fail.
- [x] In `contracts.ts` calculate the count and cost from the Office's original roster and pool. In `main.ts` share the pending pair between the rows and panel, put the totals in the action bar and review on paper. Apply to the existing draft once. Keep other business and name affected bookings.
- [x] In `page.html` fit actions on both boards and keep focus above the phone dock. Migrate earlier browser checks that sent a choice straight to the Office. Run those checks and the new ones. Check 320, 390 and 430 px and desktop in both palettes. Commit.

## Release

- [x] Run `pnpm check` and `pnpm test:web`. Retain both October 25 cards in `october` and checks 313–318 and 341.
- [x] Record I378 in `docs/DECISIONS.md`, update 114 in `docs/BACKLOG.md` and cross-reference 109.

Merge with `--no-ff` and push main. Verify both Workers Builds checks and the public build hash.

## Verification

The new unit and browser cases failed on the old controls. Checks 351–354 passed all 38 assertions in Chromium and WebKit. On the full run, check 151 still expected the balance before a retirement after the Office had already returned the charge. The revised check verifies $0 at the start, $2,500 and an available signing after confirmation, the refund in the results and memo, and the balance the following week.

`pnpm check` passed 3,324 tests in 228 files, type checking, lint and the generated docs check. The full `pnpm test:web` rerun passed all 686 assertions. Both October 25 variants passed with three straight DQs or a clean fourth and two DQs.

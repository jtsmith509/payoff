# First-week usability and card approval implementation plan

Work on first-week-249 from b36815b. Track tasks with checkboxes.

**Goal** — Let a player pick a wrestler immediately and tell whose card will run.

**Architecture** — Keep the draft’s existing data and one live summary in main.ts. Fit the list, disclosure and footer in page.html. Use the existing call and broadcast facts in hub/next.ts so both versions of the shared week button stay in step.

**Tech stack** — Node 22, pnpm 10, TypeScript, CSS, Vitest and Playwright.

**Spec** — [Approved design](../specs/2026-12-20-first-week-design.md).

## Global constraints

Follow AGENTS.md. Page only. Keep both October 25 cards, all previous checks, the earlier allowance and the existing one-click approval path. Preserve tap targets, focus, contrast and the offline page limit.

### Task 1. Reproduce both first-week problems

- [x] In packages/web/test/hub-next.test.ts separate an untouched proposal from the player’s call and completed card on ordinary and TV weeks. Test the visible outcome of draft focus protection in packages/web/test/draft-controls.test.ts.
- [x] Add numbered checks from 373 in packages/web/test-browser/smoke.cjs. Measure the visible and tappable first row, live summary, disclosure, invalid selection, arrow and Tab focus, and short window. Reproduce the 43 hidden matchups in 19688. Exercise a reload, a resized card, a locked bout, a broadcast stop and a one-press run. Watch the tests fail on Version 248.

### Task 2. Update the draft and the week button

- [x] In packages/web/src/main.ts and src/page.html bring the wrestlers up, group help and costs, retain warnings and keep the focused control above the sticky summary. Use src/draft-controls.ts for the measured scroll adjustment.
- [x] In packages/web/src/hub/next.ts distinguish the booker’s proposal in the existing approval branch. Keep action IDs, other calls, delegated choices and the broadcast stop.
- [x] Run the focused Vitest tests and browser checks, including draft, guide, card and October regressions. Inspect both colour schemes and the 320, 390, 430 and 640 × 360 layouts. Record any migrated assertion in its commit.

### Task 3. Verify and release

- [x] Record I382 and the remaining work for 116, 97 and 61. Check the diff and commit named files.
- [x] Run pnpm check and pnpm test:web to completion before merging. All 3,388 tests passed in 233 files. The complete browser run passed all 755 assertions, including both October 25 cards, without rebuilding dist during the run.

## Release

Merge with --no-ff, push main and verify both Workers Builds and the public build hash.

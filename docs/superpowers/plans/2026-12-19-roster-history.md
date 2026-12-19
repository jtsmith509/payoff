# Roster averages and history implementation plan

Use superpowers:executing-plans on roster-history-247, starting from 67fe232.

**Goal** — Show what the promoter drafts, keeps and features through eight seasons.

**Architecture** — Share the five measures between draft picks, Office entries and archived readings. Record the first Office read, month ends and last four headliners in an optional page save field. Keep the display separate from the simulation.

**Tech stack** — Node 22, pnpm 10, TypeScript, Vitest and Playwright.

**Spec** — [Approved design](../specs/2026-12-19-roster-history-design.md).

## Global constraints

Follow AGENTS.md. No engine changes. Use civil dates, signed figures with −, responsive layouts at 320, 390 and 430 px and visible focus in both palettes. Run tests before implementation. Stage named files only.

## Review focus

- Empty and resumed selections leave no stale values. A sort leaves the same mean.
- A hidden signing, an absence and a visitor affect the counts correctly.
- Equal grade bands give identical displays on Hard, even after a change.
- An existing save or a fifth week in March cannot create an extra month.
- Road repeats, substitutes, cancelled shows and Saturday billing keep their proper weight.

## 1. The five measures

Files — `packages/web/src/roster-history.ts`, `packages/web/test/roster-history.test.ts`, `packages/web/test-browser/smoke.cjs`, `packages/web/src/main.ts` and `packages/web/src/page.html`.

- [x] Test `averages(rows, difficulty)` with empty, reordered and masked rows. Check 365 selects Zaitsev and Zane in territory 19688 and expects 656, 59, 67.5, 56 and 34.5. Cover Clear, the booker, reload and keyboard navigation.
- [x] Run `pnpm exec vitest run packages/web/test/roster-history.test.ts` and the numbered check. Verify failure.
- [x] Implement `RosterReading`, draft conversion, grade and delta formatting and a compact draft footer.
- [x] Verify the same tests, then commit the draft.

## 2. The recorded roster

Files — `packages/web/src/roster-history.ts`, `packages/web/src/save.ts`, `packages/web/src/main.ts` and `packages/web/test/roster-history.test.ts`.

- [x] Test `officeReading`, `recordRosterWeek` and `readRosterHistory`. Cover unfiltered current and proposed contracts, the last four headliners and 96 months in 416 weeks. Assert zero duplicate readings and no future or damaged history after loading.
- [x] Run the focused Vitest file and see the missing functions fail.
- [x] Connect the first Office view, the week commit and save decoding. Use the stored estimate records without consuming a draw. Keep the first known date and distinguish drafted, confirmed and temporary choices.
- [x] Run Vitest on roster-history, save and year, then commit.

## 3. Compare the roster

Files — `packages/web/src/main.ts`, `packages/web/src/page.html`, `packages/web/src/roster-profile.ts`, `packages/web/test-browser/smoke.cjs` and the roster history tests.

- [x] Add checks from 366 for sign, release, Undo and confirmation, history through Play ahead and reload, grade privacy, small screens, focus and an older save. Observe failures.
- [x] Render current, baseline, change and proposed values. Add dated trends, yearly comparisons, a text equivalent and Who headlines with each billed pairing. Include the year close in the review.
- [x] Run the new checks and the adjacent draft and roster cases. Review both palettes and commit.

## 4. Verify and ship

- [x] Review the diff. Keep `october` and checks 313–318 and 341. Run `pnpm check` and the full `pnpm test:web`. Both must pass.
- [x] Record I380 and update BACKLOG 106. Merge with `--no-ff`, push main and verify both Workers Builds and the public hash.

## Release checks

The reviewed code at `e237257` passed `pnpm check` (3,374 tests in 232 files) and [the full browser suite](https://github.com/jtsmith509/payoff/actions/runs/50551687984/job/155981981853) (747 assertions). Both October 25 cards passed. Check 353 caught the roster review overlapping the phone controls at 320 px. The sheet now centres above the controls. The original check passed in both palettes.

# Port Quinlan implementation plan

Work on port-quinlan-250 from ec0d52e. Track tasks with checkboxes.

**Goal** — Put Port Quinlan Wrestling on the Tidewater Circuit in both new and existing games.

**Architecture** — Start with the standard town and promotion profile. Use the same labels for the game, paper and print. Upgrade legacy names when reading a supported game or exporting it. Keep the original save safe until the usual write.

**Tech stack** — Node 22, pnpm 10, TypeScript, Vitest and Playwright.

**Spec** — [Approved design](../specs/2026-12-20-port-quinlan-design.md).

### Task 1. Reproduce the old identity

- [x] Capture Version 249 games before rebuilding. Check the actual save structure, the print and media paths, and the artwork against D237.
- [x] Add failing tests in packages/web/test and numbered checks from 378 in packages/web/test-browser/smoke.cjs. Cover new games, older defaults, custom names, history, direct export and reload.

### Task 2. Rename and preserve

- [x] Update packages/engine/src/gen, TV offers, media, the page and print sources. Preserve stable identifiers and unrelated names. Migrate assertions on the old defaults.
- [x] Update the save reader, list and export paths. Exercise archived reports, named slots, backups, imports and unchanged game facts.
- [x] Run focused tests, both October 25 variants and check phone widths, desktop, both palettes and the built page.

### Task 3. Verify and release

- [x] Record I383 and Review 00. Leave other reviews on the active booking-review branch. Review the diff and commit named files.
- [x] Run pnpm check and the full pnpm test:web. All 3,393 unit tests and 758 browser checks passed. Keep dist unchanged during browser runs.

## Release

Merge with --no-ff, push main and verify both Workers Builds and the public build hash.

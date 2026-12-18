# Copy pass release 2 Implementation Plan

**Goal** — Shorten setup, the first week and six story endings while keeping each verdict traceable to the run.

**Architecture** — Keep the scenario definitions, page renderers and pure copy helpers. Build independent changes against the same Version 235 baseline and integrate them on the release branch. The running game and save format stay compatible.

**Tech Stack** — TypeScript, DOM, Preact, Vitest, Playwright.

**Spec** — `docs/superpowers/specs/2026-12-18-copy-stories-design.md` (approved).

## Global constraints

Paths are relative to packages/web. Use AGENTS.md and the December 17 copy deck §§3, 4, 9 and relevant checks in §10. Use Node 22 and pnpm 10. Before each change run its new unit tests and numbered smoke check to red. Rebuild only when the corresponding browser run has finished. Run affected neighbours and retain existing coverage.

## Task 1. Title, Settings and campaign selection

- [ ] Extend test/front.test.ts, test/scenarios.test.ts and test-browser/smoke.cjs check 319. Expect Continue's real name and date together, opt-in help, one premise, short controls and the Promotion Mode feature gates.
- [ ] Change src/front.ts, src/main.ts, src/styles.ts, src/scenarios.ts and src/page.html. Put the save directly under Continue, keep disclosures and report handling, shorten the catalog and retain locked rows. Use current bars in the six Victory conditions, with dated schedules and a distinct mandatory gate.
- [ ] Test light, dark, phone widths and desktop. Migrate assertions about the previous title, setup and Settings. Commit the front door.

## Task 2. First-week guide

- [ ] Test the live instructions and opt-in behaviour with a pure helper in src/guide-copy.ts, test/guide-copy.test.ts and browser check 320. Include the empty pair, draw, singular and plural remaining, filled card and results.
- [ ] Update src/main.ts guide setup, targeting and coach. Keep opt-in off by default, support a newcomer on the demo, hide unsupported toggles, preserve a guide in progress and use Skip or Done. Migrate the existing guide checks and commit.

## Task 3. Active story goals

- [ ] Add tests in test/story-goals.test.ts and browser check 321 for the next milestone, dynamic thresholds, the required floor and the vacant belt.
- [ ] Update src/main.ts and pure helpers in src/story-goals.ts for the live goals, milestones and finish hint. Keep the current scenario rules, real dates, active routes and the next goal after a decision. Exercise all six and a legacy save. Commit.

## Task 4. Verdicts

- [ ] Extend test/ending-copy.test.ts and browser check 322 for verdict priority, real winners and misses, ties, several routes, missing history, replay context and removal of feedback on every ending.
- [ ] Update src/ending-copy.ts, src/main.ts and the scorecard helpers as needed. Keep verdict and route truth, photos, award and unsaved states. Migrate previous heading and email expectations with equivalent checks. Commit.

## Release

- [ ] Review the integrated branch and fix findings test first. Record I369 with checks. Update BACKLOG 99 Status and Open and the next item in 100. Verify pnpm check and the full pnpm test:web on the final tree.
- [ ] Check main, merge with --no-ff, push main and confirm both Workers Builds on the merge and the public payoff-build hash. Report the version, rulings and deferrals.

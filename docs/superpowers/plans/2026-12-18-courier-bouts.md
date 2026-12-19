# What happened in the ring Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal** — Make every match count in the Courier for Version 241.

**Architecture** — Group actual night results in courier.ts. Preserve a pair's optional weekly read with its last appearance. Render the paper through nightLines and reuse the bout record and town links.

**Tech Stack** — TypeScript, CSS, Vitest and Playwright.

**Spec** — [Approved design](../specs/2026-12-18-courier-bouts-design.md)

## Global Constraints

Node 22 and pnpm 10 from the root. Paths below are relative to packages/web. Follow AGENTS.md for words, touch targets, testing and shipping. Page only. No change to the simulation. Keep the October 25 fixtures and checks 313–318. Do not rebuild dist during browser tests.

## Review Focus

- A substitute under the same number opens only the right pairing.
- A night with no rating contributes no zero to the average.
- A pair working the loop and Saturday gets one weekly read.
- Hard, old saves and a rebuild must never reveal unavailable facts.
- A phone with long names must still reach every bout and get focus back.

## Task 1. The actual cards

- [x] Add tests in test/courier.test.ts and test/october.test.ts for four nights, splits, reversed order, substitutions, missing IDs, partial ratings, broken finishes, falls, draws and both October finishes. Assert the six results in order and the correct count of DQs.
- [x] Run pnpm exec vitest run packages/web/test/{courier,october}.test.ts and see the missing report fail.
- [x] In src/courier.ts build boutGroups(nights) from NightLine and MatchLine, with one list of runs per road pairing and one entry per Saturday bout. Sum only rated nights and summarise the different decisions. Keep seriesOf's headline rules.
- [x] Rerun the tests. Expect green and commit the grouping.

## Task 2. What the week proved

- [x] In test/report.test.ts and test/courier.test.ts cover repeated escapes, payoff, staleness, missing evidence, ended feuds, level precision, a pair working both cards, packing and corrupt data. Run the tests and see the missing observations fail.
- [x] In src/report.ts and src/courier.ts attach the optional weekly read from the settled events and booker estimates at the live close in src/main.ts. Avoid duplicate heat in the called lead. Validate in src/save.ts and retain the field in src/year.ts.
- [x] Run pnpm exec vitest run packages/web/test/{courier,report,career-close,save,call-lead}.test.ts and commit on green.

## Task 3. Around the territory

- [x] Add numbered checks from 340 in test-browser/smoke.cjs for the road example, opening the right nights, returning focus, Saturday's order, reload and the two October outcomes. Run on the previous page. Expect the undercard to be absent.
- [x] Replace the last-match selection in nightLines in src/main.ts. Keep the links, cancellation, single promo summaries, business and local buzz. Fit the entries and dated detail in src/page.html.
- [x] Build with pnpm build:web and run the new checks with 313–318, 328 and 332–333, both palettes and 320, 390 and 430 px. Migrate affected assertions, retain their coverage and commit.

## Release

Review the full branch. Require pnpm check and pnpm test:web to pass before merging. Record I374 and update 107. Merge with --no-ff, push main, confirm both Workers Builds and the public build hash.

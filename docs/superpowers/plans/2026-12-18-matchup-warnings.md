# Hide matchups with warnings Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal** — Exclude warned pairings before a promoter selects them in Version 242.

**Architecture** — Share a short pairing warning across the quick picks, Matchups and Pick wrestlers. Build the eligible list before ranking and keep the editor's full reasons.

**Tech Stack** — TypeScript, CSS, Vitest, Playwright.

**Spec** — [Approved design](../specs/2026-12-18-matchup-warnings-design.md)

## Global Constraints

Node 22, pnpm 10, AGENTS.md. Paths below are relative to packages/web. Page only. Preserve the save format, delegation and both October 25 variants. Do not rebuild dist during a local browser run.

## Review Focus

- A resolved penalty stops hiding that pair and ordinary rematches stay available.
- The twenty-sixth pairing can take the place of a hidden leader.
- A warning cannot slip back through a suggestion or a feud outside the shortlist.
- With every option hidden the promoter can recover without losing a wrestler, search or lock.
- Hard and phones must keep names and warnings readable without exposing forecasts.

## Task 1. Evaluate the pair before booking

- [ ] Add test/matchup-warnings.test.ts. Check both orders, a 48% settlement, Hard, expiration, same sides, a goal, overlapping reasons and a clean rematch. Check exclusion before the 25, extra feuds and all rows on Hard.
- [ ] Run `pnpm exec vitest run packages/web/test/matchup-warnings.test.ts` and see the missing helper fail.
- [ ] Create src/matchup-warnings.ts. Return a brief reason or null from matchupWarning using the active settlement, sides and goal. Return eligible and shown rows and a hidden count from matchupList, given rows in rank order, the filter, Hard and the limit.
- [ ] Repeat the test, expect green and commit the helper and tests.

## Task 2. Choose the pairing

- [ ] Add numbered checks starting at 342 in test-browser/smoke.cjs. Exercise a settled pair, the quick picks, full list, individual opponents, a held choice, a lock, Show all, empty choices, Hard, keyboard and phone layouts.
- [ ] Run against the previous build and see the new control missing.
- [ ] In src/main.ts share the pairing facts with the editor, filter the choices and booker's suggestion for an open pair, keep current bookings and a local preference. Offer the reason before selection. In src/page.html fit the choices, warning, count and 44×44 controls without clipping.
- [ ] Run `pnpm build:web` and exercise the new checks with 123, 313–318, 339 and 341, the neighbouring matchup checks, light and dark at 320, 390 and 430 px. Verify Show all restores a deliberate rematch and the high warning. Commit on green.

## Release

Review the branch. Require `pnpm check` and the whole `pnpm test:web` before merging. Record I375 and update BACKLOG 115 and the playtest order. Merge with --no-ff, push main and verify both Workers Builds and the live hash.

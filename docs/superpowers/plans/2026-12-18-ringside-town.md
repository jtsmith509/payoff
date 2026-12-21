# What the town thought Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal** — Give a promoter one local outcome in the night's results for B08, Version 238.

**Architecture** — Read the week's town summaries and the actual decisions once while building a live report. Keep two facts with an eligible night through ordinary saves and packed archives. Use the same night detail in current and older weeks.

**Tech Stack** — TypeScript, Vitest and Playwright.

**Spec** — `docs/superpowers/specs/2026-12-18-ringside-town-design.md`

## Global Constraints

Paths below are relative to packages/web. Use Node 22 and pnpm 10 from the root. Follow AGENTS.md for copy, accessibility, named staging and shipping. Page only. Preserve the saved October 25 card and the clean fourth alternative. Never rebuild dist during a browser run.

## Review Focus

- A shared loop card can finish differently from town to town.
- A finish cost can coexist with a gain or be masked by a limit.
- A cancelled date cannot earn Normal its fourth night.
- A later visit must leave earlier reports alone.
- Packing a long career must retain new observations and leave older weeks free of invented ones.

## Task 1. Record the week's local result

**Files** — src/report.ts, src/save.ts, src/year.ts, test/report.test.ts, test-browser/smoke.cjs.

- [ ] In report.test.ts give two nights opposite changes, reverse the summaries and change the booked finish alone. Expect a rising Millbrook with a finish cost and an independent result elsewhere. Cover a draw, no contest, clean card, limits, missing evidence, fourth visit, cancelled date, Hard, rebuild and packed and damaged saves. Add numbered browser checks 332 and 333.
- [ ] Run `pnpm exec vitest run packages/web/test/report.test.ts` and the two new checks against Version 237. Confirm the local observations and sentences are missing.
- [ ] Give weekReport an optional fourth argument with difficulty, prior nights by town and constants. For live, eligible nights, store `buzz?: { trend: 'up' | 'down' | 'steady', finishes: boolean }` on NightLine from the matching week summary and townFinishCost. Keep the reason conditional on complete local evidence.
- [ ] Validate the optional field in checkReport and append it to the packed night's tuple in packWeek and unpackWeek. Run report, save, year and october tests to green. Commit these files by name.

## Task 2. Give the result under the house

**Files** — src/main.ts, src/report.ts, test/report.test.ts, test-browser/smoke.cjs.

- [ ] Run the new browser checks again before wiring the page. Check 332 opens the Courier's night and checks the saved result, phone widths, palettes and reload. Check 333 covers the Normal boundary and Hard.
- [ ] Pass the run's difficulty, townNights history and pinned constants to weekReport. Format the approved sentence with the saved name and facts in `buzzLine(n: NightLine, level: Difficulty): string | null`. Put it once below the house in weekReportPanel.
- [ ] Run the focused tests, including checks 313–318, 328–329 and 332–333. Compare results, money, awards, verdicts and decisions across the six stories and Promotion Mode. Commit the page and tests by name.
- [ ] Review the branch against the spec. Cover findings with failing tests first.

## Release

- [ ] Record I371 and update BACKLOG 100. Pass pnpm check and the full pnpm test:web before merging.
- [ ] Check main, merge with --no-ff and push main. Confirm Workers Builds for payoff and payoff-demo and the live payoff-build hash. Report the release, decisions and remaining work.

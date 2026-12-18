# One reversible Saturday finish Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal** — Give the promoter one checked, reversible finish change in Review Saturday for Version 235.

**Architecture** — A pure selection and inverse edit, the existing booking check at the cards decision, and a private action on the current draft or delegated card.

**Tech Stack** — TypeScript, Vitest and Playwright.

**Spec** — `docs/superpowers/specs/2026-12-18-ringside-finish-design.md`

## Global Constraints

Paths below are relative to packages/web. Work from the root with Node 22 and pnpm 10. AGENTS.md governs words, focus, phone widths, named staging and shipping. Leave simulation and pay unchanged. Never rebuild dist during a browser run.

## Task 1. Find one legal alternative

**Files** — src/finish-change.ts, test/october.test.ts, test/finish-change.test.ts, test-browser/smoke.cjs.

- [ ] Extend the saved October case. Assert a clean fourth, the two closing DQs, the remaining mixed warning, an unchanged lock and exact Undo. Test blocked, mixed, unflagged, stale and later-edit cases. Add browser checks 316 and 317.
- [ ] Run the new unit and browser checks to red against Version 234.
- [ ] Implement a pure scan over finishReview's span. Use the live booker view, public risk, protection, title outcome, plans, scripts and the engine's whole-card validator. Patch only finish. Bind Undo to the same week and bout.
- [ ] Run the unit tests to green. Commit the planner and its tests.

## Task 2. Let the promoter try it and take it back

**Files** — src/main.ts, src/save.ts, src/ui/frame.css, test-browser/smoke.cjs.

- [ ] Show the exact change or the reason it is unavailable. Check again on Apply. Reopen Ready as a draft, preserve the call and support Undo across reload. Remove stale undo data.
- [ ] Exercise assisted fill, delegation, locked runs, reload, focus, 44 px targets and both palettes at phone widths. Run checks 313, 316 and 317 and affected neighbours to green. Commit the controls.
- [ ] Review the branch and fix any findings with failing tests first.

## Release

- [ ] Record I368 and update BACKLOG 100. Pass pnpm check and the full pnpm test:web before merging. Confirm the clean tree and latest main.
- [ ] Merge with --no-ff and push main. Verify both Workers Builds on the merge commit and payoff-build on payoffwrestling.com. Report rulings and deferred work.

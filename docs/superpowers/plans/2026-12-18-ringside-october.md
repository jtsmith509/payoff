# One complete Saturday Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal** — Give the promoter a private running order and the house one reliable decision in Version 234.

**Architecture** — Derive the review from the live cards. Record presentation facts when building the report. Share the ruling with print and playback.

**Tech Stack** — TypeScript, Preact, Vitest and Playwright.

**Spec** — `docs/superpowers/specs/2026-12-18-ringside-october-design.md`

## Global Constraints

Paths below are relative to packages/web. Use Node 22 and pnpm 10 at the root. AGENTS.md governs words, accessibility, named staging, and shipping. No engine change or extra gameplay draws. Check light and dark, focus, 44×44 targets and 320, 390 and 430 px. Append numbered checks to test-browser/smoke.cjs. For each task run its Vitest files with `pnpm exec vitest run packages/web/test/<name>.test.ts` and exercise its checks against `pnpm build:web` before and after the change. Never rebuild during a browser run.

## Review Focus

1. The fourth bout is the first flagged, even with a main-first builder and promo rows.
2. A matching locked call stays the player's after a reload. A feud worked on the road stays off the omission list.
3. A station offer alone earns no TV credit. An archived week keeps its house crew.
4. A challenger can win by DQ without a change of holder. A draw and a no contest each have no winner.
5. Losing the last wide frame or stepping early leaves the ruling readable.

---

### Task 1: B01–B03, the private running order

**Files** — src/running-order.ts, src/main.ts, src/ui/Frame.tsx, src/ui/frame.css, test/october.test.ts, test-browser/smoke.cjs.

**Interfaces** — `finishReview(bouts)` returns counts, minutes and one optional flag with its first bout. Use the current cards, lock and fill records and existing row navigation.

- [ ] Save both October variants. Assert `expect(review.minutes).toBe(93)` and `expect(review.flag?.minutes).toBe(51)`. Test mixed windows, draws, no contests, omissions and quiet cards. Add check 313 for a filled card, private review, reload, direct opening and mobile fit.
- [ ] Verify failure on the missing summary and review.
- [ ] Implement the pure scan and omission check. Add the private review to the week action and preserve the call and any edits when opening a row.
- [ ] Run october and 313 to green. Commit the review and tests.

### Task 2: B05–B06, the crew and decision

**Files** — src/official.ts, src/report.ts, src/bill.ts, src/year.ts, src/save.ts, src/main.ts, src/call-lead.ts, src/title.ts, test/official.test.ts, test/call-lead.test.ts, test-browser/smoke.cjs.

**Interfaces** — Add optional versioned facts to MatchLine and crew to the saved night. `officialResult(m: MatchLine)` returns the public ruling. Task 3 reads the same facts.

- [ ] Test actual winners, a changed finish, no contest, draws, falls, DQ retention, vacancy, known methods and unknown detail. Assert `expect(officialResult(clean)).not.toMatch(/pinfall/i)`. Round-trip an archive. Add check 314 for the program, results and reload.
- [ ] Confirm the missing credits and unsupported pin fail.
- [ ] Join the night and match to title events in report.ts. Preserve facts across packing. Wire credits, public result and private comparison. Migrate affected assertions.
- [ ] Run official, call-lead, report, bill, title and 314 to green. Commit the report and tests.

### Task 3: B07, visible endings

**Files** — src/show-plan.ts, src/show-play.ts, src/main.ts, src/page.html, test/show-plan.test.ts, test/show-play.test.ts, test-browser/smoke.cjs.

**Interfaces** — Read the saved decision in planShow. Carry a brief sightline caption through playShow and retain the decision when a painting fails.

- [ ] Test the witnessed hold, hidden foul, clean signal and missing art. Assert `expect(frames.some(f => f.frame === 'cheat')).toBe(false)` for the witnessed DQ. Add check 315 for muted decisions and stepping.
- [ ] Verify failures against the stock sequence.
- [ ] Use the existing frames and time budget. Keep unsupported methods generic. Show the ruling independently of the canvas, with one accessible announcement.
- [ ] Run show-plan, show-play and 315 to green. Commit the endings and tests.

## Release

- [ ] Record I367 with checks and update BACKLOG 100. Verify pnpm check and the full pnpm test:web, then review the whole branch and repeat verification after fixes.
- [ ] Merge with --no-ff, push main, confirm both Workers Builds and the seven-character payoff-build value at payoffwrestling.com.

# Home Layout Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The home screen's first desktop screen holds the night, the calls and the tiles: a side column, a one-line
welcome, and the main event in one place.

**Architecture:** One pure function decides which calls Home lists; `Home.tsx` wraps the calls and tiles in a side
column; `frame.css` lays it out above 1000 px and keeps today's layout below (the side column is `display: contents`
there). The year-from-scratch takeover (`introPanel`, main.ts) becomes a strip with a Stan's note toggle.

**Tech Stack:** TypeScript, Preact (`src/ui`), plain DOM helpers in `main.ts`, vitest, the Playwright smoke suite.

**Spec:** `docs/superpowers/specs/2026-12-15-home-layout-design.md`

## Global Constraints

- Page only: no engine, rule or save-format change.
- Between 761 and 1000 px and at 760 px and narrower, Home looks as today.
- Never "his"/"her" for wrestlers; Stan is "he".
- Old browser checks are migrated, never deleted to pass.
- Existing ids keep working: `#intro`, `#intro-close`, `#intro-opening`, `#intro-booker`, `#home-call`,
  `#call-book-all-home`, `#call-change-home`, `#home-other`, `#calls-empty`, `#tile-date`.

## Review Focus

- A week where the main event's call is the only open decision: the calls box must not say "Nothing needs you".
- A later week with all five tiles and three or more calls: the side column must not push the page wider or overlap.
- The week after Dismiss, and a reload: the welcome must stay dismissed and never reappear folded open.
- Keyboard: Stan's note toggle and Other ways reachable by Tab and announced as expanded/collapsed.
- A storyline's takeover (Road to December, Three Saturdays): unchanged and still fully readable.

Each is pinned in check 251 (Task 2) or the unit test (Task 1), except the storyline, which checks 1, 26 and 129's
existing reads cover.

---

### Task 1: The calls Home lists

**Files:**
- Modify: `packages/web/src/hub/model.ts`
- Modify: `packages/web/src/ui/Home.tsx`
- Test: `packages/web/test/hub-model.test.ts`

**Interfaces:**
- Produces: `homeCalls(calls: readonly Call[]): { shown: Call[]; empty: string | null }` in `hub/model.ts`.

- [ ] **Step 1: Write the failing test** `describe('homeCalls')`:
  - `[call, office]` → `shown` is `[office]`, `empty` null.
  - `[call]` → `shown` `[]`, `empty` `'Nothing else needs you this week.'`
  - `[]` → `empty` `'Nothing needs you this week. The office has it in hand.'`
  - `[office, underpaid]` → both shown, order kept.
- [ ] **Step 2:** `npx vitest run packages/web/test/hub-model.test.ts` → FAIL (`homeCalls` not exported).
- [ ] **Step 3:** Implement `homeCalls`; `CallBox` in `Home.tsx` renders `shown` and the `empty` text in `#calls-empty`.
- [ ] **Step 4:** Same command → PASS; `npx tsc --noEmit -p packages/web` → 0.
- [ ] **Step 5:** Commit (with Task 2, one commit: the browser check covers both).

### Task 2: The side column, the strip, the panel's buttons

**Files:**
- Modify: `packages/web/src/ui/Home.tsx`, `packages/web/src/ui/frame.css`, `packages/web/src/main.ts` (`introPanel`),
  `packages/web/src/page.html` (`.intro` strip rules)
- Test: `packages/web/test-browser/smoke.cjs` (new check 251)

**Interfaces:**
- Consumes: `homeCalls` (Task 1).
- Produces: `.home-side` (calls box, then `.home-tiles` holding the tiles); `#intro-note` (button, `aria-expanded`,
  `aria-controls="intro-booker"`); `.tile-where` on the big date's night-and-town line when it isn't the Classic.

- [ ] **Step 1: Write check 251** (after check 250): a year from scratch (`#scenario-sandbox-year`, draft, wait for
  `#confirm-owner` then answer the Office) at 1440 × 900, then 1280 × 800, on Home, read with `page.raw`:
  - `.home-side`'s left ≥ `.big-panel`'s right and its top within 2 px of the panel's top;
  - `#intro` height ≤ 110; `#intro-booker` hidden; `#intro-note` `aria-expanded="false"`; after clicking it, the quote
    is visible and `aria-expanded="true"`;
  - every `.call-card` and every `#home .tile` has its bottom ≤ the window height;
  - no `.call-card[data-kind="call"]` on Home;
  - `#home-call` and `#call-book-all-home` visible; `#call-change-home` and `#delegate-menu` inside `#home-other`;
  - `#tile-date .tile-where` not visible;
  - `document.documentElement.scrollWidth` ≤ the window width;
  - at 390 × 844: `#tile-date .tile-where` visible (the phone keeps it).
- [ ] **Step 2:** Build (`npx tsx build.ts`), run check 251 alone (wrapsub3 shard) → FAIL (no `.home-side`).
- [ ] **Step 3:** `Home.tsx`: wrap the calls box and tiles in `<div class="home-side">…<div class="home-tiles">`; the
  desktop `call` state renders Call the finish, Book every bout myself and the `#home-other` disclosure (the phone
  as today); `office-first` renders no Open; the date tile's line gets `tile-where` when `opens` isn't from the Classic
  (add `where: boolean` to the date tile's model).
- [ ] **Step 4:** `frame.css`: above 1000 px, `.home-grid` 5 columns, panel `1 / 4`, `.home-side` `4 / 6` as a grid
  (calls, then `.home-tiles` two across, `.tile-courier` spans both, tiles' `min-height: auto`); `.tile-where`
  hidden above 760 px. At 1000 px and below, `.home-side, .home-tiles { display: contents }` and the old tile rules
  (re-pointed from `.home-grid > .tile` to `.home-tiles > .tile`).
- [ ] **Step 5:** `introPanel` (year from scratch only): one row: crest, `h3` "You've opened <name>" with
  `#intro-opening` beside it as a note, `#intro-note` "Stan's note" toggle, `#intro-close`; `#intro-booker` rendered
  with `hidden` unless `introNoteOpen`. Drop "January, year one: a territory from scratch."
- [ ] **Step 6:** Build, check 251 → PASS; `npx tsc --noEmit -p .` → 0.
- [ ] **Step 7:** Commit.

### Task 3: Migrate, verify, ship

- [ ] **Step 1:** Find the checks that read the main event's row (`callCards`, `.call-card[data-kind="call"]`,
  `#call-open-call`) or Home's desktop buttons, and move each to the big panel (`#home-call`) or the week button.
- [ ] **Step 2:** Full browser suite in 3 shards → all pass (221 run with 44).
- [ ] **Step 3:** Docs: D231 (the layout), I351, BACKLOG note; `pnpm -s check` → 0.
- [ ] **Step 4:** Final review (fresh reviewer), fixes test-first, merge to main, publish Version 218, ping.

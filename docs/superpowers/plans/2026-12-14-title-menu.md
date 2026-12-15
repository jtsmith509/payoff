# The title on one screen — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The title fits one window: the menu sits on the painting, Continue opens a card for your game, and the fine print moves into a Settings & info panel.

**Architecture:** All in `titleScreen()` (`packages/web/src/main.ts`, ~line 2650) and the title's CSS in `packages/web/src/page.html`. Two new `<dialog>`s rendered by the title: `#continue-menu` and `#title-info-dialog`, opened with `showModal()` the way the page's other dialogs are (look at how `dialogFor` / file dialogs open and restore focus, and follow that).

**Tech Stack:** TypeScript, the page's `h()` helper, CSS in `page.html`, Playwright suite `packages/web/test-browser/smoke.cjs`.

**Spec:** `docs/superpowers/specs/2026-12-14-title-menu-design.md` (approved by the owner).

## Global Constraints

- Wide screens: the menu (Continue · Load Game · New Game · Settings & info) is inside the painting's cover column, under the tagline; at 1280×800 and 1440×900 the title page has no vertical scroll on the demo build with a save (`document.scrollingElement.scrollHeight <= innerHeight`). Phone (390×844): painting, cover, buttons stacked; no horizontal scroll.
- Nothing is printed under any title button. Play Demo's and Resume roster draft's lines become the buttons' `title` tooltips.
- Continue keeps id `#continue` and its label ("Continue", or "Read the final paper"); it opens `#continue-menu`: heading, your game (the `infoLine` facts, one per line or two, plus " · rebuilt on this version when you continue" when `status === 'rebuild'`), primary `#resume` (label "Resume", or "Read the final paper"; calls `continueAuto`), link-style `#other-saves` (→ Load Game, focus `load-title`), Close. Focus lands on `#resume`; Escape/Close return focus to `#continue`.
- `#title-info` (a link-style button, text "Settings & info") opens `#title-info-dialog`, holding in order: `#motion-toggle` (same text and behaviour), feedback (`#feedback-note` / `#feedback-title`), `#tester-line` (+ `#owner-open`) when signed in, `#build-stamp`, `#privacy-note`, copyright, `#credits`. The panel's body carries id `#title-foot`. Focus on open: `#motion-toggle`; close returns to `#title-info`. Feedback and Reports close the panel before opening their own screen/dialog.
- The old `<footer class="title-foot">` under the menu is gone. The rare states (last game can't continue, draft notice, damaged-autosave Discard, title notice) stay under the buttons in the same column. Beta's `playtestsMenu()` and `repliesPanel()` stay below the title.
- New Game stays primary when there is nothing to continue; Load Game always offered.
- No model IDs anywhere. Stage named files only. `zz-*` shard files removed before any commit.

## Review Focus

1. Keyboard: Tab order on the title, the card and the panel; Escape closes; focus returns. A screen reader hears the card's game details (the dialog is labelled by its heading, described by the details).
2. A stale Continue (another tab saved since): Resume reads the autosave when pressed (`continueAuto` already does; the card must not cache the save's text).
3. The flat (unpainted) title art and the beta kicker still lay out; the demo with no save shows Play Demo in the same place.
4. Window heights 700–800 px on a laptop: no scroll at 1280×720 either if it can be had without shrinking the painting below its D217 crop; otherwise state the smallest height that fits.
5. Phone: the card and panel fit 360 px wide, scroll inside themselves if tall.

---

### Task 1: The title, the card and the panel

**Files:** Modify `packages/web/src/main.ts` (`titleScreen` and helpers), `packages/web/src/page.html` (title CSS). Test: `packages/web/test-browser/smoke.cjs` (new check).

- [ ] **Step 1: Write the new browser check** "the title fits one screen: menu on the painting, Continue opens your game, fine print in Settings & info" — with a save in the browser, at 1280×800 and 1440×900: no vertical scroll; `#continue` box lies inside `.title-hero`'s box; no element after the menu in the title section except beta panels (none on this build); no `.note` text under `#continue`. Click `#continue` → `#continue-menu` open, focus on `#resume`, details name the promotion and week; Escape → closed, focus on `#continue`. Click `#title-info` → panel open with `#motion-toggle`, `#build-stamp`, `#privacy-note`, `#credits` inside it; Escape → focus on `#title-info`. `#other-saves` → Load Game. At 390×844: no horizontal scroll, buttons below the painting. Resume enters the game.
- [ ] **Step 2: Run it** with the shard pattern (`npx tsx build.ts`, then `python3 $S/wrapsub3.py test-browser/smoke.cjs test-browser/zz-t.cjs <n>`, the `shimResults` sed, `node test-browser/zz-t.cjs`) — Expected: FAIL.
- [ ] **Step 3: Implement** per the Global Constraints.
- [ ] **Step 4: Run it** — Expected: PASS. Take screenshots at 1440×900, 1280×800 and 390×844 (title, card open, panel open) into `$S/title-menu-shots/` for the owner.
- [ ] **Step 5: Commit.**

### Task 2: The suite follows the title

**Files:** Modify `packages/web/test-browser/smoke.cjs`.

- [ ] **Step 1:** The shared helper near line 415 that clicks `#continue` now also clicks `#resume`. Every check that reads `#continue-detail` reads the card's details instead (open the card first): lines ~1133, ~3202, ~4400. Every check that reads the footer opens `#title-info` first: ~3412 (`#title-foot`, `#feedback-title`), ~6421 and ~13411 (`#motion-toggle`), ~7191 (`#build-stamp`), ~7268 (`#privacy-note`), ~7328 (`#tester-line`), ~7356 (`#owner-open`), ~7408 (`#play-demo-detail` → the button's `title`), ~8329 (`#resume-draft-detail` → the button's `title`). Search for every other `click('#continue')` and footer id and update it the same way.
- [ ] **Step 2: Run** each changed check (shard pattern, the list of numbers) — Expected: PASS.
- [ ] **Step 3: Commit.**

### Task 3: Docs

- [ ] **D222** in `docs/DECISIONS.md` (the owner's words and choices from the spec; the spec path), **I332** where the I entries live (what changed, the check number, the screenshots), and BACKLOG if a title item exists there. Run `pnpm -s check` — Expected: exit 0. Commit.

# Decision Screens on Phones Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make Call the main event, Start a feud, the matchup picker and Talent's panel usable from 320 px to desktop, with 44 px touch targets, and fix Version 226's five deferred minors (Version 227).

**Architecture:**
- Pure rules go in small modules with unit tests: `phone-rows.ts`, `talent-views.ts` and `face-goal.ts`.
- The shared list `simTable` (main.ts) gains a phone note line and a Filters button.
- Start a feud and matchups pass `phone` configs.
- The finish card and the 44 px rules are CSS in page.html.
- Talent picks panel, sheet or drawer from one pure function.

**Tech Stack:** TypeScript, plain DOM (`h()`), CSS container and media queries, vitest, the Playwright smoke suite (`test-browser/smoke.cjs`).

**Spec:** `docs/superpowers/specs/2026-12-16-phone-layouts-design.md` (approved).

## Global Constraints

- Page only: engine, constants and saves unchanged.
- `PHONE_QUERY = '(max-width: 760px)'` stays the phone width; new `SHEET_QUERY = '(max-width: 999px)'`.
- Desktop at 1000 px and up keeps today's layout, except All attributes' drawer and coarse-pointer target sizes.
- Touch targets are at least 44 × 44 px on `(max-width: 760px)` and on `(pointer: coarse)`.
- The finish card applies at a `.finish-table` container width of 540 px or less.
- The drawer is 360 px wide (max `calc(100vw - 16px)`), full height, at the right edge, and modal.
- The ✓ marks only the player's pressed choice; the booker's mark is at least 12 px with its outlined tag.
- Copy rules:
  - no "his", "her", "him" or "himself" for wrestlers (Stan is a fixed male character);
  - none of "taped", "audition", "pilot fee" or "episode" in page strings;
  - a minus sign is U+2212.
- Remove `zz-*` shard files before `pnpm check` or a commit. Stage named files only, never `packages/web` wholesale.
- New browser checks start at 283 and each must fail on Version 226 (main d577c26) first. Add each to a shard list in `$S/shardlists.txt`.

Commands (from the worktree root):
- Units: `npx vitest run packages/web/test`
- Types: `npx tsc --noEmit -p packages/web`
- Build: `cd packages/web && npx tsx build.ts`
- One browser check: `bash $S/runchecks.sh <abs packages/web> test-browser/smoke.cjs <n,...> <log>`, then `grep -E "^(ok|FAIL)|exit=" <log>`.

## Review Focus

1. **Rotating or resizing across 760 or 1000 px with the drawer, sheet or Filters panel open.** The pick is kept, no dialog is left open off-layout, and no focus is lost to `body`. Test: Task 6, check 288's resize step.
2. **The longest wrestler names at 320 px.** Names wrap, and the Start/Book button and the finish card's Heat stay fully on screen. Tests: Task 4 (search the longest-name pair) and Task 5 (320 px).
3. **Hard difficulty (blind).** The finish card shows Feud and Crowd only; phone rows show no stars or first-match item. Tests: Task 4 unit (blind items) and Task 5 (one Hard run at 390).
4. **A remembered or default filter.** After a reload, or with `defaultOn`, the "Filters (N on)" label counts it on first draw. The `only` filter (Feuds' Ended) counts too. Test: Task 3 unit `filtersLabel`, plus check 284's reload step.
5. **Escape in the Filters panel inside the card builder.** It closes the panel only, not the open bout row or the builder around matchups. Test: Task 4, check 286's Escape step.

---

### Task 1: The two percent minors (pure)

**Files:**
- Modify: `packages/web/src/face-goal.ts`; `packages/web/src/main.ts` (the three tier-word lambdas at ~8664, ~8677 and ~15015, and the Easy face checkpoint at ~15273)
- Test: `packages/web/test/face-goal.test.ts`

**Interfaces:**
- Produces:
  - `knownTier(v: number): 'well known' | 'known' | 'a familiar face'`, chosen from `Math.round(v * 100)`: ≥50, ≥25, else.
  - `pctUnder(v: number, ...targets: number[]): string`, generalising `markPct`: `markPct(v, bar)` becomes `pctUnder(v, bar)`. Keep `markPct` as a one-line alias.

- [ ] **Step 1: Write the failing tests**
  ```ts
  it('names the tier from the percent it shows', () => {
    expect(knownTier(0.2499)).toBe('known'); // shown as 25%
    expect(knownTier(0.2449)).toBe('a familiar face');
    expect(knownTier(0.4951)).toBe('well known');
  });
  it('never rounds onto any target from under it', () => {
    expect(pctUnder(0.296, 0.30, 0.45)).toBe('under 30%');
    expect(pctUnder(0.446, 0.30, 0.45)).toBe('under 45%');
    expect(pctUnder(0.30, 0.30, 0.45)).toBe('30%');
    expect(pctUnder(0.2, 0.30, 0.45)).toBe('20%');
  });
  ```
- [ ] **Step 2: Run** `npx vitest run packages/web/test/face-goal.test.ts`. Expected: FAIL (`knownTier` is not exported).
- [ ] **Step 3: Implement** both functions in face-goal.ts.
  - Replace the three local `word` / `knownWords` lambdas in main.ts with `knownTier`.
  - In the Easy face checkpoint, compute `v` as `pctUnder(cp.now ?? 0, cp.target, bar)`.
- [ ] **Step 4: Run** the units and `tsc`. Expected: all pass.
- [ ] **Step 5: Commit**: `git add packages/web/src/face-goal.ts packages/web/src/main.ts packages/web/test/face-goal.test.ts && git commit -m "Tier words and checkpoint percents agree with the percent shown"` (with the trailer).

### Task 2: The three page minors

**Files:**
- Modify: `packages/web/src/main.ts` (`feudStartPanel` ~5530; the Feuds board `simTable('feuds-board'` ~5634; `matchupsTable` ~11544; `guideCoach` step 'details' ~9666; `talentMain`'s `keepFocus` ~7163)
- Test: `packages/web/test-browser/smoke.cjs` (check 283)

**Interfaces:**
- Consumes: `simTable` `noMatch` (exists since Version 226).
- Produces: nothing new.

- [ ] **Step 1: Write browser check 283.** At 1100 px:
  - Open Feuds → `#feud-start`, type "zzqx" in `#feud-start-table-search`. The text beside `#feud-start-table-clear` reads "No pair matches this search." and does not contain "free to start".
  - Same on `#feuds-board-search`: "No feud matches this search or these filters."
  - Same on `#matchups-search` (open the main event's Choose another matchup): "No matchup matches this search or these filters."
- [ ] **Step 2: Run** check 283 on the current build. Expected: FAIL (the old empty text shows).
- [ ] **Step 3: Implement**
  - Set `noMatch` on the three lists with those exact sentences.
  - **Guide:** in step 'details', read the active build's main slot. Use `builds[cardTab]` when it holds the main event, else `builds.loop`. Take the proposal's matching card (`proposal.big` when `cardTab === 'big'`).
  - **Capture guard:** add `SimSelect.shown?: (ids: readonly string[]) => void`. `simTable` calls it after each draw with the keys of the rows drawn (after paging). Talent keeps those keys in a module `talentShown: Set<string>`, and `keepFocus` tests `!talentShown.has(hit.r.id)` in place of `!rowEl(hit.r.id)`.
    - Talent tables don't page today, so no user-visible failure exists to test first.
    - Ledger this as a ruling: the fix is guarded by checks 263 and 264 staying green.
- [ ] **Step 4: Run** check 283, then checks 263, 264 and 280. Expected: all ok.
- [ ] **Step 5: Commit** main.ts and smoke.cjs: "The lists say when a search empties them; the guide and capture guard read what is shown".

### Task 3: The shared list's phone note and Filters button

**Files:**
- Modify: `packages/web/src/phone-rows.ts`, `packages/web/src/main.ts` (`SimPhone`, `simTable`), `packages/web/src/page.html` (`.sim-tools`, `.sim-filters`)
- Test: `packages/web/test/phone-rows.test.ts`, `smoke.cjs` (check 284)

**Interfaces:**
- Produces:
  - `filtersLabel(on: readonly string[], keys: readonly string[]): string`. It returns "Filters" or `Filters (${n} on)`, counting only `on` entries that are in `keys`.
  - `SimPhone<T>.note?: (r: T) => Child`, drawn as `div.pr-note` after `.pr-line`.
  - DOM:
    - `#${id}-filters` is the button (`aria-expanded`, `aria-controls="${id}-filter-panel"`).
    - `#${id}-filter-panel` holds the chips with the same ids as today, plus Clear filters when any is on.

- [ ] **Step 1: Write failing unit tests**
  ```ts
  expect(filtersLabel([], ['a', 'b'])).toBe('Filters');
  expect(filtersLabel(['a', 'b'], ['a', 'b'])).toBe('Filters (2 on)');
  expect(filtersLabel(['a', 'gone'], ['a', 'b'])).toBe('Filters (1 on)');
  ```
- [ ] **Step 2: Run** `npx vitest run packages/web/test/phone-rows.test.ts`. Expected: FAIL.
- [ ] **Step 3: Write browser check 284.** At 390 × 844, open Roster → `#roster-board`.
  - The chips are not visible, and `#roster-board-filters` is visible and reads "Filters".
  - Tap it: `aria-expanded="true"`, and the chips are visible.
  - Tap the first chip: the label updates to "Filters (1 on)" and the panel stays open.
  - Escape: the panel is closed and focus is on `#roster-board-filters`.
  - Reload: the label still reads "Filters (1 on)".
  - The search box, the Sort select and the Filters button each measure at least 44 px high. Search is on its own line; Sort and Filters are on the line below.
  - At 1100 px the chips show inline and there is no `#roster-board-filters`.
- [ ] **Step 4: Run** check 284 on the current build. Expected: FAIL.
- [ ] **Step 5: Implement** in `simTable`, when `phone` is non-null and `opts.filters?.length`:
  - Render the button and a `hidden` panel. Its open state lives in a module `Map<string, boolean>` keyed by the list id (page life only).
  - A chip's handler updates the label in place.
  - The panel's `keydown` Escape closes it, focuses the button and calls `stopPropagation()`.
  - Otherwise render the chips inline as today.
  - Add `filtersLabel` to phone-rows.ts and draw `phone.note` as `div.pr-note`.
  - CSS (phone only):
    - `.sim-tools` wraps: search at 100% width, then Sort and Filters.
    - `.pr-note` is full width and muted at 12.5 px.
- [ ] **Step 6: Run** the units, check 284 and checks 237, 238, 240 and 264 (the existing phone list checks). Expected: all ok. A check that pressed a chip at phone width fails until it opens Filters. Add a suite helper `phoneChip(page, listId, key)` that opens `#${listId}-filters` when present and then clicks the chip, and use it there.
- [ ] **Step 7: Commit** phone-rows.ts, its test, main.ts, page.html and smoke.cjs: "Phones keep a list's filters behind one Filters button".

### Task 4: Phone rows for Start a feud and the matchup picker

**Files:**
- Modify: `packages/web/src/main.ts` (`feudStartPanel`, `matchupsTable`), `packages/web/src/phone-rows.ts`
- Test: `packages/web/test/phone-rows.test.ts`, `smoke.cjs` (checks 285, 286)

**Interfaces:**
- Consumes: `SimPhone.note` and `filtersLabel` (Task 3).
- Produces (pure, in phone-rows.ts, built from cell text the page passes in):
  - `startItems(x: { heat: string | null; first: string | null }): PhoneItem[]`, giving items `{ key: 'heat', label: 'Heat' }` and `{ key: 'stars', label: 'First match' }`;
  - `matchupItems(x: { stars: string | null; heat: string; feud: string | null; canEnd: boolean; mins: string }): PhoneItem[]`, with keys `stars` ("Stars"), `heat` ("Heat"), `feud` ("Feud"), a mark `end` ("Can end", label '') and `mins` (label '', text `${mins} min`).

- [ ] **Step 1: Failing unit tests**
  - `startItems({ heat: '1.00', first: '2.25–3★' })` maps through `itemText` to `['Heat 1.00', 'First match 2.25–3★']`.
  - Blind: `startItems({ heat: 'warm', first: null })` gives `['Heat warm']`.
  - `matchupItems({ stars: '2.25–3', heat: 'warm → hot ▲', feud: '4 wk', canEnd: true, mins: '14' })` gives `['Stars 2.25–3', 'Heat warm → hot ▲', 'Feud 4 wk', 'Can end', '14 min']`.
  - With `stars: null, feud: null, canEnd: false` the stars, feud and end items are gone.
- [ ] **Step 2: Run** the units. Expected: FAIL.
- [ ] **Step 3: Write browser checks 285 (Start a feud) and 286 (matchups)** at 320, 360, 375, 390, 412 and 430 px:
  - `#…-body .phone-rows > li` rows exist.
  - For every visible row, the title and the Start/Book button lie inside `[0, innerWidth]`.
  - `document.documentElement.scrollWidth <= innerWidth`.
  - Changing `#…-sort` reorders the rows.
  - **285:** there is no `#feud-start-table-filters`. At 320 px, search the pair whose combined name is longest (read from the rows) and check that its Start is still in view.
  - **286:** Filters opens, its count updates and Escape closes it. The bout row stays open: its Change or editor is still in the DOM and expanded.
  - At 1440 px both lists are still `table.sim-table`, with today's column count.
- [ ] **Step 4: Run** both. Expected: FAIL (no phone rows).
- [ ] **Step 5: Implement**
  - Pass `phone` to both `simTable` calls, using `items` from the functions above with the cells' own text. Line 1 `title` is the faces plus "A vs B"; Start a feud adds the cooling note and matchups adds the sides line.
  - `actions.row` is the existing Start / Book button, built by the same code as the table cell so ids are unchanged. `menu` is empty.
  - `note` is the style note (Start a feud, only when `pv.styleFit`). `skip` is `['pair', 'act', 'fit']`.
  - These lists get no Rows/Compare toggle: add `SimPhone.noCompare?: true`, which forces Rows and omits `views`.
- [ ] **Step 6: Run** the units, checks 285 and 286, and checks 77, 140 and 240 (existing Start a feud and matchups checks). Expected: all ok.
- [ ] **Step 7: Commit**: "Start a feud and the matchup picker get phone rows".

### Task 5: The finish card

**Files:**
- Modify: `packages/web/src/page.html` (finish table rules ~2626–2643), `packages/web/src/main.ts` (only if the "Selected" mark needs an element: add `span.ft-picked` "✓ Selected" in the pressed row's `.ft-name`, hidden above the container width)
- Test: `smoke.cjs` (check 287)

- [ ] **Step 1: Write browser check 287.** Open Call the main event's finish step at 320, 360, 390 and 430 px, and once on Hard at 390. For every `#step-finish .ft-row`:
  - each child's box lies inside the row's box;
  - no two text boxes in a row overlap (pairwise `getBoundingClientRect` intersection of `.ft-name b`, `.badge`, each `.ft-cell`);
  - the labels `.so-k` are visible;
  - exactly one row contains "✓", and it is the `aria-pressed="true"` row;
  - the `.booker-call` font size is at least 12 px.

  On Hard, each card has 2 cells. At 1440 px `.ft-head` is visible, and rows have 1 + `--ft-cols` grid columns.
- [ ] **Step 2: Run** check 287. Expected: FAIL (the labels are hidden and the badge is 10 px).
- [ ] **Step 3: Implement**
  - `.finish-table { container-type: inline-size; container-name: ft }` and `@container ft (max-width: 540px)`:
    - `.ft-head` is hidden.
    - `.ft-row` gets `grid-template-columns: minmax(0,1fr) auto`, with areas: name and picked on row 1; booker mark and heat on row 2; each further cell `grid-column: 1 / -1` with its `.so-k` shown as a label.
    - `.booker-call` is 12 px with its border kept.
  - Remove the old `@media (max-width: 640px)` block for these rules. The container query replaces it.
  - Show `.ft-picked` only inside the container query.
- [ ] **Step 4: Run** check 287 and checks 176–179 and 279 (the call and finish checks). Expected: all ok.
- [ ] **Step 5: Commit**: "Call the main event's finishes become cards on narrow screens".

### Task 6: Talent's width rule and the drawer

**Files:**
- Modify: `packages/web/src/talent-views.ts`, `packages/web/src/main.ts` (`talentMain`, the media listener near 6544), `packages/web/src/page.html` (`dialog.talent-sheet` ~1423)
- Test: `packages/web/test/talent-views.test.ts` (create if absent), `smoke.cjs` (check 288)

**Interfaces:**
- Produces:
  - `SHEET_QUERY = '(max-width: 999px)'`.
  - `talentPlace(x: { phone: boolean; narrow: boolean; view: TalentView }): 'panel' | 'sheet' | 'drawer'`:
    - `phone` → 'sheet';
    - `narrow` or `view === 'all'` → 'drawer';
    - else 'panel'.
  - `dialog#talent-sheet` gets class `drawer` in drawer mode.

- [ ] **Step 1: Failing unit tests**
  ```ts
  expect(talentPlace({ phone: true, narrow: true, view: 'booking' })).toBe('sheet');
  expect(talentPlace({ phone: false, narrow: true, view: 'booking' })).toBe('drawer');
  expect(talentPlace({ phone: false, narrow: false, view: 'all' })).toBe('drawer');
  expect(talentPlace({ phone: false, narrow: false, view: 'booking' })).toBe('panel');
  ```
- [ ] **Step 2: Run** the units. Expected: FAIL.
- [ ] **Step 3: Write browser check 288**
  - **768 px and 999 px:** a row tap opens `dialog#talent-sheet.drawer[open]`, 360 px wide (±1), with its right edge at `innerWidth`. The table's left half is visible: the first row's name is inside `[0, innerWidth − 360]`. Close returns focus to the row.
  - **1024 px and 1440 px:** Booking shows `aside#talent-panel`. Pick a wrestler, then switch to All attributes: no dialog is open, and the row is `aria-selected="true"`. Tap the row: the drawer opens.
  - **390 px:** the full-screen sheet, with no `.drawer` class.
  - **Resize:** with the drawer open at 999 px, resize to 1100 px on Booking. The dialog is gone, the panel shows the same wrestler, and `document.activeElement` is not `body`.
- [ ] **Step 4: Run** check 288. Expected: FAIL.
- [ ] **Step 5: Implement**
  - `talentMain` asks `talentPlace` with `phoneNow()`, `matchMedia(SHEET_QUERY).matches` and the current view.
  - 'sheet' and 'drawer' both use today's dialog path. The dialog opens only when the pick came from a row tap: set a module flag `talentOpenNow` in the row's `pick` and clear it after `showModal()`. Otherwise the table is drawn with the row selected and no dialog.
  - On redraw from a width change, focus moves to the picked row (or the panel title when the panel shows it).
  - Add a `matchMedia(SHEET_QUERY)` change listener like the phone one.
  - CSS `dialog.talent-sheet.drawer`: `inset: 0 0 0 auto; width: min(360px, calc(100vw - 16px)); height: 100dvh; max-height: none; margin: 0;`, with its `::backdrop` lighter.
  - All attributes drops `.talent-split` at every width.
- [ ] **Step 6: Run** the units, check 288 and checks 263, 264, 237 and 238. Expected: all ok.
- [ ] **Step 7: Commit**: "Talent opens a wrestler in a drawer below 1000 px and in All attributes".

### Task 7: 44 px targets and the desktop guard

**Files:**
- Modify: `packages/web/src/page.html`
- Test: `smoke.cjs` (checks 289, 290)

- [ ] **Step 1: Write browser check 289.** At 390 × 844, and with `hasTouch` plus `isMobile: false` at 1024 × 768 (the coarse pointer), measure each listed control's height and width (both at least 44):
  - roster: `.chip` in the Filters panel, `input[type=search]`, `#roster-board-sort`, `#roster-board-sort-dir`, `#roster-board-filters`, `#roster-board-view-rows`, `#roster-board-view-compare`, `.talent-views .view-tab`;
  - the drawer's or sheet's `#talent-sheet-close`;
  - `feud-start-pick-*`, `match-*`;
  - `#step-finish .ft-row`, `#falls-score .chip` (the falls step from the tv-bids-0.54.0-classic save or any falls bout).

  Report every failure by id.
- [ ] **Step 2: Write browser check 290 (the desktop guard).** At 1440 × 900 with a fine pointer:
  - `.finish-table .ft-head` is visible;
  - `#feud-start-table` and `#matchups` are `table.sim-table` with today's `th` counts;
  - the filter chips are inline and 24 to 30 px high (unchanged);
  - `aside#talent-panel` shows on Booking.
- [ ] **Step 3: Run** both. Expected: 289 FAILs; 290 passes (it guards against regressions and is expected to pass already).
- [ ] **Step 4: Implement** one block `@media (max-width: 760px), (pointer: coarse) { … min-height: 44px; min-width: 44px … }` over those selectors, with padding for single glyphs (↓, Close).
- [ ] **Step 5: Run** checks 284–290. Expected: all ok.
- [ ] **Step 6: Commit**: "Touch targets on the decision screens are 44 px on phones and touch screens".

### Task 8: Suite, shards and docs

**Files:**
- Modify: `docs/DECISIONS.md` (new I360), `docs/BACKLOG.md` (item 97: release 2 done; the Books screens are next), `$S/shardlists.txt` (add 283–290)
- Test: the whole suite

- [ ] **Step 1: Update the docs.** Write I360 with What changed, Checks, Suite migrations (checks moved to `phoneChip`), and Rulings (the drawer at 761–999, Start a feud without Filters, coarse-pointer sizes only). Update BACKLOG 97.
- [ ] **Step 2: Run the checks:** units, `tsc`, `pnpm -s check` (zz files removed first). Expected: all pass, exit 0.
- [ ] **Step 3: Build** dist. Copy it to `$S/suite-r2/packages/web` and run `$S/r2suite.sh`. Expected: three shards exit 0, or only check 221's known "noSave" artefact, which is confirmed by rerunning checks 44 and 221 together.
- [ ] **Step 4: Commit** the docs: "Version 227: decision screens on phones (I360)".

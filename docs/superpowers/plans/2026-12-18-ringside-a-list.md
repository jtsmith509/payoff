# Ringside A list (A03, A04, A06) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Scope the save notices to their action, put the belt letter on Home once (and under Invitations in the Inbox), turn the road turn into a painted sign that names day, town and hall, and bring Home's and the card's tap targets to 44×44 on phones. Ships as Version 233.

**Architecture:** Each item gets a small pure piece with unit tests (`src/notice.ts`, `src/desk-letters.ts`, `src/hub/model.ts`, `src/art.ts`, `src/save.ts`), wired into `src/main.ts` and `src/ui/Home.tsx`, styled in `src/page.html`, and proven by new browser checks in `test-browser/smoke.cjs`. Existing checks that assert the old behaviour migrate in the task that changes it.

**Tech Stack:** TypeScript, Preact (`src/ui/*.tsx`), vitest (`packages/web/test`), Playwright browser checks (`packages/web/test-browser/smoke.cjs`).

**Spec:** `docs/superpowers/specs/2026-12-18-ringside-a-list-design.md`

## Global Constraints

- No "his/her/him/himself" for wrestlers; Stan (the booker) may be "he".
- 1952 words: never "taped", "audition", "pilot fee" or "episode" in page strings.
- Minus sign in copy is U+2212 (−).
- The booker's name comes from `bookerName()` / `bookerShort()`, never a literal "Stan".
- Engine and save format unchanged except `PromoRecord.letter` gaining `'seen'`.
- Paths are relative to `packages/web` unless they start with `docs/`.
- Units: `npx vitest run packages/web/test` (repo root). Types: `npx tsc --noEmit -p packages/web`. Lint and the rest: `pnpm -s check`. Build: `cd packages/web && npx tsx build.ts`. Browser checks: `bash $S/runchecks.sh <web dir> test-browser/smoke.cjs "<ids>" <log>`, where ids are the numbers in the `  // N. ` headers.
- New browser checks are numbered 309 onward, appended after check 308.

## Review Focus

1. **A success notice set, then a re-render on the same screen** (typing in a field, opening a panel): the notice stays visible and the announcer is not written again. Test: check 309 counts announcer writes.
2. **Loading a rebuilt save, then moving between tabs**: the rebuild warning stays until Dismiss or the next week, and Dismiss leaves focus on a heading, not `body`. Test: check 309, second half.
3. **The belt letter already filed when the Inbox opens on it**: it never goes back to `'seen'`, and no envelope tile appears. Test: `letterSeen` unit test, and check 310.
4. **A long hall or town name on the painted sign at 320 px**: the words stay inside the sign box. Test: `roadSceneSvg` unit test (three `<text>` lines, `textLength` when long) and check 311 (text boxes inside the svg box).
5. **A control in the Office panel opened over Home on a phone** (Review cards, the Play ahead pause): it meets 44×44 too, since the panel is part of Home on a phone. Test: check 312 scope includes `dialog.panel`.

---

### Task 1: A03 notices scoped to the action

**Files:**
- Create: `src/notice.ts`
- Modify: `src/main.ts` (the `startNotice` declaration at about line 795; the setters at about lines 1863, 1864, 1890, 3454, 3470; the clears at about lines 1943 and 2013; `banners()` at about line 4028)
- Modify: `src/page.html` (style `.msg.notice` and `#notice-dismiss`)
- Test: `test/notice.test.ts`
- Test: `test-browser/smoke.cjs` (new check 309)

**Interfaces:**
- Produces: `export interface Notice { text: string; kind: 'success' | 'warning'; place: string; week: number }`
- Produces: `export function noticeShown(n: Notice | null, place: string, week: number): Notice | null`. A success is shown only while `place` and `week` both match. A warning is shown while `week` matches, whatever the place.
- Produces: `export function addWarning(n: Notice | null, text: string, place: string, week: number): Notice`. Appends to an existing warning's text with a space, as the load path's `[a, b].join(' ')` does today; a success is replaced.

- [ ] **Step 1: Write the failing tests** in `test/notice.test.ts`:
  - `'a success shows on its own screen and week only'`: `n = { text: 'Saved as “A”.', kind: 'success', place: 'play:home', week: 41 }`. Expect `noticeShown(n, 'play:home', 41)` to be `n`; `noticeShown(n, 'play:card', 41)` to be `null`; `noticeShown(n, 'play:home', 42)` to be `null`.
  - `'a warning follows the player across screens until the week runs'`: same notice with `kind: 'warning'`. Expect it shown at `'play:card'` and at `'settings:home'` in week 41, and `null` in week 42.
  - `'addWarning appends to a warning and replaces a success'`: `addWarning(null, 'A.', 'load:home', 3)` gives `{ text: 'A.', kind: 'warning', place: 'load:home', week: 3 }`. Adding `'B.'` to that gives text `'A. B.'`. Adding `'C.'` to a success gives text `'C.'`.
  - `'nothing to show'`: `noticeShown(null, 'x', 1)` is `null`.
- [ ] **Step 2: Run them and watch them fail.** Run `npx vitest run packages/web/test/notice.test.ts`. Expected: FAIL, because the module is missing.
- [ ] **Step 3: Implement `src/notice.ts`** with the two functions above. They are pure, with no DOM.
- [ ] **Step 4: Run the tests again.** Expected: PASS.
- [ ] **Step 5: Wire it into `main.ts`.**
  - `let startNotice: Notice | null = null;`.
  - `noticePlace(): string` returns `` `${screen}:${view}` ``.
  - `noticeWeek()` returns `game?.world.week ?? 0`. On a load, set the notice after `game = saved` so the week is the loaded game's.
  - Save As `done()`: a success sets `{ kind: 'success', place: noticePlace(), week: noticeWeek() }`. `noRoom` is a warning built through `addWarning`.
  - The dropped, rebuilt and restore-failed notices use `addWarning`.
  - Each time a notice is set, call `announce(text)` once. `announce` is the existing `#announcer` helper.
  - The two clears set `null`.
  - In `banners()`, compute `shown = noticeShown(startNotice, noticePlace(), noticeWeek())`. If `startNotice` is set and `shown` is null, set `startNotice = null`, so a hidden notice never comes back.
  - Render `shown` as `p.msg.notice`, with `data-kind` set to the kind, and **no** `role`/`aria-live`, because the announcer has already spoken it.
  - A warning also renders `button#notice-dismiss.link` (text `Dismiss`). On click it sets `startNotice = null`, calls `render()`, and then focuses the first `#app h2[tabindex="-1"]`, or `#app` when there is none.
- [ ] **Step 6: CSS.** `#notice-dismiss` gets `min-width: 44px; min-height: 44px` and sits at the end of the notice line. A warning is styled like `.msg` with the warning ink the page already uses for `.msg.bad`'s neighbours. Pick the existing token; add no new colours.
- [ ] **Step 7: Browser check 309** (`// 309. Save notices scoped to the action (Ringside A03).`):
  - Count `#announcer` writes with a MutationObserver installed by an init script.
  - Start a year from scratch (`scratchRun`) and use Save As with the name `A03 save`.
  - Expect: `#app` contains `Saved as “A03 save”`. The announcer was written once with that text. The notice `p.msg.notice` has no `role` attribute.
  - Open the Delegate menu (any in-place re-render on Home). Expect the notice still shown and the announcer write count unchanged.
  - Click `#tab-card`. Expect no `Saved as` in `#app`. Click `#tab-home`. Still none.
  - Use Save As again, then run the week (`#delegate-run`, then wait for `#confirm-owner` or `#home`). Expect no `Saved as` in `#app`.
  - Second half: load the old-version save used by check 2788's rebuild case (reuse the same fixture and steps). Expect `p.msg.notice[data-kind="warning"]` matching `/rebuilt on this version/`. Click `#tab-roster`, then `#tab-home`; it is still there. Click `#notice-dismiss`. Expect the notice gone and `document.activeElement` to be an `h2`.
  - No page errors.
- [ ] **Step 8: Build and run checks 309 and the Save As check** (the check whose text begins `Save As keeps a named slot`; find its id in the `// N.` header above line 2760). Expected: all ok.
- [ ] **Step 9: Commit** `src/notice.ts test/notice.test.ts src/main.ts src/page.html test-browser/smoke.cjs` with the message `A03: save notices scoped to the action`.

### Task 2: A04 the belt letter on Home, Invitations in the Inbox

**Files:**
- Modify: `src/save.ts` (`PromoRecord.letter`, `promoOf`)
- Modify: `src/desk-letters.ts` (`DeskLetter.invite`, `beltLetter`, `inboxGroups`, new `letterSeen`)
- Modify: `src/belt-proposal.ts` (`proposalLetter` sets `invite: true`)
- Modify: `src/hub/facts.ts` (`HubFacts.letter`)
- Modify: `src/hub/model.ts` (`Tile` kind `'letter'`, `hubModel` tiles)
- Modify: `src/ui/Home.tsx` (`TileBody` case `'letter'`)
- Modify: `src/main.ts` (`hubFacts`, `homeProps` `onTile`, `inboxFile`, `fileBelt`)
- Modify: `src/page.html` (the envelope tile)
- Test: `test/desk-letters.test.ts`, `test/hub-model.test.ts`, `test/save.test.ts`
- Test: `test-browser/smoke.cjs` (new check 310; migrate check 303)

**Interfaces:**
- Produces: `PromoRecord.letter?: 'new' | 'seen' | 'filed'`. `'new'` stays readable for old saves and means unseen.
- Produces: `DeskLetter.invite?: boolean`. It is true on the belt letter and the proposal letter.
- Produces: `export function inboxGroups<T extends { key: string }>(mail: readonly T[], letters: readonly DeskLetter[]): { waiting: DeskLetter[]; invites: DeskLetter[]; earlier: Array<T | DeskLetter> }`. `waiting` holds the letters with `waiting && !invite`. `invites` holds every `invite` letter, waiting or not. `earlier` holds the rest of the letters and then the mail.
- Produces: `export function letterSeen(prev: 'new' | 'seen' | 'filed' | undefined): 'seen' | 'filed'`. A filed letter stays `'filed'`; anything else becomes `'seen'`.
- Produces: `HubFacts.letter: { from: string; heading: string } | null` and `Tile` member `{ kind: 'letter'; from: string; heading: string }`.

- [ ] **Step 1: Write the failing unit tests.**
  - `desk-letters.test.ts`, `'the belt letter is an invitation, never under Needs your answer'`: `beltLetter({ week: 10, window: <a window with introduction ≤ 10>, earned: false, filed: false, town: 'Harbor City' })` has `invite: true` and `waiting: true`. With it and a waiting renewal letter, `inboxGroups([], [renewal, belt])` gives `waiting` = `[renewal]`, `invites` = `[belt]` and `earlier` = `[]`.
  - `desk-letters.test.ts`, `'a filed belt letter stays under Invitations'`: `filed: true` lands in `invites`, not `earlier`.
  - `desk-letters.test.ts`, `'letterSeen never unfiles'`: `letterSeen(undefined)` and `letterSeen('new')` give `'seen'`; `letterSeen('seen')` gives `'seen'`; `letterSeen('filed')` gives `'filed'`.
  - `hub-model.test.ts`, `'an unopened letter takes the Hottest feud tile's place'`: build facts the way the existing hub-model tests do, with both `feud` and `letter: { from: 'Stan', heading: 'A belt for Harbor City?' }`. Tile kinds contain `'letter'` and not `'feud'`. The letter tile sits where the feud tile was, right after `'star'`. With `letter: null`, the feud tile is back.
  - `save.test.ts`, `'keeps a seen belt letter'`: `checkSave` on a whole save whose `promo` is `{ id, begun, letter: 'seen' }` returns an object whose `promo.letter` is `'seen'`.
  - The existing `belt-proposal` test file, if it asserts the letter shape: add `invite: true` to the expectation.
- [ ] **Step 2: Run the tests and watch them fail.** Run `npx vitest run packages/web/test/desk-letters.test.ts packages/web/test/hub-model.test.ts packages/web/test/save.test.ts`. Expected: FAIL on the new tests only.
- [ ] **Step 3: Implement the pure parts.**
  - In `save.ts`, `promoOf` keeps `'seen'`.
  - In `desk-letters.ts`, `beltLetter` returns `invite: true`. Add the new `inboxGroups` and `letterSeen`.
  - `proposalLetter` returns `invite: true`.
  - `hub/model.ts`: when `f.letter` is set, push `{ kind: 'letter', ...f.letter }` in the feud tile's slot and skip the feud tile.
- [ ] **Step 4: Run the tests again.** Expected: PASS. Then run the whole units suite and fix any other caller of `inboxGroups` that type-checks against the old shape.
- [ ] **Step 5: Wire it into `main.ts`.**
  - `hubFacts` sets `letter` to `{ from: bookerShort(bookerName()), heading }` while `beltNow()` is non-null, `waiting`, not earned, and `game.promo.letter` is neither `'seen'` nor `'filed'`. Otherwise it is `null`.
  - `onTile` for `'letter'` calls `markBeltSeen()`, then `openLetter('belt')`, and sets `focusAfter` to the letter's paper id (`inbox-belt`).
  - `markBeltSeen()` sets `g.promo = { ...g.promo, letter: letterSeen(g.promo.letter) }` and calls `save()`, only when the value changes.
  - `inboxFile`:
    - Group as `waiting` (`'Needs your answer'`, id `inbox-waiting`), then `invites` (`'Invitations'`, id `inbox-invites`), then the rest (id `inbox-earlier`). The rest is titled `'Earlier'` when either earlier group has letters, else `'Your mail'`.
    - The default open letter is `top[0] ?? invites[0] ?? all[0]`.
    - After `open` is settled, and in `pick()`, a belt letter that is open calls `markBeltSeen()`.
  - `fileBelt` is unchanged: `'filed'` wins.
  - The row badge for an invite reads `When you're ready` while it is waiting. It is never `Answer owed`, which `owed: false` already guarantees.
- [ ] **Step 6: Draw the tile in `Home.tsx`.** `case 'letter'` renders:
  - `<span class="tile-head">A letter from {t.from}</span>`;
  - an `aria-hidden` inline SVG of a folded envelope, about 40×28, drawn in `currentColor` and the tile ink;
  - `<b class="tile-name">{t.heading}</b>`;
  - `<small class="tile-act">Read it</small>`.

  The button id is `tile-letter`, from the existing `tile-${t.kind}` pattern. Its accessible name is the button's text, which already reads all three lines. In `page.html`, give `.tile-letter` the paper colours the Inbox uses for a memo, so it reads as mail.
- [ ] **Step 7: Migrate check 303.**
  - `week2.waiting` now looks under `#inbox-invites` (rename the field `invited`).
  - `!before.promo.letter` becomes `before.promo.letter === 'seen'`, because opening the Inbox shows the letter.
  - Everything else stays.
- [ ] **Step 8: Browser check 310** (`// 310. The belt letter on Home, once (Ringside A04).`). It runs at 390×844 with touch (`fresh(browser, undefined, { touch: true })`):
  1. Run `scratchRun`, delegate Week 1 (`#delegate-run`), wait for Home, and close the intro.
  2. Expect `#tile-letter` visible inside `.home-tiles` without opening More, with text matching `/A letter from \w+.*A belt for .+\?.*Read it/`, and no `#tile-feud`.
  3. Expect no count on any tab (`.badge` text on `#tab-home` unchanged by the letter: compare with the owed count from `#week-answer`), and `[data-week-button]` enabled.
  4. Tap `#tile-letter`. Expect the Inbox open, `#inbox-invites #inbox-row-belt` present, `#belt-actions` visible, focus inside `#inbox-belt`, and the saved `promo.letter === 'seen'`.
  5. Go back to Home. Expect no `#tile-letter`.
  6. Reload the page and Continue. Still no `#tile-letter`.
  7. Click `#belt-carry` in the Inbox, then reopen the letter. Expect the saved `promo.letter === 'filed'`, stamp `FILED`, the letter still under `#inbox-invites`, and the world and answers unchanged across the reopen (`strip` as in check 303).
  8. Run the week from Home with the letter unanswered (a fresh run, skipping steps 4–7). The week runs; no stop names the letter.
  9. No page errors.
- [ ] **Step 9: Build and run checks 303, 307, 308 and 310.** Expected: all ok.
- [ ] **Step 10: Commit** the files above, with the message `A04: the belt letter on Home once, Invitations in the Inbox`.

### Task 3: A06 the painted road sign

**Files:**
- Modify: `src/art.ts` (`RoadSceneInfo.hall`, `roadSceneSvg`)
- Modify: `src/hub/model.ts` (new `roadLine`)
- Modify: `src/main.ts` (`weekTurn`)
- Modify: `src/page.html` (`.week-turn.turn-road` on phones)
- Test: `test/art.test.ts`, `test/hub-model.test.ts`
- Test: `test-browser/smoke.cjs` (new check 311; migrate the road-text regex near line 7013 and check 179's week-turn fold)

**Interfaces:**
- Produces: `RoadSceneInfo.hall?: string`. When it is set and the scene is painted, the sign's words are `[day, town, hall]`. The pixel fallback keeps its two lines.
- Produces: `export function roadLine(weekOfYear: number, days: readonly string[], towns: number): string`, which returns `` `On the road · Week ${weekOfYear}` ``, then ` · ${loopSpan(days)}` when there are days, then `` ` · ${towns} town${towns === 1 ? '' : 's'}` `` when `towns > 0`.

- [ ] **Step 1: Write the failing unit tests.**
  - `art.test.ts`, in the painted-scenes `describe` (use `setSceneSource` with a fake `road` entry whose `text.route` box is `[0, 0, 40, 30]`, as the Saturday tests fake theirs): `roadSceneSvg({ key: 'w5', day: 'Tuesday', town: 'Ashton', hall: 'Grange Hall', label: 'On the road: Tuesday in Ashton, Grange Hall' })` contains three `class="scene-words` texts, in the order `TUESDAY`, `ASHTON`, `GRANGE HALL`. A hall of `'Municipal Auditorium of the Valley'` gets a `textLength=` on its line. Without `hall`, there are two lines, as today.
  - `art.test.ts`, the pixel road (no scene source): it is unchanged by `hall`. The existing snapshot-style assertions still pass.
  - `hub-model.test.ts`, `'roadLine'`: `roadLine(3, ['Tue', 'Wed', 'Thu', 'Fri'], 4)` gives `'On the road · Week 3 · Tue–Fri · 4 towns'`; `roadLine(3, ['Mon'], 1)` gives `'On the road · Week 3 · Mon · 1 town'`; `roadLine(3, [], 0)` gives `'On the road · Week 3'`.
- [ ] **Step 2: Run the tests and watch them fail.** Run `npx vitest run packages/web/test/art.test.ts packages/web/test/hub-model.test.ts`. Expected: FAIL on the new tests.
- [ ] **Step 3: Implement `hall` in the painted branch of `roadSceneSvg`, and implement `roadLine`.**
- [ ] **Step 4: Run the tests again.** Expected: PASS.
- [ ] **Step 5: `weekTurn` road branch in `main.ts`.**
  - Pass `hall: stop.venue`.
  - The SVG label becomes `` `On the road: ${dayName(...)} in ${stop.town}, ${stop.venue}` ``.
  - Drop `data-fold`, so the road turn is never folded. The program turn keeps its fold.
  - The figcaption becomes one `span.label` holding `roadLine(calendarWeek(t.week).weekOfYear, <the week's loop nights' short day names>, <the count of loop nights>)`. Take the days and count the same way `hubFacts` builds the loop night line (`NightFacts` `days` and `towns`), from one helper both call, so the two never disagree.
  - When `sceneOf('road')` is null (plain art), add `h('b', {}, `${nightLabel(t.week, stop.day)}: ${stop.venue}`)` after the label, so plain art still names the hall.
  - The `onclick` stays `skipReveal`. The figure is not a button and has no `Open`.
- [ ] **Step 6: CSS** under `@media (max-width: 640px)`:
  - `.week-turn.turn-road` is a banner: the svg is `width: 100%`, with a fixed height between 96 and 120 px. Its `preserveAspectRatio` keeps the sign in view; if the slice crops it, switch the phone svg to `xMaxYMid slice`, since the painted sign is at the right.
  - The caption sits under it on one line, with an ellipsis if needed.
- [ ] **Step 7: Migrate the checks.**
  - The road-text regex near line 7013 becomes `/^On the road · Week \d+ · (Mon|Tue|Wed|Thu|Fri)(–(Mon|Tue|Wed|Thu|Fri))? · \d+ towns?$/`, or it adds `|… (Hall|Armory|Arena|Auditorium)` when plain art is in use. Read which the check runs and keep one regex that matches what it sees.
  - Check 179 drops `#week-turn-fold`. On a phone, expect `#week-turn` shown, at most 140 px tall, with no `.fold-line` for it. The last-week fold assertions stay.
- [ ] **Step 8: Browser check 311** (`// 311. The painted road sign (Ringside A06).`). Run it at 320, 390 and 430 px wide (one context each, `fresh` with a viewport override), on Week 2's Office step, where the road turn shows (as check 179 reaches it).
  - `#week-turn svg` has three `.scene-words` texts reading the day, town and hall (upper case). Each text's bounding box is inside the svg's box.
  - The caption reads `roadLine`'s form.
  - There is no `#week-turn-fold`.
  - Inside `#home` there is exactly one `button.primary` that is visible and not in a `dialog`. Phones: the week button lives in the action bar. Count `.primary` visible in `#action-bar` plus `#home` combined, and expect `1`.
  - At 1100 px, the same sign texts are present.
  - No page errors.
- [ ] **Step 9: Build and run checks 179, 311 and the check holding the road-text regex** (its `// N.` header sits above line 6990). Expected: all ok.
- [ ] **Step 10: Commit** with the message `A06: the painted road sign names day, town and hall`.

### Task 4: Tap areas, focus and zoom on Home and the card

**Files:**
- Modify: `src/page.html` (phone hit areas, focus rings)
- Modify: `src/main.ts` only where a check below finds focus not returned to its opener
- Test: `test-browser/smoke.cjs` (new check 312)

**Interfaces:**
- Consumes: `#tile-letter` (Task 2), `#notice-dismiss` (Task 1) and the unfolded road turn (Task 3).

- [ ] **Step 1: Write check 312 first** (`// 312. Tap areas, focus and zoom on Home and the card (Ringside A06).`).
  - **Scope.** Every visible, enabled `button, a[href], summary, select, input:not([type=hidden]), [role=button]` inside `#home`, `#view-card`, an open `dialog.panel`, the action bar, and `#next-show`. Skip elements inside `.visually-hidden`.
  - **Hit test.** For each control, sample a 5×5 grid over the 44×44 square centred on its box's centre. Clip the square to the viewport. Each point's `document.elementFromPoint` must be the control or inside it. This is how pseudo-element and padding hit areas both count.
  - **Widths.** Run at 320×640, 390×844 and 430×932, each with touch, in three states:
    1. Home at Week 1 after `scratchRun`.
    2. Home with the Office panel open (`#home-first`).
    3. The Card tab with a card being built. Reach it the way check 14 reaches `Finish card`, so `Open bout` links (`boutLink`) are on screen.
  - Report every failing control by id or text.
  - Each width also has no horizontal scroll (`scrollWidth <= innerWidth`).
  - **Keyboard.** At 1100×900 on Home, Tab through the first 20 stops. Each focused element has a visible focus indicator: computed `outline-style` not `none` with `outline-width` above 0, or a `box-shadow` that is not `none`.
  - **Zoom.** At 1100×900, set `document.body.style.zoom = '2'` (200% zoom). Then: Home has no horizontal scroll, `#week-turn` text is not clipped (`scrollWidth <= clientWidth` on its caption), and no two scoped controls' boxes intersect.
  - **Focus return.**
    - Open `#tile-star` (the wrestler dialog), press Escape: focus is back on `#tile-star`.
    - Open `#home-first` (the panel), close it with `#panel-close`: focus is back on `#home-first`.
    - Open `#tile-date` or `#tile-goal`, whichever exists, close it: focus is back on that tile.
  - No page errors.
- [ ] **Step 2: Build and run check 312 on the current branch.** Expected: FAIL, listing at least `After the office`, `#guide-skip`, the Forecast details `summary`, `#delegate-summary`, the Play ahead `summary`, `#play-target`, `#play-pause`, `#confirm-owner`, `#next-show`, `#card-elsewhere-go` and the `Open bout` links. A Version 232 measurement found these under 44 px at 320–430 px.
- [ ] **Step 3: Fix with CSS** under `@media (max-width: 640px)`, scoped to `#home`, `#view-card`, `dialog.panel`, the action bar and `#next-show`:
  - Block controls (buttons, summaries, selects) get `min-height: 44px` (and `min-width: 44px`).
  - Inline `.link` buttons get `position: relative` and an `::after` with `content: ''; position: absolute; inset: -13px -4px;` (or enough to reach 44 px), so the hit area grows without moving text.
  - `#play-pause` gets a 44×44 box with its icon centred.
  - Where two inline links sit closer than 44 px, so that their hit areas overlap, put them on separate lines on phones rather than shrinking the hit areas.
  - Give every focusable control in scope a `:focus-visible` ring if it lacks one, using the page's existing focus token.
- [ ] **Step 4: Fix any focus-return failure** in `main.ts` by giving the opener's id as the panel or dialog `back` and `opener`, as `tile-star` already does.
- [ ] **Step 5: Build and run check 312**, then checks 14, 179, 251, 309, 310 and 311. Expected: all ok.
- [ ] **Step 6: Commit** `src/page.html test-browser/smoke.cjs` (and `src/main.ts` if it was touched), with the message `A06: 44×44 tap areas, focus rings and zoom on Home and the card`.

### Task 5: Docs, full suite

**Files:**
- Modify: `docs/DECISIONS.md` (append I366)
- Modify: `docs/BACKLOG.md` (§100 Status and Open)

- [ ] **Step 1: Append I366** in the style of I365: `**I366 (2026-12-18). Ringside A list: A03, A04, A06 (Version 233).**`. Cover:
  - one paragraph per item, saying what changed and the calls made: no bell time; the road caption is one line; the pixel sign keeps two lines with the hall in the caption; `'seen'` is added to the promo letter; the belt letter and proposal sit under Invitations; warnings stay until Dismiss or the next week;
  - the checks added (309–312) and migrated (179, 303, the road-text check).

  No trailing blank line at the end of the file.
- [ ] **Step 2: Update BACKLOG §100.** Status adds `A03, A04 and A06 shipped in Version 233 (I366).` Open drops "the rest of A" and starts at `B01–B03 and B05–B07 on the October card`.
- [ ] **Step 3: Run the units, types, `pnpm -s check` and the build.** Expected: all exit 0.
- [ ] **Step 4: Run the full browser suite** in three shards (`$S/shardlists.txt`, with `$S/snap-232/suite.sh` as the template). Expected: every check ok. Migrate or fix each failure under the spec before going on, and ledger each as a ruling.
- [ ] **Step 5: Commit** the docs with the message `Docs: I366, BACKLOG 100 (Version 233)`, then push the branch.

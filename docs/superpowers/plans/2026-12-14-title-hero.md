# The title page: PAYOFF on the painting — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Open the title page with the whole painting at full strength, with the kicker, PAYOFF and the tagline laid
over its plain right side. On a phone, the ring sits above PAYOFF.

**Architecture:**
- `titleArtSvg()` draws the whole painting, sliced from the left, so CSS can choose the crop through the box's shape.
- `titleScreen()` wraps the art and the existing `.cover` in one `.title-hero` grid.
- Above 640 px, when the art is painted, the art and the cover share the grid's one cell, with the cover on the right
  42%.
- Page and CSS only. The engine and saves are untouched.

**Tech Stack:** TypeScript (packages/web/src), CSS in `packages/web/src/page.html`, vitest (`packages/web/test`),
Playwright browser suite (`packages/web/test-browser/smoke.cjs`).

**Spec:** `docs/superpowers/specs/2026-12-14-title-hero-design.md`

`$S` below is the session scratchpad, which holds `wrapsub3.py`, the suite's subset runner:
`python3 $S/wrapsub3.py SRC OUT NUMS|all [k/of]`.

## Global Constraints

- Wide layout above 640 px (`@media (min-width: 641px)`). The phone layout applies at 640 px and below.
- The banner is at most 1100 px wide. Its painted shape is 680:180 when wide and 400:180 on phones.
- The cover sits on the banner's right 42%.
- PAYOFF is about 13% of the banner's width, set in container units (`13cqw`).
- The kicker stays at least 9 px and on one line.
- The painting draws at full opacity (1). Today it is .75.
- Ink on the painting is fixed whatever the theme:
  - PAYOFF: `#e4e6eb`
  - tagline: `#c2c6cf`
  - kicker: `#dc9273`
- The double rules (`border-top` and `border-bottom: 3px double`) are dropped inside the wide banner and kept on phones.
- The page has exactly one `h1` (`#title-word`) at every width.
- No sideways scroll at 360 px.
- The flat fallback art (no painting) never takes text on it: the cover always sits under it.
- The menu, footer, buttons and their behaviour are unchanged. The order is banner, menu, discard notice, footer.
- The title screen sits at the top of the window (`align-content: start`), no longer centred.
- No model IDs in commits. Stage named files only.

## Review Focus

1. **Light theme.** The text on the painting must stay light on navy in light mode. It must not inherit the light
   theme's dark `--ink`. Check 203 runs both themes.
2. **Long kickers and widths in between** (for example the demo's "Official program · Demo", at 641–800 px). The
   kicker and tagline must stay inside the right 42% without wrapping off the painting. Check 203 measures at 700×560
   as well.
3. **A resumable save.** Continue and its note line make the menu taller. The banner and the first button must still
   be visible at 1000×560. Check 203 measures `#load-game` and the first `.menu button`.
4. **No painting** (the scene source is unset). The cover must fall back under the flat art, never over it. The art.ts
   unit test pins that the fallback SVG is unchanged. The `.painted` class gates the overlay.
5. **Check 171** reads `.title-art-wrap svg`. The wrapper class must survive inside `.title-hero`.

---

### Task 1: The painting whole, sliced from the left

**Files:**
- Modify: `packages/web/src/art.ts` (`titleArtSvg`, about line 296)
- Test: `packages/web/test/art.test.ts` (the test "paints the title as a strip of its lit ring…", about line 191)

**Interfaces:**
- Produces: `titleArtSvg(): string`. With a painting, it returns
  `<svg class="title-art painted" viewBox="60 200 680 180" preserveAspectRatio="xMinYMid slice" …>` with the same one
  `<image>`. Without a painting, the output is byte-for-byte unchanged.

- [ ] **Step 1: Write the failing test.** Rename the test to
  `'paints the title as the whole painting, sliced from the left so a narrow box keeps the ring'` and assert:

```ts
expect(svg).toContain('class="title-art painted"');
expect(svg).toContain('viewBox="60 200 680 180"');
expect(svg).toContain('preserveAspectRatio="xMinYMid slice"');
expect(svg.match(/<image/g)).toHaveLength(1);
expect(svg).toContain('<image href="data:base" x="60" y="200" width="680" height="180"');
```

- [ ] **Step 2: Run it and watch it fail.** Run `pnpm -C packages/web exec vitest run test/art.test.ts`.
  Expected: FAIL, because the viewBox is `60 200 400 180`.
- [ ] **Step 3: Change the painted branch of `titleArtSvg`** to the viewBox and `preserveAspectRatio` above. Rewrite
  its comment: the title shows the whole painting with the wordmark on its plain right side; a phone's narrower box
  slices to the ring (the owner, 2026-12-14, "Go with PAYOFF on the painting").
- [ ] **Step 4: Run it and watch it pass.** Run the same command. Expected: PASS, including the existing "no painting"
  test that compares the fallback output.
- [ ] **Step 5: Commit** `packages/web/src/art.ts` and `packages/web/test/art.test.ts`:
  "Title art: the whole painting, sliced from the left".

### Task 2: The banner on the title screen

**Files:**
- Modify: `packages/web/src/main.ts`:
  - `titleScreen()`, about line 2616;
  - the `./art` import on line 87, adding `sceneOf`.
- Modify: `packages/web/src/page.html`:
  - the `.title-art-wrap` rules, about line 1132;
  - the title block, about lines 1424–1428.
- Test: `packages/web/test-browser/smoke.cjs`, new check 203, appended after the last check.

**Interfaces:**
- Consumes: `titleArtSvg()` from Task 1, and `sceneOf(id: string): SceneEntry | null`, exported from `art.ts`.
- Produces this DOM:

  ```
  section.title-screen
    div.title-hero[.painted when sceneOf('title') !== null]
      span.title-art-wrap        (raw art)
      div.cover                  (kicker, h1#title-word, tagline; unchanged)
    nav.menu
    discard notice
    footer
  ```

- [ ] **Step 1: Write check 203 in smoke.cjs.** Use `fresh(browser)`.
  1. Wait for `.title-hero.painted svg.painted`.
  2. For each scheme in `['dark', 'light']`, call `page.emulateMedia({ colorScheme })`. For each size in 1000×560,
     700×560, 1440×820, 390×664 and 360×640, call `setViewportSize`, wait 100 ms, and measure in the page:
     - `hero`: the `.title-hero .title-art-wrap svg` rect;
     - `text`: one rect per item, from `document.createRange().selectNodeContents(el).getBoundingClientRect()`, for
       `.kicker`, `#title-word` and `.tagline` inside `.title-hero`;
     - `load` and `ng`: the `#load-game` and `#new-game` bottoms;
     - `h1s`: `document.querySelectorAll('h1').length`;
     - `sw` against `innerWidth`;
     - `op`: the computed `opacity` of `.title-art-wrap`;
     - `ink`: the computed `color` of `#title-word`.
  3. Assert, wide (width > 640):
     - every text rect lies inside the hero, at `left ≥ hero.left + 0.58 × hero.width − 1` and `right ≤ hero.right + 1`;
     - `op === '1'`;
     - `ink === 'rgb(228, 230, 235)'`;
     - at 1000×560 only, `hero.bottom ≤ 560`, `load ≤ 560` and `ng ≤ 560`.
  4. Assert, phone (width ≤ 640): `#title-word`'s rect top is at or below `hero.bottom`.
  5. Assert at every size: `h1s === 1` and `sw <= innerWidth`.
  6. Seed a resumable save. Use the init-script pattern the suite already uses for a Continue button: search
     smoke.cjs for `#continue`, then reuse the nearest helper that writes an autosave.
  7. Reload at 1000×560, dark. Assert that the hero bottom and the first `.menu button` bottom are both ≤ 560.
  8. Check that `errors` is empty.

  One `check(...)` call, its message naming each condition, with the measurements in `JSON.stringify` like its
  neighbours. Head it with the comment `// 203. The title page: PAYOFF on the painting (D217).`
- [ ] **Step 2: Watch it fail.**
  1. In `packages/web`, run `npx tsx build.ts`.
  2. Run `python3 $S/wrapsub3.py test-browser/smoke.cjs test-browser/zz-t.cjs 203`.
  3. Run `sed -i 's|^function shimResults(page) {|function shimResults(page) { globalThis.__lastPage = page;|' test-browser/zz-t.cjs`.
  4. Run `node test-browser/zz-t.cjs`.

  Expected: `FAIL … PAYOFF on the painting`, because there is no `.title-hero` yet.
- [ ] **Step 3: Build the banner.**
  - In `titleScreen()`, wrap `raw(titleArtSvg(), 'title-art-wrap')` and the `.cover` div in
    `h('div', { class: sceneOf('title') ? 'title-hero painted' : 'title-hero' }, …)`. Everything else is unchanged.
  - In page.html, set:
    - `.title-screen`: `align-content: start; padding-top: 12px; gap: 12px`;
    - `.title-hero`: `display: grid; justify-items: center; gap: 12px; width: min(100%, 1100px); container-type: inline-size`;
    - `.title-art-wrap`: drop `order: 9`, set `width: 100%`, `opacity: 1`, `margin: 0`;
    - `.title-hero.painted .title-art-wrap svg`: `display: block; aspect-ratio: 400 / 180; height: auto; border-radius: 4px`.
  - Inside `@media (min-width: 641px)`:
    - `.title-hero.painted > *`: `grid-area: 1 / 1`;
    - the svg's `aspect-ratio`: `680 / 180`;
    - `.title-hero.painted .cover`: `justify-self: end; align-self: center; width: 42%; border: 0; padding: 0 8px; gap: 1cqw`;
    - `.title-word`: `13cqw`, `#e4e6eb`;
    - `.tagline`: `max(11px, 1.6cqw)`, `#c2c6cf`, `margin: 0`;
    - `.kicker`: `max(9px, 1.15cqw)`, `letter-spacing: .25em`, `#dc9273`, `white-space: nowrap`.
  - Remove the old `.title-screen { position: relative; overflow: hidden; }` line only if check 203 shows it clips
    the banner. Otherwise leave it.
- [ ] **Step 4: Watch it pass.** Delete the old shard with its own Bash call:
  `rm -f $S/wt-title/packages/web/test-browser/zz-t.cjs`. Then repeat Step 2's build and steps 2–4. Expected:
  `ok   … PAYOFF on the painting` and `all browser checks passed`. Then run check 171 the same way. Expected: ok.
- [ ] **Step 5: Look at it.**
  1. Screenshot the title at 1000×560 and 390×664, dark and light, at deviceScaleFactor 1, into `$S/title-check/`.
  2. Open each one. The text must not crowd the painting's seam. The kicker must be readable on the navy.
  3. Remove the shard with its own `rm -f` call.
- [ ] **Step 6: Commit** `packages/web/src/main.ts`, `packages/web/src/page.html` and
  `packages/web/test-browser/smoke.cjs`: "Title page: PAYOFF on the painting (check 203)".

### Task 3: Record it, then the full suite

**Files:**
- Modify: `docs/DECISIONS.md`. Add D217 after the last D entry, and I326 after the last I entry.

- [ ] **Step 1: Write D217.**
  - Title: "**D217. The title page opens on the painting, with PAYOFF on its plain right side**".
  - The owner's words: "This is our homepage, and our primary image isn't fully visible on the homescreen with
    scrolling." and "Go with PAYOFF on the painting".
  - The spec path.
  - One line on option B and why it lost: at 1000×560 the buttons fell below the fold.
- [ ] **Step 2: Write I326.**
  - "Page only. The engine, constants and saves are unchanged."
  - What moved, and check 203.
- [ ] **Step 3: Run the checks.**
  1. Run `pnpm -s check` from the worktree root. Expected: exit 0.
  2. Run `pnpm -C packages/web exec vitest run`. Expected: all pass.
  3. Rebuild with `npx tsx build.ts`.
  4. Run all three shards as in Task 2 Step 2, with `all 0/3`, `all 1/3` and `all 2/3` in place of `203`, removing each `zz-*` shard with its own
     `rm -f` call before the next step. Expected: each ends "all browser checks passed". Check 40 is a known flake:
     rerun it alone before calling it a failure.
- [ ] **Step 4: Commit** `docs/DECISIONS.md`: "Record the title page on the painting (D217, I326)".

# Opening Sequence Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A "Press any key" screen on the title painting, then a 16.4-second montage of the game's paintings and ringside sounds that ends on today's title screen. It plays once per page load and can always be skipped.

**Architecture:** A pure module `intro.ts` holds the beat list, the rules for when the intro plays and which painting each moment shows, and the reader for the embedded file index. A thin DOM module `intro-view.ts` mounts an overlay on `document.body`, outside the app root so `render()` never touches it, over a title screen made `inert` underneath. Ending the overlay reveals the real title. The paintings are content-hashed WebP copies made by `art/derive-intro.ts` and shipped beside the page in `intro/`, like `flashes/`. The sounds reuse the show's mixer and `sounds/` folder.

**Tech Stack:** TypeScript, Vitest (`packages/web/test`), Playwright browser suite (`packages/web/test-browser/smoke.cjs`), sharp (art scripts only), Web Audio through `show-sound.ts`.

**Spec:** `docs/superpowers/specs/2026-12-21-opening-sequence-design.md`

## Global Constraints

- **Names (ruling):** the spec says `opening.ts`, but `packages/web/src/opening.ts` already exists (the "Call the main event" opening). The new module is `intro.ts`, its view is `intro-view.ts`, its art script is `art/derive-intro.ts` (`pnpm art:intro`), its folder is `intro/`, and its switch is the `payoff-intro` key. Never use `payoff-opening`, which is `OPENING_DEV`.
- **Beats, holds and sounds:** exactly as in the spec's table, 16.4 s in total. Every hold is at least 1.1 s. No strobe and no white frames.
- **Press screen copy:** `PRESS ANY KEY`, or `TAP TO START` on a touch screen (`matchMedia('(hover: none) and (pointer: coarse)')`). The accessible name is `Press any key to start`. The announcement is `Opening. Press any key to skip.` The skip tag reads `Any key · skip`.
- **Press screen painting:** `sceneOf('title-tall').base`, already packed into the page. Never a fetched file. The press screen must draw in the same frame as the title.
- **The intro never waits:** no spinner and no empty frame. A missing painting holds the previous one. If `armory` is missing at the keypress, the montage starts at beat 2. A sound that isn't decoded when its beat starts is skipped.
- **Sound:** played only through the existing show mixer (`showMixer()` in `main.ts`, `SHOW_GAIN`), and only when `sound.on()`.
- **Motion:** with `motionOn()` false, every beat is a plain 400 ms cross-fade. No push-ins, no lights-up effect, no pulse. Holds are unchanged.
- **When it plays:** once per page load, only if the first render's screen is `'title'`, and not when `localStorage['payoff-intro'] === 'off'`.
- **Lite copy:** there isn't a separate lite copy yet; `dist/payoff.html` is the full page and gets the intro. When the platform plan's Track A splits off the lite copy, that work sets `payoff-intro` off for it. Nothing to build here.
- **Size:** `art/intro/derived/*.webp` at most 1600 px wide, sharp WebP quality 80, totalling at most 1.0 MiB. Nothing new goes into the page except the index JSON (under 1 KB).
- **Repo rules:** stage named files only. No model IDs anywhere. Use the commit trailer the session uses.

## Review Focus

1. **A double click, double tap or held key on the press screen** should start the montage, not skip it instantly. Inputs within 400 ms of the start are ignored, and so are `KeyboardEvent.repeat` events. (Task 1 `introInput` tests.)
2. **Modifier-only keys** (Shift, Control, Alt, Meta) and system shortcuts should do nothing. Tab still moves focus normally. (Task 1 tests.)
3. **Switching tabs or minimising mid-montage** should skip to the title with the sound stopped, so the player doesn't return to a half-played reel or sound left playing. (Task 3 view: `visibilitychange` → skip. Covered by the check.)
4. **A painting that arrives late** shows from its next beat onward. It never flashes in partway through someone else's hold. (Task 1 `shownAt` tests.)
5. **Returning to the title** (Settings and back, or leaving a game) must not replay the intro, and the title's buttons must work right after the intro ends, with no stale `inert` left behind. (Task 3 check.)

---

### Task 1: The intro's rules (`intro.ts`)

**Files:**
- Create: `packages/web/src/intro.ts`
- Test: `packages/web/test/intro.test.ts`

**Interfaces:**
- Produces:
  - `type IntroMove = 'fade-in' | 'lights' | 'push' | 'cut'`
  - `interface IntroBeat { id: string; name: string; holdMs: number; file: string | null /* null = the packed title-tall */; sounds: readonly string[]; move: IntroMove; pos?: string }`
  - `const INTRO_BEATS: readonly IntroBeat[]`: the 10 montage beats in spec order, with ids `armory, hall, bell, lockup, chest, clap, slam, count, gasp, pop`. `hall` has `file: null` and `pos: 'center 62%'`. The title beat is not in the list; the view plays `bell-finish` when it reveals the title.
  - `const INTRO_TOTAL_MS = 16400`
  - `introDue(o: { firstScreen: string; off: boolean; played: boolean }): boolean`
  - `introInput(o: { phase: 'press' | 'playing' | 'done'; sinceStartMs: number; key?: string; repeat?: boolean }): 'start' | 'skip' | 'ignore'`
  - `introStart(ready: ReadonlySet<string>): number`: `0` if `armory` is ready, else `1`.
  - `shownAt(index: number, readyAtBeatStart: ReadonlyMap<number, boolean>, start: number): string | null`: the beat id whose painting shows during beat `index`. That is the latest beat at or before `index`, and at or after `start`, that was ready when it began. `hall` (`file: null`) is always ready.
  - `introMoveFor(beat: IntroBeat, motion: boolean): IntroMove | 'crossfade'`
  - `pressLabel(touch: boolean): string`
  - `interface IntroIndex { version: 1; files: Record<string, string> }`, `readIntroIndex(doc): IntroIndex | null` (from `#intro-data`, same shape rules as `readFlashIndex`), and `introBase(loc): string`, which is `flashBase(loc)` with `flashes/` replaced by `intro/`.

- [ ] **Step 1: Write the failing tests** in `intro.test.ts`:
  - `INTRO_BEATS` has the 10 ids in order. Holds sum to `INTRO_TOTAL_MS` (16400). Every `holdMs >= 1100`. Sounds per beat match the spec: `armory → ['murmur']`, `hall → ['hush']`, `bell → ['bell-open']`, `lockup → ['murmur']`, `chest → ['chop']`, `clap → ['murmur']`, `slam → ['bump']`, `count → ['count']`, `gasp → ['hush']`, `pop → ['pop', 'house-sellout']`. Moves: `armory 'fade-in'`, `hall 'lights'`, `chest`, `slam` and `pop` are `'push'`, the rest `'cut'`.
  - Every sound id named exists as `packages/web/art/sounds/b/<id>.mp3` (read the folder with `node:fs`).
  - `introDue`: true only for `{firstScreen: 'title', off: false, played: false}`. False if any of those three differs (`'play'`, `'settings'` and so on, `off: true`, `played: true`).
  - `introInput`:
    - press + `'Enter'` → `'start'`; press + `'a'` → `'start'`; press + no key (click/tap) → `'start'`.
    - press + `'Shift'`, `'Control'`, `'Alt'`, `'Meta'`, `'Tab'` → `'ignore'`.
    - playing with `sinceStartMs: 399` → `'ignore'`; playing with `sinceStartMs: 400` and key `'x'` → `'skip'`.
    - `repeat: true` → `'ignore'` in either phase; done → `'ignore'`.
  - `introStart`: `new Set(['armory'])` → 0; `new Set()` → 1.
  - `shownAt`, with start 0:
    - all ready → the beat's own id;
    - `bell` not ready at its start → beat 2 shows `'hall'`;
    - `bell` ready at beat 3 but not at beat 2 → beat 3 shows `'lockup'`, and beat 2 still `'hall'` (no flash-in partway through);
    - start 1 → beat 1 shows `'hall'` and never `'armory'`.
  - `introMoveFor(chest, false)` → `'crossfade'`; `introMoveFor(chest, true)` → `'push'`.
  - `pressLabel(false)` → `'PRESS ANY KEY'`; `pressLabel(true)` → `'TAP TO START'`.
  - `readIntroIndex`: valid JSON → the object; missing element, bad JSON, or `version !== 1` → `null`.
  - `introBase({hostname: 'payoffwrestling.com'})` → `'/intro/'`; `introBase({hostname: 'x.workers.dev', pathname: '/'})` → `'intro/'`.

- [ ] **Step 2: Run and see them fail.** Run: `pnpm vitest run packages/web/test/intro.test.ts`. Expected: FAIL, cannot find module `../src/intro`.

- [ ] **Step 3: Implement `intro.ts`** with the interfaces above. Keep it pure: no DOM beyond the `doc` argument, no storage. Each beat's `file` is the id itself (looked up in the index by the view), except `hall: null`.

- [ ] **Step 4: Run and see them pass.** Run: `pnpm vitest run packages/web/test/intro.test.ts`. Expected: PASS.

- [ ] **Step 5: Commit** `packages/web/src/intro.ts` and `packages/web/test/intro.test.ts`: "Intro rules: beats, when it plays, input, progressive paintings".

### Task 2: The intro's paintings, derived and shipped

**Files:**
- Create: `packages/web/art/derive-intro.ts`, `packages/web/art/intro/derived/*.webp`, `packages/web/art/intro/derived/index.json`
- Modify: `packages/web/package.json` (`"art:intro": "tsx art/derive-intro.ts"`), root `package.json` (`"art:intro": "pnpm --filter @payoff/web art:intro"`), `packages/web/build.ts`
- Test: `packages/web/test/intro-index.test.ts`

**Interfaces:**
- Consumes: `INTRO_BEATS`, `IntroIndex` from Task 1.
- Produces: the committed `art/intro/derived/index.json` (`{version: 1, files: {<beat id>: '<id>-<8 hex>.webp'}}` for the 9 beats with a file), the page's `<script type="application/json" id="intro-data">`, and `dist/intro/` plus `dist/site/intro/`.

- [ ] **Step 1: Write the failing test** `intro-index.test.ts`:
  - The committed index has `version: 1`.
  - Its `files` keys equal `INTRO_BEATS.filter(b => b.file).map(b => b.id)`.
  - Every file exists in `art/intro/derived/` and matches `/^[a-z]+-[0-9a-f]{8}\.webp$/`.
  - The summed size of the listed files is at most `1048576`.

- [ ] **Step 2: Run and see it fail.** Run: `pnpm vitest run packages/web/test/intro-index.test.ts`. Expected: FAIL, no `index.json`.

- [ ] **Step 3: Write `art/derive-intro.ts`.**
  - It holds a master map with paths relative to the repo root:
    - `armory: docs/art/references/millbrook-armory.png`
    - `bell: packages/web/art/flashes/bell.webp`
    - `lockup: design/stroud-slade/Frames/01-lock-2.webp`
    - `chest: docs/art/references/stroud-slade-chest-strike.png`
    - `clap: design/stroud-slade/Frames/05a-clap-2.webp`
    - `slam: design/stroud-slade/Frames/09-slam-2.webp`
    - `count: packages/web/art/flashes/count.webp`
    - `gasp: packages/web/art/flashes/crowd-two.webp`
    - `pop: packages/web/art/flashes/crowd.webp`
  - Resize with `fit: 'inside'`, width at most 1600, no enlargement, then WebP at quality 80.
  - Name each file by the first 8 hex characters of the SHA-256 of its bytes. Clear the folder first, then write `index.json`.
  - Import sharp dynamically, as `derive-scenes.ts` does.
  - Run `pnpm art:intro` and commit its output.
  - A later art drop (the larger renders of lock-up, front row and slam) changes only this map.

- [ ] **Step 4: Ship the folder from `build.ts`.**
  - Add `['intro', 'art/intro/derived', '.webp']` to the `ship` list.
  - Add an `/intro/*` block to `_headers` with the same immutable `Cache-Control` as `/flashes/*`.
  - Embed the index next to `#flash-data` as `<script type="application/json" id="intro-data">…</script>`.

- [ ] **Step 5: Run and see it pass.**
  - Run: `pnpm vitest run packages/web/test/intro-index.test.ts`. Expected: PASS.
  - Run: `pnpm build:web`. Expected: the log line `intro: 9 files, 0.x MB`, and `dist/payoff.html` contains `id="intro-data"`.

- [ ] **Step 6: Commit** the script, the derived folder, both `package.json` files, `build.ts` and the test: "Intro paintings: derived copies shipped beside the page".

### Task 3: The press screen and the montage on the page

**Files:**
- Create: `packages/web/src/intro-view.ts`
- Modify: `packages/web/src/main.ts` (boot and title wiring), `packages/web/src/page.html` (intro CSS), `packages/web/test-browser/smoke.cjs` (default off and new check 450)

**Interfaces:**
- Consumes: everything Task 1 produces; `sceneOf` from `art.ts`; `Mixer` and `sound` from `show-sound.ts`; `showMixer()` and `motionOn()` in `main.ts`; the index from Task 2.
- Produces: `mountIntro(o: { painting: string; index: IntroIndex | null; base: string; mixer: () => Mixer; soundOn: () => boolean; motion: () => boolean; touch: boolean; titleRoot: HTMLElement; onDone: () => void }): void`, plus DOM ids for the check:
  - `#intro`, with `data-phase="press|playing"` and `data-motion="on|off"`
  - `#intro-press`: the button
  - `#intro-skip`
  - `.intro-shot`: the current painting, with `data-beat="<id>"`

- [ ] **Step 1: Turn the intro off in the suite.** In `smoke.cjs`, add `localStorage.setItem('payoff-intro', 'off')` to the default init script next to `payoff-match-show`. Keep it on for a context opened with `opts.intro`.

- [ ] **Step 2: Write check 450** in `smoke.cjs`: `// 450. The opening: the press screen on the title painting, the montage, a skip to the title, Sound off and Motion off.` Steps, with fresh contexts using `opts.intro` and `window.__soundLog = []` from an init script:
  1. Load the page. `#intro[data-phase=press]` is visible within the first frame (no wait beyond `domcontentloaded`). `#intro-press` has the accessible name `Press any key to start` and shows `PRESS ANY KEY`. Its background image is a `data:` URL, the packed painting. Elements in `.title-screen` aren't focusable (they're `inert`).
  2. Press `Shift`: still `press`. Press `Enter`: `data-phase=playing`. Within 3.5 s, `.intro-shot[data-beat]` is `armory` or `hall`. `__soundLog` includes `murmur` or `hush`.
  3. Press `Space` immediately (under 400 ms): still `playing`. After 600 ms press `x`: `#intro` is gone within 500 ms, focus is on the first button in `nav.menu`, and `.title-screen` has no `inert`. Click Settings, then go back to the title: no `#intro`.
  4. With `payoff-sound` set to `off`: start, wait 2 s, and `__soundLog` is empty.
  5. With `payoff-motion` set to `off`: `#intro[data-motion=off]` after starting, and `.intro-shot`'s computed `animation-name` is `none`.
  6. Start, then dispatch `visibilitychange` with `document.hidden` stubbed to true: `#intro` is gone.

- [ ] **Step 3: Run it and see it fail.** Run: `pnpm build:web && node packages/web/test-browser/shard.cjs <index>/<TOTAL>`, with TOTAL = the number of `// N.` check headings and index = check 450's position. Expected: FAIL, no `#intro`.

- [ ] **Step 4: Write `intro-view.ts`.**
  - Build the overlay `<div id="intro" role="dialog" aria-modal="true" aria-label="Opening">` on `document.body`. Set `titleRoot.inert = true`.
  - The press screen is the `#intro-press` button covering the overlay. Its background is the packed painting (`left center / cover` in landscape; `center 30% / cover` in portrait, with a navy fade in the lower third). It holds an `h1`-styled `PAYOFF` with the title screen's `title-word` class, and the `pressLabel` line. Focus it.
  - On mount, preload every indexed painting with `new Image()` into a ready set, and call `mixer().ready([...all sound ids, 'bell-finish'])` without awaiting it.
  - On `'start'`:
    - record `t0`;
    - live-announce `Opening. Press any key to skip.`;
    - show `#intro-skip`;
    - walk the beats from `introStart(ready)` with `setTimeout`;
    - at each beat start, note whether it's ready, set `.intro-shot`'s `src` from `shownAt` (packed painting for `hall`), set its class from `introMoveFor` and `data-beat`, and play its sounds if `soundOn()`.
  - At the end, or on `'skip'`, or on `visibilitychange` to hidden:
    - clear the timers and call `mixer().stop()`;
    - play `bell-finish` only when the montage ran to its end;
    - fade the overlay out over 300 ms (remove it at once with Motion off);
    - set `titleRoot.inert = false`, focus the first button in `nav.menu`, and call `onDone`.
  - Listen for keys on `document` (capture) and for clicks or taps on the overlay. Route every input through `introInput`, calling `preventDefault` on anything it acts on.

- [ ] **Step 5: Add the CSS to `page.html`.**
  - `#intro` is fixed, `inset: 0`, `z-index` above the app, with a navy background.
  - `.intro-shot` uses `object-fit: cover`.
  - Move classes:
    - `.fade-in`: opacity 0 → 1 over 1.2 s, plus a slow scale 1.0 → 1.06;
    - `.lights`: a black layer that lifts 0.92 → 0 over 1.9 s;
    - `.push`: scale 1.0 → 1.06 over the hold;
    - `.crossfade`: opacity 0 → 1 over 400 ms.
  - The press line pulses at 1.6 s.
  - Under `[data-motion=off]` and `@media (prefers-reduced-motion: reduce)`, set `animation: none` everywhere except `.crossfade`.

- [ ] **Step 6: Wire it in `main.ts`.**
  - Add a module flag `introPlayed = false`.
  - After the boot `render()`, if `introDue({ firstScreen: screen, off: localStorage['payoff-intro'] === 'off' (try/catch → false), played: introPlayed })` is true:
    - set `introPlayed = true`;
    - call `mountIntro` with `sceneOf('title-tall')?.base ?? sceneOf('title')?.base`;
    - pass `readIntroIndex(document)`, `introBase(location)`, `showMixer`, `sound.on`, `motionOn`, the touch query result, the `.title-screen` element and a no-op `onDone`.
  - If there's no painting at all (an unpainted build), skip the intro.

- [ ] **Step 7: Run check 450 and the neighbouring title checks.** Run check 450's shard as in Step 3, then the shards for the title, Settings and Continue checks (search `smoke.cjs` for `#title-word` and `#continue`). Expected: all ok.

- [ ] **Step 8: Look at it.** Take screenshots at 1280×800, 1440×900 and 390×844, of the press screen and of two beats, and compare them with the mockup (version 3). The wordmark and the prompt must be readable over the painting.

- [ ] **Step 9: Commit** `intro-view.ts`, `main.ts`, `page.html` and `smoke.cjs`: "Opening: press screen on the title painting, montage, skip (check 450)".

### Task 4: Docs and the full gate

**Files:**
- Modify: `docs/BACKLOG.md` (item 113 status), `docs/INTEGRATION-PLAN.md` (reservation row), `packages/web/art/README.md` or `docs/art/README.md` (a line on `art:intro` and the masters, whichever documents `art:flashes`)

- [ ] **Step 1:** Mark BACKLOG 113 as "built on `build/opening-sequence`, awaiting release", with a link to the spec. Note the follow-up: larger renders of lock-up, front row and slam. Add a reservation row to INTEGRATION-PLAN: Opening sequence | `build/opening-sequence` | Version 261 provisional | I394 | check 450 (re-number at release if Codex 14 runs past 449). Document `pnpm art:intro` beside `art:flashes`.
- [ ] **Step 2:** Run `VITEST_MAX_WORKERS=1 pnpm check`. Expected: exit 0.
- [ ] **Step 3:** Run `pnpm test:web`. Expected: every check ok. Local check 373 at 320 px is a known environment-only failure (I390). Report anything else.
- [ ] **Step 4: Commit** the docs: "Opening sequence: backlog, integration plan, art notes".

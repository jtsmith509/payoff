# The big Saturday played out (match show) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** After Run on a week with a big night, play that night's card bout by bout with the painted flashes and sound, end the ring moment's bout on its painted finish, then the Show File, then the results as today.

**Architecture:** A derive step makes 720 × 432 copies of the flash art and an index (like the finishes). A pure planner (`show-plan.ts`) turns the night's settled report into a sequence and a timeline; a pure frame planner (`flash-plan.ts`) turns one frame and two fighters into the finishes' `DrawStep`s, drawn by the existing `drawPainting`. A DOM player (`show-play.ts`) walks the timeline over the results with a small Web Audio mixer (`show-sound.ts`). `main.ts` opens it after Run and holds the Show File and the reveals until it ends.

**Tech Stack:** TypeScript, the page's own `h()` DOM helper, Canvas 2D, Web Audio, vitest (`packages/web/test/*.test.ts`), the Playwright browser suite (`packages/web/test-browser/smoke.cjs`), `sharp` in the art scripts (as `derive-finishes.ts`).

**Spec:** `docs/superpowers/specs/2026-12-14-match-show-design.md`

## Global Constraints

- Big nights only: a week whose report has a night with `kind !== 'loop'` (`bigNightOf` in `moment.ts`). An ordinary week, Play Ahead, a rebuilt or reopened week never opens the show.
- The show opens only from the player's own Run (`commitWeek`), only with Motion on (`motionOn()`), and only when `resultsDue` is that week.
- Order: show → Show File (when today's rule would open it: `!showAutoOff() && billOfWeek(week)`) → results. The results' reveals wait for both (`firstReveal` returns false while either is up).
- No engine change; the planner reads `WeekReport`/`NightLine`/`MatchLine`, the world's characters (alignment, build) and the indexes only. Every choice comes from a stream keyed by the bout's key `${week}:${nightIndex}:${boutIndex}`, never `Math.random`.
- Never contradict the result: the last wide beat before a bout's ending has the winner as `a`; a bout with no winner never ends on `count`; `cheat` only for a dirty win (winner as `a`, last wide beat) or a DQ (loser as `a`, mid-bout, bout ends on `crowd`).
- Timing (ms): `OPEN_MS = 1000`, `INSERT_MS = 1200`, `WIDE_MS = 1600`, `HELD_MS = 1800` (`hold`, `nearfall`), `RESULT_MS = 1500`, `GAP_MS = 300`, `HIT_MS = 120`, `FIRST_WAIT_MS = 1500`.
- Frame counts: undercard 2–3 middle-and-end frames after `bell`; semi-main 3–4; main event (or the ring moment's bout) 6–8 plus its finish; +1 for a bout rated 3★ or more (`critic ?? official`).
- Sound: B set only; on by default; key `payoff-sound` (`'on'|'off'`) in localStorage, like `payoff-motion`. The house bed: `house-light` / `house-strong` / `house-sellout` by `venueState` (the arena reveal's states), gain 0.25, fade 500 ms. A frame's one-shot plays at its hit.
- Files serve beside the page like the finishes: `flashBase(location)` → `/flashes/` on payoffwrestling.com and `/b/<build>/` pages, `flashes/` elsewhere; sounds the same under `sounds/`. CSP gains `media-src 'self'`; `_headers` gets `/flashes/*` and `/sounds/*` with the finishes' cache line.
- Copy: no model IDs anywhere; DOM ids exactly: `#match-show` (the `<dialog>`), `#ms-night`, `#ms-bout`, `#ms-canvas`, `#ms-result`, `#ms-next`, `#ms-skip`, `#ms-sound`, `#ms-live` (aria-live polite); footer toggle `#sound-toggle` beside `#motion-toggle`.
- Test switch: localStorage `payoff-match-show` = `'off'` skips the show (the suite sets it on every page except the show's own checks). Not shown anywhere in the game.
- Commits stage named files only; `zz-*` shard files are removed before any commit.

## Review Focus

1. **A file fails or is slow mid-show** → that frame is skipped, the show never stalls; nothing at all for the first bout within `FIRST_WAIT_MS` → the show ends and the Show File/results follow. (Task 5 test `skips a frame whose images are missing`; Task 7 browser check with a blocked `/flashes/` route.)
2. **Skip during the ring moment's finish** → the ring moment is *not* marked seen and plays its own reveal on the results; skip after it → marked seen, the still shows. (Task 6 browser check.)
3. **A week with a big night but no bill** (no Show File) and **a week with the Show File's auto-open turned off** → show, then results directly. (Task 6 unit of `afterShow` decision `nextAfterShow`; Task 7 check.)
4. **A bout with a substitute, a woman's card, a cage match, a draw, a DQ, a broken finish** → frames drawn with the substitute's own figure (`ids`), women's builds and `-w` inserts, the cage over wide beats, the right endings. (Task 2 planner tests; Task 3 frame tests.)
5. **Sound blocked or toggled mid-show** → an `AudioContext` that won't start or a failed decode leaves the show silent and running; `#ms-sound` mutes at once and the footer toggle agrees after. (Task 4 test; Task 7 check.)

---

### Task 1: The flash copies and their index

**Files:**
- Create: `packages/web/art/derive-flashes.ts`, `packages/web/src/flash-index.ts`
- Modify: `packages/web/package.json` (script `"art:flashes": "tsx art/derive-flashes.ts"`), root `package.json` (`"art:flashes": "pnpm --filter @payoff/web art:flashes"`), `packages/web/build.ts`
- Generated and committed: `packages/web/art/flashes/derived/*.webp`, `packages/web/art/flashes/derived/index.json`
- Test: `packages/web/test/flash-index.test.ts`

**Interfaces:**
- Produces (`src/flash-index.ts`, types re-using `Layer`, `Build`, `FigureBuild` from `finish-plan.ts`):
  ```ts
  export type FlashId = 'lockup' | 'strike' | 'hold' | 'nearfall' | 'comeback' | 'cheat' | 'bell' | 'chop' | 'mat' | 'count' | 'crowd';
  export interface InsertPart { ink: Layer; skin?: Layer; trunks?: Layer; w?: { ink: Layer; skin?: Layer; trunks?: Layer } }
  export interface FlashFrame {
    id: FlashId; kind: 'wide' | 'insert'; hit: number; sound: string;
    base: Layer; thin?: Layer; react?: Layer; burst?: Layer; ropes?: Layer; ref?: Layer;
    order?: ('a' | 'b' | 'ref')[];
    figures?: { a: Partial<Record<Build, FigureBuild>>; b: Partial<Record<Build, FigureBuild>> };
    parts?: { a?: InsertPart; b?: InsertPart };
  }
  export interface FlashIndex { version: 1; size: [720, 432]; frames: Record<FlashId, FlashFrame> }
  export function readFlashIndex(doc: { getElementById(id: string): { textContent: string | null } | null } | null): FlashIndex | null;
  export function flashBase(loc: { hostname: string; pathname?: string }): string; // '/flashes/' | 'flashes/'
  export function flashFiles(f: FlashFrame): string[]; // every file a frame can touch
  ```
- `build.ts` embeds the index as `<script type="application/json" id="flash-data">` and copies `art/flashes/derived/*.webp` to `dist/site/flashes/` and `dist/flashes/`, as it does the finishes (lines 79–80, 146–159); same for the sounds the show uses (`art/sounds/b/*.mp3` → `dist/site/sounds/`, `dist/sounds/`). CSP line gains `media-src 'self';`. `_headers` gains `/flashes/*` and `/sounds/*` blocks matching `/finishes/*`.

- [ ] **Step 1: Write the failing test** `flash-index.test.ts`:
  - `readFlashIndex` returns null for a missing node and for bad JSON, and the index for good JSON.
  - `flashBase({hostname:'payoffwrestling.com'})` is `'/flashes/'`; `({hostname:'x.dev', pathname:'/b/abc/'})` is `'/flashes/'`; `({hostname:'claude.ai'})` is `'flashes/'`.
  - Against the committed `art/flashes/derived/index.json`: all eleven `FlashId`s are present; every wide frame has `figures.a` and `figures.b` with all five builds; `chop.parts.b.w` and `mat.parts.b.w` exist; every `Layer.file` named by `flashFiles` exists in `art/flashes/derived/`; `size` is `[720, 432]`; each frame's `sound` matches the manifest's.
- [ ] **Step 2: Run** `pnpm --filter @payoff/web exec vitest run test/flash-index.test.ts` — Expected: FAIL (module missing).
- [ ] **Step 3: Implement** `flash-index.ts` and `derive-flashes.ts`. Follow `derive-finishes.ts`: scale 0.375, quality 80, trim to the alpha box, pack with a 2 px gutter, content-hash the file names, one file per frame's shared layers (base, thin, react, burst, ropes, ref), one per frame-figure-build, one per insert part (and its `w`). Heads are not derived here (the finishes' heads are used). If you factor helpers out of `derive-finishes.ts`, `pnpm art:finishes` must leave `art/finishes/derived/` byte-identical (`git status` clean after running it).
- [ ] **Step 4: Run** `pnpm art:flashes`, then the test — Expected: PASS. Run `pnpm art:finishes && git status --short packages/web/art/finishes` — Expected: no output. Run `pnpm build:web` — Expected: the build log prints a `flashes:` line with the file count and MB (add it beside `finishes:`), under 8 MB.
- [ ] **Step 5: Commit** the two scripts, `flash-index.ts`, its test, `build.ts`, both `package.json`s and `art/flashes/derived/`.

### Task 2: The show's planner

**Files:**
- Create: `packages/web/src/show-plan.ts`
- Test: `packages/web/test/show-plan.test.ts`

**Interfaces:**
- Consumes: `NightLine`, `MatchLine` (`report.ts`); `winnerIdOf` (`moment.ts`); `FlashId` (Task 1).
- Produces:
  ```ts
  export interface ShowInput {
    night: NightLine; nightIndex: number; week: number;
    sides: (id: string) => 'face' | 'heel';
    canDraw: (frame: FlashId, a: string, b: string) => boolean;
    finishBout: number | null;       // index in night.matches of the ring moment's bout, when its painting can be drawn
    sellout: boolean;                 // venueState(...) === 'sellout'
  }
  export interface ShowFrame { frame: FlashId; a: string; b: string; ms: number; sound: string | null }
  export interface ShowBout { index: number; ids: [string, string]; title: string /* 'Main event' | `Bout ${n} of ${m}` */; frames: ShowFrame[]; finish: boolean; result: string }
  export interface ShowPlan { bouts: ShowBout[] }
  export function planShow(input: ShowInput, sounds: Record<FlashId, string>, resultLine: (m: MatchLine) => string): ShowPlan;
  export type Beat = { at: number; kind: 'open' } | { at: number; kind: 'bout'; bout: number } | { at: number; kind: 'frame'; bout: number; frame: number } | { at: number; kind: 'finish'; bout: number } | { at: number; kind: 'result'; bout: number } | { at: number; kind: 'end' };
  export function showTimeline(plan: ShowPlan, finishMs: number): Beat[];
  export const OPEN_MS, INSERT_MS, WIDE_MS, HELD_MS, RESULT_MS, GAP_MS: number; // the Global Constraints' values
  ```
- A bout without `ids` (an old report) is left out. A bout whose `canDraw` admits no frame keeps its title and result line with `frames: []`.

- [ ] **Step 1: Write the failing tests** in `show-plan.test.ts`, with a hand-built `NightLine` of five bouts (fixture in the test file) and `canDraw = () => true`:
  - `every bout opens with bell; the main event opens bell, lockup`.
  - `the loser has the upper hand first`: the first wide frame after the opening has the loser as `a`.
  - `the last wide beat before the ending has the winner as a` for every bout with a winner.
  - `a dirty win gets cheat with the winner as a, as its last wide beat`; `a DQ gets cheat with the loser as a mid-bout and ends on crowd`; `no other bout has cheat` (face vs face clean win, heel vs heel clean win).
  - `a draw ends on crowd, never count`; `a broken finish ends on crowd`; `an undercard win ends on count (or mat then count)`.
  - `an upset always has comeback with the winner as a`.
  - `a falls bout has nearfall with the first fall's taker as a`.
  - `crowd in the middle only for the main event or a blowoff, and only on a sellout or a 3-star bout`.
  - `counts`: undercard frames after `bell` 2–3, the main event 6–8, +1 at 3★; `finish: true` only on `finishBout`, which ends with no closing insert (the finish plays instead).
  - `the same input gives the same plan` (deep-equal twice) and `a different week gives a different plan for at least one of 20 weeks`.
  - `canDraw false for every wide frame keeps inserts only`; `canDraw false for everything leaves frames []`.
  - `showTimeline`: starts with `open` at 0, each frame advances by its `ms`, `result` follows each bout's last frame or its `finish` (+`finishMs`), bouts are `GAP_MS` apart, ends with `end`; total for the fixture is under 40 000 ms.
- [ ] **Step 2: Run** `pnpm --filter @payoff/web exec vitest run test/show-plan.test.ts` — Expected: FAIL (module missing).
- [ ] **Step 3: Implement** `show-plan.ts` per the spec's "Which flashes a bout gets", the Global Constraints' counts and timing. The stream: FNV-1a of the bout key into a mulberry32 generator, local to this file. Frame `ms`: insert `INSERT_MS`, wide `WIDE_MS`, `hold`/`nearfall` `HELD_MS`.
- [ ] **Step 4: Run** the test — Expected: PASS.
- [ ] **Step 5: Commit** `show-plan.ts` and its test.

### Task 3: One frame for two fighters

**Files:**
- Create: `packages/web/src/flash-plan.ts`
- Test: `packages/web/test/flash-plan.test.ts`

**Interfaces:**
- Consumes: `FlashFrame` (Task 1); `Fighter`, `FinishIndex['heads']`, `DrawStep`, `PaintingPlan` (`finish-plan.ts`); `drawPainting` (`finish-draw.ts`, unchanged).
- Produces:
  ```ts
  export type FlashPlan = { ok: true; plan: PaintingPlan; burst: Layer | null; files: string[] } | { ok: false; reason: string };
  export function planFlash(frame: FlashFrame, a: Fighter, b: Fighter, heads: FinishIndex['heads'], o: { thin: boolean; cage: Layer | null }): FlashPlan;
  ```
- Wide: base (thin when `o.thin`), react, figures in `frame.order` (ref as ink; a wrestler as ink, skin tinted with the head's `skin`, trunks tinted with `head.mask ?? fighter.trunks`, head, then `over`/`overSkin`/`overTrunks` tinted by `tone`), ropes, cage last. Insert: base, then each part (`w` when the fighters are women: `lean`/`strong`), skin and trunks tinted as above. The burst is returned apart for the player to flash on the hit. `files` lists every file the plan and burst touch, once.

- [ ] **Step 1: Write the failing tests:** against the committed flash index and the finishes' heads (read both JSON files): `strike` for two men has steps in order base → react → b → a → ref → ropes (per its `order`) with `head` steps for both; `strike` for two women uses the `lean`/`strong` figure layers; `chop` for women uses `chop-b-w*`; `bell` has no tint steps; a missing head gives `{ ok: false }` naming the head; a man against a woman gives `{ ok: false, reason: 'mixed divisions' }`; `cage` adds the cage layer as the last step of a wide frame and not of an insert; `files` has no duplicates and includes the burst's file.
- [ ] **Step 2: Run** `pnpm --filter @payoff/web exec vitest run test/flash-plan.test.ts` — Expected: FAIL.
- [ ] **Step 3: Implement** `planFlash`. Reuse `finish-plan.ts`'s women test (export `isWomen` from it if needed; no behaviour change there).
- [ ] **Step 4: Run** the test and `test/finish-plan.test.ts` — Expected: PASS.
- [ ] **Step 5: Commit.**

### Task 4: Sound

**Files:**
- Create: `packages/web/src/show-sound.ts`
- Test: `packages/web/test/show-sound.test.ts`

**Interfaces:**
- Produces:
  ```ts
  export const SOUND_KEY = 'payoff-sound';
  export function soundOn(store?: Pick<Storage, 'getItem'> | null): boolean;        // default true; 'off' → false
  export function setSound(on: boolean, store?: Pick<Storage, 'setItem'> | null): void;
  export function soundBase(loc: { hostname: string; pathname?: string }): string;   // '/sounds/' | 'sounds/'
  export interface Mixer { ready(ids: readonly string[]): Promise<void>; play(id: string): void; bed(id: string | null): void; mute(on: boolean): void; stop(): void }
  export function makeMixer(base: string, ctx: AudioContext | null): Mixer;          // ctx null → a silent mixer
  ```
- Files are `${base}${id}.mp3` (copied by Task 1's build step). `bed` loops its sound at gain 0.25 and fades out over 500 ms on `bed(null)` or `stop()`. Any failure (no `AudioContext`, a fetch or decode error) leaves that sound silent and never throws.

- [ ] **Step 1: Write the failing tests:** `soundOn` with no store and an empty store is true, `'off'` false, `'on'` true; `setSound` writes `'on'`/`'off'`; `soundBase` as `flashBase`; `makeMixer(base, null)` returns a mixer whose every method resolves or returns without throwing; with a fake `AudioContext` whose `decodeAudioData` rejects, `ready` resolves and `play` does nothing.
- [ ] **Step 2: Run** `pnpm --filter @payoff/web exec vitest run test/show-sound.test.ts` — Expected: FAIL.
- [ ] **Step 3: Implement** with `fetch` + `decodeAudioData` + one `GainNode` for the bed and one for one-shots.
- [ ] **Step 4: Run** the test — Expected: PASS.
- [ ] **Step 5: Commit.**

### Task 5: The player

**Files:**
- Create: `packages/web/src/show-play.ts`
- Modify: `packages/web/page.html` (the show's styles: a full-viewport `<dialog>` in the page's paper and ink, the 5:3 canvas at full width up to the results' ring picture width, names above, the two buttons below; at 360 × 800 nothing scrolls; `[data-hit]` push-in and shake for `HIT_MS`)
- Test: `packages/web/test/show-play.test.ts` (fake timers; the test environment the other DOM tests use — if none, pass a minimal fake document and canvas through the options)

**Interfaces:**
- Consumes: `ShowPlan`, `showTimeline`, `Beat` (Task 2); `FlashPlan` (Task 3); `Mixer` (Task 4); `drawPainting`.
- Produces:
  ```ts
  export interface PlayOpts {
    plan: ShowPlan; nightLine: string;
    frame: (bout: number, frame: number) => FlashPlan;           // from Task 3, built by main.ts
    finish: ((ctx: CanvasRenderingContext2D, which: 'moment' | 'result') => boolean) | null; // draws the ring moment's two paintings; false if not loaded
    images: (files: readonly string[]) => Map<string, CanvasImageSource> | null; // loaded now, or null
    mixer: Mixer; bed: string | null /* 'house-light' | 'house-strong' | 'house-sellout' */; soundOn: boolean; onSound: (on: boolean) => void;
    onEnd: (r: { skipped: boolean; finishShown: boolean }) => void;
    now?: () => number; schedule?: (fn: () => void, ms: number) => unknown; cancel?: (h: unknown) => void;
  }
  export function playShow(root: HTMLElement, o: PlayOpts): { next(): void; skip(): void };
  ```
- Behaviour: opens `#match-show` with `#ms-night` = `nightLine`; per bout sets `#ms-bout` = its title and the two names; draws each frame onto `#ms-canvas` (720 × 432) when `images(files)` is non-null, else skips it; flashes the burst on the hit; plays the frame's sound at the hit; after the frames, the finish (moment then result) when `finish` returns true, setting `finishShown`, landing with `bell-finish` and `pop`; the bed (`o.bed`) starts at the opening and fades on the end or a skip; shows `#ms-result`; `#ms-live` reads "Bout N of M, A against B", then the result line. `next()` (tap on the canvas, Space, →, `#ms-next`) jumps to the bout's result, then to the next bout. `skip()` (`#ms-skip`, Escape) stops sound and ends at once. If no frame of the first bout is drawable by `FIRST_WAIT_MS`, it ends (`skipped: false`, `finishShown: false`). Focus starts on `#ms-next`. `#ms-sound` toggles `mixer.mute` and calls `onSound`.

- [ ] **Step 1: Write the failing tests:** with a two-bout plan, fake timers and a recording fake mixer: `bed` is called with `o.bed` at the opening and with `null` on the end and on a skip; the dialog opens with the night line; after `OPEN_MS` the first bout's title shows; `next()` twice moves to bout 2; `skip()` calls `onEnd({ skipped: true, finishShown: false })` once and closes the dialog; `skips a frame whose images are missing` (images returns null for one frame: no draw call for it, the timeline continues); `ends after FIRST_WAIT_MS when nothing is drawable`; a `finish` that returns true sets `finishShown: true` at the natural end; `#ms-sound` calls `mixer.mute(true)` and `onSound(false)`.
- [ ] **Step 2: Run** `pnpm --filter @payoff/web exec vitest run test/show-play.test.ts` — Expected: FAIL.
- [ ] **Step 3: Implement** `playShow` walking `showTimeline`; styles in `page.html`.
- [ ] **Step 4: Run** the test — Expected: PASS. `pnpm --filter @payoff/web exec tsc --noEmit` — Expected: no errors.
- [ ] **Step 5: Commit.**

### Task 6: Wiring it into the week

**Files:**
- Modify: `packages/web/src/main.ts`
- Test: `packages/web/test/show-after.test.ts` (the pure decision below)

**Interfaces:**
- Consumes: everything above; `ringMoment`, `ringRevealKey`, `bigNightOf`, `fightersOf`, `planFinish`, `finishIndex()`, `finishBase`, `loadImages`/`loadedImages`/`prefetch`, `motionOn()`, `showAutoOff()`, `billOfWeek()`, `revealMem`, `venueState`.
- Produces (in a new small module `src/show-after.ts` so it can be tested):
  ```ts
  export function showDue(o: { resultsDue: number | undefined; week: number; bigNight: boolean; motion: boolean; testOff: boolean }): boolean;
  export function nextAfterShow(o: { autoOff: boolean; hasBill: boolean }): 'show-file' | 'results';
  ```
- In `main.ts`:
  - Extract the fighter lookup inside `finishPlanOf` into `fighterLook(id): { build; head: string | null; trunks }` and use it from both.
  - `let showPlaying: number | null = null;` `firstReveal` returns false while `showPlaying !== null` (as for `showFileFirst`).
  - `commitWeek`: when `showDue(...)`, set `showPlaying = ran.week`, prefetch the first bout's files and the ring moment's, defer the Show File decision, render the results underneath, and call `playShow` on `document.body` with the plan from `planShow` (sides from `world.characters[id].alignment`, `canDraw` from `planFlash(...).ok`, `finishBout` the ring moment's bout index when `finishPlanOf(m).ok`, `sellout` from `venueState`) and the mixer from `makeMixer(soundBase(location), new AudioContext())` created inside the Run click's call stack. Otherwise, today's code path unchanged.
  - `onEnd`: if `finishShown`, mark the ring moment seen (`revealMem.first(game, ringRevealKey(m), game.revealed, keep)` with the same save as `firstReveal`); `showPlaying = null`; then `nextAfterShow(...) === 'show-file'` opens the Show File exactly as `commitWeek` does today (`dialogFor`, `showSheet = 'poster'`, `showFileFirst = true`), else `focusAfter = 'results-title'`; `render()`.
  - Footer: `#sound-toggle` beside `#motion-toggle`, `aria-pressed` = `soundOn()`, label "Sound on"/"Sound off", calling `setSound`.

- [ ] **Step 1: Write the failing test** `show-after.test.ts`: `showDue` true only when `resultsDue === week && bigNight && motion && !testOff`; `nextAfterShow({autoOff:false, hasBill:true})` is `'show-file'`, every other combination `'results'`.
- [ ] **Step 2: Run** it — Expected: FAIL.
- [ ] **Step 3: Implement** `show-after.ts` and the `main.ts` wiring above.
- [ ] **Step 4: Run** `pnpm -s check` — Expected: typecheck, lint, all unit tests and the docs check pass.
- [ ] **Step 5: Commit.**

### Task 7: Browser checks, the suite's switch, docs

**Files:**
- Modify: `packages/web/test-browser/smoke.cjs`, `docs/DECISIONS.md`, `docs/BACKLOG.md` (item 83's status), `docs/art/FLASH-BRIEF.md` (a "Wired" note)

- [ ] **Step 1: The suite's switch.** In the shared context factory (`smoke.cjs` near line 297), add an init script that sets `localStorage['payoff-match-show'] = 'off'` unless the check asks for `{ show: true }`. Run three existing big-Saturday checks (find them with `$S/whichnum.py smoke.cjs 'Show File'`) — Expected: they pass unchanged.
- [ ] **Step 2: Write the show's checks** (each with `{ show: true }`):
  - a big Saturday's Run opens `#match-show`, `#ms-bout` reads "Bout 1 of N" then the main event's title, `#ms-canvas` has non-blank pixels on a frame; "Show results now" closes it, then `#sf-continue` (the Show File) appears, then the results — and the results' `.night-scene` reveal plays only after the Show File closes;
  - `#ms-next` moves bout to bout; Escape ends it;
  - letting it run to the end: the ring moment on the results has no `.pv-anim` (its still);
  - skipping during the finish: the ring moment plays its reveal on the results;
  - Motion off (`#motion-toggle`): no `#match-show` after Run;
  - an ordinary week's Run: no `#match-show`;
  - `/flashes/*` routed to 404: the show ends within `FIRST_WAIT_MS + 500` ms and the Show File follows;
  - at 360 × 800: `#match-show`'s scroll height ≤ 800, `#ms-next` and `#ms-skip` in view;
  - `#ms-sound` toggles `aria-pressed` and the footer `#sound-toggle` agrees after.
- [ ] **Step 3: Run** the new checks with the shard pattern (`wrapsub3.py` with their numbers) — Expected: all pass.
- [ ] **Step 4: Docs:** a decision entry (next D number) recording the owner's four answers (2026-12-14) and the calls marked "my call" in the spec; an I-entry with where the code lives and its checks; BACKLOG 83 status "shipped" with what's still open (commentary, Watch again); FLASH-BRIEF "Wired".
- [ ] **Step 5: Run** the full browser suite (three shards) and `pnpm -s check` — Expected: all pass. Remove `zz-*` files one per call. **Commit.**

### Task 8: After the show, the results from the top (spec amendment, proposal C)

**Files:**
- Modify: `packages/web/src/show-after.ts` (remove `nextAfterShow`), `packages/web/test/show-after.test.ts`, `packages/web/src/main.ts` (`matchShowEnded`), `packages/web/test-browser/smoke.cjs` (checks 211–217 that expect the Show File after the show)

- [ ] **Step 1: Unit test:** delete `nextAfterShow`'s tests; no replacement (the rule is now "always the results"). Keep `showDue`, `guardedShow`, `guardedPlay` tests.
- [ ] **Step 2:** In `matchShowEnded`, drop the Show File branch: after a show, always `focusAfter = 'results-title'`, render, and scroll to the top. Remove `nextAfterShow` and its import. The automatic Show File in `commitWeek` is unchanged for weeks with no show (Motion off, test switch off); proposal A sets its return target to the top of the results.
- [ ] **Step 3: Browser checks:** wherever 211–217 wait for `#file-dialog` after the show and close it, assert instead that no `#file-dialog` opened, that `document.activeElement.id === 'results-title'`, that `window.scrollY` is near 0, and that `#results-bill` (the Show File link) is present. Check 215 (Motion off) keeps the Show File. Update each check's message text to match.
- [ ] **Step 4:** Run `pnpm vitest run packages/web/test/show-after.test.ts`, then checks 211–217 with the shard pattern; remove `zz-t.cjs` with its own `rm -f`; `pnpm -s check`; commit.

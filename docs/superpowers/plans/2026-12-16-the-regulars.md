# The Regulars Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship the owner's Regulars art and sound in one release:
- the crowd watching a cover, with two possible endings;
- the thin house;
- the couple at home on a first broadcast;
- the tall title painting;
- the falls slip;
- five new sounds.

**Architecture:**
- The owner's pack (branch `regulars-art`) is merged in. Its masters join the existing flash and scene pipelines.
- The match show's pure planner (`show-plan.ts`) gains one post-pass. It places the cover sequence and the slip's marks as data on the plan's frames.
- The player (`show-play.ts`) only schedules what the plan says.
- The parlor rule and the slip rules are small pure modules.
- The title, the parlor and the two UI sounds are wired in `main.ts`.

**Tech Stack:** TypeScript, the web package's art pipeline (sharp, `art:flashes`, `art:scenes`, `art/pack.ts`), Web Audio through `show-sound.ts`, vitest, the Playwright smoke suite (`test-browser/smoke.cjs`), and ffmpeg for mp3.

**Spec:** `docs/superpowers/specs/2026-12-16-the-regulars-design.md` (approved; the owner answered "Every main event" and "Near fall if one"). The owner's direction is `packages/web/art/regulars/README.md` on `origin/regulars-art`.

## Global Constraints

- Page and art only. The engine, constants and saves are unchanged. No result, attendance, money or schedule changes.
- The flash and scene manifests are merged with the pack's additions. They are never replaced wholesale.
- The existing `crowd`, `crowd-thin` and `pop` stay as they are.
- The thin versions are used exactly when `venueState(attendance, capacity) === 'light'`.
- Budgets: `SCENE_BUDGET = 1_310_720` and `PAGE_BUDGET = 6_291_456`. Both budget tests stay green.
- `title-tall` derives at scale 0.5, and `tv-parlor` at 0.75.
- The planner stays pure: no DOM, no `Math.random`, and every choice comes from the bout's keyed stream.
- No sound plays with Sound off or before any click. Every timed cue cancels on Next bout, skip, leaving the show, and Sound off.
- A five-bout sellout card's show stays under 55 s.
- Wrestler copy has no "his" or "her": use `pro(id)`, or leave the pronoun out. The regulars may be "the two regulars".
- No "taped", "audition", "pilot fee" or "episode" in any page string (`era-words.test.ts`).
- The page never loads anything from Freesound or any remote host.
- New browser checks are numbered from 267. Docs entries are D235 and I356.
- Standing practice: never `git add packages/web` wholesale; stage named files only. Remove `zz-*` shard files before `pnpm check` or any commit.
- Commit trailer, exactly:
  ```
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01NHnCSYJ5BGtXnXmPib5Zv2
  ```

## Review Focus

1. **An old flash index without `crowd-hush` / `crowd-two`** (a pinned or cached build): the bout must play exactly as today, with its `nearfall` count still audible. Pinned in Task 3: `canDraw` false gives today's frames.
2. **Next bout pressed mid-sequence:** no `groan`, `pop`, `bell-finish` or `pencil-tick` may fire after the press. Pinned in Task 4's player test.
3. **A falls report without `firstFall`** (older saves): the slip shows the standing line only, with no marks. Pinned in Task 2.
4. **A broadcast whose interviewee's name no longer matches a wrestler** (released or renamed): the station card, never a wrong portrait. Pinned in Task 6.
5. **Resizing across the 1.8 cut, or rotating an iPad on the title:** one painting at a time, no blank frame. Pinned in Task 5's browser check.

---

### Task 1: Bring in the art pack

**Files:**
- Merge: `origin/regulars-art` into `the-regulars`. This is a merge commit, not a rebase, so the owner's commit stays.
- Copy (masters, unchanged bytes) into `packages/web/art/flashes/`: `crowd-hush.webp`, `crowd-hush-thin.webp`, `crowd-two.webp`, `crowd-two-thin.webp`.
- Copy into `packages/web/art/scenes/`: `title-tall.webp`, `tv-parlor.webp`.
- Copy into `packages/web/art/sounds/b/`: `count-1.wav`, `count-2.wav`, `pencil-tick.wav`, `turnstile.wav`, `wire-desk.wav`, and an mp3 of each.
- Modify:
  - `packages/web/art/flashes/manifest.json` (append the two objects from `flash-additions.json`);
  - the scene manifest (append the two entries from `scene-additions.json`; `tv-parlor` keeps `window: [681, 207, 549, 422]`);
  - `packages/web/art/sounds/manifest.json` (five entries, version B, with `made` naming the pack and its `cues.json`);
  - `packages/web/src/flash-index.ts` (`FlashId`);
  - `packages/web/art/derive-scenes.ts` (`SCENE_IDS`, `SCENE_SCALE`).
- Test: `test/flash-index.test.ts`, `test/scene-art.test.ts`, `test/show-sound.test.ts`.

**Interfaces:**
- Produces:
  - `type FlashId = … | 'crowd' | 'crowd-hush' | 'crowd-two'`;
  - flash index frames `crowd-hush` (`sound: 'hush'`, `hit: 0`) and `crowd-two` (`sound: 'groan'`, `hit: 0.06`), each with a `thin`;
  - scenes `title-tall` (units from its master at 0.5) and `tv-parlor` (with `window`);
  - sound ids `count-1`, `count-2`, `pencil-tick`, `turnstile` and `wire-desk`, served from `sounds/<id>.mp3`.

- [ ] **Step 1: Write the failing tests**
  - In `flash-index.test.ts`: "holds the Regulars' two crowd inserts, each with a thin version". Read the built index. Assert that `frames['crowd-hush']` is `{ kind: 'insert', sound: 'hush' }` with `thin` truthy, and that `frames['crowd-two']` is `{ kind: 'insert', sound: 'groan' }` with `thin` truthy. Also assert that `frames.crowd.sound === 'pop'` is unchanged.
  - Change the existing "eleven frames" test to thirteen.
  - In `scene-art.test.ts`: "packs title-tall and tv-parlor within the budget". Assert that `SCENE_SCALE('title-tall') === 0.5` and `SCENE_SCALE('tv-parlor') === 0.75`, that the packed set holds both ids, that `tv-parlor.window` deep-equals the scaled `[681, 207, 549, 422]`, and that the packed bytes are ≤ `SCENE_BUDGET`.
  - In `show-sound.test.ts`: "the five Regulars sounds are in the shipped set". For each id, assert that `art/sounds/b/<id>.mp3` and `.wav` exist and that the manifest has a version-B entry.

- [ ] **Step 2: Run them and see them fail**
  Run: `npx vitest run packages/web/test/flash-index.test.ts packages/web/test/scene-art.test.ts packages/web/test/show-sound.test.ts`
  Expected: FAIL, with no `crowd-hush` frame, no `title-tall` scene, and no `count-1.mp3`.

- [ ] **Step 3: Merge, place, encode, derive**
  - `git merge --no-ff origin/regulars-art`.
  - Copy the masters as listed above.
  - Encode each WAV with `ffmpeg -i <id>.wav -codec:a libmp3lame -q:a 4 <id>.mp3`. If the existing B mp3s are stereo, match them.
  - Append the manifest entries and extend `FlashId`.
  - Add `'title-tall', 'tv-parlor'` to `SCENE_IDS`, and change the scale rule to `(id === 'title' || id === 'title-tall') ? 0.5 : 0.75`.
  - Run `npm run art:flashes` and `npm run art:scenes` in `packages/web`.
  - Leave `art/regulars/` in place as the owner's record.

- [ ] **Step 4: Run the tests, the build and the budgets**
  Run: `npx vitest run packages/web/test` then `cd packages/web && npx tsx build.ts`
  Expected: PASS, and the build prints scene data ≤ 1,310,720 and the page ≤ 6,291,456. The estimate was about 240 KB more scene data.

- [ ] **Step 5: Commit**
  Stage by name: the masters, the derived copies, the manifests, `flash-index.ts`, `derive-scenes.ts`, the sounds and the three tests. Message: "The Regulars: the owner's crowd inserts, title-tall, tv-parlor and five sounds brought in".

---

### Task 2: The falls slip's rules (pure)

**Files:**
- Create: `packages/web/src/fall-slip.ts`
- Test: `packages/web/test/fall-slip.test.ts`

**Interfaces:**
- Consumes: `MatchLine` (`report.ts`): `stip`, `falls: '2-1' | '2-0' | '1-1'`, `firstFall` (a billed name), `a`, `b`, `winner`, `ids`.
- Produces:
  - `export function fallOrder(m: MatchLine): string[] | null`. This is the takers' wrestler IDs in fall order, using `ids` (index 0 is `m.a`, index 1 is `m.b`).
    - It returns null when the bout is not a falls bout, or when `falls`, `firstFall` or `ids` is missing.
    - `'2-0'` gives `[W, W]`.
    - `'2-1'` gives `[F, other(F), W]`, where F is the first fall's taker.
    - `'1-1'` gives `[F, other(F)]`.
  - `export function slipStanding(order: string[] | null, m: MatchLine, upTo: number): string`. This is the standing line after `upTo` awarded falls, using billed names: "No falls yet", "<Name> leads", "One fall apiece", "<Name> wins, two falls to one", "<Name> wins, two straight falls" or "Time: one fall apiece". With a null order it gives the final line from `m.falls` alone.
  - `export function isFallsBout(m: MatchLine): boolean` (`m.stip === 'falls' || m.falls !== undefined`).

- [ ] **Step 1: Write the failing tests** (`fall-slip.test.ts`). Each is one `it` with exact arrays and strings:
  - `2-0`, won by a: `[idA, idA]`.
  - `2-1` where a wins and b took the first fall: `[idB, idA, idA]`.
  - `2-1` where a wins and took the first fall: `[idA, idB, idA]`.
  - `1-1` draw, first fall to b: `[idB, idA]`.
  - Missing `firstFall`: `null`.
  - Plain bout: `null`, and `isFallsBout` is false.
  - Standing `2-1`, a wins (names "Earl Radford" and "The Weasel", first fall to b): `upTo` 0 gives "No falls yet", 1 gives "The Weasel leads", 2 gives "One fall apiece", and 3 gives "Earl Radford wins, two falls to one".
  - `2-0` at `upTo` 2: "Earl Radford wins, two straight falls".
  - `1-1` at `upTo` 2: "Time: one fall apiece".
  - With a null order and `falls: '2-1'`: the final line.
  - No string contains "his" or "her" (a regex over every output).

- [ ] **Step 2: Run and see them fail**
  Run: `npx vitest run packages/web/test/fall-slip.test.ts`
  Expected: FAIL, because the module is not found.

- [ ] **Step 3: Implement `fall-slip.ts`.** The billed name maps to its ID by equality with `m.a` or `m.b`.

- [ ] **Step 4: Run** the same command. Expected: PASS.

- [ ] **Step 5: Commit** `fall-slip.ts` and its test: "The falls slip's order and standing, from the result only".

---

### Task 3: The cover sequence in the planner

**Files:**
- Modify: `packages/web/src/show-plan.ts`
- Test: `packages/web/test/show-plan.test.ts`

**Interfaces:**
- Consumes:
  - `FlashId` from Task 1;
  - `fallOrder` and `isFallsBout` from Task 2;
  - the existing `ShowInput.sides`, `canDraw` and `sellout`.
- Produces (later tasks rely on these exact names):
  - `export interface Cue { at: number; sound: string; quiet?: boolean }`. `at` is in ms from the frame's start; `quiet` means it plays at the thin-house level.
  - `export interface SlipMark { fall: 1 | 2 | 3; id: string; at: number }`. `at` is in ms from the frame's start.
  - `ShowFrame` gains `cues?: Cue[]`, `words?: string` and `mark?: SlipMark`. When a frame carries `cues`, its own `sound` is `null` (the timeline controls it).
  - `ShowBout` gains `slip: { order: string[] | null; time: boolean } | null`. It is non-null exactly for falls bouts; `time` is true on `'1-1'`.
  - `ShowInput` gains `thin: boolean`.
  - `export const COVER = { hushNear: 1650, hushPin: 1820, reactNear: 1200, reactPin: 1800, react: 60, bell: 200, pencil: 1630, contact: [220, 1020] } as const`.
  - `export const THIN_GAIN = 0.5`.

**The rule.** This is a post-pass on each bout's kept beats, after the drawable filter. The algorithm isn't fixed by the signatures, so here it is:
1. **Does the bout qualify?** It qualifies when `tier === 'main'`, or when it is a blowoff with the existing `crowdOk` (`m.blowoff && (sellout || hot) && !plainShort`).
2. **Is the art there?** `canDraw('crowd-hush', …)` must be true, and so must the reaction frame. If either is missing, the bout is left exactly as today.
3. **Find the cover.**
   - First choice: the first `nearfall` beat whose two wrestlers are on opposite sides (`sides(a) !== sides(b)`).
   - Otherwise: the closing `count` beat when the finish is a pin, and the bout is not the painted finish's bout, and the pair is on opposite sides.
   - Otherwise: none, and the bout is unchanged.
4. **Which ending?**
   - A near fall in a bout that isn't a falls bout: **near**.
   - A falls bout's `nearfall` (its first fall): **pin**, with no bell.
   - The closing `count`: **pin**, with `bell-finish`.
5. **Which reaction picture?**
   - near + face covering: `crowd-two`;
   - near + heel covering: `crowd`;
   - pin + face covering: `crowd`;
   - pin + heel covering: `crowd-two`.
6. **The frames.** The near fall keeps its `nearfall` wide with `sound: null`. Then come two inserts:
   - `crowd-hush`: `ms` = hushNear or hushPin. Cues: `{0, 'hush', quiet}` and `{0, near ? 'count-2' : 'count'}`.
   - The reaction: `ms` = reactNear or reactPin. Its cue is `{60, reaction === 'crowd' ? 'pop' : 'groan', quiet}`, plus `{200, 'bell-finish'}` when the pin ends the bout.

   A closing `count` beat is replaced by these two inserts. A `mat` before it stays.
7. **Quiet cues.** A cue is `quiet` only when `input.thin` is true.
8. **Words** (thin wording when `thin`):
   - hush: "In the stands, the crowd leans in over the count." / "In a thin house, the two regulars lean in over the count."
   - near `crowd-two`: "In the stands, the crowd groans: two, not three." / "In a thin house, the two regulars groan: two, not three."
   - pin `crowd-two`: "In the stands, the crowd groans: three." / "… the two regulars groan: three."
   - `crowd`: "In the stands, the crowd is on its feet." / "In a thin house, the two regulars are on their feet."
9. **The mid-bout cheer.** Remove the bout's mid-bout `crowd` insert when the sequence is placed.
10. **Fit.** While the bout's frame count is above its count before the post-pass, remove one gap insert (`chop` or `mat` that isn't adjacent to an ending). Stop when none are left.
11. **Slip marks** (falls bouts with a non-null `fallOrder`):
    - Fall 1 goes on the first-fall beat. If that beat is the cover, the mark goes on the reaction frame at `COVER.pencil`; otherwise on its `nearfall` at its hit.
    - Fall 2 goes on the first beat after fall 1 whose `a` is the fall-2 taker. If there is none, it goes on the beat right after fall 1. A cue `{hit, 'bell-fall'}` comes with it.
    - Fall 3 goes on the closing `count`, or the reaction frame if the sequence replaced it, at `COVER.pencil`. With no `count` (a DQ or painted finish), it goes on no frame; the player marks it as the result shows.
    - Every mark's frame also gets a cue `{at, 'pencil-tick'}`.

- [ ] **Step 1: Write the failing tests** (`show-plan.test.ts`). Build `MatchLine`s with the existing helpers:
  - "a face's near fall on a heel: nearfall (silent), crowd-hush, crowd-two". Assert the frame ids in order. The `nearfall` has `.sound === null`. The hush cues include `count-2` and exclude `count`. The reaction cue is `groan`.
  - "a heel's near fall on a face ends in the cheer". The reaction is `crowd` with `pop`.
  - "a face's winning pin in a bout without a near fall": the last two frames are `crowd-hush` (with the `count` cue) and `crowd` (with `pop` at 60 and `bell-finish` at 200).
  - "a heel's winning pin on a face": the last frame is `crowd-two` with `groan`.
  - "near fall if one": a hot main event with both a near fall and a pin gets the sequence once, on the near fall, and the ending is today's `count`.
  - "face against face is today's plan": deep-equal to the planner's output with `canDraw` false for the two new ids.
  - "an index without the Regulars plays as today": `canDraw` false for `crowd-hush` gives the old plan, and `nearfall.sound === 'count'`.
  - "a semi that isn't a qualifying blowoff is unchanged".
  - "a thin house's main event gets the sequence with quiet crowd cues". Use `sellout: false`, `thin: true`, two stars. Assert the `hush`, `groan` and `pop` cues have `quiet: true` and the count cues don't. Assert the words use "the two regulars".
  - "the two endings share their first two seconds". The same bout key with a near fall and with a pin: the hush frame's `ms` up to 1650 and its cues at `at < 1650` are identical apart from the count id (`count-2` vs `count`). Assert the `contact` timings in `COVER` are both below 1650.
  - "a five-bout sellout card stays under 55 s". For 50 seeds, `showTimeline(plan, FINISH_MS).at(-1).at < 55000`.
  - Falls marks:
    - `2-1`, first fall to the loser: the marks are on fall 1 (the nearfall or the reaction), fall 2 (a beat where `a` is W) and fall 3 (the closing count or reaction).
    - `2-0`: two marks, and no mark with `fall: 3`.
    - Missing `firstFall`: no marks, and `slip.order === null`.
  - "no new string uses 'his' or 'her'".

- [ ] **Step 2: Run and see them fail**
  Run: `npx vitest run packages/web/test/show-plan.test.ts`
  Expected: the new tests FAIL (no `cues`, no `crowd-hush` frames), and the existing tests still pass.

- [ ] **Step 3: Implement the post-pass in `show-plan.ts`** as `coverPass(kept, ctx)`, called from `planShow` after the drawable filter and the winner-last trim. Add `thin` to `ShowInput`, and give every caller `thin: false` until Task 4.

- [ ] **Step 4: Run** `npx vitest run packages/web/test` and `npx tsc --noEmit -p packages/web`. Expected: PASS, and the type check is clean.

- [ ] **Step 5: Commit** `show-plan.ts` and its test: "The cover's second ending: the crowd answers the count (Regulars)".

---

### Task 4: The player: cues, quiet level, words, the slip; wiring the show

**Files:**
- Modify:
  - `packages/web/src/show-sound.ts` (`play(id, gain?)`);
  - `packages/web/src/show-play.ts` (cues, words, slip);
  - `packages/web/src/main.ts` (`matchShowOf`: `thin`, the slip's names and edition);
  - `packages/web/src/page.html` (slip styles).
- Test: `packages/web/test/show-play.test.ts`, `packages/web/test/show-sound.test.ts`, `packages/web/test-browser/smoke.cjs` (checks 267 and 268).

**Interfaces:**
- Consumes: `Cue`, `SlipMark`, `ShowFrame.words`, `ShowBout.slip` and `THIN_GAIN` (Task 3); `slipStanding` (Task 2).
- Produces:
  - `Mixer.play(id: string, gain?: number): void`. The default gain is 1, and it multiplies the shots' gain.
  - `PlayOpts.slipHead?: { promotion: string; edition: string }`.
  - The slip's DOM: `#ms-slip` with `[data-fall="1|2|3"]` cells on rows `[data-who="<id>"]`, `#ms-slip-standing`, and an `aria-live="polite"` region `#ms-slip-live`.
  - A test hook: when `Array.isArray(globalThis.__soundLog)`, every `Mixer.play` pushes `{ id, gain }` before playing, and nothing else does.

**Behaviour:**
- Each frame's `cues` are scheduled with the player's existing `later` (cleared by `clearTimers` on Next bout, skip and end). Each plays with `gain = quiet ? THIN_GAIN : 1`.
- `words`, when present, are written to the existing live region as the frame is drawn.
- A falls bout shows `#ms-slip` at its `bout` beat:
  - the heading with `slipHead.promotion` and `slipHead.edition`;
  - "Best two falls in three";
  - columns "1st", "2nd" and "3rd";
  - the two billed names, as live text.
- A `mark` draws a check in its cell at `mark.at` (with a `pencil-tick` cue from the plan), updates `#ms-slip-standing` with `slipStanding(order, m, n)`, and announces "First fall: <Name>." / "Second fall: …" / "Deciding fall: …".
- A fall-3 mark the plan couldn't place lands at the `result` beat. A `time` slip writes "Time" in the 3rd column at the result.
- The slip is removed at the next bout's `bout` beat and at the end.
- The slip's look follows `art/regulars/graphics/fall-slip.svg`: paper stock, navy rules, a red label line, a pencil grey check. It is drawn as HTML/SVG in the dialog, not painted. It may cover no wrestler's face; the corner is the builder's choice, checked at 390 and 1280 px.

- [ ] **Step 1: Write the failing tests**
  - In `show-play.test.ts` (fake `schedule`/`cancel` and a recording mixer):
    - "plays each cue at its time with the thin level": `play` is called with `('hush', 0.5)` at t = 0 of the hush frame, and with `('count-2', 1)`.
    - "Next bout cancels the cover's later cues": press next 100 ms into the reaction frame. Assert that `groan`, `pop`, `bell-finish` and `pencil-tick` never play.
    - "announces a frame's words".
    - "the slip marks a fall at its time and reads the standing": `#ms-slip [data-who=idB] [data-fall="1"]` gains a check, `#ms-slip-standing` is "The Weasel leads", and the live region says "First fall: The Weasel.".
    - "the slip leaves at the next bout's bell".
  - In `show-sound.test.ts`: "play(id, gain) multiplies the shots' gain"; "the sound log records when the test array exists".
  - In `smoke.cjs`, **check 267** (`toShowRun`, a sellout main event with a near fall, face against heel; seed a save if one is needed):
    - with `globalThis.__soundLog = []`, the show plays `crowd-hush` then a reaction, as the canvas frame order shows (expose `data-frame` on the canvas);
    - the sound log holds `count-2` or `count`, then `groan` or `pop`;
    - in a thin-house variant, the image requests for the new frames are the `-thin` files.
  - **Check 268** (a falls main event): `#ms-slip` appears, its marks reach the score, it stays through the closing picture, and it is gone at the next bout's line. No page errors.

- [ ] **Step 2: Run and see them fail**
  - `npx vitest run packages/web/test/show-play.test.ts packages/web/test/show-sound.test.ts`. Expected: FAIL.
  - `bash $S/runchecks.sh <web dir> <smoke> 267,268 <log>`. Expected: FAIL.

- [ ] **Step 3: Implement** the mixer gain, the player's cues, words and slip, and the main wiring:
  - `thin: state === 'light'`;
  - `slipHead`: the promotion's name, and an edition line of the night's weekday and year in the calendar's words, e.g. "SATURDAY • 1952".

- [ ] **Step 4: Run**
  - `npx vitest run packages/web/test`;
  - `npx tsc --noEmit -p packages/web`;
  - rebuild with `npx tsx build.ts`;
  - checks 267 and 268, plus the existing match-show checks (the 23x–242 show checks; find them by `toShowRun`).

  Expected: all pass.

- [ ] **Step 5: Commit** the five files and the tests: "The match show plays the crowd's cues, the thin level and the falls slip".

---

### Task 5: The tall title painting

**Files:**
- Modify:
  - `packages/web/src/art.ts` (`titleArtSvg(variant?: 'strip' | 'tall')`);
  - `packages/web/src/main.ts` (`titleScreen` picks the variant; a `matchMedia` listener re-renders on change);
  - `packages/web/src/page.html` (tall layout styles).
- Test: `packages/web/test/scenes.test.ts` (or the art test that covers `titleArtSvg`), `smoke.cjs` **check 269**.

**Interfaces:**
- Produces:
  - `export const TALL_TITLE_QUERY = '(orientation: landscape) and (max-aspect-ratio: 9/5) and (min-width: 641px)'`;
  - `titleArtSvg('tall')`, which returns an `<svg class="title-art painted tall" viewBox="0 0 680 510" preserveAspectRatio="xMinYMid slice">` over the `title-tall` scene.

**Behaviour:**
- When the query matches, the title shows the tall painting.
- The painting box is no taller than the viewport. It is covered with slice, left-aligned, at a 53% vertical anchor. Because SVG's `YMid` is 50%, apply the 3% with a viewBox `y` offset.
- The cover column sits on the right 42%, as on the strip.
- Otherwise the strip shows, unchanged.
- Portrait phones keep the stacked treatment.
- The query is read at render. A `change` listener on `matchMedia(TALL_TITLE_QUERY)` re-renders only when the screen is `'title'`.

- [ ] **Step 1: Write the failing tests**
  - Unit: "`titleArtSvg('tall')` draws the title-tall scene in a 680 × 510 box, `titleArtSvg()` is the strip unchanged". Assert the viewBox strings and the scene href id.
  - **Check 269:** at 1024×768 and 1280×720, `.title-art.tall` is present and `.title-art:not(.tall)` is absent. At 1600×600, the opposite. At 390×844, there is no `.tall` and the layout is today's. Resizing from 1600×600 to 1024×768 swaps to `.tall` with exactly one `.title-art` in the DOM. At 1024×768, the menu's first button lies inside the painting's right 42% and is fully visible. No page errors.

- [ ] **Step 2: Run and see them fail.** Expected: FAIL (no `tall` variant).

- [ ] **Step 3: Implement** the variant, the styles and the listener.

- [ ] **Step 4: Run** the unit tests, the build and check 269, plus the existing title checks (`grep -n "title-art" test-browser/smoke.cjs`). Expected: PASS.

- [ ] **Step 5: Commit**: "The tall title painting on 4:3 to 16:9 screens (BACKLOG 92)".

---

### Task 6: The couple at home

**Files:**
- Create: `packages/web/src/parlor.ts`
- Modify:
  - `packages/web/src/main.ts` (the results' station line, `tvRundown`'s caller at ~14416);
  - `packages/web/src/page.html` (styles).
- Test: `packages/web/test/parlor.test.ts`, `smoke.cjs` **check 270**.

**Interfaces:**
- Consumes: `WeekReport.tv` (`station`, `slot?`, `episode.interview?.name`); the scene `tv-parlor` with its `window` (Task 1).
- Produces:
  - `export type ParlorWhy = 'first-broadcast' | 'first-interview'`.
  - `export function parlorFor(reports: readonly Pick<WeekReport, 'week' | 'tv'>[], week: number): { why: ParlorWhy; station: string; guest: string | null } | null`.
    - It returns `first-broadcast` when this week has an `episode` and no earlier report does.
    - Otherwise it returns `first-interview` when this week's episode has an `interview` and no earlier report has an interview in the same slot (`tv.slot ?? ''`).
    - Otherwise null.
    - `guest` is the interviewee's billed name, or null.
  - `export function parlorSvg(o: { scene: SceneEntry; station: string; portrait: string | null }): string`. This is the scene with the receiver overlay from `art/regulars/graphics/receiver.svg`: its `tube` clip path, phosphor and raster, at 1920×1152 scaled to the scene's units.
    - With a portrait, the `guest` image (a data URI or the page's own portrait href, never remote) fills the tube with `xMidYMid slice`.
    - Without one, the station group shows `station` as its one line of call letters. The "6" and "HARBOR CITY" lines are dropped, because the report carries neither.

**Behaviour:**
- **Placement:** in the results, immediately before the station line (`#<prefix>-tv-line`). It is a `figure#<prefix>-parlor` holding the SVG and a `figcaption`: "<Name> on <station>" with a guest, or "<station>" without one.
- **The guest:** the interviewee's ID is resolved by exact billed-name match among the world's wrestlers; a missing or ambiguous match means no portrait.
- **Accessible name:** "At home, a couple watch <station> on the set: <Name>." or "… : the station's card."
- **Size:** the figure plus the station line fit within 844 px at 390 wide.

- [ ] **Step 1: Write the failing tests** (`parlor.test.ts`):
  - first broadcast → `first-broadcast`;
  - the second broadcast with no interview → null;
  - the first interview in slot "Saturday 6:30" after broadcasts without one → `first-interview` with the guest's name;
  - a second interview in the same slot → null;
  - the first interview in a new slot → `first-interview`;
  - a week without tv → null.
  - `parlorSvg`: it holds the clip path id, the station text when the portrait is null, and an `<image>` with the given href when it isn't. It holds no `http` URL, and no "live", "recorded" or "episode".
  - **Check 270** (Channel 6's first broadcast week, from the existing TV checks' setup):
    - `#…-parlor` is visible before the tv-line, its caption is right, and the figure plus the line fit in one 390×844 screen;
    - on the next broadcast week without a new interview there is no parlor.

- [ ] **Step 2: Run and see them fail.** Expected: FAIL (the module is missing).

- [ ] **Step 3: Implement** `parlor.ts`, the results wiring and the styles.

- [ ] **Step 4: Run** the unit tests, `era-words.test.ts`, the build, check 270 and the existing TV result checks. Expected: PASS.

- [ ] **Step 5: Commit**: "The couple at home on a first broadcast or a new slot's first interview".

---

### Task 7: The turnstile and the wire desk

**Files:**
- Modify: `packages/web/src/main.ts` (a `uiSound(id)` helper beside `showMixer`; the Show File tally; the Inbox open path).
- Test: `smoke.cjs` **check 271**.

**Interfaces:**
- Consumes: `soundOn()`, `makeMixer` and the existing `showAudio` (`main.ts` ~5991).
- Produces: `function uiSound(id: 'turnstile' | 'wire-desk'): void`.
  - It plays only when `soundOn()` is true and a user click has happened this page life. A `clicked` flag is set by a capture-phase `pointerdown`/`keydown` listener on the document.
  - It reuses `showAudio`'s context when one exists, or creates it on that click.
  - It never throws.

**Behaviour:**
- **Turnstile:** once per week's Show File, the first time `#sf-tally` renders for that week in this page life (a `Set<number>` of weeks).
- **Wire desk:** once each time a click handler sets `inboxOpen` to a letter that renders as a telegram. That covers the Inbox pick (main.ts ~7295) and the jump-to-letter route (~4046) when a click caused it. It doesn't play for the telegram already on top when the Inbox opens (~7291), or on re-renders.

- [ ] **Step 1: Write the failing test.** **Check 271**, with `__soundLog = []`:
  - after Run with Sound on, opening the week's Show File logs `turnstile` once, and reopening logs nothing more;
  - clicking a telegram in the Inbox logs `wire-desk` once;
  - opening the Inbox with a telegram on top logs nothing;
  - with `payoff-sound` = `off`, nothing is logged.

- [ ] **Step 2: Run and see it fail.** Expected: FAIL, with no `turnstile` in the log.

- [ ] **Step 3: Implement** `uiSound` and the two calls.

- [ ] **Step 4: Run** check 271, the Inbox checks and the Show File checks (find them with `grep -n "sf-tally\|wire-top" test-browser/smoke.cjs`). Expected: PASS.

- [ ] **Step 5: Commit**: "The turnstile on the box office and the wire desk on a telegram, under the Sound switch".

---

### Task 8: Docs, the full suite, review, merge and publish

**Files:**
- Modify:
  - `docs/DECISIONS.md` (D235: The Regulars, with the owner's answers and the README as direction);
  - the implementation log (I356);
  - `docs/BACKLOG.md` (92 done; the "What to paint next" list as a new item, with the alternates noted).

- [ ] **Step 1:** Write D235, I356 and the BACKLOG entries.
- [ ] **Step 2:** Run `pnpm -s check` at the root. Expected: exit 0, after removing any `zz-*` shard files.
- [ ] **Step 3:** Run the full browser suite against the built page (three shards, as for Version 222). Expected: every check ok. A failure goes through systematic debugging, and old checks are migrated only with a ledger ruling.
- [ ] **Step 4:** The whole-branch review (the executing skill's final review), then its single fix pass.
- [ ] **Step 5:** Merge `the-regulars` into main (tree check), publish `dist/payoff.html` to https://claude.ai/artifact/KPKjPcxMHdncsVmhiM6Mbw with the label "Version 223", and send a ping.

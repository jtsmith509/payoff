# Painted Portraits Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Every face in the game becomes a painted portrait, packed into the one game file, fixed per person for the life of a game, with today's drawn face as the fallback.

**Architecture:** A separate command turns the masters into small committed WebPs; the build packs them as data URLs into one JSON block in the page. A pure page module (`portraits.ts`) decides who gets which image from the world alone. `art.ts` draws an SVG `<image>` inside `portraitSvg` and `inkPortraitSvg` when a painted portrait exists, so every existing caller changes at once.

**Tech Stack:** TypeScript, esbuild single-file build (`packages/web/build.ts`), `sharp` (dev only), vitest, the Playwright browser suite (`packages/web/test-browser/smoke.cjs`).

**Spec:** `docs/superpowers/specs/2026-12-12-portraits-design.md` (approved 2026-12-12; sections 2 and 3 revised in planning, see its notes). Art contract: `docs/art/PORTRAIT-BRIEF.md`.

## Global Constraints

- One file: images only as `data:` URLs (site policy `img-src data:`); no `blob:`, no separate files.
- Derivatives: `head` 144 × 144 WebP q80 from the square side 60% of the bust's width, centred at 50% across and 43% down (or the entry's `"crop": [x, y, side]` fractions); `bust` 300 × 400 WebP q80 from the whole bust. Poses are not packed.
- Budget: the packed portrait JSON ≤ 3.5 MiB (3,670,016 bytes); `dist/payoff.html` ≤ 6 MiB (6,291,456 bytes).
- No engine change, no save change, no change to the Worker, the site headers or the publish steps.
- Faces never change because someone arrives or leaves, or on a save and reload; men never get women's portraits or the reverse; masked never swaps with unmasked.
- Nothing merges to main or publishes until the art set is complete: 18 named, 78 pool, 4 staff (Task 7).
- Repo rules: stage files by name (never `git add packages/web` wholesale); no `zz-*` files left in `packages/web/test-browser`; don't rebuild while a browser suite runs from that dist; every commit ends with the two attribution lines (`Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` and the `Claude-Session:` line).

## Review Focus

1. A page built with no portrait data at all (fresh clone before `pnpm art:portraits`, or a parse failure): every face draws as today, no errors. Pinned in Task 2 (empty block) and Task 4 (no source).
2. A random territory whose roster has wrestlers in a cell the pool lacks (a masked woman, a giant woman): drawn face, never a wrong-division image. Pinned in Task 3.
3. The sandbox on seed 2, where C0004 is billed "Brick Tolliver" and C0026 is someone else: the name and mask guards decide. Pinned in Task 3.
4. Two copies of the same painted face on one screen (pair faces, banner and roster): unique filter and clip ids, both render. Pinned in Task 4.
5. An old save from before this change loads and shows painted faces, with no migration. Pinned in Task 5 (check 169 loads the `road-0.63.0` fixture).

---

### Task 1: Derivatives from the masters

**Files:**
- Modify: `packages/web/package.json` (devDependency `sharp`, script `"art": "tsx art/derive.ts"`), root `package.json` (script `"art:portraits": "pnpm --filter @payoff/web art"`), `pnpm-lock.yaml`
- Create: `packages/web/art/derive.ts`, `packages/web/art/portraits/derived/*` (generated, committed)
- Test: `packages/web/test/portrait-art.test.ts`

**Interfaces:**
- Produces: `derived/index.json` of shape `{ version: 1, named: [{ key, name, head, bust }], pool: [{ key, division, build, age, masked, skin, hair, facial, head, bust }], staff: [{ key, role, age, skin, hair, facial, head, bust }] }`, where `key` is the master's basename without `.webp` and `head`/`bust` are file names inside `derived/` (`<key>.head.webp`, `<key>.bust.webp`). A missing `staff` array in the manifest is read as empty.
- Produces: `export function headBox(w: number, h: number, crop?: readonly [number, number, number]): { left: number; top: number; size: number }` in `derive.ts` (integer pixel box, clamped inside the image; `crop` is the square's centre as fractions of the width and height and its side as a fraction of the width; values round half up, so `left = round(cx − size / 2)`).

- [ ] **Step 1: Bring the art in.** `git merge origin/portraits-art` into `portraits` (art batches so far; message file, not `-F -`).
- [ ] **Step 2: Write the failing tests** in `portrait-art.test.ts`:
  - `headBox(768, 1024)` equals `{ left: 154, top: 210, size: 461 }`; `headBox(768, 1024, [0.5, 0.4, 0.5])` equals `{ left: 192, top: 218, size: 384 }`.
  - For every manifest entry (named, pool, staff) `derived/index.json` has an entry with the same key and traits, and `sharp(head).metadata()` is 144 × 144 webp, `bust` 300 × 400 webp.
  - No file in `derived/` is missing from the index, and none in the index is missing from disk.
- [ ] **Step 3: Run** `pnpm vitest run packages/web/test/portrait-art.test.ts`. Expected: FAIL (`derive.ts` missing).
- [ ] **Step 4: Implement `derive.ts`**: read `art/portraits/manifest.json`, write each head (extract `headBox`, resize 144, webp q80) and bust (resize 300 × 400, webp q80), write `index.json` sorted by key, delete stale files in `derived/`. Install `sharp` with `pnpm --filter @payoff/web add -D sharp`. Run `pnpm art:portraits`.
- [ ] **Step 5: Run the test.** Expected: PASS. Then `pnpm typecheck && pnpm lint`. Expected: clean.
- [ ] **Step 6: Commit** the scripts, lockfile, test and `derived/` by path.

### Task 2: Packing and the size budget

**Files:**
- Create: `packages/web/art/pack.ts`
- Modify: `packages/web/build.ts`
- Test: `packages/web/test/portrait-art.test.ts`

**Interfaces:**
- Consumes: `derived/index.json` (Task 1).
- Produces: `export function packPortraits(derivedDir: string): string`, a JSON string of the index with every `head`/`bust` replaced by `data:image/webp;base64,…`, and `{ version: 1, named: [], pool: [], staff: [] }` when `index.json` is absent. The page carries it as `<script type="application/json" id="portrait-data">…</script>` right after the font licences.
- Produces: `export const PORTRAIT_BUDGET = 3_670_016` and `export const PAGE_BUDGET = 6_291_456` (bytes).

- [ ] **Step 1: Write the failing tests:** `packPortraits(dir).length <= PORTRAIT_BUDGET`; every `head`/`bust` in the parsed result starts with `data:image/webp;base64,`; on an empty temp dir the result parses to the empty shape; the string contains no `</`.
- [ ] **Step 2: Run.** Expected: FAIL (`pack.ts` missing).
- [ ] **Step 3: Implement** `pack.ts`; in `build.ts` append the block and throw `page is <n> bytes, over the 6 MiB budget` when the page exceeds `PAGE_BUDGET`.
- [ ] **Step 4: Run** the test, then `pnpm build:web`. Expected: PASS; the build log's size is about 2 MB plus the packed data, and `grep -c 'id="portrait-data"' packages/web/dist/payoff.html` prints 1.
- [ ] **Step 5: Commit.**

### Task 3: Who gets which portrait

**Files:**
- Create: `packages/web/src/portraits.ts`
- Test: `packages/web/test/portraits.test.ts`

**Interfaces:**
- Consumes: from `@payoff/engine`: `World`, `billedWeight(seed, character, false)`, `sizeLabel`, `isMaskedRingName`; from `./art`: `portraitParts`, `seeded`.
- Produces (types): `NamedEntry { key; name; head; bust }`, `PoolEntry { key; division: 'men' | 'women'; build: 'light' | 'heavy' | 'giant' | 'lean' | 'strong'; age: 'u30' | '30s' | '37p' | 'any'; masked: boolean; skin; hair; facial; head; bust }`, `StaffEntry { key; role: 'booker'; age: '35p' | '50p'; skin; hair; facial; head; bust }`, `PortraitData { version: 1; named; pool; staff }`, `EMPTY_PORTRAITS`, `PortraitPick = { kind: 'named' | 'pool' | 'staff'; key: string } | { kind: 'drawn' }`.
- Produces (functions): `readPortraitData(doc: Document | null): PortraitData` (parses `#portrait-data`; missing or invalid gives `EMPTY_PORTRAITS`); `assignPortraits(world: World, data: PortraitData): ReadonlyMap<string, PortraitPick>` (cached in a `WeakMap` per world and data); `portraitFor(world, id, data): PortraitPick`; `paintedRef(world, id, data): PaintedRef | null`. This task also adds the type `export interface PaintedRef { key: string; head: string; bust: string }` to `art.ts` (art.ts never imports `portraits.ts`).

Fixed values:
- `NAMED_PORTRAITS` (all seed 2; `legal` is `world.characters[id].name`): C0002 Stan Colter → `stan-colter`; C0004 Lou Tolliver → `weasel`; C0005 Ed Easton → `ed-easton`; C0006 Sam Hale → `sunny-sam-hale`; C0007 Sam Kincaid → `phantom-terror`; C0008 Hal Logan → `lefty-logan`; C0009 Vic Oakes → `rocky-oakes`; C0010 Abe Slade → `abe-slade`; C0011 Sam Calder → `steady-sam-calder`; C0012 Otto Rourke → `otto-rourke`; C0013 Sid Tully → `sid-tully`; C0014 Pat Conley → `sailor-pat-conley`; C0015 Curt Stroud → `midnight-condor`; C0016 Earl Radford → `flash-radford`; C0017 Gil Boyle → `red-gil-boyle`; C0026 and C0032 Cliff Calder → `cliff-calder`; C0033 Vern Graves → `vern-graves`; C0037 Frank Kruger → `professor-kruger`. A named match also needs the billed name's mask (`isMaskedRingName`) to equal the key's (`phantom-terror` and `midnight-condor` are masked, the rest not); otherwise the person is matched from the pool. The named key must also be present in `data.named`, else `drawn`.
- Traits: seed `world.identity.seed`; division `character.division ?? 'men'`; masked from the ring name (`wrestler.ringName ?? character.name`); men's build `sizeLabel(billedWeight(seed, ch, false))` → `light` / `heavy` / `giant`; women's build `lean` under `WOMEN_LEAN_BELOW_LB = 140`, else `strong`; age at week `max(0, birthWeek + 22 × 52)`, giving `u30` (< 30), `30s` (30–36), `37p` (≥ 37), with women only `u30` / `30s`. Staff age at the same week: < 50 gives `35p`, else `50p`.
- Look hints from `portraitParts(id)`: skin `#f3d5b9` and `#e9bd94` → light, `#d9a274` → medium, `#c4885a` → tan, `#a56b43` → brown, `#7b4b2c` and `#5c3720` → dark; hair is the same word (men, unmasked only; otherwise no hint); facial `mustache`/`handlebar` → moustache, `beard`/`goatee` → beard, `sideburns`, `none`.
- The walk and the scoring: spec section 2, as revised (sets widen age, then build; score 10 × uses + look mismatches; ties to the oldest last use, then `seeded(\`pool:${seed}:${id}:${key}\`)()`). The walk covers `world.characters` and `world.pastProspects` (their `character` and `wrestler`) in numeric id order, skipping `source === 'staff'`, the named, and anyone with no wrestler record. The booker is `world.promotion?.staff.booker.id`: named, else the staff entry with his age band (ties by the same hash), else `drawn`.

- [ ] **Step 1: Write the failing tests** with a synthetic `PortraitData` (head/bust strings `h:<key>`/`b:<key>`; pool cells sized as the brief's table; four staff):
  - `named on territory 2`: for each scenario in `SCENARIOS`, `start(2, C).world`: every `NAMED_PORTRAITS` id present with its legal name picks its key; the sandbox's C0026 (Stan Varga) does not get `cliff-calder`.
  - `faces hold when people come and go`: tick a Road to December world (`tick(w, { constants: C, hooks: DEFAULT_HOOKS })`) until `pastProspects` grows and a prospect has arrived; every id picked before has the same pick after; the same holds after `JSON.parse(JSON.stringify(world))`.
  - `never across division or mask`: over 50 `SANDBOX.start(seed, C)` worlds (seeds 100–149), every pool pick's entry matches the person's division and mask; a world with no women's entries gives every woman `drawn`.
  - `use counts stay even`: on those 50 worlds at the start and on 10 of them ticked 52 weeks (per-test timeout 300_000), within each set the times each image is given differ by at most one.
  - `the booker`: Road on seed 2 picks `stan-colter`; seed 7 (Ralph Slade, 39) picks a `35p` staff key; with no staff entries, `drawn`.
  - `no data`: `readPortraitData(null)` is `EMPTY_PORTRAITS`, and every pick is `drawn`.
- [ ] **Step 2: Run** `pnpm vitest run packages/web/test/portraits.test.ts`. Expected: FAIL (module missing).
- [ ] **Step 3: Implement `portraits.ts`.**
- [ ] **Step 4: Run.** Expected: PASS; then `pnpm typecheck && pnpm lint` clean.
- [ ] **Step 5: Commit.**

### Task 4: Drawing the painted portrait

**Files:**
- Modify: `packages/web/src/art.ts`
- Test: `packages/web/test/art.test.ts`

**Interfaces:**
- Consumes: `PaintedRef` (added in Task 3).
- Produces: `export function setPaintedSource(fn: ((id: string) => PaintedRef | null) | null): void`.
- `portraitSvg(id, size, o, label)` with a painted ref returns `<svg class="pt-svg" data-portrait="<key>" viewBox="0 0 64 64" width height>` with its label or `aria-hidden` as today: the side's background, an `<image>` (head when `size <= 72`, else bust with `preserveAspectRatio="xMidYMin slice"`) clipped to the same rounded frame as the drawing, and a ring in `var(--side-face)`/`var(--side-heel)` of stroke width `128 / size`. Banners and clippings, which re-wrap `portraitSvg`'s inner markup, need no change.
- `inkPortraitSvg(id, size, o, dark, light)` with a painted ref keeps its opening `<svg class="ink-portrait"` (callers replace it), uses `viewBox="0 0 64 64"`, the same filter, and the image chosen by the same size rule, with `data-portrait` set.

- [ ] **Step 1: Write the failing tests** in `art.test.ts`: with `setPaintedSource(() => ({ key: 'weasel', head: 'data:h', bust: 'data:b' }))`, `portraitSvg('C0004', 28)` contains `data-portrait="weasel"` and `href="data:h"`, and `portraitSvg('C0004', 128)` uses `data:b`; `inkPortraitSvg('C0004', 112, {}, '#000000', '#ffffff')` starts with `<svg class="ink-portrait"` and uses `data:b`; two calls give different filter and clip ids; with `setPaintedSource(null)` both return today's drawing (no `<image`). Reset the source after each test.
- [ ] **Step 2: Run** `pnpm vitest run packages/web/test/art.test.ts`. Expected: the new tests FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run.** Expected: PASS, and the rest of `packages/web` tests still pass (`pnpm vitest run packages/web`).
- [ ] **Step 5: Commit.**

### Task 5: The page uses them, and the booker shows his face

**Files:**
- Modify: `packages/web/src/main.ts`, `packages/web/src/page.html` (styles), `packages/web/test-browser/smoke.cjs`

**Interfaces:**
- Consumes: `readPortraitData`, `paintedRef` (Task 3); `setPaintedSource` (Task 4).
- Produces: `function bookerFace(): HTMLElement | null` in `main.ts`: the booker's portrait (`raw(portraitSvg(id, 48, …), 'advice-face')`) when `paintedRef` gives one, else `null`.

- [ ] **Step 1: Write the failing browser check 169** in `smoke.cjs`: a new Road to December game, and separately the `test/fixtures/road-0.63.0.json` save loaded through the existing load path. In each: the roster's `.pt svg[data-portrait]` count is at least 10; `#intro-booker .advice-face svg[data-portrait="stan-colter"]` exists; the Weasel's wrestler file has `.tp-face svg[data-portrait="weasel"]`; when `#portrait-data` has pool entries, no roster face lacks `data-portrait`; every distinct `<image>` `href` on the page decodes (`new Image()`, `decode()` resolves); no console errors; at 390 px the page doesn't scroll sideways. Extend check 36: each `.sf-face` and the banner's faces carry `data-portrait` when the person is in the named set.
- [ ] **Step 2: Run** `pnpm build:web` and then only checks 36 and 169 (the scratchpad's subset runner). Expected: FAIL (no painted faces yet).
- [ ] **Step 3: Implement**: at start-up `setPaintedSource((id) => game ? paintedRef(game.world, id, data()) : null)`, with `data()` reading `readPortraitData(document)` once; put `bookerFace()` first in each of the 7 `blockquote.advice`; style `.advice-face` (float left, 48 px, round frame, margin) and `.pt-svg` image (no layout shift). Leave `ringshot.ts` (arena crowds) drawn.
- [ ] **Step 4: Rebuild and run** checks 36 and 169. Expected: PASS. Then the whole browser suite in its three shards. Expected: all pass. Update any check that counted drawn-portrait internals, and ledger each change.
- [ ] **Step 5: Commit.**

### Task 6: Docs, full verification, review

**Files:**
- Modify: `BACKLOG.md` (item 76: portraits built, scenes next), `DECISIONS.md` (next D-number: painted portraits inside the game file, the matching rule, the release gate), docs that `pnpm check:docs` regenerates.

- [ ] **Step 1:** Write the docs entries.
- [ ] **Step 2: Run** `pnpm check`. Expected: typecheck, lint, all tests and docs pass.
- [ ] **Step 3:** Final whole-branch review (the execution skill's reviewer), then fixes.
- [ ] **Step 4: Commit and push** `portraits`. Don't merge: Task 7 waits for the art.

### Task 7: Release, when the art is complete

- [ ] **Step 1:** Wait until `origin/portraits-art`'s manifest has 18 named, 78 pool and 4 staff entries, each contact sheet reviewed.
- [ ] **Step 2:** Merge `portraits-art`, run `pnpm art:portraits`, commit `derived/`. Expected: the Task 1 and 2 tests pass; the build is under budget.
- [ ] **Step 3:** Full browser suite plus `pnpm check`. Expected: all pass.
- [ ] **Step 4:** Screenshots for the owner at 1100 and 390 px (roster, a wrestler file, the Show File, a Courier clipping, Stan's note), sent with the file tool.
- [ ] **Step 5:** Merge `portraits` into main, push, publish to the artifact, and tell the owner.

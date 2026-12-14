# Painted Finishes Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A big night's results show the approved painted finish, composited from the real wrestlers, loaded as separate files, with today's pixel ring shot as the fallback.

**Architecture:** A build-time derive script turns the masters into trimmed, packed, content-hashed WebP files plus a small index; the index ships inside the page, the files beside it. A pure planner decides from a ring moment and the index either the files and draw steps or the reason to fall back; a compositor draws the plan onto two canvases (moment, result); `ringScene` loads, waits up to 4 s, and plays painted or pixel.

**Tech Stack:** TypeScript, canvas 2D, sharp (derive only, as `art/derive-scenes.ts`), vitest, Playwright smoke checks, Cloudflare Worker static assets.

**Spec:** `docs/superpowers/specs/2026-12-13-painted-finishes-design.md` (approved by the owner 2026-12-13, "Yes, that's good."). Art brief: `docs/art/FINISH-BRIEF.md`.

## Global Constraints

- Copies at **720 × 432** from the 1920 × 1152 masters; WebP quality 80 for bases and ink layers, 70 for grey layers (`-skin`, `-trunks`, `-over-skin`, `-over-trunks`).
- Alpha layers trimmed to their painted box, offset recorded; packed one file per painting's shared layers, one each for `-thin` and `-cage` when present, one per figure-build, one per head.
- File names carry a content hash: `<part>.<8 hex>.webp`.
- The page stays under its 6 MiB budget (`PAGE_BUDGET` in `build.ts`); only the index ships inside it.
- Published page total files ≤ 511 per version and ≤ 255 per publish.
- Folder: `/finishes/` on payoffwrestling.com hosts (any host ending `payoffwrestling.com`), `finishes/` relative elsewhere.
- Skin tint from the portrait's own swatch: a named head's `portraitParts(<cast id>).skin`, a pool head's painted category (Task 1a; `colours.json` overrides); a masked man's trunks from his painted mask colour (sampled); others' trunks from `lookOf(id).trunks`.
- Thin base for house `'light'`; full base for `'strong'` and `'sellout'`; cage layer only when `bout.stip === 'cage'`.
- Wait for the art up to **4 seconds** once the picture is in view; then pixel for this visit; never swap while in view.
- Reduced motion: the result painting only.
- Next free numbers at writing: browser check **188**, entry **I323**.
- Commits end with the session's Co-Authored-By and Claude-Session lines; stage named files only; never `git add packages/web` wholesale.

## Review Focus

1. A wrestler whose portrait is a pool image shared with someone of another build: the body is that wrestler's build, the head the shared image, the tint the image's colour — expect a consistent figure (Task 2 test `pool head on a giant`).
2. A substitute worked the bout (the bout's `ids` differ from the billed pair): the painted figures must be the ones `moment.ts` reports, not the billed names (Task 5 browser step uses `m.winner`/`m.loser`/`m.ids` only).
3. The player leaves the results before the art loads, then comes back: no stale canvas, no swap in view (Task 5 test `leave and return`).
4. A `same` painting (`slam-2`, `decisive-2` → `knee-2`): both kinds draw `knee-2`'s parts, fetched once (Task 2 test `same painting`).
5. The published page (relative `finishes/`) and a pinned `/b/<build>/` page whose hashed file is gone: pixel, no console error beyond one note (Task 5 test `missing file`).

---

### Task 1: Bring in the art and derive the copies

**Files:**
- Merge: `origin/finishes-art` into `finishes-wiring` (only `packages/web/art/finishes/**`).
- Create: `packages/web/art/derive-finishes.ts`, `packages/web/art/finishes/colours.json` (hand overrides, starts `{}`)
- Create (generated, committed): `packages/web/art/finishes/derived/*.webp`, `packages/web/art/finishes/derived/index.json`
- Modify: `packages/web/package.json` (script `"art:finishes": "tsx art/derive-finishes.ts"`)
- Test: `packages/web/test/finish-art.test.ts`

**Interfaces:**
- Produces `FinishIndex` (type exported from `packages/web/src/finishes.ts` in Task 2; the derive script writes JSON of this shape):

```ts
interface Rect { x: number; y: number; w: number; h: number }            // in the pack
interface Layer { file: string; src: Rect; at: [number, number] }        // `at`: top-left on the 720×432 canvas
interface FigureBuild { ink: Layer; skin?: Layer; trunks?: Layer; over?: Layer; overSkin?: Layer; overTrunks?: Layer;
  tone?: 'a' | 'b'; head: { chin: [number, number]; crown: [number, number]; rotate: number; shade: number; light: 'left' | 'right' } }
interface Painting { id: string; hit: number; order: ('a' | 'b' | 'ref')[]; base: Layer; thin?: Layer; react: Layer; ropes: Layer; cage?: Layer;
  ref: Layer; figures: { a: Partial<Record<Build, FigureBuild>>; b: Partial<Record<Build, FigureBuild>> } }
interface Head { file: string; src: Rect; chin: [number, number]; crown: [number, number]; skin: string; mask?: string }
interface FinishIndex { version: 1; size: [720, 432]; paintings: Record<string, Painting | { same: string; hit: number }>; heads: Record<string, Head> }
type Build = 'light' | 'heavy' | 'giant' | 'lean' | 'strong';
```

  Heads are keyed by portrait stem (`abe-slade`, `w-strong-u30-01`), the same key `portraits.ts` gives a pick.

- [ ] **Step 1: Merge the art.** `git merge --no-ff origin/finishes-art -m "Merge finishes-art: the approved finish paintings"`; confirm `git diff --stat HEAD~1` lists only `packages/web/art/finishes/`.
- [ ] **Step 2: Write the failing test** `test/finish-art.test.ts`:

```ts
const idx = JSON.parse(readFileSync('art/finishes/derived/index.json', 'utf8')) as FinishIndex;
test('every painting the brief names is in the index', () => {
  for (const k of ['belt','knee','slam','tap','stoppage','decisive','called_off']) for (const n of [1,2]) expect(idx.paintings[`${k}-${n}`]).toBeDefined();
  expect(idx.paintings['slam-2']).toEqual({ same: 'knee-2', hit: expect.any(Number) });
});
test('every layer file exists, its rect inside the pack, its placement inside the canvas', () => { /* walk every Layer and Head */ });
test('file names carry an 8-hex content hash', () => { /* every file matches /\.[0-9a-f]{8}\.webp$/ */ });
test('the six delivered heads have a skin colour; the masked Condor has a mask colour', () => {
  expect(Object.keys(idx.heads).sort()).toEqual(['abe-slade','ed-easton','flash-radford','midnight-condor','w-lean-u30-01','w-strong-u30-01']);
  for (const h of Object.values(idx.heads)) expect(h.skin).toMatch(/^#[0-9a-f]{6}$/);
  expect(idx.heads['midnight-condor']!.mask).toMatch(/^#[0-9a-f]{6}$/);
});
test('the folder stays under 9.5 MB and 400 files', () => { /* sum sizes of derived/*.webp */ });
```

- [ ] **Step 3: Run it.** `cd packages/web && pnpm -s vitest run test/finish-art.test.ts` — Expected: FAIL (no `derived/index.json`).
- [ ] **Step 4: Implement `deriveFinishes(root: string): Promise<{ files: number; bytes: number }>`** in `art/derive-finishes.ts`, following `derive-scenes.ts` (sharp, dynamic import, run-as-main block). Scale coordinates by 720/1920 = 0.375. Trim with `sharp(...).trim()` or the alpha bbox; pack a part's layers side by side in one row (height = tallest); hash = first 8 hex of sha256 of the packed bytes. Skin sample: the median colour of opaque pixels in the band 55–75 % of the way from crown to chin, middle 40 % of the width, of each head cutout; mask = the same band's median for a head whose `portraits.ts` pool/named entry is masked (`MASKED_NAMED` or pool `masked`). `colours.json` entries `{ "<stem>": { "skin": "#rrggbb", "mask"?: "#rrggbb" } }` override samples. Print each head's colours and the totals.
- [ ] **Step 5: Run** `pnpm art:finishes`, then the test. Expected: PASS; printed total ≈ 8–9 MB.
- [ ] **Step 6: Commit** `art/derive-finishes.ts`, `art/finishes/colours.json`, `art/finishes/derived/`, `package.json`, `test/finish-art.test.ts`.

### Task 2: The planner (pure)

**Files:**
- Create: `packages/web/src/finishes.ts`
- Test: `packages/web/test/finishes.test.ts`

**Interfaces:**
- Consumes: `FinishIndex` JSON (Task 1); `RingMoment` from `moment.ts`.
- Produces:

```ts
export interface Fighter { id: string; build: Build; head: string /* portrait stem */; trunks: string /* hex */ }
export interface FinishInput { kind: MomentKind; a: Fighter; b: Fighter; house: House; cage: boolean }
export type DrawStep =
  | { op: 'layer'; layer: Layer; fadeAt?: number }                 // react: fadeAt = hit (moment only)
  | { op: 'tint'; layer: Layer; colour: string }
  | { op: 'head'; head: Head; place: FigureBuild['head'] };
export interface PaintingPlan { id: string; steps: DrawStep[] }
export type FinishPlan = { ok: true; files: string[]; moment: PaintingPlan; result: PaintingPlan } | { ok: false; reason: string };
export function planFinish(input: FinishInput, index: FinishIndex): FinishPlan;
export function fightersOf(m: RingMoment, look: (id: string) => { build: Build; head: string | null; trunks: string }): { a: Fighter; b: Fighter } | null;
export function readFinishIndex(doc: { getElementById(id: string): { textContent: string | null } | null } | null): FinishIndex | null;
```

  Reasons, exact strings: `no head for <stem>`, `no thin house`, `no cage`, `mixed divisions`, `no painting <id>`, `no <figure> <build> in <id>`. A fighter with `head: null` (drawn face) makes `fightersOf` return null (the caller falls back with `no portrait`).

- [ ] **Step 1: Write the failing tests** in `test/finishes.test.ts`, on a small hand-built `FinishIndex` fixture (two paintings plus `same`), named:
  - `tap: giant over light draws base, react, figures in order, ropes` — `moment.steps.map(s => s.op)` starts `['layer','layer']`, ends `'layer'` (ropes); the head step for `a` uses `figures.a.giant.head`.
  - `skin tints take the head's colour; trunks the fighter's; a masked head's trunks the mask` — the `tint` step after `a`'s skin layer has `colour === index.heads[a.head].skin`.
  - `over layers take the tone wrestler's colours` — `tone: 'b'` over-skin tinted with `b`'s head skin.
  - `light house uses the thin base, or falls back` — with `thin`: base step's layer is `thin`; without: `{ ok: false, reason: 'no thin house' }`.
  - `cage match adds the cage last, or falls back` — `'no cage'` without.
  - `missing head falls back` — `'no head for nobody'`.
  - `mixed divisions fall back` — `light` vs `lean` → `'mixed divisions'`.
  - `same painting` — `kind: 'slam'` result plan has `id: 'knee-2'`; `files` has no duplicates.
  - `pool head on a giant` — the same head stem on two fighters of different builds: both drawn, each its own build's figure.
  - `called off puts ids[0] as a` — via `fightersOf` with `winner: null`.
- [ ] **Step 2: Run** `pnpm -s vitest run test/finishes.test.ts` — Expected: FAIL (module missing).
- [ ] **Step 3: Implement** `planFinish`, `fightersOf`, `readFinishIndex` (the last mirrors `readPortraitData`: `#finish-data`, null when absent or unreadable). Painting ids: `${kind}-1`, `${kind}-2`, resolving `same`. Men's builds `light|heavy|giant`, women's `lean|strong`.
- [ ] **Step 4: Run** the test — Expected: PASS.
- [ ] **Step 5: Commit** `src/finishes.ts`, `test/finishes.test.ts`.

### Task 1a: Skin from the portrait's own swatch, and Codex's compositing notes

Codex delivered item 6 (`ab3d76c` on `origin/finishes-art`: `art/finishes/COMPOSITE.md` and `composite.cpp`). It shows that the approved style frames and the men's sheets never estimated skin from the halftone. A named man's skin is his portrait's own swatch, and a pool head's is the colour it was painted in. This task replaces Task 1's sampled skin (the luminance ramp from 185ad35/9742a85) with that rule. The ledger rulings of 2026-12-14 are binding here.

**Files:**
- Merge: `origin/finishes-art` into `finishes-wiring` (brings only `packages/web/art/finishes/COMPOSITE.md` and `composite.cpp`)
- Modify: `packages/web/art/derive-finishes.ts`, `packages/web/art/finishes/derived/index.json` (regenerated; head files keep their hashes unless pixels change)
- Test: `packages/web/test/finish-art.test.ts`

**Interfaces:**
- Consumes: `portraitParts(id).skin` (`src/art.ts`); the named-portrait table and the pool manifest in `src/portraits.ts` (the head stem's cast id, or its pool entry's `skin` category).
- Produces: `Head.skin` as below; `Head.mask` unchanged (sampled from the cutout, as Task 1).

- [ ] **Step 1: Merge.** Run `git merge --no-ff origin/finishes-art -m "Merge finishes-art: Codex's compositing notes"`. Confirm that `git diff --stat HEAD^1 HEAD` lists only `packages/web/art/finishes/COMPOSITE.md` and `composite.cpp`.
- [ ] **Step 2: Write the failing tests** in `finish-art.test.ts`:
  - `a named head's skin is the portrait's own swatch`: for each named head (`abe-slade`, `ed-easton`, `flash-radford`, `midnight-condor`), `idx.heads[stem].skin === portraitParts(<its cast id>).skin` (lower-case hex). COMPOSITE.md's table gives the expected values: `flash-radford` `#e9bd94`, `ed-easton` `#f3d5b9`, `abe-slade` `#d9a274`, `midnight-condor` `#d9a274`.
  - `a pool head's skin is its painted category's swatch`: map the categories `light` → `#e9bd94`, `medium` → `#d9a274`, `tan` → `#c4885a`, `brown` → `#a56b43`, `dark` → `#7b4b2c`. Then `w-strong-u30-01` (brown) → `#a56b43`, and `w-lean-u30-01` (light) → `#e9bd94`.
  - `colours.json overrides the swatch`: a unit test of the pure colour-choosing function exported from `derive-finishes.ts` (`headColours(stem, sampled, overrides)` or similar). Given an override `{ skin: '#112233' }`, it returns `#112233`.
  - Keep the existing mask test: `midnight-condor` still has a sampled `mask`.
- [ ] **Step 3: Run** `cd packages/web && pnpm -s vitest run test/finish-art.test.ts` → Expected: FAIL on the skin tests.
- [ ] **Step 4: Implement.**
  - **The skin rule.** In `derive-finishes.ts`, a head's skin is chosen in this order: the `colours.json` override; else, for a named head, `portraitParts(castId).skin`; else, for a pool head, its pool entry's skin category mapped as above.
    - Remove `skinRamp` and the luminance sampling for skin. Masked heads use the same rule; there is no "mid ramp" stand-in.
  - **The mask colour** is sampled as before.
  - **The comment block** at the top of the file says where the colours come from, citing COMPOSITE.md.
  - **Printing.** The script prints each head's skin and its source (`override`, `portrait`, `pool:<category>`).
- [ ] **Step 5: Run** `pnpm art:finishes`, then the test → PASS; then `pnpm -s check` → exit 0.
- [ ] **Step 6: Commit** `art/derive-finishes.ts`, `art/finishes/derived/index.json` (and any changed derived files), `test/finish-art.test.ts`.

### Task 3: The compositor

**Amendment (2026-12-14, after Codex's item 6). This overrides Step 3's head shading where they differ.** The approved style frames and men's sheets were made with COMPOSITE.md's "Early" head recolour, so the compositor reproduces it.

- **The head recolour.** The head is recoloured per pixel from its sampled source `(R,G,B)` in cutout coordinates `(u, v)`, with cutout width `w`, ink `#142338` and stock `#F3EBDD`:
  - `t = sat((0.24R+0.66G+0.10B−29)/200)`
  - `face = t<0.7 ? mix(ink, skin, (t/0.7)^1.13) : mix(skin, stock, (t−0.7)/0.30)`
  - `z = sat((u/w−0.12)/0.86)`
  - `amount = shade·(0.24+0.76·z²(3−2z))`
  - `out = mix(q, ink, 0.65·amount)`
  - `q = face`, except a pixel with chroma > 45 (`max(R,G,B)−min(R,G,B)`, e.g. a mask or red hair), which keeps its source colour; the shading still applies.
  - When `light` is `'right'`, mirror `u` (`u → w−u`).
  - Alpha is kept.
- **What this replaces.** It replaces the black `source-atop` gradient. `shadeAlpha` becomes `shadeAmount(u, w, shade, light)`, returning `amount` above.
- **Not reproduced.** Condor's and the blonde roll's special cases. The owner judges the result at Task 6.
- **Tests.** Step 1 adds:
  - `headPixel: mid-grey becomes the skin, black the ink, white the stock` (t at 0.7 → the skin exactly; t 0 → ink; t 1 → stock, before shading at `shade` 0);
  - `headPixel keeps a saturated pixel's colour` (`[200,40,40]` → `[200,40,40]` at `shade` 0);
  - `shadeAmount is 0.24·shade at the lit edge and shade at the far edge` (`light: 'left'`, u 0 → 0.24·shade; u = w → shade).
- **Draw order** follows COMPOSITE.md (ledger ruling 2026-12-14): base; react right after base; per figure, in `order`, ink, skin, trunks, head, over, overSkin, overTrunks (the referee is ink only); ropes; cage last.


**Files:**
- Create: `packages/web/src/finish-draw.ts`
- Test: `packages/web/test/finish-draw.test.ts`

**Interfaces:**
- Consumes: `PaintingPlan`, `DrawStep`, `Head` (Task 2).
- Produces:

```ts
export function headTransform(cut: { chin: [number, number]; crown: [number, number] }, place: { chin: [number, number]; crown: [number, number]; rotate: number }):
  { scale: number; angle: number /* radians */; tx: number; ty: number };
export function tintPixels(grey: Uint8ClampedArray, colour: string): Uint8ClampedArray;   // RGBA in, RGBA out, alpha kept
export function shadeAlpha(x: number, width: number, shade: number, light: 'left' | 'right'): number; // 0–1 darkening at column x
export function drawPainting(ctx: CanvasRenderingContext2D, plan: PaintingPlan, images: ReadonlyMap<string, CanvasImageSource>, t: { react: number /* 0–1 */ }): void;
```

- [ ] **Step 1: Write the failing tests:**
  - `headTransform scales the cutout's chin–crown to the target's` — cut chin `[100,400]`, crown `[100,0]`; target chin `[300,300]`, crown `[300,100]`, rotate 0 → `scale` 0.5, `angle` 0, the cutout's chin maps to `[300,300]`.
  - `headTransform rotates about the chin` — rotate 90 → the crown lands at chin + (scaled length, 0) turned 90° (assert within 0.5 px).
  - `tintPixels: white becomes the colour, black stays black, alpha kept` — `[255,255,255,128]` with `#c08060` → `[192,128,96,128]`; `[0,0,0,255]` → `[0,0,0,255]`.
  - `shadeAlpha is 0 on the lit side and shade on the far side` — `light: 'left'`, x 0 → 0; x = width → `shade`.
- [ ] **Step 2: Run** `pnpm -s vitest run test/finish-draw.test.ts` — Expected: FAIL.
- [ ] **Step 3: Implement.** Tint = multiply each channel by the colour / 255 (white is the full colour), done once per layer on an offscreen canvas via `getImageData`/`putImageData`. A head: translate to the target chin, rotate, scale, draw the cutout with its chin at the origin, then a horizontal gradient of black at `shadeAlpha` with `globalCompositeOperation = 'source-atop'` on the head's own offscreen canvas. React layer drawn with `globalAlpha = t.react`.
- [ ] **Step 4: Run** — Expected: PASS.
- [ ] **Step 5: Commit** `src/finish-draw.ts`, `test/finish-draw.test.ts`.

### Task 4: Ship the files beside the page

**Files:**
- Modify: `packages/web/build.ts`, `packages/web/test-browser/smoke.cjs` (`serve()` only)

**Interfaces:**
- Consumes: `art/finishes/derived/` (Task 1).
- Produces: `<script type="application/json" id="finish-data">` in `dist/payoff.html`; `dist/site/finishes/*.webp`; `dist/finishes/*.webp` (for the published page); CSP `img-src data: 'self' blob:`; `_headers` block `/finishes/*` with `Cache-Control: public, max-age=31536000, immutable`.

- [ ] **Step 1:** In `build.ts`, embed `index.json` minified as `#finish-data` after `#portrait-data`; copy every derived `.webp` to `dist/site/finishes/` and `dist/finishes/` (clear both first); add the CSP and cache header; print the folder's total.
- [ ] **Step 2:** In `smoke.cjs` `serve()`, answer `GET /finishes/<name>` from `dist/site/finishes/` with `content-type: image/webp`, 404 otherwise; and honour a test hook `globalThis.__finishBlock` (`'block'` → 404, a number → delay that many ms) for check 188.
- [ ] **Step 3: Run** `cd packages/web && npx tsx build.ts` — Expected: `wrote dist/payoff.html (<6144 KB …)`, `dist/site/finishes/` has the derived count; then `node -e` grep that `dist/payoff.html` contains `id="finish-data"`.
- [ ] **Step 4: Commit** `build.ts`, `test-browser/smoke.cjs`.

### Task 5: The results show the painted finish

**Files:**
- Create: `packages/web/src/finish-load.ts`
- Modify: `packages/web/src/main.ts` (`ringScene`, the big card's lock and the booker's-card approval for the head prefetch), `packages/web/src/page.html` (`.ring-moment canvas` styles: same box as `.ring-shot`, crossfade)
- Test: `packages/web/test/finish-load.test.ts`, browser check 188 in `test-browser/smoke.cjs`

**Interfaces:**
- Consumes: `planFinish`, `fightersOf`, `readFinishIndex` (Task 2); `drawPainting` (Task 3); `#finish-data` and `/finishes/` (Task 4); `paintedRef`/`portraitFor`, `lookOf`, `portraitOpts`, `firstReveal`, `startWhenSeen`, `skipReveal` (existing).
- Produces:

```ts
export function finishBase(loc: { hostname: string }): string;               // '/finishes/' or 'finishes/'
export function loadImages(files: readonly string[], base: string): Promise<Map<string, HTMLImageElement>>; // memoized per file; rejects on any failure
export const WAIT_MS = 4000;
export function prefetch(files: readonly string[], base: string): void;     // fire-and-forget into the same memo
```

- [ ] **Step 1: Write the failing unit tests** in `test/finish-load.test.ts`: `finishBase` → `'/finishes/'` for `payoffwrestling.com`, `beta.payoffwrestling.com`, `www.payoffwrestling.com`; `'finishes/'` for `claude.ai`, `127.0.0.1`, `payoff.jtsmith509.workers.dev`. `loadImages` memo: a second call for the same file reuses the first promise (stub `Image` with a fake that resolves on `src` set).
- [ ] **Step 2: Run** — Expected: FAIL. **Step 3: Implement** `finish-load.ts`. **Step 4: Run** — Expected: PASS.
- [ ] **Step 5: Write browser check 188** (after check 187) using the check-140 path (sandbox year, play ahead, crowning card, clean finish) on territory where the main event's two wrestlers have delivered heads — if none of the six is in the draft, pick them in the draft (`#draft` pick buttons by name: Abe Slade, Flash Radford). Assert:
  - painted: `#ring-moment canvas.finish-paint` present and visible, `#ring-moment svg.ring-shot` absent, `data-art="painted"`, no page errors;
  - reload: still painted, the result canvas shown, the moment not replayed;
  - `__finishBlock = 'block'`, fresh page to the same results: `svg.ring-shot` shown, `data-art="pixel"`, no page errors;
  - `__finishBlock = 6000`: after the picture is in view, pixel by 4.5 s and still pixel at 7 s (no swap);
  - reduced motion (`page.emulateMedia({ reducedMotion: 'reduce' })`): only the result canvas;
  - `leave and return`: Continue before the art loads, open the results again from the Books: painted, no swap while in view.
- [ ] **Step 6: Run it RED** with the shard pattern (`wrapsub3.py … zz-188.cjs 188`), Expected: FAIL (`canvas.finish-paint` absent).
- [ ] **Step 7: Implement in `ringScene`:** read the index once (`readFinishIndex(document)`); build fighters from `m` with `look(id) = { build, head: paintedRef(...)?.key ?? null, trunks: lookOf(id, portraitOpts(id)).trunks }`; `planFinish({ kind: m.kind, a, b, house: m.house, cage: m.bout.stip === 'cage' }, index)`. If not ok: today's SVG, `data-art="pixel"`, `console.info('finish: ' + reason)`. If ok: start `loadImages`; render the 5:3 frame (`data-art="waiting"`) with two canvases; when seen (`startWhenSeen`), race the load against `WAIT_MS`; painted → draw moment and result, play (react fade at `hit`, cut to result after the pixel shot's current total length), `data-art="painted"`; timeout or failure → replace with the SVG, `data-art="pixel"`, and remember the key so this visit doesn't swap. A second visit (`!firstReveal`) draws the result only. Reduced motion draws the result only. On the big card's lock (`lock-bout` for the main bout) and the booker's-card approval, `prefetch` the two main-event heads.
- [ ] **Step 8: Run** check 188 and checks 140 and the ring-shot part of the belt check (search `#ring-moment` in `smoke.cjs`) — Expected: all `ok`. Update any of them that asserted the SVG when the painted finish now applies (they run on wrestlers without heads, so they should still see pixel — confirm, don't change, if so).
- [ ] **Step 9: Commit** `src/finish-load.ts`, `src/main.ts`, `src/page.html`, `test/finish-load.test.ts`, `test-browser/smoke.cjs`.

### Task 6: The owner's review sheet (gate)

**Files:**
- Create: `packages/web/scripts/finish-sheet.cjs` (not shipped)

- [ ] **Step 1:** Write a Playwright script that serves `dist/site`, opens the page, and for each pairing — Radford (`light`) over Slade (`giant`), Slade over Easton (`heavy`), Easton over Radford, `w-strong-u30-01` over `w-lean-u30-01` and back — and each painting id, composites with the game's own `planFinish` + `drawPainting` (exposed on `window.__finishSheet` only when the URL has `?sheet`), and writes `$S/finish-sheet/<pairing>.png` at 200 px and 480 px wide, plus a side-by-side with the matching cell of `sheets/men.jpg` / `women.jpg`.
- [ ] **Step 2: Run** it; look at every sheet; fix seams, head size, tint by adjusting the compositor or `colours.json`, re-run the unit tests.
- [ ] **Step 3:** Send the sheets to the owner and **stop until they approve** ("the owner reviews the game's own composites at both sizes before it ships"). Record their words in `DECISIONS.md` only after they say so.
- [ ] **Step 4: Commit** the script.

### Task 7: Docs, suite, review, ship

**Files:**
- Modify: `docs/DECISIONS.md` (I323), `docs/BACKLOG.md` (76 status), `docs/art/FINISH-BRIEF.md` (status line for the wiring)

- [ ] **Step 1:** Write I323 (the wiring: what shows when, the fallbacks, the files, the numbers) and update BACKLOG 76.
- [ ] **Step 2:** `pnpm -s check` at the root — Expected: exit 0. `pnpm -s vitest run` in `packages/web` — Expected: exit 0.
- [ ] **Step 3:** Full browser suite in three shards — Expected: `all browser checks passed` in each.
- [ ] **Step 4:** Final whole-branch review; fix Critical/Important findings test-first.
- [ ] **Step 5:** Merge to main; build; publish the page with its files: first publish `dist/payoff.html` with `files` mapping `finishes/<name>` → `dist/finishes/<name>` for up to 254 files, then a second publish with the rest; confirm the published page shows the painted finish on a prepared save. Ping the owner.

---

## Self-review notes

- Spec coverage: what the player sees → Task 5; skin from portrait, mask trunks → Tasks 1–2; derive, pack, hash, sizes → Task 1; index in page, files beside, CSP, cache, folder rule → Tasks 4–5; loading, prefetch, 4 s wait, no swap → Task 5; compositing and stacking → Tasks 2–3; matching the sheets and owner review → Task 6; tests (unit, build, browser 188) → Tasks 1–5; docs → Task 7; art still owed → already in the brief (items 4–6), no task.
- Pinned builds: they use the current folder; a missing hashed file rejects `loadImages` → pixel (Review Focus 5, check 188's block case covers the path).

# Painted portraits in the game (BACKLOG 76, portraits first): design

**Status:** design, 2026-12-12. Owner's direction: portraits first, Codex paints them, the images live inside the game
file. The art itself is specified in `docs/art/PORTRAIT-BRIEF.md` (the contract with Codex); this document is the
game side: how a wrestler gets a portrait, how the images get into the page, and where they show.

## Intent

Payoff's faces are flat geometric drawings built from parts chosen by each wrestler's id (`portraitSvg` in
`packages/web/src/art.ts`). Item 76 asks for one visual world, a 1950s sports program, and portraits first. Codex's
style frames (batch 1, branch `portraits-art`) set that look: posed publicity photos printed in navy halftone on
newsprint. This pass puts those images everywhere a face appears, keeps every wrestler's face fixed for the life of a
game, and keeps the game a single self-contained file.

**Success:** a new game on any territory shows painted faces for every wrestler and for the booker; the same wrestler
always has the same face; the named cast on territory 2 has its own portraits; nothing about saves, hosting or
publishing changes; the page stays under its size budget.

## Goals

1. Every face in the game is a painted portrait when one is available, at the right crop for its size.
2. The fixed cast of territory 2 (17 wrestlers and Stan Colter) gets its named portraits.
3. Every other wrestler, in any territory, gets the closest pool portrait by division, mask, build and age, fixed for
   the game, with as few repeats on one roster as the pool allows.
4. The booker's portrait sits beside the booker's words.
5. The images are packed into the one game file, with a size budget the tests enforce.

## Non-goals

- Replacing the pixel scenes (arena, road, marquee, buildings): the second cycle of item 76.
- New palette, type or layout tokens beyond what framing the images needs: later in item 76.
- Animating portraits, or changing a face when a wrestler turns heel or face (the side shows in the frame colour, as
  today).
- Ageing a face over a multi-year game.

## Anti-goals

- A wrestler's face changing because someone else joined, left or was signed.
- An unmasked wrestler shown in a mask, or the reverse; a man shown with a woman's portrait, or the reverse.
- A painted face beside an old drawn face for the same kind of wrestler on the same screen, in a published build.
- Any change to save data, the hosted site's security policy, the Worker, or the publish steps.

## Constraints

- One file: `dist/payoff.html` packs everything (fonts already go in as base64). The hosted site's policy allows images
  only as `data:` URLs (`img-src data:`), so no `blob:` URLs and no separate files.
- Portraits are drawn as strings (SVG and HTML strings in `art.ts` and `main.ts`), often inside larger SVGs (match
  banners, the Courier photo, the championship photo on the office wall).
- The engine stays untouched: everything here is page code and build code.
- Masters arrive at 768 × 1024 WebP (about 400 KB each); about 110 of them when the art is complete.

## Approaches considered

- **A. Inside the game file (chosen).** Small derivatives packed into the page as data URLs. Nothing about hosting,
  publishing or pinned builds changes; works offline. Cost: the page grows from about 2 MB to about 5 MB, loaded once.
- **B. Separate image files beside the page.** The page stays at 2 MB and images load on demand, but the site's
  security policy, the beta Worker, the artifact (a multi-file publish) and the browser harness would all change, and
  the downloadable file would no longer be complete.
- **C. Headshots inside, busts separate.** Grows the page only about 0.6 MB but pays B's hosting costs anyway.

The owner chose A (2026-12-12). B stays available if phone load time hurts in the beta; the size test shows it
coming.

## The design

### 1. Derivatives: made once, committed, packed by the build

A script, `pnpm art:portraits` (`packages/web/art/derive.ts`, using `sharp` as a dev dependency), reads
`packages/web/art/portraits/manifest.json` and each master, and writes small WebPs to
`packages/web/art/portraits/derived/` plus `derived/index.json`. The derivatives are committed, so the normal build
and CI need no image library.

| Derivative | From | Size | Used for |
|---|---|---|---|
| `head` | the bust, a square around the face: side 60% of the width, centred at 50% across and 43% down | 144 × 144, WebP q80 | every face up to 72 px: tables, running order, marks, the wrestler file, banners, newspaper photos |
| `bust` | the whole bust | 360 × 480, WebP q80 | the trading card, the Show File's corners and pair, the championship photo |
| `pose` | the pose (named set only) | 360 × 480, WebP q80 | the trading card's back or large view, where it has one today |

The face crop was tested on batch 1: the full-width square leaves the face too small at 28 px; the 60% square reads at
28 px. If a master's face sits outside the brief's framing, its manifest entry may carry an optional
`"crop": [x, y, side]` (fractions of the width and height) that overrides the default for that image.

`build.ts` reads `derived/index.json` and embeds one JSON block in the page, `<script type="application/json"
id="portrait-data">`, holding each derivative as a `data:image/webp;base64,…` string with the manifest's traits. The
page parses it once, on first use.

**Size budget, enforced by a test:** the portrait block at most 3.5 MB and `dist/payoff.html` at most 6 MB. Estimate
at the full set: about 110 heads at ~6 KB and busts and poses at ~22 KB come to roughly 2.8 MB before base64, about
3.7 MB in it. If the test fails, the remedy is lower quality or a smaller bust before anything else.

### 2. Which portrait a person gets

One pure function in a new module, `packages/web/src/portraits.ts`, `portraitFor(world, id)`, returns
`{ kind: 'named', key } | { kind: 'pool', key } | { kind: 'drawn' }`. It reads only the world, so saves need nothing
new, and it is memoised per world (keyed by the world's seed and its number of characters).

**Named.** A table in the module maps `(territory seed, character id, legal name)` to a named key. The name check
guards against another scenario on the same seed reusing an id for someone else. Territory 2's table:

| id | person | key |
|---|---|---|
| C0002 | Stan Colter (the booker) | `stan-colter` |
| C0004 | The Weasel | `weasel` |
| C0005 | Ed Easton | `ed-easton` |
| C0006 | "Sunny" Sam Hale | `sunny-sam-hale` |
| C0007 | The Phantom Terror | `phantom-terror` |
| C0008 | Lefty Logan | `lefty-logan` |
| C0009 | Rocky Oakes | `rocky-oakes` |
| C0010 | Abe Slade | `abe-slade` |
| C0011 | "Steady" Sam Calder | `steady-sam-calder` |
| C0012 | Otto Rourke | `otto-rourke` |
| C0013 | Sid Tully | `sid-tully` |
| C0014 | Sailor Pat Conley | `sailor-pat-conley` |
| C0015 | The Midnight Condor | `midnight-condor` |
| C0016 | "Flash" Earl Radford | `flash-radford` |
| C0017 | "Red" Gil Boyle | `red-gil-boyle` |
| C0026, C0032 | Captain Cliff Calder (two scenarios author him) | `cliff-calder` |
| C0033 | Vern Graves | `vern-graves` |
| C0037 | Professor Kruger | `professor-kruger` |

(Ids taken from each written scenario started on territory 2, 2026-12-12; the table is checked by a unit test that
starts each scenario and reads the names back.)

**Pool.** Every other wrestler is matched on traits that never change during a game:
- **division:** from the character;
- **masked:** from the ring name (`isMaskedRingName`); ring names are set when a wrestler is generated and never change;
- **build:** men by billed weight class (light heavyweight → `light`, heavyweight → `heavy`, giant → `giant`); women
  by billed weight (under the women's median → `lean`, else `strong`);
- **age band:** the age at the later of the world's first week and the week the person turned 22 (`u30`, `30s` for
  30–36, `37p` for 37 and over; women `u30`, `30s`), so the band is fixed when they enter the game and a face never
  ages mid-game;
- **look hints:** skin, hair and facial hair from today's `portraitParts(id)`, mapped to the manifest's words, so the
  painted face keeps the drawn face's colouring where the pool allows.

The assignment walks the world's characters in creation order (their order in `world.characters`, which saves keep),
skipping staff and the named. For each it takes the pool entries with the same division and mask, scores them (build
mismatch 4, age band mismatch 2, each look hint mismatch 1, plus 3 for each earlier character already given that
image), and takes the lowest score, ties broken by a hash of the id and the image key. Because each person's pick
depends only on people created before them, a later arrival never changes an earlier face, and repeats wait until a
cell is used up. A masked wrestler with no masked pool image of the right division, or anyone whose division has no
pool images, gets `drawn`.

**Booker.** The booker is a generated staff character too (Stan Colter on territory 2, Ralph Slade on territory 7).
Territory 2 uses `stan-colter`. Other territories take a portrait from a small **staff pool** (four bookers, a brief
addition: two aged 35–49, two aged 50 and over), matched by age band and the id hash. Until the staff pool exists, a
booker without a portrait shows none (the booker's line works without one today).

### 3. Where portraits show

One rendering entry point replaces `portraitSvg` at its call sites: `portraitImg(id, size, crop)` for HTML and
`portraitImageSvg(id, box, crop)` for portraits inside SVGs. Both fall back to today's drawn portrait for `drawn`.

| Place | Today | Painted |
|---|---|---|
| Faces in tables, running order, roster, marks (`face()`, 28 px) | `portraitSvg` 28 | `head` in an `<img>`, 28 px, with the side's frame colour as a 2 px ring |
| The wrestler file (`tp-face`, 72 px) | `portraitSvg` 72 | `head`, 72 px |
| Trading card, Show File pair and corners | `portraitSvg` | `bust` |
| Match banners (`bannerSvg`) | inline SVG faces | `<image>` of the `head` inside the banner's SVG |
| Courier photo, championship photo, clipping photo (`inkPortraitSvg`, `courierPhotoSvg`, `championPhotoSvg`, `clippingPhotoSvg`) | drawn face recoloured to the paper's ink | `<image>` of the `bust`/`head` with an SVG filter mapping its lightness onto that paper's ink and paper colours, so it prints in that paper's ink |
| The booker's words (`#intro-booker` and the other booker quotes) | none | the booker's `head`, 48 px, beside the quote |

Every `<img>` has `alt` with the billed name where a name isn't already beside it, `alt=""` where it is; width and
height are set so nothing shifts as images decode; `decoding="async"`.

### 4. Shipping in steps

- The code ships with whatever art has landed; anyone without a portrait falls back to `drawn`.
- **Published builds wait for the complete set** (named, pool, staff pool), so players never see painted and drawn
  faces side by side. Until then the branch is tested and reviewed but not merged.
- New art from Codex arrives on `portraits-art`; this branch merges it, runs `pnpm art:portraits`, commits the
  derivatives, and the tests check the manifest, derivatives and table agree.

### 5. Tests

- **Unit:** the named table against a fresh start of each written scenario on territory 2; `portraitFor` is stable when
  characters are appended; no man gets a woman's portrait, no unmasked wrestler a masked one; the repeat count on a
  generated roster is at most what the pool cell sizes force (sampled over 50 territories); every manifest entry has
  its derivatives at their sizes; the size budget.
- **Browser:** faces render as images on the roster, the wrestler file, the trading card, a banner, the Courier photo
  and the booker's quote, with no broken images, at 1100 px and 390 px; a drawn fallback still renders when the data
  has no match; screenshots for the owner.
- Existing browser checks that read the drawn SVG faces are updated to read the images.

## Calls I made (the owner can change them)

- Derivatives are committed, made by a separate command, so the build needs no image library.
- The headshot is a 60% square around the face, not the full-width square.
- A face is fixed for the game: no ageing, no swap on a turn.
- Repeats are allowed only after a cell's images are all in use.
- A staff pool of four bookers is added to the brief for territories other than 2.
- Nothing is published until the whole set has landed.

## Left to the builder

- Exact SVG filter values for each paper's ink.
- How the JSON block is parsed and cached, and the module boundaries inside `main.ts`.
- Which existing browser checks need new selectors.

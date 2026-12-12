# Painted portraits in the game (BACKLOG 76, portraits first): design

**Status:** design, 2026-12-12, revised after the builder check. Owner's direction: portraits first, Codex paints them, the images live inside the game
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
- Masters arrive at 768 × 1024 WebP (about 400 KB each): 18 named busts and their poses, 78 pool busts and 4 staff
  busts when the art is complete.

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
| `bust` | the whole bust | 300 × 400, WebP q80 | the trading card, the Show File's corners and pair, the championship photo |

Poses are not packed: no screen shows one today (the card back is text). The masters stay in the repository for a
later view, which would add them then and pay for them in the budget.

The face crop was tested on batch 1: the full-width square leaves the face too small at 28 px; the 60% square reads at
28 px. If a master's face sits outside the brief's framing, its manifest entry may carry an optional
`"crop": [x, y, side]` (fractions of the width and height) that overrides the default for that image.

`build.ts` reads `derived/index.json` and embeds one JSON block in the page, `<script type="application/json"
id="portrait-data">`, holding each derivative as a `data:image/webp;base64,…` string with the manifest's traits. The
page parses it once, on first use.

**Size budget, enforced by a test:** the portrait block at most 3.5 MB and `dist/payoff.html` at most 6 MB. Measured on
batch 1 with libwebp (2026-12-12): heads average ~4 KB and busts at 300 × 400 q80 ~17.6 KB (360 × 480 q80 was ~28 KB,
which would have put the page near 7 MB). The full set, 100 heads and 100 busts, comes to about 2.2 MB before base64
and 2.9 MB in it, so the page lands near 5 MB, the size the owner chose this approach on. If the test fails, the
remedy is a lower bust quality, checked by eye on the contact sheet, before anything else.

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

**Pool.** Every other wrestler is matched on traits that never change during a game. "Every other wrestler"
includes prospects who came and went: the engine moves a prospect who leaves unsigned out of `world.characters` into
`world.pastProspects` (with their character and wrestler records), so the walk below covers both lists, or a
departure would shift the faces of everyone created after them.
- **division:** from the character;
- **masked:** from the ring name (`isMaskedRingName`); ring names are set when a wrestler is generated and never change;
- **build:** men by billed weight class, from the billed weight alone (never the Special Attraction record, which can
  be set mid-game) (light heavyweight → `light`, heavyweight → `heavy`, giant → `giant`); women
  by billed weight against a fixed constant in the module (the median of generated women's billed weights, measured
  once and written down; never computed from the roster, which would change), under it `lean`, else `strong`;
- **age band:** the age at the later of the world's first week and the week the person turned 22 (`u30`, `30s` for
  30–36, `37p` for 37 and over; women `u30`, `30s`), so the band is fixed when they enter the game and a face never
  ages mid-game;
- **look hints:** skin, hair and facial hair from today's `portraitParts(id)`, mapped to the manifest's words, so the
  painted face keeps the drawn face's colouring where the pool allows.

The assignment walks everyone ever created, `world.characters` and `world.pastProspects`, in creation order (by the
number in the id), skipping staff and the named. For each it takes the pool entries with the same division, mask,
build and age band; if there are none (masked and giant images are "any age"), the same division, mask and build;
if none, the same division and mask. Within that set it scores each image: 10 for each time it has already been
given, plus 1 for each look hint that differs. Lowest score wins; among equal scores the image whose last use is
oldest wins (never-used first), then a hash of the territory seed, the id and the image key. (Revised in planning,
2026-12-12: hard sets in place of weighted build and age mismatches, so within a set no image is given a second time
until every image in it has been given once.) Each person's pick depends only on people created before them, who never
leave the walk, so no arrival or departure changes anyone's face. Repeats wait until a cell is used up, and when one
comes it takes the face of whoever had it longest ago, usually a prospect long gone or a wrestler who has left.
(Revised at the final review, 2026-12-12, I312: the longest-ago holder was often an opening-roster veteran still on
the books. A veteran's wear now adds 30 to the image's score, and a set takes the next age band over, at 4, before
any repeat, never under-30 to 37 and over. Faces shared among wrestlers still in the territory after three sandbox
years fell from 28 to 14 over ten seeds.) A
masked wrestler with no masked pool image of the right division, or anyone whose division has no pool images, gets
`drawn`. The result is cached per world object (worlds are immutable), not by counts.

**Booker.** The booker is a generated staff character too (Stan Colter on territory 2, Ralph Slade on territory 7).
Territory 2 uses `stan-colter`. Other territories take a portrait from the **staff pool** (four bookers, added to
the brief on 2026-12-12 as section 3 and batch 4: `staff/booker-35p-01`, `-02`, `staff/booker-50p-01`, `-02`, with
manifest entries `"staff": [{ file, role: "booker", age: "35p" | "50p", skin, hair, facial }]`), picked by age band
(35–49 → `35p`, 50 and over → `50p`, under 35 → `35p`) and the id hash. Until the staff pool lands, a booker without
a portrait shows none (the booker's line works without one today).

### 3. Where portraits show

The painted image goes in where the drawn one is made: `portraitSvg` and `inkPortraitSvg` draw an SVG `<image>` of
the painted portrait when there is one, and today's drawing when not, so every caller (faces in HTML, banners,
clippings, the paper's photos, the card) changes together. (Revised in planning, 2026-12-12: an SVG image in place of an
HTML `<img>`, since most faces sit inside larger SVGs; the portrait keeps its label or `aria-hidden` as today.) Up to
72 px the head is used; above, the bust, cropped to a square from its top.

| Place | Today | Painted |
|---|---|---|
| Faces in tables, running order, roster, marks (`face()`, 28 px) | `portraitSvg` 28 | `head`, 28 px, with the side's frame colour as a 2 px ring |
| The wrestler file (`tp-face`, 72 px) | `portraitSvg` 72 | `head`, 72 px |
| Trading card, Show File pair and corners | `portraitSvg` | `bust` |
| Match banners (`bannerSvg`) | inline SVG faces | `<image>` of the `head` inside the banner's SVG |
| Every ink portrait on paper: the Courier photo, championship photo, clipping photo, Saturday bill faces, the trading card's series ink (`inkPortraitSvg` and its callers) | drawn face recoloured to the paper's ink | `<image>` of the `bust`/`head` with an SVG filter mapping its lightness onto that paper's ink and paper colours, so it prints in that paper's ink |
| The booker's words (`#intro-booker` and the other booker quotes) | none | the booker's `head`, 48 px, beside the quote |

Each portrait keeps today's labelling (a label where one is passed, hidden from screen readers where the name is
beside it) and its fixed width and height, so nothing shifts as images decode.

### 4. Shipping in steps

- The code ships with whatever art has landed; anyone without a portrait falls back to `drawn`.
- **Published builds wait for the complete set** (named, pool, staff pool), so players never see painted and drawn
  faces side by side. Until then the branch is tested and reviewed but not merged.
- New art from Codex arrives on `portraits-art`; this branch merges it, runs `pnpm art:portraits`, commits the
  derivatives, and the tests check the manifest, derivatives and table agree.

### 5. Tests

- **Unit:** the named table against a fresh start of each written scenario on territory 2; every face is unchanged
  after a week where a prospect arrives and another leaves unsigned (and after a save and reload); no man gets a
  woman's portrait, no unmasked wrestler a masked one; on 50 random territories at the start and 10 played a year,
  within each set of images the times each has been given never differ by more than one; every manifest entry has its derivatives at their sizes; the size budget.
- **Browser:** faces render as images on the roster, the wrestler file, the trading card, a banner, the Courier photo
  and the booker's quote, with no broken images, at 1100 px and 390 px; a drawn fallback still renders when the data
  has no match; screenshots for the owner.
- Existing browser checks that read the drawn SVG faces are updated to read the images.

## Calls I made (the owner can change them)

- Derivatives are committed, made by a separate command, so the build needs no image library.
- Busts are packed at 300 × 400 (measured to fit the ~5 MB page); poses are kept as masters but not packed until a
  screen shows one.
- Prospects who left unsigned keep their face and stay in the assignment, so faces never shift; a repeat goes to the
  image whose holder is longest gone.
- The headshot is a 60% square around the face, not the full-width square.
- A face is fixed for the game: no ageing, no swap on a turn.
- Repeats are allowed only after a cell's images are all in use.
- A staff pool of four bookers is added to the brief (section 3, batch 4) for territories other than 2.
- Nothing is published until the whole set has landed.

## Left to the builder

- Exact SVG filter values for each paper's ink.
- How the JSON block is parsed and cached, and the module boundaries inside `main.ts`.
- Which existing browser checks need new selectors.

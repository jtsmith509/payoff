# Painted finishes in the game (design)

**Approved (the owner, 2026-12-13): "Yes, that's good."**

The owner, 2026-12-13: "More pixel art" (a screenshot of a big night's results, the pixel ring shot under the painted
arena), then "Load them separately". This wires the approved finish paintings (D213, brief `docs/art/FINISH-BRIEF.md`,
art on the branch `finishes-art`) into the results, in place of the pixel ring shot (D200, `packages/web/src/ringshot.ts`).

## Why

The finish is the payoff of the whole game: the week's booking, the feud and the crowd settled in one picture. It is
the last pixel art the player still sees, and it sits directly under the painted arena on every big night. The
paintings are done and approved; only the game side is missing.

## What the player sees

- A big night's results show, where the ring shot is today (`ringScene` in `packages/web/src/main.ts`), the painted
  finish at 5:3: **the moment** (`<kind>-1`) with the front rows rising on the impact (the `-react` layer faded in at the
  manifest's `hit`), then a cut to **the result** (`<kind>-2`), which holds. A second visit (reload, reopened results)
  shows the result still, as the ring shot does today (`firstReveal`, `skipReveal`, `startWhenSeen` keep their roles).
- The two wrestlers are **these** wrestlers: each one's build (`portraits.ts`: `light`, `heavy`, `giant`, `lean`,
  `strong`), portrait head (the cutout in `heads/`), and a body that matches that head: **the skin tint is taken from
  the wrestler's own painted portrait** (the owner's batch-3 approval in the brief: "the game takes each wrestler's
  skin tint from her own portrait, so face and body match"), not from `lookOf`'s procedural skin, because a pool
  portrait can be handed to a wrestler whose procedural skin differs. A masked man's trunks take his painted mask's
  colour the same way. Everyone else's trunks colour comes from `lookOf` (fixed by the wrestler's ID, as today).
  `a` is the winner, `b` the loser; in `called_off`, `a` is the bout's first ID.
- The caption beside it is unchanged: label, headline, line, and the accessible description (the picture is
  `role="img"` with today's words).
- Reduced motion: the result only, no moment, no crowd rising.

## Approach (the owner's choice: A)

| | How the art reaches the player | Trade-off |
|---|---|---|
| **A, chosen** | Separate files beside the page, fetched when a big night's results are on the way | Page stays at ~5.3 MB; a downloaded copy played offline shows the pixel picture |
| B | Smaller copies inside the file (~600 px, one house) | +~4 MB for every player, soft on large screens |
| C | B inside, swapped for sharp copies online | The most work and the biggest file |

D213 had already recorded "separate files, loaded when needed, the pixel ring shot as the fallback, the page under its
6 MiB budget"; the owner confirmed it today.

## Goals

- Every big night with a painted finish available shows it, composited from the real wrestlers.
- The page stays under its 6 MiB budget; the art adds nothing to it beyond the code and a small manifest.
- Nothing ever breaks: whenever any piece is missing or fails to load, the result shows today's pixel ring shot.

## Non-goals

- New paintings. The art is approved as delivered; what's missing goes back to the art side as a request (below).
- Changing which moment is chosen (`moment.ts`) or the caption's words.
- A painted finish for loop nights, undercard bouts or the Courier's photo.

## Anti-goals

- A head that looks pasted on (wrong size, angle, light or seam). The manifest's chin, crown, rotate, shade and light
  are followed exactly; a figure whose head can't be placed falls back to the pixel shot rather than guess.
- A picture that swaps from pixel to painted while the player is looking at it.
- A painted picture that contradicts the night: a full house painted on a night of empty seats, no cage in a cage
  match, a raised hand on a draw.

## What the art side still owes (the brief's batches 4 and 5, and a new item 6 added today)

- **Heads for every portrait.** 6 delivered of about 114 (the named cast but Stan, 35; the pool, 79).
- **The `-thin` bases** (a sparse house) for every painting: none delivered.
- **The `-cage` layers** for every painting: none delivered.
- **How the contact sheets set a head**: the formula (or script) behind `shade` and `light`, the pivot for scaling and
  rotation, and how a grey layer becomes a tint (is white the full skin colour?), so the game matches the approved
  sheets instead of approximating them.

Until each arrives, the case that needs it shows the pixel shot: a wrestler without a head cutout, a light house
(`House` `'light'`), a cage match. So on day one the painted finish appears only for the six cut-out wrestlers on
strong or sold-out nights; as the batch lands, coverage grows with no code change (the manifest says what exists).

## How it's built (my calls, stated for the builder)

**Derived copies (build time, like the scenes' `art/derive-scenes.ts`):**
- From the 1920 × 1152 masters, copies at **720 × 432** (1.5× the 480-unit display; checked sharp at 480 px CSS and
  acceptable at 2× density), WebP. Opaque bases quality 80; ink layers 80; grey `-skin`, `-trunks`, `-over-skin`,
  `-over-trunks` layers 70.
- Every alpha layer **trimmed to its painted box**, its offset recorded, so a figure is a few kilobytes of
  transparency less. Measured: all 508 layers at 720 wide, trimmed, quality 80, come to **8.35 MB** in total.
- **Packed into one file per painting part** to keep the file count under the published page's limit (511 files a
  version) and the requests per night low: per painting, one file for the shared layers (base, react, ropes, later
  and ropes; thin and cage each in a file of their own, so their arrival doesn't change the base's name) and one per
  figure-build (ink, skin, trunks, over, over-skin, over-trunks side by side). About 12
  paintings × (1 + 10 builds + ref) ≈ 150 files, plus one per head (~114): well under 511.
- A derived **finish manifest** (JSON) lists each painting's parts with each layer's rectangle in its pack and its
  offset on the 720 × 432 canvas, the heads' points scaled to match, `hit`, `order`, `tone`, `same`. It is small and
  ships inside the page so the game knows, without a request, whether a painted finish exists for a night.
- Each head's entry in the derived manifest records **its skin colour** (sampled from the portrait's face: cheek and
  forehead, away from shadow, hair and moustache) and, for a masked head, **its mask colour**. A head without a
  recorded colour isn't used (pixel shot). The sampled colours are listed in the build's output so a wrong one can be
  overridden by hand in a small table beside the derive script.
- File names carry a content hash (`tap-1-a-giant.3f9c2e1a.webp`), so pinned builds and the published page can't load
  a mismatched layer, and caches can keep them forever.

**Where the files live:**
- Site: `dist/site/finishes/`, served by the Worker's static assets from the site root (`/finishes/…`), with long
  cache headers (the names are hashed). A pinned `/b/<build>/` build uses the current folder: where its manifest names
  a file the current art no longer has, it shows the pixel shot. Old finish files are not archived (my call: pinned
  builds exist to keep a test's game rules fixed, and the pixel fallback keeps them working).
- The published page (claude.ai artifact): the same files published beside the page as supporting files under
  `finishes/`, in as many publishes as the 255-files-per-publish limit needs; files no longer in the manifest are
  removed (`null`) so the version stays under 511.
- The page resolves the folder as `/finishes/` on payoffwrestling.com hosts and `finishes/` (relative) elsewhere.
- The site's Content-Security-Policy (`build.ts`, `_headers`) allows `img-src 'self'` alongside `data:` (and `blob:`
  if the compositor uses blob URLs).

**Loading:**
- **Ahead of time:** when a big night's card is locked (or the booker's card approved), the page fetches what it
  already knows it will need whatever the finish: the two main-event wrestlers' heads (about 30 KB each). The rest
  depends on the finish, which only exists after the week runs.
- **When the week has run:** as soon as the report has a ring moment, the page fetches that night's parts (both
  paintings' shared layers, the two figure-builds, the referee). Typically 1–1.5 MB; the shared layers of a kind seen
  before come from the browser's cache.
- **The picture waits for its art, up to a limit:** when the ring picture comes into view (`startWhenSeen`) and the art
  isn't in yet, its 5:3 frame holds still, dark, with the caption beside it, for **up to 4 seconds**; the painted finish
  plays the moment it is ready. Past 4 seconds the pixel shot plays and stays for this visit; the painted one shows the
  next time the results open. No swap mid-view. (My call: the payoff moment shouldn't routinely play in pixels on its
  first and most important viewing, and a short held frame reads as the house lights going down.)
- A failed or missing file: pixel shot, no error shown, a console note for us.

**Compositing (canvas 2D, 720 × 432, scaled by CSS):**
- Stack per the brief: base → react (faded in at `hit` on the moment) → figures in the manifest's `order` → ropes →
  cage (cage matches only).
- A figure: its ink layer at full colour; its `-skin` grey multiplied by the wrestler's skin colour and its `-trunks`
  grey by the trunks colour (multiply, then restore the layer's alpha); the head cutout scaled so the cutout's
  chin–crown distance matches the manifest's, rotated by `rotate`, darkened by `shade` from the `light` side, its chin
  on the manifest's chin point; then `-over`, `-over-skin`, `-over-trunks` tinted by the `tone` wrestler's colours.
- The referee layer as painted, not tinted. `same` paintings reuse the named painting.
- Painted once per state into the canvas; the moment and the result are two canvases crossfaded, so no per-frame
  compositing.

**Which painting:**
- `ringMoment(...)` (`moment.ts`) already decides the kind and the winner; `called_off` uses ids[0] as `a`.
- Builds from `portraits.ts`; men's builds never meet women's (the engine never books it; if it ever happened: pixel).
- The thin base for a `'light'` house, the full base for `'strong'` and `'sellout'`.

**Matching the approved sheets:** until the art side's formula arrives, the compositor follows the brief's words
(scale the cutout to chin and crown, rotate about the chin, darken by `shade` as a gradient away from the `light`
side; a grey layer's white is the full colour) and is tuned by eye against `sheets/men.jpg`, `men-2.jpg` and
`women.jpg` at 200 px and 480 px wide. **The owner reviews the game's own composites at both sizes** (the style-frame
pairings: Radford over Slade, Slade over Easton, Easton over Radford, the two women) **before it ships**, as the brief
promised ("The game then composites the real layers for review at the same sizes"). When the formula arrives, the
compositor switches to it and the review sheet is redrawn.

## Tests

- Unit (vitest), the pure part: given a moment, two looks, two head stems, the house and the stipulation, and a finish
  manifest, a function returns either the list of parts to fetch and the draw steps in order, or the reason for the
  pixel fallback (`no head for <stem>`, `no thin house`, `no cage`, `mixed divisions`). Cases: each kind; giant over
  light and back; a woman's finish; a light house with and without thin bases; a cage match with and without cage
  layers; a missing head; a `same` painting.
- Build: the derive step's budget check (the page stays under 6 MiB; the finish folder's total printed); the manifest's
  every file exists.
- Browser (check **188**): serve `dist/site` over HTTP, open a prepared big night with two cut-out wrestlers, a strong
  house: the painted canvas is shown and the pixel SVG is not; block `/finishes/` and reload: the pixel shot shows and
  the page has no errors; reduced motion shows the result only; with `/finishes/` delayed past 4 seconds the pixel shot
  plays and does not change while in view.
- Unit: a head's sampled skin colour tints the body (the same pixel of `-skin` white comes out as the head's colour); a
  masked head's mask colour tints the trunks.

## Docs

- `docs/DECISIONS.md`: I323 (the wiring; numbers next free at writing).
- `docs/BACKLOG.md` 76: status.
- `docs/art/FINISH-BRIEF.md`: batch 4, the heads, thin bases and cage layers still owed.

## Left to the builder

The packing layout inside each file, the exact crossfade timing (match today's ring-shot pacing), how the fetch is
cancelled when the player leaves the results, and the code's file split (a `finishes.ts` beside `ringshot.ts` is the
natural home).

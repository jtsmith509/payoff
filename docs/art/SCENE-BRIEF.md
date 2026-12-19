# Scene brief (BACKLOG 76, the scenes after the portraits)

> **Current art direction (D237).** Use the [four approved paintings](README.md) for all new and revised art.
> They supersede earlier style examples. The technical requirements below still apply.

The brief for the painted scenes that replace Payoff's pixel-art buildings and drawn backdrops: the arena on a Saturday
night, the road, the circuit's halls, the office wall, the newspaper's photographs and the Classic's printed sheet. The
images are generated outside this repo (by Codex) and delivered here; the game code that shows them is written
separately. This file is the contract between the two: what each image shows, its size, its layers, its name and the
facts recorded about it. It follows the portrait brief (`docs/art/PORTRAIT-BRIEF.md`); read that first for the game, the
period and the people.

## What the scenes are for

Payoff is printed matter of 1952: programs, handbills, the town paper, letters, ledgers. The portraits made the people
into publicity photos. The scenes do the same for the places. Today they are pixel art, a third visual language beside
the paper and the portraits. The art-direction review (BACKLOG 76) asks for one world: **a 1950s American sports
magazine**, its covers, illustrations and news photographs.

Every scene is a picture of a moment the player has earned or is about to play: the arena's front before the doors
open, the house filling at the bell, the car pulling into the week's first town, the champion's photograph going up on
the office wall. Most are shown small, as wide strips 200–400 px across, and several are animated: parts appear,
light up or move. So most scenes come as **a painted base and painted layers** the game stacks and animates. The game
sets every word on top.

The current drawings are in `packages/web/src/art.ts` (the function named beside each scene below). Keep their
composition and what they show. Don't keep their look.

## The look

Two treatments, both printed, chosen at the style frames (batch 1):

- **A. The news photograph.** The portraits' treatment: a night photograph reproduced in two-colour halftone, midnight
  navy ink (#142338) over warm newsprint (#F3EBDD), with a fine visible dot in the midtones, one accent at most.
- **B. The program-cover illustration.** A painted 1950s magazine or program illustration (gouache and poster paint),
  printed in four or five flat inks from the game's palette, with slight misregistration and paper grain: newsprint
  #F3EBDD, midnight navy #142338, oxblood #8B302B, antique brass #C59A50, forest green #315D45, charcoal #454541.
  Lamplight and lit bulbs are brass; night is navy; brick is oxblood.

**Chosen at the style frames (the owner, 2026-12-12):** B for the places (the title, the arena front, the marquee, the
arena inside, the road, the halls, the office wall), and A for what is a photograph in the story (the Courier's and
the clipping's ring photos, the print inside the champion's frame). A sports magazine of 1952 carried both: illustrated
covers and halftone news pictures. `harbor-venue-b` from batch 1 is the reference for B. At 200 px across, its brick,
lamplight and sky stay apart where the halftone version turned grey. `courier-ring` and the `belt` are approved as
delivered.

For every scene:

- **The same night.** Dusk or night, cold blue sky, warm lamplight from the buildings. Moonlight from high on the left.
  The light falls the same way in every scene so they read as one place.
- **Readable small.** Most scenes are seen 200–400 px wide and 45–90 px tall. Use big shapes, strong silhouettes, a clear
  value step between the building and the sky, and each place's one memorable detail drawn big. Check every scene at
  200 px wide.
- **One Harbor City.** The arena front is the same building, in the same brick and with the same marquee, on the street
  (`harbor-venue`), in close-up (`marquee-close`) and in the walls behind the stands (`arena-inside`).
- **Period-true, 1950–52.** Cars, coats, hats, street lamps, signage and the halls of a New England mill-town circuit.
- **People are small and unnamed.** Crowds, walkers and the two wrestlers in the ring are figures, not portraits. No face
  is a likeness and none needs detail.

## Never

- No real person's likeness, no real building (Harbor City and its arena are invented: not Boston Garden, not any real
  armory or hall), no real promotion, station, brand, car badge, logo or trademark, no real championship belt.
- **No text, lettering, numbers or signs with words.** Marquees, the blade sign, the route sign, letter boards, the name
  plate and the poster are painted **blank**, and the game sets the words. A blank face must be flat and even enough
  to letter over.
- No modern elements: no cars after 1952, no plastic signage, no modern lamps.
- No borders, frames or rounded corners, except the champion's photograph frame, which is the subject.

## Size, layers and names

- **Masters are 4× the game's drawing units,** WebP at quality 90, sRGB. The game derives the small copies itself.
- **Bases are opaque. Layers are full-canvas WebP with alpha,** the same pixel size as their base, holding only their
  part, painted **at its final position** (the still, after any animation). Every layer must line up with its base
  exactly when stacked.
- **Blank faces for words are recorded in the manifest** as boxes in the master's pixels, so the game can set type in
  them.
- **Folder:** `packages/web/art/scenes/`, a flat folder. Names are the ids below: `harbor-venue.webp`,
  `harbor-venue-snow.webp`, `harbor-venue-bulbs.webp`.
- **One image works in light and dark mode.** The scenes are night pictures and sit on their own background.

### The Saturday night

| Id | Size | Shows | Layers and variants | Now drawn by |
|---|---|---|---|---|
| `title` | 2720 × 720 | The title screen's backdrop: an empty arena before the doors open, the ring lit under a lighting truss, the seats in shadow. **The right 42% stays quiet and dark** (the New Game panel and the wordmark sit over it). | none | `titleArtSvg` |
| `harbor-venue` | 1600 × 360 | The Harbor City arena on a Saturday night, before the show: a narrow, tall brick front with a cornice and two upper windows; a tall vertical blade sign (blank); the marquee over the doors with **two blank letter rows**; the doors and a lit lobby; a ticket booth set off to the left with its window lit; the sidewalk, the street and the city's skyline behind. **The building sits in the left 40% (0–640 px).** The rest is street and city, because the game crops from the right to show it at 280 and 200 units wide. | `harbor-venue-snow` (December: snow on the ledges and the marquee, banked on the curb, falling lightly); `harbor-venue-bulbs` (layer: the marquee's and blade sign's bulbs lit, glow only, fades on); `harbor-venue-walker-1` (layer: a man in an overcoat and hat on the sidewalk); `harbor-venue-walker-2` (layer: a couple arm in arm). The walkers are walked in from the left by the game. | `harborVenueSvg` |
| `arena-inside` | 800 × 360 | Inside the arena from a high back corner: the ring lit in the middle with two wrestlers squared off, ringside rows in front of it, a raked side stand on the left, the far stand across the back, a back rail, a lighting truss over the ring. **The base is the empty house:** every seat empty (oxblood seat backs), house lights up. | Layers, each its section **full**: `arena-inside-ringside`, `arena-inside-side`, `arena-inside-far` (seated men and women in coats and hats); `arena-inside-sro` (a standing row along the back rail, for a sellout); `arena-inside-cheer` (raised arms and hats over the full crowd, so it reads over any part shown); `arena-inside-ringlight` (the light the truss throws on the ring, glow only); `arena-inside-belt` (the belt on a draped table at ringside, for a crowning night). The game shows each section in part to match the night's attendance, dims the house and fires the photographers' flashes. | `arenaInsideSvg` |
| `marquee-close` | 600 × 240 | A close-up of the same marquee from the sidewalk, the brick front behind, with **three blank letter rows** (the top line, then the main event's two names either side of the middle). | Layers: `marquee-close-ladder` (a wooden ladder leaning on the marquee); `marquee-close-crate` (a wooden crate of loose marquee letters on the sidewalk, the letters' faces turned away or blank); `marquee-close-arm` (a workman's arm and hand reaching up from below the frame, the hand empty: the game puts a letter in it). | `marqueeSwapSvg` |

### The road and the circuit

| Id | Size | Shows | Layers and variants | Now drawn by |
|---|---|---|---|---|
| `road` | 800 × 192 | The road to the week's first stop: a two-lane highway at night under low hills, a far town's lights on the horizon, telephone poles, and **a green route sign on the right with a blank face** (the game sets the day and the town). | `road-snow` (December); `road-car` (layer: the promotion's car, a big 1949–51 four-door sedan, dark, no badges, side-on facing right, headlights on, **pulled up beside the sign**: the game drives it in from the left); `road-beam` (layer: its headlights' beam on the road, glow only). | `roadSceneSvg` |
| `small-hall` | 1600 × 360 | An empty small-town hall at dusk, nobody there yet: a squat cinder-block hall with a striped awning, **a blank sign board over the door**, one window lit, **a blank letter board** out front. Cooler and plainer than the Harbor City arena. **The hall sits in the left 40%**, like `harbor-venue`. It stands for any town without a building of its own. | `small-hall-snow` (snow on the roof and ground, falling lightly: the sandbox's New Game) | `smallHallSvg` |
| `bld-millbrook-armory` | 1120 × 360 | The Millbrook Armory at dusk, centred: crenellated towers and a drill-hall arch. | none | `buildingSvg` |
| `bld-fairview-arena` | 1120 × 360 | The Fairview Sports Arena at dusk, centred: a Quonset-hut roof, and a **blank** roller-skating board out front. | none | `buildingSvg` |
| `bld-cedar-falls-legion` | 1120 × 360 | The Cedar Falls Legion Hall at dusk, centred: long and low, clapboard siding, a flag on a pole out front, loosely furled. | none | `buildingSvg` |
| `bld-lone-pine-grange` | 1120 × 360 | The Lone Pine Grange Hall at dusk, centred: a steep gable, and the wood stove's smoke from the chimney. | none | `buildingSvg` |

The four buildings and the small hall share one sky, one ground line and one scale, so they read as five stops on the
same circuit.

### The office wall and the belt

| Id | Size | Shows | Layers and variants | Now drawn by |
|---|---|---|---|---|
| `belt` | 1600 × 640 | **The championship belt**, laid flat, front view, on alpha: an oxblood leather strap, a large oval brass centre plate with an embossed crown and laurel, two smaller side plates on each side, no lettering. An original design. Every other belt below is this belt. | none | (new) |
| `wall-bare` | 400 × 536 | The place on the office wall where the first champion's photograph will hang: patterned period wallpaper, a nail, and a frame-sized patch a shade paler than the rest. | `wall-belt` (the same, with the belt hanging from the nail by its strap, the plate at the bottom of the loop) | `wallPlaceSvg` |
| `wallpaper` | 512 × 512 | The same wallpaper, **tileable**, so the game can paper the wall around the place. | none | (new) |
| `champion-frame` | 400 × 536 | The new champion's photograph, hanging level on a wire from a nail: a walnut frame and a cream mat with **a blank brass name plate** under the window. **The window is transparent** (its box in the manifest): the game sets the champion's portrait there in sepia. | `champion-frame-belt` (layer for the print: the belt over the subject's left shoulder and across the chest, drawn to sit on any bust framed as the portrait brief frames them, with eyes at 36–40% and the chin at 55–60%, scaled to the window) | `championPhotoSvg` |

### The paper

| Id | Size | Shows | Layers and variants | Now drawn by |
|---|---|---|---|---|
| `courier-ring` | 960 × 560 | The Courier's ring photograph, with **no wrestlers**: the ring under the lights seen from the floor, ropes and corner posts, the house dark behind. Treatment A. **The middle is open** for two figures: the game sets the two wrestlers' portraits face to face there. | none | `courierPhotoSvg` |
| `clipping-apron` | 800 × 440 | A closer news photo backdrop: the ring apron, the bottom rope and a post, close, dark behind. Treatment A. The middle is open for two heads. | none | `clippingPhotoSvg` |
| `classic-skyline` | 2400 × 416 | The foot of the Lamplight Classic's poster and deluxe bill: Harbor City's skyline and harbour as letterpress, **cream and brass inks on alpha**, no text, no faces. The cream must survive the game's own colour treatments, so keep it solid with no soft edges. | none | `classicSkylineSvg` |
| `classic-sheet` | 1024 × 1024 | The Classic poster's stock, **tileable**: oxblood paper with the grain and uneven ink of a letterpress sheet. The game sets the type over it at two sizes (1000 × 300 and 600 × 800). | none | `classicPosterSvg` |
| `card-stock` | 1024 × 1024 | The trading cards' stock, **tileable**: cream card with a faint fibre and a slight gloss. The game prints each series in its own ink. | none | `cardFrontSvg` (in `cards.ts`) |

**Stays as it is (don't paint):** the icons, the venue glyphs on the calendar, the pixel and display type, the charts,
and the little crowd figures and ring shots inside results.

## The manifest

`packages/web/art/scenes/manifest.json`: one entry per base, with its variants, its layers and its blank faces. (The
numbers below only show the shape: measure each box on the painting.)

```json
{ "version": 1, "scenes": [
  { "id": "harbor-venue", "file": "harbor-venue.webp", "size": [1600, 360],
    "variants": { "snow": "harbor-venue-snow.webp" },
    "layers": [{ "id": "bulbs", "file": "harbor-venue-bulbs.webp" },
               { "id": "walker-1", "file": "harbor-venue-walker-1.webp" }],
    "text": [{ "id": "marquee-1", "box": [262, 132, 176, 22], "ink": "#142338", "ground": "#F3EBDD" },
             { "id": "marquee-2", "box": [262, 158, 176, 22], "ink": "#142338", "ground": "#F3EBDD" },
             { "id": "blade", "box": [228, 40, 26, 140], "ink": "#C59A50", "ground": "#142338", "vertical": true }] },
  { "id": "champion-frame", "file": "champion-frame.webp", "size": [400, 536],
    "window": [64, 60, 272, 340],
    "layers": [{ "id": "belt", "file": "champion-frame-belt.webp" }],
    "text": [{ "id": "plate", "box": [140, 430, 120, 24], "ink": "#142338", "ground": "#C59A50" }] }
] }
```

A `box` is `[left, top, width, height]` in the master's pixels. `ink` is the colour the words should be set in, and
`ground` the face's colour behind them. Tileable images get `"tile": true` and no box. Every blank face in the tables
above has an entry: the marquees, the blade sign, the route sign, the small hall's sign and letter board, the skating
board and the name plate.

## Contact sheets

One per batch, `packages/web/art/scenes/sheets/<batch>.jpg`, JPEG quality 85. Show every base at the widths the game
shows it (200, 280 and 400 px wide where the base is that wide, at 1× and 2×) on newsprint (#F3EBDD) and on navy
(#142338). Show each layered scene twice: the base alone, then with every layer stacked and **sample words set in its
blank faces** (any period display face), so the alignment and the boxes can be checked at a glance. Show tileable
images as a 3 × 3 tile.

## Batches

1. **Style frames (first, and nothing else until they're approved):** `harbor-venue` base in treatment A **and** in
   treatment B, `courier-ring` (A), and the `belt`. Plus the contact sheet and their manifest entries. The owner picks
   the treatment for the places here.
   **Approved (2026-12-12):** treatment B for the places, `courier-ring` and the `belt` as delivered. Batch 1's
   `harbor-venue-a` and `harbor-venue-b` stay as references. Batch 2's `harbor-venue` replaces them in the game.
2. **The Saturday night:** `harbor-venue` with its variant and layers, `arena-inside` with its layers, `marquee-close`
   with its layers, `title`. All in treatment B, after `harbor-venue-b`, with two refinements from the style frames:
   - **A street, not water, in front of the sidewalk.** In `harbor-venue-b` the ground below the sidewalk reads as
     harbour water. Paint a curb and a wet cobbled street there, its lamplight reflections kept, so the walkers have a
     street to come from. The harbour can show in the distance.
   - **One marquee panel.** The marquee is one blank panel, as in `harbor-venue-b`, not two separate rows. The game sets
     both lines inside it; keep the two boxes in the manifest. `marquee-close` shows the same panel, the same size and
     trim, with its three boxes inside.
   **Approved (2026-12-12):** all of batch 2 as revised (aa651fd): `harbor-venue` with its snow variant and layers,
   `arena-inside`, `marquee-close` and `title` with their layers. Keep this look for batches 3 and 4: treatment B's
   flat palette inks, misregistration and grain, no soft or glossy rendering, light as flat shapes, crowds as simple
   shapes that read at 200 px.
3. **The road and the circuit:** `road` with its variant and layers, `small-hall` with its variant, the four buildings.
   **Approved (2026-12-12):** all of batch 3 as delivered (508cdb1): `road` with its snow variant and its car and beam
   layers, `small-hall` with its snow variant, and the four buildings. Two small departures stand as painted: the Cedar
   Falls flag flies out rather than hanging loosely furled, and the Grange's chimney smoke is a smooth curl. Batch 4 is
   next, in the same look.
4. **The wall and the paper:** `wall-bare`, `wall-belt`, `wallpaper`, `champion-frame` with its layer,
   `clipping-apron`, `classic-skyline`, `classic-sheet`, `card-stock` (and `courier-ring` again if batch 1 changed it).
   **Approved (2026-12-13):** all of batch 4 as delivered (b153725). The manifest's boxes stand where they differ from
   the examples above (the frame's window and plate), the frame's belt layer is drawn at the frame's full size, and the
   cream skyline is meant for the dark sheet only. This completes the brief; no further batch is asked for.

Batches 1–3 are in the game (D212, I315, 2026-12-12), and batch 4 (I317, 2026-12-13). The game cuts the frame's painting
to the frame and the nail and draws the wire, so the wall's own wallpaper shows around it.

## Delivery

Push each batch to the branch `scenes-art` (create it from `main`). Commit only files under
`packages/web/art/scenes/`. Don't change code, docs or other assets. One commit per batch, its message naming the
batch.

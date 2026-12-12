# Painted scenes in the game (BACKLOG 76): short design

Approved by the owner, 2026-12-12 ("Ok" to the design below, including shipping before batch 4).

## Intent

The places in the game become the approved paintings, in the same 1952 sports-magazine world as the painted portraits
(D210): the Saturday night at Harbor City, the road, and the circuit's halls. Today they are pixel art, a third visual
language beside the paper and the portraits. The art contract is `docs/art/SCENE-BRIEF.md`; the paintings are generated
by Codex and delivered on the branch `scenes-art`.

## Goals

- **Batches 1–3, everywhere they appear today:** `title`, `harbor-venue` (with `snow` and the `bulbs`, `walker-1`,
  `walker-2` layers), `arena-inside` (with its seven layers), `marquee-close` (with `ladder`, `crate`, `arm`), `road`
  (with `snow`, `car`, `beam`), `small-hall` (with `snow`), the four circuit buildings, `courier-ring` and the `belt`.
- **The words on the blank faces** (marquees, blade sign, route sign, hall sign and letter board, the buildings' signs
  and the skating board) are set by the game in its own display type, inside the manifest's boxes, in the recorded ink.
- **The same moments still move:** the bulbs fade on, the walkers come in from the left, the car drives up to the sign,
  the house lights dim, the sections fill to the night's crowd, a sellout stands at the rail and cheers, the flashes fire,
  the marquee's letters change by hand. December shows the snow versions, as today.
- **The Courier's ring photo** is the painted ring with the two wrestlers' portraits set face to face in its open middle.
- **The painted belt** replaces the drawn belt where the game shows it.
- **Ship batches 1–3 when they're in and tested** (the owner's call). Batch 4 (`wall-bare`, `wall-belt`, `wallpaper`,
  `champion-frame`, `clipping-apron`, `classic-skyline`, `classic-sheet`, `card-stock`) follows as a small release on the
  same machinery; until then those pictures draw as today.

## Non-goals

- No engine, rules, save or Worker change; old saves need nothing.
- No change to what each scene shows or when (the composition and the triggers stay); only how it's drawn.
- Not painted, per the brief: icons, venue glyphs on the calendar, the pixel and display type, charts, and the little
  crowd figures and ring shots inside results.

## Anti-goals

- A scene that looks broken: misaligned layers, words spilling out of a sign, a person cut in half by a part-full house.
- A game file that grows past its cap, or a screen that errors when the painting is missing.

## Constraints

- One file: images only as `data:` URLs (site policy `img-src data:`), as the portraits.
- Size: `dist/payoff.html` stays at or under 6 MiB (the portraits' cap). The masters at full size would add about
  1.7 MB and leave no room for batch 4; copies at three-quarters of the master's size add about 0.9 MB and stay sharp at
  the largest place a scene is shown (the venue picture, 600 × 270 CSS px). The packed scenes get their own cap, checked
  at every build, sized so batch 4 fits.
- If the scene data is missing or fails to parse, every scene draws as today's pixel art, with no error.
- One image works in light and dark mode (the brief); the scenes sit on their own background.

## Approaches

1. **When to ship.** (a) Ship batches 1–3 now, batch 4 later; (b) hold everything until batch 4, as the portraits
   waited for their full set. **Chosen: (a)**, by the owner: the office wall shows only in First Champion and the paper
   sits on its own screens, so a painted place and a drawn wall or sheet rarely share a screen.
2. **How big the copies are.** (a) The masters as they are (+1.7 MB, no room for batch 4); (b) copies sized from where
   each scene is shown (about three-quarters of the master, less for the title, +0.9 MB); (c) half size (+0.5 MB, soft
   at the biggest showings). **Chosen: (b)** (my call, stated in the design the owner approved).
3. **Where the painting goes in.** (a) Inside today's drawing functions (`art.ts`): each draws the painted base and
   layers as SVG `<image>`s when the painting exists and today's pixels otherwise, so every caller changes at once, as
   the portraits did inside `portraitSvg`; (b) new HTML `<img>` stacks at each call site. **Chosen: (a)** (my call): the
   functions already carry the animation classes, the labels and the snow switch, and there are about twenty callers.

## Decided

- The same route as the portraits: a command derives the small copies from the masters into a committed folder, and the
  build packs them as `data:` URLs into one JSON block in the page.
- The painted belt and `courier-ring` are in this release (both approved in batch 1); `harbor-venue-a` and
  `harbor-venue-b` stay as references and aren't packed.
- **The part-full house is looked at before it's built on:** the arena inside is rendered at a light, a middling and a
  full house, and the screenshots go to the owner first.

## Left to the builder

- The exact copy sizes per scene and the packed cap, within the 6 MiB file cap and with room for batch 4.
- How a section shows in part (a mask of whole groups of seats, not a straight cut through people), subject to the
  screenshots above.
- The display face and the fitting rule for the words (shrink to fit the box; never spill).
- How the animation classes map onto the layers, keeping today's reveal timings.

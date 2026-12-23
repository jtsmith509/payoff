# Q14 · Paint the five halls and the big night

**Lane** Art · **Branch** `queue/q14-five-halls` · **Version** 288 · **Decision** I421 · **Browser checks** 900–909

## Why

The owner opened every hall from the circuit page and found the old flat drawings in each one (2026-12-23). Home shows another in a big show week: an empty hall with two small figures in the ring. The road between the towns is painted now (I405), so these stand out more than they did.

## Read first

- [The art guide](../art/README.md), and above all [Millbrook Armory](../art/references/millbrook-armory.png). That painting is approved and is what the game's Millbrook picture should become.
- D237 and D238 in `docs/DECISIONS.md`: places are painted, and anything in the ring is drawn in ink
- `design/road-repaint/README.md`, for how the last repaint was made, checked and wired in
- `BUILDINGS` in `packages/web/src/places.ts`, for what the game says about each hall. The picture has to agree with it.
- `art.ts`, for how each picture carries its own words, snow, bulbs, crowd and lights

## What to paint

1. **Five halls**, each with its own viewpoint, weather and landmarks. Now they're one navy field with a different building dropped in the middle.
   - Port Quinlan Memorial Hall on Water Street, by the harbor: `harbor-venue` with its two loading versions, snow, bulbs and walkers
   - Millbrook Armory, from the approved painting: `bld-millbrook-armory`
   - Fairview Sports Arena, a war-surplus Quonset hut on Route 9 by the fairgrounds: `bld-fairview-arena`
   - Cedar Falls Legion Hall, a low hall with the post's flag: `bld-cedar-falls-legion`
   - Lone Pine Grange Hall, a timber hall on a county road: `bld-lone-pine-grange`
2. **The small hall** on New Game, `small-hall`, with its snow version.
3. **The big night on Home**, `arena-inside`. It's in the ring, so it's ink. Match the title screen's armory. Draw it with nobody in the ring, and keep the crowd, cheering, ring lights and belt that are laid over it lined up. The two small figures go.
4. **The marquee close-up**, `marquee-close`, if it looks wrong beside the new Memorial Hall.

Leave the signs blank in the paintings, as now, so the game can set the words in type.

## Work in this order

Paint Memorial Hall and the big night first. Put both on a style sheet in `design/five-halls/` at 390, 720 and 1280 px, next to today's picture and the armory reference. **Then carry on with the rest.** Don't wait for an answer. If the owner wants a change, you'll find it at the end of your report.

## Files

`packages/web/art/scenes/` and its manifest, `art.ts`, `scenes.ts`, their tests, `smoke.cjs`, `design/five-halls/` and the docs below. In `main.ts`, touch only the two places that draw `arena-inside`.

## You decide

Viewpoints, seasons, crops, and whether a hall needs a separate picture for phones.

## Ask

A picture that can't be made to match the armory after two honest tries. Finish the others first.

## Done when

- `design/five-halls/` shows every picture before and after at 390, 720 and 1280 px, dry and in snow where there's a snow version.
- Someone who reads each hall's description and looks at its picture finds nothing that disagrees.
- The words on the signs are readable at 320 px, and the pictures don't flash or jump as they load.
- The self-contained page stays under 3 MiB. Results and saves don't change.
- `pnpm check` and the whole browser suite pass.
- I421 is in `docs/DECISIONS.md`, and backlog 124 says what was replaced.

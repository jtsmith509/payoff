# Q131 · The rest of the crowd, and two wrestlers at the count, in ink

**Lane** Art · **Branch** `queue/q131-the-rest-of-the-crowd` · **Version** none · **Decision** none

## Why

[Q127](reports/Q127.md) drew the bell, the referee's hand and the crowd's cheer in the matches' ink, and they're right. The brief missed the pictures that play next to them. When a man is covered, the show cuts to the crowd holding its breath, then to the same people cheering or groaning. The hush and the groan are still the old painting, so the same faces would change hands in the middle of a count. The two wrestlers at the referee's hand have the same fault: beside the new hand, their skin still shows the brush. All of it goes into the game together with Q127's four ([backlog 239](../BACKLOG.md)).

## Read first

- [Q127's pictures](../../design/close-ups-in-ink/README.md). They're the target here, before any lockup: `crowd.webp`, `crowd-thin.webp` and `count.webp` in that folder.
- The ones to redraw, in `packages/web/art/flashes/`: `crowd-hush.webp`, `crowd-hush-thin.webp`, `crowd-two.webp`, `crowd-two-thin.webp`; and the count's two wrestlers, `count-a.webp`, `count-a-skin.webp`, `count-b.webp`, `count-b-skin.webp`.
- How the two layers work: `chop-a.webp` and `chop-a-skin.webp`, and `count` in `manifest.json`. The first holds the line on nothing. The second holds the skin's light and shade in grays, and the game gives it each wrestler's own color.

## What to make

At 1920 × 1152, same file names, same composition:

1. **The hush,** full house and thin. Everybody leaning in, nobody speaking.
2. **The groan,** full house and thin. The hat held on, the hand over the eyes, the woman in red turning away with her hand at her chest.
3. **The count's two wrestlers.** The hand that holds the leg, and the leg. Both layers of each, transparent where they are today, in the same place to the pixel at the edges of the frame. The grays go down to three or four flat tones with inked creases, in place of brush strokes. The line is as heavy as the referee's hand beside it.

The people are Q127's people: the same faces, hats, coats and seats, with the same line and tones. Somebody who watches the hush cut to the cheer should see one crowd move.

## Deliver

`design/close-ups-in-ink/`, beside Q127's:

- the four crowd masters and the four layers;
- a sheet that puts each house's hush, cheer and groan in a row, and one that shows the count with a pale wrestler over a dark one, then the other way round, before and after;
- the crowd pictures and the count once more at 390 px wide;
- a section in that folder's README that opens with the sheets.

Leave `packages/web/art/flashes/` and all game code alone. The release owner puts them in.

## You decide

Folds, and how many of the far rows keep a face.

## Ask

Nothing. If one won't come right, deliver the rest and say so.

## Done when

- The hush, the cheer and the groan look like one drawing in which people moved, in both houses.
- At the count, the referee's hand and both wrestlers look like one artist's work in every skin tone the game uses. Check the lightest and the darkest.
- The layers line up with today's: laid on the new count, no gap or edge shows along the bottom or the right.
- Nobody in the crowd looks like a real person.
- `pnpm check:docs` passes. Only `design/` and the report change, so end the last commit's subject with `[skip ci]`.

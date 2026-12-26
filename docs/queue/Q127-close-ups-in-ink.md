# Q127 · The show's close-ups, in ink

**Lane** Art · **Branch** `queue/q127-close-ups-in-ink` · **Version** none · **Decision** none

## Why

The owner, on the match show's opening picture: *"The painting here doesn't seem to be the correct style."* Version 403 replaced that hall with the one the matches are drawn in. The close-ups between the matches still look like the old painting: brush strokes on the gong, soft modeling on the hand and the faces, hardly any line. Side by side with a lockup or a chop they come from another hand. It's [backlog 239](../BACKLOG.md).

## Read first

- [Backlog 239](../BACKLOG.md), and D238 in [DECISIONS](../DECISIONS.md): ring action is inked.
- The four to redraw, in `packages/web/art/flashes/`: `bell.webp`, `count.webp`, `crowd.webp`, `crowd-thin.webp`. The target to match, in the same folder: `lockup.webp`, `chop.webp`, `mat.webp` and `nearfall.webp`, with their wrestlers laid on (play one show on [payoffwrestling.com](https://payoffwrestling.com/), week 4 of a new career, with Motion on).
- [Backlog 235](../BACKLOG.md) for how the referee's skin was made to match.

## What to make

Four masters at 1920 × 1152, opaque WebP, same file names, same composition:

1. **The bell.** The gong, the hammer and the timekeeper's cuffed hand stay where they are, because `bell-burst.webp` is laid over the strike. Flat brass in three or four tones with inked rings, no brush texture.
2. **The count.** The referee's hand on the mat, in the referee's own skin tone from the match pictures, with the same heavy outline as the wrestlers' hands.
3. **The crowd on its feet,** with the same people in the same places.
4. **The thin house,** with the same two regulars.

The line's weight, the number of tones, the palette and the light come from `lockup.webp`. The hall behind has the same girders, lamps, brick and seats as `nearfall.webp`.

## Deliver

`design/close-ups-in-ink/`: the four masters; a sheet for each that shows today's picture, the new one and a lockup from the game side by side; the four again at 390 px wide, the size a phone shows them; and a README that opens with the sheets.

Leave `packages/web/art/flashes/` and all game code alone. The release owner puts them in.

## You decide

Faces, clothes and folds. Try two line weights for the bell at a small size first, keep one, and say why.

## Ask

Nothing. If one won't come right, deliver the rest and say so.

## Done when

- Beside a lockup, each looks like the same artist's work.
- `bell-burst.webp`, laid on the new bell at full size, still sits on the point of the hammer.
- Nobody in the crowd looks like a real person.
- `pnpm check:docs` passes. Only `design/` and the report change, so end the last commit's subject with `[skip ci]`.

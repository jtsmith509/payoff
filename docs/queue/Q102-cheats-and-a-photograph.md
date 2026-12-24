# Q102 · Cheating in full view, and a photograph

**Lane** Art · **Branch** `queue/q102-cheats-and-a-photograph` · **Version** none · **Decision** none

## Why

[backlog 96](../BACKLOG.md) lists the owner's next five picture collections, in order. These are the first two. When they were written the page had no room for them. Large pictures now load as separate files, so the old limit is gone.

## What to make

1. **The cheats, in full view.** A regular at ringside points at a foul the referee has missed. The woman in red points first. Two house sizes, thin and full. For a foul the crowd could see, never one it couldn't.
2. **The agent sends a photograph.** A publicity envelope, the portrait sliding out, its reversed impression on the tissue, a grease-pencil crop, and the cropped picture back on the bill. Use portraits already in the game.

Read `packages/web/art/regulars/README.md` for the people, the light and the sizes. Ringside action is drawn in ink and places stay painted (D238).

## Deliver

`design/regulars-two/`: the finished files at the sizes the game uses, a phone and a desktop study of each in its place in the show or the paper, a README with bytes for each file, and the moment in the game that would use it. No game code.

## You decide

Composition, and which of two takes is better. Say why.

## Ask

A new named character.

## Done when

- The people match the Regulars already in the game, seen side by side.
- Nothing is cut off at 320 px, and the pointing hand reads at that size.
- `pnpm check:docs` passes.

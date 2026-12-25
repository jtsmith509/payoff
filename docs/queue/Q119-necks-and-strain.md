# Q119 · Heads that belong to their bodies

**Lane** Art · **Branch** `queue/q119-necks-and-strain` · **Version** none yet · **Decision** none

## Why

The owner has said it four times: "The heads are terrible on this page." "The pasted on heads." "Some of the faces still are not blending well." "Looks like we still have some realistic head art on animated bodies." It's the first thing a skeptic would point at ([backlog 182](../BACKLOG.md)).

Look at [the six wide drawings as they are](../../design/ringside-necks/today.jpg) and [the lock-up's joins](../../design/ringside-necks/lock-up-joins.jpg). Two things give it away:

1. **A second neck.** Each body in the lock-up was painted with its own cut neck, and the head sits forward of it. The end of that neck shows behind both men's ears.
2. **One calm face for everything.** The man being choked in *hold* and the man pinned in *near fall* wear the same steady look as on their portrait.

## What to make

**This run: a trial, then stop.** Usage is short, so the owner sees the trial before the whole set is painted.

1. **The lock-up's necks.** Repaint the neck and collar of side A and side B for all five builds, in the ink and skin layers, so one neck runs from the shoulders into the jaw. The head then covers the whole joint. Move the head's chin, crown and turn in the manifest to sit on it.
2. **A straining face for eight heads.** Teeth set, brow down, eyes on the opponent, drawn in the same ink and at the same size and anchors as the head it stands in for, in both views. Use `m-heavy-37p-05`, `m-heavy-37p-03`, `m-light-30s-06`, `abe-slade`, `flash-radford`, `w-lean-u30-01`, `w-strong-u30-01` and one masked man of your choice (a mask strains at the mouth and eyes only).

**After the owner's yes** (the report will say `State: go on`): the same for *strike*, *hold*, *comeback*, *cheat* and *near fall*, then straining faces for the other 87 heads.

## Files

Start from `origin/main`. It holds the newest body layers and the clean-up in `packages/web/art/body-layers.ts` (Version 378, live since 2026-12-25).

- Masters and manifest: `packages/web/art/flashes/` (1920 × 1152 WebP). Straining heads go in `packages/web/art/flashes/heads-strain/`, named as in `heads/`.
- Rebuild with `pnpm -s art:flashes`. Look with `?sheet` on the address and `window.__flashSheet.render(id, a, b)`, as [the inked heads' README](../../design/inked-heads/batch/README.md) shows.
- The rules for layers, tone and shade are in `packages/web/art/finishes/COMPOSITE.md` and [the flash brief](../art/FLASH-BRIEF.md). Skin is measured from grey 208.
- A README and before-and-after sheets in `design/ringside-necks/`, at 480, 865 and 1,440 px wide.

Leave the game's code alone. The release owner wires in the straining heads.

## You decide

How the neck is painted, how far each head moves, and which holds want the straining face. Say why.

## Ask

A change to anybody's portrait, or to a pose.

## Done when

- At 1,440 px, no second neck, gap, halo or hard edge shows on any of the lock-up's ten bodies, with the lightest and the darkest skin.
- Each straining face is plainly the same person beside his own portrait at 200 px.
- `packages/web/test/body-layers.test.ts` and `flash-index.test.ts` pass, and `pnpm check:docs` passes.
- The report says `State: ready` with the sheets linked. Then stop.

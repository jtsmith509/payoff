# Q8 · The last six finish views in ink

**Lane** Art · **Branch** `queue/q8-finish-views` · **Version** 282 · **Decision** I415 · **Browser checks** 820–829

## Why

Wrestling action is drawn in ink and places stay painted (D238). Version 269 drew the slam, the knee drop, the decision and the submission. Six finish pictures still have only the old painted figures: **`belt-1`, `belt-2`, `stoppage-1`, `stoppage-2`, `called_off-1` and `called_off-2`** ([backlog 110](../BACKLOG.md#110-faces-that-belong-in-the-action-raised-2026-12-18)). The style is already approved, so this is a batch, not a new look.

**Q10 comes first.** It puts inked heads on every finish picture. Start from `queue/q10-finish-heads` if it's ready and not in `main` yet.

## Read first

- `docs/art/README.md`, and open all four approved paintings
- `packages/web/art/poses/README.md`, for layers, sizes and packing
- `design/finish-poses/style-check-ink-2/README.md` and `design/finish-poses/batch/README.md`, which are the look to match
- `packages/web/src/ringside-poses.ts`, `finish-plan.ts` and `finish-draw.ts`

## What to draw

- **Three drawings per view,** as in the first batch: the lead-in, the moment, the settle.
- **Keep the meaning exact.** A belt is raised only by a champion. A stoppage is the referee ending it with a wrestler who can't continue. A called-off match has no winner, and nobody celebrates.
- **Lit skin and faces stay flat.** Screen and grain go in the shadows and on the mat. Skin is muted ochre and tan, highlights are matte cream, shadows are navy or warm brown.
- **Each reads in silhouette at 200 px.** Clear gaps between bodies, hands and feet inside the frame.
- **Keep each face recognisable** as its portrait, in the hand of the inked heads (I403).

**Who to draw.** Count which portrait and build pairs reach these six views most often over 20 new Promotion Mode careers. Choose from the top of that list, so the drawings get seen. Include at least two women's division views and one giant.

## Wiring

Follow the first batch: named layers, hashed WebP beside the other finishes, and the complete painting whenever a layer is missing or late. The self-contained page must stay under 3 MiB.

## Files

`packages/web/art/poses/`, `packages/web/art/derive-poses.ts`, `packages/web/src/ringside-poses.ts`, `finish-plan.ts`, tests, `smoke.cjs`, `design/finish-poses/batch-2/`, and the docs below.

## You decide

Casting from the count, poses, and which view to start with.

## Ask

Any change to the approved style, or a view that can't be drawn without changing what the finish means. Finish the other views first.

## Done when

- All six are drawn, wired and shown at 200, 480 and 720 px, held and in motion, in `design/finish-poses/batch-2/`, beside the first batch.
- Checks cover each view's inked picture and its painted fallback.
- **The report says how often a player sees ink.** Over the same 20 careers, give the share of finishes shown in ink before and after. If it's low, compare drawing more pairs with drawing one inked body for each build that takes any inked head, and say which you'd do.
- `pnpm check` and the whole browser suite pass.
- I415 is in `docs/DECISIONS.md`, and backlog 110 and the poses README are current.

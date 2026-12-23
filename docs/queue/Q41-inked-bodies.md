# Q41 · One inked body for each build

**Lane** Art · **Branch** `queue/q41-inked-bodies` · **Version** 305 · **Decision** I438 · **Browser checks** 1070–1079

## Why

Wrestling action is drawn in ink and places stay painted (D238). So far each inked finish is drawn for one named pair, and few games ever book that pair. Q8 counted it over 20 careers of eight years: **18 of 1,920 featured finishes (0.94%)** show a fully inked picture. The rest put an inked head (I417) on an older painted body.

Q8 recommended bodies that take any wrestler's inked head. The same count says where to start:

| Finish | Featured | Both wrestlers heavy or light | Share of all 1,920 |
|---|---:|---:|---:|
| Decision | 1,002 | 931 | 48.5% |
| Belt | 588 | 566 | 29.5% |
| Called off | 330 | 304 | 15.8% |

Two builds, heavy and light, in three finishes reach about 94% of what a player sees.

**Start from `origin/release-next`.** It holds Q8 and Q10.

## Read first

- `docs/art/README.md`, and open all four approved paintings
- `packages/web/art/poses/README.md`, for layers, sizes and packing
- `design/finish-poses/batch/README.md` and `batch-2/README.md`, which are the look to match
- `design/finish-heads/README.md`, for how an inked head sits on a body
- `packages/web/src/ringside-poses.ts`, `finish-plan.ts` and `finish-draw.ts`

## What to draw

1. **Prove the neck first.** Draw the decision's raised hand for a heavy winner against a heavy loser. Put six different heads on each body, the darkest and the widest among them. Look at 200, 480 and 720 px, held and in motion. Go on only when no neck shows a gap, a double line or a change of skin tone.
2. **The decision,** both views. A heavy and a light winner, a heavy and a light loser.
3. **The belt,** both views, the same four bodies.
4. **The called-off match,** both views, the same four bodies.

- **Three drawings per view,** with the timing the first two batches use.
- **Any winner works beside any loser.** Heavy with light has to read as well as heavy with heavy, with clear space between them at 200 px.
- **Skin and trunks stay as separate layers,** so the game can colour them for each wrestler.
- **Keep the meaning exact.** Only the new champion touches the belt. In a called-off match nobody celebrates. The loser of a decision is beaten and unhurt.
- **Lit skin stays flat.** Screen and grain go in the shadows and on the mat.
- **The bodies are nobody in particular.** No tattoos, scars, masks or costume that belongs to one man. The head says who he is.

## Wiring

- The named pairs already drawn still come first. Then the new bodies. Then the picture as it is now, when a layer is missing or late.
- A masked wrestler's head already carries his mask. Check three of them.
- A giant or a women's division pair keeps today's picture until its bodies are drawn.
- Files sit beside the other finishes as hashed WebP. The page stays under 3 MiB. Say what the new files add for a player who sees ten different finishes.

## Files

`packages/web/art/poses/`, `packages/web/art/derive-poses.ts`, `packages/web/src/ringside-poses.ts`, `finish-plan.ts`, `finish-draw.ts`, `finish-load.ts`, tests, `smoke.cjs`, `design/finish-poses/bodies/`, and the docs below. In `main.ts`, touch only the finish loading and the `?sheet` page.

## You decide

The poses, how the referee's hand meets each winner's wrist, and how the layers are named and packed.

## Ask

A neck that can't be made to fit in step 1 after two real tries. Show both tries and say which finish could go without. Finish the wiring for the ones that work.

## Done when

- All three finishes are drawn for the four bodies and shown in `design/finish-poses/bodies/` beside the first two batches, held and in motion, at three sizes. If time runs out, finish the decision completely before starting the belt.
- **The report gives the share of finishes fully inked before and after,** over the same 20 careers as `design/finish-poses/batch-2/careers.csv`. The aim is 90%. It also names what's left, with counts, so the next batch can be the giant or the women's division.
- Checks cover each finish with bodies and two different pairs, a mask, a missing layer, a late one, and a named pair that's unchanged.
- Results and saves don't change. `pnpm check` and the whole browser suite pass.
- I438 is in `docs/DECISIONS.md`, and backlog 110 and the poses README are current.

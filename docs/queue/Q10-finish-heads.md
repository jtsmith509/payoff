# Q10 · Inked heads in the finish pictures

**Lane** Art · **Branch** `queue/q10-finish-heads` · **Version** 284 · **Decision** I417 · **Browser checks** 840–849

## Why

The owner saw a realistic painted head on a drawn body when the referee raised the winner's hand (2026-12-22). Version 270 (I403) gave all 95 portraits an inked head, but only the six wide match flashes use them. The finish pictures still put a recoloured painting on every body, except for the few pairs in `ringside-poses.ts`. The owner has asked for wrestling action in ink (D238).

A trial put the inked heads into all twelve finish pictures and they fit: [now, and with the inked heads](../../design/finish-heads/trial.jpg). It needs no new drawings.

## Read first

- I402 and I403 in `docs/DECISIONS.md`, and `design/inked-heads/batch/README.md`
- `packages/web/src/flash-plan.ts`, for how a flash swaps in the inked head and falls back
- `packages/web/src/finish-plan.ts`, `finish-draw.ts` and `finish-load.ts`
- The `?sheet` page's `__finishSheet.render` in `packages/web/src/main.ts`, which draws any finish for any two wrestlers

## What to build

- **Every finish picture uses the inked heads,** for every pair: the decision, belt, submission, knee drop, slam, stoppage and called-off match, in the match show and on the results page. Wrestler A takes the view that looks right and B the view that looks left. The trial tried both ways round, and this one looks at the opponent or the referee.
- **Set the tilt for each picture.** The trial kept the painted heads' angles. Check each build in each picture and give the inked head its own angle where the neck doesn't meet the shoulders. The called-off match needs it most.
- **Fix the pale patch behind the neck.** The strips have a light edge at the back of the neck, and the recolour turns it cream. It stands out on the 15 darkest heads. The flashes use the same recolour, so check them too. Tone it down without dulling the light on the face.
- **Keep the painted head only for a failed file.** Wait for a strip that's still loading, as the flashes do. A picture never swaps heads once it's on screen, and a slow file never holds up the show or the results.
- **The fully drawn pairs still win.** The casts in `ringside-poses.ts` play as they do now.
- **Look for any other painted head on a drawn body** in the match show, the results and the Courier. Fix it if it uses the same path. Report it if it doesn't.

## Files

`packages/web/src/finish-plan.ts`, `finish-draw.ts`, `finish-load.ts`, `flash-plan.ts`, `packages/web/art/finishes/`, `packages/web/art/flashes/`, their tests, `smoke.cjs`, `design/finish-heads/`, and the docs below. In `main.ts`, touch only the finish and flash loading and the `?sheet` page, because the Build lane is working in that file.

## You decide

Angles, how the neck is toned down, and how the two pictures share the loading code.

## Ask

A head that can't be made to fit without a new drawing. Finish the rest first and name it.

## Done when

- `design/finish-heads/` shows all twelve pictures before and after at 200 and 720 px, all five builds in each, and every one of the 15 darkest heads once.
- Checks cover a finish in the show and on the results page with inked heads, a strip that fails, a strip that's late, and a fully drawn pair that's unchanged.
- The self-contained page stays under 3 MiB, and results and saves don't change.
- `pnpm check` and the whole browser suite pass.
- I417 is in `docs/DECISIONS.md`, and backlog 110 and 126 are current.

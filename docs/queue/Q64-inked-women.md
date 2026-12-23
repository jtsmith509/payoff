# Q64 · The women's finishes, inked

**Lane** Art · **Branch** `queue/q64-inked-women` · **Version** 323 · **Decision** I456 · **Browser checks** 1260–1269

## Why

Wrestling action is drawn in ink (D238). [Q41](Q41-inked-bodies.md) drew bodies that take any man's head. The women still get an inked picture only when one named pair meets. Q41's 20 careers never featured a women's match, so nobody knows how often a player sees the old one.

**Start from `origin/release-next`.** It holds Q41.

## Count first

Play 20 careers of eight years with at least six women on the roster, on the booker's picks. Count the featured finishes with a women's match, by finish and by build. Then play five more with a women's match in the main event every month. Put both counts at the top of the report.

**If fewer than 1 in 200 featured finishes is a women's match in the first count and the second shows nothing broken, draw the decision only.** Otherwise draw all three.

## What to draw

1. **The decision,** both views: the winner's raised hand and the beaten opponent.
2. **The called-off match,** both views.
3. **The belt,** both views. Only the new champion touches it.

- One body for each build the roster has. If one body serves them all at 200 px, one is enough.
- The one-piece suit, laced boots and short set hair of 1952, drawn as athletes at work. The same weight, sweat and strain as the men's drawings, and the same framing. Nothing posed for the viewer.
- Whole figures, as Q41 ended up doing. Its five notes on shoulders, knees, the fist, the referee's face and the body apply here too.
- Skin and suit stay separate layers. The head says who she is.

## Files

`packages/web/art/poses/`, `packages/web/art/derive-poses.ts`, `packages/web/src/ringside-poses.ts`, `finish-plan.ts`, `finish-draw.ts`, `finish-load.ts`, tests, `smoke.cjs`, `design/finish-poses/women/`, and the docs.

## You decide

The poses, how many builds are needed, and how the layers are named.

## Ask

A neck that can't be made to fit after two real tries. Show both.

## Done when

- Six women's heads sit on each body with no gap, double line or change of skin tone at 200, 480 and 720 px.
- The new files stay under 1.2 MB beside the page, and the page stays under 3 MiB.
- A missing or late layer still falls back to the picture as it is now.
- `pnpm check`, `pnpm build:web` and the finish checks pass, in Chromium and WebKit. I456 is in `docs/DECISIONS.md`.

# Q63 · The giant, inked

**Lane** Art · **Branch** `queue/q63-inked-giant` · **Version** 322 · **Decision** I455 · **Browser checks** 1250–1259

## Why

Wrestling action is drawn in ink (D238). With [Q41](Q41-inked-bodies.md) in, 1,804 of 1,920 featured finishes over 20 careers show an inked picture. All 116 that don't have a giant in them: 71 decisions, 23 called-off matches and 22 belts. A giant is somebody the player paid to see, so the old painted body shows up on the nights that matter most.

**Start from `origin/release-next`.** It holds Q41.

## Read first

- `design/finish-poses/bodies/README.md` and `drawings.webp`, the look to match
- The answer at the end of `docs/queue/reports/Q41.md`. Its five notes on shoulders, knees, the fist, the referee's face and the body apply here too.
- `packages/web/art/poses/README.md`, for layers, sizes and packing
- `packages/web/src/ringside-poses.ts`, `finish-plan.ts` and `finish-draw.ts`

## What to draw

A giant's body for each finish, both views, three drawings a view, in this order:

1. **The decision.** A giant winning and a giant beaten.
2. **The called-off match.** Nobody celebrates.
3. **The belt.** A giant champion and a giant losing it. Only the champion touches the belt.

- **He's big, not wide.** A head and a half taller than a heavyweight beside him, with long arms, large hands and a heavy brow line left to the head art. The referee reaches up to raise his hand.
- **He works beside every body we have,** heavy, light and another giant. Leave clear space between them at 200 px, and keep both heads in the frame at 320 px.
- **Draw whole figures,** as Q41 ended up doing.
- Skin and trunks stay separate layers. Lit skin stays flat. No tattoos, scars or costume that belongs to one man.

Do the decision first. Look at it at 720 px beside Q41's heavy winner with the captions covered. Go on when you can't tell which is new.

## Files

`packages/web/art/poses/`, `packages/web/art/derive-poses.ts`, `packages/web/src/ringside-poses.ts`, `finish-plan.ts`, `finish-draw.ts`, `finish-load.ts`, tests, `smoke.cjs`, `design/finish-poses/giant/`, and the docs.

## You decide

The poses, how much taller he stands inside that frame, and how the layers are named.

## Ask

A height that can't fit both heads at 320 px after two real tries. Show both.

## Done when

- The same 20-career count is run again. Say how many of the 1,920 finishes are inked now, and why any are left.
- The new files stay under 1.2 MB beside the page, and the page stays under 3 MiB.
- Six giants' heads sit on the new body with no gap, double line or change of skin tone at 200, 480 and 720 px.
- A missing or late layer still falls back to the picture as it is now.
- `pnpm check`, `pnpm build:web` and the finish checks pass, in Chromium and WebKit. I455 is in `docs/DECISIONS.md`.

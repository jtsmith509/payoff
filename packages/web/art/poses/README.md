# The first three scenes

See the [four approved paintings](../../../../docs/art/README.md) before drawing or reviewing anything. The owner approved these scenes for Version 248 under BACKLOG 101 and 110. Compare at 200, 480 and 720 px across, in motion and on the held drawing.

| Painting | Role A | Role B | Action |
| --- | --- | --- | --- |
| `strike` | `m-heavy-37p-06`, heavy | `m-heavy-u30-06`, heavy | Windup, forearm, recoil |
| `hold` | `abe-slade`, giant | `flash-radford`, light | Arm lock, reach |
| `tap-1` | `abe-slade`, giant | `flash-radford`, light | Arm lock, reach, tap |
| `knee-2` | `midnight-condor`, light | Outside the frame | Wrist, lift, decision |
| `knee-2` | `w-strong-u30-01`, strong | Outside the frame | Wrist, lift, decision |

The first pair is a visual match to the Stroud–Slade screenshot. The screenshot did not include a save or portrait IDs. Use the actual participants' portrait keys and builds in the order shown. Names can change. The raised hand also covers `slam-2` and `decisive-2`, which share `knee-2`.

The submission comparison is staged. Current games don't record a deciding hold for Slade. A working hold cuts from the grip to Radford reaching out, with the referee watching. Only a report with a deciding submission gets the third drawing. Don't change a decision to show the art.

## Making the playing copies

Each numbered 1920 × 1152 drawing has a body layer and a layer for each visible wrestler's head, neck and shoulder. Align them on the full canvas. The single referee layer behind the arm lock stays in place through all three drawings. The two rooms are `hall` and `thin`. The cage stays in front. From `packages/web`, run `pnpm exec tsx art/derive-poses.ts` to make `derived/index.json`, the 720 × 432 rooms and 720 × 1296 strips of figures and clothing. Check the clothing outlines against all three positions when revising a master. Only the hashed WebP copies go beside the finishes in the build.

## Still using the earlier paintings

- Other casts of the scenes above, including a reversal of either pair. A missing layer also leaves the earlier painting in place.
- Flashes for `chop`, `lockup`, `nearfall`, `comeback`, `cheat`, `bell`, `mat`, `count`, `crowd`, `crowd-hush` and `crowd-two`. A working hold must never show a tap.
- Both views of `belt`, `stoppage` and `called_off`, plus `tap-2`, `knee-1`, `slam-1` and `decisive-1`. Keep the actual finish and result distinct.

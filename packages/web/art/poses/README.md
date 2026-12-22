# Faces in the match show

Read the [art direction guide](../../../../docs/art/README.md) and look at all four approved paintings before drawing or reviewing. D238 keeps the places painted and puts new wrestling action in ink. Compare at 200, 480 and 720 px across, in motion and on the held drawing.

## Finish drawings in ink · Version 269

[Review all twelve drawings, the loops and the faces](../../../../design/finish-poses/batch/README.md). The [approved throw](../../../../design/finish-poses/style-check-ink-2/README.md) keeps its silhouette and all three masks. Keep the lit planes of skin and faces flat. Screen the shadows and the mat.

| View | Role A | Role B | Action |
| --- | --- | --- | --- |
| `slam-1` | `m-heavy-37p-06`, heavy | `m-heavy-u30-06`, heavy | Lift, throw, landing |
| `knee-1` | `midnight-condor`, light | `flash-radford`, light | Rise, knee, cover |
| `decisive-1` | `w-strong-u30-01`, strong | `w-lean-u30-01`, lean | Look down, signal for the bell, salute |
| `tap-2` | `abe-slade`, giant | `flash-radford`, light | Take the wrist, lift, decision |

The first three views hold the middle drawing. Their cuts follow the finish's existing hit time and settle 230 ms later. The submission result holds the last drawing. The comparison is staged because current games give Slade no deciding submission. A working hold ends with Radford reaching and the referee watching. Only a report with a deciding submission gets the tap and the submission result.

## Earlier three-drawing scenes · Version 248

| Painting | Role A | Role B | Action |
| --- | --- | --- | --- |
| `strike` | `m-heavy-37p-06`, heavy | `m-heavy-u30-06`, heavy | Windup, forearm, recoil |
| `hold` | `abe-slade`, giant | `flash-radford`, light | Arm lock, reach |
| `tap-1` | `abe-slade`, giant | `flash-radford`, light | Arm lock, reach, tap |
| `knee-2` | `midnight-condor`, light | Outside the frame | Wrist, lift, decision |
| `knee-2` | `w-strong-u30-01`, strong | Outside the frame | Wrist, lift, decision |

The first pair is a visual match to the Stroud–Slade screenshot. The screenshot did not include a save or portrait IDs. Use the actual participants' portrait keys and builds in the order shown. Names can change. The raised hand also covers `slam-2` and `decisive-2`, which share `knee-2`.

## Making the playing copies

Each numbered 1920 × 1152 drawing has a body layer and a layer for each visible wrestler's head, neck and shoulder. Align them on the full canvas. The single referee layer behind the arm lock stays in place through all three drawings. The two rooms are `hall` and `thin`. The [ink folder](ink/) holds the new drawings and the versions of those rooms lit for the print palette. The cage stays in front.

From `packages/web`, run `pnpm exec tsx art/derive-poses.ts` to make `derived/index.json`, the 720 × 432 rooms and 720 × 1296 strips of figures and clothing. Check the clothing outlines against all three positions when revising a master. Only the hashed WebP copies go beside the finishes in the build.

## Inked heads in flashes (I403)

The [95 flash masters](../flashes/heads/) each hold two drawings of the same portrait in equal cells. A faces right and B faces left. Keep the chin and crown local to each cell and the same in both. The [manifest](../flashes/manifest.json) uses the existing file, portrait, chin and crown fields. Run `pnpm art:flashes` to pack one hashed WebP per key. The derived source rectangle selects the A or B drawing. The compositor aligns chin and crown and applies the existing turn, light and shade. See the [six pictures and turns](../../../../design/inked-heads/batch/README.md).

The complete strike and working hold above still take precedence for the listed pairs. When the show draws a layered flash, a missing, late or unreadable strip leaves that wrestler’s own painted cut-out in place. The finishes keep their own files. The seven inserts have no head layer.

## Still using the earlier paintings

- Other casts and reversals use the earlier bodies, with the new inked heads on wide flashes. If any optional layer is absent, late or unreadable when a beat starts, the complete earlier painting stays in place for that beat.
- The rooms, bodies and inserts for `chop`, `lockup`, `nearfall`, `comeback`, `cheat`, `bell`, `mat`, `count`, `crowd`, `crowd-hush` and `crowd-two`. A working hold must never show a tap.
- Both views of `belt`, `stoppage` and `called_off`. Keep the actual finish and result distinct.

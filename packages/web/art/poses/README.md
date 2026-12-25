# Faces in the match show

Read the [art direction guide](../../../../docs/art/README.md) and look at all four approved paintings before drawing or reviewing. D238 keeps the places painted and puts new wrestling action in ink. Compare at 200, 480 and 720 px across, in motion and on the held drawing.

## Women’s finishes · Version 323

[Both builds, six heads and three sizes](../../../../design/finish-poses/women/README.md) use the same official and timings as the men. The ten additional [master sheets](../../../../design/finish-poses/women/prompts.md) put strong above lean. [The marks](women.ts) fit each wrist or boot to the stage. The red one-piece suit takes the kit colour independently of the hands and skin. A decision and a belt change share the kneeling opponent. The prior named drawings still take precedence.

Rebuild with the command below. The twenty extra files weigh 1,059,984 bytes. Check both views of all three finishes after changing the marks or the WebP settings.

## The giant · Version 322

[Compare six heads, five pairings and eighteen drawings](../../../../design/finish-poses/giant/README.md). The [five masters](../../../../design/finish-poses/giant/prompts.md) each hold the moment above the result. Use the giant cuts for the same named sheets in `bodies.ts`, with a 512 px cell height on either row. Keep the grip in the existing referee’s hand and the boot at the same floor line. The giant on one knee shares two URLs across decisions and belts. This adds ten strips (871,614 bytes) via the same `--bodies` command below.

Only a wave-off puts both wrestlers on their feet. Beside a giant, draw the shorter wrestler and head together at 86% about the centre of that half and y = 402. The room, the official, another giant and the cage stay at full scale.

## Interchangeable bodies · Version 305

[The three finishes, six heads and four build combinations](../../../../design/finish-poses/bodies/README.md) use the actual head strips on both sides. Keep named casts first. The six new views are `decisive-1/2`, `belt-1/2` and `called_off-1/2` for heavy and light wrestlers. Use the requested kind before following aliases. A slam or knee has its own result rules even though its painted fallback is shared. The official lifts one wrist, the new champion alone handles the belt and crossed arms mean neither won.

The thirteen [transparent masters](cels/) are lossless WebP sheets, 1536 × 1024 each. Read each row from left to right. A wrestler sheet carries the heavy build above the light one. A referee sheet carries the moment above the result. The kneeling opponent serves both the decision and the title change. The [cut and placement tables](bodies.ts) use coordinates from the original drawings. Keep each figure whole from its collar to its boots. Align the soles and the grip before setting the chin. See [sources and prompts](../../../../design/finish-poses/bodies/prompts.md).

 From `packages/web` use `pnpm exec tsx art/derive-poses.ts --bodies` for these alone or omit the flag to rebuild all poses. The new index is `derived/bodies.json`. Check for superseded hashed copies before committing a revision.

- The official's three sheets drew him grey and every other picture of him is dark, so `darkHair` in `bodies.ts` inks his hair dark as each figure is cut (I518). A new sheet of him needs its six head positions in `HEADS`.
- Cut the head away along the collar, separate the red cloth, keep the boots and the title plate in their original colours, then fit the figure into its 360 × 432 half. Each role and build has a 1080 × 1296 strip. The rows are successive drawings and the columns are skin, trunks and fixed details. The referee has a 720 × 1296 strip over the two wrestlers. His fingers meet the same wrist on both builds. The cage goes last.
- Skin grey 169 gives the exact head swatch, 29 gives ink. Multiply the cloth separately by the trunks colour or mask swatch. Each anchor records chin x and y on the full stage, height to crown and turn in degrees. Keep the taper below the ear local to these bodies.
- Skin lit above a boot or beside the title plate is followed past the cut, where it's at least five pixels broad, so no strip keeps the painting's own orange. Laces, boots and gold stay in the details (Version 378).
- Use the original hit and hit plus 230 ms, or 250 and 525 ms for a result. Hold the middle drawing of the moment and the last of the result. Keep the whole earlier picture for a beat missing either strip, either body or the official.
- All thirty new files together take 2,350,712 bytes. The game requests just the needed layers. Other builds, other finishes and missing strips retain the previous rules.

## Six more finish views · Version 282

[Compare the held views and loops at three sizes](../../../../design/finish-poses/batch-2/README.md). Each pair has three drawings for the moment and three for the result. The moment holds its second drawing, with cuts at the finish's hit and 230 ms later. The result holds its third drawing, with cuts at 250 and 525 ms.

| Views | A | B | Action |
|---|---|---|---|
| `belt-1`, `belt-2` | `m-heavy-u30-03`, heavy | `m-light-30s-02`, light | The new champion takes the belt and raises it. |
| `called_off-1`, `called_off-2` | `m-heavy-37p-08`, heavy | `m-giant-any-02`, giant | The referee separates the wrestlers and crosses both arms. Neither wins. |
| `stoppage-1`, `stoppage-2` | `w-strong-u30-01`, strong | `w-lean-u30-01`, lean | The referee waves off the bout and checks the seated opponent. |

The stoppage comparison is staged. Only a recorded sleeper finish selects it. A decision with those same wrestlers keeps the first batch's signal and raised wrist. The two rooms are shared across both batches.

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

## Inked heads in flashes and finishes (I403 and I417)

The [95 flash masters](../flashes/heads/) each hold two drawings of the same portrait in equal cells. A faces right and B faces left. Keep the chin and crown local to each cell and the same in both. The [manifest](../flashes/manifest.json) uses the existing file, portrait, chin and crown fields. Run `pnpm art:flashes` to pack one hashed WebP per key. The derived source rectangle selects the A or B drawing. The compositor aligns chin and crown and applies the existing turn, light and shade. See the [six pictures and turns](../../../../design/inked-heads/batch/README.md).

Complete named drawings take precedence. All other layered wide shots and finishes use the inked views. A failed strip permits a painted cut-out on that side. Pending strips keep the ordinary picture waiting. The show can pass over the beat and the results remain usable until the art arrives. The seven inserts have no head layer.

## Still using the earlier paintings

- Casts and reversals without a named or interchangeable drawing use the earlier bodies with inked heads on wide flashes and finishes. If any optional layer is absent, late or unreadable when a beat starts, the complete earlier painting stays in place for that beat.
- The rooms, bodies and inserts for `chop`, `lockup`, `nearfall`, `comeback`, `cheat`, `bell`, `mat`, `count`, `crowd`, `crowd-hush` and `crowd-two`. A working hold must never show a tap.

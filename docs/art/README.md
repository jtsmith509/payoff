# Payoff art direction

**Approved by the owner on December 18, 2026 · D237 · Backlog 101**

**Amended December 22, 2026 · D238 · Backlog 124.** Wrestling action is drawn in ink: an inked 1952 fight poster or
halftone print, with the title screen's empty armory as the reference until an inked action frame is approved.
Places and environments stay painted as below. The Stroud–Slade studies still govern proportions, expression
and contact, not the rendering of action.

Paint Port Quinlan Wrestling as a **1952 American sports magazine with the expression and movement of hand-painted
animation**. The people should look as though they could work this circuit. You should be able to see the brush.

Use all four paintings below for every new piece and revision, from a portrait or ticket to a moving sequence.
Look at them before drawing and compare the result at playing size. Use the closest scene as the starting point.
The four full-size PNGs here are the approved references. Earlier sketches and the art currently in the game
give way to these pictures wherever the visual direction differs.

## Millbrook Armory

![People crossing a slushy street toward the lit doors of the brick armory, with a bridge and mills beyond.](references/millbrook-armory.png)

**Place, light and colour.** The wet street, turned-up collars and shift of light at the door tell us what the
night feels like. The bridge and mills tell us where we are. Keep the winter greys, worn brick and dark coats
quiet enough for two bulbs to lead the eye. Give each town its own landmarks, weather and viewpoint. A summer
matinee can have its own colours and still use light this selectively.

## Bill Stroud and Jake Slade · fist to the chest

![Stroud watches Slade as the fist meets the chest. Slade leans away with one hand coming up.](references/stroud-slade-chest-strike.png)

**Expression and contact.** Follow the line from the shoulder to the fist. The space between the two heads,
the raised hand and the bend of the back sell the impact. Stroud's concentration comes through in the eyes
and closed mouth. Keep the natural jaw and spare marks around the brow. Avoid a jutting chin, clenched rows
of teeth and comic bursts.

## Bill Stroud and Jake Slade · forearm strike

![Stroud closes the distance. The forearm crosses Slade's upper chest and the fist clears the shoulder.](references/stroud-slade-forearm-strike.png)

**Likeness through movement.** The same two wrestlers are recognizable at close quarters. Draw the head, neck
and shoulders together under one light, with the eyes turned into the action. Match skin, edges and shadows
across any layers. Keep the point of contact clear. A referee needs a convincing place to stand and a view of
the action. Both of these tight shots leave the referee out of frame.

## Wrestling on Channel 6

![Beside a television camera marked 6, the interviewer raises an eyebrow as the wrestler leans into the microphone.](references/wrestling-on-channel-6.png)

**Character and storytelling.** The camera, microphone and rope identify the story even with the title covered.
The lifted brow and half-smile give the exchange its timing. Paint hair in groups and faces in a few broad
planes of light and shade. Let expression come from eye contact, posture and the shape of a mouth. Keep the
subdued red robe and tally light as accents. Avoid glassy eyes, pore detail, plastic shine and exaggerated features.

## Applying the direction

- **Draw a specific moment.** Vary the subject, distance and angle across the title, storylines and venues.
  Use period photographs to check details of clothing, equipment and streets. Keep the people and venues fictional.
- **Keep the paint simple.** Use opaque gouache, visible strokes, matte surfaces and selective colour. Let skin
  tones stay distinct under the same light. Check that darker skin and hair separate from the stands. Avoid
  blanket brown washes, electric highlights, glowing edges and uniform artificial wear.
- **Carry it into print.** A publicity portrait can still use two inks and a ticket can be letterpress.
  Preserve the same drawing, light and character when changing the printing process. Keep variable names,
  prices, dates and results in the game's type. Preserve interface contrast in both palettes.
- **Check the actual frame.** Compare the crop on a laptop and phone. A face should read at roster size,
  a move should read in silhouette and a story should read before the title appears. For motion, check both
  full speed and a paused frame. Follow the gaze, neck, hands, masks and rope overlaps through the movement.
  Keep a strong still for Motion off.

## Production briefs

Use the [portrait](PORTRAIT-BRIEF.md), [scene](SCENE-BRIEF.md), [finish](FINISH-BRIEF.md) and
[flash](FLASH-BRIEF.md) briefs for dimensions, layers, naming and delivery. The paintings above govern the
look. Keep these references outside the game assets. Adapting a picture for play, changing how faces are
assembled or replacing a set belongs to its own design and review.

The opening sequence's paintings come from the masters listed in `packages/web/art/derive-intro.ts`. Run
`pnpm art:intro` beside `pnpm art:flashes` after changing a master. It writes hashed WebP copies to
`packages/web/art/intro/derived/`, and the build ships them in `intro/` next to the page.

### The five halls, cut out (I519)

The Office stands each loop hall over its own crowd. The five cutouts in `packages/web/art/halls/` are small
copies of the [route study's plates](../../design/illustrated-route/README.md), with `manifest.json` naming the town each belongs to. Run `pnpm art:halls` after changing one: it trims each to its
building and writes a hashed WebP, no more than 220 × 132, to `halls/derived/`. The build ships them in `halls/` next to the page.

### The road at night (I405)

The [road masters](../../packages/web/art/scenes/) are `road.webp`, `road-snow.webp` and two transparent
layers, `road-car.webp` and `road-beam.webp`. All four measure 2,000 × 480. The road uses ten master pixels
per game unit so the car still travels across the same 200 × 48 frame. The enamel sign has a clear face.
Its route box is `[1252.5, 100, 580, 115]` in master pixels, the same area as `[501, 40, 232, 46]` on the
old 800 × 192 grid. Home sets the day and town together. The week turn adds the hall on a third line.

Run `pnpm art:scenes` to make the 1,500 × 360 copies. Only the build’s hashed WebPs ship. Compare the
[approved study](../../design/road-repaint/style-check/README.md) with the final
[Home crops](../../design/road-repaint/final/home.png) and [December turn](../../design/road-repaint/final/december.png).

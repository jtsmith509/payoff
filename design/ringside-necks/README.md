# Faces and necks at ringside · Q119

## The lock-up

[480 px](lockup-480.jpg) · [865 px](lockup-865.jpg) · [1,440 px](lockup-1440.jpg)

The top frame is the original heavy lock-up. The lower frame pairs the new collars with the straining faces. Both pictures use the wrestlers’ own colours. Look behind the right wrestler’s ear and below the beard on the left.

## The join on each build

[A darkest, B lightest](joins-dark-light.jpg) · [A lightest, B darkest](joins-light-dark.jpg)

Each row compares the same two heads, first on the old bodies and then on the new ones. These crops keep the original expressions so the neck is the only change. They come from 1,440 px frames at one display pixel per sheet pixel. For these checks both head and body use the same swatch, either `#7b4b2c` or `#f3d5b9`. The giant row puts Slade’s bare scalp opposite a gold and black hood to make the two outlines easy to follow.

The neck now narrows under the ear. The ink follows the shoulder uphill and the grey skin carries the shadow from the jaw into the collar, with 208 as the main flat. The top of the neck sits inside the head. The forearm across the throat and the hand behind the other wrestler’s shoulder keep their original positions.

| Build | A chin shift | B chin shift |
| --- | --- | --- |
| Light | 36 left, 28 down | 36 right, 1 down |
| Heavy | 26 left, 34 down | 35 right, 9 down |
| Giant | 15 left, 34 down | 34 right, 2 up |
| Lean | 20 left, 20 down | 32 right, 7 down |
| Strong | 20 left, 24 down | 34 right, 13 down |

Distances are master pixels. The compositor aligns the crown vector before applying the turn. The smaller forward tilt lets the two wrestlers look across the grip. The giant’s taller neck needed more room under the chin on A, while the near forearm already covered B’s jaw.

## All 95 faces

[Portraits and both views at 200 px](faces-200.jpg)

Read each numbered group from the portrait to the two A views, then the two B views. Each pair goes from resting to straining. The face turns inward, with the brow lowered and a narrow flash of teeth. The gold hood on `m-giant-any-mask-02` leaves both the eyes and mouth clear. Only those openings change.

Groups 1–21 are the smiles and smirks, 22–69 the rest of the unmasked men, 70–79 the other masked men, 80–87 the remaining women and 88–95 the approved trial. Look at the gap in Weasel’s teeth (21), the rims of Kruger’s glasses (64) and the gaze through Phantom Terror’s hood (79).

The [95 separate strips](../../packages/web/art/flashes/heads-strain/) keep the 736 × 352 canvas, the 368 px cells, the original alpha and the same chin and crown. The full-frame previews substitute the alternate strips in memory. The game still loads the original expressions.

I’d use strain on both sides of a contested lock-up. In a headlock, chinlock, rope choke or close pin, I’d reserve it for the trapped wrestler. The steady face on the other side helps show who has control. Leave a clean blow for a separate reaction.

## How to read the previews

The game draws at 720 × 432. The three frame sheets show that picture at the indicated widths. The review used the game’s `?sheet` render function with a local canvas and the packed layers, once at the starting commit and once after the rebuild. The earlier [six frames](today.jpg) and [join detail](lock-up-joins.jpg) remain here for comparison.

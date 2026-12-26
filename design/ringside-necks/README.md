# Faces and necks at ringside · Q119

## The other five drawings

| Drawing | Where to look |
| --- | --- |
| [Hold](hold.jpg) | A’s nape meets the shoulder just below the ear. B’s mouth clears the forearm, with the chin still behind the grip. |
| [Near fall](nearfall.jpg) | A leans over the cover. Look behind the ear on the left and between B’s cheek and the raised fist. |
| [Strike](strike.jpg) | The long neck under A’s jaw shortens. B turns back into the crook of the guarding arm. |
| [Comeback](comeback.jpg) | A looks up from the knees. B’s head follows the backward slope of the chest. |
| [Cheat](cheat.jpg) | A bears down over the rope. B has just enough space between the two arms for the eyes and set teeth to show. |

Each sheet pairs the original on the left with the revision on the right. The full frames use the wrestlers’ own colours at 1,440, 865 and 480 px. In the new hold, near fall and cheat frames, only B strains. The two blows keep the original expressions. Below them, compare each build with the original faces held constant. The first pair has A darkest and B lightest, the next reverses the colours. These details come from 1,440 px frames without further scaling.

I drew the collars in navy, tapered the sides under the ears and carried the shadow of the jaw down the tendons. The main grey is 208. I fitted the upper edge inside the head, checking the narrow side of Radford’s jaw as well as Slade’s bare scalp. I left the hands, forearms, ropes and clothing in place. The crown and chin move together to keep the original scale to the nearest master pixel.

### Chin shifts in the five drawings

Each cell gives the horizontal and vertical shift of A, then B, in master pixels. Positive moves right or down. Negative moves left or up.

| Build | Hold | Near fall | Strike | Comeback | Cheat |
| --- | --- | --- | --- | --- | --- |
| Light | −10, 14 / −16, −9 | −39, 3 / 31, −5 | −14, 22 / 26, 17 | −25, 6 / 26, 14 | −18, 15 / −10, 1 |
| Heavy | −6, 18 / −17, −6 | −48, 5 / 6, −5 | −11, 22 / 31, 19 | −27, 9 / 30, 12 | −14, 12 / −12, −3 |
| Giant | −4, 22 / −14, −4 | −42, 0 / −13, −9 | −9, 27 / 32, 20 | −25, 8 / 39, 14 | −10, 17 / −6, −6 |
| Lean | −10, 10 / −17, −34 | −37, 0 / 0, −16 | −14, 12 / 16, 10 | −25, 8 / 39, 7 | −15, 13 / −10, 0 |
| Strong | −11, 11 / −15, −29 | −42, 7 / −4, −9 | −13, 15 / 17, 13 | −29, 9 / 36, 6 | −16, 12 / −12, −2 |

## The lock-up

[480 px](lockup-480.jpg) · [865 px](lockup-865.jpg) · [1,440 px](lockup-1440.jpg)

The top frame is the original heavy lock-up. The lower frame pairs the new collars with the straining faces. Both pictures use the wrestlers’ own colours. Look behind the right wrestler’s ear and below the beard on the left.

### The lock-up join on each build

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

The game draws at 720 × 432. The lock-up trial used the game’s `?sheet` render function with a local canvas. For the five new sheets I ran `window.__flashSheet.render` in Chromium against the built page before and after the rebuild. The review supplied the alternate B strip or the two extreme swatches in memory. Neither substitution changes the game. The earlier [six frames](today.jpg) and [join detail](lock-up-joins.jpg) remain here for comparison.

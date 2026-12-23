# The afternoon of the show

The first study pairs [Mill Street and Water Street with their halls](first-pair.webp) under the approved Millbrook painting. The streets take us a few blocks back, before the doors open. The closer pictures keep the game’s own lettering on the signs.

## From the road to the door

Each row puts the new street on the left and its hall on the right, in order from Monday to Friday. The widths are per picture. The pair sheets use the art before the game sets the lettering.

[390 px](approaches-390.webp) · [720 px](approaches-720.webp) · [1,280 px](approaches-1280.webp)

![The five streets beside the five halls](approaches-390.webp)

## On the booking sheet

These are the first screens in the game, captured at the viewport width shown. The same panorama fits on a phone without cutting off the landmark.

| Stop | The way in | Phone | Tablet | Desktop |
| --- | --- | --- | --- | --- |
| [Port Quinlan](../../packages/web/art/streets/port-quinlan.webp) | The tug is tied up off Water Street. A shower has left the cobbles shining under the marquee. | [390](cards/port-quinlan-390.webp) | [720](cards/port-quinlan-720.webp) | [1280](cards/port-quinlan-1280.webp) |
| [Millbrook](../../packages/web/art/streets/millbrook.webp) | The canal bridge frames the red towers and the stone arch. Two mill hands pick their way past the slush. | [390](cards/millbrook-390.webp) | [720](cards/millbrook-720.webp) | [1280](cards/millbrook-1280.webp) |
| [Fairview](../../packages/web/art/streets/fairview.webp) | The last sun catches the wheel at the fairgrounds and the half-round roof of the rink on Route 9. | [390](cards/fairview-390.webp) | [720](cards/fairview-720.webp) | [1280](cards/fairview-1280.webp) |
| [Cedar Falls](../../packages/web/art/streets/cedar-falls.webp) | From the barber’s step the wind shows twice, in the leaves and in the flag outside the low veterans’ hall. | [390](cards/cedar-falls-390.webp) | [720](cards/cedar-falls-720.webp) | [1280](cards/cedar-falls-1280.webp) |
| [Lone Pine](../../packages/web/art/streets/lone-pine.webp) | The windpump rises out of the mist. The bend in County Road 4 leads to plain boards, red doors and a smoking chimney. | [390](cards/lone-pine-390.webp) | [720](cards/lone-pine-720.webp) | [1280](cards/lone-pine-1280.webp) |

## Painting and production

The [four paintings](../../docs/art/README.md) set the art direction. The [existing halls](../five-halls/README.md) set the buildings. The Library of Congress photographs of [Gloucester harbor](https://www.loc.gov/item/2017855762/) and [a Brockton street corner](https://www.loc.gov/item/2017877374/) helped check the rigging, shop fronts and street clothes. The towns, people and halls in the paintings are fictional.

[Painting prompts](prompts.md) · [Town names and descriptions](../../packages/web/art/streets/manifest.json) · [Q48 report](../../docs/queue/reports/Q48.md)

Run `pnpm art:streets` to derive the five 1,296 × 432 WebPs from the 2,172 × 724 masters. Commit the index and copies together. The build ships the copies beside the page and the offline store keeps only pictures the player sees. If a street is missing, the hall opens at the top as before.

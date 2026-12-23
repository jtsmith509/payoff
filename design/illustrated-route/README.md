# Five nights on the road

**I’d use the painted view from the air.** At 390 px the eye follows one red road from the tug to the windpump. In the printed version the minor roads ask for attention at the same scale. The view from the air also puts the harbor and the mill on the same stretch of water before the player sees either street.

![The finished guide to the five nights in territory 24](views/guide-390.webp)

[See the finished guide at 1,280 px](views/guide-1280.webp) · [320 px](views/guide-320.webp) · [430 px](views/guide-430.webp)

## Two first passes

| A filling station map | Country seen from the air |
| --- | --- |
| ![Printed folding map with five stops at 390 pixels](views/print-390.webp) | ![Aerial painting with the same five stops at 390 pixels](views/air-390.webp) |
| [Printed, 1,280 px](views/print-1280.webp) | [Painted, 1,280 px](views/air-1280.webp) |

## What the game supplies

The numbered positions hold the route together while the town names, halls, nights and crowd lines change. On a wide screen the four lines fit beside the town. On a phone the same entries sit in order beneath the picture.

![The finished aerial route with five illustrated stops, their nights, halls and example preferences](views/guide-1280.webp)

| All four fields empty | The same spaces filled |
| --- | --- |
| ![Blank labels on a phone](views/empty-390.webp) | ![Labels filled for territory 24 on a phone](views/guide-390.webp) |
| [Empty, 1,280 px](views/empty-1280.webp) | [Filled, 1,280 px](views/guide-1280.webp) |

![The guide on a 320 px phone](views/guide-320.webp)

These are the opening tastes of Promotion Mode territory 24 on Jobber. The art gives none of them away. On Veteran the game can leave the crowd line unread until the booker has seen enough shows there. On Champion it stays hidden.

| Night | Town | Hall | What the crowd likes |
| --- | --- | --- | --- |
| Monday | Port Quinlan | Memorial Hall | Big names |
| Tuesday | Millbrook | Armory | Big names |
| Wednesday | Fairview | Sports Arena | Fresh matches |
| Thursday | Cedar Falls | Legion Hall | Heel victories |
| Friday | Lone Pine | Grange Hall | Heel victories |

## A week on the road

A red double ring and **Tonight** pick out the current stop. A check and **Played** mark the ones behind the car. A numbered stop still lies ahead. The words and shapes work without the colour.

| Monday | Wednesday | Friday |
| --- | --- | --- |
| ![Port Quinlan tonight, four dates ahead](views/monday-390.webp) | ![Fairview tonight after two shows](views/wednesday-390.webp) | ![Lone Pine tonight after four shows](views/friday-390.webp) |
| [Monday, 1,280 px](views/monday-1280.webp) | [Wednesday, 1,280 px](views/wednesday-1280.webp) | [Friday, 1,280 px](views/friday-1280.webp) |

[Wednesday at 320 px](views/wednesday-320.webp) · [Wednesday at 390 px](views/wednesday-390.webp)

## Where it sits

I called [`mapSvg`](../../packages/web/src/art.ts) with key `24` and five towns in [loop order](../../packages/engine/src/sim/calendar.ts). The route uses its first five points in the 320 × 200 drawing, finishing at Friday's stop. The week starts at the harbor. The individual pictures follow the [streets](../five-streets/README.md) and [halls](../five-halls/README.md).

| Town | Map point | Landmark to follow |
| --- | ---: | --- |
| Port Quinlan | 156.2, 81.4 | Tug alongside the marquee |
| Millbrook | 247.4, 93.4 | Brick towers, bridge and mill stacks |
| Fairview | 198.0, 151.5 | Ferris wheel beside the half-round rink |
| Cedar Falls | 104.7, 141.0 | Flag, low post and red maple |
| Lone Pine | 86.5, 63.9 | Windpump and red doors under the gable |

For this test only I moved Millbrook to 262, 76 and Lone Pine to 80, 49. The route bends to reach them. The same valley sits beneath both views. Swap a town by replacing its transparent picture and four fields.

| Territory 24 | Two towns moved |
| --- | --- |
| ![Original stopping places](views/guide-390.webp) | ![Lone Pine moved uphill and Millbrook farther east](views/moved-390.webp) |
| [Original, 1,280 px](views/guide-1280.webp) | [Moved, 1,280 px](views/moved-1280.webp) |

## Sizes

**This study adds zero bytes to the game.** If the page loaded the aerial painting and five transparent pictures at master size, that would be **544,330 bytes**. The optional sedan in the wide heading brings it to **575,826 bytes**. That counts the art alone. The typefaces are already in the page. The printed alternative and all the example views stay out of the build.

[Painting prompts and assembly](prompts.md) · [Approved art direction](../../docs/art/README.md)

| WebP master | Pixels | Bytes |
| --- | ---: | ---: |
| [air.webp](plates/air.webp) | 1,122 × 700 | 264,836 |
| [car.webp](plates/car.webp) | 512 × 260 | 31,496 |
| [cedar-falls.webp](plates/cedar-falls.webp) | 512 × 340 | 49,550 |
| [fairview.webp](plates/fairview.webp) | 512 × 340 | 58,484 |
| [lone-pine.webp](plates/lone-pine.webp) | 512 × 340 | 66,780 |
| [millbrook.webp](plates/millbrook.webp) | 512 × 340 | 52,954 |
| [port-quinlan.webp](plates/port-quinlan.webp) | 512 × 340 | 51,726 |
| [print.webp](plates/print.webp) | 1,122 × 700 | 234,442 |

Each link below gives the size in bytes of the study at that width.

| Study | 320 px | 390 px | 430 px | 1,280 px |
| --- | ---: | ---: | ---: | ---: |
| Printed rough | — | [38,190](views/print-390.webp) | — | [230,678](views/print-1280.webp) |
| Aerial rough | — | [42,966](views/air-390.webp) | — | [249,618](views/air-1280.webp) |
| Guide | [49,782](views/guide-320.webp) | [63,430](views/guide-390.webp) | [73,528](views/guide-430.webp) | [268,522](views/guide-1280.webp) |
| Blank | — | [44,296](views/empty-390.webp) | — | [245,668](views/empty-1280.webp) |
| Monday | — | [63,588](views/monday-390.webp) | — | [267,996](views/monday-1280.webp) |
| Wednesday | [50,790](views/wednesday-320.webp) | [64,346](views/wednesday-390.webp) | — | [269,192](views/wednesday-1280.webp) |
| Friday | — | [65,052](views/friday-390.webp) | — | [268,450](views/friday-1280.webp) |
| Two moved | — | [63,410](views/moved-390.webp) | — | [274,724](views/moved-1280.webp) |

## For the owner

Should this open before the first week's ticket prices, or wait for the player to visit the Circuit?

I’d put the filled guide after the draft, with only the crowd lines the difficulty allows. Keep the same road on the Circuit through Friday, checking off each stop as its gate comes in.

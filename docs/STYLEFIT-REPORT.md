# sim stylefit: ring styles that fit (D182 release 3)

Seeds 1–25 (25); engine 0.45.0; STYLE_FIT_SHARE 0.05, none at 6 minutes or less, all of it from 14. Matched seeds: both arms start from the same world, and the booker books every card.

`pnpm sim stylefit --seeds 1-25` (packages/cli/src/stylefit-harness.ts). A fitted bout is one between two styles that fit (Brawler and Technical, the heat; Technical and Aerial, the comeback; Power and Aerial, the finish), by the program's styles, in both arms; it landed when both worked its phase together. Lengths: short (≤ 6 minutes, no room for it), part (7–13) and full (14 or more).

## Road to December (week 40 to the Classic)

| Style rules | Bouts | Mean stars | 4★ bouts | Sellouts | Median cash | Fitted bouts | Landed | Won |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| off | 8270 | 2.355 | 224 | 266 | $150,582 | 1686 | — | 10/25 |
| on | 8270 | 2.369 | 250 | 268 | $150,506 | 1686 | 89% | 11/25 |

Fitted bouts by length: how many, how many landed, the mean factor on the fitting phase when it landed, and the mean stars, without the rules and with them.

| Phase | Length | Bouts (off / on) | Landed | Factor when landed | Mean stars off | Mean stars on | Difference |
|---|---|---:|---:|---:|---:|---:|---:|
| heat | short | 65 / 65 | 0% | — | 1.32 | 1.32 | +0.00 |
| heat | part | 431 / 431 | 89% | 1.127 | 1.84 | 1.88 | +0.04 |
| heat | full | 447 / 447 | 93% | 1.200 | 2.55 | 2.64 | +0.09 |
| comeback | short | 4 / 4 | 0% | — | 1.18 | 1.18 | +0.00 |
| comeback | part | 94 / 92 | 88% | 1.146 | 2.09 | 2.23 | +0.15 |
| comeback | full | 214 / 216 | 94% | 1.200 | 2.84 | 2.93 | +0.09 |
| finish | short | 5 / 5 | 0% | — | 1.30 | 1.30 | +0.00 |
| finish | part | 147 / 147 | 100% | 1.084 | 1.94 | 1.99 | +0.05 |
| finish | full | 279 / 279 | 100% | 1.125 | 2.83 | 2.93 | +0.10 |

## The stock world, one year

| Style rules | Bouts | Mean stars | 4★ bouts | Sellouts | Median cash | Fitted bouts | Landed |
|---|---:|---:|---:|---:|---:|---:|---:|
| off | 36805 | 2.288 | 805 | 1451 | $146,760 | 6416 | — |
| on | 36809 | 2.295 | 822 | 1428 | $148,508 | 6415 | 88% |

Fitted bouts by length: how many, how many landed, the mean factor on the fitting phase when it landed, and the mean stars, without the rules and with them.

| Phase | Length | Bouts (off / on) | Landed | Factor when landed | Mean stars off | Mean stars on | Difference |
|---|---|---:|---:|---:|---:|---:|---:|
| heat | short | 109 / 100 | 0% | — | 1.26 | 1.27 | +0.00 |
| heat | part | 1730 / 1804 | 83% | 1.133 | 1.78 | 1.80 | +0.01 |
| heat | full | 1631 / 1646 | 92% | 1.200 | 2.42 | 2.51 | +0.09 |
| comeback | part | 611 / 567 | 82% | 1.141 | 1.89 | 1.86 | −0.04 |
| comeback | full | 1055 / 973 | 85% | 1.200 | 2.58 | 2.63 | +0.04 |
| finish | part | 614 / 643 | 100% | 1.087 | 1.82 | 1.88 | +0.06 |
| finish | full | 666 / 682 | 100% | 1.125 | 2.56 | 2.62 | +0.06 |


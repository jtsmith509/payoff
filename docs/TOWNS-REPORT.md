# sim towns: a town remembers a feud (D182 release 2)

Seeds 1–25 (25); engine 0.44.0; REPEAT_BEAT 0.03. Matched seeds: every arm starts from the same world.

`pnpm sim towns --seeds 1-25` (packages/cli/src/towns-harness.ts). The layouts are `sim routes`' (the booker alone; the planner's old layout; the booker's routes), each played without the town rules and with them. A repeat is a town seeing a pair's same beat (the same winner, clean or escaping) in a main event or semi-main on its next visit; the cost is the heat exponent the repeats took. 4★ bouts and sellouts count every bout on every card.

## Road to December (week 40 to the Classic)

| Layout | Town rules | Repeated visits | Heat they cost | Heat going into a blowoff | Longest same beat | 4★ bouts | Sellouts | Blowoffs | Median cash | Won | House | Cash |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| booker | off | — | — | 6.10 | 2.10 | 224 | 266 | 67 | $150,582 | 10/25 | 24/25 | 24/25 |
| booker | on | 21 | 0.63 | 6.10 | 2.10 | 221 | 266 | 67 | $150,576 | 10/25 | 24/25 | 24/25 |
| old | off | — | — | 6.07 | 4.61 | 217 | 259 | 69 | $150,802 | 10/25 | 24/25 | 24/25 |
| old | on | 52 | 1.56 | 6.06 | 4.61 | 217 | 259 | 69 | $150,796 | 10/25 | 24/25 | 24/25 |
| routes | off | — | — | 6.12 | 1.36 | 222 | 258 | 66 | $150,073 | 10/25 | 24/25 | 24/25 |
| routes | on | 41 | 1.23 | 6.11 | 1.32 | 221 | 259 | 66 | $150,026 | 10/25 | 24/25 | 24/25 |

## The stock world, one year

| Layout | Town rules | Repeated visits | Heat they cost | Heat going into a blowoff | Longest same beat | 4★ bouts | Sellouts | Blowoffs | Median cash |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| booker | off | — | — | 6.00 | 2.44 | 805 | 1451 | 560 | $146,760 |
| booker | on | 97 | 2.91 | 6.00 | 2.44 | 799 | 1447 | 560 | $146,713 |
| old | off | — | — | 6.03 | 4.59 | 712 | 1409 | 563 | $143,361 |
| old | on | 281 | 8.43 | 6.02 | 4.58 | 704 | 1404 | 562 | $143,281 |
| routes | off | — | — | 6.06 | 1.35 | 744 | 1460 | 568 | $144,356 |
| routes | on | 192 | 5.76 | 6.04 | 1.31 | 733 | 1429 | 567 | $146,220 |


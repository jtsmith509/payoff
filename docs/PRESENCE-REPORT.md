# TV Presence and the covered towns: harness report (D178, slice 2a)

Engine 0.42.0, ruleset formula-spec-0.3, constants `4708c1cd355c8ddace685328da55d711e6468293992c9d071ccf8c7416eba926`. Wrestling on Channel 6 on 100 territories (seeds 1–100), economy 1, Feud-first and Mixed with the premise rules; the pilot broadcasts weeks 14–26, renewed to week 38. SHIFT = 3.

`pnpm sim presence --seeds 1-100` (packages/cli/src/presence-harness.ts). Arms: **legacy**, no Presence rules; **booker**, the rules and the booker's broadcast pick; **camera**, the rules with the overlooked performer on the microphone whenever he's on the loop card (the booker's bout).

## Presence across the rosters

1400 wrestlers. Correlation with Talk 0.27, with Look 0.34. By letter: A 0%, B 20%, C 60%, D 20%, F 0%.

The authored pair: the breakout's Presence median 67.8, the proven draw's 44.8.

## The verdict by arm

| Arm | Folded | Renewed | Cash up | September house | Won | Breakout on the air, median weeks |
|---|---|---|---|---|---|---|
| legacy | 0% | 67% | 75% | 55% | 29% | 1 of 25 |
| booker | 0% | 63% | 76% | 57% | 31% | 1 of 25 |
| camera | 0% | 50% | 75% | 57% | 25% | 13 of 19 |

## The crossover

The breakout's best booking against the proven draw's: at home (the full signal) and in a town the signal doesn't reach, over the runs where both men are still active (how many). Ratio is the breakout's appeal over the draw's, median.

| Arm | Week | Both active | Breakout at least as good at home | Ratio at home | Draw better somewhere dark | Ratio dark | Breakout's recognition at home | Draw's | Exposure at home | Top three shared, home and dark |
|---|---|---|---|---|---|---|---|---|---|---|
| legacy | 26 | 66 of 100 | 26% | 0.83 | 79% | 0.82 | 0.11 | 0.39 | 0.00 | 2 |
| legacy | 38 | 61 of 100 | 30% | 0.81 | 70% | 0.80 | 0.18 | 0.34 | 0.00 | 2 |
| booker | 26 | 66 of 100 | 24% | 0.80 | 79% | 0.82 | 0.13 | 0.37 | 0.49 | 2 |
| booker | 38 | 61 of 100 | 26% | 0.82 | 70% | 0.79 | 0.22 | 0.30 | 0.72 | 2 |
| camera | 26 | 66 of 100 | 53% | 1.00 | 79% | 0.82 | 0.59 | 0.29 | 0.49 | 2 |
| camera | 38 | 61 of 100 | 49% | 0.99 | 70% | 0.79 | 0.39 | 0.20 | 0.38 | 2 |

## Gates

- PASS: Presence isn't Talk: correlation 0.27 < 0.5
- PASS: booker within 5 points of legacy on renewed (4 points)
- PASS: booker within 5 points of legacy on cashUp (1 points)
- PASS: booker within 5 points of legacy on house (2 points)
- PASS: camera: the breakout at least as good a booking at home by week 26 in at least half the runs (53%)
- PASS: camera: the draw the better booking somewhere dark as often as without the rules, within 5 points (79% vs 79%)
- PASS: booker crosses over at home in fewer runs than camera (24% vs 53%)

## Reading it

- **Presence is its own grade.** It tracks Look more than Talk (0.34 against 0.27), and most of it is the camera term, so a good talker can read C and a quiet wrestler B. A fifth of each roster reads B, none A: the authored overlooked performer (median 67.8) is the one the scenario means to stand out.
- **Left to the booker, the rules barely move the run.** Renewal 63% against 67%, cash up 76% against 75%, the September house 57% against 55%. The shift is a redistribution around the roster's average, so the house doesn't grow just because the show is on, and the booker's broadcast pick, which 2a leaves alone, almost never puts the overlooked man on (a median of one week).
- **Putting him on is the crossover.** Interviewed whenever he's on the loop card (on 13 of a median 19 episodes, against one under the booker), he passes the proven draw's recognition at home by week 26 (0.59 against 0.29) and is at least as good a booking there in 53% of the runs where both are still active, against 24% under the booker. The median ratio of his best booking to the draw's goes from 0.80 to 1.00.
- **It costs the pilot something.** The camera arm renews 50% of the time against legacy's 67%: the interview slot that sells the booker's best feud goes to a man without heat. That's the trade 2b should put in front of the player: a better draw at home next year against the station's verdict this one.
- **Where the signal doesn't reach, nothing changes.** The proven draw is the better booking somewhere dark in 79% of runs in every arm, with or without the rules: that's his heat, which Presence doesn't touch.
- **Heat dominates.** `SHIFT` at 3, 4 and 6 gave the same crossover rate: the shift decides the close calls, and most bookings aren't close. So the overlooked performer crosses over where he's well matched; a player who wants him drawing needs a feud for him too, which is slice 1's premises.
- **The AI office loses one of the two men in about a third of runs** (66 of 100 have both at week 26, 61 at week 38): an injury, a jump or a release. The crossover is counted where both are there to compare; on the page the owner can keep them.
- **By week 38 the camera arm's edge narrows** (49%): renewed runs carry on, but the runs that lost the station fade off the air (home exposure 0.38 against the booker's 0.72), and recognition fades with them.

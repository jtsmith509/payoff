# sim finishes: falls, draws and stipulations (D207)

Seeds 1–100 (100); engine 0.63.0. Each seed is a new sandbox year (a new game's rules: Harbor City's style, the premise, town, style-fit and settled rules, the hall and admission rules; the office's draft), the booker booking every card, played without the finishes rules and with them from the same start.

The booker's habits: P_DRAW 0.65 between men within 15% of each other's Star Power, P_TITLE_DRAW 0.300, P_FALLS 0.5, P_SWEEP 0.44, P_FALL_APIECE 0.2, P_STIP 0.5, loser leaves town never on the roster's top 3 Star Powers. The rules: SWEEP_STARS 0.97, SWEEP_TRANSFER 1.25, PACED_STAMINA 2.

`pnpm sim finishes --seeds 1-100 --setup 1-3000` (packages/cli/src/finishes-harness.ts).

**Passed.**

## The booker's mix, under the rules

| Measure | Measured | Target | Iowa, 1950–58 | |
|---|---:|---:|---:|---|
| Time-limit draws, of all bouts | 8.8% | 7.0%–11.0% | 9.2% | ✅ |
| Two out of three falls, of main events | 47.9% | 40.0%–60.0% | 50.0% of all results | ✅ |
| Falls won 2–1 | 71.0% | 60.0%–74.0% | 63.0% | ✅ |
| Falls won 2–0 (straight falls) | 24.2% | 20.0%–32.0% | 25.0% | ✅ |
| Falls drawn 1–1 | 4.8% | 4.0%–8.0% | 6.0% | ✅ |
| Big-show title matches drawn | 8.6% | 6.0%–20.0% | 12.0% of world title matches | ✅ |

No-DQ, cage and loser-leaves-town matches: 1052, of which 0 off a big show's blowoff. Draws booked as a blowoff, under 20 minutes, or past 30 on the loop: 0. ✅

## Paired effects, the same seeds without and with the rules

| Rules | Bouts | Gate per show | Mean stars | Tentpoles with a 5★ match | Star Power spread (s.d.) | Blowoffs | Heat exponent at a blowoff | Folded |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| off | 134143 | $2,358 | 2.235 | 0.0% (0/95) | 193.4 | 2269 | 5.485 | 6/100 |
| on | 133268 | $2,372 | 2.217 | 0.0% (0/94) | 201.0 | 2277 | 5.515 | 6/100 |

The tentpole's 5★ target (10–25% of elite tentpoles, D111) is the 30-year calibration's measure; a first year's tentpoles are not elite, so this column compares the arms only.

## The paced check

A pair of mean Physicality P (Storytelling and Persona 60), main event, six bouts, even shares: BUILD at 60 minutes paced against BUILD at 20 minutes, a single fall.

| Physicality | 20 minutes | 60 minutes, paced | Expected | |
|---:|---:|---:|---|---|
| 85 | 1.178 | 1.178 | at least equal | ✅ |
| 90 | 1.178 | 1.178 | at least equal | ✅ |
| 35 | 0.937 | 0.124 | below | ✅ |
| 40 | 1.178 | 0.159 | below | ✅ |

## Setup under the rules

Seeds 1–3000 (3000): Road to December's start and a new sandbox, each ticked one week. ✅ every first week legal.


## The 30-year calibration under the rules

`pnpm sim harness --seeds 1-100 --finishes on --workers 3` against the same command without `--finishes` (the command in `docs/CALIBRATION-REPORT.md`'s header), engine 0.63.0, and again on seeds 101–200. The stock world's booker books every card under the rules, so draws, falls and the blowoff stipulations reach its tentpoles too.

| Measure | Target | Seeds 1–100, off | on | Seeds 101–200, off | on |
|---|---|---:|---:|---:|---:|
| Measures meeting / missing | | 21 / 2 | 22 / 1 | 18 / 5 | 21 / 2 |
| A 5★ match at an elite tentpole | 10–25% | 20.0% ✅ | 15.7% ✅ | 18.6% ✅ | 24.8% ✅ |
| ≥ 4★ share, ordinary cards | 2–5% | 2.21% ✅ | 2.44% ✅ | 1.86% ❌ | 2.24% ✅ |
| Star median, ordinary cards | 1.5–2.5★ | 2.00★ | 1.75★ | | |
| In-ring double-crosses a territory-year | 0.10–0.20 | 0.203 ❌ | 0.224 ❌ | 0.240 ❌ | 0.226 ❌ |
| Occupancy at launch, owner pricing | 40–80% | 80.2% ❌ | 79.5% ✅ | 80.2% ❌ | 79.5% ✅ |
| Weak owners folding in years 3–15 | 20–50% | 23.1% ✅ | 38.5% ✅ | 35.1% (❌ on years 1–2) | 40.5% (❌ on years 1–2) |
| Base runs folded | reported | 16/100 | 22/100 | 22/100 | 26/100 |
| Territory-years | reported | 2,699 | 2,551 | 2,527 | 2,455 |

Every band the baseline meets, the rules meet. The double-cross miss is the baseline's own on both seed sets. Folds run higher under the rules on both sets (38 of 200 against 48 of 200, about 1.2 standard errors); the weak-owner fold band holds, so this is reported, not tuned. The designer accepted it on 2026-12-12: no tuning.

## Tuning record

Each change, and why. Only `ai/finishes.ts` moved; the `stipulation.ts` starting values stand.

1. **P_DRAW 0.45 → 0.65, P_TITLE_DRAW 1/8 → 0.3.** The first values were set on a plain sandbox world. On a new game's world (Harbor City's style and the new game's rules, which `sim finishes` plays) the even pairs and big-show title matches are rarer: draws were 6.1% and big-show title draws 3.4%. Retuned on the new game's world, where players meet them: 8.8% and 8.6%.
2. **Loser leaves town never sends away one of the roster's top three Star Powers (LLT_KEEP_TOP 3).** The first calibration under the rules missed two bands: a 5★ match at an elite tentpole fell from 20.0% to 4.7%, and the ≥ 4★ share from 2.21% to 1.66%, with folds 16 → 24. Ratings matched the baseline in a world's first eight weeks and drifted after. Switching the pieces off one at a time on 12 stock seeds × 3 years: without draws or without falls the drift stayed; without the blowoff stipulations it went. Loser leaves town alone carried most of it (main-event Star Power 463 against the baseline's 558 in years 2–3); the cage alone a little (526). The booker was sending his best men out of town for twelve weeks, and their absence emptied the main events. The spec puts loser leaves town on "a feud the booker wants settled for good", which the pass hadn't checked. With the rule, main-event Star Power in years 2–3 is 521 and a tentpole's main event rates 3.76★ against the baseline's 3.77★; the calibration meets its bands (above).

## The storylines under the rules (Task 6)

A new game starts under the finishes rules from 0.63.0. Each storyline's harness ran `--finishes off` and `--finishes on` on the seeds and the strategy its last retune used; a goal whose win rate moved more than a seed or two took a `withFinishes` bar that restores it (`barsOf`, packages/engine/src/play/scenario.ts).

| Storyline | Seeds | Anchor | Off | On, today's bars | Bar under the rules | On, at it |
|---|---|---|---:|---:|---|---:|
| Road to December | 1–100 | the office, 4★ blowoff and 85% of the house | 33 | 37 | a sellout (85% before) | 36 |
| The First Champion | 1–40 | `main`, the defense at 3★ | 18 | 23 | 3.25★ (3★ before) | 18 |
| Wrestling on Channel 6 | 1–40 | the booker, $9,500 | 30% | 28% | unchanged | 28% |
| The Vacant Belt | 1–40 | the best policy (`veteran` at $1.75) | 45% | 50% | unchanged | 50% |
| Three Saturdays | 1–25 | the best Millbrook route (`town2`) | 12 | 15 | Millbrook 2,400 (2,350 before) | 13 |
| Television Bids | 1–40 | Easy's `advice` | 93% | 90% | unchanged | 90% |

Road has no step between 85% and a sellout that lands nearer: 90% also gives 36, and 4.25★ gives 24. Three Saturdays at 2,450 gives 9.

**Seen on the way.** Under the rules Channel 6's booker renews less often (75% to 45% of seeds) and builds less (80 to 68), with the scenario's own win rate unchanged: the station scores the broadcast's finishes lower. On the Vacant Belt the prospect's policies fell (38% to 33% at $1.75) while the veteran's rose, so the gap between the two widened.

**Harness fixes the rules needed.** The TV harness's give-away and tease policies changed a bout's finish but kept a 1–1 fall score, which only a draw may carry: the score now becomes 2–1 with the finish. The belt and Saturdays harnesses' `bookTop` dropped a moved bout's stipulation but kept its fall score; it drops both now. First Champion's `titleOnTop` moved the stipulation with the bout and left the fall score and the length with the slot; the two bouts now swap lengths too when either is a draw or carries a stipulation (a draw needs 20 minutes), keeping the card's total.

**Easy's advice benchmarks.** Bids holds every bar on 101–160 (docs/BIDS-REPORT.md). On Three Saturdays the Millbrook plan now sends his second date, the route that wins under the rules; bar 3 is met, bar 2 missed on both 401–500 and 501–600 by under a seed, recorded by the designer's call (docs/SATURDAYS-REPORT.md).

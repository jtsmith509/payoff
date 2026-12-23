# A week took 16.7% less engine time with all five changes
Build the weekly ring-style lookup first. It saved 9.4% by itself and helped in every round. The billed hometown was close at 8.8%.
Every trial matched all 1,040 weekly saves. At 4× processor slowdown, the living-market browser trial took 299 ms for one week and 637 ms for eight.

## Where the time goes

Each cell gives the median percentage of self samples and the full range across five passes. I ranked functions by pooled samples from all four offices. A sample counts once at the deepest frame. The caller column gives the busiest paths into that frame.

| Function | Called by | All weeks | 1–12 | 40–52 | 196–208 |
|---|---|---:|---:|---:|---:|
| `tick` | Study loop | 17.43 (16.27–19.26) | 22.09 (21.75–24.11) | 14.67 (13.16–17.16) | 16.04 (14.90–17.69) |
| `sha256Hex` | `seedKeyedStream`, `seedStream` | 10.70 (10.27–11.82) | 10.94 (10.91–12.58) | 10.51 (9.75–14.49) | 10.21 (9.22–10.61) |
| Hex output callback | `sha256Hex` | 8.38 (7.61–8.90) | 9.34 (7.80–10.11) | 8.65 (4.83–9.23) | 8.39 (7.32–8.72) |
| `seedKeyedStream` | `profileStream`, `crowdDraw` | 2.39 (1.69–2.46) | 2.37 (1.66–2.49) | 2.41 (1.82–2.97) | 2.12 (1.12–2.47) |
| `resolveMatchModel` | `tick`, `resolveMatch` hook | 2.08 (2.04–2.35) | 3.29 (3.11–3.39) | 1.54 (1.32–2.09) | 1.71 (1.51–1.97) |
| `EstimateBook.observe` | `tick` | 1.95 (1.81–2.13) | 1.11 (0.77–1.48) | 1.76 (1.50–1.86) | 2.73 (2.61–2.93) |
| `card.forEach` bout callback | `tick` | 1.84 (1.36–2.45) | 0.00 (0.00–1.11) | 2.82 (1.28–3.14) | 2.61 (2.00–3.42) |
| `citiesInRegion` | `wrestlerProfile` | 1.75 (1.64–1.88) | 2.09 (1.79–2.23) | 1.71 (1.40–2.15) | 1.55 (1.24–1.88) |
| `RngStream.normal` | `tick`, `dynamicUpdate` | 1.45 (1.28–1.53) | 1.36 (0.80–1.60) | 1.63 (1.17–1.98) | 1.51 (1.07–1.65) |
| Stream word callback | `seedKeyedStream` | 1.38 (1.19–1.56) | 1.11 (0.95–1.91) | 1.22 (1.16–1.93) | 1.42 (1.30–1.59) |

V8 took 28,102 samples in 760 weeks at a requested interval of 100 microseconds. The denominator omits the study driver, inspector posts and idle, program and root frames. It includes runtime work such as garbage collection at 3.74% (3.57–3.84%). Only game functions compete for the ten places. I kept anonymous functions separate by source position. Inlining can move a sample into its parent. A zero here can mean that no sample landed in a separate frame.

The book of estimates takes a growing share as the office gets older. Its `snapshot` alone rises from 0.64% (0.49–1.20%) to 1.59% (1.42–1.82%). The larger immediate opportunity is how often the game asks for a wrestler’s profile. All trials leave the random streams and their seeding rules intact.

## What the five changes save

Each cell gives the median and full range. The last three columns compare each trial with the unchanged engine in the same round. A negative saving means it took longer. The median of the paired savings can differ from the difference between two medians.

| Change | Main thread ms/week | Elapsed ms/week | Main thread ms saved | Time saved, % | Faster rounds |
|---|---:|---:|---:|---:|---:|
| Unchanged | 4.664 (4.034 to 6.178) | 4.882 (4.102 to 6.765) | — | — | — |
| Ring style | 4.304 (3.539 to 5.473) | 4.384 (3.585 to 6.189) | 0.465 (0.172 to 0.814) | 9.4 (4.1 to 15.0) | 14/14 |
| Billed hometown | 4.478 (3.565 to 5.382) | 4.585 (3.595 to 6.554) | 0.422 (0.075 to 0.796) | 8.8 (1.6 to 13.6) | 14/14 |
| Crowd forecast | 4.445 (3.840 to 5.755) | 4.566 (3.886 to 5.874) | 0.144 (−0.023 to 0.572) | 3.2 (−0.6 to 9.5) | 13/14 |
| Played bouts | 4.446 (3.747 to 6.085) | 4.793 (3.794 to 6.280) | 0.171 (−0.214 to 0.379) | 3.4 (−5.0 to 9.1) | 10/14 |
| Estimate snapshot | 4.534 (3.792 to 6.349) | 4.680 (3.828 to 6.640) | −0.063 (−0.279 to 0.360) | −1.5 (−6.8 to 8.7) | 6/14 |
| All five | 3.863 (3.176 to 5.288) | 3.959 (3.202 to 5.512) | 0.827 (0.572 to 1.148) | 16.7 (13.2 to 23.5) | 14/14 |

I gave each engine two warm passes, then timed 14 rounds of 152 weeks per configuration. Each started from the same immutable worlds just before weeks 1, 40 and 196. I rotated which configuration went first for every seed and window so each occupied every position twice. These are the default hooks and unprofiled ticks. Drafting, writing saves, sampling and page work are outside the timers. I used main-thread CPU time for the comparison and recorded elapsed time as a check.

Without changes, the three windows in order took 4.02 (3.29 to 5.70), 4.72 (3.64 to 6.20), 5.36 (4.44 to 6.78) ms of main-thread time per week.
With all five, the three windows in order took 3.71 (2.59 to 4.74), 3.68 (3.18 to 5.49), 4.49 (3.55 to 5.59) ms of main-thread time per week.

I waited for at least 55% idle CPU over the preceding second and discarded six entire rounds with less than 40% idle during the trial. No other study or test suite from this run was running alongside it. Background activity still varied on this shared machine. Each change was measured against the original in the same round. The combined change also cut elapsed time in all 14 rounds, by a median 16.8% (12.1–39.2%).

Start with ring style. It accounted for a little over half the combined saving on its own and needs no state across weeks. Test hometown next. The two are close enough that I would favor the simpler weekly lookup. The smaller trials sometimes lost time, and I would leave the estimate snapshot alone. Never add the individual percentages. The combined figure comes from timing the five together in each round.

### What each trial removes

1. [Ring style](week-time/01-ring-style.patch) (+12/−3). The booker’s view, the frozen roster and both sides of every bout in a town with tastes ask for style. One map for the week answers all three. Low risk while the character and giant billing stay fixed through the card. Keep the map local to that week.
2. [Billed hometown](week-time/02-home-town.patch) (+12/−1). `walkMatches` rebuilds each wrestler’s height, weight, style, hometown and prose to use one town. Remember the result for a frozen character with matching seed and billed name. Medium risk if a later rule makes alignment or something else affect hometown. A rename or a new character must miss. A reload starts cold.
3. [Crowd forecast](week-time/03-midpoint.patch) (+10/−3). Every played bout asks for a full forecast. The crowd uses only the middle at the booked length. Drop the roster map, bounds and second calculation at recommended minutes for this caller. Medium risk of drifting from the displayed midpoint. Both paths need the same match model and star conversion.
4. [Played bouts](week-time/04-bout-lists.patch) (+11/−3). Development, longevity and loyalty can each filter the whole list for every wrestler. Build the lists once in played order. Low risk for legal two-person bouts, but the extra map and lists can cost more than scanning a short card.
5. [Estimate snapshot](week-time/05-estimates.patch) (+7/−2). Fill the sorted lookup while making the frozen records. This saves a second pass and an intermediate array. Medium risk if insertion order changes or a later observation edits a snapshot. Retain the existing key order and independent copies.

For every trial alone and all five together, all 1,040 saves matched the original byte for byte. Each comparison covered 171,936,747 bytes, weeks 1–104 on seeds 1–10. That is 6,240 comparisons with no differences. This covers the market save format and the decisions reached by these careers. A shipping change still needs replay after reload and focused tests for the cases above.

## Q71 · Two shipped markets in the browser

The same living market on both pages gave **206.3 ms for Delegate** (up 9.2 ms) and **364.8 ms for eight weeks of Play ahead** (down 46.0 ms). All eight pairs saved engine time on both actions. All eight long runs finished sooner. Only two of eight single weeks finished sooner. Drawing the page and the waits outside the timers outweighed the single week’s engine gain at the median.

| Build and action | Press to results, ms | Engine | Save | Draw | Other |
|---|---:|---:|---:|---:|---:|
| Version 295, one week | 197.1 (186.9–279.9) | 51.3 (48.1–61.9) | 27.4 (25.7–28.7) | 67.7 (65.6–132.2) | 49.6 (45.4–65.2) |
| After Q62, one week | 206.3 (195.3–216.4) | 43.9 (40.9–50.6) | 28.5 (24.9–29.3) | 74.9 (70.6–84.9) | 59.0 (56.5–61.3) |
| Version 295, eight weeks | 410.8 (386.8–420.1) | 219.8 (212.1–229.4) | 42.1 (41.3–43.4) | 47.2 (44.6–51.5) | 96.5 (88.2–103.5) |
| After Q62, eight weeks | 364.8 (361.1–412.2) | 184.8 (181.9–208.7) | 42.8 (40.5–44.3) | 47.4 (46.0–49.2) | 89.3 (88.4–110.1) |

I built the release containing 295 (`c9b7a8c2`) and `release-next` (`ae9d78f0`) in temporary copies with the timers below. In the browser command I alternated which build and action came first each round. Eight rounds gave 32 fresh contexts in Chromium 153.0.8010.12 at 4×, 1280 × 900, Promotion Mode, seed 2, default picks, guide, motion and match show off. Each row shows independent medians and full ranges from the click to the frame after results. The engine made six then four calls for Delegate, 34 then 25 for Play ahead. The middle paired changes in total time were +7.7 and −41.0 ms. These builds differ in more than Q62. For the comparison between the two market rules in one build, see [Q71](MARKET-REPORT.md).

## What a player waits for

In the living-market trial, drawing the screen takes more time than the engine for a single week. Over eight weeks the engine accounts for about 57% of the wait. Improving simulation helps Play ahead more. Even there, a percentage saved in the engine will only apply to part of the wait.

| Build and action | Press to results, ms | Engine | Save | Draw | Other |
|---|---:|---:|---:|---:|---:|
| Branch page, one week | 254.8 (193.0–391.6) | 66.2 (52.7–86.2) | 28.6 (21.7–33.2) | 88.8 (64.6–181.3) | 64.5 (49.1–95.8) |
| Branch page, eight weeks | 508.1 (411.9–639.3) | 282.4 (220.0–360.4) | 46.2 (34.2–55.3) | 57.8 (49.3–67.6) | 126.3 (105.7–157.0) |
| Living market, one week | 299.0 (290.9–310.8) | 83.9 (78.9–91.1) | 40.9 (38.1–44.9) | 95.1 (87.7–104.2) | 77.4 (74.6–79.5) |
| Living market, eight weeks | 637.0 (620.1–666.5) | 361.2 (350.8–375.7) | 66.6 (62.7–68.4) | 62.9 (55.0–68.9) | 150.9 (140.2–156.0) |

The branch has the engine but new drafts on its page still use the old market. I measured the page as built (two sets of seven per action) and a scratch build enabling the new rules and packed save (seven per action). The latter gives a planning estimate before Q25 adds its screens. Different sessions varied in speed, so the gap between rows cannot isolate the cost of the new rules. Neither build includes a speed patch.

I used Chromium 153.0.8010.12 at 1280 × 900 with processor slowdown set to 4×. Each action starts in a fresh browser context, Promotion Mode, seed 2, default picks, guide, motion and match show off. The clock starts at the click on Delegate or Play ahead and stops one animation frame after the results control or recap appears. I checked that every recap said eight weeks. The browser made six calls to `tick` for one week and 34 for eight, including previews.

Engine covers all calls to `tick`. Save covers the page’s `save`, including the storage write. Draw covers `render`. Nested calls are charged only once to the innermost timer. Other includes page logic and the browser’s layout, paint and frame waits outside those timers. These are independent medians and full ranges in milliseconds. The parts add to the total in every individual observation.

## How to repeat it

I used `build/living-market` at `4cc6f174`, Node 22.23.5 on an A18 Pro and the pinned constants. Run the study with `pnpm exec tsx packages/cli/src/week-time.ts` followed by one of the commands below. Temporary copies stay outside the shipped source.

1. `profile 5` runs the booker’s opening draft, normal office decisions, a mixed roster, TV offers, living market, named draws and town tastes on seeds 1–4. It plays through the intervening weeks without the sampler. Group the leaf counts by repeat and window and sum over seeds before dividing by all retained samples. Each pass starts with a fresh career per seed.
2. `record ../saves` writes a new directory on the unpatched build. In a scratch checkout apply one patch with `git apply`, run `check ../saves`, then reverse it with `git apply -R`. Repeat for each file and the stack. This replays whole careers from the draft. The checker compares buffers from `JSON.stringify(writeMarketSave(world, constants))`, preserving key order, with no rounding or normalization.
3. For `compare packages/engine/.q56` make seven copies of `packages/engine/src` in a scratch checkout, each under `packages/engine/.q56/<id>/src`. Leave `base` alone. Apply the numbered file to each of `01` through `05` with `git apply -p3 --directory=packages/engine/.q56/<id>`, then all five to `all`. Run the command from the scratch root. A separate `time 9` command measures the current sources alone.
4. For `browser packages/web/dist 7`, instrument a scratch build before running `pnpm build:web`. At entry to `tick` in `sim/tick.ts` and to `save` and `render` in the page’s `main.ts`, take `const startTime = performance.now()`. Wrap each original body in a try/finally and append `(globalThis as any).qMarks?.push([startTime, performance.now(), kind])` in finally. Use `engine`, `save` and `draw` respectively. This keeps the clocks out of the engine under review. The second build also sets `market: 'living-v1'` and `draw: 'names-v1'` in the new career record in `openingRules` and passes a copy with `world: writeMarketSave(game.world, C)` to `saveText` in `bookingText`. The game in memory keeps the full world.

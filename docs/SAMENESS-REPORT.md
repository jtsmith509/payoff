# Sameness measures: why the sim feels mechanical

See [As built](#as-built) for the in-repo harness and the comparison with the new Star Power rules. The original study below used external scripts (`world.ts`, `collect.ts`, `analyze.py`) that imported the engine by path and left the repository unchanged.

## Method

- **Code:** main at `2b22c01e`, engine 0.69.3, ruleset formula-spec-0.3, pinned constants.
- **World:** the standard sandbox new game as the web page starts it (`STANDARD_SCENARIO` identity; `generateDraftPool`; the booker's draft under economy 1 contracts; a vacant title; style balanced/mixed; premises, Presence, town memory, style fit, settled memory, halls, admission, finishes, feuds, promos and promo ends on; moves parked; `withTvMarket`). See `world.ts`.
- **Play:** the AI owner and booker (`DEFAULT_HOOKS`), seeds **1–100**, **5 years** (260 weeks) each, stopping at a fold. 20 seeds folded (median week 128), so year-based measures use the **439 full seed-years**. Collection took 53 s on 4 processes; analysis 85 s.
- **Logging (`collect.ts`):** wrappers around three hooks (`ownerDecisions`, `bookCards`, `resolveMatch`) call the default hook and return its result unchanged. The extra reads (the booker's `boutForecast`, the office's `priceForecast`, the match multipliers) draw no random numbers. `collect.ts 3 3 2 out --verify` re-runs seed 3 for 104 weeks without the wrappers: cash and every wrestler's Star Power match bit for bit. It writes six CSVs per seed under `out/`:
  - `weeks`: cash, attendance, gate, programs, the #1 by Star Power, title changes.
  - `matches`: one row per bout per night, with slot, minutes, finish, stipulation, stars, `M_out`, every rating multiplier recomputed from the frozen week, the booker's forecast, the pair's ideal length, the Star Power gain and the transfer.
  - `sp`: one row per wrestler per week, with Star Power before and after and its sources.
  - `feuds`: each program's start and end, both sides' Star Power and the wins.
  - `crowds`: each night's attendance against the office's forecast.
  - `events`: program, title and roster events.
- **Star Power sources:**
  - The tick's `summary.starPower` gives gain, net transfer and exposure.
  - Gain is recomputed per match (`starPowerGain` with the night's attendance, `w_pos` and the start-of-week heat) and equals the tick's sum exactly.
  - The net transfer is split into the zero-sum part (`winTransfer` on the frozen Star Power) and the win bonus (`WIN_BONUS` × the winner's gain).
  - Decay is 0.5% of the post-match value. "Other" is the remainder, which is the firing multiplier.
- **Analysis (`analyze.py`)** prints `results.md`. `build_report.py` turns it into this file. Each table's definition is stated under it.

**Could not be measured, or measured only in part.**
- *Freshness as a rating factor:* the match rating has no freshness multiplier, so there is nothing to decompose. A feud's age reaches the stars only through its heat (it builds, drains past `MAX_RUN`, and is cut by a town-repeat cost), and stipulations carry their own freshness. The report shows stars and heat by the `freshness` label and the stipulation freshness instead.
- *Match-level counterfactuals* (moving a bout down the card) use the engine's own formulas with the same draws. The booth's call/sell choices depend on the focus share, which changes with the slot. That effect can't be recomputed without re-running the match, so it is left out.
- *Gate forecast:* the engine keeps no per-show gate forecast. The office's `priceForecast` (crowd per loop town at the week's price) is the nearest thing, and is what's measured.


## Overview

Seeds: 100 · weeks played: 23338 · full seed-years: 439 · seeds that folded: 20 (fold week median 128)
Matches logged: 647,611 (loop 617,703, big 27,434, tentpole 2,474); wrestler-weeks: 287,649; feuds: 11,087

## 1. Star Power movement

**Finding.** Star Power is a nearly fixed ladder. The rank at week 1 against week 52 has a Spearman ρ of 0.93; the year's #1 holds the spot 61% of the time; a seed-year sees 0.12 breakouts and almost no fades (0.01). Over a year, decay and the zero-sum transfer decide who rises or falls (they explain 29% and 71% of the variance); performance gain is 41% of all movement but explains about 0% of who moves: it is paid by slot and crowd, which track the Star Power a wrestler already has, and decay (∝ Star Power) takes it back.
The transfer is symmetric by construction: the loser gives up exactly T. Each side also keeps its own performance gain, so on a single match the loser's net loss is about half the winner's gain (median 0.45). Over a year the bottom of the ladder compresses (opening #14 +88%, #1 +4%), but the order barely changes.

### 1a. Weekly change per wrestler (on the roster all week)

| measure | mean | sd | skew | ex. kurtosis | p1 | p5 | p25 | p50 | p75 | p95 | p99 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Δ Star Power (points) | 0.47 | 4.99 | 0.42 | 4.66 | -13.03 | -7.13 | -1.44 | -0.00 | 2.29 | 8.89 | 15.97 |
| Δ as % of Star Power | 2.66 | 24.47 | 30.60 | 1,391.74 | -3.16 | -1.87 | -0.56 | -0.01 | 1.20 | 10.67 | 43.99 |

Star Power level (start of week): median 267, p10 15, p90 604. Weeks with no match: 9.3%.

### 1b. Yearly change per wrestler (on the roster from week 1 to week 52)

| measure | mean | sd | skew | ex. kurtosis | p1 | p5 | p25 | p50 | p75 | p95 | p99 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Δ Star Power (points) | 19.21 | 62.35 | 0.07 | 0.33 | -134.61 | -81.51 | -20.84 | 17.53 | 58.62 | 124.81 | 169.07 |
| Δ as % of opening | 196.18 | 1,111.66 | 9.79 | 115.36 | -27.03 | -18.92 | -5.55 | 7.10 | 39.75 | 500.35 | 5,564.66 |

4,324 wrestler-years. Share that gained over the year: 63.3%; moved by more than ±25%: 33.2%; more than ±50%: 22.1%; doubled: 13.9%; halved: 0.0%.

### 1c. Sources of the yearly change

| source | mean per wrestler-year | mean |…| | share of gross movement | share of variance of Δ (cov/var) |
|---|---|---|---|---|
| performance gain (perf × crowd × slot × heat) | 97.05 | 97.05 | 40.9% | -0.8% |
| win/loss transfer (zero-sum) | -5.51 | 41.42 | 17.4% | 71.4% |
| win bonus (0.2 × winner's gain) | 9.19 | 9.19 | 3.9% | 0.6% |
| segments / promos | 4.20 | 4.20 | 1.8% | 0.2% |
| decay (0.5% a week) | -85.71 | 85.71 | 36.1% | 28.6% |
| other (firing ×0.6) | -0.00 | 0.00 | 0.0% | 0.0% |

The sources add up to the change to 1.1e-04 points (CSV rounding). 112 of 287,649 wrestler-weeks had a recomputed T that differed from the tick's (cause not traced); the difference cancels within the pair and is counted as transfer. Performance gain is recomputed from each match (perf × attendance/1000 × w_pos × (1 + 0.5(Heat−1))) and matches the tick's own sum exactly; the transfer is split into the zero-sum part (`winTransfer`) and the win bonus, which also match exactly.

### 1d. How much of the movement is zero-sum

| measure | value |
|---|---|
| share of all weekly Star Power movement (Σ|component|) that is the zero-sum transfer | 44.7% |
| … of the yearly movement | 17.4% |
| decisive matches where the loser's transfer loss = the winner's transfer gain | 100% (by construction: `winTransfer` adds T to one and takes T from the other) |
| decisive matches where the loser still nets ≥ 0 from the match (own gain ≥ T) | 34.0% |
| mean T per decisive match / mean performance gain per wrestler per match | 0.69 / 0.38 |
| median ratio |loser's net| / winner's net | 0.45 |
| matches with a winner (clean, dirty or DQ) vs draws / no contests | 93.1% vs 6.9% |

Roster-wide, the year's non-zero-sum inflow (gain + bonus + segments) is 1,208 points and decay -918: the pool is roughly stationary, so the ladder is mostly reshuffled by transfers.

### 1e. Rank stability, breakouts and fades

| year | seed-years | Spearman ρ wk1→wk52 (mean) | median | p10 | breakouts / yr (any week) | seed-years with ≥1 | fades / yr (any week) | seed-years with ≥1 | breakouts at wk52 | fades at wk52 | top star wk1 still top wk52 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 99 | 0.91 | 0.93 | 0.83 | 0.15 | 12.1% | 0.00 | 0.0% | 0.13 | 0.00 | 54.5% |
| 2 | 92 | 0.93 | 0.95 | 0.83 | 0.12 | 9.8% | 0.02 | 2.2% | 0.08 | 0.01 | 57.6% |
| 3 | 86 | 0.94 | 0.96 | 0.86 | 0.13 | 11.6% | 0.01 | 1.2% | 0.12 | 0.00 | 66.3% |
| 4 | 82 | 0.92 | 0.94 | 0.83 | 0.13 | 11.0% | 0.00 | 0.0% | 0.11 | 0.00 | 56.1% |
| 5 | 80 | 0.93 | 0.95 | 0.86 | 0.06 | 6.2% | 0.00 | 0.0% | 0.04 | 0.00 | 73.8% |
| all | 439 | 0.93 | 0.95 | 0.83 | 0.12 | 10.3% | 0.01 | 0.7% | 0.10 | 0.00 | 61.3% |

Year-over-year (rank at the end of year y vs end of y+1): mean ρ 0.93, median 0.95 over 340 pairs. Roster size at a year's start: median 13. A breakout is a wrestler in the bottom half at the year's first week who is top 3 at the end of any week that year; a fade is a top-3 wrestler who is in the bottom half at the end of any week (the "wk52" columns count only the year's last week). Top star kept: same wrestler is #1 by Star Power at the start of week 1 and the end of week 52 (the opener left the roster in 19.6% of seed-years).

Distinct #1 Star Power wrestlers over 5 years (seeds that lasted 5 years, n=80): mean 3.19, median 3, share with only one #1 all five years 8.8%. Weeks the #1 changed hands per seed-year: 1.79.

## 2. Results against forecast

**Finding.** Results land on the booker's forecast: the error averages +0.06★ with a sd of 0.21★ (correlation 0.96), only 0.03% of bouts miss by a full star either way, and a half-star surprise is 3.5% up and 0.7% down. The spread is thin-tailed in absolute terms and skewed slightly upward. Crowds miss the office's forecast by 15% (sd), with 6% beating it by a quarter or more.
Nothing in a match is a surprise you could build a story on. Blown finishes, the one source of a real shock, happen on 0.02% of bouts.

Forecasts are the booker's own `boutForecast` for each bout he proposed, made in the `bookCards` hook from his view with the card's shares, dial, occasion and pacing (as the booking page calls it). 99.9% of played matches carry one (the rest were changed after booking: substitutions, refusals, the owner's changes).

| matches | n | mean (★) | sd | skew | ex. kurtosis | ≥ +1★ | ≤ −1★ | ≥ +0.5★ | ≤ −0.5★ | inside the 80% range |
|---|---|---|---|---|---|---|---|---|---|---|
| all | 647,215 | 0.06 | 0.21 | 0.41 | 2.11 | 0.03% | 0.03% | 3.5% | 0.7% | 76.0% |
| loop | 617,352 | 0.06 | 0.21 | 0.41 | 2.07 | 0.03% | 0.03% | 3.4% | 0.7% | 75.8% |
| big + tentpole | 29,863 | 0.06 | 0.23 | 0.30 | 2.46 | 0.07% | 0.07% | 4.7% | 1.0% | 81.4% |
| clean finish (no blown finish) | 647,070 | 0.06 | 0.21 | 0.42 | 2.02 | 0.03% | 0.02% | 3.5% | 0.7% | 76.0% |
| main event | 116,619 | 0.15 | 0.32 | -0.35 | 0.42 | 0.15% | 0.15% | 12.6% | 2.9% | 70.6% |

For reference, a normal error with the same sd (0.21★) would put 0.00% beyond each ±1★. Actual stars: sd 0.74, forecast centre sd 0.66; correlation forecast vs actual 0.96.
Blown finishes (stars capped at 2): 0.02% of matches.

Crowds: the office's `priceForecast` for each loop town at the price the owner set that week (the hook `ownerDecisions`), against the loop night's paid attendance in that town at that price.

| nights | n | mean error | sd | skew | ex. kurtosis | ≥ +25% | ≤ −25% | inside 80% range |
|---|---|---|---|---|---|---|---|---|
| all loop nights | 110,812 | 1.3% | 15.3% | 0.14 | 0.72 | 6.1% | 4.6% | 75.7% |
| not sold out | 100,826 | 1.1% | 15.9% | 0.15 | 0.47 | 6.5% | 5.0% | 73.6% |
| forecast not a floor (town not only sell-outs) | 104,874 | 1.3% | 15.7% | 0.14 | 0.58 | 6.5% | 4.8% | 74.4% |

Sold-out share of loop nights with a known hall: 9.0%; nightly attendance overall: mean 1,356, CV 0.94.

## 3. Build and rotate

**Finding.** A rating is mostly the pair's grades (45% of the variance). Heat and alignment add about 11% each. The slot and the slot-driven shares (`positionMult`, production, hype) add about 20% together; there is no freshness term. A feud's pair climbs the loop card for about six weeks (mean slot rank 2.0 → 0.45), holds the main event (two-thirds of main events repeat the next week), then slides once it nears `MAX_RUN`. 70% of loop bouts repeat last week's pairing.
Demoting the main event costs that bout 0.39★ (−15% in M). Swapping the main event with the semi costs the night's two bouts only 0.15★ combined (median 0.06★), so rotation is nearly free for the card. Its real cost is the demoted pair's Star Power gain (−40%). The town-repeat heat cost it dodges is tiny: 1.8% of pair-weeks, about 0.5% of a rating (mean exponent cost 0.13 at a heat base of about 1.10).

| factor | mean | p10–p90 | sd of ln | share of var(ln M_out) | ★ swing p10→p90 at the median match |
|---|---|---|---|---|---|
| pair quality (grades, Σ w_k Qbase_k) | 0.424 | 0.279–0.538 | 27.5% | 44.5% | 0.79 |
| heat (Heat^0.41) | 1.127 | 1.004–1.298 | 10.0% | 11.0% | 0.38 |
| promo heat lift | 1.001 | 1.000–1.000 | 0.6% | 0.0% | 0.00 |
| alignment | 0.932 | 0.835–1.046 | 9.0% | 11.4% | 0.32 |
| length (f_time) | 0.998 | 1.000–1.000 | 2.9% | 0.3% | 0.00 |
| slot (positionMult 0.95–1.10) | 1.012 | 0.950–1.100 | 5.0% | 7.4% | 0.21 |
| production share (by slot) | 1.000 | 0.947–1.101 | 5.0% | 7.3% | 0.22 |
| hype share (by slot) | 1.000 | 0.960–1.076 | 3.8% | 5.5% | 0.16 |
| tentpole occasion | 1.000 | 1.000–1.000 | 0.2% | 0.0% | 0.00 |
| stipulation | 1.002 | 1.000–1.000 | 1.2% | 0.5% | 0.00 |
| signature move | 1.000 | 1.000–1.000 | 0.0% | 0.0% | 0.00 |
| opening promo | 1.000 | 1.000–1.000 | 0.5% | -0.1% | 0.00 |
| work + booth + noise (residual) | 1.015 | 0.860–1.156 | 12.0% | 12.0% | 0.40 |

M_out = pair quality × heat × alignment × f_time × slot × production × hype × occasion × stipulation × move × opener × work/booth (dilemma, booth calls, style fit) × (1 + noise). Every factor but the last is recomputed from the frozen week in a `resolveMatch` wrapper; the residual is ln M_out minus their sum. Median match: 1.92★.

By slot (all cards):

| slot | n | mean ★ | pair quality | heat mult | positionMult | f_prod | f_hype | f_time | minutes |
|---|---|---|---|---|---|---|---|---|---|
| main | 116,690 | 3.17 | 0.490 | 1.249 | 1.10 | 1.093 | 1.070 | 0.999 | 17.3 |
| semi | 116,690 | 2.42 | 0.464 | 1.186 | 1.05 | 1.024 | 1.018 | 0.998 | 14.8 |
| third | 116,672 | 1.99 | 0.441 | 1.129 | 1.00 | 0.989 | 0.992 | 0.998 | 13.6 |
| fourth | 111,144 | 1.78 | 0.425 | 1.072 | 0.98 | 0.972 | 0.979 | 0.998 | 12.4 |
| fifth | 69,725 | 1.54 | 0.378 | 1.047 | 0.98 | 0.956 | 0.967 | 0.997 | 10.5 |
| opener | 116,690 | 1.36 | 0.326 | 1.041 | 0.95 | 0.946 | 0.959 | 0.998 | 9.2 |

Feud freshness (the `freshness` label from program weeks at the start of the week). There is no freshness multiplier in the rating: a feud's age reaches the stars only through its heat (built up, drained when stale, and cut by a town seeing the same beat again in a featured bout).

| freshness | n | mean ★ | heat mult | share in main event | pair-weeks with a town-repeat heat cost |
|---|---|---|---|---|---|
| building (0–3) | 161,208 | 2.30 | 1.149 | 24.9% | 4.3% |
| no feud | 322,005 | 1.70 | 1.047 | 2.5% | 1.1% |
| peaking (9–10) | 7,567 | 2.45 | 1.256 | 25.6% | 0.3% |
| ready (4–8) | 156,771 | 2.63 | 1.260 | 42.4% | 0.8% |
| stale (>10 wk) | 60 | 2.67 | 1.218 | 16.7% | 8.3% |

### Repeated pairings

Share of loop-card bouts whose pair was also on the previous week's loop card: 70.2% (by slot: main 94.5%, semi 89.7%, third 75.3%, fourth 57.4%, fifth 45.9%, opener 48.0%).

Runs of consecutive loop weeks for the same pair: 38,712; length median 2, mean 3.4, p90 8, max 44; share of bouts in a run of ≥ 4 weeks: 73.1%.

Where a pairing that reached the main event sits on the loop card, by week of its unbroken run (slot rank 0 = main, 1 = semi, … 5 = opener):

| run week | bouts | mean slot rank | main | semi | below semi | heat mult | mean ★ |
|---|---|---|---|---|---|---|---|
| 1 | 6,454 | 2.00 | 19.9% | 18.6% | 61.5% | 1.041 | 2.18 |
| 2 | 6,376 | 1.65 | 25.8% | 23.3% | 50.9% | 1.092 | 2.34 |
| 3 | 6,312 | 1.32 | 33.1% | 28.0% | 38.9% | 1.146 | 2.51 |
| 4 | 6,244 | 1.05 | 42.5% | 27.9% | 29.6% | 1.195 | 2.67 |
| 5 | 5,962 | 0.67 | 59.6% | 23.0% | 17.4% | 1.233 | 2.85 |
| 6 | 4,953 | 0.45 | 68.7% | 21.7% | 9.6% | 1.255 | 2.93 |
| 7 | 4,511 | 0.46 | 68.1% | 22.0% | 9.9% | 1.280 | 2.98 |
| 8 | 4,016 | 0.49 | 66.1% | 23.4% | 10.5% | 1.295 | 3.00 |
| 9 | 2,300 | 0.52 | 64.3% | 25.9% | 9.9% | 1.289 | 2.94 |
| 10 | 848 | 0.71 | 57.7% | 27.1% | 15.2% | 1.257 | 2.80 |
| 11 | 648 | 0.79 | 51.5% | 30.2% | 18.2% | 1.266 | 2.81 |
| 12 | 504 | 0.94 | 43.3% | 32.7% | 24.0% | 1.265 | 2.78 |
| 13 | 392 | 0.97 | 40.1% | 34.4% | 25.5% | 1.266 | 2.81 |
| 14 | 131 | 0.98 | 44.3% | 26.0% | 29.8% | 1.283 | 2.94 |

Loop main event the following week: same pair 67.2%; where last week's main-event pair goes: main 67.2%, off the loop card 18.3%, semi 12.2%, third 1.7%, fourth 0.3%, opener 0.1%, fifth 0.0%.

| moved to | loop main events with a feud | mean Δ★ | median Δ★ | p10 Δ★ | Δ M (rating before the S-curve) | Δ Star Power gain (w_pos) |
|---|---|---|---|---|---|---|
| semi | 103,239 | -0.39 | -0.41 | -0.47 | -15.0% | -40% |
| third | 103,239 | -0.63 | -0.66 | -0.76 | -23.9% | -60% |
| fourth | 103,239 | -0.74 | -0.77 | -0.90 | -27.8% | -70% |


Card-level swap (same loop night, main-event pair and semi-main pair trade places; 22,263 nights sampled): the two bouts' combined stars change by mean -0.15★ (median -0.06, p10 -0.26, p90 0.05); the night's main event changes by mean -0.51★. The main event was the hotter pair on 69.2% of nights. Star Power gain moves with w_pos: the demoted pair earns 40% less from the night, the promoted one 67% more.
Counterfactual on the engine's own formulas: the same bout on the same night (same minutes, same draws) re-slotted, with the default slot shares of production and hype and the slot pull on the pair's length range. Below the semi it also stops counting as a featured bout, so a town seeing the same beat again costs no heat; the card's draw (top-3 appeal) loses the slot weight too.
Town-repeat heat cost: charged in 1.8% of pair-weeks, mean exponent cost 0.133 (Heat exponents run 6.12 median at a feud's peak).

## 4. Feuds

**Finding.** Feuds don't make both sides: 33% end with both up, 66% with one up and one down, 2% with both down. The weaker side gains 93% of the time, and in a veteran feud (≥ 1.5× the Star Power and ≥ 5 years older) the veteran ends lower 86% of the time (87% of those where the weaker side gained). On average the stronger side loses 0.24–0.55 points for each point the weaker side gains.
A veteran does "lift" an opponent, but only by handing over his own Star Power: 70% of the weaker side's gain in those feuds is transfer from the veteran. A lift where the veteran holds his ground happens in 2% of feuds with a 1.5× gap. Nothing rewards a loser for working with a bigger star.

10,826 feuds that ended inside the run (programs, any start; 261 still open at the end are left out). Length median 7 weeks; ends: blowoff 88.8%, left 7.3%, dropped 3.8%, lapsed 0.1%.

| feuds | n | both gain | one gains, one loses | both lose | weaker side gains | median Δ stronger | median Δ weaker | Σ Δ stronger / Σ |Δ weaker| |
|---|---|---|---|---|---|---|---|---|
| all feuds | 10,826 | 32.7% | 65.7% | 1.6% | 93.0% | -4.43 | 21.18 | -0.24 |
| blown off | 9,610 | 33.3% | 65.8% | 0.9% | 94.9% | -4.84 | 22.94 | -0.24 |
| ≥ 4 weeks | 10,639 | 33.1% | 65.6% | 1.3% | 93.6% | -4.53 | 21.55 | -0.24 |
| stronger side ≥ 1.5× the weaker | 6,909 | 20.6% | 78.5% | 1.0% | 97.5% | -10.58 | 25.73 | -0.45 |
| stronger ≥ 1.5× and ≥ 5 years older | 3,508 | 12.7% | 86.3% | 1.0% | 98.1% | -15.43 | 29.56 | -0.55 |

Where the weaker side's gain comes from: over all feuds, transfers between the two rivals moved a median 10.89 points to the weaker side (mean 12.83); the weaker side's median Δ was 21.18. In the veteran feuds where the weaker side gained (3,440), the transfer from the veteran was 69.9% of the weaker side's total gain, and the veteran ended lower in 87.0% of them. A "lift" where the veteran also holds his ground (weaker +, veteran ≥ 0, weaker took no net transfer): 2.0% of feuds with a ≥ 1.5× gap.
The weaker side won more of the feud's bouts in 53.3% of feuds; when it did, it gained in 98.2%; when it didn't, in 87.2%.

Match by match (decisive results):

| case | matches | share | median net for the loser |
|---|---|---|---|
| the stronger (≥ 1.5×) beats the weaker: weaker's net from the match ≥ 0 | 288,195 | 45.6% | -0.01 |
| the weaker beats the stronger (≥ 1.5×): stronger's net from the match ≥ 0 | 144,876 | 17.5% | -0.51 |
| any decisive match: loser nets ≥ 0 | 597,856 | 34.0% | -0.12 |

A loser keeps his own performance gain and gives up T = τ × finish × u × S_loser; nothing in the formula pays the loser for the winner's Star Power (u only scales how much the *winner* takes, by the gap). The win bonus and the transfer both flow to the winner.

## 5. Match times and stipulations

**Finding.** 86% of booked bouts sit within ±4 minutes of the pair's ideal, 40% are exactly the booker's recommended length, and the loop main event runs 20 minutes half the time. The spread within a slot (sd 3–6 minutes) is mostly the pair's own ideal, not the booker's choice of story.
Stipulations are rare and small: per seed-year, 4.7 no-DQ, 3.4 cage and 2.3 loser-leaves-town bouts (3–7% of big-show bouts), each lifting the stars by about 0.1★ (+0.12–0.14★ against the same slot without one). Falls is the only one in steady use (9% of loop bouts).

| slot | card | bouts | mean min | sd | p10–p90 | distinct lengths | most common | mean − pair ideal | within ±4 of ideal | = booker's recommended |
|---|---|---|---|---|---|---|---|---|---|---|
| main | loop | 23,338 | 17.2 | 3.0 | 13–20 | 16 | 20 (49%) | 1.8 | 68.1% | 25.4% |
| main | big | 5,378 | 19.3 | 3.3 | 17–20 | 15 | 20 (44%) | 3.9 | 56.7% | 4.3% |
| semi | loop | 23,338 | 14.7 | 4.5 | 11–20 | 21 | 14 (18%) | 0.4 | 87.6% | 42.2% |
| semi | big | 5,378 | 16.7 | 4.3 | 14–18 | 16 | 17 (22%) | 2.4 | 94.8% | 6.8% |
| third | loop | 23,337 | 13.5 | 4.5 | 10–16 | 21 | 13 (16%) | 0.3 | 89.0% | 51.3% |
| third | big | 5,375 | 15.6 | 4.8 | 12–17 | 17 | 15 (18%) | 2.5 | 93.4% | 5.4% |
| fourth | loop | 22,280 | 12.3 | 4.6 | 8–15 | 20 | 13 (14%) | 0.1 | 90.1% | 59.6% |
| fourth | big | 5,169 | 15.0 | 5.9 | 10–17 | 17 | 15 (15%) | 2.7 | 91.3% | 1.6% |
| fifth | loop | 14,009 | 10.4 | 4.2 | 7–13 | 18 | 10 (15%) | -0.4 | 92.1% | 57.2% |
| fifth | big | 3,230 | 12.9 | 5.1 | 9–16 | 15 | 10 (14%) | 2.0 | 94.2% | 1.3% |
| opener | loop | 23,338 | 9.1 | 4.3 | 6–12 | 17 | 7 (19%) | -0.4 | 92.9% | 60.6% |
| opener | big | 5,378 | 11.3 | 4.6 | 8–15 | 18 | 9 (18%) | 1.8 | 94.6% | 0.3% |

Overall: 86.4% of booked bouts sit within ±4 minutes of the pair's ideal (the engine's `lengthRange` on true grades); 40.2% are exactly the booker's recommended length. Sd of minutes within a slot ≈ 4.4 vs across slots 5.2.

Big shows played: 5,377 (12.2 per seed-year). Stipulation bouts: 17,845.

| stipulation | card | bouts | per seed-year | share of that card's bouts | mean stars mult | mean freshness | mean ★ |
|---|---|---|---|---|---|---|---|
| falls | loop | 11,534 | 26.27 | 8.9% | 1.024 | 0.69 | 3.20 |
| falls | big | 1,787 | 4.07 | 6.0% | 1.017 | 0.82 | 3.30 |
| nodq | big | 2,041 | 4.65 | 6.8% | 1.056 | 0.93 | 2.82 |
| cage | big | 1,489 | 3.39 | 5.0% | 1.068 | 0.85 | 2.88 |
| llt | big | 994 | 2.26 | 3.3% | 1.000 | 0.96 | 2.38 |

| big-show slot | with nodq/cage/llt | mean ★ | without a stipulation | mean ★ | difference |
|---|---|---|---|---|---|
| main | 1,791 | 3.37 | 1,800 | 3.24 | 0.12 |
| semi | 1,501 | 2.68 | 3,877 | 2.54 | 0.14 |

Falls on the loop: 8.9% of loop bouts. Draws (time limit): 6.7% of all bouts. Mean ★ gain from the stars multiplier alone at the median match: nodq 0.08, cage 0.11, falls 0.06.
Booked finishes: clean 58.5%, dirty 26.3%, dq 8.5%, draw 6.7%.

## 6. Divergence across seeds (year 1)

**Finding.** Year 1 looks the same from seed to seed: gate CV 0.067, attendance per show 0.050, feuds started 0.071 (22–31), the top star's Star Power 0.14 (no wider than the opening spread, 0.12). Only ending cash (CV 0.56, with folds) and title changes (0.35) vary much.
The year's #1 was the opening #1 in 55% of seeds and in the opening top 3 in 92%. Across seeds, the wrestler at a given opening rank ends the year at nearly the same rank: the sd is 0.6 places for #1 and at most 1.9 for anyone, so the same career shapes repeat with different names.

| year-1 measure | mean | sd | CV | min | max |
|---|---|---|---|---|---|
| ending cash ($) | 79,596.8 | 44,806.5 | 0.563 | 96.0 | 188,864.3 |
| year-1 gate ($) | 640,214.5 | 43,018.3 | 0.067 | 516,035.5 | 740,391.8 |
| mean attendance per show | 1,542.4 | 76.8 | 0.050 | 1,318.8 | 1,730.0 |
| feuds started | 26.4 | 1.9 | 0.071 | 22.0 | 31.0 |
| top star's Star Power at week 52 | 691.1 | 96.0 | 0.139 | 509.0 | 967.2 |
| (opening top Star Power, for scale) | 675.1 | 82.3 | 0.122 | 453.7 | 882.6 |
| title changes | 5.1 | 1.8 | 0.348 | 2.0 | 9.0 |
| roster at week 52 | 11.5 | 1.4 | 0.124 | 8.0 | 15.0 |

99 seeds completed year 1. Identity of the top star: the week-52 #1 was already #1 at the start of week 1 in 54.5% of seeds; their opening rank: #1 54.5%, #2 26.3%, #3 11.1%, #4 3.0%, #5 1.0%, #6 2.0%, #8 2.0%.
Title changes in year 1: 2: 5, 3: 15, 4: 23, 5: 11, 6: 24, 7: 10, 8: 8, 9: 3 seeds. Feuds started: 22: 2, 23: 2, 24: 9, 25: 20, 26: 21, 27: 17, 28: 13, 29: 11, 30: 1, 31: 3.

Year-1 path by opening Star Power rank, pooled over seeds (does the #k wrestler of any seed end the year in the same place?):

| opening rank | wrestlers | mean Δ Star Power | sd | mean rank at week 52 | sd of that rank |
|---|---|---|---|---|---|
| 1 | 71 | 3.8% | 9.1% | 1.3 | 0.6 |
| 2 | 71 | 1.7% | 11.2% | 1.8 | 0.8 |
| 3 | 69 | 2.9% | 9.4% | 2.3 | 0.9 |
| 4 | 74 | -1.1% | 12.4% | 3.8 | 1.4 |
| 5 | 73 | -4.8% | 14.9% | 4.5 | 1.5 |
| 6 | 70 | -2.2% | 15.2% | 4.5 | 1.6 |
| 7 | 60 | -3.2% | 13.9% | 5.2 | 1.5 |
| 8 | 63 | 5.3% | 18.2% | 5.2 | 1.6 |
| 9 | 62 | 5.4% | 17.6% | 5.8 | 1.7 |
| 10 | 72 | 19.7% | 23.0% | 7.8 | 1.7 |
| 11 | 62 | 25.5% | 28.7% | 8.0 | 1.9 |
| 12 | 67 | 28.6% | 31.9% | 8.6 | 1.8 |
| 13 | 70 | 48.8% | 34.4% | 8.8 | 1.9 |
| 14 | 66 | 87.9% | 98.0% | 9.2 | 1.9 |

## As built

**Version 273, step 1.** The retuned walk produced 1.33 breakouts and 0.61 year-end fades per year. The opening leader held first in 30.7% of years. Every original band held. The release owner accepted 0.61 fades per year with the leader close to the 30% floor. The corrected repeat-winner measure reached 14.3% against a 40% target. This review changed the counting rule and left the tuning in place. All three runs used the same opening rosters and policies. Segments, pay, title rules and booking strategy stayed the same.

Run these from the repository root with Node 22.23.5 and pnpm 10. With `--stories`, the harness lists breakouts, fades and veterans who held their ground alongside the lines selected for those weeks.

```sh
pnpm exec tsx packages/cli/src/sameness-harness.ts before 1-100 5
pnpm exec tsx packages/cli/src/sameness-harness.ts after 1-100 5 --stories
```

The middle column records the approved tuning at `1349e5ae`. Each repeat-winner row shows the share finishing in the top three, with finishes / qualifying wrestler-years in parentheses. All three runs use the same counting rules.

| Measure | Legacy | Approved | Retuned | Target |
|---|---:|---:|---:|---|
| Complete years | 439 | 437 | 440 | — |
| Wrestler-years on both rosters | 4,324 | 4,345 | 4,283 | — |
| Breakouts per year | 0.12 | 1.05 | 1.33 | 0.7–1.4 |
| Fades outside the top third at year-end | 0.06 | 0.55 | 0.61 accepted | 0.5–1.4 |
| Top-three finish after ≥3 winning weeks against one rival | 2.2% (30 / 1,379) | 12.6% (170 / 1,352) | **14.3% (201 / 1,404)** | ≥40% |
| Same, ≥5 winning weeks | 2.8% (27 / 951) | 15.6% (140 / 895) | 18.6% (173 / 932) | Report |
| Old count, ≥5 winning nights | 2.2% (32 / 1,484) | 12.1% (182 / 1,501) | 13.8% (212 / 1,531) | Comparison |
| Strict fades into the bottom half at any week’s end | 0.01 | 0.56 | 0.67 | Report |
| Opening leader still first at year-end | 61.3% | 41.4% | 30.7% | 30–45% |
| Mean Spearman ρ | 0.927 | 0.710 | 0.675 | 0.6–0.8 |
| Breakout rate, featured | 10.9% | 52.6% | 56.7% | — |
| Breakout rate, other eligible wrestlers | 0.8% | 10.5% | 14.6% | — |
| Featured rate ÷ other rate | 14.11× | 5.01× | 3.90× | ≥2× |
| Veteran within 10% after a good loss | 96.1% | 62.7% | 61.0% | ≥25% |
| Veteran ends lower, all veteran feuds | 86.3% | 81.5% | 85.0% | Report |
| Big reactions per wrestler-bout | 0.0% | 3.0% | 2.7% | About 3% |
| Cold reactions per wrestler-bout | 0.0% | 2.2% | 1.2% | Below big |
| Swings attributed to luck | — | 20.8% | 20.0% | About 20% |
| Luck among the two largest swings per week | — | 23.5% | 19.8% | Report |

| Measure | Legacy | Approved | Retuned | Target |
|---|---:|---:|---:|---|
| Share of rank change from performance and reaction | 31.9% | 81.1% | 58.9% | ≥ transfer |
| Of which, performance and expected reaction | 31.9% | 48.2% | 32.0% | — |
| Of which, unexpected reaction | 0.0% | 32.9% | 27.0% | ≤35% |
| Share of rank change from transfer | 61.7% | 15.5% | 37.9% | — |
| Remaining rank change | 6.4% | 3.4% | 3.1% | — |
| Share of point change from base performance | −0.8% | −9.8% | −6.0% | §1c |
| Expected reaction above base | 0.0% | 52.9% | 27.2% | §1c |
| Unexpected reaction | 0.0% | 20.9% | 16.1% | §1c |
| Transfer | 71.4% | 13.2% | 45.2% | §1c |
| Win bonus | 0.6% | −0.8% | −0.5% | §1c |
| Segments | 0.2% | −0.5% | −0.5% | §1c |
| Decay | 28.6% | 24.0% | 18.5% | §1c |
| Other | 0.0% | 0.0% | 0.0% | §1c |

| Measure | Legacy | Approved | Retuned | Target |
|---|---:|---:|---:|---|
| Average Star Power per roster week | 293.78 | 288.49 | 302.90 | ±5% |
| Attendance per show | 1,355.7 | 1,365.1 | 1,354.0 | ±5% |
| Gate per show | $2,661.34 | $2,670.44 | $2,666.94 | ±5% |
| Median closing cash | $216,008 | $205,422 | $208,755 | ±10% |
| Folds in 100 seeds | 20 | 18 | 20 | ≤20 |
| Title changes per 52 weeks | 4.53 | 4.25 | 4.28 | Report |
| Departures per 52 weeks | 2.08 | 2.02 | 2.11 | Report |
| Roster weeks with an underpay pull | 1.90% | 2.31% | 2.47% | Report |

### How to read the comparison

- The original run reproduced 23,338 weeks and 647,611 bouts. The retuned walk covered 23,303 weeks and 644,520 bouts, with 51,515 swings and 34,553 selected before the paper groups towns. When towns give the same response to the same wrestler for the same reason, the first town gets the full line and the paper names the others together. The simulation keeps every reaction.
- Each seed starts with the standard sandbox, the booker's draft, economy 1, a vacant belt, the balanced and mixed styles, the station and the rules listed in Method. Both walk runs set `starPowerRules` to `walk-v1`. All runs stop at a fold. Annual movement uses complete years. Financial averages include played weeks in incomplete years. Closing cash takes the median across all 100 final balances, including folds.
- Rank 1 has the most Star Power. A breakout counts once when a wrestler who opened below the halfway line reaches the top three at any week's end. The old strict fade runs in reverse. The owner's fade counts an opening top-three wrestler still on the roster whose closing rank exceeds roster size divided by three. Leaving the roster can cost the opening leader first place. It cannot by itself count as a fade.
- Fix both ranks at the opening of the year. A bottom-half wrestler qualifies after wins in at least three weeks over the same opening top-three wrestler. Count one win per week and booked card against that rival. A road loop counts once across all its towns. A separately booked Saturday win in that week counts once more. The stricter row requires five such wins. The old row counts every winning night. Count a qualifying wrestler once per completed year, including departures. The numerator requires a top-three finish on the final roster.
- The top-slot comparison uses the wrestlers who could break out, the opening bottom half. A featured wrestler worked at least half of that year's bouts in the main event or semi. The retuned walk produced 224 breakouts in 395 featured wrestler-years and 361 in 2,480 others. The booker can move a wrestler up after a big night, so this comparison measures association.
- As in §1c, each source's share of the yearly change in **points** is its covariance with the total change divided by the variance of the total change. A negative share means the source tends to offset the total change. The cohort for this and Spearman's ρ is the wrestlers present at both ends of the year. The compatibility test pins all 52 weekly summaries and closing roster values of seed 3 to the build before the walk.
- For **ranks**, reorder the same cohort after adding each source of points. A point can cross another wrestler's total or leave the order alone. To remove ordering bias, average each source's contribution over all 24 orders of four groups (the Shapley value), then use the same covariance split on the change in rank. The four groups are performance with expected reaction, the random part, the transfer, and the balance of bonus, segments, decay and other changes. The groups add back to the actual rank change. This is a separate calculation from the original report's point shares.
- For every wrestler and night the random part is the actual gain and lump less their conditional means, including the random part of the win bonus. Both means use the mark and the gap entering that night. The expected lump is the chance of a big reaction times its lift less the chance of a cold reaction times its cost. This isolates the night's surprise. Earlier draws can still affect later marks and bookings.
- A veteran opens a feud at least five years older and at least 1.5 times as strong as the opponent, as in §4. The good-loss measure requires at least one loss to that opponent meeting the same test under either set of rules. It counts a finish within 10% above or below opening Star Power. A pull counts a roster week beyond the underpay grace period. Title changes include crownings. Title changes and departures are per 52 played weeks.

### Why repeat winners missed 40%

A single loop could qualify under the old rule. Of the 1,531 old qualifiers, 55 had just one winning booking against their most frequent rival and 72 had two. The other 1,404 still qualify. Only 28 of the 472 with three or four qualifying wins finished in the top three (5.9%). Even the five-week group finished there only 18.6% of the time.

Of those 1,404, 756 stayed on the roster without ever reaching the top three, 249 reached it and slipped back, 198 left and 201 finished there. At that denominator the target requires 562 finishes. The entire run had 585 breakouts, including wrestlers who fell back or left. The opening ranks stay fixed even when the rival loses ground during the year.

The release owner accepted 0.61 fades per year. The 0.8–1.0 range was an aim. More severe cold streaks lifted fades in trial runs but also dislodged too many leaders or drove breakouts past 1.4. The retained tuning gives #1 only 0.7 percentage points of room above the 30% floor. Average power rose 3.1%, gate rose 0.2%, attendance fell 0.1%, median closing cash fell 3.4% and folds stayed at 20. The share of underpay pulls rose 0.57 percentage points over legacy. No band changed.

### The tuning

Each win starts with the old transfer. Multiply the winner's award by 1 plus 1.6 times the opponent's relative lead in Star Power and 0.18 per star above forecast, with a floor of 0.1. The relative lead is the loser's power less the winner's, divided by their sum plus one. An upset also earns 8.1% of the positive gap, times the beaten wrestler’s share of the roster leader’s power raised to the tenth power. Beating the leader earns the full gap award before the finish factor. This amount goes to the winner alone. The loser pays 15% of the base transfer for a performance of 0.43 or better or a bout above forecast, 57.5% for an ordinary loss, and 100% for a squash. A bout of six minutes or less, performance below 0.25 or a performance deficit of at least 0.19 takes precedence as a squash. The finish still scales both sides. Payoff, move and sweep lifts stay with the winner, along with the 20% bonus on the night's performance gain.

The award and transfer run each night using the week's opening powers. The 8.1% cap applies each night. A dirty win against the leader across a 200-point gap adds 200 × 0.081 × 0.5 = 8.1 points per night, or 40.5 over five nights. At 400 against 600, with the bout at forecast and no extra lifts, the winner gets 47.63 including the base transfer and gap multiplier, before performance, crowd and win bonus.

A big night closes 7.4% of the remaining gap to the opening leader. A cold one costs 12.5% of the wrestler's own power. Later nights see the remaining gap. Hot and cold marks fade linearly over five weeks. Weekly decay is 1.12%. A classic beats the forecast by 0.45 stars, a run takes five straight results, and a move over four weeks qualifies for a line at 15% of the leader's power. The complete set of `WALK_` values is in [the constants table](../packages/constants/constants.md).

The baseline chances are 0.85% for a big night and 0.35% for a cold one. Age past 30 and recent squashes raise the odds of a cold night. A headliner with 20 nights in four weeks draws a staleness penalty. A streak of at least five losses raises the cold odds further when that stale headliner loses badly or ordinarily to a smaller name. A good loss avoids this extra penalty. The ordinary multiplier varies by up to 0.15 either side of the adjusted centre. A big night adds 1.5 to the centre and a cold night subtracts 0.75. The mean includes both tails. The draw uses the seed, week and day, booking ID and wrestler ID. The show date distinguishes separate performances of the same booking on the loop.

The standard draft parks signature moves, and none of the five loop towns matches a billed hometown in the city list. The harness therefore tests local recognition through town memory and television. The unit tests cover the extra odds on home ground and after a signature finish.

### Oakes and Zeller

Seed 59, weeks 93–104. Start with the approved opening of week 93 to compare the same feud. Each version produced 55 meetings and 20 wins for Doctor Zeller, 22, over Harv Oakes, 41. Ten wins were dirty and ten came by disqualification. Oakes lost well in all 20. The gap entering a week sets the award for each of the five wins that week.

| Week and finish | Approved gap | Approved award per win | Retuned gap | Retuned award per win |
|---|---:|---:|---:|---:|
| 96, dirty | 230.17 | 1.51 | 229.43 | 10.80 |
| 97, DQ | 218.95 | 0.62 | 172.42 | 3.35 |
| 100, DQ | 179.85 | 0.55 | 134.28 | 2.68 |
| 104, dirty | 189.60 | 1.47 | 141.09 | 7.04 |
| Mean award | | 1.04 | | 5.97 |

The old calculation gave little credit for a large absolute lead. The extra award tracks the gap on each booking, with the same half share for a dirty finish and one fifth for a DQ. Gross gain per winning night, including performance, reaction and win bonus, rose from 5.63 to 9.58. The twelve-week totals include other results and decay.

| Wrestler | Opening | Approved close | Retuned close |
|---|---:|---:|---:|
| Zeller | 387.1, fifth | 450.4, fourth | 522.4, third |
| Oakes | 605.0, first | 606.7, first | 614.1, first |

A fresh run from week 1 follows a different schedule. Over the same dates Zeller rose from 418.6 (third) to 457.4 (second) while Oakes slipped from 453.7 (second) to 448.5 (third). They did not meet during those weeks. The controlled comparison above is separate from the tables for the 100 fresh seeds.

### Three stories from the retuned run

These lines were among the two largest swings selected for their weeks. Weeks count from the start of the save.

**A breakout in seed 1.** Boris Belov opened twelfth at 185.3, reached second and ended the first year fourth at 481.4. A breakout can be temporary.

- Week 21, Tuesday — “Millbrook cheered Boris Belov after the upset of Red Sutter.”
- Week 26, Wednesday — “Fairview cheered Boris Belov after the upset of Otis Colter.”

**A veteran fading in seed 1.** The Crimson Defender, 41, opened year three second at 451.0. By week 115 the Defender was fourth at 387.3. A week later it was fifth at 347.5. By week 122 the Defender had fallen to seventh at 289.6 and ended the year tenth at 186.8.

- Week 115, Monday — “Port Quinlan went quiet for The Crimson Defender after four weeks of heavy bookings.”
- Week 122, Tuesday — “Millbrook went quiet for The Crimson Defender after four weeks of heavy bookings.”

**A veteran who stood firm in seed 1.** In weeks 13–21 Red Sutter lost well 14 times to Belov. Sutter went from 514.7 to 516.5 as Belov climbed from 245.0 to 332.3.

- Week 19, Friday — “Lone Pine cheered Red Sutter after 5 straight wins.”
- Week 21, Wednesday — “Fairview cheered Boris Belov after the upset of Red Sutter.”

## Step 3, parked: a feud that pays

**Parked** (the owner, 2026-12-22). The build is kept on the branch `build/feud-pays` and was never shipped; Version 277 and I410 are free again. Inside the bands the pay was too small to change play, so step 4 goes first.

Step 3 pays a feud in Star Power for each week it draws (I410). Each week a feud works, it adds Star Power in proportion to the fans its advertised bouts brought in. 60% goes to the side that won more of the week's meetings; the rest splits by how well each side worked. At the blowoff the winner also takes half of everything the feud paid. A challenger who has won at least two of the feud's weeks off a top-three star, and more than the star has, is billed in the main event of a big show and wins the blowoff clean.

All runs use the Version 273 world and counting rules, 100 seeds over 5 years: `pnpm exec tsx packages/cli/src/sameness-harness.ts after|feud-pay 1-100 5`. Every figure was checked again on seeds 101–200.

| Measure | Version 273 | Feud pay | Seeds 101–200: 273 → feud pay | Target |
|---|---:|---:|---:|---|
| Top-three finish after ≥3 winning weeks against one opening top-three rival | 14.3% (201 of 1,404) | 15.9% (217 of 1,363) | 15.8% → 15.3% | ≥40% |
| The same, counting only weeks won while the two had a feud running | 14.5% (199 of 1,372) | 16.3% (214 of 1,312) | 16.1% → 15.2% | — |
| Feuds ending with both sides up | 27.7% | 29.0% | 28.4% → 29.3% | about 50% |
| Veteran ends lower, all veteran feuds | 85.0% | 84.8% | 84.1% → 84.7% | ≤60% |
| Breakouts per year | 1.33 | 1.40 | 1.34 → 1.36 | 0.7–1.4 |
| Fades outside the top third per year | 0.61 | 0.62 | 0.61 → 0.66 | 0.5–1.4 |
| Opening leader still first at year end | 30.7% | 35.7% | 30.3% → 32.6% | 30–45% |
| Mean Spearman ρ, week 1 to 52 | 0.675 | 0.668 | 0.681 → 0.664 | 0.6–0.8 |
| Average Star Power per roster week | 302.90 | 306.45 (+1.2%) | 295.05 → 294.92 | within 5% |
| Attendance and gate per show | 1,354.0 / $2,666.94 | 1,351.8 / $2,658.76 | 1,349.8 / $2,684.64 → 1,350.0 / $2,661.42 | within 5% |
| Median closing cash | $208,755 | $190,786 (−8.6%) | $226,194 → $202,598 (−10.4%) | within 10% |
| Folds in 100 seeds | 20 | 19 | 19 → 21 | ≤20 |

**The bands held; the targets were missed.** Every Version 273 band holds on seeds 1–100. On seeds 101–200, cash falls 0.4 points past the 10% band and folds rise one past 20. Median cash moves this much between near-identical settings: the booker change alone, with no pay at all, read −2.7% on one seed set and −20% on the other. The owner's answer ("Keep one breakout a year") puts the bands first. The breakout cap is what stops the pay: a bottom-half wrestler reaching the top three is a breakout, so 40% of about 1,350 repeat winners would add roughly one breakout a year on top of 1.33. The other two targets, feuds ending with both up and veterans ending lower, barely moved at any setting the bands allowed.

**The pay is small as tuned.** The feud pay accounts for about 1% of the year's Star Power change. A working feud's week pays each side a few points.

### The trials

Each row is one 100-seed run. "Billing" is where the challenger with the star's number is moved to the main event.

| Rate | Win share | Final share | Decay | Billing | Breakouts | ρ | Star Power | Cash | Both up | Veteran lower | Repeat winners |
|---:|---:|---:|---:|---|---:|---:|---:|---:|---:|---:|---:|
| 0.05 | 0.6 | 0.5 | 0.0112 | every card | 2.02 | 0.562 | 944.4 | −$753 | 53.3% | 64.4% | 17.2% |
| 0.005 | 0.6 | 0.5 | 0.0112 | every card | 1.42 | 0.663 | 372.3 | $164,469 | 35.0% | 78.2% | 14.8% |
| 0.002 | 0.6 | 0.5 | 0.0112 | every card | 1.39 | 0.679 | 328.5 | $180,761 | 32.0% | 81.2% | 16.3% |
| 0.005 | 0.6 | 0.5 | 0.0138 | every card | 1.44 | 0.648 | 319.9 | $179,456 | 31.4% | 80.0% | 16.7% |
| 0.01 | 0.6 | 0.5 | 0.016 | every card | 1.49 | 0.643 | 344.7 | $180,886 | 33.8% | 78.9% | 15.2% |
| 0.02 | 0.6 | 0.5 | 0.021 | every card | 1.86 | 0.575 | 373.5 | $158,312 | 35.1% | 78.8% | 17.0% |
| 0.03 | 0.6 | 0.5 | 0.026 | every card | 2.00 | 0.571 | 384.6 | $142,685 | 37.4% | 75.3% | 18.7% |
| 0 | — | — | 0.0112 | every card | 1.25 | 0.694 | 295.6 | $180,639 | 29.3% | 81.8% | 15.5% |
| 0.01 | 0.3 | 0.25 | 0.016 | none | 1.54 | 0.643 | 327.9 | $171,950 | 33.0% | 80.6% | 16.7% |
| 0.01 | 0.2 | 0 | 0.016 | none | 1.58 | 0.654 | 309.1 | $187,108 | 33.3% | 80.3% | 16.4% |
| 0.02 | 0.2 | 0.25 | 0.021 | none | 1.69 | 0.631 | 339.0 | $163,582 | 35.6% | 77.7% | 16.4% |
| 0.005 | 0.3 | 0.5 | 0.0138 | none | 1.48 | 0.645 | 322.5 | $195,171 | 31.5% | 82.3% | 15.7% |
| 0.02 | 0 | 0 | 0.021 | none | 1.57 | 0.652 | 305.5 | $192,093 | 37.0% | 75.3% | 15.4% |
| 0 | — | — | 0.0112 | big shows | 1.34 | 0.672 | 305.4 | $203,107 | 27.8% | 83.7% | 14.1% |
| 0.002 | 0.6 | 0.5 | 0.0118 | big shows | 1.40 | 0.671 | 320.3 | $196,735 | 30.3% | 83.4% | 14.7% |
| 0.003 | 0.3 | 0.25 | 0.0122 | big shows | 1.41 | 0.672 | 318.3 | $187,612 | 30.5% | 82.9% | 15.0% |
| **0.002** | **0.6** | **0.5** | **0.0125** | **big shows** | **1.40** | **0.668** | **306.5** | **$190,786** | **29.0%** | **84.8%** | **15.9%** |
| 0.003 | 0.6 | 0.5 | 0.013 | big shows | 1.44 | 0.660 | 307.3 | $188,103 | 29.5% | 82.3% | 16.1% |

The bold row is the tuned build. Two findings decided it:

- **Billing on every card cost money.** On seeds 101–200, with no pay at all, moving the challenger to the top of every loop card cut median cash from $226,194 to $197,062, and it did not raise the repeat-winner rate (15.3% without it, 14.4% with it). The tuned build bills the challenger in a big show's main event only; the loop card keeps the booker's usual order.
- **Any pay that moved the targets broke a band.** Lowering the win share or the final share spread the pay more evenly, but breakouts still rose past 1.4.

The branch adds a `feud` source to the harness's Star Power breakdown, for the weekly pay and the blowoff share. Without it, the parts no longer summed to each wrestler's change.

## Step 4: the rotate loop

Step 4 makes a pairing on the weeknight card pay for meeting again the next week, and rewards one that didn't (I410, `repeatRules: 'rotate-v1'`, new careers only). The booker weighs the cost. When a running feud's repeat isn't worth it, he puts both wrestlers in other bouts and gives the feud a promo.

**The tuned numbers.** A bout whose pair met on last week's weeknight card rates 4% lower. Two weeks running is 8%, and three or more is 12%. A pair that didn't meet last week rates 10% higher. A feud needs two weeknight matches, as well as its weeks, before its blowoff. Big shows never carry the cost.

All runs use the Version 273 world and counting rules, 100 seeds over 5 years: `pnpm exec tsx packages/cli/src/sameness-harness.ts after|rotate 1-100 5`. They measure the booker's own cards, not a player's. The cost was chosen on seeds 1–200 and then checked on seeds 201–300, which played no part in the choice.

| Measure | Seeds 1–100: before → after | Seeds 101–200 | Seeds 201–300 | Band or target |
|---|---:|---:|---:|---|
| Weeknight bouts repeating last week's pairing | 70.4% → 43.9% | 69.7% → 43.0% | 69.5% → 42.8% | about 40%, at most 45% |
| Main events repeating | 94.2% → 76.3% | 94.3% → 75.4% | 94.1% → 75.1% | **about 50%: missed** |
| Weeks a main event runs, mean (median) | 2.96 (2) → 2.35 (1) | 3.00 (2) → 2.27 (1) | 2.93 (2) → 2.27 (1) | — |
| Average weeknight bout, stars | 2.068 → 2.058 | 2.075 → 2.072 | 2.072 → 2.070 | within 2% |
| Heat at the blowoff | 6.196 → 6.179 | 6.169 → 6.153 | 6.180 → 6.169 | not lower: **0.2–0.3% lower** |
| Breakouts per year | 1.33 → 1.23 | 1.34 → 1.15 | 1.13 → 0.99 | 0.7–1.4 |
| Fades outside the top third per year | 0.61 → 0.51 | 0.61 → 0.53 | 0.56 → 0.54 | 0.5–1.4 |
| Opening leader still first at year end | 30.7% → 36.0% | 30.3% → 39.2% | 32.4% → 34.2% | 30–45% |
| Mean Spearman ρ, week 1 to 52 | 0.675 → 0.695 | 0.681 → 0.716 | 0.708 → 0.722 | 0.6–0.8 |
| Average Star Power per roster week | 302.9 → 296.9 (−2.0%) | 295.1 → 292.5 (−0.9%) | 293.7 → 291.3 (−0.8%) | within 5% |
| Attendance per show | 1,354 → 1,363 | 1,350 → 1,352 | 1,358 → 1,360 | within 5% |
| Gate per show | $2,667 → $2,675 | $2,685 → $2,688 | $2,693 → $2,705 | within 5% |
| Median closing cash | $208,755 → $212,438 (+1.8%) | $226,194 → $233,138 (+3.1%) | $232,101 → $259,057 (**+11.6%**) | within 10% |
| Folds in 100 seeds | 20 → 18 | 19 → 20 | 19 → 14 | at most 20 |

**Every slot rotates more.** Repeats by slot on seeds 1–100:

| Slot | Before | After |
|---|---:|---:|
| Main event | 94.2% | 76.3% |
| Semi-main | 89.6% | 59.1% |
| Third | 76.0% | 40.7% |
| Fourth | 57.5% | 26.8% |
| Fifth | 46.5% | 21.5% |
| Opener | 48.1% | 29.1% |

**The main event target was missed at every setting.** The strongest cost tried (10% a week) got main events down to 64% and cost 16% of cash. A main event is usually the hottest feud, and a feud needs matches to build, so most weeks the repeat is still the booker's best call. The bands come before the targets, so this stands.

**One band failed on one seed set.** On seeds 201–300 median cash rose 11.6%, past the 10% band. Over all 300 seeds it rises 1.9% ($223,621 → $227,786; 95% bootstrap interval −9% to +13%), and folds go from 58 to 52. Resampling the 300 seeds shows that a single set of 100 can read anywhere from −17% to +19% with this same rule. So 11.6% on one set doesn't show a real change, and one set can't settle a 10% cash band either. Future steps should judge cash on 300 seeds.

**Feuds breathe.** A feud now has about 0.8 promo-only weeks (almost none before) and about 6.0 weeks with a match (7.0 before).

**A player's storyline rotates too.** On weeks with a scripted feud match, the booker keeps his other bouts around it. The runs below cover 45 new careers over 20 weeks, with the hottest feud scripted into every weeknight main event. They count the other bouts in weeks without a big show. "Before the fix" is the version the final review tested.

| Weeknight cards | Undercard repeats | Mean rating multiplier | Average bout, stars |
|---|---:|---:|---:|
| The booker's own | 30% | 1.046 | 2.267 |
| Scripted feud, before the fix | 73% | 0.962 | 2.192 |
| **Scripted feud, as shipped** | **31%** | **1.045** | **2.257** |
| Scripted feud, without the rule | 75% | 1.000 | 2.295 |

### The trials

Each row is one 100-seed run. The first group has no lift. The second adds the 10% lift for a fresh pairing (the owner: "Balance cost and lift"). The third also lets a promo week build a feud at its last match's rating, which is the shipped rule.

| Cost a week | Lift | Promo week builds | Seeds | Card repeats | Main repeats | Median cash | Folds |
|---:|---:|---|---|---:|---:|---:|---:|
| 0.10 | — | no | 1–100 | 42% | 72% | −30% | 23 |
| 0.05 | — | no | 1–100 | 52% | 82% | −24% | 23 |
| 0.02 | — | no | 1–100 | 57% | 87% | −10.3% | 22 |
| 0.01 | — | no | 1–100 | 60% | 88% | −9.0% | 19 |
| 0.10 | 0.10 | no | 1–100 | 35% | 64% | −15.7% | 23 |
| 0.07 | 0.10 | no | 1–100 | 39% | 71% | −18.5% | 21 |
| 0.05 | 0.10 | no | 1–100 | 42% | 73% | −1.9% | 21 |
| 0.05 | 0.10 | no | 101–200 | 42% | 74% | −11.6% | 23 |
| 0.05 | 0.10 | yes | 1–100 / 101–200 | 42% / 42% | 74% / 74% | −5.0% / −0.6% | 21 / 21 |
| **0.04** | **0.10** | **yes** | **1–100 / 101–200** | **44% / 43%** | **76% / 75%** | **+1.8% / +3.1%** | **18 / 20** |
| 0.03 | 0.10 | yes | 1–100 / 101–200 | 45% / 45% | 77% / 78% | +9.3% / +5.4% | 20 / 20 |

- **Cost alone couldn't work.** The booker can't avoid every repeat, so any cost made the average card worse, and cash fell. The lift pays the card back.
- **0.04 was the strongest cost to hold every band on both sets.** At 0.05, folds passed 20 on both.
- **Promo weeks had to build.** Before that rule a promo week counted as a zero-star match, and blowoffs came in 1.5–2% cooler. With it the gap is 0.2–0.3%.

## Step 5: the night decides

Step 5 makes a booked time a plan (I411, `nightRules: 'night-v1'`, new careers only). Each match in each town gets one roll. It sets how well the match rates and how long it runs. A full house helps the roll. A thin house hurts it, and so does following a hot match. No DQ and cage swing wider around the same average.

**The tuned numbers.** All are in `NIGHT` in `packages/engine/src/match/night.ts`.

- *Rating.* The roll moves an average match's quality by 19% at one standard deviation before skill narrows it, and the bad side runs up to 40% deeper for unskilled wrestlers. On 8% of nights the roll is 3.75 times as wide.
- *Length.* The same roll moves the length by 27% of the booking at one standard deviation, and by half as much again under two out of three falls. One match in six goes the other way: short and hot, or long and dragging. No match runs under half its booking or over one and a half times it.
- *Gambles.* No DQ and cage swing 1.5 times as wide.
- *The house and the match before.* A house 95% full or more adds 0.35 to the roll. One under 40% full takes 0.35 away, and so does following a match that tore the house down. The average push, −0.085, is taken back out.

These figures cover 300 seeds of 5 years each way: `pnpm exec tsx packages/cli/src/sameness-harness.ts rotate|night 1-300 5`. "Today" is Version 277. The numbers were chosen on seeds 1–20. They measure the booker's own cards, not a player's.

| Measure | Today | Target | Result |
|---|---:|---|---:|
| Matches within 3 minutes of the booking | 100% | about 7 in 10 | 71.6% |
| Matches 6 or more minutes off | 0 | about 1 in 10 | 12.2% |
| Gap between a match's shortest and longest town in a week | 0 | about 8 minutes | **6.7 minutes** |
| Most common weeknight main event length | 20 minutes, 49.9% | none above 20% | 10 minutes, 10.3% |
| The night moves the true rating half a star or more | — | about 10%, neither way more than twice the other | 10.0%: 4.7% up, 5.2% down |
| The night moves it a full star or more | — | about 1 in 50 | 1 in 54 |
| No DQ and cage moved half a star or more | — | about 3 in 10 | 35.9% |
| Every other match moved half a star or more | — | about 1 in 10 | 9.8% |
| Results inside the booker's forecast range | 77.1% | about 80% (75–85%) | 76.7% |
| A card booked a quarter star better a match comes out ahead | 100% | at least 95% | 99.5% |

The town gap is the one miss. More swing in length would close it, but matches 6 or more minutes off would rise further past 1 in 10.

The limits, which win over the targets if they conflict:

| Limit | Today | Result | Band |
|---|---:|---:|---|
| Breakouts per year | 1.12 | 1.12 | 0.7–1.4 |
| Fades outside the top third per year | 0.53 | 0.52 | 0.5–1.4 |
| Opening leader still first at year end | 36.4% | 35.4% | 30–45% |
| Mean Spearman ρ, week 1 to 52 | 0.711 | 0.714 | 0.6–0.8 |
| Average match, stars | 2.071 | 2.069 (−0.1%) | within 2% |
| Average weeknight match, every town, seeds 1–100 | 2.058 | 2.052 (−0.3%) | within 2% |
| Average Star Power per roster week | 293.5 | 293.8 (+0.1%) | within 5% |
| Attendance per show | 1,358 | 1,342 (−1.2%) | within 5% |
| Gate per show | $2,689 | $2,719 (+1.1%) | within 5% |
| Median closing cash | $227,786 | $233,724 (+2.6%) | within 10% |
| Folds in 300 seeds | 52 | 52 | at most 60 |

**Step 4's weeknight average reads lower than it is.** It counts each match's last town of the week. Last towns draw thinner houses, and here that costs them stars, so that measure falls 2.3%. Every town together is the row above.

**The star targets are met, so step 2 closes with this step.** Step 2 was to give nights a long tail of ratings: a tenth of matches now move half a star, and one in 54 moves a full star.

### The trials

Each row is 20 seeds of 5 years, `night` rules except the first.

| Rating spread | Length spread | Gamble | Wide nights | Within 3 min | 6+ off | Town gap | Half star up / down | Full star | Gambles moved | Breakouts |
|---:|---:|---:|---|---:|---:|---:|---:|---:|---:|---:|
| none (today) | — | — | — | 100% | 0 | 0 | — | — | — | 1.11 |
| 0.18 | 0.27 | 1.75 | 8% at 3.75× | 72.5% | 11.9% | 6.6 | 4.3% / 5.0% | 1.8% | 43.1% | 1.23 |
| 0.18 | 0.25 | 1.75 | 10% at 3× | 74.6% | 10.6% | 6.4 | 4.3% / 4.9% | 1.5% | 41.3% | 1.16 |
| 0.20 | 0.29 | 1.6 | 8% at 3× | 70.2% | 13.1% | 6.9 | 4.9% / 5.4% | 1.5% | 41.3% | 1.23 |
| **0.19** | **0.27** | **1.5** | **8% at 3.75×** | **72.1%** | **12.1%** | **6.7** | **4.7% / 5.2%** | **1.9%** | **35.9%** | **1.36** |
| 0.19 | 0.27 | 1.3 | 8% at 3.75× | 72.2% | 12.1% | 6.7 | 4.6% / 5.1% | 1.9% | 29.2% | 1.33 |

- **The gamble settled at 1.5, not the design's "about twice as wide".** At 1.75, 4 in 10 cage and No DQ matches moved half a star. At 1.3 the share is nearer 3 in 10, but the difference from an ordinary match is harder to feel.
- **Breakouts held without help.** `SURPRISE_SHARE`, the brake on how far a surprise moves Star Power, stays at 1. Twenty seeds read high; 300 seeds give 1.12, the same as today.

## Files from the original study

- `world.ts`: the sandbox new game.
- `collect.ts`: the run and the logs (`--verify` for the wrapper check).
- `analyze.py`: the measures; writes `results.md`.
- `build_report.py`: this report.
- `out/`: the per-seed CSVs (about 300 MB).

The original study used these commands from the repository root with the external scripts in a sibling directory.

```
for k in 0 1 2 3; do npx tsx ../sameness/collect.ts $((k*25+1)) $((k*25+25)) 5 ../sameness/out & done; wait
cd ../sameness && python3 analyze.py out && python3 build_report.py
```

# Payoff M1a — calibration report

Scenario `standard-1950s`, engine 0.9.0, ruleset formula-spec-0.3, constants `8a6c8ce44a4e582a503dbf9a185959047096de0294cf6c2eb10f48497af0d8c7`.
100 seeds × 30 years on the real AI (owner pricing), 3000 territory-years; 20 fixed-price runs; controlled reruns on 20 seeds each. Fixed staff (spec §2.4).

**Summary:** 18 measures meet their target, 6 miss, 7 are reported without a numeric target, 1 are unavailable (each with its reason). Meeting the targets is not part of M1a's definition of done (brief §10): this report is the starting point for tuning with the designer.

## Every §11.2 measure

| Measure | Target | Measured | Counts / denominator | Status |
|---|---|---|---|---|
| Star distribution: median (ordinary cards) | 1.5–2.5★ | 2.00★ | 4452519 completed loop matches | ✅ meets |
| Star distribution: ≥ 4★ share (ordinary cards) | 2–5% | 3.20% | 142377 / 4452519 | ✅ meets |
| 5★ rate, territory-wide (all shows) | ≤ 0.5% | 0.026% | 1233 / 4667289 completed matches | ✅ meets |
| Tentpole peak: a 5★ match at an elite tentpole | 20–35% of eligible tentpoles | 38.1% | 99 / 260 eligible tentpoles (top decile of Prestige among seeds that year, year ≥ 5) | ❌ misses |
| Tentpole peak: ordinary promotions | < 5% | 17.6% | 413 / 2340 other tentpoles, year ≥ 5 | ❌ misses |
| Tentpole peak: a 5★ main event (elite · ordinary) | reported | 31.5% · 13.7% | 82 / 260 elite and 320 / 2340 ordinary tentpoles, year ≥ 5 | ℹ️ reported |
| Perfect card: ≥ 2 five-star matches at an elite tentpole | a rare legend (reported) | 3.5% | 9 / 260 eligible tentpoles (top decile of Prestige among seeds that year, year ≥ 5) | ℹ️ reported |
| Perfect card: ordinary promotions | < 2% | 1.2% | 27 / 2340 other tentpoles, year ≥ 5 | ✅ meets |
| Concentration: 5★ main event when ≥ 80% of focus is on it (non-elite) | 5–15% of such big shows; undercard ≥ 0.5★ lower | 46.7%; undercard -0.03★ vs unconcentrated | 7 / 15 concentrated big shows; undercard compared on 15 | ⚪ unavailable: not comparable in live runs: under O98 the booker splits the tentpole 50/50, so the 15 big shows with ≥ 80% focus on the main event are exceptions (a headliner drops out), set against ordinary big shows; it needs a paired same-card experiment |
| Backstage refusals per territory-year | a few per year | 1.20 | 3599 refusals in 3000 territory-years | ✅ meets |
| Refusals by Do Business band (concentrated below 40) | concentrated in DB < 40 | <40: 15.59% (29/186) · 40-69: 3.22% (704/21848) · 70+: 0.82% (2866/349642) | refusals / eligible refusal checks by the loser's Do Business at the start of the week | ✅ meets |
| Trustworthy wrestlers (DB ≥ 70): refusals per wrestler-decade | < 1 | 0.827 | 2866 refusals in 34643 wrestler-years at DB ≥ 70 | ✅ meets |
| In-ring double-crosses per territory-year | once every 5–10 years (0.10–0.20 a year) | 0.158 | 475 double-crosses in 3000 territory-years | ✅ meets |
| Double-crosses per called bluff | reported (almost all double-crosses follow a called bluff) | 19.8% | 475 / 2401 called bluffs | ℹ️ reported |
| Unannounced double-crosses | essentially never | 0.0005% | 22 / 4667289 completed matches | ✅ meets |
| Blown finishes (no contests) | reported | 0.0106% | 497 / 4667786 matches | ℹ️ reported |
| Career length to retirement, school recruits (Kaplan–Meier median) | 14–22 years | 16.1 years | 5553 signed school recruits; exits: retirement 493 · release 0 · departure 4117 · fold 0 · censored 943 (departures, releases, folds and active careers censored) | ✅ meets |
| Career length to retirement, school recruits: 90th percentile | ≥ 25 years | 22.1 years | Kaplan–Meier, as above | ❌ misses |
| Career length to any exit, school recruits (KM median); appearances per wrestler-year | reported | 3.1 years; 248 appearances a year | 5553 careers, 23938 wrestler-years | ℹ️ reported |
| "Other" recruits reaching top-quartile Star Power (of signed) | ≈ 15% | 31.3% | 479 / 1531 signed "other" recruits; unsigned expiries 54778 of 62211 arrivals | ❌ misses |
| Occupancy at launch (year 1), circuit-wide, owner pricing | 40–80% | 78.7% | attendance / capacity over every show in year 1, 100 runs | ✅ meets |
| Occupancy after Prestige matures (year ≥ 5), owner pricing | 40–80% | 66.1% | by town over the whole run: T-A 91% · T-B 60% · T-C 50% · T-D 41% · T-E 33% | ✅ meets |
| Occupancy at fixed prices ($1.50), years 1 and ≥ 5 | 40–80% | 83.1% → 84.0% | 20 fixed-price runs (same seeds, owner never reprices) | ❌ misses |
| Heat: pre-blowoff lift at B ≈ 1.10 (quality / draw) | ≈ +25% quality / +45% draw | +27% / +50% (all blowoffs: +29% / +54%) | 31677 blowoffs with B in [1.08, 1.12] of 76470 | ✅ meets |
| Heat: E falls ≥ 50% after a blowoff | E drops ≥ 50% | 99.8% of blowoffs spend ≥ 50% of E (median 50%) | 76470 blowoffs; measured against the E built up that week (buildup comes first, brief §3a); against the week's opening E the median after/before is 0.51 | ✅ meets |
| Feuds: weeks from program start to blowoff (median) | 4–10 weeks | 8 weeks (p10 5, p90 9) | 76470 blowoffs; programs ending by staleness 3.6% of 192957 (apart before MAX_RUN 109624) | ✅ meets |
| Top Star Power: top-1 / median of top-10 (year ≥ 3, ≥ 10 eligible) | ≥ 2× | 5.51× median (p10 3.25×); top main-eventer's share 56% | 2800 of 2800 territory-years had ≥ 10 active wrestlers | ✅ meets |
| Town popularity stays within 35–75 (year-end, every town) | within 35–75 for a competent promotion | 100.0% within; median 48 (p10 45, p90 53) | 15000 town-years | ✅ meets |
| Town popularity after a double-cross (52 weeks later vs before) | a mishandled one visibly dents a town for a year or more | median change 1.5 | 478 incidents with 52 weeks of follow-up | ℹ️ reported |
| Survival to the horizon: competent owners (Business Sense ≥ 50) | most seeds survive 30 years | 100.0% | 61 / 61 runs; by archetype: old_schooler 28/28 · money_man 26/26 · showman 25/25 · expansionist 21/21 | ✅ meets |
| Weak owners (Business Sense < 50) can fold in 5–15 years | some fold in 5–15 years | 0 of 39 folded | fold weeks: none | ❌ misses |
| Roster shortages and emergency cards (reported apart from survival) | reported | 1 shortage cards, 0 cancelled shows | 3000 territory-years | ℹ️ reported |

## Diagnosis of the misses

For each missed target: the evidence, which side of the target it misses on, and candidate drivers. Every number is computed from these runs or their constants. Drivers are hypotheses unless a controlled rerun (one constant changed, same seeds) is cited.

### Occupancy at a fixed price is too high

- **Evidence.** Occupancy at fixed prices ($1.50), years 1 and ≥ 5: 83.1% → 84.0% (20 fixed-price runs (same seeds, owner never reprices); target 40–80%).
- **Reading.** With owner pricing occupancy is within the band (79% at launch, 66% mature), so the miss is specific to the fixed price: 84% at $1.50 against 66% at the owners' prices means the owners charge more than $1.50 on average and the draw model's demand exceeds the band at $1.50.
- **Untested.** No controlled rerun in this report bears on these measures; the drivers above are hypotheses.

### Tentpole peak: elite tentpoles too often have a 5★ match; ordinary tentpoles too often have a 5★ match

- **Evidence.** Tentpole peak: a 5★ match at an elite tentpole: 38.1% (99 / 260 eligible tentpoles (top decile of Prestige among seeds that year, year ≥ 5); target 20–35% of eligible tentpoles). Perfect cards: 3.5% (9 / 260 eligible tentpoles (top decile of Prestige among seeds that year, year ≥ 5); target a rare legend (reported)). 5★ territory-wide: 0.026% (1233 / 4667289 completed matches; target ≤ 0.5%).
- **Evidence.** Tentpole peak: ordinary promotions: 17.6% (413 / 2340 other tentpoles, year ≥ 5; target < 5%). Perfect cards: 3.5% (9 / 260 eligible tentpoles (top decile of Prestige among seeds that year, year ≥ 5); target a rare legend (reported)). 5★ territory-wide: 0.026% (1233 / 4667289 completed matches; target ≤ 0.5%).
- **Levers.** The booker saves programs for December (no blowoffs on the big shows of the last TENTPOLE_BUILD_MONTHS months) and splits the tentpole 50/50 between the main event and the semi; the night lifts its matches ×TENTPOLE_OCCASION_MULT (1.3) (O98). A 5★ match still needs a strong pair: the elite rosters' best pairs work like 60-grade workers.
- **Controlled rerun (causal for what it moves).** `DEPART_BASE` 0.001 → 0.0005 on the same seeds: Tentpole peak: a 5★ match at an elite tentpole 36.5% → 36.5%; Tentpole peak: ordinary promotions 21.4% → 17.1%.
- **Controlled rerun (causal for what it moves).** `REFUSAL_R0` -3.75 → -4.5 on the same seeds: Tentpole peak: a 5★ match at an elite tentpole 36.5% → 34.6%; Tentpole peak: ordinary promotions 21.4% → 10.5%.

### Careers to retirement: the 90th percentile is too short

- **Evidence.** Career length to retirement, school recruits: 90th percentile: 22.1 years (Kaplan–Meier, as above; target ≥ 25 years).
- **Supporting series.** Signed recruits' exits: retirement 624 · release 5 · departure 5208 · fold 0 · censored 1247. Career to any exit: 3.1 years; 248 appearances a year. Roster Promoter Loyalty (median / p10): y1 36/25, y5 39/24, y10 40/26, y20 42/27, y30 42/27.
- **Candidate drivers.** Retirement comes when Longevity runs out (§6.4: age, wear and injuries); departures, releases and folds censor careers before then, so the upper tail is set by how many careers survive departures (§9) long enough to retire.
- **Controlled rerun (causal for what it moves).** `DEPART_BASE` 0.001 → 0.0005 on the same seeds: Career length to retirement, school recruits: 90th percentile 21.9 years → 21.1 years; Career length to any exit, school recruits (KM median); appearances per wrestler-year 3.2 years; 251 appearances a year → 5.7 years; 250 appearances a year.
- **Controlled rerun (causal for what it moves).** `REFUSAL_R0` -3.75 → -4.5 on the same seeds: Career length to retirement, school recruits: 90th percentile 21.9 years → 21.5 years; Career length to any exit, school recruits (KM median); appearances per wrestler-year 3.2 years; 251 appearances a year → 3.2 years; 252 appearances a year.

### "Other" recruits reach the top quartile too often

- **Evidence.** 31.3% (479 / 1531 signed "other" recruits; unsigned expiries 54778 of 62211 arrivals; target ≈ 15%).
- **Candidate driver.** The top quartile is relative to the roster around them: the weaker and shorter-lived the school recruits, the easier it is for an "other" recruit to reach it.
- **Controlled rerun (causal for what it moves).** `DEPART_BASE` 0.001 → 0.0005 on the same seeds: "Other" recruits reaching top-quartile Star Power (of signed) 32.1% → 36.4%.
- **Controlled rerun (causal for what it moves).** `REFUSAL_R0` -3.75 → -4.5 on the same seeds: "Other" recruits reaching top-quartile Star Power (of signed) 32.1% → 29.4%.

### No weak owner folds

- **Evidence.** 0 of 39 folded (fold weeks: none; target some fold in 5–15 years). Competent owners: 100.0%. Median annual profit by year: y1 $165,771, y2 $220,936, y3 $196,209, y5 $159,220, y10 $177,307, y20 $201,814, y30 $206,423. Median final cash: $5,660,180.
- **Reading.** Median profit is positive in every sampled year, so the median run never approaches the fold line (§5.7); a weak owner folds only if Business Sense moves the books far more than it does.
- **Controlled rerun (causal for what it moves).** `DEPART_BASE` 0.001 → 0.0005 on the same seeds: Weak owners (Business Sense < 50) can fold in 5–15 years 0 of 3 folded → 0 of 3 folded.
- **Controlled rerun (causal for what it moves).** `REFUSAL_R0` -3.75 → -4.5 on the same seeds: Weak owners (Business Sense < 50) can fold in 5–15 years 0 of 3 folded → 0 of 3 folded.

### Other findings for tuning (not §11.2 targets)

- **The year-1 peak (D78, O76).** Year 1 beats the mature territory: the announcer metric 5701 against 4585. Roster median career matches: y1 2885, y2 2659, y3 2231, y5 671, y10 825, y20 935, y30 1053. Method B scores years against earlier ones, so a year-1 peak pushes owners' and announcers' scores down; the designer's ruling is to fix the starting world rather than the scoring rule.

## Controlled reruns

One constant changed, the same seeds, everything else equal. Each row compares the variant with the baseline on those seeds.

| Change | Measure | Baseline | Variant |
|---|---|---|---|
| `DEPART_BASE` 0.001 → 0.0005 | Town popularity stays within 35–75 (year-end, every town) | 100.0% within; median 49 (p10 46, p90 53) | 100.0% within; median 49 (p10 46, p90 54) |
| `DEPART_BASE` 0.001 → 0.0005 | Occupancy at launch (year 1), circuit-wide, owner pricing | 77.9% | 78.2% |
| `DEPART_BASE` 0.001 → 0.0005 | Backstage refusals per territory-year | 1.26 | 1.17 |
| `DEPART_BASE` 0.001 → 0.0005 | In-ring double-crosses per territory-year | 0.167 | 0.213 |
| `DEPART_BASE` 0.001 → 0.0005 | Career length to retirement, school recruits (Kaplan–Meier median) | 15.7 years | 15.5 years |
| `DEPART_BASE` 0.001 → 0.0005 | Career length to any exit, school recruits (KM median); appearances per wrestler-year | 3.2 years; 251 appearances a year | 5.7 years; 250 appearances a year |
| `DEPART_BASE` 0.001 → 0.0005 | Occupancy after Prestige matures (year ≥ 5), owner pricing | 66.6% | 66.2% |
| `DEPART_BASE` 0.001 → 0.0005 | Star distribution: median (ordinary cards) | 2.00★ | 2.00★ |
| `DEPART_BASE` 0.001 → 0.0005 | Top Star Power: top-1 / median of top-10 (year ≥ 3, ≥ 10 eligible) | 5.73× median (p10 3.32×); top main-eventer's share 56% | 4.87× median (p10 3.10×); top main-eventer's share 54% |
| `REFUSAL_R0` -3.75 → -4.5 | Town popularity stays within 35–75 (year-end, every town) | 100.0% within; median 49 (p10 46, p90 53) | 100.0% within; median 48 (p10 45, p90 52) |
| `REFUSAL_R0` -3.75 → -4.5 | Occupancy at launch (year 1), circuit-wide, owner pricing | 77.9% | 78.1% |
| `REFUSAL_R0` -3.75 → -4.5 | Backstage refusals per territory-year | 1.26 | 0.60 |
| `REFUSAL_R0` -3.75 → -4.5 | In-ring double-crosses per territory-year | 0.167 | 0.068 |
| `REFUSAL_R0` -3.75 → -4.5 | Career length to retirement, school recruits (Kaplan–Meier median) | 15.7 years | 15.8 years |
| `REFUSAL_R0` -3.75 → -4.5 | Career length to any exit, school recruits (KM median); appearances per wrestler-year | 3.2 years; 251 appearances a year | 3.2 years; 252 appearances a year |
| `REFUSAL_R0` -3.75 → -4.5 | Occupancy after Prestige matures (year ≥ 5), owner pricing | 66.6% | 66.5% |
| `REFUSAL_R0` -3.75 → -4.5 | Star distribution: median (ordinary cards) | 2.00★ | 2.00★ |
| `REFUSAL_R0` -3.75 → -4.5 | Top Star Power: top-1 / median of top-10 (year ≥ 3, ≥ 10 eligible) | 5.73× median (p10 3.32×); top main-eventer's share 56% | 5.16× median (p10 3.18×); top main-eventer's share 56% |

## Supporting series

- **profitByYear:** `[{"year":1,"median":165771.14},{"year":2,"median":220935.75},{"year":3,"median":196209.44},{"year":5,"median":159219.72},{"year":10,"median":177306.67},{"year":20,"median":201814.15},{"year":30,"median":206422.72}]`
- **announcerByYear:** `[{"year":1,"median":5701.039470523776},{"year":2,"median":4905.133906789758},{"year":3,"median":4550.189001773342},{"year":5,"median":4087.3271994363768},{"year":10,"median":4396.222301575233},{"year":20,"median":4593.900955088029},{"year":30,"median":4584.911203850388}]`
- **prestigeByYear:** `[{"year":1,"median":719.529118821668},{"year":2,"median":1238.9905719006676},{"year":3,"median":1555.2741969819517},{"year":5,"median":2042.2071025213488},{"year":10,"median":2838.0658207811425},{"year":20,"median":3677.361067892349},{"year":30,"median":3802.2154940649007}]`
- **doBusinessMedianByYear:** `[{"year":1,"median":76.31157677714728},{"year":5,"median":85.7797888182184},{"year":10,"median":86.89586129636395},{"year":20,"median":89.24029267396725},{"year":30,"median":89.5406887541104}]`
- **loyaltyByYear:** `[{"year":1,"median":36.256199881033226,"p10":24.52382931579624},{"year":5,"median":39.4465288770503,"p10":24.403560075571477},{"year":10,"median":40.47381212493124,"p10":25.518182098564246},{"year":20,"median":41.735476488729894,"p10":27.38083560292567},{"year":30,"median":42.40153753423944,"p10":26.93050807875652}]`
- **finalCashMedian:** `5660180`
- **exitsOfSignedRecruits:** `{"retirement":624,"release":5,"departure":5208,"fold":0,"censored":1247}`
- **loopStarsMedianByYear:** `[{"year":1,"median":2.25},{"year":2,"median":2.25},{"year":3,"median":2},{"year":5,"median":1.75},{"year":10,"median":1.75},{"year":20,"median":2},{"year":30,"median":2}]`
- **rosterStorytellingByYear:** `[{"year":1,"median":46.275456536271236},{"year":2,"median":41.86022726501574},{"year":3,"median":36.021622363973464},{"year":5,"median":30.541488053807765},{"year":10,"median":28.752376579929248},{"year":20,"median":29.59393367902082},{"year":30,"median":30.879713765966887}]`
- **rosterPersonaByYear:** `[{"year":1,"median":51.06719903905755},{"year":2,"median":49.74568560691249},{"year":3,"median":48.389408094520206},{"year":5,"median":48.2331987219154},{"year":10,"median":48.29861702862103},{"year":20,"median":51.81010694302696},{"year":30,"median":53.40372301719418}]`
- **rosterCareerMatchesByYear:** `[{"year":1,"median":2885},{"year":2,"median":2659},{"year":3,"median":2231},{"year":5,"median":671},{"year":10,"median":825},{"year":20,"median":935},{"year":30,"median":1053}]`
- **buzzByYear:** `[{"year":1,"median":0.01792457632612477},{"year":2,"median":-0.004230178024175846},{"year":3,"median":-0.02100219585806458},{"year":5,"median":-0.03970593608321704},{"year":10,"median":-0.030542723009452266},{"year":20,"median":-0.009497372493514936},{"year":30,"median":-0.004739441797692786}]`
- **popularityByYear:** `[{"year":1,"median":50.700274600400896},{"year":2,"median":49.88242367867971},{"year":3,"median":48.67494702680681},{"year":5,"median":47.117877449060785},{"year":10,"median":47.34860848894751},{"year":20,"median":48.78473557902985},{"year":30,"median":48.80411440938804}]`
- **finishShares:** `{"clean":0.5241909119226974,"dirty":0.3203593738016267,"dq":0.15534323981433595,"no_contest":0.00010647446133991576}`
- **fiveStarsByKind:** `{"loop":594,"big":44,"tentpole":595}`
- **fiveStarsTopSeeds:** `[{"seed":59,"outsideTentpoles":414,"tentpole":10},{"seed":23,"outsideTentpoles":52,"tentpole":13},{"seed":13,"outsideTentpoles":51,"tentpole":9},{"seed":93,"outsideTentpoles":24,"tentpole":14},{"seed":75,"outsideTentpoles":21,"tentpole":13}]`
- **byMonthPerTerritoryYear:** `[{"month":1,"blowoffs":2.6186666666666665,"promos":46.19533333333333,"cleanProgram":43.30133333333333,"meanProgramE":4.408523962025467},{"month":2,"blowoffs":1.3573333333333333,"promos":49.80866666666667,"cleanProgram":34.30233333333333,"meanProgramE":4.3459538854638105},{"month":3,"blowoffs":2.356,"promos":61.02766666666667,"cleanProgram":42.07066666666667,"meanProgramE":4.601922563481816},{"month":4,"blowoffs":2.780666666666667,"promos":45.739333333333335,"cleanProgram":44.135,"meanProgramE":4.774449905968307},{"month":5,"blowoffs":1.1423333333333334,"promos":50.58266666666667,"cleanProgram":34.611666666666665,"meanProgramE":4.475584615833379},{"month":6,"blowoffs":2.5693333333333332,"promos":59.93533333333333,"cleanProgram":43.153,"meanProgramE":4.694453482509034},{"month":7,"blowoffs":2.7626666666666666,"promos":45.812666666666665,"cleanProgram":44.559333333333335,"meanProgramE":4.782418546044125},{"month":8,"blowoffs":1.1773333333333333,"promos":50.44,"cleanProgram":34.491,"meanProgramE":4.481331732680119},{"month":9,"blowoffs":2.545,"promos":60.00833333333333,"cleanProgram":43.482,"meanProgramE":4.694373733341618},{"month":10,"blowoffs":2.7663333333333333,"promos":45.790333333333336,"cleanProgram":44.55166666666667,"meanProgramE":4.79202822846367},{"month":11,"blowoffs":0.6916666666666667,"promos":52.35666666666667,"cleanProgram":34.556,"meanProgramE":4.517714043583764},{"month":12,"blowoffs":2.7226666666666666,"promos":59.040333333333336,"cleanProgram":45.72266666666667,"meanProgramE":4.764349560206423}]`
- **refusalChecksByBand:** `{"<40":186,"40-69":21848,"70+":349642}`
- **refusalsByBand:** `{"<40":29,"40-69":704,"70+":2866}`
- **wrestlerYearsByBand:** `{"<40":144.30769230769232,"40-69":2650.2115384615386,"70+":34643.03846153846}`

## Benchmark

160 runs on 4 worker threads in 131 s wall time; median 3.11 s per 30-year world per worker, summary mode (Intel(R) Xeon(R) Processor @ 2.10GHz, 4 cores, Node v22.23.5). Target: 1–2 s per 30-year world (brief §7).

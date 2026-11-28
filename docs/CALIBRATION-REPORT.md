# Payoff M1a — calibration report

Scenario `standard-1950s`, engine 0.7.0, ruleset formula-spec-0.3, constants `20399055652557c158763e8794cdf495758b9702b239ff047d6fd98e8d833d4e`.
100 seeds × 30 years on the real AI (owner pricing), 3000 territory-years; 20 fixed-price runs; controlled reruns on 20 seeds each. Fixed staff (spec §2.4).

**Summary:** 19 measures meet their target, 5 miss, 6 are reported without a numeric target, 1 are unavailable (each with its reason). Meeting the targets is not part of M1a's definition of done (brief §10): this report is the starting point for tuning with the designer.

## Every §11.2 measure

| Measure | Target | Measured | Counts / denominator | Status |
|---|---|---|---|---|
| Star distribution: median (ordinary cards) | 1.5–2.5★ | 2.00★ | 4452353 completed loop matches | ✅ meets |
| Star distribution: ≥ 4★ share (ordinary cards) | 2–5% | 3.68% | 164037 / 4452353 | ✅ meets |
| 5★ rate, territory-wide (all shows) | ≤ 0.5% | 0.016% | 749 / 4667073 completed matches | ✅ meets |
| Tentpole peak: a 5★ match at an elite tentpole | 20–35% of eligible tentpoles | 25.8% | 67 / 260 eligible tentpoles (top decile of Prestige among seeds that year, year ≥ 5) | ✅ meets |
| Tentpole peak: ordinary promotions | < 5% | 6.0% | 141 / 2340 other tentpoles, year ≥ 5 | ❌ misses |
| Perfect card: ≥ 2 five-star matches at an elite tentpole | a rare legend (reported) | 1.2% | 3 / 260 eligible tentpoles (top decile of Prestige among seeds that year, year ≥ 5) | ℹ️ reported |
| Perfect card: ordinary promotions | < 2% | 0.2% | 4 / 2340 other tentpoles, year ≥ 5 | ✅ meets |
| Concentration: 5★ main event when ≥ 80% of focus is on it (non-elite) | 5–15% of such big shows; undercard ≥ 0.5★ lower | 18.2%; undercard -0.14★ vs unconcentrated | 2 / 11 concentrated big shows; undercard compared on 11 | ⚪ unavailable: only 11 big shows had ≥ 80% focus on the main event: the M1a booker concentrates only at the tentpole, on hot programs (O63) |
| Backstage refusals per territory-year | a few per year | 1.17 | 3514 refusals in 3000 territory-years | ✅ meets |
| Refusals by Do Business band (concentrated below 40) | concentrated in DB < 40 | <40: 19.92% (52/261) · 40-69: 3.12% (714/22867) · 70+: 0.79% (2748/348538) | refusals / eligible refusal checks by the loser's Do Business at the start of the week | ✅ meets |
| Trustworthy wrestlers (DB ≥ 70): refusals per wrestler-decade | < 1 | 0.796 | 2748 refusals in 34526 wrestler-years at DB ≥ 70 | ✅ meets |
| In-ring double-crosses per territory-year | once every 5–10 years (0.10–0.20 a year) | 0.168 | 505 double-crosses in 3000 territory-years | ✅ meets |
| Double-crosses per called bluff | reported (almost all double-crosses follow a called bluff) | 21.1% | 505 / 2392 called bluffs | ℹ️ reported |
| Unannounced double-crosses | essentially never | 0.0004% | 20 / 4667073 completed matches | ✅ meets |
| Blown finishes (no contests) | reported | 0.0112% | 525 / 4667598 matches | ℹ️ reported |
| Career length to retirement, school recruits (Kaplan–Meier median) | 14–22 years | 16.1 years | 5662 signed school recruits; exits: retirement 495 · release 2 · departure 4212 · fold 0 · censored 953 (departures, releases, folds and active careers censored) | ✅ meets |
| Career length to retirement, school recruits: 90th percentile | ≥ 25 years | 22.1 years | Kaplan–Meier, as above | ❌ misses |
| Career length to any exit, school recruits (KM median); appearances per wrestler-year | reported | 3.0 years; 248 appearances a year | 5662 careers, 23957 wrestler-years | ℹ️ reported |
| "Other" recruits reaching top-quartile Star Power (of signed) | ≈ 15% | 29.5% | 455 / 1543 signed "other" recruits; unsigned expiries 54376 of 61891 arrivals | ❌ misses |
| Occupancy at launch (year 1), circuit-wide, owner pricing | 40–80% | 79.0% | attendance / capacity over every show in year 1, 100 runs | ✅ meets |
| Occupancy after Prestige matures (year ≥ 5), owner pricing | 40–80% | 66.6% | by town over the whole run: T-A 91% · T-B 61% · T-C 50% · T-D 42% · T-E 33% | ✅ meets |
| Occupancy at fixed prices ($1.50), years 1 and ≥ 5 | 40–80% | 83.7% → 84.3% | 20 fixed-price runs (same seeds, owner never reprices) | ❌ misses |
| Heat: pre-blowoff lift at B ≈ 1.10 (quality / draw) | ≈ +25% quality / +45% draw | +27% / +50% (all blowoffs: +29% / +54%) | 27968 blowoffs with B in [1.08, 1.12] of 65809 | ✅ meets |
| Heat: E falls ≥ 50% after a blowoff | E drops ≥ 50% | 99.8% of blowoffs spend ≥ 50% of E (median 50%) | 65809 blowoffs; measured against the E built up that week (buildup comes first, brief §3a); against the week's opening E the median after/before is 0.52 | ✅ meets |
| Feuds: weeks from program start to blowoff (median) | 4–10 weeks | 8 weeks (p10 5, p90 13) | 65809 blowoffs; programs ending by staleness 5.2% of 178272 (apart before MAX_RUN 103236) | ✅ meets |
| Top Star Power: top-1 / median of top-10 (year ≥ 3, ≥ 10 eligible) | ≥ 2× | 5.86× median (p10 3.28×); top main-eventer's share 61% | 2800 of 2800 territory-years had ≥ 10 active wrestlers | ✅ meets |
| Town popularity stays within 35–75 (year-end, every town) | within 35–75 for a competent promotion | 100.0% within; median 48 (p10 45, p90 53) | 15000 town-years | ✅ meets |
| Town popularity after a double-cross (52 weeks later vs before) | a mishandled one visibly dents a town for a year or more | median change 1.5 | 511 incidents with 52 weeks of follow-up | ℹ️ reported |
| Survival to the horizon: competent owners (Business Sense ≥ 50) | most seeds survive 30 years | 100.0% | 61 / 61 runs; by archetype: old_schooler 28/28 · money_man 26/26 · showman 25/25 · expansionist 21/21 | ✅ meets |
| Weak owners (Business Sense < 50) can fold in 5–15 years | some fold in 5–15 years | 0 of 39 folded | fold weeks: none | ❌ misses |
| Roster shortages and emergency cards (reported apart from survival) | reported | 0 shortage cards, 0 cancelled shows | 3000 territory-years | ℹ️ reported |

## Diagnosis of the misses

For each missed target: the evidence, which side of the target it misses on, and candidate drivers. Every number is computed from these runs or their constants. Drivers are hypotheses unless a controlled rerun (one constant changed, same seeds) is cited.

### Occupancy at a fixed price is too high

- **Evidence.** Occupancy at fixed prices ($1.50), years 1 and ≥ 5: 83.7% → 84.3% (20 fixed-price runs (same seeds, owner never reprices); target 40–80%).
- **Reading.** With owner pricing occupancy is within the band (79% at launch, 67% mature), so the miss is specific to the fixed price: 84% at $1.50 against 67% at the owners' prices means the owners charge more than $1.50 on average and the draw model's demand exceeds the band at $1.50.
- **Untested.** No controlled rerun in this report bears on these measures; the drivers above are hypotheses.

### Tentpole peak: ordinary tentpoles too often have a 5★ match

- **Evidence.** Tentpole peak: ordinary promotions: 6.0% (141 / 2340 other tentpoles, year ≥ 5; target < 5%). Perfect cards: 1.2% (3 / 260 eligible tentpoles (top decile of Prestige among seeds that year, year ≥ 5); target a rare legend (reported)). 5★ territory-wide: 0.016% (749 / 4667073 completed matches; target ≤ 0.5%).
- **Levers.** The booker saves programs for December (no blowoffs on the big shows of the last TENTPOLE_BUILD_MONTHS months) and splits the tentpole 50/50 between the main event and the semi; the night lifts its matches ×TENTPOLE_OCCASION_MULT (1.3) (O98). A 5★ match still needs a strong pair: the elite rosters' best pairs work like 60-grade workers.
- **Controlled rerun (causal for what it moves).** `DEPART_BASE` 0.001 → 0.0005 on the same seeds: Tentpole peak: ordinary promotions 5.6% → 3.8%.
- **Controlled rerun (causal for what it moves).** `REFUSAL_R0` -3.75 → -4.5 on the same seeds: Tentpole peak: ordinary promotions 5.6% → 3.6%.

### Careers to retirement: the 90th percentile is too short

- **Evidence.** Career length to retirement, school recruits: 90th percentile: 22.1 years (Kaplan–Meier, as above; target ≥ 25 years).
- **Supporting series.** Signed recruits' exits: retirement 630 · release 3 · departure 5323 · fold 0 · censored 1249. Career to any exit: 3.0 years; 248 appearances a year. Roster Promoter Loyalty (median / p10): y1 36/25, y5 37/24, y10 40/26, y20 42/27, y30 41/28.
- **Candidate drivers.** Retirement comes when Longevity runs out (§6.4: age, wear and injuries); departures, releases and folds censor careers before then, so the upper tail is set by how many careers survive departures (§9) long enough to retire.
- **Controlled rerun (causal for what it moves).** `DEPART_BASE` 0.001 → 0.0005 on the same seeds: Career length to retirement, school recruits: 90th percentile 23.0 years → 21.4 years; Career length to any exit, school recruits (KM median); appearances per wrestler-year 3.2 years; 251 appearances a year → 5.3 years; 250 appearances a year.
- **Controlled rerun (causal for what it moves).** `REFUSAL_R0` -3.75 → -4.5 on the same seeds: Career length to retirement, school recruits: 90th percentile 23.0 years → 22.9 years; Career length to any exit, school recruits (KM median); appearances per wrestler-year 3.2 years; 251 appearances a year → 3.2 years; 252 appearances a year.

### "Other" recruits reach the top quartile too often

- **Evidence.** 29.5% (455 / 1543 signed "other" recruits; unsigned expiries 54376 of 61891 arrivals; target ≈ 15%).
- **Candidate driver.** The top quartile is relative to the roster around them: the weaker and shorter-lived the school recruits, the easier it is for an "other" recruit to reach it.
- **Controlled rerun (causal for what it moves).** `DEPART_BASE` 0.001 → 0.0005 on the same seeds: "Other" recruits reaching top-quartile Star Power (of signed) 29.4% → 30.2%.
- **Controlled rerun (causal for what it moves).** `REFUSAL_R0` -3.75 → -4.5 on the same seeds: "Other" recruits reaching top-quartile Star Power (of signed) 29.4% → 29.9%.

### No weak owner folds

- **Evidence.** 0 of 39 folded (fold weeks: none; target some fold in 5–15 years). Competent owners: 100.0%. Median annual profit by year: y1 $171,642, y2 $227,551, y3 $203,998, y5 $170,532, y10 $187,675, y20 $210,282, y30 $206,109. Median final cash: $5,862,907.
- **Reading.** Median profit is positive in every sampled year, so the median run never approaches the fold line (§5.7); a weak owner folds only if Business Sense moves the books far more than it does.
- **Controlled rerun (causal for what it moves).** `DEPART_BASE` 0.001 → 0.0005 on the same seeds: Weak owners (Business Sense < 50) can fold in 5–15 years 0 of 3 folded → 0 of 3 folded.
- **Controlled rerun (causal for what it moves).** `REFUSAL_R0` -3.75 → -4.5 on the same seeds: Weak owners (Business Sense < 50) can fold in 5–15 years 0 of 3 folded → 0 of 3 folded.

### Other findings for tuning (not §11.2 targets)

- **The year-1 peak (D78, O76).** Year 1 beats the mature territory: the announcer metric 5716 against 4498. Roster median career matches: y1 2981, y2 2640, y3 2056, y5 670, y10 806, y20 985, y30 940. Method B scores years against earlier ones, so a year-1 peak pushes owners' and announcers' scores down; the designer's ruling is to fix the starting world rather than the scoring rule.

## Controlled reruns

One constant changed, the same seeds, everything else equal. Each row compares the variant with the baseline on those seeds.

| Change | Measure | Baseline | Variant |
|---|---|---|---|
| `DEPART_BASE` 0.001 → 0.0005 | Town popularity stays within 35–75 (year-end, every town) | 100.0% within; median 49 (p10 45, p90 53) | 100.0% within; median 49 (p10 46, p90 53) |
| `DEPART_BASE` 0.001 → 0.0005 | Occupancy at launch (year 1), circuit-wide, owner pricing | 79.7% | 79.0% |
| `DEPART_BASE` 0.001 → 0.0005 | Backstage refusals per territory-year | 1.22 | 1.12 |
| `DEPART_BASE` 0.001 → 0.0005 | In-ring double-crosses per territory-year | 0.170 | 0.153 |
| `DEPART_BASE` 0.001 → 0.0005 | Career length to retirement, school recruits (Kaplan–Meier median) | 15.0 years | 16.4 years |
| `DEPART_BASE` 0.001 → 0.0005 | Career length to any exit, school recruits (KM median); appearances per wrestler-year | 3.2 years; 251 appearances a year | 5.3 years; 250 appearances a year |
| `DEPART_BASE` 0.001 → 0.0005 | Occupancy after Prestige matures (year ≥ 5), owner pricing | 66.5% | 68.0% |
| `DEPART_BASE` 0.001 → 0.0005 | Star distribution: median (ordinary cards) | 2.00★ | 2.00★ |
| `DEPART_BASE` 0.001 → 0.0005 | Top Star Power: top-1 / median of top-10 (year ≥ 3, ≥ 10 eligible) | 5.80× median (p10 3.24×); top main-eventer's share 60% | 5.32× median (p10 3.35×); top main-eventer's share 60% |
| `REFUSAL_R0` -3.75 → -4.5 | Town popularity stays within 35–75 (year-end, every town) | 100.0% within; median 49 (p10 45, p90 53) | 100.0% within; median 49 (p10 45, p90 54) |
| `REFUSAL_R0` -3.75 → -4.5 | Occupancy at launch (year 1), circuit-wide, owner pricing | 79.7% | 79.7% |
| `REFUSAL_R0` -3.75 → -4.5 | Backstage refusals per territory-year | 1.22 | 0.52 |
| `REFUSAL_R0` -3.75 → -4.5 | In-ring double-crosses per territory-year | 0.170 | 0.067 |
| `REFUSAL_R0` -3.75 → -4.5 | Career length to retirement, school recruits (Kaplan–Meier median) | 15.0 years | 16.8 years |
| `REFUSAL_R0` -3.75 → -4.5 | Career length to any exit, school recruits (KM median); appearances per wrestler-year | 3.2 years; 251 appearances a year | 3.2 years; 252 appearances a year |
| `REFUSAL_R0` -3.75 → -4.5 | Occupancy after Prestige matures (year ≥ 5), owner pricing | 66.5% | 67.2% |
| `REFUSAL_R0` -3.75 → -4.5 | Star distribution: median (ordinary cards) | 2.00★ | 2.00★ |
| `REFUSAL_R0` -3.75 → -4.5 | Top Star Power: top-1 / median of top-10 (year ≥ 3, ≥ 10 eligible) | 5.80× median (p10 3.24×); top main-eventer's share 60% | 5.46× median (p10 3.29×); top main-eventer's share 60% |

## Supporting series

- **profitByYear:** `[{"year":1,"median":171641.94},{"year":2,"median":227550.88},{"year":3,"median":203997.75},{"year":5,"median":170532.38},{"year":10,"median":187674.55},{"year":20,"median":210282.47},{"year":30,"median":206108.62}]`
- **announcerByYear:** `[{"year":1,"median":5715.672547374955},{"year":2,"median":4839.912013149449},{"year":3,"median":4414.287194452283},{"year":5,"median":4052.818422610696},{"year":10,"median":4420.9799902228715},{"year":20,"median":4674.089261261692},{"year":30,"median":4498.458519053052}]`
- **prestigeByYear:** `[{"year":1,"median":724.579830753685},{"year":2,"median":1229.2870743499263},{"year":3,"median":1600.6103238273304},{"year":5,"median":2064.389375821635},{"year":10,"median":2878.793263070977},{"year":20,"median":3677.4434808208343},{"year":30,"median":3764.9213192425773}]`
- **doBusinessMedianByYear:** `[{"year":1,"median":76.37774531944041},{"year":5,"median":85.11096751996836},{"year":10,"median":87.13772716814553},{"year":20,"median":88.64012650427173},{"year":30,"median":88.23367163472557}]`
- **loyaltyByYear:** `[{"year":1,"median":36.157994519163914,"p10":24.6174615035228},{"year":5,"median":37.387324173114955,"p10":24.356378028165754},{"year":10,"median":40.20094991363712,"p10":25.990766351277674},{"year":20,"median":42.239785491989124,"p10":26.914393256219977},{"year":30,"median":40.84353374110304,"p10":27.832905484071443}]`
- **finalCashMedian:** `5862907.08`
- **exitsOfSignedRecruits:** `{"retirement":630,"release":3,"departure":5323,"fold":0,"censored":1249}`
- **loopStarsMedianByYear:** `[{"year":1,"median":2.25},{"year":2,"median":2.25},{"year":3,"median":2},{"year":5,"median":1.75},{"year":10,"median":2},{"year":20,"median":2},{"year":30,"median":2}]`
- **rosterStorytellingByYear:** `[{"year":1,"median":46.259586520616466},{"year":2,"median":42.342526754113244},{"year":3,"median":34.13875514063026},{"year":5,"median":30.190057511482518},{"year":10,"median":29.409485481450993},{"year":20,"median":30.51547773474693},{"year":30,"median":30.678863728800184}]`
- **rosterPersonaByYear:** `[{"year":1,"median":51.31294299867191},{"year":2,"median":50.357246115032076},{"year":3,"median":46.22546450554716},{"year":5,"median":47.152315549221775},{"year":10,"median":51.162233685893845},{"year":20,"median":53.229443009164754},{"year":30,"median":53.424163948719226}]`
- **rosterCareerMatchesByYear:** `[{"year":1,"median":2981},{"year":2,"median":2640},{"year":3,"median":2056},{"year":5,"median":670},{"year":10,"median":806},{"year":20,"median":985},{"year":30,"median":940}]`
- **buzzByYear:** `[{"year":1,"median":0.030487619341973676},{"year":2,"median":0.0036520437634282184},{"year":3,"median":-0.023304515070290893},{"year":5,"median":-0.03149393631688401},{"year":10,"median":-0.017488709633608476},{"year":20,"median":-0.00384439873578248},{"year":30,"median":-0.012843518866524054}]`
- **popularityByYear:** `[{"year":1,"median":50.77341165193894},{"year":2,"median":49.93915443417113},{"year":3,"median":48.83855659546256},{"year":5,"median":47.17702457391607},{"year":10,"median":47.800672361834785},{"year":20,"median":48.87720483188723},{"year":30,"median":48.36983613299204}]`
- **finishShares:** `{"clean":0.5256990854825115,"dirty":0.3230426013551296,"dq":0.15114583560966477,"no_contest":0.00011247755269412662}`
- **refusalChecksByBand:** `{"<40":261,"40-69":22867,"70+":348538}`
- **refusalsByBand:** `{"<40":52,"40-69":714,"70+":2748}`
- **wrestlerYearsByBand:** `{"<40":163.01923076923077,"40-69":2762.25,"70+":34525.92307692308}`

## Benchmark

160 runs on 4 worker threads in 136 s wall time; median 3.28 s per 30-year world per worker, summary mode (Intel(R) Xeon(R) Processor @ 2.10GHz, 4 cores, Node v22.23.5). Target: 1–2 s per 30-year world (brief §7).

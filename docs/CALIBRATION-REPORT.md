# Payoff M1a — calibration report

Scenario `standard-1950s`, engine 0.6.0, ruleset formula-spec-0.3, constants `c03880435c2f108a738d0a862e05a7e017ee3263c6f6e85df96cffd27e7c2743`.
100 seeds × 30 years on the real AI (owner pricing), 3000 territory-years; 20 fixed-price runs; controlled reruns on 20 seeds each. Fixed staff (spec §2.4).

**Summary:** 18 measures meet their target, 5 miss, 5 are reported without a numeric target, 1 are unavailable (each with its reason). Meeting the targets is not part of M1a's definition of done (brief §10): this report is the starting point for tuning with the designer.

## Every §11.2 measure

| Measure | Target | Measured | Counts / denominator | Status |
|---|---|---|---|---|
| Star distribution: median (ordinary cards) | 1.5–2.5★ | 2.00★ | 4452462 completed loop matches | ✅ meets |
| Star distribution: ≥ 4★ share (ordinary cards) | 2–5% | 3.54% | 157545 / 4452462 | ✅ meets |
| 5★ rate, territory-wide (all shows) | ≤ 0.5% | 0.003% | 151 / 4667241 completed matches | ✅ meets |
| Perfect card: ≥ 2 five-star matches at an elite tentpole | 40–70% of eligible tentpoles | 0.0% | 0 / 260 eligible tentpoles (top decile of Prestige among seeds that year, year ≥ 5) | ❌ misses |
| Perfect card: ordinary promotions | < 2% | 0.0% | 0 / 2340 other tentpoles, year ≥ 5 | ✅ meets |
| Concentration: 5★ main event when ≥ 80% of focus is on it (non-elite) | 5–15% of such big shows; undercard ≥ 0.5★ lower | 5.3%; undercard -0.27★ vs unconcentrated | 1 / 19 concentrated big shows; undercard compared on 19 | ⚪ unavailable: only 19 big shows had ≥ 80% focus on the main event: the M1a booker concentrates only at the tentpole, on hot programs (O63) |
| Backstage refusals per territory-year | a few per year | 1.16 | 3481 refusals in 3000 territory-years | ✅ meets |
| Refusals by Do Business band (concentrated below 40) | concentrated in DB < 40 | <40: 26.15% (34/130) · 40-69: 3.03% (689/22709) · 70+: 0.79% (2758/348840) | refusals / eligible refusal checks by the loser's Do Business at the start of the week | ✅ meets |
| Trustworthy wrestlers (DB ≥ 70): refusals per wrestler-decade | < 1 | 0.797 | 2758 refusals in 34587 wrestler-years at DB ≥ 70 | ✅ meets |
| In-ring double-crosses per territory-year | once every 5–10 years (0.10–0.20 a year) | 0.166 | 498 double-crosses in 3000 territory-years | ✅ meets |
| Double-crosses per called bluff | reported (almost all double-crosses follow a called bluff) | 21.1% | 498 / 2355 called bluffs | ℹ️ reported |
| Unannounced double-crosses | essentially never | 0.0004% | 19 / 4667241 completed matches | ✅ meets |
| Blown finishes (no contests) | reported | 0.0111% | 517 / 4667758 matches | ℹ️ reported |
| Career length to retirement, school recruits (Kaplan–Meier median) | 14–22 years | 16.4 years | 5658 signed school recruits; exits: retirement 492 · release 3 · departure 4209 · fold 0 · censored 954 (departures, releases, folds and active careers censored) | ✅ meets |
| Career length to retirement, school recruits: 90th percentile | ≥ 25 years | 22.6 years | Kaplan–Meier, as above | ❌ misses |
| Career length to any exit, school recruits (KM median); appearances per wrestler-year | reported | 3.0 years; 248 appearances a year | 5658 careers, 24244 wrestler-years | ℹ️ reported |
| "Other" recruits reaching top-quartile Star Power (of signed) | ≈ 15% | 28.0% | 435 / 1552 signed "other" recruits; unsigned expiries 54532 of 62071 arrivals | ❌ misses |
| Occupancy at launch (year 1), circuit-wide, owner pricing | 40–80% | 78.7% | attendance / capacity over every show in year 1, 100 runs | ✅ meets |
| Occupancy after Prestige matures (year ≥ 5), owner pricing | 40–80% | 66.3% | by town over the whole run: T-A 91% · T-B 60% · T-C 50% · T-D 41% · T-E 33% | ✅ meets |
| Occupancy at fixed prices ($1.50), years 1 and ≥ 5 | 40–80% | 83.3% → 83.6% | 20 fixed-price runs (same seeds, owner never reprices) | ❌ misses |
| Heat: pre-blowoff lift at B ≈ 1.10 (quality / draw) | ≈ +25% quality / +45% draw | +27% / +50% (all blowoffs: +29% / +54%) | 31576 blowoffs with B in [1.08, 1.12] of 77039 | ✅ meets |
| Heat: E falls ≥ 50% after a blowoff | E drops ≥ 50% | 99.8% of blowoffs spend ≥ 50% of E (median 50%) | 77039 blowoffs; measured against the E built up that week (buildup comes first, brief §3a); against the week's opening E the median after/before is 0.52 | ✅ meets |
| Feuds: weeks from program start to blowoff (median) | 4–10 weeks | 8 weeks (p10 5, p90 9) | 77039 blowoffs; programs ending by staleness 3.5% of 192526 (apart before MAX_RUN 108671) | ✅ meets |
| Top Star Power: top-1 / median of top-10 (year ≥ 3, ≥ 10 eligible) | ≥ 2× | 6.14× median (p10 3.38×); top main-eventer's share 60% | 2800 of 2800 territory-years had ≥ 10 active wrestlers | ✅ meets |
| Town popularity stays within 35–75 (year-end, every town) | within 35–75 for a competent promotion | 100.0% within; median 48 (p10 45, p90 53) | 15000 town-years | ✅ meets |
| Town popularity after a double-cross (52 weeks later vs before) | a mishandled one visibly dents a town for a year or more | median change 1.6 | 495 incidents with 52 weeks of follow-up | ℹ️ reported |
| Survival to the horizon: competent owners (Business Sense ≥ 50) | most seeds survive 30 years | 100.0% | 61 / 61 runs; by archetype: old_schooler 28/28 · money_man 26/26 · showman 25/25 · expansionist 21/21 | ✅ meets |
| Weak owners (Business Sense < 50) can fold in 5–15 years | some fold in 5–15 years | 0 of 39 folded | fold weeks: none | ❌ misses |
| Roster shortages and emergency cards (reported apart from survival) | reported | 1 shortage cards, 0 cancelled shows | 3000 territory-years | ℹ️ reported |

## Diagnosis of the misses

For each missed target: the evidence, which side of the target it misses on, and candidate drivers. Every number is computed from these runs or their constants. Drivers are hypotheses unless a controlled rerun (one constant changed, same seeds) is cited.

### Occupancy at a fixed price is too high

- **Evidence.** Occupancy at fixed prices ($1.50), years 1 and ≥ 5: 83.3% → 83.6% (20 fixed-price runs (same seeds, owner never reprices); target 40–80%).
- **Reading.** With owner pricing occupancy is within the band (79% at launch, 66% mature), so the miss is specific to the fixed price: 84% at $1.50 against 66% at the owners' prices means the owners charge more than $1.50 on average and the draw model's demand exceeds the band at $1.50.
- **Untested.** No controlled rerun in this report bears on these measures; the drivers above are hypotheses.

### Perfect cards: elite tentpoles too rarely have two 5★ matches

- **Evidence.** Perfect card: ≥ 2 five-star matches at an elite tentpole: 0.0% (0 / 260 eligible tentpoles (top decile of Prestige among seeds that year, year ≥ 5); target 40–70% of eligible tentpoles). 5★ territory-wide: 0.003% (151 / 4667241 completed matches; target ≤ 0.5%).
- **Reading.** Not one eligible tentpole had two 5★ matches: elite promotions' big cards are no better than the 5★ rate overall predicts, so whatever makes a promotion elite (Prestige, §6.7) isn't reaching match quality at the tentpole.
- **Candidate driver.** At the tentpole the booker gives the hottest one or two programs the focus, production and hype (O63); a second 5★ match needs a second strong program on the same card.
- **Controlled rerun (causal for what it moves).** `DEPART_BASE` 0.001 → 0.0005 on the same seeds: Perfect card: ≥ 2 five-star matches at an elite tentpole 0.0% → 0.0%.
- **Controlled rerun (causal for what it moves).** `REFUSAL_R0` -3.75 → -4.5 on the same seeds: Perfect card: ≥ 2 five-star matches at an elite tentpole 0.0% → 0.0%.

### Careers to retirement: the 90th percentile is too short

- **Evidence.** Career length to retirement, school recruits: 90th percentile: 22.6 years (Kaplan–Meier, as above; target ≥ 25 years).
- **Supporting series.** Signed recruits' exits: retirement 612 · release 9 · departure 5341 · fold 0 · censored 1248. Career to any exit: 3.0 years; 248 appearances a year. Roster Promoter Loyalty (median / p10): y1 36/25, y5 38/24, y10 41/27, y20 41/26, y30 42/27.
- **Candidate drivers.** Retirement comes when Longevity runs out (§6.4: age, wear and injuries); departures, releases and folds censor careers before then, so the upper tail is set by how many careers survive departures (§9) long enough to retire.
- **Controlled rerun (causal for what it moves).** `DEPART_BASE` 0.001 → 0.0005 on the same seeds: Career length to retirement, school recruits: 90th percentile 22.6 years → 23.3 years; Career length to any exit, school recruits (KM median); appearances per wrestler-year 3.2 years; 251 appearances a year → 5.3 years; 250 appearances a year.
- **Controlled rerun (causal for what it moves).** `REFUSAL_R0` -3.75 → -4.5 on the same seeds: Career length to retirement, school recruits: 90th percentile 22.6 years → 22.8 years; Career length to any exit, school recruits (KM median); appearances per wrestler-year 3.2 years; 251 appearances a year → 3.6 years; 252 appearances a year.

### "Other" recruits reach the top quartile too often

- **Evidence.** 28.0% (435 / 1552 signed "other" recruits; unsigned expiries 54532 of 62071 arrivals; target ≈ 15%).
- **Candidate driver.** The top quartile is relative to the roster around them: the weaker and shorter-lived the school recruits, the easier it is for an "other" recruit to reach it.
- **Controlled rerun (causal for what it moves).** `DEPART_BASE` 0.001 → 0.0005 on the same seeds: "Other" recruits reaching top-quartile Star Power (of signed) 26.0% → 33.0%.
- **Controlled rerun (causal for what it moves).** `REFUSAL_R0` -3.75 → -4.5 on the same seeds: "Other" recruits reaching top-quartile Star Power (of signed) 26.0% → 26.3%.

### No weak owner folds

- **Evidence.** 0 of 39 folded (fold weeks: none; target some fold in 5–15 years). Competent owners: 100.0%. Median annual profit by year: y1 $169,250, y2 $214,863, y3 $198,471, y5 $171,226, y10 $182,872, y20 $207,345, y30 $201,914. Median final cash: $5,767,910.
- **Reading.** Median profit is positive in every sampled year, so the median run never approaches the fold line (§5.7); a weak owner folds only if Business Sense moves the books far more than it does.
- **Controlled rerun (causal for what it moves).** `DEPART_BASE` 0.001 → 0.0005 on the same seeds: Weak owners (Business Sense < 50) can fold in 5–15 years 0 of 3 folded → 0 of 3 folded.
- **Controlled rerun (causal for what it moves).** `REFUSAL_R0` -3.75 → -4.5 on the same seeds: Weak owners (Business Sense < 50) can fold in 5–15 years 0 of 3 folded → 0 of 3 folded.

### Other findings for tuning (not §11.2 targets)

- **The year-1 peak (D78, O76).** Year 1 beats the mature territory: the announcer metric 5629 against 4526. Roster median career matches: y1 2981, y2 2640, y3 2065, y5 641, y10 810, y20 1068, y30 906. Method B scores years against earlier ones, so a year-1 peak pushes owners' and announcers' scores down; the designer's ruling is to fix the starting world rather than the scoring rule.

## Controlled reruns

One constant changed, the same seeds, everything else equal. Each row compares the variant with the baseline on those seeds.

| Change | Measure | Baseline | Variant |
|---|---|---|---|
| `DEPART_BASE` 0.001 → 0.0005 | Town popularity stays within 35–75 (year-end, every town) | 100.0% within; median 48 (p10 45, p90 52) | 100.0% within; median 49 (p10 46, p90 54) |
| `DEPART_BASE` 0.001 → 0.0005 | Occupancy at launch (year 1), circuit-wide, owner pricing | 79.5% | 78.7% |
| `DEPART_BASE` 0.001 → 0.0005 | Backstage refusals per territory-year | 1.21 | 1.31 |
| `DEPART_BASE` 0.001 → 0.0005 | In-ring double-crosses per territory-year | 0.155 | 0.175 |
| `DEPART_BASE` 0.001 → 0.0005 | Career length to retirement, school recruits (Kaplan–Meier median) | 16.7 years | 15.7 years |
| `DEPART_BASE` 0.001 → 0.0005 | Career length to any exit, school recruits (KM median); appearances per wrestler-year | 3.2 years; 251 appearances a year | 5.3 years; 250 appearances a year |
| `DEPART_BASE` 0.001 → 0.0005 | Occupancy after Prestige matures (year ≥ 5), owner pricing | 66.2% | 67.8% |
| `DEPART_BASE` 0.001 → 0.0005 | Star distribution: median (ordinary cards) | 2.00★ | 2.00★ |
| `DEPART_BASE` 0.001 → 0.0005 | Top Star Power: top-1 / median of top-10 (year ≥ 3, ≥ 10 eligible) | 6.08× median (p10 3.43×); top main-eventer's share 60% | 5.54× median (p10 3.21×); top main-eventer's share 60% |
| `REFUSAL_R0` -3.75 → -4.5 | Town popularity stays within 35–75 (year-end, every town) | 100.0% within; median 48 (p10 45, p90 52) | 100.0% within; median 48 (p10 45, p90 52) |
| `REFUSAL_R0` -3.75 → -4.5 | Occupancy at launch (year 1), circuit-wide, owner pricing | 79.5% | 79.4% |
| `REFUSAL_R0` -3.75 → -4.5 | Backstage refusals per territory-year | 1.21 | 0.59 |
| `REFUSAL_R0` -3.75 → -4.5 | In-ring double-crosses per territory-year | 0.155 | 0.077 |
| `REFUSAL_R0` -3.75 → -4.5 | Career length to retirement, school recruits (Kaplan–Meier median) | 16.7 years | 16.1 years |
| `REFUSAL_R0` -3.75 → -4.5 | Career length to any exit, school recruits (KM median); appearances per wrestler-year | 3.2 years; 251 appearances a year | 3.6 years; 252 appearances a year |
| `REFUSAL_R0` -3.75 → -4.5 | Occupancy after Prestige matures (year ≥ 5), owner pricing | 66.2% | 66.8% |
| `REFUSAL_R0` -3.75 → -4.5 | Star distribution: median (ordinary cards) | 2.00★ | 2.00★ |
| `REFUSAL_R0` -3.75 → -4.5 | Top Star Power: top-1 / median of top-10 (year ≥ 3, ≥ 10 eligible) | 6.08× median (p10 3.43×); top main-eventer's share 60% | 5.60× median (p10 3.34×); top main-eventer's share 60% |

## Supporting series

- **profitByYear:** `[{"year":1,"median":169249.66},{"year":2,"median":214862.54},{"year":3,"median":198471.35},{"year":5,"median":171226.41},{"year":10,"median":182872.41},{"year":20,"median":207344.59},{"year":30,"median":201914.09}]`
- **announcerByYear:** `[{"year":1,"median":5629.107890765211},{"year":2,"median":4824.359020325234},{"year":3,"median":4473.275389367999},{"year":5,"median":4079.936279684514},{"year":10,"median":4245.5881101021605},{"year":20,"median":4701.561730446998},{"year":30,"median":4526.4002397058175}]`
- **prestigeByYear:** `[{"year":1,"median":717.6016803954449},{"year":2,"median":1228.6938921337724},{"year":3,"median":1599.0158416234929},{"year":5,"median":2090.582714638977},{"year":10,"median":2844.59605318179},{"year":20,"median":3645.216101075023},{"year":30,"median":3810.98196771617}]`
- **doBusinessMedianByYear:** `[{"year":1,"median":76.39504539461028},{"year":5,"median":84.62503331120314},{"year":10,"median":86.72107603988265},{"year":20,"median":89.86279887362197},{"year":30,"median":88.78342331036515}]`
- **loyaltyByYear:** `[{"year":1,"median":36.16582948468499,"p10":24.570215670573315},{"year":5,"median":37.87936114882899,"p10":23.974102307975613},{"year":10,"median":41.21825541168374,"p10":26.6650450864823},{"year":20,"median":41.4577245273478,"p10":26.351635649634368},{"year":30,"median":42.40356770343992,"p10":26.702776415443346}]`
- **finalCashMedian:** `5767909.9`
- **exitsOfSignedRecruits:** `{"retirement":612,"release":9,"departure":5341,"fold":0,"censored":1248}`
- **loopStarsMedianByYear:** `[{"year":1,"median":2.25},{"year":2,"median":2.25},{"year":3,"median":2},{"year":5,"median":1.75},{"year":10,"median":1.75},{"year":20,"median":2},{"year":30,"median":2}]`
- **rosterStorytellingByYear:** `[{"year":1,"median":46.370585902372426},{"year":2,"median":41.92941719858443},{"year":3,"median":35.52867537148131},{"year":5,"median":29.693409877199986},{"year":10,"median":27.847139598529303},{"year":20,"median":30.89518738314698},{"year":30,"median":28.438733177542666}]`
- **rosterPersonaByYear:** `[{"year":1,"median":51.29512600330391},{"year":2,"median":50.02456045267159},{"year":3,"median":47.317355693614466},{"year":5,"median":47.85543502175805},{"year":10,"median":50.094957999704796},{"year":20,"median":53.62927826997773},{"year":30,"median":51.240631610642644}]`
- **rosterCareerMatchesByYear:** `[{"year":1,"median":2981},{"year":2,"median":2640},{"year":3,"median":2065},{"year":5,"median":641},{"year":10,"median":810},{"year":20,"median":1068},{"year":30,"median":906}]`
- **buzzByYear:** `[{"year":1,"median":0.01402174141224372},{"year":2,"median":-0.015300316415585685},{"year":3,"median":-0.027394367370146038},{"year":5,"median":-0.0465757378851243},{"year":10,"median":-0.03284899224820645},{"year":20,"median":-0.00849800286671098},{"year":30,"median":-0.023942367243066257}]`
- **popularityByYear:** `[{"year":1,"median":50.65100180210085},{"year":2,"median":49.83953143259928},{"year":3,"median":48.60163355037114},{"year":5,"median":47.33736857556352},{"year":10,"median":47.52183060657629},{"year":20,"median":48.84372083864793},{"year":30,"median":48.360972592116994}]`
- **finishShares:** `{"clean":0.5248860373652618,"dirty":0.32100892976885265,"dq":0.15399427305357305,"no_contest":0.0001107598123124635}`
- **refusalChecksByBand:** `{"<40":130,"40-69":22709,"70+":348840}`
- **refusalsByBand:** `{"<40":34,"40-69":689,"70+":2758}`
- **wrestlerYearsByBand:** `{"<40":137.73076923076923,"40-69":2717.3076923076924,"70+":34586.692307692305}`

## Benchmark

160 runs on 4 worker threads in 126 s wall time; median 3.06 s per 30-year world per worker, summary mode (Intel(R) Xeon(R) Processor @ 2.10GHz, 4 cores, Node v22.23.5). Target: 1–2 s per 30-year world (brief §7).

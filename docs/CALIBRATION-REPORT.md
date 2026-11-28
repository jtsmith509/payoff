# Payoff M1a — calibration report

Scenario `standard-1950s`, engine 0.4.0, ruleset formula-spec-0.3, constants `6af5649b728c55024a5b2e166c758fbd06499ded5f6c175d0934c4aaaba80b0a`.
100 seeds × 30 years on the real AI (owner pricing), 3000 territory-years; 20 fixed-price runs; controlled reruns on 20 seeds each. Fixed staff (spec §2.4).

**Summary:** 18 measures meet their target, 5 miss, 5 are reported without a numeric target, 1 are unavailable (each with its reason). Meeting the targets is not part of M1a's definition of done (brief §10): this report is the starting point for tuning with the designer.

## Every §11.2 measure

| Measure | Target | Measured | Counts / denominator | Status |
|---|---|---|---|---|
| Star distribution: median (ordinary cards) | 1.5–2.5★ | 2.00★ | 4452477 completed loop matches | ✅ meets |
| Star distribution: ≥ 4★ share (ordinary cards) | 2–5% | 3.24% | 144158 / 4452477 | ✅ meets |
| 5★ rate, territory-wide (all shows) | ≤ 0.5% | 0.001% | 70 / 4667280 completed matches | ✅ meets |
| Perfect card: ≥ 2 five-star matches at an elite tentpole | 40–70% of eligible tentpoles | 0.0% | 0 / 260 eligible tentpoles (top decile of Prestige among seeds that year, year ≥ 5) | ❌ misses |
| Perfect card: ordinary promotions | < 2% | 0.0% | 0 / 2340 other tentpoles, year ≥ 5 | ✅ meets |
| Concentration: 5★ main event when ≥ 80% of focus is on it (non-elite) | 5–15% of such big shows; undercard ≥ 0.5★ lower | 5.3%; undercard -0.27★ vs unconcentrated | 1 / 19 concentrated big shows; undercard compared on 19 | ⚪ unavailable: only 19 big shows had ≥ 80% focus on the main event: the M1a booker concentrates only at the tentpole, on hot programs (O63) |
| Backstage refusals per territory-year | a few per year | 1.17 | 3506 refusals in 3000 territory-years | ✅ meets |
| Refusals by Do Business band (concentrated below 40) | concentrated in DB < 40 | <40: 29.50% (41/139) · 40-69: 3.03% (689/22731) · 70+: 0.80% (2776/348811) | refusals / eligible refusal checks by the loser's Do Business at the start of the week | ✅ meets |
| Trustworthy wrestlers (DB ≥ 70): refusals per wrestler-decade | < 1 | 0.802 | 2776 refusals in 34622 wrestler-years at DB ≥ 70 | ✅ meets |
| In-ring double-crosses per territory-year | once every 5–10 years (0.10–0.20 a year) | 0.164 | 492 double-crosses in 3000 territory-years | ✅ meets |
| Double-crosses per called bluff | reported (almost all double-crosses follow a called bluff) | 20.8% | 492 / 2364 called bluffs | ℹ️ reported |
| Unannounced double-crosses | essentially never | 0.0004% | 19 / 4667280 completed matches | ✅ meets |
| Blown finishes (no contests) | reported | 0.0109% | 511 / 4667791 matches | ℹ️ reported |
| Career length to retirement, school recruits (Kaplan–Meier median) | 14–22 years | 15.9 years | 5637 signed school recruits; exits: retirement 511 · release 3 · departure 4167 · fold 0 · censored 956 (departures, releases, folds and active careers censored) | ✅ meets |
| Career length to retirement, school recruits: 90th percentile | ≥ 25 years | 22.8 years | Kaplan–Meier, as above | ❌ misses |
| Career length to any exit, school recruits (KM median); appearances per wrestler-year | reported | 3.0 years; 248 appearances a year | 5637 careers, 24382 wrestler-years | ℹ️ reported |
| "Other" recruits reaching top-quartile Star Power (of signed) | ≈ 15% | 28.6% | 430 / 1503 signed "other" recruits; unsigned expiries 54789 of 62252 arrivals | ❌ misses |
| Occupancy at launch (year 1), circuit-wide, owner pricing | 40–80% | 78.6% | attendance / capacity over every show in year 1, 100 runs | ✅ meets |
| Occupancy after Prestige matures (year ≥ 5), owner pricing | 40–80% | 66.4% | by town over the whole run: T-A 91% · T-B 61% · T-C 50% · T-D 42% · T-E 33% | ✅ meets |
| Occupancy at fixed prices ($1.50), years 1 and ≥ 5 | 40–80% | 83.3% → 83.6% | 20 fixed-price runs (same seeds, owner never reprices) | ❌ misses |
| Heat: pre-blowoff lift at B ≈ 1.10 (quality / draw) | ≈ +25% quality / +45% draw | +27% / +50% (all blowoffs: +29% / +54%) | 31553 blowoffs with B in [1.08, 1.12] of 77016 | ✅ meets |
| Heat: E falls ≥ 50% after a blowoff | E drops ≥ 50% | 99.8% of blowoffs spend ≥ 50% of E (median 50%) | 77016 blowoffs; measured against the E built up that week (buildup comes first, brief §3a); against the week's opening E the median after/before is 0.52 | ✅ meets |
| Feuds: weeks from program start to blowoff (median) | 4–10 weeks | 8 weeks (p10 5, p90 9) | 77016 blowoffs; programs ending by staleness 3.5% of 193688 (apart before MAX_RUN 109882) | ✅ meets |
| Top Star Power: top-1 / median of top-10 (year ≥ 3, ≥ 10 eligible) | ≥ 2× | 6.02× median (p10 3.39×); top main-eventer's share 60% | 2800 of 2800 territory-years had ≥ 10 active wrestlers | ✅ meets |
| Town popularity stays within 35–75 (year-end, every town) | within 35–75 for a competent promotion | 100.0% within; median 48 (p10 45, p90 53) | 15000 town-years | ✅ meets |
| Town popularity after a double-cross (52 weeks later vs before) | a mishandled one visibly dents a town for a year or more | median change 1.5 | 494 incidents with 52 weeks of follow-up | ℹ️ reported |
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

- **Evidence.** Perfect card: ≥ 2 five-star matches at an elite tentpole: 0.0% (0 / 260 eligible tentpoles (top decile of Prestige among seeds that year, year ≥ 5); target 40–70% of eligible tentpoles). 5★ territory-wide: 0.001% (70 / 4667280 completed matches; target ≤ 0.5%).
- **Reading.** Not one eligible tentpole had two 5★ matches: elite promotions' big cards are no better than the 5★ rate overall predicts, so whatever makes a promotion elite (Prestige, §6.7) isn't reaching match quality at the tentpole.
- **Candidate driver.** At the tentpole the booker gives the hottest one or two programs the focus, production and hype (O63); a second 5★ match needs a second strong program on the same card.
- **Controlled rerun (causal for what it moves).** `DEPART_BASE` 0.001 → 0.0005 on the same seeds: Perfect card: ≥ 2 five-star matches at an elite tentpole 0.0% → 0.0%.
- **Controlled rerun (causal for what it moves).** `REFUSAL_R0` -3.75 → -4.5 on the same seeds: Perfect card: ≥ 2 five-star matches at an elite tentpole 0.0% → 0.0%.

### Careers to retirement: the 90th percentile is too short

- **Evidence.** Career length to retirement, school recruits: 90th percentile: 22.8 years (Kaplan–Meier, as above; target ≥ 25 years).
- **Supporting series.** Signed recruits' exits: retirement 628 · release 3 · departure 5263 · fold 0 · censored 1246. Career to any exit: 3.0 years; 248 appearances a year. Roster Promoter Loyalty (median / p10): y1 36/25, y5 38/24, y10 41/27, y20 42/26, y30 42/26.
- **Candidate drivers.** Retirement comes when Longevity runs out (§6.4: age, wear and injuries); departures, releases and folds censor careers before then, so the upper tail is set by how many careers survive departures (§9) long enough to retire.
- **Controlled rerun (causal for what it moves).** `DEPART_BASE` 0.001 → 0.0005 on the same seeds: Career length to retirement, school recruits: 90th percentile 22.6 years → 23.2 years; Career length to any exit, school recruits (KM median); appearances per wrestler-year 3.2 years; 251 appearances a year → 5.1 years; 251 appearances a year.
- **Controlled rerun (causal for what it moves).** `REFUSAL_R0` -3.75 → -4.5 on the same seeds: Career length to retirement, school recruits: 90th percentile 22.6 years → 23.9 years; Career length to any exit, school recruits (KM median); appearances per wrestler-year 3.2 years; 251 appearances a year → 3.6 years; 252 appearances a year.

### "Other" recruits reach the top quartile too often

- **Evidence.** 28.6% (430 / 1503 signed "other" recruits; unsigned expiries 54789 of 62252 arrivals; target ≈ 15%).
- **Candidate driver.** The top quartile is relative to the roster around them: the weaker and shorter-lived the school recruits, the easier it is for an "other" recruit to reach it.
- **Controlled rerun (causal for what it moves).** `DEPART_BASE` 0.001 → 0.0005 on the same seeds: "Other" recruits reaching top-quartile Star Power (of signed) 29.9% → 32.3%.
- **Controlled rerun (causal for what it moves).** `REFUSAL_R0` -3.75 → -4.5 on the same seeds: "Other" recruits reaching top-quartile Star Power (of signed) 29.9% → 23.3%.

### No weak owner folds

- **Evidence.** 0 of 39 folded (fold weeks: none; target some fold in 5–15 years). Competent owners: 100.0%. Median annual profit by year: y1 $169,250, y2 $215,900, y3 $199,585, y5 $173,200, y10 $182,872, y20 $207,329, y30 $196,165. Median final cash: $5,768,698.
- **Reading.** Median profit is positive in every sampled year, so the median run never approaches the fold line (§5.7); a weak owner folds only if Business Sense moves the books far more than it does.
- **Controlled rerun (causal for what it moves).** `DEPART_BASE` 0.001 → 0.0005 on the same seeds: Weak owners (Business Sense < 50) can fold in 5–15 years 0 of 3 folded → 0 of 3 folded.
- **Controlled rerun (causal for what it moves).** `REFUSAL_R0` -3.75 → -4.5 on the same seeds: Weak owners (Business Sense < 50) can fold in 5–15 years 0 of 3 folded → 0 of 3 folded.

### Other findings for tuning (not §11.2 targets)

- **The year-1 peak (D78, O76).** Year 1 beats the mature territory: the announcer metric 5624 against 4416. Roster median career matches: y1 2980, y2 2657, y3 2094, y5 692, y10 794, y20 1068, y30 900. Method B scores years against earlier ones, so a year-1 peak pushes owners' and announcers' scores down; the designer's ruling is to fix the starting world rather than the scoring rule.

## Controlled reruns

One constant changed, the same seeds, everything else equal. Each row compares the variant with the baseline on those seeds.

| Change | Measure | Baseline | Variant |
|---|---|---|---|
| `DEPART_BASE` 0.001 → 0.0005 | Town popularity stays within 35–75 (year-end, every town) | 100.0% within; median 49 (p10 45, p90 53) | 100.0% within; median 49 (p10 46, p90 53) |
| `DEPART_BASE` 0.001 → 0.0005 | Occupancy at launch (year 1), circuit-wide, owner pricing | 79.5% | 78.6% |
| `DEPART_BASE` 0.001 → 0.0005 | Backstage refusals per territory-year | 1.20 | 1.34 |
| `DEPART_BASE` 0.001 → 0.0005 | In-ring double-crosses per territory-year | 0.142 | 0.162 |
| `DEPART_BASE` 0.001 → 0.0005 | Career length to retirement, school recruits (Kaplan–Meier median) | 16.5 years | 15.7 years |
| `DEPART_BASE` 0.001 → 0.0005 | Career length to any exit, school recruits (KM median); appearances per wrestler-year | 3.2 years; 251 appearances a year | 5.1 years; 251 appearances a year |
| `DEPART_BASE` 0.001 → 0.0005 | Occupancy after Prestige matures (year ≥ 5), owner pricing | 66.6% | 67.7% |
| `DEPART_BASE` 0.001 → 0.0005 | Star distribution: median (ordinary cards) | 2.00★ | 2.00★ |
| `DEPART_BASE` 0.001 → 0.0005 | Top Star Power: top-1 / median of top-10 (year ≥ 3, ≥ 10 eligible) | 5.95× median (p10 3.43×); top main-eventer's share 59% | 5.54× median (p10 3.30×); top main-eventer's share 62% |
| `REFUSAL_R0` -3.75 → -4.5 | Town popularity stays within 35–75 (year-end, every town) | 100.0% within; median 49 (p10 45, p90 53) | 100.0% within; median 48 (p10 45, p90 52) |
| `REFUSAL_R0` -3.75 → -4.5 | Occupancy at launch (year 1), circuit-wide, owner pricing | 79.5% | 79.4% |
| `REFUSAL_R0` -3.75 → -4.5 | Backstage refusals per territory-year | 1.20 | 0.57 |
| `REFUSAL_R0` -3.75 → -4.5 | In-ring double-crosses per territory-year | 0.142 | 0.077 |
| `REFUSAL_R0` -3.75 → -4.5 | Career length to retirement, school recruits (Kaplan–Meier median) | 16.5 years | 16.2 years |
| `REFUSAL_R0` -3.75 → -4.5 | Career length to any exit, school recruits (KM median); appearances per wrestler-year | 3.2 years; 251 appearances a year | 3.6 years; 252 appearances a year |
| `REFUSAL_R0` -3.75 → -4.5 | Occupancy after Prestige matures (year ≥ 5), owner pricing | 66.6% | 67.3% |
| `REFUSAL_R0` -3.75 → -4.5 | Star distribution: median (ordinary cards) | 2.00★ | 2.00★ |
| `REFUSAL_R0` -3.75 → -4.5 | Top Star Power: top-1 / median of top-10 (year ≥ 3, ≥ 10 eligible) | 5.95× median (p10 3.43×); top main-eventer's share 59% | 5.70× median (p10 3.32×); top main-eventer's share 60% |

## Supporting series

- **profitByYear:** `[{"year":1,"median":169249.66},{"year":2,"median":215899.96},{"year":3,"median":199584.77},{"year":5,"median":173200.24},{"year":10,"median":182872.41},{"year":20,"median":207328.63},{"year":30,"median":196164.83}]`
- **announcerByYear:** `[{"year":1,"median":5624.342999664885},{"year":2,"median":4823.675042953372},{"year":3,"median":4379.0554513075795},{"year":5,"median":4079.692447671969},{"year":10,"median":4164.066935655025},{"year":20,"median":4612.352391910209},{"year":30,"median":4416.21266373726}]`
- **prestigeByYear:** `[{"year":1,"median":717.6016803954449},{"year":2,"median":1228.6938921337724},{"year":3,"median":1599.0994652568954},{"year":5,"median":2090.582714638977},{"year":10,"median":2831.737729089127},{"year":20,"median":3632.6179790080164},{"year":30,"median":3772.271000902492}]`
- **doBusinessMedianByYear:** `[{"year":1,"median":76.39072111451925},{"year":5,"median":85.21488360854819},{"year":10,"median":86.63113367940083},{"year":20,"median":89.44166188629255},{"year":30,"median":88.55357283040163}]`
- **loyaltyByYear:** `[{"year":1,"median":36.18670533994008,"p10":24.570215670573315},{"year":5,"median":37.87936114882899,"p10":24.324679079605147},{"year":10,"median":41.280884596398046,"p10":27.326853716474325},{"year":20,"median":41.57012249109842,"p10":26.351635649634368},{"year":30,"median":41.62391237413922,"p10":26.331237989853673}]`
- **finalCashMedian:** `5768698.14`
- **exitsOfSignedRecruits:** `{"retirement":628,"release":3,"departure":5263,"fold":0,"censored":1246}`
- **loopStarsMedianByYear:** `[{"year":1,"median":2.25},{"year":2,"median":2.25},{"year":3,"median":2},{"year":5,"median":1.75},{"year":10,"median":1.75},{"year":20,"median":2},{"year":30,"median":2}]`
- **rosterStorytellingByYear:** `[{"year":1,"median":46.370585902372426},{"year":2,"median":42.34220136094461},{"year":3,"median":35.53024172749665},{"year":5,"median":30.146695169929632},{"year":10,"median":27.903074086209827},{"year":20,"median":30.435279709706887},{"year":30,"median":28.420382510566665}]`
- **rosterPersonaByYear:** `[{"year":1,"median":51.20865215908146},{"year":2,"median":50.36794887451221},{"year":3,"median":47.950878595206675},{"year":5,"median":47.80740854183827},{"year":10,"median":49.9003440399259},{"year":20,"median":53.84794048825026},{"year":30,"median":50.73037288733227}]`
- **rosterCareerMatchesByYear:** `[{"year":1,"median":2980},{"year":2,"median":2657},{"year":3,"median":2094},{"year":5,"median":692},{"year":10,"median":794},{"year":20,"median":1068},{"year":30,"median":900}]`
- **buzzByYear:** `[{"year":1,"median":0.014012890599443401},{"year":2,"median":-0.015278262859980251},{"year":3,"median":-0.027395980997726842},{"year":5,"median":-0.04415609253778847},{"year":10,"median":-0.03602701120975858},{"year":20,"median":-0.008498013677150616},{"year":30,"median":-0.02937729555507842}]`
- **popularityByYear:** `[{"year":1,"median":50.65100180210085},{"year":2,"median":49.86601899145175},{"year":3,"median":48.58766125504067},{"year":5,"median":47.32569651511839},{"year":10,"median":47.29886886671395},{"year":20,"median":48.81041244245399},{"year":30,"median":47.97359449092662}]`
- **finishShares:** `{"clean":0.5246706632751981,"dirty":0.3211234179079569,"dq":0.15409644519216906,"no_contest":0.00010947362467599771}`
- **refusalChecksByBand:** `{"<40":139,"40-69":22731,"70+":348811}`
- **refusalsByBand:** `{"<40":41,"40-69":689,"70+":2776}`
- **wrestlerYearsByBand:** `{"<40":143.76923076923077,"40-69":2674.5,"70+":34622.096153846156}`

## Benchmark

160 runs on 4 worker threads in 129 s wall time; median 2.93 s per 30-year world per worker, summary mode (Intel(R) Xeon(R) Processor @ 2.10GHz, 4 cores, Node v22.23.5). Target: 1–2 s per 30-year world (brief §7).

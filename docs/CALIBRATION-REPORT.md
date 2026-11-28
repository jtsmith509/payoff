# Payoff M1a — calibration report

Scenario `standard-1950s`, engine 0.2.0, ruleset formula-spec-0.3, constants `56e35fc0fc65882f…`.
100 seeds × 30 years on the real AI (owner pricing), 3000 territory-years; 20 fixed-price runs; controlled reruns on 20 seeds each. Fixed staff (spec §2.4).

**Summary:** 15 measures meet their target, 7 miss, 5 are reported without a numeric target, 2 are unavailable (each with its reason). Meeting the targets is not part of M1a's definition of done (brief §10): this report is the starting point for tuning with the designer.

## Every §11.2 measure

| Measure | Target | Measured | Counts / denominator | Status |
|---|---|---|---|---|
| Star distribution: median (ordinary cards) | 1.5–2.5★ | 2.00★ | 4454442 completed loop matches | ✅ meets |
| Star distribution: ≥ 4★ share (ordinary cards) | 2–5% | 3.55% | 158253 / 4454442 | ✅ meets |
| 5★ rate, territory-wide (all shows) | ≤ 0.5% | 0.008% | 388 / 4669699 completed matches | ✅ meets |
| Perfect card: ≥ 2 five-star matches at an elite tentpole | 40–70% of eligible tentpoles | 0.0% | 0 / 286 eligible tentpoles (top decile of Prestige among seeds that year, year ≥ 5) | ❌ misses |
| Perfect card: ordinary promotions | < 2% | 0.0% | 0 / 2314 other tentpoles, year ≥ 5 | ✅ meets |
| Concentration: 5★ main event when ≥ 80% of focus is on it (non-elite) | 5–15% of such big shows; undercard ≥ 0.5★ lower | 0.0%; undercard -0.19★ vs unconcentrated | 0 / 8 concentrated big shows | ⚪ unavailable: only 8 big shows had ≥ 80% focus on the main event: the M1a booker concentrates only at the tentpole, on hot programs (O63) |
| Backstage refusals per territory-year | a few per year | 0.07 | 203 refusals in 3000 territory-years | ❌ misses |
| Refusals by Do Business band (concentrated below 40) | concentrated in DB < 40 | <40: n/a (0/0) · 40-69: 0.38% (8/2111) · 70+: 0.05% (195/369637) | refusals / eligible refusal checks by the loser's Do Business at the start of the week | ⚪ unavailable: only 0 checks involved a wrestler with DB < 40 |
| Trustworthy wrestlers (DB ≥ 70): refusals per wrestler-decade | < 1 | 0.053 | 195 refusals in 36775 wrestler-years at DB ≥ 70 | ✅ meets |
| In-ring double-crosses per territory-year | once every 5–10 years (0.10–0.20 a year) | 0.002 | 5 double-crosses in 3000 territory-years | ❌ misses |
| Double-crosses per called bluff | reported (almost all double-crosses follow a called bluff) | 3.8% | 5 / 132 called bluffs | ℹ️ reported |
| Unannounced double-crosses | essentially never | 0.0004% | 18 / 4669699 completed matches | ✅ meets |
| Blown finishes (no contests) | reported | 0.0005% | 23 / 4669722 matches | ℹ️ reported |
| Career length to retirement, school recruits (Kaplan–Meier median) | 14–22 years | 16.0 years | 5453 signed school recruits; exits: retirement 497 · release 0 · departure 4027 · fold 0 · censored 929 (departures, releases, folds and active careers censored) | ✅ meets |
| Career length to retirement, school recruits: 90th percentile | ≥ 25 years | 22.0 years | Kaplan–Meier, as above | ❌ misses |
| Career length to any exit, school recruits (KM median); appearances per wrestler-year | reported | 3.1 years; 249 appearances a year | 5453 careers, 23526 wrestler-years | ℹ️ reported |
| "Other" recruits reaching top-quartile Star Power (of signed) | ≈ 15% | 29.0% | 450 / 1550 signed "other" recruits; unsigned expiries 55082 of 62382 arrivals | ❌ misses |
| Occupancy at launch (year 1), circuit-wide, owner pricing | 40–80% | 78.9% | attendance / capacity over every show in year 1, 100 runs | ✅ meets |
| Occupancy after Prestige matures (year ≥ 5), owner pricing | 40–80% | 66.1% | by town over the whole run: T-A 91% · T-B 60% · T-C 50% · T-D 41% · T-E 33% | ✅ meets |
| Occupancy at fixed prices ($1.50), years 1 and ≥ 5 | 40–80% | 83.5% → 84.2% | 20 fixed-price runs (same seeds, owner never reprices) | ❌ misses |
| Heat: pre-blowoff lift at B ≈ 1.10 (quality / draw) | ≈ +25% quality / +45% draw | +27% / +50% (all blowoffs: +29% / +55%) | 31569 blowoffs with B in [1.08, 1.12] of 77334 | ✅ meets |
| Heat: E falls ≥ 50% after a blowoff | E drops ≥ 50% | 100.0% of blowoffs spend ≥ 50% of E (median 50%) | 77335 blowoffs; measured against the E built up that week (buildup comes first, brief §3a); against the week's opening E the median after/before is 0.52 | ✅ meets |
| Feuds: weeks from program start to blowoff (median) | 4–10 weeks | 8 weeks (p10 5, p90 9) | 77335 blowoffs; programs ending by staleness 3.6% of 192176 (apart before MAX_RUN 107996) | ✅ meets |
| Top Star Power: top-1 / median of top-10 (year ≥ 3, ≥ 10 eligible) | ≥ 2× | 6.15× median (p10 3.51×); top main-eventer's share 62% | 2800 of 2800 territory-years had ≥ 10 active wrestlers | ✅ meets |
| Town popularity stays within 35–75 (year-end, every town) | within 35–75 for a competent promotion | 100.0% within; median 48 (p10 45, p90 52) | 15000 town-years | ✅ meets |
| Town popularity after a double-cross (52 weeks later vs before) | a mishandled one visibly dents a town for a year or more | median change 1.6 | 23 incidents with 52 weeks of follow-up | ℹ️ reported |
| Survival to the horizon: competent owners (Business Sense ≥ 50) | most seeds survive 30 years | 100.0% | 61 / 61 runs; by archetype: old_schooler 28/28 · money_man 26/26 · showman 25/25 · expansionist 21/21 | ✅ meets |
| Weak owners (Business Sense < 50) can fold in 5–15 years | some fold in 5–15 years | 0 of 39 folded | fold weeks: none | ❌ misses |
| Roster shortages and emergency cards (reported apart from survival) | reported | 0 shortage cards, 0 cancelled shows | 3000 territory-years | ℹ️ reported |

## Diagnosis of the misses

For each missed target: candidate drivers and the evidence for them. These are hypotheses unless a controlled rerun (one constant changed, same seeds) is cited.

### Town popularity collapses to 0, and occupancy falls with it

- **Evidence.** Year-end popularity (median across towns): y1 51, y2 50, y3 48, y5 47, y10 47, y20 49, y30 49. Mean buzz: y1 0.01, y2 -0.02, y3 -0.04, y5 -0.04, y10 -0.04, y20 -0.01, y30 -0.02. Occupancy with owner pricing: 78.9% in year 1, 66.1% from year 5 (by town over the whole run: T-A 91% · T-B 60% · T-C 50% · T-D 41% · T-E 33%); at fixed prices 83.5% → 84.2%, so pricing isn't the cause.
- **Candidate driver 1: buzz is negative from the start.** §5.8 moves popularity by POP_BUZZ_WEIGHT × buzz a week against a pull of POP_REVERSION × (Pop − 50), so a sustained buzz of b settles a town near 50 + (POP_BUZZ_WEIGHT / POP_REVERSION) × b, clamped to [0, 100]. Measured buzz sits near -0.02 all run.
- **Candidate driver 2: protective finishes cost buzz every week.** 32% of matches end dirty and 15% by DQ: the booker builds 2–3 programs a week with protective finishes (O61), and each costs that town's buzz 0.015 (dirty) or 0.03 (DQ) every show (§4.8). Two dirty and one DQ a show is −0.06 a week, a steady-state buzz of −0.4 by itself.
- **Candidate driver 3: low stars.** The stars term 0.05 × (avg stars − 2) × occupancy is negative while ordinary matches average below 2★ (see the star distribution).
- **Then occupancy.** Fans scale with 0.6 + 0.8 × Pop/100 (§5.8), so a town at 0 popularity draws 60% of its fans: the smaller towns fall to 20–35% occupancy while Town A holds near 60%.
- **Untested.** No controlled rerun yet: the finish costs and the popularity sensitivity are in code, not constants. A rerun with the booker's build finishes clean (or the finish costs halved) would test driver 2.

### Star distribution: most matches near 0★, too many 5★, too few perfect cards

- **Evidence.** Ordinary-card median 2.00★; ≥ 4★ 3.55%; 5★ 0.008% of all matches; elite tentpoles with two 5★ matches 0.0%. Median loop stars by year: y1 2.25★, y2 2.25★, y3 2.00★, y5 1.75★, y10 1.75★, y20 2.00★, y30 2.00★.
- **Candidate driver 1: rosters of undeveloped rookies (causal, controlled rerun).** Roster median Storytelling by year: y1 46, y2 42, y3 34, y5 31, y10 28, y20 31, y30 30; median career matches: y1 2865, y2 2662, y3 2136, y5 753, y10 740, y20 1180, y30 885. The veterans leave within two or three years and are replaced by rookies who leave before they develop (median career to any exit 3.1 years; 249 appearances a year). Cutting `DEPART_BASE` from 0.001 to 0.0005 on the same seeds moved the median 2.00 → 2.00★, the median career to any exit 3.3 → 5.8 years and mature occupancy 66.7% → 67.1%.
- **Candidate driver 2: a wide top end.** Hot programs between the few developed stars reach 5★ often: heat lifts match quality as the spec intends (+23% at B ≈ 1.10), but on top of strong workers, full build and focus it pushes many past the 5★ line. The distribution is bimodal: about 40% of loop matches rate 0–0.25★ and about 7% rate 5★.
- **Candidate driver 3 (perfect card): only the hot programs are strong.** At the tentpole the booker gives the hottest one or two programs all the focus, production and hype (O63); the rest of the card is mostly rookies, so two 5★ matches on one card are rare even for elite promotions.

### Refusals and double-crosses are far too rare

- **Evidence.** 0.07 refusals a year (203 refusals in 3000 territory-years); 0.002 double-crosses a year. Checks by Do Business band: <40: n/a (0/0) · 40-69: 0.38% (8/2111) · 70+: 0.05% (195/369637). Roster median Do Business by year: y1 98, y5 99, y10 99, y20 99, y30 99.
- **Candidate driver 1: Do Business converges to 100.** §6.3 pulls Do Business toward 100 × the phase-weighted cooperation with the finish counted 10×, and cooperation at the finish is near-certain (§4.4 finish bias). Nobody stays below 40, so the "unreliable wrestler" the refusal formula is built around doesn't exist after the first months.
- **Candidate driver 2: the intercept (controlled rerun).** Raising `REFUSAL_R0` from -6 to -4 on the same seeds moved refusals 0.07 → 0.52 and double-crosses 0.002 → 0.012: the intercept matters, but even +2 leaves refusals well under "a few a year", consistent with driver 1 being the main one.

### Careers end early: departures dominate, and retirements come sooner than the spec's budget

- **Evidence.** Signed recruits' exits: {"retirement":642,"release":0,"departure":5121,"fold":0,"censored":1240}. Career to retirement (KM, other exits censored): median 16.0 years, p90 22.0 years. Roster Promoter Loyalty by year (median, p10): y1 36/25, y5 37/24, y10 40/26, y20 42/28, y30 42/27.
- **Candidate driver 1: low Promoter Loyalty drives departures (causal for career length to any exit).** The departure chance doubles about every 10 points of Loyalty below 50 (§9); the roster median sits near 40. Cutting `DEPART_BASE` from 0.001 to 0.0005 on the same seeds: the median career to any exit 3.3 → 5.8 years; to retirement 16.3 → 15.8 years.
- **Candidate driver 2: fast Longevity loss.** Among wrestlers who stay, retirement still comes at about 10 years: Longevity falls about 4.2 a year under 30 (step 7 finding, I60) against the spec's budget of about 2.7, so the injury frequency or severity is the first thing to tune (§6.4 says so too). The departure rerun barely moved this median, consistent with Longevity, not departures, setting it.

### "Other" recruits reach the top quartile too often

- **Evidence.** 29.0% (450 / 1550 signed "other" recruits; unsigned expiries 55082 of 62382 arrivals).
- **Candidate driver.** The roster around them is weak (rookies leave before they develop), so a boom, or even a bust with a few years in, reaches the top quartile of a 12-man roster easily. Expected to fall if careers lengthen.

### Nobody folds: the economy is too generous

- **Evidence.** Weak owners: 0 of 39 folded; every run survived 30 years. Median annual profit by year: y1 $408,133, y2 $453,744, y3 $431,691, y5 $414,986, y10 $408,858, y20 $452,945, y30 $441,748. Median final cash: $13,012,174.
- **Candidate driver.** The 1950s cost placeholders (§5.6: retainers $15, staff $225, overhead $100 a week) are small next to the gates the draw model produces (APPEAL_SCALE was set for 60% launch occupancy at the profit-maximizing price, D13). Profit runs at $2,000–5,000 a week from the first month, so no owner ever gets near the fold line or his cash buffer (no owner released anyone, D60).

### Other findings for tuning (not §11.2 targets)

- **The year-1 peak (D78, O76).** Profit by year y1 $408,133, y2 $453,744, y3 $431,691, y5 $414,986, y10 $408,858, y20 $452,945, y30 $441,748; announcer metric y1 5656, y2 4777, y3 4305, y5 4188, y10 4188, y20 4530, y30 4527. The starting veterans (median career matches 2,640) leave within three years (median 380 by year 3), so year 1 is the run's best year and Method B scores of owners and announcers come out negative. The designer's ruling is to fix the starting world rather than the scoring rule. It isn't fixed in this step: "typical" can only be defined once the steady state is tuned (the popularity, stars and careers above), so it is the first item for the tuning phase.
- **Do Business and Promoter Loyalty** both sit far from the spec's assumed ranges (see the supporting series): they feed refusals, departures and careers.
- **Speed.** Below target on one worker; see the benchmark.

## Controlled reruns

One constant changed, the same seeds, everything else equal. Each row compares the variant with the baseline on those seeds.

| Change | Measure | Baseline | Variant |
|---|---|---|---|
| `DEPART_BASE` 0.001 → 0.0005 | Town popularity stays within 35–75 (year-end, every town) | 100.0% within; median 49 (p10 45, p90 53) | 100.0% within; median 49 (p10 45, p90 53) |
| `DEPART_BASE` 0.001 → 0.0005 | Occupancy at launch (year 1), circuit-wide, owner pricing | 79.1% | 79.9% |
| `DEPART_BASE` 0.001 → 0.0005 | Backstage refusals per territory-year | 0.07 | 0.07 |
| `DEPART_BASE` 0.001 → 0.0005 | In-ring double-crosses per territory-year | 0.002 | 0.002 |
| `DEPART_BASE` 0.001 → 0.0005 | Career length to retirement, school recruits (Kaplan–Meier median) | 16.3 years | 15.8 years |
| `DEPART_BASE` 0.001 → 0.0005 | Career length to any exit, school recruits (KM median); appearances per wrestler-year | 3.3 years; 251 appearances a year | 5.8 years; 251 appearances a year |
| `DEPART_BASE` 0.001 → 0.0005 | Occupancy after Prestige matures (year ≥ 5), owner pricing | 66.7% | 67.1% |
| `DEPART_BASE` 0.001 → 0.0005 | Star distribution: median (ordinary cards) | 2.00★ | 2.00★ |
| `DEPART_BASE` 0.001 → 0.0005 | Top Star Power: top-1 / median of top-10 (year ≥ 3, ≥ 10 eligible) | 5.99× median (p10 3.49×); top main-eventer's share 61% | 5.96× median (p10 3.31×); top main-eventer's share 65% |
| `REFUSAL_R0` -6 → -4 | Town popularity stays within 35–75 (year-end, every town) | 100.0% within; median 49 (p10 45, p90 53) | 100.0% within; median 48 (p10 45, p90 53) |
| `REFUSAL_R0` -6 → -4 | Occupancy at launch (year 1), circuit-wide, owner pricing | 79.1% | 79.4% |
| `REFUSAL_R0` -6 → -4 | Backstage refusals per territory-year | 0.07 | 0.52 |
| `REFUSAL_R0` -6 → -4 | In-ring double-crosses per territory-year | 0.002 | 0.012 |
| `REFUSAL_R0` -6 → -4 | Career length to retirement, school recruits (Kaplan–Meier median) | 16.3 years | 16.5 years |
| `REFUSAL_R0` -6 → -4 | Career length to any exit, school recruits (KM median); appearances per wrestler-year | 3.3 years; 251 appearances a year | 3.4 years; 251 appearances a year |
| `REFUSAL_R0` -6 → -4 | Occupancy after Prestige matures (year ≥ 5), owner pricing | 66.7% | 66.2% |
| `REFUSAL_R0` -6 → -4 | Star distribution: median (ordinary cards) | 2.00★ | 2.00★ |
| `REFUSAL_R0` -6 → -4 | Top Star Power: top-1 / median of top-10 (year ≥ 3, ≥ 10 eligible) | 5.99× median (p10 3.49×); top main-eventer's share 61% | 6.05× median (p10 3.46×); top main-eventer's share 63% |

## Supporting series

- **profitByYear:** `[{"year":1,"median":408133.31},{"year":2,"median":453744.48},{"year":3,"median":431691.05},{"year":5,"median":414986.38},{"year":10,"median":408858.44},{"year":20,"median":452944.74},{"year":30,"median":441747.71}]`
- **announcerByYear:** `[{"year":1,"median":5655.845461559052},{"year":2,"median":4776.5485076538225},{"year":3,"median":4305.147693302688},{"year":5,"median":4188.140347322248},{"year":10,"median":4188.256169934815},{"year":20,"median":4529.884763877058},{"year":30,"median":4527.149712674636}]`
- **prestigeByYear:** `[{"year":1,"median":713.8204551690483},{"year":2,"median":1209.0988907997844},{"year":3,"median":1552.1868319685273},{"year":5,"median":2030.684086233276},{"year":10,"median":2807.331882775779},{"year":20,"median":3570.989043358296},{"year":30,"median":3825.8175862188173}]`
- **doBusinessMedianByYear:** `[{"year":1,"median":98.07139847658287},{"year":5,"median":99.28318681804997},{"year":10,"median":99.22664910286844},{"year":20,"median":99.36336090586792},{"year":30,"median":99.20089560909864}]`
- **loyaltyByYear:** `[{"year":1,"median":36.1423614903215,"p10":25.05486705012921},{"year":5,"median":37.11082917120213,"p10":24.39448213435874},{"year":10,"median":39.84842667155731,"p10":26.194684940381975},{"year":20,"median":42.14082819793993,"p10":28.49897487009469},{"year":30,"median":42.064061530413724,"p10":27.149327931356027}]`
- **finalCashMedian:** `13012173.76`
- **exitsOfSignedRecruits:** `{"retirement":642,"release":0,"departure":5121,"fold":0,"censored":1240}`
- **loopStarsMedianByYear:** `[{"year":1,"median":2.25},{"year":2,"median":2.25},{"year":3,"median":2},{"year":5,"median":1.75},{"year":10,"median":1.75},{"year":20,"median":2},{"year":30,"median":2}]`
- **rosterStorytellingByYear:** `[{"year":1,"median":46.261309020878215},{"year":2,"median":41.73152135053662},{"year":3,"median":34.25503603976196},{"year":5,"median":30.952217180988118},{"year":10,"median":27.95400360239486},{"year":20,"median":31.125098602149023},{"year":30,"median":29.704046565635455}]`
- **rosterPersonaByYear:** `[{"year":1,"median":51.076459310793005},{"year":2,"median":48.675944048903865},{"year":3,"median":47.60255685700107},{"year":5,"median":47.85035823089909},{"year":10,"median":50.34711471608324},{"year":20,"median":54.890077165723085},{"year":30,"median":51.61246110965184}]`
- **rosterCareerMatchesByYear:** `[{"year":1,"median":2865},{"year":2,"median":2662},{"year":3,"median":2136},{"year":5,"median":753},{"year":10,"median":740},{"year":20,"median":1180},{"year":30,"median":885}]`
- **buzzByYear:** `[{"year":1,"median":0.014974472674837858},{"year":2,"median":-0.018481315483541226},{"year":3,"median":-0.036246328428257056},{"year":5,"median":-0.0415811531891539},{"year":10,"median":-0.035846069163551424},{"year":20,"median":-0.011972779429072999},{"year":30,"median":-0.01979139392972679}]`
- **popularityByYear:** `[{"year":1,"median":50.59321357207947},{"year":2,"median":49.65606589715159},{"year":3,"median":48.29831875295752},{"year":5,"median":47.13671056795576},{"year":10,"median":47.165154056834524},{"year":20,"median":48.84485965273534},{"year":30,"median":48.633707086529185}]`
- **finishShares:** `{"clean":0.5250468871594497,"dirty":0.32144354631817484,"dq":0.15350464117564172,"no_contest":0.000004925346733702777}`
- **refusalChecksByBand:** `{"<40":0,"40-69":2111,"70+":369637}`
- **refusalsByBand:** `{"<40":0,"40-69":8,"70+":195}`
- **wrestlerYearsByBand:** `{"<40":0.057692307692307696,"40-69":552.9807692307693,"70+":36775.46153846154}`

## Benchmark

160 runs on 4 worker threads in 127 s wall time; median 2.96 s per 30-year world per worker, summary mode (Intel(R) Xeon(R) Processor @ 2.10GHz, 4 cores, Node v22.23.5). Target: 1–2 s per 30-year world (brief §7).

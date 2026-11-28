# Payoff M1a — calibration report

Scenario `standard-1950s`, engine 0.2.0, ruleset formula-spec-0.3, constants `7d576b54a5ce1243…`.
100 seeds × 30 years on the real AI (owner pricing), 3000 territory-years; 20 fixed-price runs; controlled reruns on 20 seeds each. Fixed staff (spec §2.4).

**Summary:** 18 measures meet their target, 5 miss, 5 are reported without a numeric target, 1 are unavailable (each with its reason). Meeting the targets is not part of M1a's definition of done (brief §10): this report is the starting point for tuning with the designer.

## Every §11.2 measure

| Measure | Target | Measured | Counts / denominator | Status |
|---|---|---|---|---|
| Star distribution: median (ordinary cards) | 1.5–2.5★ | 2.00★ | 4453965 completed loop matches | ✅ meets |
| Star distribution: ≥ 4★ share (ordinary cards) | 2–5% | 3.52% | 156688 / 4453965 | ✅ meets |
| 5★ rate, territory-wide (all shows) | ≤ 0.5% | 0.009% | 416 / 4668719 completed matches | ✅ meets |
| Perfect card: ≥ 2 five-star matches at an elite tentpole | 40–70% of eligible tentpoles | 0.0% | 0 / 286 eligible tentpoles (top decile of Prestige among seeds that year, year ≥ 5) | ❌ misses |
| Perfect card: ordinary promotions | < 2% | 0.0% | 0 / 2314 other tentpoles, year ≥ 5 | ✅ meets |
| Concentration: 5★ main event when ≥ 80% of focus is on it (non-elite) | 5–15% of such big shows; undercard ≥ 0.5★ lower | 0.0%; undercard -0.17★ vs unconcentrated | 0 / 6 concentrated big shows | ⚪ unavailable: only 6 big shows had ≥ 80% focus on the main event: the M1a booker concentrates only at the tentpole, on hot programs (O63) |
| Backstage refusals per territory-year | a few per year | 1.24 | 3731 refusals in 3000 territory-years | ✅ meets |
| Refusals by Do Business band (concentrated below 40) | concentrated in DB < 40 | <40: 24.59% (75/305) · 40-69: 3.51% (826/23561) · 70+: 0.81% (2830/347878) | refusals / eligible refusal checks by the loser's Do Business at the start of the week | ✅ meets |
| Trustworthy wrestlers (DB ≥ 70): refusals per wrestler-decade | < 1 | 0.821 | 2830 refusals in 34489 wrestler-years at DB ≥ 70 | ✅ meets |
| In-ring double-crosses per territory-year | once every 5–10 years (0.10–0.20 a year) | 0.184 | 553 double-crosses in 3000 territory-years | ✅ meets |
| Double-crosses per called bluff | reported (almost all double-crosses follow a called bluff) | 23.5% | 553 / 2357 called bluffs | ℹ️ reported |
| Unannounced double-crosses | essentially never | 0.0004% | 21 / 4668719 completed matches | ✅ meets |
| Blown finishes (no contests) | reported | 0.0123% | 574 / 4669293 matches | ℹ️ reported |
| Career length to retirement, school recruits (Kaplan–Meier median) | 14–22 years | 16.1 years | 5682 signed school recruits; exits: retirement 488 · release 2 · departure 4247 · fold 0 · censored 945 (departures, releases, folds and active careers censored) | ✅ meets |
| Career length to retirement, school recruits: 90th percentile | ≥ 25 years | 21.9 years | Kaplan–Meier, as above | ❌ misses |
| Career length to any exit, school recruits (KM median); appearances per wrestler-year | reported | 3.0 years; 248 appearances a year | 5682 careers, 23825 wrestler-years | ℹ️ reported |
| "Other" recruits reaching top-quartile Star Power (of signed) | ≈ 15% | 28.1% | 445 / 1582 signed "other" recruits; unsigned expiries 54559 of 62127 arrivals | ❌ misses |
| Occupancy at launch (year 1), circuit-wide, owner pricing | 40–80% | 78.8% | attendance / capacity over every show in year 1, 100 runs | ✅ meets |
| Occupancy after Prestige matures (year ≥ 5), owner pricing | 40–80% | 66.1% | by town over the whole run: T-A 91% · T-B 60% · T-C 50% · T-D 41% · T-E 33% | ✅ meets |
| Occupancy at fixed prices ($1.50), years 1 and ≥ 5 | 40–80% | 83.4% → 83.0% | 20 fixed-price runs (same seeds, owner never reprices) | ❌ misses |
| Heat: pre-blowoff lift at B ≈ 1.10 (quality / draw) | ≈ +25% quality / +45% draw | +27% / +50% (all blowoffs: +29% / +55%) | 31716 blowoffs with B in [1.08, 1.12] of 77116 | ✅ meets |
| Heat: E falls ≥ 50% after a blowoff | E drops ≥ 50% | 99.8% of blowoffs spend ≥ 50% of E (median 50%) | 77116 blowoffs; measured against the E built up that week (buildup comes first, brief §3a); against the week's opening E the median after/before is 0.52 | ✅ meets |
| Feuds: weeks from program start to blowoff (median) | 4–10 weeks | 8 weeks (p10 5, p90 9) | 77116 blowoffs; programs ending by staleness 3.5% of 193444 (apart before MAX_RUN 109627) | ✅ meets |
| Top Star Power: top-1 / median of top-10 (year ≥ 3, ≥ 10 eligible) | ≥ 2× | 5.99× median (p10 3.42×); top main-eventer's share 60% | 2800 of 2800 territory-years had ≥ 10 active wrestlers | ✅ meets |
| Town popularity stays within 35–75 (year-end, every town) | within 35–75 for a competent promotion | 100.0% within; median 48 (p10 45, p90 53) | 15000 town-years | ✅ meets |
| Town popularity after a double-cross (52 weeks later vs before) | a mishandled one visibly dents a town for a year or more | median change 1.4 | 553 incidents with 52 weeks of follow-up | ℹ️ reported |
| Survival to the horizon: competent owners (Business Sense ≥ 50) | most seeds survive 30 years | 100.0% | 61 / 61 runs; by archetype: old_schooler 28/28 · money_man 26/26 · showman 25/25 · expansionist 21/21 | ✅ meets |
| Weak owners (Business Sense < 50) can fold in 5–15 years | some fold in 5–15 years | 0 of 39 folded | fold weeks: none | ❌ misses |
| Roster shortages and emergency cards (reported apart from survival) | reported | 0 shortage cards, 0 cancelled shows | 3000 territory-years | ℹ️ reported |

## Diagnosis of the misses

For each missed target: candidate drivers and the evidence for them. These are hypotheses unless a controlled rerun (one constant changed, same seeds) is cited.

### Town popularity collapses to 0, and occupancy falls with it

- **Evidence.** Year-end popularity (median across towns): y1 51, y2 50, y3 48, y5 47, y10 47, y20 49, y30 49. Mean buzz: y1 0.01, y2 -0.02, y3 -0.04, y5 -0.04, y10 -0.03, y20 -0.01, y30 -0.02. Occupancy with owner pricing: 78.8% in year 1, 66.1% from year 5 (by town over the whole run: T-A 91% · T-B 60% · T-C 50% · T-D 41% · T-E 33%); at fixed prices 83.4% → 83.0%, so pricing isn't the cause.
- **Candidate driver 1: buzz is negative from the start.** §5.8 moves popularity by POP_BUZZ_WEIGHT × buzz a week against a pull of POP_REVERSION × (Pop − 50), so a sustained buzz of b settles a town near 50 + (POP_BUZZ_WEIGHT / POP_REVERSION) × b, clamped to [0, 100]. Measured buzz sits near -0.02 all run.
- **Candidate driver 2: protective finishes cost buzz every week.** 32% of matches end dirty and 15% by DQ: the booker builds 2–3 programs a week with protective finishes (O61), and each costs that town's buzz 0.015 (dirty) or 0.03 (DQ) every show (§4.8). Two dirty and one DQ a show is −0.06 a week, a steady-state buzz of −0.4 by itself.
- **Candidate driver 3: low stars.** The stars term 0.05 × (avg stars − 2) × occupancy is negative while ordinary matches average below 2★ (see the star distribution).
- **Then occupancy.** Fans scale with 0.6 + 0.8 × Pop/100 (§5.8), so a town at 0 popularity draws 60% of its fans: the smaller towns fall to 20–35% occupancy while Town A holds near 60%.
- **Untested.** No controlled rerun yet: the finish costs and the popularity sensitivity are in code, not constants. A rerun with the booker's build finishes clean (or the finish costs halved) would test driver 2.

### Star distribution: most matches near 0★, too many 5★, too few perfect cards

- **Evidence.** Ordinary-card median 2.00★; ≥ 4★ 3.52%; 5★ 0.009% of all matches; elite tentpoles with two 5★ matches 0.0%. Median loop stars by year: y1 2.25★, y2 2.25★, y3 2.00★, y5 1.75★, y10 1.75★, y20 2.00★, y30 2.00★.
- **Candidate driver 1: rosters of undeveloped rookies (causal, controlled rerun).** Roster median Storytelling by year: y1 46, y2 41, y3 36, y5 30, y10 28, y20 29, y30 29; median career matches: y1 2884, y2 2630, y3 2100, y5 704, y10 816, y20 1055, y30 860. The veterans leave within two or three years and are replaced by rookies who leave before they develop (median career to any exit 3.0 years; 248 appearances a year). Cutting `DEPART_BASE` from 0.001 to 0.0005 on the same seeds moved the median 2.00 → 2.00★, the median career to any exit 3.3 → 4.8 years and mature occupancy 65.8% → 66.1%.
- **Candidate driver 2: a wide top end.** Hot programs between the few developed stars reach 5★ often: heat lifts match quality as the spec intends (+23% at B ≈ 1.10), but on top of strong workers, full build and focus it pushes many past the 5★ line. The distribution is bimodal: about 40% of loop matches rate 0–0.25★ and about 7% rate 5★.
- **Candidate driver 3 (perfect card): only the hot programs are strong.** At the tentpole the booker gives the hottest one or two programs all the focus, production and hype (O63); the rest of the card is mostly rookies, so two 5★ matches on one card are rare even for elite promotions.

### Careers end early: departures dominate, and retirements come sooner than the spec's budget

- **Evidence.** Signed recruits' exits: {"retirement":626,"release":3,"departure":5387,"fold":0,"censored":1248}. Career to retirement (KM, other exits censored): median 16.1 years, p90 21.9 years. Roster Promoter Loyalty by year (median, p10): y1 36/24, y5 38/24, y10 40/26, y20 42/27, y30 42/27.
- **Candidate driver 1: low Promoter Loyalty drives departures (causal for career length to any exit).** The departure chance doubles about every 10 points of Loyalty below 50 (§9); the roster median sits near 40. Cutting `DEPART_BASE` from 0.001 to 0.0005 on the same seeds: the median career to any exit 3.3 → 4.8 years; to retirement 17.5 → 15.4 years.
- **Candidate driver 2: fast Longevity loss.** Among wrestlers who stay, retirement still comes at about 10 years: Longevity falls about 4.2 a year under 30 (step 7 finding, I60) against the spec's budget of about 2.7, so the injury frequency or severity is the first thing to tune (§6.4 says so too). The departure rerun barely moved this median, consistent with Longevity, not departures, setting it.

### "Other" recruits reach the top quartile too often

- **Evidence.** 28.1% (445 / 1582 signed "other" recruits; unsigned expiries 54559 of 62127 arrivals).
- **Candidate driver.** The roster around them is weak (rookies leave before they develop), so a boom, or even a bust with a few years in, reaches the top quartile of a 12-man roster easily. Expected to fall if careers lengthen.

### Nobody folds: the economy is too generous

- **Evidence.** Weak owners: 0 of 39 folded; every run survived 30 years. Median annual profit by year: y1 $408,057, y2 $457,226, y3 $432,313, y5 $409,008, y10 $412,522, y20 $450,203, y30 $435,723. Median final cash: $12,958,728.
- **Candidate driver.** The 1950s cost placeholders (§5.6: retainers $15, staff $225, overhead $100 a week) are small next to the gates the draw model produces (APPEAL_SCALE was set for 60% launch occupancy at the profit-maximizing price, D13). Profit runs at $2,000–5,000 a week from the first month, so no owner ever gets near the fold line or his cash buffer (no owner released anyone, D60).

### Other findings for tuning (not §11.2 targets)

- **The year-1 peak (D78, O76).** Profit by year y1 $408,057, y2 $457,226, y3 $432,313, y5 $409,008, y10 $412,522, y20 $450,203, y30 $435,723; announcer metric y1 5645, y2 4813, y3 4207, y5 4038, y10 4190, y20 4707, y30 4454. The starting veterans (median career matches 2,640) leave within three years (median 380 by year 3), so year 1 is the run's best year and Method B scores of owners and announcers come out negative. The designer's ruling is to fix the starting world rather than the scoring rule. It isn't fixed in this step: "typical" can only be defined once the steady state is tuned (the popularity, stars and careers above), so it is the first item for the tuning phase.
- **Do Business and Promoter Loyalty** both sit far from the spec's assumed ranges (see the supporting series): they feed refusals, departures and careers.
- **Speed.** Below target on one worker; see the benchmark.

## Controlled reruns

One constant changed, the same seeds, everything else equal. Each row compares the variant with the baseline on those seeds.

| Change | Measure | Baseline | Variant |
|---|---|---|---|
| `DEPART_BASE` 0.001 → 0.0005 | Town popularity stays within 35–75 (year-end, every town) | 100.0% within; median 48 (p10 45, p90 53) | 100.0% within; median 49 (p10 45, p90 54) |
| `DEPART_BASE` 0.001 → 0.0005 | Occupancy at launch (year 1), circuit-wide, owner pricing | 79.4% | 79.1% |
| `DEPART_BASE` 0.001 → 0.0005 | Backstage refusals per territory-year | 1.40 | 1.32 |
| `DEPART_BASE` 0.001 → 0.0005 | In-ring double-crosses per territory-year | 0.197 | 0.167 |
| `DEPART_BASE` 0.001 → 0.0005 | Career length to retirement, school recruits (Kaplan–Meier median) | 17.5 years | 15.4 years |
| `DEPART_BASE` 0.001 → 0.0005 | Career length to any exit, school recruits (KM median); appearances per wrestler-year | 3.3 years; 251 appearances a year | 4.8 years; 250 appearances a year |
| `DEPART_BASE` 0.001 → 0.0005 | Occupancy after Prestige matures (year ≥ 5), owner pricing | 65.8% | 66.1% |
| `DEPART_BASE` 0.001 → 0.0005 | Star distribution: median (ordinary cards) | 2.00★ | 2.00★ |
| `DEPART_BASE` 0.001 → 0.0005 | Top Star Power: top-1 / median of top-10 (year ≥ 3, ≥ 10 eligible) | 6.30× median (p10 3.56×); top main-eventer's share 60% | 5.63× median (p10 3.24×); top main-eventer's share 62% |
| `REFUSAL_R0` -3.75 → -4.5 | Town popularity stays within 35–75 (year-end, every town) | 100.0% within; median 48 (p10 45, p90 53) | 100.0% within; median 49 (p10 46, p90 53) |
| `REFUSAL_R0` -3.75 → -4.5 | Occupancy at launch (year 1), circuit-wide, owner pricing | 79.4% | 79.6% |
| `REFUSAL_R0` -3.75 → -4.5 | Backstage refusals per territory-year | 1.40 | 0.63 |
| `REFUSAL_R0` -3.75 → -4.5 | In-ring double-crosses per territory-year | 0.197 | 0.070 |
| `REFUSAL_R0` -3.75 → -4.5 | Career length to retirement, school recruits (Kaplan–Meier median) | 17.5 years | 17.0 years |
| `REFUSAL_R0` -3.75 → -4.5 | Career length to any exit, school recruits (KM median); appearances per wrestler-year | 3.3 years; 251 appearances a year | 3.2 years; 251 appearances a year |
| `REFUSAL_R0` -3.75 → -4.5 | Occupancy after Prestige matures (year ≥ 5), owner pricing | 65.8% | 66.4% |
| `REFUSAL_R0` -3.75 → -4.5 | Star distribution: median (ordinary cards) | 2.00★ | 2.00★ |
| `REFUSAL_R0` -3.75 → -4.5 | Top Star Power: top-1 / median of top-10 (year ≥ 3, ≥ 10 eligible) | 6.30× median (p10 3.56×); top main-eventer's share 60% | 6.48× median (p10 3.57×); top main-eventer's share 62% |

## Supporting series

- **profitByYear:** `[{"year":1,"median":408056.75},{"year":2,"median":457226.34},{"year":3,"median":432312.99},{"year":5,"median":409008.41},{"year":10,"median":412522.4},{"year":20,"median":450203.34},{"year":30,"median":435723.48}]`
- **announcerByYear:** `[{"year":1,"median":5645.245085558809},{"year":2,"median":4813.048330015224},{"year":3,"median":4207.358367278},{"year":5,"median":4037.7603053728963},{"year":10,"median":4190.308669058905},{"year":20,"median":4707.000248767297},{"year":30,"median":4454.307472659701}]`
- **prestigeByYear:** `[{"year":1,"median":712.9277241223606},{"year":2,"median":1216.6225344265279},{"year":3,"median":1552.0769864415765},{"year":5,"median":2010.988901919221},{"year":10,"median":2805.688286952206},{"year":20,"median":3615.47876500963},{"year":30,"median":3775.9451857435665}]`
- **doBusinessMedianByYear:** `[{"year":1,"median":76.45117689694857},{"year":5,"median":84.62503331120314},{"year":10,"median":87.18377468640762},{"year":20,"median":89.30043473882395},{"year":30,"median":86.94513266508837}]`
- **loyaltyByYear:** `[{"year":1,"median":36.16207417275846,"p10":24.49506199037349},{"year":5,"median":38.433528291231745,"p10":24.358705069615965},{"year":10,"median":40.41981448815446,"p10":25.82049130917813},{"year":20,"median":41.73835662377301,"p10":26.56522336290701},{"year":30,"median":42.150542762398935,"p10":26.95632024090427}]`
- **finalCashMedian:** `12958728.06`
- **exitsOfSignedRecruits:** `{"retirement":626,"release":3,"departure":5387,"fold":0,"censored":1248}`
- **loopStarsMedianByYear:** `[{"year":1,"median":2.25},{"year":2,"median":2.25},{"year":3,"median":2},{"year":5,"median":1.75},{"year":10,"median":1.75},{"year":20,"median":2},{"year":30,"median":2}]`
- **rosterStorytellingByYear:** `[{"year":1,"median":46.261309020878215},{"year":2,"median":41.18618695896805},{"year":3,"median":35.589216477307446},{"year":5,"median":30.028940641253897},{"year":10,"median":28.20614866642427},{"year":20,"median":29.350194030410687},{"year":30,"median":29.182519175901255}]`
- **rosterPersonaByYear:** `[{"year":1,"median":51.20865215908146},{"year":2,"median":48.48908379406865},{"year":3,"median":47.317355693614466},{"year":5,"median":47.40709855719559},{"year":10,"median":50.43684447224524},{"year":20,"median":54.379194469137815},{"year":30,"median":51.208862165097074}]`
- **rosterCareerMatchesByYear:** `[{"year":1,"median":2884},{"year":2,"median":2630},{"year":3,"median":2100},{"year":5,"median":704},{"year":10,"median":816},{"year":20,"median":1055},{"year":30,"median":860}]`
- **buzzByYear:** `[{"year":1,"median":0.014933464674344376},{"year":2,"median":-0.01889722497298724},{"year":3,"median":-0.0383276786660671},{"year":5,"median":-0.04490722418706983},{"year":10,"median":-0.03266043412743347},{"year":20,"median":-0.00819398027787086},{"year":30,"median":-0.01992847741012579}]`
- **popularityByYear:** `[{"year":1,"median":50.6587920940511},{"year":2,"median":49.75600009782543},{"year":3,"median":48.18582513156697},{"year":5,"median":46.943617855075324},{"year":10,"median":47.284023907799664},{"year":20,"median":49.07433923345075},{"year":30,"median":48.52599739273164}]`
- **finishShares:** `{"clean":0.5248473377018747,"dirty":0.3212644826529413,"dq":0.15376524882889123,"no_contest":0.00012293081629274495}`
- **refusalChecksByBand:** `{"<40":305,"40-69":23561,"70+":347878}`
- **refusalsByBand:** `{"<40":75,"40-69":826,"70+":2830}`
- **wrestlerYearsByBand:** `{"<40":178.6346153846154,"40-69":2800.6346153846152,"70+":34489.057692307695}`

## Benchmark

160 runs on 4 worker threads in 119 s wall time; median 2.80 s per 30-year world per worker, summary mode (Intel(R) Xeon(R) Processor @ 2.10GHz, 4 cores, Node v22.23.5). Target: 1–2 s per 30-year world (brief §7).

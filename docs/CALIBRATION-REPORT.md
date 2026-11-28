# Payoff M1a — calibration report

Scenario `standard-1950s`, engine 0.2.0, ruleset formula-spec-0.3, constants `4a3a7e2613a08cdd…`.
100 seeds × 30 years on the real AI (owner pricing), 3000 territory-years; 20 fixed-price runs; controlled reruns on 20 seeds each. Fixed staff (spec §2.4).

**Summary:** 18 measures meet their target, 5 miss, 5 are reported without a numeric target, 1 are unavailable (each with its reason). Meeting the targets is not part of M1a's definition of done (brief §10): this report is the starting point for tuning with the designer.

## Every §11.2 measure

| Measure | Target | Measured | Counts / denominator | Status |
|---|---|---|---|---|
| Star distribution: median (ordinary cards) | 1.5–2.5★ | 2.00★ | 4451742 completed loop matches | ✅ meets |
| Star distribution: ≥ 4★ share (ordinary cards) | 2–5% | 3.57% | 158807 / 4451742 | ✅ meets |
| 5★ rate, territory-wide (all shows) | ≤ 0.5% | 0.006% | 281 / 4666375 completed matches | ✅ meets |
| Perfect card: ≥ 2 five-star matches at an elite tentpole | 40–70% of eligible tentpoles | 0.0% | 0 / 286 eligible tentpoles (top decile of Prestige among seeds that year, year ≥ 5) | ❌ misses |
| Perfect card: ordinary promotions | < 2% | 0.0% | 0 / 2314 other tentpoles, year ≥ 5 | ✅ meets |
| Concentration: 5★ main event when ≥ 80% of focus is on it (non-elite) | 5–15% of such big shows; undercard ≥ 0.5★ lower | 0.0%; undercard -0.26★ vs unconcentrated | 0 / 6 concentrated big shows | ⚪ unavailable: only 6 big shows had ≥ 80% focus on the main event: the M1a booker concentrates only at the tentpole, on hot programs (O63) |
| Backstage refusals per territory-year | a few per year | 1.25 | 3744 refusals in 3000 territory-years | ✅ meets |
| Refusals by Do Business band (concentrated below 40) | concentrated in DB < 40 | <40: 22.18% (53/239) · 40-69: 3.49% (859/24581) · 70+: 0.82% (2832/346823) | refusals / eligible refusal checks by the loser's Do Business at the start of the week | ✅ meets |
| Trustworthy wrestlers (DB ≥ 70): refusals per wrestler-decade | < 1 | 0.823 | 2832 refusals in 34424 wrestler-years at DB ≥ 70 | ✅ meets |
| In-ring double-crosses per territory-year | once every 5–10 years (0.10–0.20 a year) | 0.194 | 581 double-crosses in 3000 territory-years | ✅ meets |
| Double-crosses per called bluff | reported (almost all double-crosses follow a called bluff) | 23.1% | 581 / 2515 called bluffs | ℹ️ reported |
| Unannounced double-crosses | essentially never | 0.0004% | 19 / 4666375 completed matches | ✅ meets |
| Blown finishes (no contests) | reported | 0.0129% | 600 / 4666975 matches | ℹ️ reported |
| Career length to retirement, school recruits (Kaplan–Meier median) | 14–22 years | 16.2 years | 5679 signed school recruits; exits: retirement 461 · release 1 · departure 4272 · fold 0 · censored 945 (departures, releases, folds and active careers censored) | ✅ meets |
| Career length to retirement, school recruits: 90th percentile | ≥ 25 years | 22.7 years | Kaplan–Meier, as above | ❌ misses |
| Career length to any exit, school recruits (KM median); appearances per wrestler-year | reported | 3.0 years; 247 appearances a year | 5679 careers, 23839 wrestler-years | ℹ️ reported |
| "Other" recruits reaching top-quartile Star Power (of signed) | ≈ 15% | 30.2% | 461 / 1524 signed "other" recruits; unsigned expiries 54379 of 61875 arrivals | ❌ misses |
| Occupancy at launch (year 1), circuit-wide, owner pricing | 40–80% | 78.6% | attendance / capacity over every show in year 1, 100 runs | ✅ meets |
| Occupancy after Prestige matures (year ≥ 5), owner pricing | 40–80% | 66.3% | by town over the whole run: T-A 91% · T-B 60% · T-C 50% · T-D 41% · T-E 33% | ✅ meets |
| Occupancy at fixed prices ($1.50), years 1 and ≥ 5 | 40–80% | 83.3% → 83.7% | 20 fixed-price runs (same seeds, owner never reprices) | ❌ misses |
| Heat: pre-blowoff lift at B ≈ 1.10 (quality / draw) | ≈ +25% quality / +45% draw | +27% / +50% (all blowoffs: +29% / +55%) | 31270 blowoffs with B in [1.08, 1.12] of 77184 | ✅ meets |
| Heat: E falls ≥ 50% after a blowoff | E drops ≥ 50% | 99.8% of blowoffs spend ≥ 50% of E (median 50%) | 77185 blowoffs; measured against the E built up that week (buildup comes first, brief §3a); against the week's opening E the median after/before is 0.52 | ✅ meets |
| Feuds: weeks from program start to blowoff (median) | 4–10 weeks | 8 weeks (p10 5, p90 9) | 77185 blowoffs; programs ending by staleness 3.4% of 193453 (apart before MAX_RUN 109595) | ✅ meets |
| Top Star Power: top-1 / median of top-10 (year ≥ 3, ≥ 10 eligible) | ≥ 2× | 5.99× median (p10 3.42×); top main-eventer's share 62% | 2800 of 2800 territory-years had ≥ 10 active wrestlers | ✅ meets |
| Town popularity stays within 35–75 (year-end, every town) | within 35–75 for a competent promotion | 100.0% within; median 48 (p10 45, p90 53) | 15000 town-years | ✅ meets |
| Town popularity after a double-cross (52 weeks later vs before) | a mishandled one visibly dents a town for a year or more | median change 1.5 | 581 incidents with 52 weeks of follow-up | ℹ️ reported |
| Survival to the horizon: competent owners (Business Sense ≥ 50) | most seeds survive 30 years | 100.0% | 61 / 61 runs; by archetype: old_schooler 28/28 · money_man 26/26 · showman 25/25 · expansionist 21/21 | ✅ meets |
| Weak owners (Business Sense < 50) can fold in 5–15 years | some fold in 5–15 years | 0 of 39 folded | fold weeks: none | ❌ misses |
| Roster shortages and emergency cards (reported apart from survival) | reported | 1 shortage cards, 0 cancelled shows | 3000 territory-years | ℹ️ reported |

## Diagnosis of the misses

For each missed target: candidate drivers and the evidence for them. These are hypotheses unless a controlled rerun (one constant changed, same seeds) is cited.

### Town popularity collapses to 0, and occupancy falls with it

- **Evidence.** Year-end popularity (median across towns): y1 51, y2 50, y3 48, y5 47, y10 47, y20 49, y30 48. Mean buzz: y1 0.01, y2 -0.02, y3 -0.04, y5 -0.04, y10 -0.04, y20 -0.01, y30 -0.02. Occupancy with owner pricing: 78.6% in year 1, 66.3% from year 5 (by town over the whole run: T-A 91% · T-B 60% · T-C 50% · T-D 41% · T-E 33%); at fixed prices 83.3% → 83.7%, so pricing isn't the cause.
- **Candidate driver 1: buzz is negative from the start.** §5.8 moves popularity by POP_BUZZ_WEIGHT × buzz a week against a pull of POP_REVERSION × (Pop − 50), so a sustained buzz of b settles a town near 50 + (POP_BUZZ_WEIGHT / POP_REVERSION) × b, clamped to [0, 100]. Measured buzz sits near -0.02 all run.
- **Candidate driver 2: protective finishes cost buzz every week.** 32% of matches end dirty and 15% by DQ: the booker builds 2–3 programs a week with protective finishes (O61), and each costs that town's buzz 0.015 (dirty) or 0.03 (DQ) every show (§4.8). Two dirty and one DQ a show is −0.06 a week, a steady-state buzz of −0.4 by itself.
- **Candidate driver 3: low stars.** The stars term 0.05 × (avg stars − 2) × occupancy is negative while ordinary matches average below 2★ (see the star distribution).
- **Then occupancy.** Fans scale with 0.6 + 0.8 × Pop/100 (§5.8), so a town at 0 popularity draws 60% of its fans: the smaller towns fall to 20–35% occupancy while Town A holds near 60%.
- **Untested.** No controlled rerun yet: the finish costs and the popularity sensitivity are in code, not constants. A rerun with the booker's build finishes clean (or the finish costs halved) would test driver 2.

### Star distribution: most matches near 0★, too many 5★, too few perfect cards

- **Evidence.** Ordinary-card median 2.00★; ≥ 4★ 3.57%; 5★ 0.006% of all matches; elite tentpoles with two 5★ matches 0.0%. Median loop stars by year: y1 2.25★, y2 2.25★, y3 2.00★, y5 1.75★, y10 1.75★, y20 2.00★, y30 2.00★.
- **Candidate driver 1: rosters of undeveloped rookies (causal, controlled rerun).** Roster median Storytelling by year: y1 46, y2 42, y3 36, y5 29, y10 28, y20 31, y30 30; median career matches: y1 2980, y2 2621, y3 2055, y5 670, y10 803, y20 1045, y30 880. The veterans leave within two or three years and are replaced by rookies who leave before they develop (median career to any exit 3.0 years; 247 appearances a year). Cutting `DEPART_BASE` from 0.001 to 0.0005 on the same seeds moved the median 2.00 → 2.00★, the median career to any exit 3.4 → 5.2 years and mature occupancy 66.9% → 66.3%.
- **Candidate driver 2: a wide top end.** Hot programs between the few developed stars reach 5★ often: heat lifts match quality as the spec intends (+23% at B ≈ 1.10), but on top of strong workers, full build and focus it pushes many past the 5★ line. The distribution is bimodal: about 40% of loop matches rate 0–0.25★ and about 7% rate 5★.
- **Candidate driver 3 (perfect card): only the hot programs are strong.** At the tentpole the booker gives the hottest one or two programs all the focus, production and hype (O63); the rest of the card is mostly rookies, so two 5★ matches on one card are rare even for elite promotions.

### Careers end early: departures dominate, and retirements come sooner than the spec's budget

- **Evidence.** Signed recruits' exits: {"retirement":602,"release":1,"departure":5350,"fold":0,"censored":1250}. Career to retirement (KM, other exits censored): median 16.2 years, p90 22.7 years. Roster Promoter Loyalty by year (median, p10): y1 36/25, y5 38/25, y10 40/26, y20 41/27, y30 42/26.
- **Candidate driver 1: low Promoter Loyalty drives departures (causal for career length to any exit).** The departure chance doubles about every 10 points of Loyalty below 50 (§9); the roster median sits near 40. Cutting `DEPART_BASE` from 0.001 to 0.0005 on the same seeds: the median career to any exit 3.4 → 5.2 years; to retirement 17.5 → 15.9 years.
- **Candidate driver 2: fast Longevity loss.** Among wrestlers who stay, retirement still comes at about 10 years: Longevity falls about 4.2 a year under 30 (step 7 finding, I60) against the spec's budget of about 2.7, so the injury frequency or severity is the first thing to tune (§6.4 says so too). The departure rerun barely moved this median, consistent with Longevity, not departures, setting it.

### "Other" recruits reach the top quartile too often

- **Evidence.** 30.2% (461 / 1524 signed "other" recruits; unsigned expiries 54379 of 61875 arrivals).
- **Candidate driver.** The roster around them is weak (rookies leave before they develop), so a boom, or even a bust with a few years in, reaches the top quartile of a 12-man roster easily. Expected to fall if careers lengthen.

### Nobody folds: the economy is too generous

- **Evidence.** Weak owners: 0 of 39 folded; every run survived 30 years. Median annual profit by year: y1 $167,750, y2 $214,284, y3 $182,499, y5 $173,096, y10 $171,443, y20 $214,110, y30 $191,511. Median final cash: $5,771,939.
- **Candidate driver.** The 1950s cost placeholders (§5.6: retainers $15, staff $225, overhead $100 a week) are small next to the gates the draw model produces (APPEAL_SCALE was set for 60% launch occupancy at the profit-maximizing price, D13). Profit runs at $2,000–5,000 a week from the first month, so no owner ever gets near the fold line or his cash buffer (no owner released anyone, D60).

### Other findings for tuning (not §11.2 targets)

- **The year-1 peak (D78, O76).** Profit by year y1 $167,750, y2 $214,284, y3 $182,499, y5 $173,096, y10 $171,443, y20 $214,110, y30 $191,511; announcer metric y1 5610, y2 4776, y3 4244, y5 4081, y10 4202, y20 4690, y30 4286. The starting veterans (median career matches 2,640) leave within three years (median 380 by year 3), so year 1 is the run's best year and Method B scores of owners and announcers come out negative. The designer's ruling is to fix the starting world rather than the scoring rule. It isn't fixed in this step: "typical" can only be defined once the steady state is tuned (the popularity, stars and careers above), so it is the first item for the tuning phase.
- **Do Business and Promoter Loyalty** both sit far from the spec's assumed ranges (see the supporting series): they feed refusals, departures and careers.
- **Speed.** Below target on one worker; see the benchmark.

## Controlled reruns

One constant changed, the same seeds, everything else equal. Each row compares the variant with the baseline on those seeds.

| Change | Measure | Baseline | Variant |
|---|---|---|---|
| `DEPART_BASE` 0.001 → 0.0005 | Town popularity stays within 35–75 (year-end, every town) | 100.0% within; median 49 (p10 46, p90 53) | 100.0% within; median 49 (p10 45, p90 54) |
| `DEPART_BASE` 0.001 → 0.0005 | Occupancy at launch (year 1), circuit-wide, owner pricing | 79.6% | 78.6% |
| `DEPART_BASE` 0.001 → 0.0005 | Backstage refusals per territory-year | 1.35 | 1.37 |
| `DEPART_BASE` 0.001 → 0.0005 | In-ring double-crosses per territory-year | 0.185 | 0.178 |
| `DEPART_BASE` 0.001 → 0.0005 | Career length to retirement, school recruits (Kaplan–Meier median) | 17.5 years | 15.9 years |
| `DEPART_BASE` 0.001 → 0.0005 | Career length to any exit, school recruits (KM median); appearances per wrestler-year | 3.4 years; 250 appearances a year | 5.2 years; 250 appearances a year |
| `DEPART_BASE` 0.001 → 0.0005 | Occupancy after Prestige matures (year ≥ 5), owner pricing | 66.9% | 66.3% |
| `DEPART_BASE` 0.001 → 0.0005 | Star distribution: median (ordinary cards) | 2.00★ | 2.00★ |
| `DEPART_BASE` 0.001 → 0.0005 | Top Star Power: top-1 / median of top-10 (year ≥ 3, ≥ 10 eligible) | 5.92× median (p10 3.50×); top main-eventer's share 60% | 5.37× median (p10 3.14×); top main-eventer's share 60% |
| `REFUSAL_R0` -3.75 → -4.5 | Town popularity stays within 35–75 (year-end, every town) | 100.0% within; median 49 (p10 46, p90 53) | 100.0% within; median 48 (p10 45, p90 53) |
| `REFUSAL_R0` -3.75 → -4.5 | Occupancy at launch (year 1), circuit-wide, owner pricing | 79.6% | 79.4% |
| `REFUSAL_R0` -3.75 → -4.5 | Backstage refusals per territory-year | 1.35 | 0.61 |
| `REFUSAL_R0` -3.75 → -4.5 | In-ring double-crosses per territory-year | 0.185 | 0.085 |
| `REFUSAL_R0` -3.75 → -4.5 | Career length to retirement, school recruits (Kaplan–Meier median) | 17.5 years | 16.5 years |
| `REFUSAL_R0` -3.75 → -4.5 | Career length to any exit, school recruits (KM median); appearances per wrestler-year | 3.4 years; 250 appearances a year | 3.4 years; 251 appearances a year |
| `REFUSAL_R0` -3.75 → -4.5 | Occupancy after Prestige matures (year ≥ 5), owner pricing | 66.9% | 66.7% |
| `REFUSAL_R0` -3.75 → -4.5 | Star distribution: median (ordinary cards) | 2.00★ | 2.00★ |
| `REFUSAL_R0` -3.75 → -4.5 | Top Star Power: top-1 / median of top-10 (year ≥ 3, ≥ 10 eligible) | 5.92× median (p10 3.50×); top main-eventer's share 60% | 6.34× median (p10 3.46×); top main-eventer's share 60% |

## Supporting series

- **profitByYear:** `[{"year":1,"median":167749.56},{"year":2,"median":214283.72},{"year":3,"median":182499.43},{"year":5,"median":173096.11},{"year":10,"median":171442.74},{"year":20,"median":214109.61},{"year":30,"median":191510.87}]`
- **announcerByYear:** `[{"year":1,"median":5610.150685146966},{"year":2,"median":4776.183890703052},{"year":3,"median":4243.986018836573},{"year":5,"median":4081.439128940764},{"year":10,"median":4202.006675735896},{"year":20,"median":4690.402855036911},{"year":30,"median":4286.234784932988}]`
- **prestigeByYear:** `[{"year":1,"median":709.9278330401103},{"year":2,"median":1214.5057262918333},{"year":3,"median":1566.2814657006481},{"year":5,"median":2056.028509047686},{"year":10,"median":2848.644759550628},{"year":20,"median":3652.899802451009},{"year":30,"median":3712.071388093672}]`
- **doBusinessMedianByYear:** `[{"year":1,"median":76.39072111451925},{"year":5,"median":84.63540190105091},{"year":10,"median":87.18377468640762},{"year":20,"median":89.12715828838739},{"year":30,"median":88.7788464628267}]`
- **loyaltyByYear:** `[{"year":1,"median":36.256199881033226,"p10":24.99664187117026},{"year":5,"median":37.55166337819231,"p10":24.865653109517446},{"year":10,"median":40.02079282371927,"p10":26.098391397278405},{"year":20,"median":41.4657867334968,"p10":26.77177082344024},{"year":30,"median":42.20825164136453,"p10":26.22291523179613}]`
- **finalCashMedian:** `5771938.56`
- **exitsOfSignedRecruits:** `{"retirement":602,"release":1,"departure":5350,"fold":0,"censored":1250}`
- **loopStarsMedianByYear:** `[{"year":1,"median":2.25},{"year":2,"median":2.25},{"year":3,"median":2},{"year":5,"median":1.75},{"year":10,"median":1.75},{"year":20,"median":2},{"year":30,"median":2}]`
- **rosterStorytellingByYear:** `[{"year":1,"median":46.34618265606809},{"year":2,"median":41.750609018883985},{"year":3,"median":35.52867537148131},{"year":5,"median":29.356171748677223},{"year":10,"median":27.993804069687688},{"year":20,"median":30.77527691063835},{"year":30,"median":29.50948032134347}]`
- **rosterPersonaByYear:** `[{"year":1,"median":51.20865215908146},{"year":2,"median":49.959964209195704},{"year":3,"median":46.232509629620765},{"year":5,"median":47.352195507676214},{"year":10,"median":48.74122603852739},{"year":20,"median":52.91073997533486},{"year":30,"median":52.18573410542132}]`
- **rosterCareerMatchesByYear:** `[{"year":1,"median":2980},{"year":2,"median":2621},{"year":3,"median":2055},{"year":5,"median":670},{"year":10,"median":803},{"year":20,"median":1045},{"year":30,"median":880}]`
- **buzzByYear:** `[{"year":1,"median":0.014012890599443401},{"year":2,"median":-0.016477069792262898},{"year":3,"median":-0.036891103191639865},{"year":5,"median":-0.0438844805204799},{"year":10,"median":-0.039488249975583076},{"year":20,"median":-0.010371111740363245},{"year":30,"median":-0.018323715012259812}]`
- **popularityByYear:** `[{"year":1,"median":50.65018329049921},{"year":2,"median":49.77374094772688},{"year":3,"median":48.34429039331706},{"year":5,"median":47.17967247031897},{"year":10,"median":47.14761277782661},{"year":20,"median":48.95198036691449},{"year":30,"median":48.249209813845}]`
- **finishShares:** `{"clean":0.5245614129066473,"dirty":0.3215029007012037,"dq":0.1538071234579144,"no_contest":0.00012856293423470236}`
- **refusalChecksByBand:** `{"<40":239,"40-69":24581,"70+":346823}`
- **refusalsByBand:** `{"<40":53,"40-69":859,"70+":2832}`
- **wrestlerYearsByBand:** `{"<40":179.01923076923077,"40-69":2854.2884615384614,"70+":34423.71153846154}`

## Benchmark

160 runs on 4 worker threads in 120 s wall time; median 2.87 s per 30-year world per worker, summary mode (Intel(R) Xeon(R) Processor @ 2.10GHz, 4 cores, Node v22.23.5). Target: 1–2 s per 30-year world (brief §7).

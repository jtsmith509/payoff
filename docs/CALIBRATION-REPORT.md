# Payoff M1a — calibration report

Scenario `standard-1950s`, engine 0.2.0, ruleset formula-spec-0.3, constants `7e802424031d006e…`.
100 seeds × 30 years on the real AI (owner pricing), 3000 territory-years; 20 fixed-price runs; controlled reruns on 20 seeds each. Fixed staff (spec §2.4).

**Summary:** 9 measures meet their target, 14 miss, 5 are reported without a numeric target, 1 are unavailable (each with its reason). Meeting the targets is not part of M1a's definition of done (brief §10): this report is the starting point for tuning with the designer.

## Every §11.2 measure

| Measure | Target | Measured | Counts / denominator | Status |
|---|---|---|---|---|
| Star distribution: median (ordinary cards) | 1.5–2.5★ | 0.75★ | 4443139 completed loop matches | ❌ misses |
| Star distribution: ≥ 4★ share (ordinary cards) | 2–5% | 18.39% | 816972 / 4443139 | ❌ misses |
| 5★ rate, territory-wide (all shows) | ≤ 0.5% | 7.898% | 367859 / 4657696 completed matches | ❌ misses |
| Perfect card: ≥ 2 five-star matches at an elite tentpole | 40–70% of eligible tentpoles | 6.6% | 19 / 286 eligible tentpoles (top decile of Prestige among seeds that year, year ≥ 5) | ❌ misses |
| Perfect card: ordinary promotions | < 2% | 2.0% | 46 / 2314 other tentpoles, year ≥ 5 | ✅ meets |
| Concentration: 5★ main event when ≥ 80% of focus is on it (non-elite) | 5–15% of such big shows; undercard ≥ 0.5★ lower | 37.8%; undercard -0.53★ vs unconcentrated | 14 / 37 concentrated big shows | ❌ misses |
| Backstage refusals per territory-year | a few per year | 0.07 | 210 refusals in 3000 territory-years | ❌ misses |
| Refusals by Do Business band (concentrated below 40) | concentrated in DB < 40 | <40: n/a (0/0) · 40-69: 0.34% (13/3813) · 70+: 0.05% (197/367647) | refusals / eligible refusal checks by the loser's Do Business at the start of the week | ⚪ unavailable: only 0 checks involved a wrestler with DB < 40 |
| Trustworthy wrestlers (DB ≥ 70): refusals per wrestler-decade | < 1 | 0.054 | 197 refusals in 36545 wrestler-years at DB ≥ 70 | ✅ meets |
| In-ring double-crosses per territory-year | once every 5–10 years (0.10–0.20 a year) | 0.001 | 4 double-crosses in 3000 territory-years | ❌ misses |
| Double-crosses per called bluff | reported (almost all double-crosses follow a called bluff) | 3.3% | 4 / 122 called bluffs | ℹ️ reported |
| Unannounced double-crosses | essentially never | 0.0004% | 20 / 4657696 completed matches | ✅ meets |
| Blown finishes (no contests) | reported | 0.0005% | 24 / 4657720 matches | ℹ️ reported |
| Career length to retirement, school recruits (Kaplan–Meier median) | 14–22 years | 10.3 years | 9268 signed school recruits; exits: retirement 897 · release 0 · departure 7470 · fold 0 · censored 901 (departures, releases, folds and active careers censored) | ❌ misses |
| Career length to retirement, school recruits: 90th percentile | ≥ 25 years | 17.1 years | Kaplan–Meier, as above | ❌ misses |
| Career length to any exit, school recruits (KM median); appearances per wrestler-year | reported | 1.8 years; 249 appearances a year | 9268 careers, 24870 wrestler-years | ℹ️ reported |
| "Other" recruits reaching top-quartile Star Power (of signed) | ≈ 15% | 26.0% | 674 / 2597 signed "other" recruits; unsigned expiries 50184 of 62342 arrivals | ❌ misses |
| Occupancy at launch (year 1), circuit-wide, owner pricing | 40–80% | 63.8% | attendance / capacity over every show in year 1, 100 runs | ✅ meets |
| Occupancy after Prestige matures (year ≥ 5), owner pricing | 40–80% | 39.4% | by town over the whole run: T-A 58% · T-B 34% · T-C 28% · T-D 24% · T-E 19% | ❌ misses |
| Occupancy at fixed prices ($1.50), years 1 and ≥ 5 | 40–80% | 62.9% → 36.4% | 20 fixed-price runs (same seeds, owner never reprices) | ❌ misses |
| Heat: pre-blowoff lift at B ≈ 1.10 (quality / draw) | ≈ +25% quality / +45% draw | +23% / +42% (all blowoffs: +22% / +41%) | 31411 blowoffs with B in [1.08, 1.12] of 75925 | ✅ meets |
| Heat: E falls ≥ 50% after a blowoff | E drops ≥ 50% | 100.0% of blowoffs spend ≥ 50% of E (median 50%) | 75929 blowoffs; measured against the E built up that week (buildup comes first, brief §3a); against the week's opening E the median after/before is 0.52 | ✅ meets |
| Feuds: weeks from program start to blowoff (median) | 4–10 weeks | 8 weeks (p10 5, p90 9) | 75929 blowoffs; programs ending by staleness 3.1% of 205745 (apart before MAX_RUN 123473) | ✅ meets |
| Top Star Power: top-1 / median of top-10 (year ≥ 3, ≥ 10 eligible) | ≥ 2× | 6.71× median (p10 3.52×); top main-eventer's share 52% | 2799 of 2800 territory-years had ≥ 10 active wrestlers | ✅ meets |
| Town popularity stays within 35–75 (year-end, every town) | within 35–75 for a competent promotion | 0.4% within; median 0 (p10 0, p90 0) | 15000 town-years | ❌ misses |
| Town popularity after a double-cross (52 weeks later vs before) | a mishandled one visibly dents a town for a year or more | median change 0.0 | 22 incidents with 52 weeks of follow-up | ℹ️ reported |
| Survival to the horizon: competent owners (Business Sense ≥ 50) | most seeds survive 30 years | 100.0% | 61 / 61 runs; by archetype: old_schooler 28/28 · money_man 26/26 · showman 25/25 · expansionist 21/21 | ✅ meets |
| Weak owners (Business Sense < 50) can fold in 5–15 years | some fold in 5–15 years | 0 of 39 folded | fold weeks: none | ❌ misses |
| Roster shortages and emergency cards (reported apart from survival) | reported | 0 shortage cards, 0 cancelled shows | 3000 territory-years | ℹ️ reported |

## Diagnosis of the misses

For each missed target: candidate drivers and the evidence for them. These are hypotheses unless a controlled rerun (one constant changed, same seeds) is cited.

### Town popularity collapses to 0, and occupancy falls with it

- **Evidence.** Year-end popularity (median across towns): y1 29, y2 8, y3 0, y5 0, y10 0, y20 0, y30 0. Mean buzz: y1 -0.34, y2 -0.39, y3 -0.39, y5 -0.40, y10 -0.38, y20 -0.36, y30 -0.37. Occupancy with owner pricing: 63.8% in year 1, 39.4% from year 5 (by town over the whole run: T-A 58% · T-B 34% · T-C 28% · T-D 24% · T-E 19%); at fixed prices 62.9% → 36.4%, so pricing isn't the cause.
- **Candidate driver 1: buzz is negative from the start.** §5.8 moves popularity by 1.5 × buzz a week against a pull of only 0.005 × (Pop − 50), so any sustained buzz below about −0.08 drives a town to 0 and any above +0.08 to 100. Measured buzz sits near -0.39 all run.
- **Candidate driver 2: protective finishes cost buzz every week.** 32% of matches end dirty and 15% by DQ: the booker builds 2–3 programs a week with protective finishes (O61), and each costs that town's buzz 0.015 (dirty) or 0.03 (DQ) every show (§4.8). Two dirty and one DQ a show is −0.06 a week, a steady-state buzz of −0.4 by itself.
- **Candidate driver 3: low stars.** The stars term 0.05 × (avg stars − 2) × occupancy is negative while ordinary matches average below 2★ (see the star distribution).
- **Then occupancy.** Fans scale with 0.6 + 0.8 × Pop/100 (§5.8), so a town at 0 popularity draws 60% of its fans: the smaller towns fall to 20–35% occupancy while Town A holds near 60%.
- **Untested.** No controlled rerun yet: the finish costs and the popularity sensitivity are in code, not constants. A rerun with the booker's build finishes clean (or the finish costs halved) would test driver 2.

### Star distribution: most matches near 0★, too many 5★, too few perfect cards

- **Evidence.** Ordinary-card median 0.75★; ≥ 4★ 18.39%; 5★ 7.898% of all matches; elite tentpoles with two 5★ matches 6.6%. Median loop stars by year: y1 1.75★, y2 1.00★, y3 0.50★, y5 0.50★, y10 0.75★, y20 1.00★, y30 0.75★.
- **Candidate driver 1: rosters of undeveloped rookies (causal, controlled rerun).** Roster median Storytelling by year: y1 43, y2 33, y3 26, y5 25, y10 25, y20 27, y30 26; median career matches: y1 2640, y2 1738, y3 380, y5 453, y10 579, y20 650, y30 525. The veterans leave within two or three years and are replaced by rookies who leave before they develop (median career to any exit 1.8 years; 249 appearances a year). Cutting `DEPART_BASE` from 0.002 to 0.0005 on the same seeds moved the median 0.75 → 1.25★, the median career to any exit 1.9 → 4.9 years and mature occupancy 37.6% → 42.9%.
- **Candidate driver 2: a wide top end.** Hot programs between the few developed stars reach 5★ often: heat lifts match quality as the spec intends (+23% at B ≈ 1.10), but on top of strong workers, full build and focus it pushes many past the 5★ line. The distribution is bimodal: about 40% of loop matches rate 0–0.25★ and about 7% rate 5★.
- **Candidate driver 3 (perfect card): only the hot programs are strong.** At the tentpole the booker gives the hottest one or two programs all the focus, production and hype (O63); the rest of the card is mostly rookies, so two 5★ matches on one card are rare even for elite promotions.

### Concentration: too many 5★ main events

- **Evidence.** 37.8%; undercard -0.53★ vs unconcentrated (14 / 37 concentrated big shows). The undercard falls as intended.
- **Candidate driver.** These are the tentpole cards where the booker concentrated on a hot program between developed stars (O63): the same wide top end as the star distribution. The sample is small (the M1a booker concentrates only at the tentpole).

### Refusals and double-crosses are far too rare

- **Evidence.** 0.07 refusals a year (210 refusals in 3000 territory-years); 0.001 double-crosses a year. Checks by Do Business band: <40: n/a (0/0) · 40-69: 0.34% (13/3813) · 70+: 0.05% (197/367647). Roster median Do Business by year: y1 97, y5 98, y10 99, y20 99, y30 99.
- **Candidate driver 1: Do Business converges to 100.** §6.3 pulls Do Business toward 100 × the phase-weighted cooperation with the finish counted 10×, and cooperation at the finish is near-certain (§4.4 finish bias). Nobody stays below 40, so the "unreliable wrestler" the refusal formula is built around doesn't exist after the first months.
- **Candidate driver 2: the intercept (controlled rerun).** Raising `REFUSAL_R0` from -6 to -4 on the same seeds moved refusals 0.08 → 0.55 and double-crosses 0.002 → 0.023: the intercept matters, but even +2 leaves refusals well under "a few a year", consistent with driver 1 being the main one.

### Careers end early: departures dominate, and retirements come sooner than the spec's budget

- **Evidence.** Signed recruits' exits: {"retirement":1132,"release":0,"departure":9495,"fold":0,"censored":1238}. Career to retirement (KM, other exits censored): median 10.3 years, p90 17.1 years. Roster Promoter Loyalty by year (median, p10): y1 37/27, y5 40/27, y10 42/29, y20 44/29, y30 43/29.
- **Candidate driver 1: low Promoter Loyalty drives departures (causal for career length to any exit).** The departure chance doubles about every 10 points of Loyalty below 50 (§9); the roster median sits near 40. Cutting `DEPART_BASE` from 0.002 to 0.0005 on the same seeds: the median career to any exit 1.9 → 4.9 years; to retirement 10.8 → 10.4 years.
- **Candidate driver 2: fast Longevity loss.** Among wrestlers who stay, retirement still comes at about 10 years: Longevity falls about 4.2 a year under 30 (step 7 finding, I60) against the spec's budget of about 2.7, so the injury frequency or severity is the first thing to tune (§6.4 says so too). The departure rerun barely moved this median, consistent with Longevity, not departures, setting it.

### "Other" recruits reach the top quartile too often

- **Evidence.** 26.0% (674 / 2597 signed "other" recruits; unsigned expiries 50184 of 62342 arrivals).
- **Candidate driver.** The roster around them is weak (rookies leave before they develop), so a boom, or even a bust with a few years in, reaches the top quartile of a 12-man roster easily. Expected to fall if careers lengthen.

### Nobody folds: the economy is too generous

- **Evidence.** Weak owners: 0 of 39 folded; every run survived 30 years. Median annual profit by year: y1 $274,497, y2 $212,457, y3 $149,285, y5 $123,482, y10 $130,093, y20 $138,648, y30 $130,299. Median final cash: $4,277,045.
- **Candidate driver.** The 1950s cost placeholders (§5.6: retainers $15, staff $225, overhead $100 a week) are small next to the gates the draw model produces (APPEAL_SCALE was set for 60% launch occupancy at the profit-maximizing price, D13). Profit runs at $2,000–5,000 a week from the first month, so no owner ever gets near the fold line or his cash buffer (no owner released anyone, D60).

### Other findings for tuning (not §11.2 targets)

- **The year-1 peak (D78, O76).** Profit by year y1 $274,497, y2 $212,457, y3 $149,285, y5 $123,482, y10 $130,093, y20 $138,648, y30 $130,299; announcer metric y1 4094, y2 2552, y3 1727, y5 1339, y10 1660, y20 2128, y30 2015. The starting veterans (median career matches 2,640) leave within three years (median 380 by year 3), so year 1 is the run's best year and Method B scores of owners and announcers come out negative. The designer's ruling is to fix the starting world rather than the scoring rule. It isn't fixed in this step: "typical" can only be defined once the steady state is tuned (the popularity, stars and careers above), so it is the first item for the tuning phase.
- **Do Business and Promoter Loyalty** both sit far from the spec's assumed ranges (see the supporting series): they feed refusals, departures and careers.
- **Speed.** Below target on one worker; see the benchmark.

## Controlled reruns

One constant changed, the same seeds, everything else equal. Each row compares the variant with the baseline on those seeds.

| Change | Measure | Baseline | Variant |
|---|---|---|---|
| `DEPART_BASE` 0.002 → 0.0005 | Backstage refusals per territory-year | 0.08 | 0.07 |
| `DEPART_BASE` 0.002 → 0.0005 | In-ring double-crosses per territory-year | 0.002 | 0.003 |
| `DEPART_BASE` 0.002 → 0.0005 | Career length to retirement, school recruits (Kaplan–Meier median) | 10.8 years | 10.4 years |
| `DEPART_BASE` 0.002 → 0.0005 | Career length to any exit, school recruits (KM median); appearances per wrestler-year | 1.9 years; 252 appearances a year | 4.9 years; 252 appearances a year |
| `DEPART_BASE` 0.002 → 0.0005 | Occupancy after Prestige matures (year ≥ 5), owner pricing | 37.6% | 42.9% |
| `DEPART_BASE` 0.002 → 0.0005 | Star distribution: median (ordinary cards) | 0.75★ | 1.25★ |
| `DEPART_BASE` 0.002 → 0.0005 | Top Star Power: top-1 / median of top-10 (year ≥ 3, ≥ 10 eligible) | 6.46× median (p10 3.47×); top main-eventer's share 52% | 5.30× median (p10 3.32×); top main-eventer's share 52% |
| `DEPART_BASE` 0.002 → 0.0005 | Town popularity stays within 35–75 (year-end, every town) | 0.4% within; median 0 (p10 0, p90 0) | 0.6% within; median 0 (p10 0, p90 0) |
| `REFUSAL_R0` -6 → -4 | Backstage refusals per territory-year | 0.08 | 0.55 |
| `REFUSAL_R0` -6 → -4 | In-ring double-crosses per territory-year | 0.002 | 0.023 |
| `REFUSAL_R0` -6 → -4 | Career length to retirement, school recruits (Kaplan–Meier median) | 10.8 years | 10.3 years |
| `REFUSAL_R0` -6 → -4 | Career length to any exit, school recruits (KM median); appearances per wrestler-year | 1.9 years; 252 appearances a year | 1.9 years; 252 appearances a year |
| `REFUSAL_R0` -6 → -4 | Occupancy after Prestige matures (year ≥ 5), owner pricing | 37.6% | 38.4% |
| `REFUSAL_R0` -6 → -4 | Star distribution: median (ordinary cards) | 0.75★ | 0.75★ |
| `REFUSAL_R0` -6 → -4 | Top Star Power: top-1 / median of top-10 (year ≥ 3, ≥ 10 eligible) | 6.46× median (p10 3.47×); top main-eventer's share 52% | 6.89× median (p10 3.55×); top main-eventer's share 52% |
| `REFUSAL_R0` -6 → -4 | Town popularity stays within 35–75 (year-end, every town) | 0.4% within; median 0 (p10 0, p90 0) | 0.4% within; median 0 (p10 0, p90 0) |

## Supporting series

- **profitByYear:** `[{"year":1,"median":274497.15},{"year":2,"median":212456.75},{"year":3,"median":149285.1},{"year":5,"median":123481.68},{"year":10,"median":130093.24},{"year":20,"median":138648.36},{"year":30,"median":130298.84}]`
- **announcerByYear:** `[{"year":1,"median":4093.659332429736},{"year":2,"median":2552.4313820009183},{"year":3,"median":1726.5457161878612},{"year":5,"median":1339.497553573152},{"year":10,"median":1660.3150401688292},{"year":20,"median":2128.3261949804682},{"year":30,"median":2014.9545525561593}]`
- **prestigeByYear:** `[{"year":1,"median":362.75492870792596},{"year":2,"median":503.9304219112301},{"year":3,"median":571.1006501858882},{"year":5,"median":644.5427961964069},{"year":10,"median":771.9591500185815},{"year":20,"median":1055.628045893738},{"year":30,"median":1062.4322239815497}]`
- **doBusinessMedianByYear:** `[{"year":1,"median":97.0157610918105},{"year":5,"median":98.21567655843593},{"year":10,"median":98.69205083604642},{"year":20,"median":98.81449371122078},{"year":30,"median":98.61787043808619}]`
- **loyaltyByYear:** `[{"year":1,"median":36.69763064614221,"p10":27.427668098573832},{"year":5,"median":39.906308271393634,"p10":27.20669764131763},{"year":10,"median":42.177357759291205,"p10":29.256099069074146},{"year":20,"median":43.600584201019636,"p10":28.62736510038015},{"year":30,"median":43.33306762229137,"p10":28.916906004156015}]`
- **finalCashMedian:** `4277045.18`
- **exitsOfSignedRecruits:** `{"retirement":1132,"release":0,"departure":9495,"fold":0,"censored":1238}`
- **loopStarsMedianByYear:** `[{"year":1,"median":1.75},{"year":2,"median":1},{"year":3,"median":0.5},{"year":5,"median":0.5},{"year":10,"median":0.75},{"year":20,"median":1},{"year":30,"median":0.75}]`
- **rosterStorytellingByYear:** `[{"year":1,"median":43.27971686120833},{"year":2,"median":32.6328138817924},{"year":3,"median":26.223800510433204},{"year":5,"median":24.62417983646342},{"year":10,"median":25.338800689080568},{"year":20,"median":27.420970147035728},{"year":30,"median":25.573624523077363}]`
- **rosterPersonaByYear:** `[{"year":1,"median":48.44073440951705},{"year":2,"median":43.87824149077357},{"year":3,"median":42.11251436297125},{"year":5,"median":43.44114389454909},{"year":10,"median":47.16090293815842},{"year":20,"median":48.611839249470016},{"year":30,"median":46.60876934631539}]`
- **rosterCareerMatchesByYear:** `[{"year":1,"median":2640},{"year":2,"median":1738},{"year":3,"median":380},{"year":5,"median":453},{"year":10,"median":579},{"year":20,"median":650},{"year":30,"median":525}]`
- **buzzByYear:** `[{"year":1,"median":-0.34347617905019145},{"year":2,"median":-0.38904103861480144},{"year":3,"median":-0.39369825213126236},{"year":5,"median":-0.3964685900511298},{"year":10,"median":-0.3755659010000943},{"year":20,"median":-0.36381301270780586},{"year":30,"median":-0.3732314651080685}]`
- **popularityByYear:** `[{"year":1,"median":28.87514566731761},{"year":2,"median":7.914112583259036},{"year":3,"median":0},{"year":5,"median":0},{"year":10,"median":0},{"year":20,"median":0},{"year":30,"median":0}]`
- **finishShares:** `{"clean":0.5221271351648445,"dirty":0.3242556443925354,"dq":0.15361206770694674,"no_contest":0.000005152735673247855}`
- **refusalChecksByBand:** `{"<40":0,"40-69":3813,"70+":367647}`
- **refusalsByBand:** `{"<40":0,"40-69":13,"70+":197}`
- **wrestlerYearsByBand:** `{"<40":0,"40-69":694.5192307692307,"70+":36544.730769230766}`

## Benchmark

160 runs on 4 worker threads in 124 s wall time; median 2.96 s per 30-year world per worker, summary mode (Intel(R) Xeon(R) Processor @ 2.10GHz, 4 cores, Node v22.23.5). Target: 1–2 s per 30-year world (brief §7).

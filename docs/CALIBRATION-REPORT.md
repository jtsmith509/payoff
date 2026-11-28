# Payoff M1a — calibration report

Scenario `standard-1950s`, engine 0.2.0, ruleset formula-spec-0.3, constants `8d84a1266bd44eaa…`.
100 seeds × 30 years on the real AI (owner pricing), 3000 territory-years; 20 fixed-price runs; controlled reruns on 20 seeds each. Fixed staff (spec §2.4).

**Summary:** 12 measures meet their target, 11 miss, 5 are reported without a numeric target, 1 are unavailable (each with its reason). Meeting the targets is not part of M1a's definition of done (brief §10): this report is the starting point for tuning with the designer.

## Every §11.2 measure

| Measure | Target | Measured | Counts / denominator | Status |
|---|---|---|---|---|
| Star distribution: median (ordinary cards) | 1.5–2.5★ | 0.75★ | 4443183 completed loop matches | ❌ misses |
| Star distribution: ≥ 4★ share (ordinary cards) | 2–5% | 18.64% | 828031 / 4443183 | ❌ misses |
| 5★ rate, territory-wide (all shows) | ≤ 0.5% | 8.033% | 374143 / 4657754 completed matches | ❌ misses |
| Perfect card: ≥ 2 five-star matches at an elite tentpole | 40–70% of eligible tentpoles | 6.3% | 18 / 286 eligible tentpoles (top decile of Prestige among seeds that year, year ≥ 5) | ❌ misses |
| Perfect card: ordinary promotions | < 2% | 1.8% | 42 / 2314 other tentpoles, year ≥ 5 | ✅ meets |
| Concentration: 5★ main event when ≥ 80% of focus is on it (non-elite) | 5–15% of such big shows; undercard ≥ 0.5★ lower | 41.0%; undercard -0.56★ vs unconcentrated | 16 / 39 concentrated big shows | ❌ misses |
| Backstage refusals per territory-year | a few per year | 0.07 | 199 refusals in 3000 territory-years | ❌ misses |
| Refusals by Do Business band (concentrated below 40) | concentrated in DB < 40 | <40: n/a (0/0) · 40-69: 0.34% (11/3227) · 70+: 0.05% (188/368230) | refusals / eligible refusal checks by the loser's Do Business at the start of the week | ⚪ unavailable: only 0 checks involved a wrestler with DB < 40 |
| Trustworthy wrestlers (DB ≥ 70): refusals per wrestler-decade | < 1 | 0.051 | 188 refusals in 36628 wrestler-years at DB ≥ 70 | ✅ meets |
| In-ring double-crosses per territory-year | once every 5–10 years (0.10–0.20 a year) | 0.002 | 5 double-crosses in 3000 territory-years | ❌ misses |
| Double-crosses per called bluff | reported (almost all double-crosses follow a called bluff) | 4.4% | 5 / 113 called bluffs | ℹ️ reported |
| Unannounced double-crosses | essentially never | 0.0004% | 19 / 4657754 completed matches | ✅ meets |
| Blown finishes (no contests) | reported | 0.0005% | 24 / 4657778 matches | ℹ️ reported |
| Career length to retirement, school recruits (Kaplan–Meier median) | 14–22 years | 10.3 years | 9248 signed school recruits; exits: retirement 887 · release 0 · departure 7463 · fold 0 · censored 898 (departures, releases, folds and active careers censored) | ❌ misses |
| Career length to retirement, school recruits: 90th percentile | ≥ 25 years | 17.1 years | Kaplan–Meier, as above | ❌ misses |
| Career length to any exit, school recruits (KM median); appearances per wrestler-year | reported | 1.8 years; 249 appearances a year | 9248 careers, 24706 wrestler-years | ℹ️ reported |
| "Other" recruits reaching top-quartile Star Power (of signed) | ≈ 15% | 26.5% | 692 / 2616 signed "other" recruits; unsigned expiries 50289 of 62457 arrivals | ❌ misses |
| Occupancy at launch (year 1), circuit-wide, owner pricing | 40–80% | 74.1% | attendance / capacity over every show in year 1, 100 runs | ✅ meets |
| Occupancy after Prestige matures (year ≥ 5), owner pricing | 40–80% | 61.6% | by town over the whole run: T-A 84% · T-B 56% · T-C 47% · T-D 40% · T-E 32% | ✅ meets |
| Occupancy at fixed prices ($1.50), years 1 and ≥ 5 | 40–80% | 77.2% → 70.4% | 20 fixed-price runs (same seeds, owner never reprices) | ✅ meets |
| Heat: pre-blowoff lift at B ≈ 1.10 (quality / draw) | ≈ +25% quality / +45% draw | +23% / +41% (all blowoffs: +22% / +41%) | 31166 blowoffs with B in [1.08, 1.12] of 75871 | ✅ meets |
| Heat: E falls ≥ 50% after a blowoff | E drops ≥ 50% | 100.0% of blowoffs spend ≥ 50% of E (median 50%) | 75875 blowoffs; measured against the E built up that week (buildup comes first, brief §3a); against the week's opening E the median after/before is 0.52 | ✅ meets |
| Feuds: weeks from program start to blowoff (median) | 4–10 weeks | 8 weeks (p10 5, p90 9) | 75875 blowoffs; programs ending by staleness 3.1% of 206045 (apart before MAX_RUN 123825) | ✅ meets |
| Top Star Power: top-1 / median of top-10 (year ≥ 3, ≥ 10 eligible) | ≥ 2× | 6.46× median (p10 3.50×); top main-eventer's share 52% | 2799 of 2800 territory-years had ≥ 10 active wrestlers | ✅ meets |
| Town popularity stays within 35–75 (year-end, every town) | within 35–75 for a competent promotion | 92.5% within; median 43 (p10 36, p90 49) | 15000 town-years | ✅ meets |
| Town popularity after a double-cross (52 weeks later vs before) | a mishandled one visibly dents a town for a year or more | median change -1.5 | 22 incidents with 52 weeks of follow-up | ℹ️ reported |
| Survival to the horizon: competent owners (Business Sense ≥ 50) | most seeds survive 30 years | 100.0% | 61 / 61 runs; by archetype: old_schooler 28/28 · money_man 26/26 · showman 25/25 · expansionist 21/21 | ✅ meets |
| Weak owners (Business Sense < 50) can fold in 5–15 years | some fold in 5–15 years | 0 of 39 folded | fold weeks: none | ❌ misses |
| Roster shortages and emergency cards (reported apart from survival) | reported | 0 shortage cards, 0 cancelled shows | 3000 territory-years | ℹ️ reported |

## Diagnosis of the misses

For each missed target: candidate drivers and the evidence for them. These are hypotheses unless a controlled rerun (one constant changed, same seeds) is cited.

### Star distribution: most matches near 0★, too many 5★, too few perfect cards

- **Evidence.** Ordinary-card median 0.75★; ≥ 4★ 18.64%; 5★ 8.033% of all matches; elite tentpoles with two 5★ matches 6.3%. Median loop stars by year: y1 1.75★, y2 1.00★, y3 0.50★, y5 0.50★, y10 0.75★, y20 1.00★, y30 0.75★.
- **Candidate driver 1: rosters of undeveloped rookies (causal, controlled rerun).** Roster median Storytelling by year: y1 43, y2 33, y3 26, y5 25, y10 25, y20 28, y30 26; median career matches: y1 2640, y2 1738, y3 380, y5 453, y10 569, y20 690, y30 491. The veterans leave within two or three years and are replaced by rookies who leave before they develop (median career to any exit 1.8 years; 249 appearances a year). Cutting `DEPART_BASE` from 0.002 to 0.0005 on the same seeds moved the median 0.75 → 1.25★, the median career to any exit 1.9 → 4.9 years and mature occupancy 62.0% → 63.8%.
- **Candidate driver 2: a wide top end.** Hot programs between the few developed stars reach 5★ often: heat lifts match quality as the spec intends (+23% at B ≈ 1.10), but on top of strong workers, full build and focus it pushes many past the 5★ line. The distribution is bimodal: about 40% of loop matches rate 0–0.25★ and about 7% rate 5★.
- **Candidate driver 3 (perfect card): only the hot programs are strong.** At the tentpole the booker gives the hottest one or two programs all the focus, production and hype (O63); the rest of the card is mostly rookies, so two 5★ matches on one card are rare even for elite promotions.

### Concentration: too many 5★ main events

- **Evidence.** 41.0%; undercard -0.56★ vs unconcentrated (16 / 39 concentrated big shows). The undercard falls as intended.
- **Candidate driver.** These are the tentpole cards where the booker concentrated on a hot program between developed stars (O63): the same wide top end as the star distribution. The sample is small (the M1a booker concentrates only at the tentpole).

### Refusals and double-crosses are far too rare

- **Evidence.** 0.07 refusals a year (199 refusals in 3000 territory-years); 0.002 double-crosses a year. Checks by Do Business band: <40: n/a (0/0) · 40-69: 0.34% (11/3227) · 70+: 0.05% (188/368230). Roster median Do Business by year: y1 98, y5 99, y10 99, y20 99, y30 99.
- **Candidate driver 1: Do Business converges to 100.** §6.3 pulls Do Business toward 100 × the phase-weighted cooperation with the finish counted 10×, and cooperation at the finish is near-certain (§4.4 finish bias). Nobody stays below 40, so the "unreliable wrestler" the refusal formula is built around doesn't exist after the first months.
- **Candidate driver 2: the intercept (controlled rerun).** Raising `REFUSAL_R0` from -6 to -4 on the same seeds moved refusals 0.08 → 0.54 and double-crosses 0.002 → 0.017: the intercept matters, but even +2 leaves refusals well under "a few a year", consistent with driver 1 being the main one.

### Careers end early: departures dominate, and retirements come sooner than the spec's budget

- **Evidence.** Signed recruits' exits: {"retirement":1123,"release":0,"departure":9498,"fold":0,"censored":1243}. Career to retirement (KM, other exits censored): median 10.3 years, p90 17.1 years. Roster Promoter Loyalty by year (median, p10): y1 37/27, y5 40/27, y10 43/29, y20 43/29, y30 43/30.
- **Candidate driver 1: low Promoter Loyalty drives departures (causal for career length to any exit).** The departure chance doubles about every 10 points of Loyalty below 50 (§9); the roster median sits near 40. Cutting `DEPART_BASE` from 0.002 to 0.0005 on the same seeds: the median career to any exit 1.9 → 4.9 years; to retirement 10.5 → 10.7 years.
- **Candidate driver 2: fast Longevity loss.** Among wrestlers who stay, retirement still comes at about 10 years: Longevity falls about 4.2 a year under 30 (step 7 finding, I60) against the spec's budget of about 2.7, so the injury frequency or severity is the first thing to tune (§6.4 says so too). The departure rerun barely moved this median, consistent with Longevity, not departures, setting it.

### "Other" recruits reach the top quartile too often

- **Evidence.** 26.5% (692 / 2616 signed "other" recruits; unsigned expiries 50289 of 62457 arrivals).
- **Candidate driver.** The roster around them is weak (rookies leave before they develop), so a boom, or even a bust with a few years in, reaches the top quartile of a 12-man roster easily. Expected to fall if careers lengthen.

### Nobody folds: the economy is too generous

- **Evidence.** Weak owners: 0 of 39 folded; every run survived 30 years. Median annual profit by year: y1 $366,558, y2 $367,585, y3 $327,189, y5 $288,996, y10 $319,571, y20 $345,733, y30 $327,070. Median final cash: $10,079,323.
- **Candidate driver.** The 1950s cost placeholders (§5.6: retainers $15, staff $225, overhead $100 a week) are small next to the gates the draw model produces (APPEAL_SCALE was set for 60% launch occupancy at the profit-maximizing price, D13). Profit runs at $2,000–5,000 a week from the first month, so no owner ever gets near the fold line or his cash buffer (no owner released anyone, D60).

### Other findings for tuning (not §11.2 targets)

- **The year-1 peak (D78, O76).** Profit by year y1 $366,558, y2 $367,585, y3 $327,189, y5 $288,996, y10 $319,571, y20 $345,733, y30 $327,070; announcer metric y1 4806, y2 3607, y3 2782, y5 2410, y10 2909, y20 3584, y30 3099. The starting veterans (median career matches 2,640) leave within three years (median 380 by year 3), so year 1 is the run's best year and Method B scores of owners and announcers come out negative. The designer's ruling is to fix the starting world rather than the scoring rule. It isn't fixed in this step: "typical" can only be defined once the steady state is tuned (the popularity, stars and careers above), so it is the first item for the tuning phase.
- **Do Business and Promoter Loyalty** both sit far from the spec's assumed ranges (see the supporting series): they feed refusals, departures and careers.
- **Speed.** Below target on one worker; see the benchmark.

## Controlled reruns

One constant changed, the same seeds, everything else equal. Each row compares the variant with the baseline on those seeds.

| Change | Measure | Baseline | Variant |
|---|---|---|---|
| `DEPART_BASE` 0.002 → 0.0005 | Town popularity stays within 35–75 (year-end, every town) | 93.2% within; median 44 (p10 37, p90 51) | 96.4% within; median 45 (p10 38, p90 52) |
| `DEPART_BASE` 0.002 → 0.0005 | Occupancy at launch (year 1), circuit-wide, owner pricing | 75.0% | 75.2% |
| `DEPART_BASE` 0.002 → 0.0005 | Backstage refusals per territory-year | 0.08 | 0.07 |
| `DEPART_BASE` 0.002 → 0.0005 | In-ring double-crosses per territory-year | 0.002 | 0.003 |
| `DEPART_BASE` 0.002 → 0.0005 | Career length to retirement, school recruits (Kaplan–Meier median) | 10.5 years | 10.7 years |
| `DEPART_BASE` 0.002 → 0.0005 | Career length to any exit, school recruits (KM median); appearances per wrestler-year | 1.9 years; 252 appearances a year | 4.9 years; 252 appearances a year |
| `DEPART_BASE` 0.002 → 0.0005 | Occupancy after Prestige matures (year ≥ 5), owner pricing | 62.0% | 63.8% |
| `DEPART_BASE` 0.002 → 0.0005 | Star distribution: median (ordinary cards) | 0.75★ | 1.25★ |
| `DEPART_BASE` 0.002 → 0.0005 | Top Star Power: top-1 / median of top-10 (year ≥ 3, ≥ 10 eligible) | 6.45× median (p10 3.47×); top main-eventer's share 52% | 5.07× median (p10 3.17×); top main-eventer's share 50% |
| `REFUSAL_R0` -6 → -4 | Town popularity stays within 35–75 (year-end, every town) | 93.2% within; median 44 (p10 37, p90 51) | 93.1% within; median 43 (p10 36, p90 50) |
| `REFUSAL_R0` -6 → -4 | Occupancy at launch (year 1), circuit-wide, owner pricing | 75.0% | 75.0% |
| `REFUSAL_R0` -6 → -4 | Backstage refusals per territory-year | 0.08 | 0.54 |
| `REFUSAL_R0` -6 → -4 | In-ring double-crosses per territory-year | 0.002 | 0.017 |
| `REFUSAL_R0` -6 → -4 | Career length to retirement, school recruits (Kaplan–Meier median) | 10.5 years | 10.8 years |
| `REFUSAL_R0` -6 → -4 | Career length to any exit, school recruits (KM median); appearances per wrestler-year | 1.9 years; 252 appearances a year | 1.9 years; 252 appearances a year |
| `REFUSAL_R0` -6 → -4 | Occupancy after Prestige matures (year ≥ 5), owner pricing | 62.0% | 62.0% |
| `REFUSAL_R0` -6 → -4 | Star distribution: median (ordinary cards) | 0.75★ | 0.75★ |
| `REFUSAL_R0` -6 → -4 | Top Star Power: top-1 / median of top-10 (year ≥ 3, ≥ 10 eligible) | 6.45× median (p10 3.47×); top main-eventer's share 52% | 6.95× median (p10 3.54×); top main-eventer's share 54% |

## Supporting series

- **profitByYear:** `[{"year":1,"median":366557.92},{"year":2,"median":367585.22},{"year":3,"median":327189.19},{"year":5,"median":288996.21},{"year":10,"median":319571.01},{"year":20,"median":345732.96},{"year":30,"median":327070.23}]`
- **announcerByYear:** `[{"year":1,"median":4805.937319118197},{"year":2,"median":3607.2917347055904},{"year":3,"median":2781.9480905643504},{"year":5,"median":2410.0146154803906},{"year":10,"median":2908.9891414853937},{"year":20,"median":3584.3330903326073},{"year":30,"median":3099.317123109183}]`
- **prestigeByYear:** `[{"year":1,"median":591.6377140087224},{"year":2,"median":912.8034330689351},{"year":3,"median":1124.9282451536224},{"year":5,"median":1309.2685036927762},{"year":10,"median":1787.5235706636377},{"year":20,"median":2547.3239189808087},{"year":30,"median":2623.943021655581}]`
- **doBusinessMedianByYear:** `[{"year":1,"median":97.62418622868805},{"year":5,"median":98.67602966200084},{"year":10,"median":98.83408785145404},{"year":20,"median":98.97512696781271},{"year":30,"median":98.79229938830963}]`
- **loyaltyByYear:** `[{"year":1,"median":36.69763064614221,"p10":27.427668098573832},{"year":5,"median":39.906308271393634,"p10":27.215006118686343},{"year":10,"median":42.50361644545658,"p10":29.259830988304916},{"year":20,"median":43.31058745669925,"p10":28.637628074115998},{"year":30,"median":43.3386178262053,"p10":29.59912973857642}]`
- **finalCashMedian:** `10079322.85`
- **exitsOfSignedRecruits:** `{"retirement":1123,"release":0,"departure":9498,"fold":0,"censored":1243}`
- **loopStarsMedianByYear:** `[{"year":1,"median":1.75},{"year":2,"median":1},{"year":3,"median":0.5},{"year":5,"median":0.5},{"year":10,"median":0.75},{"year":20,"median":1},{"year":30,"median":0.75}]`
- **rosterStorytellingByYear:** `[{"year":1,"median":43.27971686120833},{"year":2,"median":32.6328138817924},{"year":3,"median":26.223800510433204},{"year":5,"median":24.62417983646342},{"year":10,"median":25.338800689080568},{"year":20,"median":27.50932840774548},{"year":30,"median":25.573624523077363}]`
- **rosterPersonaByYear:** `[{"year":1,"median":48.44073440951705},{"year":2,"median":43.87824149077357},{"year":3,"median":42.11252377869298},{"year":5,"median":43.44127156636532},{"year":10,"median":47.48566576484007},{"year":20,"median":48.04057610754537},{"year":30,"median":46.93438405327504}]`
- **rosterCareerMatchesByYear:** `[{"year":1,"median":2640},{"year":2,"median":1738},{"year":3,"median":380},{"year":5,"median":453},{"year":10,"median":569},{"year":20,"median":690},{"year":30,"median":491}]`
- **buzzByYear:** `[{"year":1,"median":-0.04354249930060339},{"year":2,"median":-0.1111348201611155},{"year":3,"median":-0.13596752881867824},{"year":5,"median":-0.14365865973414244},{"year":10,"median":-0.10638736382853116},{"year":20,"median":-0.07084087831389652},{"year":30,"median":-0.10420383265737379}]`
- **popularityByYear:** `[{"year":1,"median":48.93539484146094},{"year":2,"median":45.68563977032155},{"year":3,"median":42.770056412877075},{"year":5,"median":40.47929102833198},{"year":10,"median":41.97021480772052},{"year":20,"median":44.21245873161255},{"year":30,"median":42.715188388440545}]`
- **finishShares:** `{"clean":0.5221642164997988,"dirty":0.32418827174674275,"dq":0.1536423590819485,"no_contest":0.000005152671509891626}`
- **refusalChecksByBand:** `{"<40":0,"40-69":3227,"70+":368230}`
- **refusalsByBand:** `{"<40":0,"40-69":11,"70+":188}`
- **wrestlerYearsByBand:** `{"<40":0.28846153846153844,"40-69":610.1153846153846,"70+":36628.192307692305}`

## Benchmark

160 runs on 4 worker threads in 126 s wall time; median 3.02 s per 30-year world per worker, summary mode (Intel(R) Xeon(R) Processor @ 2.10GHz, 4 cores, Node v22.23.5). Target: 1–2 s per 30-year world (brief §7).

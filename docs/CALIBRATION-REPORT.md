# Payoff M1a — calibration report

Scenario `standard-1950s`, engine 0.2.0, ruleset formula-spec-0.3, constants `f0e1eb1bef18e69d…`.
100 seeds × 30 years on the real AI (owner pricing), 3000 territory-years; 20 fixed-price runs; controlled reruns on 20 seeds each. Fixed staff (spec §2.4).

**Summary:** 12 measures meet their target, 11 miss, 5 are reported without a numeric target, 1 are unavailable (each with its reason). Meeting the targets is not part of M1a's definition of done (brief §10): this report is the starting point for tuning with the designer.

## Every §11.2 measure

| Measure | Target | Measured | Counts / denominator | Status |
|---|---|---|---|---|
| Star distribution: median (ordinary cards) | 1.5–2.5★ | 1.25★ | 4454599 completed loop matches | ❌ misses |
| Star distribution: ≥ 4★ share (ordinary cards) | 2–5% | 20.64% | 919367 / 4454599 | ❌ misses |
| 5★ rate, territory-wide (all shows) | ≤ 0.5% | 8.711% | 406815 / 4669920 completed matches | ❌ misses |
| Perfect card: ≥ 2 five-star matches at an elite tentpole | 40–70% of eligible tentpoles | 6.3% | 18 / 286 eligible tentpoles (top decile of Prestige among seeds that year, year ≥ 5) | ❌ misses |
| Perfect card: ordinary promotions | < 2% | 2.1% | 49 / 2314 other tentpoles, year ≥ 5 | ❌ misses |
| Concentration: 5★ main event when ≥ 80% of focus is on it (non-elite) | 5–15% of such big shows; undercard ≥ 0.5★ lower | 23.8%; undercard -0.47★ vs unconcentrated | 5 / 21 concentrated big shows | ❌ misses |
| Backstage refusals per territory-year | a few per year | 0.07 | 215 refusals in 3000 territory-years | ❌ misses |
| Refusals by Do Business band (concentrated below 40) | concentrated in DB < 40 | <40: n/a (0/0) · 40-69: 0.32% (7/2216) · 70+: 0.06% (208/369570) | refusals / eligible refusal checks by the loser's Do Business at the start of the week | ⚪ unavailable: only 0 checks involved a wrestler with DB < 40 |
| Trustworthy wrestlers (DB ≥ 70): refusals per wrestler-decade | < 1 | 0.057 | 208 refusals in 36808 wrestler-years at DB ≥ 70 | ✅ meets |
| In-ring double-crosses per territory-year | once every 5–10 years (0.10–0.20 a year) | 0.001 | 4 double-crosses in 3000 territory-years | ❌ misses |
| Double-crosses per called bluff | reported (almost all double-crosses follow a called bluff) | 3.0% | 4 / 135 called bluffs | ℹ️ reported |
| Unannounced double-crosses | essentially never | 0.0003% | 15 / 4669920 completed matches | ✅ meets |
| Blown finishes (no contests) | reported | 0.0004% | 19 / 4669939 matches | ℹ️ reported |
| Career length to retirement, school recruits (Kaplan–Meier median) | 14–22 years | 16.6 years | 5553 signed school recruits; exits: retirement 471 · release 0 · departure 4124 · fold 0 · censored 958 (departures, releases, folds and active careers censored) | ✅ meets |
| Career length to retirement, school recruits: 90th percentile | ≥ 25 years | 23.0 years | Kaplan–Meier, as above | ❌ misses |
| Career length to any exit, school recruits (KM median); appearances per wrestler-year | reported | 3.1 years; 249 appearances a year | 5553 careers, 24041 wrestler-years | ℹ️ reported |
| "Other" recruits reaching top-quartile Star Power (of signed) | ≈ 15% | 27.3% | 407 / 1489 signed "other" recruits; unsigned expiries 55034 of 62376 arrivals | ❌ misses |
| Occupancy at launch (year 1), circuit-wide, owner pricing | 40–80% | 75.1% | attendance / capacity over every show in year 1, 100 runs | ✅ meets |
| Occupancy after Prestige matures (year ≥ 5), owner pricing | 40–80% | 63.6% | by town over the whole run: T-A 87% · T-B 58% · T-C 49% · T-D 41% · T-E 32% | ✅ meets |
| Occupancy at fixed prices ($1.50), years 1 and ≥ 5 | 40–80% | 78.6% → 76.0% | 20 fixed-price runs (same seeds, owner never reprices) | ✅ meets |
| Heat: pre-blowoff lift at B ≈ 1.10 (quality / draw) | ≈ +25% quality / +45% draw | +23% / +42% (all blowoffs: +23% / +43%) | 31639 blowoffs with B in [1.08, 1.12] of 76799 | ✅ meets |
| Heat: E falls ≥ 50% after a blowoff | E drops ≥ 50% | 100.0% of blowoffs spend ≥ 50% of E (median 50%) | 76800 blowoffs; measured against the E built up that week (buildup comes first, brief §3a); against the week's opening E the median after/before is 0.52 | ✅ meets |
| Feuds: weeks from program start to blowoff (median) | 4–10 weeks | 8 weeks (p10 5, p90 9) | 76800 blowoffs; programs ending by staleness 3.3% of 207135 (apart before MAX_RUN 123471) | ✅ meets |
| Top Star Power: top-1 / median of top-10 (year ≥ 3, ≥ 10 eligible) | ≥ 2× | 4.96× median (p10 3.06×); top main-eventer's share 52% | 2800 of 2800 territory-years had ≥ 10 active wrestlers | ✅ meets |
| Town popularity stays within 35–75 (year-end, every town) | within 35–75 for a competent promotion | 96.2% within; median 45 (p10 38, p90 51) | 15000 town-years | ✅ meets |
| Town popularity after a double-cross (52 weeks later vs before) | a mishandled one visibly dents a town for a year or more | median change 0.8 | 18 incidents with 52 weeks of follow-up | ℹ️ reported |
| Survival to the horizon: competent owners (Business Sense ≥ 50) | most seeds survive 30 years | 100.0% | 61 / 61 runs; by archetype: old_schooler 28/28 · money_man 26/26 · showman 25/25 · expansionist 21/21 | ✅ meets |
| Weak owners (Business Sense < 50) can fold in 5–15 years | some fold in 5–15 years | 0 of 39 folded | fold weeks: none | ❌ misses |
| Roster shortages and emergency cards (reported apart from survival) | reported | 0 shortage cards, 0 cancelled shows | 3000 territory-years | ℹ️ reported |

## Diagnosis of the misses

For each missed target: candidate drivers and the evidence for them. These are hypotheses unless a controlled rerun (one constant changed, same seeds) is cited.

### Star distribution: most matches near 0★, too many 5★, too few perfect cards

- **Evidence.** Ordinary-card median 1.25★; ≥ 4★ 20.64%; 5★ 8.711% of all matches; elite tentpoles with two 5★ matches 6.3%. Median loop stars by year: y1 1.75★, y2 1.75★, y3 1.25★, y5 0.75★, y10 1.00★, y20 1.25★, y30 1.25★.
- **Candidate driver 1: rosters of undeveloped rookies (causal, controlled rerun).** Roster median Storytelling by year: y1 46, y2 42, y3 36, y5 31, y10 29, y20 30, y30 30; median career matches: y1 2895, y2 2690, y3 2310, y5 732, y10 751, y20 1020, y30 940. The veterans leave within two or three years and are replaced by rookies who leave before they develop (median career to any exit 3.1 years; 249 appearances a year). Cutting `DEPART_BASE` from 0.001 to 0.0005 on the same seeds moved the median 1.25 → 1.50★, the median career to any exit 3.5 → 5.8 years and mature occupancy 64.3% → 65.6%.
- **Candidate driver 2: a wide top end.** Hot programs between the few developed stars reach 5★ often: heat lifts match quality as the spec intends (+23% at B ≈ 1.10), but on top of strong workers, full build and focus it pushes many past the 5★ line. The distribution is bimodal: about 40% of loop matches rate 0–0.25★ and about 7% rate 5★.
- **Candidate driver 3 (perfect card): only the hot programs are strong.** At the tentpole the booker gives the hottest one or two programs all the focus, production and hype (O63); the rest of the card is mostly rookies, so two 5★ matches on one card are rare even for elite promotions.

### Concentration: too many 5★ main events

- **Evidence.** 23.8%; undercard -0.47★ vs unconcentrated (5 / 21 concentrated big shows). The undercard falls as intended.
- **Candidate driver.** These are the tentpole cards where the booker concentrated on a hot program between developed stars (O63): the same wide top end as the star distribution. The sample is small (the M1a booker concentrates only at the tentpole).

### Refusals and double-crosses are far too rare

- **Evidence.** 0.07 refusals a year (215 refusals in 3000 territory-years); 0.001 double-crosses a year. Checks by Do Business band: <40: n/a (0/0) · 40-69: 0.32% (7/2216) · 70+: 0.06% (208/369570). Roster median Do Business by year: y1 98, y5 99, y10 99, y20 99, y30 99.
- **Candidate driver 1: Do Business converges to 100.** §6.3 pulls Do Business toward 100 × the phase-weighted cooperation with the finish counted 10×, and cooperation at the finish is near-certain (§4.4 finish bias). Nobody stays below 40, so the "unreliable wrestler" the refusal formula is built around doesn't exist after the first months.
- **Candidate driver 2: the intercept (controlled rerun).** Raising `REFUSAL_R0` from -6 to -4 on the same seeds moved refusals 0.07 → 0.50 and double-crosses 0.002 → 0.017: the intercept matters, but even +2 leaves refusals well under "a few a year", consistent with driver 1 being the main one.

### Careers end early: departures dominate, and retirements come sooner than the spec's budget

- **Evidence.** Signed recruits' exits: {"retirement":592,"release":0,"departure":5211,"fold":0,"censored":1239}. Career to retirement (KM, other exits censored): median 16.6 years, p90 23.0 years. Roster Promoter Loyalty by year (median, p10): y1 36/25, y5 38/25, y10 40/27, y20 43/27, y30 42/27.
- **Candidate driver 1: low Promoter Loyalty drives departures (causal for career length to any exit).** The departure chance doubles about every 10 points of Loyalty below 50 (§9); the roster median sits near 40. Cutting `DEPART_BASE` from 0.001 to 0.0005 on the same seeds: the median career to any exit 3.5 → 5.8 years; to retirement 16.9 → 16.6 years.
- **Candidate driver 2: fast Longevity loss.** Among wrestlers who stay, retirement still comes at about 10 years: Longevity falls about 4.2 a year under 30 (step 7 finding, I60) against the spec's budget of about 2.7, so the injury frequency or severity is the first thing to tune (§6.4 says so too). The departure rerun barely moved this median, consistent with Longevity, not departures, setting it.

### "Other" recruits reach the top quartile too often

- **Evidence.** 27.3% (407 / 1489 signed "other" recruits; unsigned expiries 55034 of 62376 arrivals).
- **Candidate driver.** The roster around them is weak (rookies leave before they develop), so a boom, or even a bust with a few years in, reaches the top quartile of a 12-man roster easily. Expected to fall if careers lengthen.

### Nobody folds: the economy is too generous

- **Evidence.** Weak owners: 0 of 39 folded; every run survived 30 years. Median annual profit by year: y1 $372,968, y2 $406,023, y3 $379,235, y5 $337,409, y10 $344,058, y20 $384,312, y30 $375,274. Median final cash: $11,043,634.
- **Candidate driver.** The 1950s cost placeholders (§5.6: retainers $15, staff $225, overhead $100 a week) are small next to the gates the draw model produces (APPEAL_SCALE was set for 60% launch occupancy at the profit-maximizing price, D13). Profit runs at $2,000–5,000 a week from the first month, so no owner ever gets near the fold line or his cash buffer (no owner released anyone, D60).

### Perfect card: ordinary promotions

- No diagnosis yet.

### Other findings for tuning (not §11.2 targets)

- **The year-1 peak (D78, O76).** Profit by year y1 $372,968, y2 $406,023, y3 $379,235, y5 $337,409, y10 $344,058, y20 $384,312, y30 $375,274; announcer metric y1 5067, y2 4425, y3 3736, y5 3030, y10 3299, y20 3968, y30 3803. The starting veterans (median career matches 2,640) leave within three years (median 380 by year 3), so year 1 is the run's best year and Method B scores of owners and announcers come out negative. The designer's ruling is to fix the starting world rather than the scoring rule. It isn't fixed in this step: "typical" can only be defined once the steady state is tuned (the popularity, stars and careers above), so it is the first item for the tuning phase.
- **Do Business and Promoter Loyalty** both sit far from the spec's assumed ranges (see the supporting series): they feed refusals, departures and careers.
- **Speed.** Below target on one worker; see the benchmark.

## Controlled reruns

One constant changed, the same seeds, everything else equal. Each row compares the variant with the baseline on those seeds.

| Change | Measure | Baseline | Variant |
|---|---|---|---|
| `DEPART_BASE` 0.001 → 0.0005 | Town popularity stays within 35–75 (year-end, every town) | 96.7% within; median 46 (p10 39, p90 53) | 98.1% within; median 48 (p10 41, p90 54) |
| `DEPART_BASE` 0.001 → 0.0005 | Occupancy at launch (year 1), circuit-wide, owner pricing | 76.3% | 75.7% |
| `DEPART_BASE` 0.001 → 0.0005 | Backstage refusals per territory-year | 0.07 | 0.06 |
| `DEPART_BASE` 0.001 → 0.0005 | In-ring double-crosses per territory-year | 0.002 | 0.000 |
| `DEPART_BASE` 0.001 → 0.0005 | Career length to retirement, school recruits (Kaplan–Meier median) | 16.9 years | 16.6 years |
| `DEPART_BASE` 0.001 → 0.0005 | Career length to any exit, school recruits (KM median); appearances per wrestler-year | 3.5 years; 252 appearances a year | 5.8 years; 251 appearances a year |
| `DEPART_BASE` 0.001 → 0.0005 | Occupancy after Prestige matures (year ≥ 5), owner pricing | 64.3% | 65.6% |
| `DEPART_BASE` 0.001 → 0.0005 | Star distribution: median (ordinary cards) | 1.25★ | 1.50★ |
| `DEPART_BASE` 0.001 → 0.0005 | Top Star Power: top-1 / median of top-10 (year ≥ 3, ≥ 10 eligible) | 4.67× median (p10 3.01×); top main-eventer's share 52% | 4.40× median (p10 2.64×); top main-eventer's share 52% |
| `REFUSAL_R0` -6 → -4 | Town popularity stays within 35–75 (year-end, every town) | 96.7% within; median 46 (p10 39, p90 53) | 96.9% within; median 46 (p10 39, p90 53) |
| `REFUSAL_R0` -6 → -4 | Occupancy at launch (year 1), circuit-wide, owner pricing | 76.3% | 76.3% |
| `REFUSAL_R0` -6 → -4 | Backstage refusals per territory-year | 0.07 | 0.50 |
| `REFUSAL_R0` -6 → -4 | In-ring double-crosses per territory-year | 0.002 | 0.017 |
| `REFUSAL_R0` -6 → -4 | Career length to retirement, school recruits (Kaplan–Meier median) | 16.9 years | 16.0 years |
| `REFUSAL_R0` -6 → -4 | Career length to any exit, school recruits (KM median); appearances per wrestler-year | 3.5 years; 252 appearances a year | 3.7 years; 252 appearances a year |
| `REFUSAL_R0` -6 → -4 | Occupancy after Prestige matures (year ≥ 5), owner pricing | 64.3% | 64.1% |
| `REFUSAL_R0` -6 → -4 | Star distribution: median (ordinary cards) | 1.25★ | 1.25★ |
| `REFUSAL_R0` -6 → -4 | Top Star Power: top-1 / median of top-10 (year ≥ 3, ≥ 10 eligible) | 4.67× median (p10 3.01×); top main-eventer's share 52% | 4.86× median (p10 3.02×); top main-eventer's share 52% |

## Supporting series

- **profitByYear:** `[{"year":1,"median":372967.93},{"year":2,"median":406022.9},{"year":3,"median":379234.55},{"year":5,"median":337409.26},{"year":10,"median":344057.68},{"year":20,"median":384311.66},{"year":30,"median":375273.91}]`
- **announcerByYear:** `[{"year":1,"median":5066.889511111708},{"year":2,"median":4425.014481860737},{"year":3,"median":3735.7700537104633},{"year":5,"median":3030.068761275496},{"year":10,"median":3299.0991264511576},{"year":20,"median":3967.72437579214},{"year":30,"median":3802.8307368000465}]`
- **prestigeByYear:** `[{"year":1,"median":633.632015608672},{"year":2,"median":1101.7949241958534},{"year":3,"median":1399.807794015429},{"year":5,"median":1714.7419642870088},{"year":10,"median":2172.7556462245093},{"year":20,"median":2964.0102223830904},{"year":30,"median":3075.655448375686}]`
- **doBusinessMedianByYear:** `[{"year":1,"median":97.82900537841839},{"year":5,"median":99.18286431324285},{"year":10,"median":99.14953799007615},{"year":20,"median":99.32428184400844},{"year":30,"median":99.24819731033325}]`
- **loyaltyByYear:** `[{"year":1,"median":35.95775192264414,"p10":25.017173002675136},{"year":5,"median":38.05021768286944,"p10":25.43894233418198},{"year":10,"median":40.00208881462459,"p10":26.797125383125973},{"year":20,"median":42.57736380407178,"p10":27.121987700371072},{"year":30,"median":42.250865597404186,"p10":26.804503396432914}]`
- **finalCashMedian:** `11043633.94`
- **exitsOfSignedRecruits:** `{"retirement":592,"release":0,"departure":5211,"fold":0,"censored":1239}`
- **loopStarsMedianByYear:** `[{"year":1,"median":1.75},{"year":2,"median":1.75},{"year":3,"median":1.25},{"year":5,"median":0.75},{"year":10,"median":1},{"year":20,"median":1.25},{"year":30,"median":1.25}]`
- **rosterStorytellingByYear:** `[{"year":1,"median":46.247175023856094},{"year":2,"median":41.59428509230334},{"year":3,"median":36.17904878280629},{"year":5,"median":31.038663013005646},{"year":10,"median":29.054019312320783},{"year":20,"median":29.891036460367975},{"year":30,"median":29.666373486045988}]`
- **rosterPersonaByYear:** `[{"year":1,"median":51.28360334537445},{"year":2,"median":49.44429055545625},{"year":3,"median":47.776365691030215},{"year":5,"median":46.95338075252539},{"year":10,"median":47.57972740869473},{"year":20,"median":52.14891188658271},{"year":30,"median":52.44972138515857}]`
- **rosterCareerMatchesByYear:** `[{"year":1,"median":2895},{"year":2,"median":2690},{"year":3,"median":2310},{"year":5,"median":732},{"year":10,"median":751},{"year":20,"median":1020},{"year":30,"median":940}]`
- **buzzByYear:** `[{"year":1,"median":-0.0026164372946258494},{"year":2,"median":-0.05124296872137287},{"year":3,"median":-0.10022160405874314},{"year":5,"median":-0.109977819022829},{"year":10,"median":-0.09601253146904529},{"year":20,"median":-0.05475501244496467},{"year":30,"median":-0.06660757976801354}]`
- **popularityByYear:** `[{"year":1,"median":49.69434162685174},{"year":2,"median":48.454663152588765},{"year":3,"median":46.11909708536265},{"year":5,"median":42.69694014890478},{"year":10,"median":43.290834972456},{"year":20,"median":46.549247281834816},{"year":30,"median":45.23247443516891}]`
- **finishShares:** `{"clean":0.5231539426960395,"dirty":0.3209560124875293,"dq":0.15588597624080314,"no_contest":0.000004068575628075656}`
- **refusalChecksByBand:** `{"<40":0,"40-69":2216,"70+":369570}`
- **refusalsByBand:** `{"<40":0,"40-69":7,"70+":208}`
- **wrestlerYearsByBand:** `{"<40":0,"40-69":517.7115384615385,"70+":36808.480769230766}`

## Benchmark

160 runs on 4 worker threads in 127 s wall time; median 3.12 s per 30-year world per worker, summary mode (Intel(R) Xeon(R) Processor @ 2.10GHz, 4 cores, Node v22.23.5). Target: 1–2 s per 30-year world (brief §7).

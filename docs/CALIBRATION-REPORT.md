# Payoff M1a — calibration report

Scenario `standard-1950s`, engine 0.80.0, ruleset formula-spec-0.3, constants `09e9f2f3dafbf3802dd9d063624c7593bbcbbd70dbe47de3ea1a165666e190e4`.
100 seeds × 30 years on the real AI (owner pricing), 2699 territory-years; 20 fixed-price runs; controlled reruns on 100 seeds each. Fixed staff (spec §2.4).

**Summary:** 21 measures meet their target, 2 miss, 11 are reported without a numeric target, 1 are unavailable (each with its reason). Meeting the targets is not part of M1a's definition of done (brief §10): this report is the starting point for tuning with the designer.

## Every §11.2 measure

| Measure | Target | Measured | Counts / denominator | Status |
|---|---|---|---|---|
| Star distribution: median (ordinary cards) | 1.5–2.5★ | 2.00★ | 3933662 completed loop matches | ✅ meets |
| Star distribution: ≥ 4★ share (ordinary cards) | 2–5% | 2.21% | 87119 / 3933662 | ✅ meets |
| 5★ rate, territory-wide (all shows) | ≤ 0.5% | 0.004% | 147 / 4123297 completed matches | ✅ meets |
| Tentpole peak: a 5★ match at an elite tentpole | 10–25% of eligible tentpoles (D111) | 20.0% | 46 / 230 eligible tentpoles (top decile of Prestige among seeds that year, year ≥ 5) | ✅ meets |
| Tentpole peak: ordinary promotions | < 5% | 3.8% | 78 / 2063 other tentpoles, year ≥ 5 | ✅ meets |
| Tentpole peak: a 5★ main event (elite · ordinary) | reported | 17.4% · 2.8% | 40 / 230 elite and 57 / 2063 ordinary tentpoles, year ≥ 5 | ℹ️ reported |
| Perfect card: ≥ 2 five-star matches at an elite tentpole | a rare legend (reported) | 0.9% | 2 / 230 eligible tentpoles (top decile of Prestige among seeds that year, year ≥ 5) | ℹ️ reported |
| Perfect card: ordinary promotions | < 2% | 0.1% | 2 / 2063 other tentpoles, year ≥ 5 | ✅ meets |
| Concentration: 5★ main event when ≥ 80% of focus is on it (non-elite) | 5–15% of such big shows; undercard ≥ 0.5★ lower | 8.3%; undercard -0.17★ vs unconcentrated | 1 / 12 concentrated big shows; undercard compared on 12 | ⚪ unavailable: not comparable in live runs: under O98 the booker splits the tentpole 50/50, so the 12 big shows with ≥ 80% focus on the main event are exceptions (a headliner drops out), set against ordinary big shows; it needs a paired same-card experiment |
| Backstage refusals per territory-year | a few per year | 1.39 | 3743 refusals in 2699 territory-years | ✅ meets |
| Refusals by Do Business band (concentrated below 40) | concentrated in DB < 40 | <40: 21.71% (61/281) · 40-69: 3.60% (678/18852) · 70+: 0.96% (3004/311723) | refusals / eligible refusal checks by the loser's Do Business at the start of the week | ✅ meets |
| Trustworthy wrestlers (DB ≥ 70): refusals per wrestler-decade | < 1 | 0.986 | 3004 refusals in 30467 wrestler-years at DB ≥ 70 | ✅ meets |
| In-ring double-crosses per territory-year | once every 5–10 years (0.10–0.20 a year) | 0.203 | 548 double-crosses in 2699 territory-years | ❌ misses |
| Double-crosses per called bluff | reported (almost all double-crosses follow a called bluff) | 20.5% | 548 / 2673 called bluffs | ℹ️ reported |
| Unannounced double-crosses | essentially never | 0.0004% | 17 / 4123297 completed matches | ✅ meets |
| Blown finishes (no contests) | reported | 0.0137% | 565 / 4123862 matches | ℹ️ reported |
| Career length to retirement, school recruits (controlled aging test, median) | 14–22 years | 19.6 years | controlled aging test: 2000 school recruits, 5 nights a week of 12-minute matches, no departures, releases or folds | ✅ meets |
| Career length to retirement, school recruits (controlled aging test, 90th percentile) | ≥ 25 years | 27.8 years | controlled aging test: 2000 school recruits, 5 nights a week of 12-minute matches, no departures, releases or folds | ✅ meets |
| Live careers, school recruits: exits by kind, tenure to any exit (KM median), retired by 25 years (competing outcomes); appearances per wrestler-year | reported (D112) | 2.8 years to any exit; 11.2% retired by 25 years; 248 appearances a year | 5315 signed school recruits; exits: retirement 345 · release 192 · departure 3846 · fold 99 · censored 833; folds count as exits, careers still running at the horizon are censored | ℹ️ reported |
| "Other" recruits reaching top-quartile Star Power (of signed) | ≈ 15% | 17.3% | 223 / 1286 signed "other" recruits; unsigned expiries 48934 of 55824 arrivals | ✅ meets |
| Occupancy at launch (year 1), circuit-wide, owner pricing | 40–80% | 80.2% | attendance / capacity over every show in year 1, 100 runs | ❌ misses |
| Occupancy after Prestige matures (year ≥ 5), owner pricing | 40–80% | 68.1% | by town over the whole run: T-A 93% · T-B 63% · T-C 52% · T-D 43% · T-E 34% | ✅ meets |
| Occupancy at fixed prices ($1.50), years 1 and ≥ 5 | reported (the target is owner-priced occupancy, D101) | 83.2% → 84.3% | 20 fixed-price runs (same seeds, owner never reprices) | ℹ️ reported |
| Heat: pre-blowoff lift at B ≈ 1.10 (quality / draw) | ≈ +25% quality / +45% draw | +27% / +49% (all blowoffs: +28% / +52%) | 29451 blowoffs with B in [1.08, 1.12] of 68313 | ✅ meets |
| Heat: E falls ≥ 50% after a blowoff | E drops ≥ 50% | 99.8% of blowoffs spend ≥ 50% of E (median 50%) | 68313 blowoffs; measured against the E built up that week (buildup comes first, brief §3a); against the week's opening E the median after/before is 0.52 | ✅ meets |
| Feuds: weeks from program start to blowoff (median) | 4–10 weeks | 8 weeks (p10 5, p90 9) | 68313 blowoffs; programs ending by staleness 3.5% of 170560 (apart before MAX_RUN 96296) | ✅ meets |
| Top Star Power: top-1 / median of top-10 (year ≥ 3, ≥ 10 eligible) | ≥ 2× | 3.34× median (p10 1.97×); top main-eventer's share 58% | 2461 of 2490 territory-years had ≥ 10 active wrestlers | ✅ meets |
| Town popularity stays within 35–75 (year-end, every town) | within 35–75 for a competent promotion | 100.0% within; median 49 (p10 46, p90 54) | 13450 town-years | ✅ meets |
| Promotion reputation at year end (every town · the tentpole town) | reported (O103) | median 50 (p10 43, p90 54) · T-A median 50 (p10 43) | 13450 town-years | ℹ️ reported |
| December event budgets committed (median overall and by archetype) | reported (O103) | 89.6% of years; median $8,978 (p90 $30,623); old_schooler $7,200 · money_man $6,665 · showman $16,648 · expansionist $8,994 | 2416 budgets in 2695 years that reached the commitment week; 2416 of those tentpoles ran | ℹ️ reported |
| Promise gap: delivered − promised stars, by show kind and promotion spend (mean; share short; shows) | reported (O104) | big $300–1k: 0.10★ (38.0% short; 29692) · loop $300–1k: 0.09★ (39.2% short; 669313) · tentpole $1k–5k: 0.16★ (32.9% short; 1290) · tentpole $300–1k: 0.20★ (23.8% short; 770) · tentpole ≥$5k: 0.05★ (42.7% short; 630) | every show with a rated advertised match or a cancellation | ℹ️ reported |
| Town popularity after a double-cross (52 weeks later vs before) | a mishandled one visibly dents a town for a year or more | median change 1.5 | 557 incidents with 52 weeks of follow-up | ℹ️ reported |
| Survival to the horizon: competent owners (Business Sense ≥ 50) | most seeds survive 30 years | 95.1% | 58 / 61 runs; by archetype: old_schooler 20/28 · money_man 24/26 · showman 21/25 · expansionist 19/21 | ✅ meets |
| Weak owners (Business Sense < 50): folds at launch (years 1–2) and in years 3–15 | ≤ 10% fold in years 1–2; 20–50% fold in years 3–15 (D112) | 13 of 39 folded: years 1–2 0 (0.0%) · 3–4 1 · 5–15 8 · 16+ 4; years 3–15 23.1% | weak owners' fold weeks: 668, 440, 1033, 1231, 215, 1069, 466, 1200, 330, 636, 192, 229, 613 | ✅ meets |
| Roster shortages and emergency cards (reported apart from survival) | reported | 20 shortage cards, 0 cancelled shows | 2699 territory-years | ℹ️ reported |

## Diagnosis of the misses

For each missed target: the evidence, which side of the target it misses on, and candidate drivers. Every number is computed from these runs or their constants. Drivers are hypotheses unless a controlled rerun that changes that one constant on the same seeds is cited; a rerun that changes several constants together tests a candidate setting and isn't attributed to any one of them.

### Occupancy at launch is too high

- **Evidence.** Occupancy at launch (year 1), circuit-wide, owner pricing: 80.2% (attendance / capacity over every show in year 1, 100 runs; target 40–80%).
- **Controlled rerun (causal for what it moves).** `LENGTH_RULE` 1 → 0 on the same seeds: Occupancy at launch (year 1), circuit-wide, owner pricing 80.2% → 79.7%.

### double-crosses are too frequent

- **Evidence.** In-ring double-crosses per territory-year: 0.203 (548 double-crosses in 2699 territory-years; target once every 5–10 years (0.10–0.20 a year)).
- **Supporting series.** Refusal rate by Do Business band: <40: 21.71% (61/281) · 40-69: 3.60% (678/18852) · 70+: 0.96% (3004/311723). Roster median Do Business by year: y1 76, y5 85, y10 87, y20 90, y30 90.
- **Candidate drivers.** The refusal chance falls steeply with Do Business (§4.12), so the roster's Do Business distribution (§6.3) sets the rate as much as the intercept does.
- **Controlled rerun (causal for what it moves).** `LENGTH_RULE` 1 → 0 on the same seeds: In-ring double-crosses per territory-year 0.203 → 0.190.

### Other findings for tuning (not §11.2 targets)

- **The year-1 peak (D78, O76).** Year 1 beats the mature territory: the announcer metric 5417 against 4573. Roster median career matches: y1 2789, y2 2450, y3 2030, y5 707, y10 853, y20 1055, y30 991. Method B scores years against earlier ones, so a year-1 peak pushes owners' and announcers' scores down; the designer's ruling is to fix the starting world rather than the scoring rule.

## Controlled reruns

Each rerun changes the constants listed, on the same seeds, everything else equal, and each row compares it with the baseline on those seeds. A row that changes one constant is causal for it; a row that changes several is a candidate setting.

| Change | Measure | Baseline | Variant |
|---|---|---|---|
| `LENGTH_RULE` 1 → 0 | Town popularity stays within 35–75 (year-end, every town) | 100.0% within; median 49 (p10 46, p90 54) | 100.0% within; median 49 (p10 46, p90 53) |
| `LENGTH_RULE` 1 → 0 | Occupancy at launch (year 1), circuit-wide, owner pricing | 80.2% | 79.7% |
| `LENGTH_RULE` 1 → 0 | Backstage refusals per territory-year | 1.39 | 1.38 |
| `LENGTH_RULE` 1 → 0 | In-ring double-crosses per territory-year | 0.203 | 0.190 |
| `LENGTH_RULE` 1 → 0 | Career length to retirement, school recruits (controlled aging test, median) | 19.6 years | 19.6 years |
| `LENGTH_RULE` 1 → 0 | Live careers, school recruits: exits by kind, tenure to any exit (KM median), retired by 25 years (competing outcomes); appearances per wrestler-year | 2.8 years to any exit; 11.2% retired by 25 years; 248 appearances a year | 2.8 years to any exit; 11.4% retired by 25 years; 248 appearances a year |
| `LENGTH_RULE` 1 → 0 | Occupancy after Prestige matures (year ≥ 5), owner pricing | 68.1% | 68.3% |
| `LENGTH_RULE` 1 → 0 | Star distribution: median (ordinary cards) | 2.00★ | 2.00★ |
| `LENGTH_RULE` 1 → 0 | Top Star Power: top-1 / median of top-10 (year ≥ 3, ≥ 10 eligible) | 3.34× median (p10 1.97×); top main-eventer's share 58% | 3.39× median (p10 2.03×); top main-eventer's share 58% |

## Supporting series

- **profitByYear:** `[{"year":1,"median":43683.1},{"year":2,"median":75758.61},{"year":3,"median":61990.09},{"year":5,"median":44058.28},{"year":10,"median":37672.03},{"year":20,"median":58577.56},{"year":30,"median":52923.91}]`
- **announcerByYear:** `[{"year":1,"median":5416.555904048502},{"year":2,"median":4797.32564726326},{"year":3,"median":4343.04777906629},{"year":5,"median":4176.523901353823},{"year":10,"median":4122.027163045063},{"year":20,"median":4593.4435412532475},{"year":30,"median":4572.551418085971}]`
- **prestigeByYear:** `[{"year":1,"median":734.6227936458228},{"year":2,"median":1249.4175232223408},{"year":3,"median":1657.3395174459795},{"year":5,"median":2219.20351455696},{"year":10,"median":2908.9220687161587},{"year":20,"median":3694.873116794492},{"year":30,"median":3847.085491235511}]`
- **doBusinessMedianByYear:** `[{"year":1,"median":76.36894916346976},{"year":5,"median":85.4030457801738},{"year":10,"median":86.61810067868285},{"year":20,"median":89.92477321737093},{"year":30,"median":90.13357499952177}]`
- **loyaltyByYear:** `[{"year":1,"median":36.339026115072826,"p10":23.932420509827264},{"year":5,"median":36.485765680208644,"p10":23.508753343298956},{"year":10,"median":39.28748887503752,"p10":24.094118590684825},{"year":20,"median":40.71556162577295,"p10":26.432870284545356},{"year":30,"median":41.16984149828069,"p10":25.626616462759518}]`
- **finalCashMedian:** `1413968.11`
- **exitsOfSignedRecruits:** `{"retirement":396,"release":255,"departure":4794,"fold":118,"censored":1038}`
- **loopStarsMedianByYear:** `[{"year":1,"median":2.25},{"year":2,"median":2},{"year":3,"median":2},{"year":5,"median":1.75},{"year":10,"median":1.75},{"year":20,"median":2},{"year":30,"median":2}]`
- **rosterStorytellingByYear:** `[{"year":1,"median":46.00683524547419},{"year":2,"median":41.46721595507937},{"year":3,"median":37.05107895287456},{"year":5,"median":30.660341531460098},{"year":10,"median":27.463019257196425},{"year":20,"median":29.60120628841203},{"year":30,"median":29.017898701438167}]`
- **rosterPersonaByYear:** `[{"year":1,"median":51.16240651348507},{"year":2,"median":48.76540690326509},{"year":3,"median":47.80252929488877},{"year":5,"median":47.647537275610645},{"year":10,"median":48.367202187136975},{"year":20,"median":52.4284867946737},{"year":30,"median":52.38436324968494}]`
- **rosterCareerMatchesByYear:** `[{"year":1,"median":2789},{"year":2,"median":2450},{"year":3,"median":2030},{"year":5,"median":707},{"year":10,"median":853},{"year":20,"median":1055},{"year":30,"median":991}]`
- **buzzByYear:** `[{"year":1,"median":0.035264699745074},{"year":2,"median":0.005106850321300751},{"year":3,"median":-0.005534346037839302},{"year":5,"median":-0.02195696865656669},{"year":10,"median":-0.020727213565106716},{"year":20,"median":0.005376521936670256},{"year":30,"median":0.003454891110591729}]`
- **popularityByYear:** `[{"year":1,"median":51.6297784900072},{"year":2,"median":51.05709812506769},{"year":3,"median":50.344682916369926},{"year":5,"median":48.76075254547513},{"year":10,"median":48.38958044550743},{"year":20,"median":49.69762271568236},{"year":30,"median":49.400961443345764}]`
- **finishShares:** `{"clean":0.5890769380740675,"dirty":0.34138242259319057,"dq":0.06940363183831079,"no_contest":0.00013700749443119095}`
- **fiveStarsByKind:** `{"loop":17,"big":2,"tentpole":128}`
- **fiveStarsTopSeeds:** `[{"seed":47,"outsideTentpoles":9,"tentpole":10},{"seed":6,"outsideTentpoles":8,"tentpole":6},{"seed":21,"outsideTentpoles":1,"tentpole":5},{"seed":37,"outsideTentpoles":1,"tentpole":0},{"seed":1,"outsideTentpoles":0,"tentpole":8}]`
- **byMonthPerTerritoryYear:** `[{"month":1,"blowoffs":2.622250407940772,"promos":46.31790165242734,"cleanProgram":51.56017928017159,"meanProgramE":4.414829868306473},{"month":2,"blowoffs":1.2383157924739383,"promos":50.164387661305845,"cleanProgram":42.73560450053086,"meanProgramE":4.2863040885307795},{"month":3,"blowoffs":2.4247571950776337,"promos":60.53556032179224,"cleanProgram":50.858763422854665,"meanProgramE":4.5159507712340785},{"month":4,"blowoffs":2.7789851716201484,"promos":45.79397031473789,"cleanProgram":52.286420738354984,"meanProgramE":4.6516274059048},{"month":5,"blowoffs":1.1219689466221079,"promos":50.42375961065706,"cleanProgram":42.37952386720727,"meanProgramE":4.337421977911748},{"month":6,"blowoffs":2.547773605341352,"promos":59.81191258310235,"cleanProgram":51.80287731849308,"meanProgramE":4.574906571717406},{"month":7,"blowoffs":2.7778735775515004,"promos":45.74246645622386,"cleanProgram":52.48317288850569,"meanProgramE":4.6588731689798255},{"month":8,"blowoffs":1.1127056627167076,"promos":50.38226009876086,"cleanProgram":42.173878964507374,"meanProgramE":4.352125755093325},{"month":9,"blowoffs":2.5537021070408086,"promos":59.7344715296532,"cleanProgram":51.05366291622429,"meanProgramE":4.563213293007565},{"month":10,"blowoffs":2.7611996665217795,"promos":45.68725728414768,"cleanProgram":52.80108879213904,"meanProgramE":4.636799104876904},{"month":11,"blowoffs":0.6621395335580273,"promos":52.11338259500211,"cleanProgram":34.56835234681735,"meanProgramE":4.392641523536503},{"month":12,"blowoffs":2.710436870720185,"promos":58.676604507656464,"cleanProgram":54.964991912440595,"meanProgramE":4.681804622569146}]`
- **refusalChecksByBand:** `{"<40":281,"40-69":18852,"70+":311723}`
- **refusalsByBand:** `{"<40":61,"40-69":678,"70+":3004}`
- **wrestlerYearsByBand:** `{"<40":182.84615384615384,"40-69":2484.1923076923076,"70+":30467.46153846154}`

## Benchmark

220 runs on 3 worker threads in 357 s wall time; median 5.36 s per 30-year world per worker, summary mode (Intel(R) Xeon(R) Processor @ 2.30GHz, 4 cores, Node v22.23.5). Target: 1–2 s per 30-year world (brief §7).

## Version 271 (I404) · opening trade after the Star Power merge

Engine 0.71.0 ran 100 standard territories for 30 years, 20 fixed-price starts and 100 matched reruns with `LENGTH_RULE=0`. All 220 runs reproduced the aggregate results of both 0.70.0 builds over 2,699 territory-years in the main sample. Of the 35 measures, 21 met their targets, two missed, 11 had no numeric target and one was unavailable. Launch occupancy held at 80.2% and double-crosses at 0.203 per territory-year. No constants were adjusted.

The standard world has neither opening trades nor the Star Power walk. The [matched pay trials](PAY-OPTIONS-REPORT.md#as-built) exercise both on new Promotion Mode drafts.

## Version 277 (I410) · the rotate loop

Engine 0.72.0 repeated the same 220 runs. Every measure matched 0.71.0 exactly. No constants were adjusted.

The standard world doesn't take the rotate loop. [Step 4 of the sameness study](SAMENESS-REPORT.md#step-4-the-rotate-loop) measures it on new careers.

## Version 278 (I411) · the night decides

Engine 0.73.0 repeated the same 220 runs. Every measure matched 0.72.0 exactly. No constants were adjusted.

The standard world doesn't take the night rules. [Step 5 of the sameness study](SAMENESS-REPORT.md#step-5-the-night-decides) measures them on new careers.

## Version 285 (I418) · towns with tastes

Engine 0.74.0 repeated the same 220 runs. Every measure matched 0.73.0 exactly. No constants were adjusted.

The standard world doesn't take the town rules. [The report on them](TOWN-TASTES-REPORT.md) measures them on new careers.

## Version 295 (I428) · the living market

Engine 0.75.0 repeated the 220 runs on the same seeds. All 35 measures, their counts and the nine controlled comparisons match the 0.74.0 tables exactly. The two misses remain launch occupancy at 80.2% and double-crosses at 0.203 per territory-year. No constants changed.

Two medians in the supporting series differ by one floating-point step each, the announcer in year 20 and buzz in year 5. The earlier report ran on Intel and this one on Apple silicon.

The standard worlds run without the market and the new draw. The [market report](MARKET-REPORT.md) covers new Promotion Mode careers.

## Version 306 (I439) · broadcast offers

Engine 0.76.0 repeated the 220 runs on the same seeds. All 35 measures, their counts and the controlled comparisons match the 0.75.0 tables exactly. No constants changed. The two medians that moved by one floating-point step in Version 295 have moved back, with the run on Intel again.

The standard worlds run without the offers. The [broadcast report](BROADCAST-REPORT.md) measures them on new careers and Channel 6.

## Version 356 (I489) · a payoff in December

Engine 0.77.0 repeated the 220 runs on the same seeds. All 35 measures, their counts and the controlled comparisons match the 0.76.0 tables exactly. No constants changed.

The standard worlds run without the December rule, which only a new Road to December game takes. The [report](queue/reports/Q117.md) measures it on 200 territories.

## Version 369 (I502) · who is cast as the cheat

Engine 0.78.0 repeated the 220 runs on the same seeds. All 35 measures, their counts and the controlled comparisons match the 0.77.0 tables exactly. No constants changed.

The standard worlds run without feud premises, which careers from the page take. `sim premise` passes every gate on 40 territories with the new casting, and Road to December is won in 130 of 200 seasons, as before.

## Version 340 (I473) · the next newcomer's spot

Engine 0.79.0 repeated the 220 runs on the same seeds. All 35 measures, their counts and the controlled comparisons match the 0.78.0 tables exactly. No constants changed.

The standard worlds have no booking philosophy. The [report](queue/reports/Q94.md) plays Develop prospects before and after on 40 territories, and nothing moved there either.

## Version 389 (I523) · he names his last price

Engine 0.80.0 repeated the 220 runs on the same seeds. All 35 measures, their counts and the controlled comparisons match the 0.79.0 tables exactly. No constants changed. The harness plays `standard-1950s`, which keeps the old renewal rules; the new salary talks belong to new Promotion careers, and [SALARY-TALKS-REPORT.md](SALARY-TALKS-REPORT.md) measures them.

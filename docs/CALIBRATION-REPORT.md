# Payoff M1a — calibration report

Scenario `standard-1950s`, engine 0.26.0, ruleset formula-spec-0.3, constants `d7a9db0097da3033e92028292637eb110a3d281609f43c7eeffcb43ae7e37117`.
100 seeds × 30 years on the real AI (owner pricing), 2666 territory-years; 20 fixed-price runs; controlled reruns on 20 seeds each. Fixed staff (spec §2.4).

**Summary:** 22 measures meet their target, 1 miss, 11 are reported without a numeric target, 1 are unavailable (each with its reason). Meeting the targets is not part of M1a's definition of done (brief §10): this report is the starting point for tuning with the designer.

## Every §11.2 measure

| Measure | Target | Measured | Counts / denominator | Status |
|---|---|---|---|---|
| Star distribution: median (ordinary cards) | 1.5–2.5★ | 2.00★ | 3869930 completed loop matches | ✅ meets |
| Star distribution: ≥ 4★ share (ordinary cards) | 2–5% | 2.19% | 84590 / 3869930 | ✅ meets |
| 5★ rate, territory-wide (all shows) | ≤ 0.5% | 0.003% | 123 / 4056579 completed matches | ✅ meets |
| Tentpole peak: a 5★ match at an elite tentpole | 10–25% of eligible tentpoles (D111) | 10.1% | 23 / 227 eligible tentpoles (top decile of Prestige among seeds that year, year ≥ 5) | ✅ meets |
| Tentpole peak: ordinary promotions | < 5% | 4.1% | 84 / 2034 other tentpoles, year ≥ 5 | ✅ meets |
| Tentpole peak: a 5★ main event (elite · ordinary) | reported | 8.8% · 3.2% | 20 / 227 elite and 65 / 2034 ordinary tentpoles, year ≥ 5 | ℹ️ reported |
| Perfect card: ≥ 2 five-star matches at an elite tentpole | a rare legend (reported) | 0.0% | 0 / 227 eligible tentpoles (top decile of Prestige among seeds that year, year ≥ 5) | ℹ️ reported |
| Perfect card: ordinary promotions | < 2% | 0.0% | 0 / 2034 other tentpoles, year ≥ 5 | ✅ meets |
| Concentration: 5★ main event when ≥ 80% of focus is on it (non-elite) | 5–15% of such big shows; undercard ≥ 0.5★ lower | 11.1%; undercard -0.22★ vs unconcentrated | 1 / 9 concentrated big shows; undercard compared on 9 | ⚪ unavailable: not comparable in live runs: under O98 the booker splits the tentpole 50/50, so the 9 big shows with ≥ 80% focus on the main event are exceptions (a headliner drops out), set against ordinary big shows; it needs a paired same-card experiment |
| Backstage refusals per territory-year | a few per year | 1.12 | 2976 refusals in 2666 territory-years | ✅ meets |
| Refusals by Do Business band (concentrated below 40) | concentrated in DB < 40 | <40: 21.38% (31/145) · 40-69: 3.05% (608/19960) · 70+: 0.76% (2337/305955) | refusals / eligible refusal checks by the loser's Do Business at the start of the week | ✅ meets |
| Trustworthy wrestlers (DB ≥ 70): refusals per wrestler-decade | < 1 | 0.778 | 2337 refusals in 30031 wrestler-years at DB ≥ 70 | ✅ meets |
| In-ring double-crosses per territory-year | once every 5–10 years (0.10–0.20 a year) | 0.171 | 455 double-crosses in 2666 territory-years | ✅ meets |
| Double-crosses per called bluff | reported (almost all double-crosses follow a called bluff) | 21.1% | 455 / 2159 called bluffs | ℹ️ reported |
| Unannounced double-crosses | essentially never | 0.0004% | 17 / 4056579 completed matches | ✅ meets |
| Blown finishes (no contests) | reported | 0.0116% | 472 / 4057051 matches | ℹ️ reported |
| Career length to retirement, school recruits (controlled aging test, median) | 14–22 years | 19.6 years | controlled aging test: 2000 school recruits, 5 nights a week of 12-minute matches, no departures, releases or folds | ✅ meets |
| Career length to retirement, school recruits (controlled aging test, 90th percentile) | ≥ 25 years | 27.8 years | controlled aging test: 2000 school recruits, 5 nights a week of 12-minute matches, no departures, releases or folds | ✅ meets |
| Live careers, school recruits: exits by kind, tenure to any exit (KM median), retired by 25 years (competing outcomes); appearances per wrestler-year | reported (D112) | 2.7 years to any exit; 12.1% retired by 25 years; 248 appearances a year | 5364 signed school recruits; exits: retirement 394 · release 263 · departure 3789 · fold 113 · censored 805; folds count as exits, careers still running at the horizon are censored | ℹ️ reported |
| "Other" recruits reaching top-quartile Star Power (of signed) | ≈ 15% | 17.4% | 218 / 1253 signed "other" recruits; unsigned expiries 48384 of 55295 arrivals | ✅ meets |
| Occupancy at launch (year 1), circuit-wide, owner pricing | 40–80% | 80.3% | attendance / capacity over every show in year 1, 100 runs | ❌ misses |
| Occupancy after Prestige matures (year ≥ 5), owner pricing | 40–80% | 67.7% | by town over the whole run: T-A 92% · T-B 62% · T-C 52% · T-D 43% · T-E 34% | ✅ meets |
| Occupancy at fixed prices ($1.50), years 1 and ≥ 5 | reported (the target is owner-priced occupancy, D101) | 82.9% → 81.6% | 20 fixed-price runs (same seeds, owner never reprices) | ℹ️ reported |
| Heat: pre-blowoff lift at B ≈ 1.10 (quality / draw) | ≈ +25% quality / +45% draw | +28% / +51% (all blowoffs: +29% / +54%) | 28984 blowoffs with B in [1.08, 1.12] of 67689 | ✅ meets |
| Heat: E falls ≥ 50% after a blowoff | E drops ≥ 50% | 99.8% of blowoffs spend ≥ 50% of E (median 50%) | 67689 blowoffs; measured against the E built up that week (buildup comes first, brief §3a); against the week's opening E the median after/before is 0.52 | ✅ meets |
| Feuds: weeks from program start to blowoff (median) | 4–10 weeks | 8 weeks (p10 5, p90 9) | 67689 blowoffs; programs ending by staleness 3.4% of 168228 (apart before MAX_RUN 94799) | ✅ meets |
| Top Star Power: top-1 / median of top-10 (year ≥ 3, ≥ 10 eligible) | ≥ 2× | 6.05× median (p10 3.38×); top main-eventer's share 60% | 2426 of 2458 territory-years had ≥ 10 active wrestlers | ✅ meets |
| Town popularity stays within 35–75 (year-end, every town) | within 35–75 for a competent promotion | 100.0% within; median 48 (p10 45, p90 52) | 13290 town-years | ✅ meets |
| Promotion reputation at year end (every town · the tentpole town) | reported (O103) | median 50 (p10 43, p90 54) · T-A median 50 (p10 42) | 13290 town-years | ℹ️ reported |
| December event budgets committed (median overall and by archetype) | reported (O103) | 87.2% of years; median $8,501 (p90 $28,571); old_schooler $7,854 · money_man $6,491 · showman $16,101 · expansionist $6,258 | 2319 budgets in 2660 years that reached the commitment week; 2319 of those tentpoles ran | ℹ️ reported |
| Promise gap: delivered − promised stars, by show kind and promotion spend (mean; share short; shows) | reported (O104) | big $300–1k: 0.10★ (37.4% short; 29325) · loop $300–1k: 0.08★ (40.0% short; 661097) · tentpole $1k–5k: 0.19★ (28.0% short; 1290) · tentpole $300–1k: 0.18★ (26.7% short; 820) · tentpole ≥$5k: 0.00★ (46.0% short; 548) | every show with a rated advertised match or a cancellation | ℹ️ reported |
| Town popularity after a double-cross (52 weeks later vs before) | a mishandled one visibly dents a town for a year or more | median change 1.3 | 460 incidents with 52 weeks of follow-up | ℹ️ reported |
| Survival to the horizon: competent owners (Business Sense ≥ 50) | most seeds survive 30 years | 95.1% | 58 / 61 runs; by archetype: old_schooler 17/28 · money_man 24/26 · showman 21/25 · expansionist 19/21 | ✅ meets |
| Weak owners (Business Sense < 50): folds at launch (years 1–2) and in years 3–15 | ≤ 10% fold in years 1–2; 20–50% fold in years 3–15 (D112) | 16 of 39 folded: years 1–2 0 (0.0%) · 3–4 1 · 5–15 10 · 16+ 5; years 3–15 28.2% | weak owners' fold weeks: 1464, 682, 1462, 1156, 117, 1129, 266, 266, 590, 498, 267, 548, 1489, 386, 284, 752 | ✅ meets |
| Roster shortages and emergency cards (reported apart from survival) | reported | 27 shortage cards, 0 cancelled shows | 2666 territory-years | ℹ️ reported |

## Diagnosis of the misses

For each missed target: the evidence, which side of the target it misses on, and candidate drivers. Every number is computed from these runs or their constants. Drivers are hypotheses unless a controlled rerun that changes that one constant on the same seeds is cited; a rerun that changes several constants together tests a candidate setting and isn't attributed to any one of them.

### Occupancy at launch is too high

- **Evidence.** Occupancy at launch (year 1), circuit-wide, owner pricing: 80.3% (attendance / capacity over every show in year 1, 100 runs; target 40–80%).
- **Untested.** No controlled rerun in this report bears on these measures; the drivers above are hypotheses.

### Other findings for tuning (not §11.2 targets)

- **The year-1 peak (D78, O76).** Year 1 beats the mature territory: the announcer metric 5413 against 4371. Roster median career matches: y1 2805, y2 2510, y3 2080, y5 735, y10 770, y20 900, y30 830. Method B scores years against earlier ones, so a year-1 peak pushes owners' and announcers' scores down; the designer's ruling is to fix the starting world rather than the scoring rule.

## Supporting series

- **profitByYear:** `[{"year":1,"median":40673.12},{"year":2,"median":67103.26},{"year":3,"median":52343.59},{"year":5,"median":32007.33},{"year":10,"median":34379.48},{"year":20,"median":48487.19},{"year":30,"median":46025.07}]`
- **announcerByYear:** `[{"year":1,"median":5413.373683918174},{"year":2,"median":4758.769799918216},{"year":3,"median":4379.295281030751},{"year":5,"median":4232.47329465502},{"year":10,"median":4119.594308399031},{"year":20,"median":4406.492450243355},{"year":30,"median":4370.943391746557}]`
- **prestigeByYear:** `[{"year":1,"median":733.1141514621844},{"year":2,"median":1254.0714877287573},{"year":3,"median":1642.6849614904174},{"year":5,"median":2141.3355874622057},{"year":10,"median":2914.304683684337},{"year":20,"median":3525.5927737764528},{"year":30,"median":3638.3585193314957}]`
- **doBusinessMedianByYear:** `[{"year":1,"median":76.36415042107875},{"year":5,"median":86.09381547668109},{"year":10,"median":86.5291702960563},{"year":20,"median":88.94367471946367},{"year":30,"median":87.12773302027226}]`
- **loyaltyByYear:** `[{"year":1,"median":36.56616014574444,"p10":23.900360180853806},{"year":5,"median":36.01649797684678,"p10":24.118012562722495},{"year":10,"median":40.72354992136364,"p10":26.40294297851422},{"year":20,"median":40.13968217905128,"p10":25.814386147467328},{"year":30,"median":40.73039813410552,"p10":24.98189651212831}]`
- **finalCashMedian:** `1184051.46`
- **exitsOfSignedRecruits:** `{"retirement":441,"release":353,"departure":4683,"fold":136,"censored":1004}`
- **loopStarsMedianByYear:** `[{"year":1,"median":2.25},{"year":2,"median":2},{"year":3,"median":2},{"year":5,"median":1.75},{"year":10,"median":1.75},{"year":20,"median":1.75},{"year":30,"median":1.75}]`
- **rosterStorytellingByYear:** `[{"year":1,"median":46.239189312718366},{"year":2,"median":40.84283716776894},{"year":3,"median":35.84043561108412},{"year":5,"median":30.290960094199377},{"year":10,"median":27.827669300557194},{"year":20,"median":27.75916662826386},{"year":30,"median":27.75114028923721}]`
- **rosterPersonaByYear:** `[{"year":1,"median":51.186710318829824},{"year":2,"median":48.71505710554677},{"year":3,"median":48.49750284637456},{"year":5,"median":48.08739447795319},{"year":10,"median":48.364620041459304},{"year":20,"median":50.016681910714624},{"year":30,"median":50.3437134129322}]`
- **rosterCareerMatchesByYear:** `[{"year":1,"median":2805},{"year":2,"median":2510},{"year":3,"median":2080},{"year":5,"median":735},{"year":10,"median":770},{"year":20,"median":900},{"year":30,"median":830}]`
- **buzzByYear:** `[{"year":1,"median":0.01922670055975679},{"year":2,"median":-0.013737353376854652},{"year":3,"median":-0.02274394829040149},{"year":5,"median":-0.034719451573432196},{"year":10,"median":-0.03725057234195053},{"year":20,"median":-0.025226460054414562},{"year":30,"median":-0.021076639913620965}]`
- **popularityByYear:** `[{"year":1,"median":50.833784432787056},{"year":2,"median":50.037496514474846},{"year":3,"median":48.820633359042986},{"year":5,"median":47.447102305445256},{"year":10,"median":46.999262362085595},{"year":20,"median":47.62945541250342},{"year":30,"median":47.67517413938049}]`
- **finishShares:** `{"clean":0.5148153178256818,"dirty":0.3272083589779867,"dq":0.1578599825341116,"no_contest":0.00011634066221992279}`
- **fiveStarsByKind:** `{"loop":13,"big":3,"tentpole":107}`
- **fiveStarsTopSeeds:** `[{"seed":38,"outsideTentpoles":11,"tentpole":2},{"seed":65,"outsideTentpoles":2,"tentpole":5},{"seed":16,"outsideTentpoles":1,"tentpole":2},{"seed":28,"outsideTentpoles":1,"tentpole":1},{"seed":62,"outsideTentpoles":1,"tentpole":3}]`
- **byMonthPerTerritoryYear:** `[{"month":1,"blowoffs":2.624834073988573,"promos":46.392451087897506,"cleanProgram":41.420759508281876,"meanProgramE":4.460156964843482},{"month":2,"blowoffs":1.2732152132509955,"promos":50.06466785941017,"cleanProgram":32.78885554337162,"meanProgramE":4.338359607145605},{"month":3,"blowoffs":2.4245108789750103,"promos":60.622900675246726,"cleanProgram":40.32085762105385,"meanProgramE":4.579370239396467},{"month":4,"blowoffs":2.7973971258729153,"promos":45.73258498297455,"cleanProgram":41.84729035609165,"meanProgramE":4.696914350762991},{"month":5,"blowoffs":1.102902983782536,"promos":50.50807987533907,"cleanProgram":32.34394297916546,"meanProgramE":4.390718624877951},{"month":6,"blowoffs":2.564437005829053,"promos":59.757084319270504,"cleanProgram":40.59058117389046,"meanProgramE":4.6224616466262916},{"month":7,"blowoffs":2.7771397241299707,"promos":45.737836901944945,"cleanProgram":42.340970739308595,"meanProgramE":4.707413568317091},{"month":8,"blowoffs":1.1092803139608705,"promos":50.432677324406995,"cleanProgram":32.42234662665204,"meanProgramE":4.397375178571711},{"month":9,"blowoffs":2.561060772205229,"promos":59.64304265019911,"cleanProgram":40.77777457147804,"meanProgramE":4.6398307766141835},{"month":10,"blowoffs":2.7617591042881053,"promos":45.63730016736885,"cleanProgram":42.29107750908986,"meanProgramE":4.71785716848314},{"month":11,"blowoffs":0.680498643735211,"promos":52.03638829572344,"cleanProgram":32.94941420903792,"meanProgramE":4.464621318449972},{"month":12,"blowoffs":2.7156172447625093,"promos":58.648929416517575,"cleanProgram":43.02184452011312,"meanProgramE":4.7324003896526925}]`
- **refusalChecksByBand:** `{"<40":145,"40-69":19960,"70+":305955}`
- **refusalsByBand:** `{"<40":31,"40-69":608,"70+":2337}`
- **wrestlerYearsByBand:** `{"<40":150.40384615384616,"40-69":2381.673076923077,"70+":30030.903846153848}`

## Benchmark

120 runs on 2 worker threads in 159 s wall time; median 2.89 s per 30-year world per worker, summary mode (Intel(R) Xeon(R) Processor @ 2.30GHz, 4 cores, Node v22.23.5). Target: 1–2 s per 30-year world (brief §7).

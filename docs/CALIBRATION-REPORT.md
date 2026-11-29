# Payoff M1a — calibration report

Scenario `standard-1950s`, engine 0.11.0, ruleset formula-spec-0.3, constants `a5d8d358d65c257fac1b254423dc300777f9910bc8262af3f2c01dc43810644a`.
100 seeds × 30 years on the real AI (owner pricing), 2565 territory-years; 20 fixed-price runs; controlled reruns on 20 seeds each. Fixed staff (spec §2.4).

**Summary:** 23 measures meet their target, 0 miss, 10 are reported without a numeric target, 1 are unavailable (each with its reason). Meeting the targets is not part of M1a's definition of done (brief §10): this report is the starting point for tuning with the designer.

## Every §11.2 measure

| Measure | Target | Measured | Counts / denominator | Status |
|---|---|---|---|---|
| Star distribution: median (ordinary cards) | 1.5–2.5★ | 2.00★ | 3749511 completed loop matches | ✅ meets |
| Star distribution: ≥ 4★ share (ordinary cards) | 2–5% | 2.40% | 89885 / 3749511 | ✅ meets |
| 5★ rate, territory-wide (all shows) | ≤ 0.5% | 0.008% | 300 / 3930310 completed matches | ✅ meets |
| Tentpole peak: a 5★ match at an elite tentpole | 10–25% of eligible tentpoles (D111) | 15.3% | 33 / 215 eligible tentpoles (top decile of Prestige among seeds that year, year ≥ 5) | ✅ meets |
| Tentpole peak: ordinary promotions | < 5% | 4.7% | 92 / 1954 other tentpoles, year ≥ 5 | ✅ meets |
| Tentpole peak: a 5★ main event (elite · ordinary) | reported | 13.0% · 3.9% | 28 / 215 elite and 76 / 1954 ordinary tentpoles, year ≥ 5 | ℹ️ reported |
| Perfect card: ≥ 2 five-star matches at an elite tentpole | a rare legend (reported) | 0.0% | 0 / 215 eligible tentpoles (top decile of Prestige among seeds that year, year ≥ 5) | ℹ️ reported |
| Perfect card: ordinary promotions | < 2% | 0.1% | 1 / 1954 other tentpoles, year ≥ 5 | ✅ meets |
| Concentration: 5★ main event when ≥ 80% of focus is on it (non-elite) | 5–15% of such big shows; undercard ≥ 0.5★ lower | 11.1%; undercard -0.28★ vs unconcentrated | 1 / 9 concentrated big shows; undercard compared on 9 | ⚪ unavailable: not comparable in live runs: under O98 the booker splits the tentpole 50/50, so the 9 big shows with ≥ 80% focus on the main event are exceptions (a headliner drops out), set against ordinary big shows; it needs a paired same-card experiment |
| Backstage refusals per territory-year | a few per year | 1.13 | 2893 refusals in 2565 territory-years | ✅ meets |
| Refusals by Do Business band (concentrated below 40) | concentrated in DB < 40 | <40: 9.09% (12/132) · 40-69: 2.98% (584/19614) · 70+: 0.78% (2297/295213) | refusals / eligible refusal checks by the loser's Do Business at the start of the week | ✅ meets |
| Trustworthy wrestlers (DB ≥ 70): refusals per wrestler-decade | < 1 | 0.790 | 2297 refusals in 29089 wrestler-years at DB ≥ 70 | ✅ meets |
| In-ring double-crosses per territory-year | once every 5–10 years (0.10–0.20 a year) | 0.161 | 412 double-crosses in 2565 territory-years | ✅ meets |
| Double-crosses per called bluff | reported (almost all double-crosses follow a called bluff) | 19.8% | 412 / 2079 called bluffs | ℹ️ reported |
| Unannounced double-crosses | essentially never | 0.0002% | 9 / 3930310 completed matches | ✅ meets |
| Blown finishes (no contests) | reported | 0.0107% | 421 / 3930731 matches | ℹ️ reported |
| Career length to retirement, school recruits (Kaplan–Meier median) | 14–22 years | 17.9 years | 5104 signed school recruits; exits: retirement 360 · release 154 · departure 3645 · fold 114 · censored 831 (departures, releases, folds and active careers censored) | ✅ meets |
| Career length to retirement, school recruits: 90th percentile | ≥ 25 years | 25.7 years | Kaplan–Meier, as above | ✅ meets |
| Career length to any exit, school recruits (KM median); appearances per wrestler-year | reported | 2.9 years; 248 appearances a year | 5104 careers, 21308 wrestler-years | ℹ️ reported |
| "Other" recruits reaching top-quartile Star Power (of signed) | ≈ 15% | 17.7% | 214 / 1211 signed "other" recruits; unsigned expiries 46272 of 52886 arrivals | ✅ meets |
| Occupancy at launch (year 1), circuit-wide, owner pricing | 40–80% | 79.3% | attendance / capacity over every show in year 1, 100 runs | ✅ meets |
| Occupancy after Prestige matures (year ≥ 5), owner pricing | 40–80% | 67.8% | by town over the whole run: T-A 93% · T-B 62% · T-C 51% · T-D 43% · T-E 34% | ✅ meets |
| Occupancy at fixed prices ($1.50), years 1 and ≥ 5 | reported (the target is owner-priced occupancy, D101) | 82.4% → 81.8% | 20 fixed-price runs (same seeds, owner never reprices) | ℹ️ reported |
| Heat: pre-blowoff lift at B ≈ 1.10 (quality / draw) | ≈ +25% quality / +45% draw | +27% / +50% (all blowoffs: +29% / +54%) | 27583 blowoffs with B in [1.08, 1.12] of 65107 | ✅ meets |
| Heat: E falls ≥ 50% after a blowoff | E drops ≥ 50% | 99.8% of blowoffs spend ≥ 50% of E (median 50%) | 65108 blowoffs; measured against the E built up that week (buildup comes first, brief §3a); against the week's opening E the median after/before is 0.52 | ✅ meets |
| Feuds: weeks from program start to blowoff (median) | 4–10 weeks | 8 weeks (p10 5, p90 9) | 65108 blowoffs; programs ending by staleness 3.5% of 161322 (apart before MAX_RUN 90508) | ✅ meets |
| Top Star Power: top-1 / median of top-10 (year ≥ 3, ≥ 10 eligible) | ≥ 2× | 5.92× median (p10 3.36×); top main-eventer's share 58% | 2356 of 2357 territory-years had ≥ 10 active wrestlers | ✅ meets |
| Town popularity stays within 35–75 (year-end, every town) | within 35–75 for a competent promotion | 100.0% within; median 48 (p10 45, p90 53) | 12780 town-years | ✅ meets |
| Promotion reputation at year end (every town · the tentpole town) | reported (O103) | median 50 (p10 44, p90 54) · T-A median 50 (p10 43) | 12780 town-years | ℹ️ reported |
| December event budgets committed (median overall and by archetype) | reported (O103) | 90.6% of years; median $9,188 (p90 $31,026); old_schooler $6,738 · money_man $6,305 · showman $18,906 · expansionist $8,732 | 2315 budgets in 2556 full years | ℹ️ reported |
| Town popularity after a double-cross (52 weeks later vs before) | a mishandled one visibly dents a town for a year or more | median change 1.7 | 407 incidents with 52 weeks of follow-up | ℹ️ reported |
| Survival to the horizon: competent owners (Business Sense ≥ 50) | most seeds survive 30 years | 95.1% | 58 / 61 runs; by archetype: old_schooler 20/28 · money_man 24/26 · showman 18/25 · expansionist 19/21 | ✅ meets |
| Weak owners (Business Sense < 50) can fold in 5–15 years | some fold in 5–15 years | 16 of 39 folded | fold weeks: 1475, 289, 221, 297, 175, 157, 98, 781, 605, 188, 131, 175, 457, 812, 161, 159, 344, 348, 137 | ✅ meets |
| Roster shortages and emergency cards (reported apart from survival) | reported | 0 shortage cards, 0 cancelled shows | 2565 territory-years | ℹ️ reported |

## Diagnosis of the misses

For each missed target: the evidence, which side of the target it misses on, and candidate drivers. Every number is computed from these runs or their constants. Drivers are hypotheses unless a controlled rerun (one constant changed, same seeds) is cited.

### Other findings for tuning (not §11.2 targets)

- **The year-1 peak (D78, O76).** Year 1 beats the mature territory: the announcer metric 5353 against 4549. Roster median career matches: y1 2745, y2 2545, y3 1908, y5 735, y10 850, y20 945, y30 915. Method B scores years against earlier ones, so a year-1 peak pushes owners' and announcers' scores down; the designer's ruling is to fix the starting world rather than the scoring rule.

## Supporting series

- **profitByYear:** `[{"year":1,"median":36823.56},{"year":2,"median":67131.69},{"year":3,"median":50196.23},{"year":5,"median":50399.36},{"year":10,"median":40967.99},{"year":20,"median":61255.24},{"year":30,"median":44459.78}]`
- **announcerByYear:** `[{"year":1,"median":5352.590077002959},{"year":2,"median":4787.458530187948},{"year":3,"median":4469.611691296263},{"year":5,"median":4159.754323270975},{"year":10,"median":4207.19182601882},{"year":20,"median":4639.932556221364},{"year":30,"median":4549.215070847795}]`
- **prestigeByYear:** `[{"year":1,"median":718.44193118029},{"year":2,"median":1236.3768186206435},{"year":3,"median":1634.0031419636373},{"year":5,"median":2168.276189657963},{"year":10,"median":2905.699882276155},{"year":20,"median":3630.4774795587064},{"year":30,"median":3792.3746560420695}]`
- **doBusinessMedianByYear:** `[{"year":1,"median":76.5103557530882},{"year":5,"median":86.87828590599167},{"year":10,"median":86.75624489432407},{"year":20,"median":87.81033941172953},{"year":30,"median":88.37363343047777}]`
- **loyaltyByYear:** `[{"year":1,"median":36.16394542915292,"p10":23.296556254583628},{"year":5,"median":37.16579684725648,"p10":23.895046441671223},{"year":10,"median":39.44051063530132,"p10":24.4090643589561},{"year":20,"median":40.94711878244117,"p10":26.055344601507276},{"year":30,"median":41.46406296312869,"p10":26.80022269498375}]`
- **finalCashMedian:** `1543404.01`
- **exitsOfSignedRecruits:** `{"retirement":409,"release":204,"departure":4562,"fold":130,"censored":1010}`
- **loopStarsMedianByYear:** `[{"year":1,"median":2.25},{"year":2,"median":2},{"year":3,"median":2},{"year":5,"median":1.75},{"year":10,"median":1.75},{"year":20,"median":2},{"year":30,"median":2}]`
- **rosterStorytellingByYear:** `[{"year":1,"median":46.239189312718366},{"year":2,"median":40.15503965720344},{"year":3,"median":35.79123759162435},{"year":5,"median":30.56899470897536},{"year":10,"median":27.519040208520867},{"year":20,"median":29.60580462052752},{"year":30,"median":28.795681903658622}]`
- **rosterPersonaByYear:** `[{"year":1,"median":51.13211330113987},{"year":2,"median":49.73924634815239},{"year":3,"median":48.32908255738639},{"year":5,"median":48.14340197477137},{"year":10,"median":49.68850147877087},{"year":20,"median":53.14327872872432},{"year":30,"median":51.38802352501672}]`
- **rosterCareerMatchesByYear:** `[{"year":1,"median":2745},{"year":2,"median":2545},{"year":3,"median":1908},{"year":5,"median":735},{"year":10,"median":850},{"year":20,"median":945},{"year":30,"median":915}]`
- **buzzByYear:** `[{"year":1,"median":0.016585736977942217},{"year":2,"median":-0.013286824009418035},{"year":3,"median":-0.021048482527467844},{"year":5,"median":-0.02830117911788116},{"year":10,"median":-0.028571410991200842},{"year":20,"median":-0.00347779606444336},{"year":30,"median":-0.009674914562348001}]`
- **popularityByYear:** `[{"year":1,"median":50.657707850483234},{"year":2,"median":49.81323118809773},{"year":3,"median":48.80829416113889},{"year":5,"median":47.578635906267614},{"year":10,"median":47.24133696985497},{"year":20,"median":48.58719264574513},{"year":30,"median":48.29127379285479}]`
- **finishShares:** `{"clean":0.5180840408565226,"dirty":0.32472789412452796,"dq":0.15708096025904597,"no_contest":0.0001071047599034378}`
- **fiveStarsByKind:** `{"loop":159,"big":15,"tentpole":126}`
- **fiveStarsTopSeeds:** `[{"seed":66,"outsideTentpoles":172,"tentpole":11},{"seed":26,"outsideTentpoles":1,"tentpole":0},{"seed":75,"outsideTentpoles":1,"tentpole":6},{"seed":1,"outsideTentpoles":0,"tentpole":1},{"seed":2,"outsideTentpoles":0,"tentpole":2}]`
- **byMonthPerTerritoryYear:** `[{"month":1,"blowoffs":2.6274874409537374,"promos":46.33719727075054,"cleanProgram":42.48388693109395,"meanProgramE":4.519659924757438},{"month":2,"blowoffs":1.2648121766514209,"promos":50.11759766064332,"cleanProgram":33.508945040113964,"meanProgramE":4.414060323709639},{"month":3,"blowoffs":2.419284696708405,"promos":60.64899152732998,"cleanProgram":41.5403464047387,"meanProgramE":4.671516576042046},{"month":4,"blowoffs":2.797090800029992,"promos":45.80109469895778,"cleanProgram":42.56888355702182,"meanProgramE":4.807980715589756},{"month":5,"blowoffs":1.1228912049186472,"promos":50.490335157831595,"cleanProgram":32.97635150333658,"meanProgramE":4.46658475783089},{"month":6,"blowoffs":2.557306740646322,"promos":59.85906875609207,"cleanProgram":41.789097998050536,"meanProgramE":4.720963609338272},{"month":7,"blowoffs":2.779545624953138,"promos":45.76756391992202,"cleanProgram":43.149044012896454,"meanProgramE":4.798274089208629},{"month":8,"blowoffs":1.1205518482417336,"promos":50.385843892929444,"cleanProgram":33.48555147334483,"meanProgramE":4.494985142127706},{"month":9,"blowoffs":2.547559421159181,"promos":59.721046712154156,"cleanProgram":42.20706305765914,"meanProgramE":4.7286712903517305},{"month":10,"blowoffs":2.7643398065531977,"promos":45.59562120416885,"cleanProgram":43.285116592936944,"meanProgramE":4.810330332237946},{"month":11,"blowoffs":0.6741246157306741,"promos":52.026512709005026,"cleanProgram":33.285926370248184,"meanProgramE":4.527804945741266},{"month":12,"blowoffs":2.710144710204694,"promos":58.724480767788855,"cleanProgram":44.218519907025566,"meanProgramE":4.813574351270238}]`
- **refusalChecksByBand:** `{"<40":132,"40-69":19614,"70+":295213}`
- **refusalsByBand:** `{"<40":12,"40-69":584,"70+":2297}`
- **wrestlerYearsByBand:** `{"<40":129.42307692307693,"40-69":2323.519230769231,"70+":29089.403846153848}`

## Benchmark

120 runs on 4 worker threads in 87 s wall time; median 3.10 s per 30-year world per worker, summary mode (Intel(R) Xeon(R) Processor @ 2.10GHz, 4 cores, Node v22.23.5). Target: 1–2 s per 30-year world (brief §7).

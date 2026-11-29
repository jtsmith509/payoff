# Payoff M1a — calibration report

Scenario `standard-1950s`, engine 0.13.0, ruleset formula-spec-0.3, constants `d577725c54f32cf357bbd7a689efa31a6ec3ee716e07764b59652ff0dd2ad9fc`.
100 seeds × 30 years on the real AI (owner pricing), 2592 territory-years; 20 fixed-price runs; controlled reruns on 20 seeds each. Fixed staff (spec §2.4).

**Summary:** 23 measures meet their target, 0 miss, 11 are reported without a numeric target, 1 are unavailable (each with its reason). Meeting the targets is not part of M1a's definition of done (brief §10): this report is the starting point for tuning with the designer.

## Every §11.2 measure

| Measure | Target | Measured | Counts / denominator | Status |
|---|---|---|---|---|
| Star distribution: median (ordinary cards) | 1.5–2.5★ | 2.00★ | 3775190 completed loop matches | ✅ meets |
| Star distribution: ≥ 4★ share (ordinary cards) | 2–5% | 2.60% | 98144 / 3775190 | ✅ meets |
| 5★ rate, territory-wide (all shows) | ≤ 0.5% | 0.009% | 346 / 3957252 completed matches | ✅ meets |
| Tentpole peak: a 5★ match at an elite tentpole | 10–25% of eligible tentpoles (D111) | 18.1% | 39 / 216 eligible tentpoles (top decile of Prestige among seeds that year, year ≥ 5) | ✅ meets |
| Tentpole peak: ordinary promotions | < 5% | 4.7% | 92 / 1972 other tentpoles, year ≥ 5 | ✅ meets |
| Tentpole peak: a 5★ main event (elite · ordinary) | reported | 12.0% · 3.8% | 26 / 216 elite and 75 / 1972 ordinary tentpoles, year ≥ 5 | ℹ️ reported |
| Perfect card: ≥ 2 five-star matches at an elite tentpole | a rare legend (reported) | 0.5% | 1 / 216 eligible tentpoles (top decile of Prestige among seeds that year, year ≥ 5) | ℹ️ reported |
| Perfect card: ordinary promotions | < 2% | 0.1% | 1 / 1972 other tentpoles, year ≥ 5 | ✅ meets |
| Concentration: 5★ main event when ≥ 80% of focus is on it (non-elite) | 5–15% of such big shows; undercard ≥ 0.5★ lower | 7.7%; undercard -0.23★ vs unconcentrated | 1 / 13 concentrated big shows; undercard compared on 13 | ⚪ unavailable: not comparable in live runs: under O98 the booker splits the tentpole 50/50, so the 13 big shows with ≥ 80% focus on the main event are exceptions (a headliner drops out), set against ordinary big shows; it needs a paired same-card experiment |
| Backstage refusals per territory-year | a few per year | 1.13 | 2921 refusals in 2592 territory-years | ✅ meets |
| Refusals by Do Business band (concentrated below 40) | concentrated in DB < 40 | <40: 13.04% (21/161) · 40-69: 2.99% (588/19687) · 70+: 0.78% (2312/297746) | refusals / eligible refusal checks by the loser's Do Business at the start of the week | ✅ meets |
| Trustworthy wrestlers (DB ≥ 70): refusals per wrestler-decade | < 1 | 0.788 | 2312 refusals in 29330 wrestler-years at DB ≥ 70 | ✅ meets |
| In-ring double-crosses per territory-year | once every 5–10 years (0.10–0.20 a year) | 0.155 | 402 double-crosses in 2592 territory-years | ✅ meets |
| Double-crosses per called bluff | reported (almost all double-crosses follow a called bluff) | 19.8% | 402 / 2032 called bluffs | ℹ️ reported |
| Unannounced double-crosses | essentially never | 0.0003% | 11 / 3957252 completed matches | ✅ meets |
| Blown finishes (no contests) | reported | 0.0104% | 413 / 3957665 matches | ℹ️ reported |
| Career length to retirement, school recruits (controlled aging test, median) | 14–22 years | 19.6 years | controlled aging test: 2000 school recruits, 5 nights a week of 12-minute matches, no departures, releases or folds | ✅ meets |
| Career length to retirement, school recruits (controlled aging test, 90th percentile) | ≥ 25 years | 27.8 years | controlled aging test: 2000 school recruits, 5 nights a week of 12-minute matches, no departures, releases or folds | ✅ meets |
| Live careers, school recruits: exits by kind, tenure to any exit (KM median), retired by 25 years (competing outcomes); appearances per wrestler-year | reported (D112) | 2.8 years to any exit; 11.3% retired by 25 years; 248 appearances a year | 5143 signed school recruits; exits: retirement 351 · release 179 · departure 3687 · fold 116 · censored 810; folds count as exits, careers still running at the horizon are censored | ℹ️ reported |
| "Other" recruits reaching top-quartile Star Power (of signed) | ≈ 15% | 18.3% | 231 / 1260 signed "other" recruits; unsigned expiries 47079 of 53752 arrivals | ✅ meets |
| Occupancy at launch (year 1), circuit-wide, owner pricing | 40–80% | 79.2% | attendance / capacity over every show in year 1, 100 runs | ✅ meets |
| Occupancy after Prestige matures (year ≥ 5), owner pricing | 40–80% | 67.8% | by town over the whole run: T-A 93% · T-B 62% · T-C 51% · T-D 43% · T-E 34% | ✅ meets |
| Occupancy at fixed prices ($1.50), years 1 and ≥ 5 | reported (the target is owner-priced occupancy, D101) | 82.4% → 81.9% | 20 fixed-price runs (same seeds, owner never reprices) | ℹ️ reported |
| Heat: pre-blowoff lift at B ≈ 1.10 (quality / draw) | ≈ +25% quality / +45% draw | +27% / +50% (all blowoffs: +29% / +53%) | 27415 blowoffs with B in [1.08, 1.12] of 65645 | ✅ meets |
| Heat: E falls ≥ 50% after a blowoff | E drops ≥ 50% | 99.8% of blowoffs spend ≥ 50% of E (median 50%) | 65645 blowoffs; measured against the E built up that week (buildup comes first, brief §3a); against the week's opening E the median after/before is 0.52 | ✅ meets |
| Feuds: weeks from program start to blowoff (median) | 4–10 weeks | 8 weeks (p10 5, p90 9) | 65645 blowoffs; programs ending by staleness 3.6% of 161994 (apart before MAX_RUN 90536) | ✅ meets |
| Top Star Power: top-1 / median of top-10 (year ≥ 3, ≥ 10 eligible) | ≥ 2× | 5.83× median (p10 3.34×); top main-eventer's share 58% | 2360 of 2384 territory-years had ≥ 10 active wrestlers | ✅ meets |
| Town popularity stays within 35–75 (year-end, every town) | within 35–75 for a competent promotion | 100.0% within; median 48 (p10 45, p90 53) | 12920 town-years | ✅ meets |
| Promotion reputation at year end (every town · the tentpole town) | reported (O103) | median 51 (p10 44, p90 54) · T-A median 51 (p10 44) | 12920 town-years | ℹ️ reported |
| December event budgets committed (median overall and by archetype) | reported (O103) | 89.6% of years; median $8,852 (p90 $29,571); old_schooler $7,588 · money_man $6,680 · showman $16,646 · expansionist $8,435 | 2317 budgets in 2586 years that reached the commitment week; 2317 of those tentpoles ran | ℹ️ reported |
| Promise gap: delivered − promised stars, by show kind and promotion spend (mean; share short; shows) | reported (O104) | big $300–1k: 0.14★ (32.6% short; 28509) · loop $300–1k: 0.12★ (34.8% short; 642717) · tentpole $1k–5k: 0.22★ (26.9% short; 1239) · tentpole $300–1k: 0.20★ (25.3% short; 742) · tentpole ≥$5k: 0.08★ (38.5% short; 603) | every show with a rated advertised match or a cancellation | ℹ️ reported |
| Town popularity after a double-cross (52 weeks later vs before) | a mishandled one visibly dents a town for a year or more | median change 1.7 | 395 incidents with 52 weeks of follow-up | ℹ️ reported |
| Survival to the horizon: competent owners (Business Sense ≥ 50) | most seeds survive 30 years | 93.4% | 57 / 61 runs; by archetype: old_schooler 16/28 · money_man 24/26 · showman 22/25 · expansionist 19/21 | ✅ meets |
| Weak owners (Business Sense < 50): folds at launch (years 1–2) and in years 3–15 | ≤ 10% fold in years 1–2; 20–50% fold in years 3–15 (D112) | 15 of 39 folded: years 1–2 0 (0.0%) · 3–4 1 · 5–15 13 · 16+ 1; years 3–15 35.9% | weak owners' fold weeks: 281, 574, 235, 117, 650, 319, 343, 228, 343, 252, 247, 423, 521, 677, 1502 | ✅ meets |
| Roster shortages and emergency cards (reported apart from survival) | reported | 9 shortage cards, 0 cancelled shows | 2592 territory-years | ℹ️ reported |

## Diagnosis of the misses

For each missed target: the evidence, which side of the target it misses on, and candidate drivers. Every number is computed from these runs or their constants. Drivers are hypotheses unless a controlled rerun (one constant changed, same seeds) is cited.

### Other findings for tuning (not §11.2 targets)

- **The year-1 peak (D78, O76).** Year 1 beats the mature territory: the announcer metric 5295 against 4684. Roster median career matches: y1 2785, y2 2550, y3 1982, y5 770, y10 843, y20 971, y30 880. Method B scores years against earlier ones, so a year-1 peak pushes owners' and announcers' scores down; the designer's ruling is to fix the starting world rather than the scoring rule.

## Supporting series

- **profitByYear:** `[{"year":1,"median":36823.56},{"year":2,"median":65668.16},{"year":3,"median":49768.06},{"year":5,"median":46605.37},{"year":10,"median":35606.5},{"year":20,"median":61620.95},{"year":30,"median":43538.96}]`
- **announcerByYear:** `[{"year":1,"median":5295.446260387582},{"year":2,"median":4722.0499796843715},{"year":3,"median":4486.759852714411},{"year":5,"median":4147.24157421114},{"year":10,"median":4189.8460261469545},{"year":20,"median":4704.447174764019},{"year":30,"median":4684.10987713889}]`
- **prestigeByYear:** `[{"year":1,"median":718.3850060613944},{"year":2,"median":1238.253399110478},{"year":3,"median":1630.0456970850507},{"year":5,"median":2165.9392975100604},{"year":10,"median":2922.9001097537302},{"year":20,"median":3627.708466544919},{"year":30,"median":3802.3517845499246}]`
- **doBusinessMedianByYear:** `[{"year":1,"median":76.54925108964581},{"year":5,"median":87.19177374059771},{"year":10,"median":86.7654494193363},{"year":20,"median":87.58302772352492},{"year":30,"median":88.25402555189719}]`
- **loyaltyByYear:** `[{"year":1,"median":36.16394542915292,"p10":23.699037122916994},{"year":5,"median":36.93323841593041,"p10":24.14476680112526},{"year":10,"median":40.352336189914844,"p10":24.4090643589561},{"year":20,"median":41.33731436376473,"p10":26.720390862375776},{"year":30,"median":40.306449164350006,"p10":26.547261896553596}]`
- **finalCashMedian:** `1417020.03`
- **exitsOfSignedRecruits:** `{"retirement":402,"release":242,"departure":4620,"fold":136,"censored":1003}`
- **loopStarsMedianByYear:** `[{"year":1,"median":2.25},{"year":2,"median":2.25},{"year":3,"median":2},{"year":5,"median":1.75},{"year":10,"median":1.75},{"year":20,"median":2},{"year":30,"median":2}]`
- **rosterStorytellingByYear:** `[{"year":1,"median":46.05587549316008},{"year":2,"median":40.28839236156696},{"year":3,"median":35.742314332540545},{"year":5,"median":30.541488053807765},{"year":10,"median":27.664938395236852},{"year":20,"median":30.062050892991962},{"year":30,"median":28.795681903658622}]`
- **rosterPersonaByYear:** `[{"year":1,"median":50.901460554890676},{"year":2,"median":49.73924634815239},{"year":3,"median":48.23919138536135},{"year":5,"median":47.88075915463675},{"year":10,"median":49.68850147864383},{"year":20,"median":53.37373063386694},{"year":30,"median":51.86146902030326}]`
- **rosterCareerMatchesByYear:** `[{"year":1,"median":2785},{"year":2,"median":2550},{"year":3,"median":1982},{"year":5,"median":770},{"year":10,"median":843},{"year":20,"median":971},{"year":30,"median":880}]`
- **buzzByYear:** `[{"year":1,"median":0.014411889542474354},{"year":2,"median":-0.010757375867823498},{"year":3,"median":-0.023202235075344777},{"year":5,"median":-0.0348956225758857},{"year":10,"median":-0.030474613001029095},{"year":20,"median":-0.005659267602351},{"year":30,"median":-0.0073840125286526006}]`
- **popularityByYear:** `[{"year":1,"median":50.75538563721477},{"year":2,"median":49.89867091271145},{"year":3,"median":48.790679390917205},{"year":5,"median":47.53009809015108},{"year":10,"median":47.28097046626366},{"year":20,"median":48.78858656767574},{"year":30,"median":48.441009686327355}]`
- **finishShares:** `{"clean":0.5164626111608739,"dirty":0.3256248318137083,"dq":0.15780820256388553,"no_contest":0.00010435446153224187}`
- **fiveStarsByKind:** `{"loop":195,"big":18,"tentpole":133}`
- **fiveStarsTopSeeds:** `[{"seed":66,"outsideTentpoles":172,"tentpole":11},{"seed":49,"outsideTentpoles":36,"tentpole":4},{"seed":24,"outsideTentpoles":1,"tentpole":8},{"seed":26,"outsideTentpoles":1,"tentpole":0},{"seed":34,"outsideTentpoles":1,"tentpole":2}]`
- **byMonthPerTerritoryYear:** `[{"month":1,"blowoffs":2.6238850714593136,"promos":46.357489500007425,"cleanProgram":42.2823644647601,"meanProgramE":4.537306631283373},{"month":2,"blowoffs":1.2756711832712486,"promos":50.087650821448186,"cleanProgram":33.49775159169499,"meanProgramE":4.418342879566846},{"month":3,"blowoffs":2.412816669387513,"promos":60.60750063074161,"cleanProgram":41.23088110891795,"meanProgramE":4.672587160720103},{"month":4,"blowoffs":2.789807215683947,"promos":45.779463053383004,"cleanProgram":42.212136952553394,"meanProgramE":4.803397431718647},{"month":5,"blowoffs":1.1093631735949303,"promos":50.525608109110884,"cleanProgram":32.875350618126774,"meanProgramE":4.464019695913648},{"month":6,"blowoffs":2.5474837120256453,"promos":59.831139341951,"cleanProgram":41.43847672192458,"meanProgramE":4.714348749346155},{"month":7,"blowoffs":2.782475772101928,"promos":45.69920303943248,"cleanProgram":43.01550882296197,"meanProgramE":4.7995977782461425},{"month":8,"blowoffs":1.100488268206171,"promos":50.30952345616717,"cleanProgram":33.103397100072726,"meanProgramE":4.483603337742381},{"month":9,"blowoffs":2.5501847701874416,"promos":59.68643979756905,"cleanProgram":41.8733470859738,"meanProgramE":4.718826552101071},{"month":10,"blowoffs":2.7608673068075573,"promos":45.63013312358083,"cleanProgram":43.166768080022564,"meanProgramE":4.7938979893825024},{"month":11,"blowoffs":0.677193867707514,"promos":52.08218934120895,"cleanProgram":32.92281206868405,"meanProgramE":4.516667378477443},{"month":12,"blowoffs":2.699900565441297,"promos":58.775797331591995,"cleanProgram":43.875217049316575,"meanProgramE":4.818059755886401}]`
- **refusalChecksByBand:** `{"<40":161,"40-69":19687,"70+":297746}`
- **refusalsByBand:** `{"<40":21,"40-69":588,"70+":2312}`
- **wrestlerYearsByBand:** `{"<40":128.6153846153846,"40-69":2311.846153846154,"70+":29330.21153846154}`

## Benchmark

120 runs on 4 worker threads in 131 s wall time; median 5.46 s per 30-year world per worker, summary mode (Intel(R) Xeon(R) Processor @ 2.30GHz, 4 cores, Node v22.23.5). Target: 1–2 s per 30-year world (brief §7).

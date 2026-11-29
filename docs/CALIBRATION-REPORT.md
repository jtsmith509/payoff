# Payoff M1a — calibration report

Scenario `standard-1950s`, engine 0.12.0, ruleset formula-spec-0.3, constants `d577725c54f32cf357bbd7a689efa31a6ec3ee716e07764b59652ff0dd2ad9fc`.
100 seeds × 30 years on the real AI (owner pricing), 2592 territory-years; 20 fixed-price runs; controlled reruns on 20 seeds each. Fixed staff (spec §2.4).

**Summary:** 23 measures meet their target, 0 miss, 11 are reported without a numeric target, 1 are unavailable (each with its reason). Meeting the targets is not part of M1a's definition of done (brief §10): this report is the starting point for tuning with the designer.

## Every §11.2 measure

| Measure | Target | Measured | Counts / denominator | Status |
|---|---|---|---|---|
| Star distribution: median (ordinary cards) | 1.5–2.5★ | 2.00★ | 3775246 completed loop matches | ✅ meets |
| Star distribution: ≥ 4★ share (ordinary cards) | 2–5% | 2.62% | 98820 / 3775246 | ✅ meets |
| 5★ rate, territory-wide (all shows) | ≤ 0.5% | 0.009% | 348 / 3957312 completed matches | ✅ meets |
| Tentpole peak: a 5★ match at an elite tentpole | 10–25% of eligible tentpoles (D111) | 18.1% | 39 / 216 eligible tentpoles (top decile of Prestige among seeds that year, year ≥ 5) | ✅ meets |
| Tentpole peak: ordinary promotions | < 5% | 4.8% | 94 / 1972 other tentpoles, year ≥ 5 | ✅ meets |
| Tentpole peak: a 5★ main event (elite · ordinary) | reported | 12.0% · 3.9% | 26 / 216 elite and 77 / 1972 ordinary tentpoles, year ≥ 5 | ℹ️ reported |
| Perfect card: ≥ 2 five-star matches at an elite tentpole | a rare legend (reported) | 0.5% | 1 / 216 eligible tentpoles (top decile of Prestige among seeds that year, year ≥ 5) | ℹ️ reported |
| Perfect card: ordinary promotions | < 2% | 0.1% | 1 / 1972 other tentpoles, year ≥ 5 | ✅ meets |
| Concentration: 5★ main event when ≥ 80% of focus is on it (non-elite) | 5–15% of such big shows; undercard ≥ 0.5★ lower | 0.0%; undercard -0.26★ vs unconcentrated | 0 / 12 concentrated big shows; undercard compared on 12 | ⚪ unavailable: not comparable in live runs: under O98 the booker splits the tentpole 50/50, so the 12 big shows with ≥ 80% focus on the main event are exceptions (a headliner drops out), set against ordinary big shows; it needs a paired same-card experiment |
| Backstage refusals per territory-year | a few per year | 1.13 | 2919 refusals in 2592 territory-years | ✅ meets |
| Refusals by Do Business band (concentrated below 40) | concentrated in DB < 40 | <40: 12.50% (19/152) · 40-69: 2.96% (581/19654) · 70+: 0.78% (2319/297789) | refusals / eligible refusal checks by the loser's Do Business at the start of the week | ✅ meets |
| Trustworthy wrestlers (DB ≥ 70): refusals per wrestler-decade | < 1 | 0.791 | 2319 refusals in 29333 wrestler-years at DB ≥ 70 | ✅ meets |
| In-ring double-crosses per territory-year | once every 5–10 years (0.10–0.20 a year) | 0.153 | 397 double-crosses in 2592 territory-years | ✅ meets |
| Double-crosses per called bluff | reported (almost all double-crosses follow a called bluff) | 19.6% | 397 / 2030 called bluffs | ℹ️ reported |
| Unannounced double-crosses | essentially never | 0.0003% | 11 / 3957312 completed matches | ✅ meets |
| Blown finishes (no contests) | reported | 0.0103% | 408 / 3957720 matches | ℹ️ reported |
| Career length to retirement, school recruits (controlled aging test, median) | 14–22 years | 19.6 years | controlled aging test: 2000 school recruits, 5 nights a week of 12-minute matches, no departures, releases or folds | ✅ meets |
| Career length to retirement, school recruits (controlled aging test, 90th percentile) | ≥ 25 years | 27.8 years | controlled aging test: 2000 school recruits, 5 nights a week of 12-minute matches, no departures, releases or folds | ✅ meets |
| Live careers, school recruits: exits by kind, tenure to any exit (KM median), retired by 25 years (competing outcomes); appearances per wrestler-year | reported (D112) | 2.8 years to any exit; 11.3% retired by 25 years; 248 appearances a year | 5139 signed school recruits; exits: retirement 351 · release 179 · departure 3686 · fold 116 · censored 807; folds count as exits, careers still running at the horizon are censored | ℹ️ reported |
| "Other" recruits reaching top-quartile Star Power (of signed) | ≈ 15% | 18.4% | 232 / 1260 signed "other" recruits; unsigned expiries 47074 of 53748 arrivals | ✅ meets |
| Occupancy at launch (year 1), circuit-wide, owner pricing | 40–80% | 79.2% | attendance / capacity over every show in year 1, 100 runs | ✅ meets |
| Occupancy after Prestige matures (year ≥ 5), owner pricing | 40–80% | 67.8% | by town over the whole run: T-A 93% · T-B 62% · T-C 51% · T-D 43% · T-E 34% | ✅ meets |
| Occupancy at fixed prices ($1.50), years 1 and ≥ 5 | reported (the target is owner-priced occupancy, D101) | 82.4% → 82.0% | 20 fixed-price runs (same seeds, owner never reprices) | ℹ️ reported |
| Heat: pre-blowoff lift at B ≈ 1.10 (quality / draw) | ≈ +25% quality / +45% draw | +27% / +50% (all blowoffs: +29% / +53%) | 27404 blowoffs with B in [1.08, 1.12] of 65720 | ✅ meets |
| Heat: E falls ≥ 50% after a blowoff | E drops ≥ 50% | 99.8% of blowoffs spend ≥ 50% of E (median 50%) | 65720 blowoffs; measured against the E built up that week (buildup comes first, brief §3a); against the week's opening E the median after/before is 0.52 | ✅ meets |
| Feuds: weeks from program start to blowoff (median) | 4–10 weeks | 8 weeks (p10 5, p90 9) | 65720 blowoffs; programs ending by staleness 3.6% of 161954 (apart before MAX_RUN 90420) | ✅ meets |
| Top Star Power: top-1 / median of top-10 (year ≥ 3, ≥ 10 eligible) | ≥ 2× | 5.81× median (p10 3.35×); top main-eventer's share 58% | 2360 of 2384 territory-years had ≥ 10 active wrestlers | ✅ meets |
| Town popularity stays within 35–75 (year-end, every town) | within 35–75 for a competent promotion | 100.0% within; median 48 (p10 45, p90 53) | 12920 town-years | ✅ meets |
| Promotion reputation at year end (every town · the tentpole town) | reported (O103) | median 51 (p10 44, p90 54) · T-A median 51 (p10 44) | 12920 town-years | ℹ️ reported |
| December event budgets committed (median overall and by archetype) | reported (O103) | 89.6% of years; median $8,871 (p90 $29,571); old_schooler $7,588 · money_man $6,680 · showman $16,646 · expansionist $8,435 | 2317 budgets in 2586 years that reached the commitment week; 2317 of those tentpoles ran | ℹ️ reported |
| Promise gap: delivered − promised stars, by show kind and promotion spend (mean; share short; shows) | reported (O104) | big $300–1k: 0.14★ (32.7% short; 28509) · loop $300–1k: 0.12★ (34.9% short; 642717) · tentpole $1k–5k: 0.22★ (27.3% short; 1239) · tentpole $300–1k: 0.20★ (25.3% short; 742) · tentpole ≥$5k: 0.07★ (38.3% short; 603) | every show with a rated advertised match or a cancellation | ℹ️ reported |
| Town popularity after a double-cross (52 weeks later vs before) | a mishandled one visibly dents a town for a year or more | median change 1.7 | 392 incidents with 52 weeks of follow-up | ℹ️ reported |
| Survival to the horizon: competent owners (Business Sense ≥ 50) | most seeds survive 30 years | 93.4% | 57 / 61 runs; by archetype: old_schooler 16/28 · money_man 24/26 · showman 22/25 · expansionist 19/21 | ✅ meets |
| Weak owners (Business Sense < 50): folds at launch (years 1–2) and in years 3–15 | ≤ 10% fold in years 1–2; 20–50% fold in years 3–15 (D112) | 15 of 39 folded: years 1–2 0 (0.0%) · 3–4 1 · 5–15 13 · 16+ 1; years 3–15 35.9% | weak owners' fold weeks: 281, 574, 235, 117, 650, 319, 343, 228, 343, 252, 247, 423, 521, 677, 1502 | ✅ meets |
| Roster shortages and emergency cards (reported apart from survival) | reported | 9 shortage cards, 0 cancelled shows | 2592 territory-years | ℹ️ reported |

## Diagnosis of the misses

For each missed target: the evidence, which side of the target it misses on, and candidate drivers. Every number is computed from these runs or their constants. Drivers are hypotheses unless a controlled rerun (one constant changed, same seeds) is cited.

### Other findings for tuning (not §11.2 targets)

- **The year-1 peak (D78, O76).** Year 1 beats the mature territory: the announcer metric 5295 against 4689. Roster median career matches: y1 2785, y2 2550, y3 1982, y5 770, y10 843, y20 995, y30 880. Method B scores years against earlier ones, so a year-1 peak pushes owners' and announcers' scores down; the designer's ruling is to fix the starting world rather than the scoring rule.

## Supporting series

- **profitByYear:** `[{"year":1,"median":36823.56},{"year":2,"median":65668.16},{"year":3,"median":49768.06},{"year":5,"median":46605.37},{"year":10,"median":35606.5},{"year":20,"median":60234.06},{"year":30,"median":43538.96}]`
- **announcerByYear:** `[{"year":1,"median":5295.446260387582},{"year":2,"median":4722.0499796843715},{"year":3,"median":4486.759852714411},{"year":5,"median":4142.877499266342},{"year":10,"median":4189.8460261469545},{"year":20,"median":4693.95530169346},{"year":30,"median":4688.773793914805}]`
- **prestigeByYear:** `[{"year":1,"median":718.3850060613944},{"year":2,"median":1238.253399110478},{"year":3,"median":1630.0456970850507},{"year":5,"median":2138.994998086489},{"year":10,"median":2912.180982455155},{"year":20,"median":3627.708466544919},{"year":30,"median":3813.951538350476}]`
- **doBusinessMedianByYear:** `[{"year":1,"median":76.54925108964581},{"year":5,"median":87.30737398035785},{"year":10,"median":86.7654494193363},{"year":20,"median":87.86424516023305},{"year":30,"median":88.25402555189719}]`
- **loyaltyByYear:** `[{"year":1,"median":36.16394542915292,"p10":23.699037122916994},{"year":5,"median":36.67192995970589,"p10":23.895046441671223},{"year":10,"median":40.352336189914844,"p10":24.001596741362484},{"year":20,"median":41.08969557906515,"p10":26.720390862375776},{"year":30,"median":40.82923898692033,"p10":26.77088345611609}]`
- **finalCashMedian:** `1417020.03`
- **exitsOfSignedRecruits:** `{"retirement":401,"release":242,"departure":4618,"fold":136,"censored":1002}`
- **loopStarsMedianByYear:** `[{"year":1,"median":2.25},{"year":2,"median":2.25},{"year":3,"median":2},{"year":5,"median":1.75},{"year":10,"median":1.75},{"year":20,"median":2},{"year":30,"median":2}]`
- **rosterStorytellingByYear:** `[{"year":1,"median":46.05587549316008},{"year":2,"median":40.28839236156696},{"year":3,"median":35.742314332540545},{"year":5,"median":30.541488053807765},{"year":10,"median":27.664938395236852},{"year":20,"median":30.141786378957864},{"year":30,"median":29.314413425617822}]`
- **rosterPersonaByYear:** `[{"year":1,"median":50.901460554890676},{"year":2,"median":49.73924634815239},{"year":3,"median":48.23919138536135},{"year":5,"median":48.14340197477137},{"year":10,"median":49.68850147864383},{"year":20,"median":53.37418358871577},{"year":30,"median":51.81347250595585}]`
- **rosterCareerMatchesByYear:** `[{"year":1,"median":2785},{"year":2,"median":2550},{"year":3,"median":1982},{"year":5,"median":770},{"year":10,"median":843},{"year":20,"median":995},{"year":30,"median":880}]`
- **buzzByYear:** `[{"year":1,"median":0.014411889542474354},{"year":2,"median":-0.010757375867823498},{"year":3,"median":-0.023202235075344777},{"year":5,"median":-0.034257977402534064},{"year":10,"median":-0.030474613001029095},{"year":20,"median":-0.005659267602351},{"year":30,"median":-0.0073840125286526006}]`
- **popularityByYear:** `[{"year":1,"median":50.75538563721477},{"year":2,"median":49.89867091271145},{"year":3,"median":48.790679390917205},{"year":5,"median":47.53009809015108},{"year":10,"median":47.28097046626366},{"year":20,"median":48.864340468801565},{"year":30,"median":48.48295375401872}]`
- **finishShares:** `{"clean":0.5164961139241786,"dirty":0.32569787655518834,"dq":0.1577029198629514,"no_contest":0.00010308965768169552}`
- **fiveStarsByKind:** `{"loop":195,"big":18,"tentpole":135}`
- **fiveStarsTopSeeds:** `[{"seed":66,"outsideTentpoles":172,"tentpole":11},{"seed":49,"outsideTentpoles":36,"tentpole":4},{"seed":24,"outsideTentpoles":1,"tentpole":8},{"seed":26,"outsideTentpoles":1,"tentpole":0},{"seed":34,"outsideTentpoles":1,"tentpole":2}]`
- **byMonthPerTerritoryYear:** `[{"month":1,"blowoffs":2.62658612962111,"promos":46.351315652780464,"cleanProgram":42.321336875380304,"meanProgramE":4.539527041867039},{"month":2,"blowoffs":1.2756711832712486,"promos":50.081476974221225,"cleanProgram":33.442958697555696,"meanProgramE":4.415342400993252},{"month":3,"blowoffs":2.4162894584526797,"promos":60.607886496193295,"cleanProgram":41.26020688324602,"meanProgramE":4.671783960710257},{"month":4,"blowoffs":2.7909648120390025,"promos":45.787566227868396,"cleanProgram":42.218696665232045,"meanProgramE":4.803617395775819},{"month":5,"blowoffs":1.1139935590151526,"promos":50.50785829833336,"cleanProgram":32.93284457042787,"meanProgramE":4.466780785378673},{"month":6,"blowoffs":2.5474837120256453,"promos":59.822650302013926,"cleanProgram":41.51256288864814,"meanProgramE":4.715165105392843},{"month":7,"blowoffs":2.785948561167095,"promos":45.698431308529116,"cleanProgram":43.00238939760467,"meanProgramE":4.797165944052791},{"month":8,"blowoffs":1.1035751918196526,"promos":50.30334960894021,"cleanProgram":33.09143527107048,"meanProgramE":4.479491875783273},{"month":9,"blowoffs":2.5540434247042936,"promos":59.68605393211737,"cleanProgram":41.89379795491311,"meanProgramE":4.717234465225602},{"month":10,"blowoffs":2.7651118267760944,"promos":45.62164408364376,"cleanProgram":43.16561048366751,"meanProgramE":4.792638540175738},{"month":11,"blowoffs":0.6760362713524585,"promos":52.0783306866921,"cleanProgram":32.87612234903015,"meanProgramE":4.514033000636247},{"month":12,"blowoffs":2.7033733545064633,"promos":58.76885175346166,"cleanProgram":43.87483118386489,"meanProgramE":4.816791972135814}]`
- **refusalChecksByBand:** `{"<40":152,"40-69":19654,"70+":297789}`
- **refusalsByBand:** `{"<40":19,"40-69":581,"70+":2319}`
- **wrestlerYearsByBand:** `{"<40":124.67307692307692,"40-69":2310.6346153846152,"70+":29332.76923076923}`

## Benchmark

120 runs on 4 worker threads in 90 s wall time; median 3.15 s per 30-year world per worker, summary mode (Intel(R) Xeon(R) Processor @ 2.10GHz, 4 cores, Node v22.23.5). Target: 1–2 s per 30-year world (brief §7).

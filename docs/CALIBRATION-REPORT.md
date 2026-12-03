# Payoff M1a — calibration report

Scenario `standard-1950s`, engine 0.22.0, ruleset formula-spec-0.3, constants `d7a9db0097da3033e92028292637eb110a3d281609f43c7eeffcb43ae7e37117`.
100 seeds × 30 years on the real AI (owner pricing), 2585 territory-years; 20 fixed-price runs; controlled reruns on 100 seeds each. Fixed staff (spec §2.4).

**Summary:** 22 measures meet their target, 1 miss, 11 are reported without a numeric target, 1 are unavailable (each with its reason). Meeting the targets is not part of M1a's definition of done (brief §10): this report is the starting point for tuning with the designer.

## Every §11.2 measure

| Measure | Target | Measured | Counts / denominator | Status |
|---|---|---|---|---|
| Star distribution: median (ordinary cards) | 1.5–2.5★ | 2.00★ | 3763576 completed loop matches | ✅ meets |
| Star distribution: ≥ 4★ share (ordinary cards) | 2–5% | 2.21% | 83102 / 3763576 | ✅ meets |
| 5★ rate, territory-wide (all shows) | ≤ 0.5% | 0.005% | 202 / 3945096 completed matches | ✅ meets |
| Tentpole peak: a 5★ match at an elite tentpole | 10–25% of eligible tentpoles (D111) | 19.4% | 42 / 217 eligible tentpoles (top decile of Prestige among seeds that year, year ≥ 5) | ✅ meets |
| Tentpole peak: ordinary promotions | < 5% | 4.4% | 86 / 1963 other tentpoles, year ≥ 5 | ✅ meets |
| Tentpole peak: a 5★ main event (elite · ordinary) | reported | 17.1% · 3.7% | 37 / 217 elite and 73 / 1963 ordinary tentpoles, year ≥ 5 | ℹ️ reported |
| Perfect card: ≥ 2 five-star matches at an elite tentpole | a rare legend (reported) | 0.5% | 1 / 217 eligible tentpoles (top decile of Prestige among seeds that year, year ≥ 5) | ℹ️ reported |
| Perfect card: ordinary promotions | < 2% | 0.1% | 1 / 1963 other tentpoles, year ≥ 5 | ✅ meets |
| Concentration: 5★ main event when ≥ 80% of focus is on it (non-elite) | 5–15% of such big shows; undercard ≥ 0.5★ lower | 23.1%; undercard -0.22★ vs unconcentrated | 3 / 13 concentrated big shows; undercard compared on 13 | ⚪ unavailable: not comparable in live runs: under O98 the booker splits the tentpole 50/50, so the 13 big shows with ≥ 80% focus on the main event are exceptions (a headliner drops out), set against ordinary big shows; it needs a paired same-card experiment |
| Backstage refusals per territory-year | a few per year | 1.09 | 2807 refusals in 2585 territory-years | ✅ meets |
| Refusals by Do Business band (concentrated below 40) | concentrated in DB < 40 | <40: 17.42% (23/132) · 40-69: 2.94% (563/19143) · 70+: 0.75% (2221/297441) | refusals / eligible refusal checks by the loser's Do Business at the start of the week | ✅ meets |
| Trustworthy wrestlers (DB ≥ 70): refusals per wrestler-decade | < 1 | 0.758 | 2221 refusals in 29302 wrestler-years at DB ≥ 70 | ✅ meets |
| In-ring double-crosses per territory-year | once every 5–10 years (0.10–0.20 a year) | 0.151 | 391 double-crosses in 2585 territory-years | ✅ meets |
| Double-crosses per called bluff | reported (almost all double-crosses follow a called bluff) | 19.7% | 391 / 1981 called bluffs | ℹ️ reported |
| Unannounced double-crosses | essentially never | 0.0003% | 11 / 3945096 completed matches | ✅ meets |
| Blown finishes (no contests) | reported | 0.0102% | 402 / 3945498 matches | ℹ️ reported |
| Career length to retirement, school recruits (controlled aging test, median) | 14–22 years | 19.6 years | controlled aging test: 2000 school recruits, 5 nights a week of 12-minute matches, no departures, releases or folds | ✅ meets |
| Career length to retirement, school recruits (controlled aging test, 90th percentile) | ≥ 25 years | 27.8 years | controlled aging test: 2000 school recruits, 5 nights a week of 12-minute matches, no departures, releases or folds | ✅ meets |
| Live careers, school recruits: exits by kind, tenure to any exit (KM median), retired by 25 years (competing outcomes); appearances per wrestler-year | reported (D112) | 2.7 years to any exit; 13.0% retired by 25 years; 248 appearances a year | 5177 signed school recruits; exits: retirement 390 · release 236 · departure 3595 · fold 124 · censored 832; folds count as exits, careers still running at the horizon are censored | ℹ️ reported |
| "Other" recruits reaching top-quartile Star Power (of signed) | ≈ 15% | 18.1% | 226 / 1249 signed "other" recruits; unsigned expiries 46956 of 53689 arrivals | ✅ meets |
| Occupancy at launch (year 1), circuit-wide, owner pricing | 40–80% | 80.4% | attendance / capacity over every show in year 1, 100 runs | ❌ misses |
| Occupancy after Prestige matures (year ≥ 5), owner pricing | 40–80% | 67.9% | by town over the whole run: T-A 93% · T-B 62% · T-C 52% · T-D 43% · T-E 34% | ✅ meets |
| Occupancy at fixed prices ($1.50), years 1 and ≥ 5 | reported (the target is owner-priced occupancy, D101) | 82.8% → 82.4% | 20 fixed-price runs (same seeds, owner never reprices) | ℹ️ reported |
| Heat: pre-blowoff lift at B ≈ 1.10 (quality / draw) | ≈ +25% quality / +45% draw | +28% / +51% (all blowoffs: +29% / +55%) | 27544 blowoffs with B in [1.08, 1.12] of 65688 | ✅ meets |
| Heat: E falls ≥ 50% after a blowoff | E drops ≥ 50% | 99.8% of blowoffs spend ≥ 50% of E (median 50%) | 65688 blowoffs; measured against the E built up that week (buildup comes first, brief §3a); against the week's opening E the median after/before is 0.51 | ✅ meets |
| Feuds: weeks from program start to blowoff (median) | 4–10 weeks | 8 weeks (p10 5, p90 9) | 65688 blowoffs; programs ending by staleness 3.4% of 163097 (apart before MAX_RUN 91867) | ✅ meets |
| Top Star Power: top-1 / median of top-10 (year ≥ 3, ≥ 10 eligible) | ≥ 2× | 5.80× median (p10 3.30×); top main-eventer's share 58% | 2349 of 2378 territory-years had ≥ 10 active wrestlers | ✅ meets |
| Town popularity stays within 35–75 (year-end, every town) | within 35–75 for a competent promotion | 100.0% within; median 48 (p10 45, p90 53) | 12890 town-years | ✅ meets |
| Promotion reputation at year end (every town · the tentpole town) | reported (O103) | median 50 (p10 42, p90 54) · T-A median 50 (p10 42) | 12890 town-years | ℹ️ reported |
| December event budgets committed (median overall and by archetype) | reported (O103) | 89.3% of years; median $9,050 (p90 $29,888); old_schooler $8,606 · money_man $6,635 · showman $17,581 · expansionist $6,920 | 2303 budgets in 2580 years that reached the commitment week; 2303 of those tentpoles ran | ℹ️ reported |
| Promise gap: delivered − promised stars, by show kind and promotion spend (mean; share short; shows) | reported (O104) | big $300–1k: 0.11★ (37.7% short; 28438) · loop $300–1k: 0.09★ (39.9% short; 641044) · tentpole $1k–5k: 0.18★ (31.3% short; 1238) · tentpole $300–1k: 0.19★ (29.3% short; 758) · tentpole ≥$5k: 0.03★ (46.2% short; 582) | every show with a rated advertised match or a cancellation | ℹ️ reported |
| Town popularity after a double-cross (52 weeks later vs before) | a mishandled one visibly dents a town for a year or more | median change 1.4 | 391 incidents with 52 weeks of follow-up | ℹ️ reported |
| Survival to the horizon: competent owners (Business Sense ≥ 50) | most seeds survive 30 years | 93.4% | 57 / 61 runs; by archetype: old_schooler 16/28 · money_man 23/26 · showman 21/25 · expansionist 20/21 | ✅ meets |
| Weak owners (Business Sense < 50): folds at launch (years 1–2) and in years 3–15 | ≤ 10% fold in years 1–2; 20–50% fold in years 3–15 (D112) | 16 of 39 folded: years 1–2 0 (0.0%) · 3–4 1 · 5–15 13 · 16+ 2; years 3–15 35.9% | weak owners' fold weeks: 586, 548, 889, 766, 303, 147, 938, 272, 210, 592, 489, 416, 273, 313, 541, 662 | ✅ meets |
| Roster shortages and emergency cards (reported apart from survival) | reported | 18 shortage cards, 0 cancelled shows | 2585 territory-years | ℹ️ reported |

## Diagnosis of the misses

For each missed target: the evidence, which side of the target it misses on, and candidate drivers. Every number is computed from these runs or their constants. Drivers are hypotheses unless a controlled rerun that changes that one constant on the same seeds is cited; a rerun that changes several constants together tests a candidate setting and isn't attributed to any one of them.

### Occupancy at launch is too high

- **Evidence.** Occupancy at launch (year 1), circuit-wide, owner pricing: 80.4% (attendance / capacity over every show in year 1, 100 runs; target 40–80%).
- **Candidate setting (3 constants changed together; not attributable to any one).** `FINISH_BUILD_CLEAN` 0.9 → 1, `FINISH_BUILD_DIRTY` 1.05 → 1, `FINISH_BUILD_DQ` 1.1 → 1 on the same seeds: Occupancy at launch (year 1), circuit-wide, owner pricing 80.4% → 79.2%.
- **Candidate setting (3 constants changed together; not attributable to any one).** `FINISH_BUILD_CLEAN` 0.9 → 0.85, `FINISH_BUILD_DIRTY` 1.05 → 1, `FINISH_BUILD_DQ` 1.1 → 1.05 on the same seeds: Occupancy at launch (year 1), circuit-wide, owner pricing 80.4% → 80.2%.
- **Candidate setting (3 constants changed together; not attributable to any one).** `FINISH_BUILD_CLEAN` 0.9 → 0.88, `FINISH_BUILD_DIRTY` 1.05 → 1.02, `FINISH_BUILD_DQ` 1.1 → 1.07 on the same seeds: Occupancy at launch (year 1), circuit-wide, owner pricing 80.4% → 80.0%.

### Other findings for tuning (not §11.2 targets)

- **The year-1 peak (D78, O76).** Year 1 beats the mature territory: the announcer metric 5394 against 4463. Roster median career matches: y1 2830, y2 2471, y3 2125, y5 725, y10 885, y20 993, y30 1005. Method B scores years against earlier ones, so a year-1 peak pushes owners' and announcers' scores down; the designer's ruling is to fix the starting world rather than the scoring rule.

## Controlled reruns

Each rerun changes the constants listed, on the same seeds, everything else equal, and each row compares it with the baseline on those seeds. A row that changes one constant is causal for it; a row that changes several is a candidate setting.

| Change | Measure | Baseline | Variant |
|---|---|---|---|
| `FINISH_BUILD_CLEAN` 0.9 → 1, `FINISH_BUILD_DIRTY` 1.05 → 1, `FINISH_BUILD_DQ` 1.1 → 1 | Town popularity stays within 35–75 (year-end, every town) | 100.0% within; median 48 (p10 45, p90 53) | 100.0% within; median 48 (p10 45, p90 53) |
| `FINISH_BUILD_CLEAN` 0.9 → 1, `FINISH_BUILD_DIRTY` 1.05 → 1, `FINISH_BUILD_DQ` 1.1 → 1 | Occupancy at launch (year 1), circuit-wide, owner pricing | 80.4% | 79.2% |
| `FINISH_BUILD_CLEAN` 0.9 → 1, `FINISH_BUILD_DIRTY` 1.05 → 1, `FINISH_BUILD_DQ` 1.1 → 1 | Backstage refusals per territory-year | 1.09 | 1.13 |
| `FINISH_BUILD_CLEAN` 0.9 → 1, `FINISH_BUILD_DIRTY` 1.05 → 1, `FINISH_BUILD_DQ` 1.1 → 1 | In-ring double-crosses per territory-year | 0.151 | 0.155 |
| `FINISH_BUILD_CLEAN` 0.9 → 1, `FINISH_BUILD_DIRTY` 1.05 → 1, `FINISH_BUILD_DQ` 1.1 → 1 | Career length to retirement, school recruits (controlled aging test, median) | 19.6 years | 19.6 years |
| `FINISH_BUILD_CLEAN` 0.9 → 1, `FINISH_BUILD_DIRTY` 1.05 → 1, `FINISH_BUILD_DQ` 1.1 → 1 | Live careers, school recruits: exits by kind, tenure to any exit (KM median), retired by 25 years (competing outcomes); appearances per wrestler-year | 2.7 years to any exit; 13.0% retired by 25 years; 248 appearances a year | 2.8 years to any exit; 11.3% retired by 25 years; 248 appearances a year |
| `FINISH_BUILD_CLEAN` 0.9 → 1, `FINISH_BUILD_DIRTY` 1.05 → 1, `FINISH_BUILD_DQ` 1.1 → 1 | Occupancy after Prestige matures (year ≥ 5), owner pricing | 67.9% | 67.8% |
| `FINISH_BUILD_CLEAN` 0.9 → 1, `FINISH_BUILD_DIRTY` 1.05 → 1, `FINISH_BUILD_DQ` 1.1 → 1 | Star distribution: median (ordinary cards) | 2.00★ | 2.00★ |
| `FINISH_BUILD_CLEAN` 0.9 → 1, `FINISH_BUILD_DIRTY` 1.05 → 1, `FINISH_BUILD_DQ` 1.1 → 1 | Top Star Power: top-1 / median of top-10 (year ≥ 3, ≥ 10 eligible) | 5.80× median (p10 3.30×); top main-eventer's share 58% | 5.83× median (p10 3.34×); top main-eventer's share 58% |
| `FINISH_BUILD_CLEAN` 0.9 → 0.85, `FINISH_BUILD_DIRTY` 1.05 → 1, `FINISH_BUILD_DQ` 1.1 → 1.05 | Town popularity stays within 35–75 (year-end, every town) | 100.0% within; median 48 (p10 45, p90 53) | 100.0% within; median 48 (p10 45, p90 52) |
| `FINISH_BUILD_CLEAN` 0.9 → 0.85, `FINISH_BUILD_DIRTY` 1.05 → 1, `FINISH_BUILD_DQ` 1.1 → 1.05 | Occupancy at launch (year 1), circuit-wide, owner pricing | 80.4% | 80.2% |
| `FINISH_BUILD_CLEAN` 0.9 → 0.85, `FINISH_BUILD_DIRTY` 1.05 → 1, `FINISH_BUILD_DQ` 1.1 → 1.05 | Backstage refusals per territory-year | 1.09 | 1.13 |
| `FINISH_BUILD_CLEAN` 0.9 → 0.85, `FINISH_BUILD_DIRTY` 1.05 → 1, `FINISH_BUILD_DQ` 1.1 → 1.05 | In-ring double-crosses per territory-year | 0.151 | 0.183 |
| `FINISH_BUILD_CLEAN` 0.9 → 0.85, `FINISH_BUILD_DIRTY` 1.05 → 1, `FINISH_BUILD_DQ` 1.1 → 1.05 | Career length to retirement, school recruits (controlled aging test, median) | 19.6 years | 19.6 years |
| `FINISH_BUILD_CLEAN` 0.9 → 0.85, `FINISH_BUILD_DIRTY` 1.05 → 1, `FINISH_BUILD_DQ` 1.1 → 1.05 | Live careers, school recruits: exits by kind, tenure to any exit (KM median), retired by 25 years (competing outcomes); appearances per wrestler-year | 2.7 years to any exit; 13.0% retired by 25 years; 248 appearances a year | 2.7 years to any exit; 11.8% retired by 25 years; 248 appearances a year |
| `FINISH_BUILD_CLEAN` 0.9 → 0.85, `FINISH_BUILD_DIRTY` 1.05 → 1, `FINISH_BUILD_DQ` 1.1 → 1.05 | Occupancy after Prestige matures (year ≥ 5), owner pricing | 67.9% | 67.7% |
| `FINISH_BUILD_CLEAN` 0.9 → 0.85, `FINISH_BUILD_DIRTY` 1.05 → 1, `FINISH_BUILD_DQ` 1.1 → 1.05 | Star distribution: median (ordinary cards) | 2.00★ | 2.00★ |
| `FINISH_BUILD_CLEAN` 0.9 → 0.85, `FINISH_BUILD_DIRTY` 1.05 → 1, `FINISH_BUILD_DQ` 1.1 → 1.05 | Top Star Power: top-1 / median of top-10 (year ≥ 3, ≥ 10 eligible) | 5.80× median (p10 3.30×); top main-eventer's share 58% | 5.95× median (p10 3.36×); top main-eventer's share 60% |
| `FINISH_BUILD_CLEAN` 0.9 → 0.88, `FINISH_BUILD_DIRTY` 1.05 → 1.02, `FINISH_BUILD_DQ` 1.1 → 1.07 | Town popularity stays within 35–75 (year-end, every town) | 100.0% within; median 48 (p10 45, p90 53) | 100.0% within; median 48 (p10 45, p90 53) |
| `FINISH_BUILD_CLEAN` 0.9 → 0.88, `FINISH_BUILD_DIRTY` 1.05 → 1.02, `FINISH_BUILD_DQ` 1.1 → 1.07 | Occupancy at launch (year 1), circuit-wide, owner pricing | 80.4% | 80.0% |
| `FINISH_BUILD_CLEAN` 0.9 → 0.88, `FINISH_BUILD_DIRTY` 1.05 → 1.02, `FINISH_BUILD_DQ` 1.1 → 1.07 | Backstage refusals per territory-year | 1.09 | 1.15 |
| `FINISH_BUILD_CLEAN` 0.9 → 0.88, `FINISH_BUILD_DIRTY` 1.05 → 1.02, `FINISH_BUILD_DQ` 1.1 → 1.07 | In-ring double-crosses per territory-year | 0.151 | 0.180 |
| `FINISH_BUILD_CLEAN` 0.9 → 0.88, `FINISH_BUILD_DIRTY` 1.05 → 1.02, `FINISH_BUILD_DQ` 1.1 → 1.07 | Career length to retirement, school recruits (controlled aging test, median) | 19.6 years | 19.6 years |
| `FINISH_BUILD_CLEAN` 0.9 → 0.88, `FINISH_BUILD_DIRTY` 1.05 → 1.02, `FINISH_BUILD_DQ` 1.1 → 1.07 | Live careers, school recruits: exits by kind, tenure to any exit (KM median), retired by 25 years (competing outcomes); appearances per wrestler-year | 2.7 years to any exit; 13.0% retired by 25 years; 248 appearances a year | 2.7 years to any exit; 11.9% retired by 25 years; 248 appearances a year |
| `FINISH_BUILD_CLEAN` 0.9 → 0.88, `FINISH_BUILD_DIRTY` 1.05 → 1.02, `FINISH_BUILD_DQ` 1.1 → 1.07 | Occupancy after Prestige matures (year ≥ 5), owner pricing | 67.9% | 67.5% |
| `FINISH_BUILD_CLEAN` 0.9 → 0.88, `FINISH_BUILD_DIRTY` 1.05 → 1.02, `FINISH_BUILD_DQ` 1.1 → 1.07 | Star distribution: median (ordinary cards) | 2.00★ | 2.00★ |
| `FINISH_BUILD_CLEAN` 0.9 → 0.88, `FINISH_BUILD_DIRTY` 1.05 → 1.02, `FINISH_BUILD_DQ` 1.1 → 1.07 | Top Star Power: top-1 / median of top-10 (year ≥ 3, ≥ 10 eligible) | 5.80× median (p10 3.30×); top main-eventer's share 58% | 5.68× median (p10 3.20×); top main-eventer's share 58% |

## Supporting series

- **profitByYear:** `[{"year":1,"median":36140.83},{"year":2,"median":67801.78},{"year":3,"median":49793.23},{"year":5,"median":42866.09},{"year":10,"median":41973.94},{"year":20,"median":61286.27},{"year":30,"median":48499.04}]`
- **announcerByYear:** `[{"year":1,"median":5393.925407887267},{"year":2,"median":4776.648685433265},{"year":3,"median":4493.331594201183},{"year":5,"median":4210.399829184118},{"year":10,"median":4228.00272816909},{"year":20,"median":4463.278918816703},{"year":30,"median":4478.413287027126}]`
- **prestigeByYear:** `[{"year":1,"median":735.0200936912202},{"year":2,"median":1254.891842444628},{"year":3,"median":1647.5747536549038},{"year":5,"median":2168.906076960165},{"year":10,"median":2883.2202308736732},{"year":20,"median":3584.246531458479},{"year":30,"median":3770.1412529205872}]`
- **doBusinessMedianByYear:** `[{"year":1,"median":76.5335784800957},{"year":5,"median":85.79333921268538},{"year":10,"median":87.74947918677533},{"year":20,"median":89.26077432080871},{"year":30,"median":89.0737989140854}]`
- **loyaltyByYear:** `[{"year":1,"median":36.22606198559051,"p10":23.87262454599446},{"year":5,"median":36.98492503246501,"p10":23.223699235295683},{"year":10,"median":39.79265355830268,"p10":25.834612855262513},{"year":20,"median":40.502286159395666,"p10":26.56056338474479},{"year":30,"median":42.23571665254069,"p10":27.507396713696707}]`
- **finalCashMedian:** `1403008.24`
- **exitsOfSignedRecruits:** `{"retirement":439,"release":322,"departure":4533,"fold":138,"censored":994}`
- **loopStarsMedianByYear:** `[{"year":1,"median":2.25},{"year":2,"median":2.25},{"year":3,"median":2},{"year":5,"median":1.75},{"year":10,"median":1.75},{"year":20,"median":2},{"year":30,"median":2}]`
- **rosterStorytellingByYear:** `[{"year":1,"median":46.239189312718366},{"year":2,"median":40.82898953230424},{"year":3,"median":35.914736886769646},{"year":5,"median":29.840003774529258},{"year":10,"median":28.498640571764845},{"year":20,"median":30.713231969505664},{"year":30,"median":29.90397232847032}]`
- **rosterPersonaByYear:** `[{"year":1,"median":51.37315129613518},{"year":2,"median":48.866981341262985},{"year":3,"median":47.84181067931612},{"year":5,"median":47.98054595479989},{"year":10,"median":49.06471960099073},{"year":20,"median":51.96234985166307},{"year":30,"median":51.77711279371405}]`
- **rosterCareerMatchesByYear:** `[{"year":1,"median":2830},{"year":2,"median":2471},{"year":3,"median":2125},{"year":5,"median":725},{"year":10,"median":885},{"year":20,"median":993},{"year":30,"median":1005}]`
- **buzzByYear:** `[{"year":1,"median":0.017743363938519746},{"year":2,"median":-0.008158246362863},{"year":3,"median":-0.019533828855231732},{"year":5,"median":-0.037675078661010025},{"year":10,"median":-0.027729292626707907},{"year":20,"median":-0.012802155231679584},{"year":30,"median":-0.014792899090089264}]`
- **popularityByYear:** `[{"year":1,"median":50.86215131663978},{"year":2,"median":50.159659798421536},{"year":3,"median":48.93924735016013},{"year":5,"median":47.287839907004944},{"year":10,"median":47.357401979628136},{"year":20,"median":48.34019588154245},{"year":30,"median":48.1224035142153}]`
- **finishShares:** `{"clean":0.5162922399149613,"dirty":0.32563848720744504,"dq":0.15796738459885165,"no_contest":0.00010188827874199911}`
- **fiveStarsByKind:** `{"loop":67,"big":5,"tentpole":130}`
- **fiveStarsTopSeeds:** `[{"seed":66,"outsideTentpoles":30,"tentpole":7},{"seed":6,"outsideTentpoles":15,"tentpole":6},{"seed":24,"outsideTentpoles":11,"tentpole":14},{"seed":63,"outsideTentpoles":6,"tentpole":3},{"seed":35,"outsideTentpoles":4,"tentpole":1}]`
- **byMonthPerTerritoryYear:** `[{"month":1,"blowoffs":2.635359938100765,"promos":46.34473112519716,"cleanProgram":41.6268487932625,"meanProgramE":4.4705041124512075},{"month":2,"blowoffs":1.2619706573817815,"promos":50.11362080766598,"cleanProgram":33.19307799898819,"meanProgramE":4.371706253814904},{"month":3,"blowoffs":2.4419248281403445,"promos":60.544802547391605,"cleanProgram":41.224503764544835,"meanProgramE":4.616604721267795},{"month":4,"blowoffs":2.8013272624468053,"promos":45.731928696842544,"cleanProgram":42.78900693390471,"meanProgramE":4.735951983511526},{"month":5,"blowoffs":1.098324554355266,"promos":50.48772431032943,"cleanProgram":32.71374579650627,"meanProgramE":4.409464969502738},{"month":6,"blowoffs":2.5761687944528764,"promos":59.63681814123739,"cleanProgram":41.073624378775705,"meanProgramE":4.652267900218811},{"month":7,"blowoffs":2.7785019194714757,"promos":45.69633663660983,"cleanProgram":43.117459750617506,"meanProgramE":4.736633765848758},{"month":8,"blowoffs":1.1497782936047376,"promos":50.18712614945094,"cleanProgram":33.060381513555335,"meanProgramE":4.432282921569979},{"month":9,"blowoffs":2.532839329821742,"promos":59.87010088384966,"cleanProgram":41.042674761182035,"meanProgramE":4.652788624125409},{"month":10,"blowoffs":2.7649614617742464,"promos":45.634824271642415,"cleanProgram":42.74993304169271,"meanProgramE":4.730705572645042},{"month":11,"blowoffs":0.6758622742017082,"promos":52.0259203047347,"cleanProgram":32.55358152545904,"meanProgramE":4.441726697715353},{"month":12,"blowoffs":2.695711692408416,"promos":58.779900604112726,"cleanProgram":42.750706782132546,"meanProgramE":4.730169345662551}]`
- **refusalChecksByBand:** `{"<40":132,"40-69":19143,"70+":297441}`
- **refusalsByBand:** `{"<40":23,"40-69":563,"70+":2221}`
- **wrestlerYearsByBand:** `{"<40":119.57692307692308,"40-69":2265.923076923077,"70+":29302.03846153846}`

## Benchmark

420 runs on 4 worker threads in 281 s wall time; median 3.27 s per 30-year world per worker, summary mode (Intel(R) Xeon(R) Processor @ 2.30GHz, 4 cores, Node v22.23.5). Target: 1–2 s per 30-year world (brief §7).

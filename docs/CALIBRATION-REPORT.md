# Payoff M1a — calibration report

Scenario `standard-1950s`, engine 0.10.0, ruleset formula-spec-0.3, constants `b1b3402b43e9b7426468fe49ae4868af9c9f32f06d0f3f19390ca314caaf9ed1`.
100 seeds × 30 years on the real AI (owner pricing), 2531 territory-years; 20 fixed-price runs; controlled reruns on 20 seeds each. Fixed staff (spec §2.4).

**Summary:** 22 measures meet their target, 1 miss, 8 are reported without a numeric target, 1 are unavailable (each with its reason). Meeting the targets is not part of M1a's definition of done (brief §10): this report is the starting point for tuning with the designer.

## Every §11.2 measure

| Measure | Target | Measured | Counts / denominator | Status |
|---|---|---|---|---|
| Star distribution: median (ordinary cards) | 1.5–2.5★ | 2.00★ | 3694147 completed loop matches | ✅ meets |
| Star distribution: ≥ 4★ share (ordinary cards) | 2–5% | 2.24% | 82784 / 3694147 | ✅ meets |
| 5★ rate, territory-wide (all shows) | ≤ 0.5% | 0.017% | 669 / 3872227 completed matches | ✅ meets |
| Tentpole peak: a 5★ match at an elite tentpole | 20–35% of eligible tentpoles | 31.0% | 67 / 216 eligible tentpoles (top decile of Prestige among seeds that year, year ≥ 5) | ✅ meets |
| Tentpole peak: ordinary promotions | < 5% | 11.2% | 215 / 1918 other tentpoles, year ≥ 5 | ❌ misses |
| Tentpole peak: a 5★ main event (elite · ordinary) | reported | 26.4% · 9.2% | 57 / 216 elite and 177 / 1918 ordinary tentpoles, year ≥ 5 | ℹ️ reported |
| Perfect card: ≥ 2 five-star matches at an elite tentpole | a rare legend (reported) | 1.9% | 4 / 216 eligible tentpoles (top decile of Prestige among seeds that year, year ≥ 5) | ℹ️ reported |
| Perfect card: ordinary promotions | < 2% | 0.2% | 4 / 1918 other tentpoles, year ≥ 5 | ✅ meets |
| Concentration: 5★ main event when ≥ 80% of focus is on it (non-elite) | 5–15% of such big shows; undercard ≥ 0.5★ lower | 28.6%; undercard -0.08★ vs unconcentrated | 2 / 7 concentrated big shows; undercard compared on 7 | ⚪ unavailable: not comparable in live runs: under O98 the booker splits the tentpole 50/50, so the 7 big shows with ≥ 80% focus on the main event are exceptions (a headliner drops out), set against ordinary big shows; it needs a paired same-card experiment |
| Backstage refusals per territory-year | a few per year | 1.15 | 2903 refusals in 2531 territory-years | ✅ meets |
| Refusals by Do Business band (concentrated below 40) | concentrated in DB < 40 | <40: 13.33% (22/165) · 40-69: 3.29% (651/19808) · 70+: 0.77% (2230/290547) | refusals / eligible refusal checks by the loser's Do Business at the start of the week | ✅ meets |
| Trustworthy wrestlers (DB ≥ 70): refusals per wrestler-decade | < 1 | 0.777 | 2230 refusals in 28683 wrestler-years at DB ≥ 70 | ✅ meets |
| In-ring double-crosses per territory-year | once every 5–10 years (0.10–0.20 a year) | 0.178 | 450 double-crosses in 2531 territory-years | ✅ meets |
| Double-crosses per called bluff | reported (almost all double-crosses follow a called bluff) | 22.1% | 450 / 2036 called bluffs | ℹ️ reported |
| Unannounced double-crosses | essentially never | 0.0005% | 19 / 3872227 completed matches | ✅ meets |
| Blown finishes (no contests) | reported | 0.0121% | 469 / 3872696 matches | ℹ️ reported |
| Career length to retirement, school recruits (Kaplan–Meier median) | 14–22 years | 17.4 years | 5159 signed school recruits; exits: retirement 351 · release 221 · departure 3658 · fold 127 · censored 802 (departures, releases, folds and active careers censored) | ✅ meets |
| Career length to retirement, school recruits: 90th percentile | ≥ 25 years | 25.8 years | Kaplan–Meier, as above | ✅ meets |
| Career length to any exit, school recruits (KM median); appearances per wrestler-year | reported | 2.8 years; 248 appearances a year | 5159 careers, 20820 wrestler-years | ℹ️ reported |
| "Other" recruits reaching top-quartile Star Power (of signed) | ≈ 15% | 16.3% | 203 / 1243 signed "other" recruits; unsigned expiries 46172 of 52859 arrivals | ✅ meets |
| Occupancy at launch (year 1), circuit-wide, owner pricing | 40–80% | 79.4% | attendance / capacity over every show in year 1, 100 runs | ✅ meets |
| Occupancy after Prestige matures (year ≥ 5), owner pricing | 40–80% | 67.7% | by town over the whole run: T-A 92% · T-B 62% · T-C 52% · T-D 43% · T-E 34% | ✅ meets |
| Occupancy at fixed prices ($1.50), years 1 and ≥ 5 | reported (the target is owner-priced occupancy, D101) | 82.3% → 83.2% | 20 fixed-price runs (same seeds, owner never reprices) | ℹ️ reported |
| Heat: pre-blowoff lift at B ≈ 1.10 (quality / draw) | ≈ +25% quality / +45% draw | +27% / +50% (all blowoffs: +29% / +53%) | 27349 blowoffs with B in [1.08, 1.12] of 64325 | ✅ meets |
| Heat: E falls ≥ 50% after a blowoff | E drops ≥ 50% | 99.8% of blowoffs spend ≥ 50% of E (median 50%) | 64326 blowoffs; measured against the E built up that week (buildup comes first, brief §3a); against the week's opening E the median after/before is 0.51 | ✅ meets |
| Feuds: weeks from program start to blowoff (median) | 4–10 weeks | 8 weeks (p10 5, p90 9) | 64326 blowoffs; programs ending by staleness 3.5% of 160044 (apart before MAX_RUN 90175) | ✅ meets |
| Top Star Power: top-1 / median of top-10 (year ≥ 3, ≥ 10 eligible) | ≥ 2× | 5.96× median (p10 3.44×); top main-eventer's share 60% | 2320 of 2323 territory-years had ≥ 10 active wrestlers | ✅ meets |
| Town popularity stays within 35–75 (year-end, every town) | within 35–75 for a competent promotion | 100.0% within; median 48 (p10 45, p90 52) | 12615 town-years | ✅ meets |
| Town popularity after a double-cross (52 weeks later vs before) | a mishandled one visibly dents a town for a year or more | median change 1.7 | 454 incidents with 52 weeks of follow-up | ℹ️ reported |
| Survival to the horizon: competent owners (Business Sense ≥ 50) | most seeds survive 30 years | 93.4% | 57 / 61 runs; by archetype: old_schooler 19/28 · money_man 23/26 · showman 19/25 · expansionist 18/21 | ✅ meets |
| Weak owners (Business Sense < 50) can fold in 5–15 years | some fold in 5–15 years | 17 of 39 folded | fold weeks: 801, 632, 287, 222, 941, 637, 177, 157, 147, 273, 162, 137, 201, 295, 884, 211, 157, 456, 1099, 354, 132 | ✅ meets |
| Roster shortages and emergency cards (reported apart from survival) | reported | 2 shortage cards, 0 cancelled shows | 2531 territory-years | ℹ️ reported |

## Diagnosis of the misses

For each missed target: the evidence, which side of the target it misses on, and candidate drivers. Every number is computed from these runs or their constants. Drivers are hypotheses unless a controlled rerun (one constant changed, same seeds) is cited.

### Tentpole peak: ordinary tentpoles too often have a 5★ match

- **Evidence.** Tentpole peak: ordinary promotions: 11.2% (215 / 1918 other tentpoles, year ≥ 5; target < 5%). Perfect cards: 1.9% (4 / 216 eligible tentpoles (top decile of Prestige among seeds that year, year ≥ 5); target a rare legend (reported)). 5★ territory-wide: 0.017% (669 / 3872227 completed matches; target ≤ 0.5%).
- **Levers.** The booker saves programs for December (no blowoffs on the big shows of the last TENTPOLE_BUILD_MONTHS months) and splits the tentpole 50/50 between the main event and the semi; the night lifts its matches ×TENTPOLE_OCCASION_MULT (1.3) (O98). A 5★ match still needs a strong pair: the elite rosters' best pairs work like 60-grade workers.
- **Untested.** No controlled rerun in this report bears on these measures; the drivers above are hypotheses.

### Other findings for tuning (not §11.2 targets)

- **The year-1 peak (D78, O76).** Year 1 beats the mature territory: the announcer metric 5360 against 4455. Roster median career matches: y1 2745, y2 2440, y3 1835, y5 741, y10 858, y20 910, y30 853. Method B scores years against earlier ones, so a year-1 peak pushes owners' and announcers' scores down; the designer's ruling is to fix the starting world rather than the scoring rule.

## Supporting series

- **profitByYear:** `[{"year":1,"median":35613.52},{"year":2,"median":64734.82},{"year":3,"median":58731.94},{"year":5,"median":51703},{"year":10,"median":43694.41},{"year":20,"median":77228.31},{"year":30,"median":65731.26}]`
- **announcerByYear:** `[{"year":1,"median":5360.277397726973},{"year":2,"median":4783.270679689835},{"year":3,"median":4524.8522020240125},{"year":5,"median":4230.422359519817},{"year":10,"median":4314.070431717152},{"year":20,"median":4528.2006942122125},{"year":30,"median":4455.002097228429}]`
- **prestigeByYear:** `[{"year":1,"median":719.529118821668},{"year":2,"median":1227.5814121674146},{"year":3,"median":1595.0870475468485},{"year":5,"median":2142.692747582541},{"year":10,"median":2899.078757759429},{"year":20,"median":3612.2236784321044},{"year":30,"median":3642.719707784754}]`
- **doBusinessMedianByYear:** `[{"year":1,"median":76.50284858658581},{"year":5,"median":86.831579815608},{"year":10,"median":87.82574644180875},{"year":20,"median":89.91976172840977},{"year":30,"median":88.38973595649104}]`
- **loyaltyByYear:** `[{"year":1,"median":36.143389873597364,"p10":23.31764716367454},{"year":5,"median":36.76764546841574,"p10":23.52194285426694},{"year":10,"median":39.19021343485033,"p10":24.306233075558502},{"year":20,"median":40.874831881992264,"p10":25.64208698358089},{"year":30,"median":41.58390179795278,"p10":24.9030950087697}]`
- **finalCashMedian:** `1373550.69`
- **exitsOfSignedRecruits:** `{"retirement":403,"release":285,"departure":4586,"fold":148,"censored":980}`
- **loopStarsMedianByYear:** `[{"year":1,"median":2.25},{"year":2,"median":2},{"year":3,"median":2},{"year":5,"median":1.75},{"year":10,"median":1.75},{"year":20,"median":2},{"year":30,"median":1.75}]`
- **rosterStorytellingByYear:** `[{"year":1,"median":46.239189312718366},{"year":2,"median":40.67064742624909},{"year":3,"median":35.44210986048684},{"year":5,"median":30.374327473456386},{"year":10,"median":29.033771859034648},{"year":20,"median":28.46611920315714},{"year":30,"median":28.213283726730847}]`
- **rosterPersonaByYear:** `[{"year":1,"median":51.13211330113987},{"year":2,"median":48.72257716018311},{"year":3,"median":48.845903753801295},{"year":5,"median":47.62628301756822},{"year":10,"median":49.259627124967594},{"year":20,"median":51.98391143351862},{"year":30,"median":50.55918448547124}]`
- **rosterCareerMatchesByYear:** `[{"year":1,"median":2745},{"year":2,"median":2440},{"year":3,"median":1835},{"year":5,"median":741},{"year":10,"median":858},{"year":20,"median":910},{"year":30,"median":853}]`
- **buzzByYear:** `[{"year":1,"median":0.019143600019139187},{"year":2,"median":-0.007931002196727816},{"year":3,"median":-0.019156290390982097},{"year":5,"median":-0.0368059042313003},{"year":10,"median":-0.03711953847706778},{"year":20,"median":-0.023066673701260434},{"year":30,"median":-0.02696973130153088}]`
- **popularityByYear:** `[{"year":1,"median":50.67161986752889},{"year":2,"median":49.86604091076648},{"year":3,"median":48.71983882334684},{"year":5,"median":47.458926891487984},{"year":10,"median":47.05600032891075},{"year":20,"median":47.88338513789345},{"year":30,"median":47.79571677931599}]`
- **finishShares:** `{"clean":0.5170682129451938,"dirty":0.3252398329225945,"dq":0.15757084986789566,"no_contest":0.00012110426431612499}`
- **fiveStarsByKind:** `{"loop":318,"big":23,"tentpole":328}`
- **fiveStarsTopSeeds:** `[{"seed":63,"outsideTentpoles":266,"tentpole":17},{"seed":75,"outsideTentpoles":47,"tentpole":12},{"seed":5,"outsideTentpoles":27,"tentpole":14},{"seed":16,"outsideTentpoles":1,"tentpole":5},{"seed":1,"outsideTentpoles":0,"tentpole":2}]`
- **byMonthPerTerritoryYear:** `[{"month":1,"blowoffs":2.6122095408884363,"promos":46.41324599930092,"cleanProgram":41.86529080105166,"meanProgramE":4.421900128392488},{"month":2,"blowoffs":1.324478351392836,"promos":49.948085895351134,"cleanProgram":32.80415191258491,"meanProgramE":4.34396638473932},{"month":3,"blowoffs":2.3775018616738346,"promos":60.96788802601784,"cleanProgram":40.89326909925381,"meanProgramE":4.628586060866093},{"month":4,"blowoffs":2.791203781097552,"promos":45.73559672345405,"cleanProgram":42.67965532438716,"meanProgramE":4.7981231654695025},{"month":5,"blowoffs":1.119405480159876,"promos":50.49613227762496,"cleanProgram":33.08153371529308,"meanProgramE":4.474941911825788},{"month":6,"blowoffs":2.566374371210164,"promos":59.788817799121595,"cleanProgram":41.392714396437746,"meanProgramE":4.715522246756879},{"month":7,"blowoffs":2.779349857904895,"promos":45.724137931034484,"cleanProgram":42.83454658743788,"meanProgramE":4.7910286012615675},{"month":8,"blowoffs":1.12651783407547,"promos":50.400510630537525,"cleanProgram":33.20560477804288,"meanProgramE":4.483558452095631},{"month":9,"blowoffs":2.542666524824851,"promos":59.783681099071444,"cleanProgram":41.374933511648756,"meanProgramE":4.722082366324678},{"month":10,"blowoffs":2.774213157854744,"promos":45.60836461451954,"cleanProgram":43.40076898527378,"meanProgramE":4.806671171089128},{"month":11,"blowoffs":0.6835762374432,"promos":52.05492317745931,"cleanProgram":32.73618941961368,"meanProgramE":4.5269181523465205},{"month":12,"blowoffs":2.7196851111685234,"promos":58.757526481360465,"cleanProgram":43.51614717101564,"meanProgramE":4.784802380120477}]`
- **refusalChecksByBand:** `{"<40":165,"40-69":19808,"70+":290547}`
- **refusalsByBand:** `{"<40":22,"40-69":651,"70+":2230}`
- **wrestlerYearsByBand:** `{"<40":159.5,"40-69":2256.153846153846,"70+":28682.576923076922}`

## Benchmark

120 runs on 4 worker threads in 92 s wall time; median 3.35 s per 30-year world per worker, summary mode (Intel(R) Xeon(R) Processor @ 2.10GHz, 4 cores, Node v22.23.5). Target: 1–2 s per 30-year world (brief §7).

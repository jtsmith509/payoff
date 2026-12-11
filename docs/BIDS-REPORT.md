# The Television Bids — terms and bars

## What it found, and what shipped (I278)

`pnpm sim bids --seeds 1-40` (packages/cli/src/bids-harness.ts). Each seed starts the scenario once as New Game will (economy 1, Harbor City's style, the premise, town, style-fit and move rules, and Presence), then plays weeks 40–51 under each policy with fixed choices, the office booking every card:

- **local:** stays with Channel 6, the booker picking each broadcast.
- **hour:** the challenger's hour, the booker picking both bouts and the interview.
- **hour-prospect:** the hour building a prospect (the bottom third of the roster by Star Power, the best Look): his bout as the second bout and his interview whenever he's on the loop card.
- **hour-giveaway:** the hour giving away the rematch: the loop card's main event and semi-main every week.
- **hour-station:** counters the challenger for a fourth station in week 40, takes it in week 41, and builds the prospect.
- **late:** the network's half-hour, the booker picking, no new-market Saturday.
- **late-market:** the same, with the new market's Saturday in week 50.
- **late-stars:** the half-hour showing the main event and the card's biggest star talking, with the new market in week 50.
- **late-slot:** counters the network for the earlier slot in week 40, takes it in week 41, and plays as `late-stars`.
- **forecast** (added with I290): takes the offer with the most deal money by the Office's figures, books the new market when the deal reaches it, and leaves the broadcasts to the booker.

Every policy prices the Classic's week at what the hall will bear: the week is run at each price from $0.50 under the office's price to $2.50 over it, and the price with the best Classic gate is kept, as a player reading the forecast would.

The first pass, with step 1's numbers, found five problems:

1. **Every choice won.** The money bar ($6,000) sat far below what any choice nets: staying local alone nets a median $19,156 over weeks 40–51, so money was met on 90–100% of seeds and every policy won 90–100%. **Shipped:** money at **$28,000**, the run's net plus the guaranteed weeks after it. Staying local meets it on 25% of seeds (a good autumn at the gate), the hour on 28–35%, the half-hour on 38–43%.
2. **Every hour made a face.** At 0.3 in three away towns, the booker's own picks for the hour made a face on 95% of seeds, so what the player chose to show didn't matter. **Shipped:** a face at **0.45**. The booker's hour makes one on 13% of seeds, building the prospect on 53%, the prospect with the fourth station on 63%. The half-hour never does (its teaching is 0.6 and its stations are far away), so the face is the hour's ending.
3. **The half-hour's money was too easy.** At $1,600 a week, the network's half-hour beat the hour's net by about $4,000 and met any money bar most often. **Shipped:** the network's fee at **$1,400** a week (against $600 production). It still nets the most on the median, but by about $1,000 to $3,000.
4. **The counter was near certain.** Channel 6's average audience since the letters (median 22.40 for the countering runs) cleared the bar of 21 on 75% of seeds. **Shipped:** `COUNTER_BAR` **22.5**, which about half the office's records reach (53%). A refusal still leaves the original terms, so a counter costs only the week it waits.
5. **Giving away the rematch cost nothing.** The hour showing the loop card's main event and semi-main every week won on 90% of seeds, the best of any policy: those pairings make the most recognition, and the Classic sold out anyway (its demand was half again its seats). Two things hid the cost. A pairing settled on the air draws less at its paid dates for only two weeks (`AFTERGLOW`), and the giveaway settles the Classic's own main event 5.6 times in eleven weeks, mostly earlier; and the recognition it builds in Harbor City raises that pairing's appeal back. **Shipped (the designer's two choices):**
   - **The floor is the Classic's gate in dollars**, against a line recorded at the start: a full Classic at the ticket price when the letters came. A sell-out at any price no longer passes; the Classic has to gross what the hall was worth in September, and what the broadcast gave away lowers the price it will bear.
   - **The Classic remembers** (this scenario only): each time a pairing was settled on the air since the letters, it draws `GIVEN_CLEAN` (0.15) less at the Classic for a clean result, `GIVEN_DIRTY` (0.075) for a dirty one, up to `GIVEN_CAP` (0.6), at the deal's reach in Harbor City. Every other world plays as before.

   With both, the giveaway's Classic grosses a median 1.10 times its line, the lowest of any policy (staying local 1.36, the booker's hour 1.25), and holds the floor on 58% of seeds against 83–88% for every other policy. It wins 58%, below building a prospect (65%), the fourth station (68%) and the earlier slot (68%). Weaker settings (0.06 a clean result, or a floor at 1.1–1.3 times the line with them) left it the best hour line.

Kept from step 1: the slots' teaching (the hour 1, the late half-hour 0.6, the earlier half-hour 0.8), the challenger's terms ($1,100 a week, 26 weeks; the counter a fourth station or $1,350), the network's 13 weeks and its counter (the earlier slot or 26 weeks), and the new market's demand (15% of the seats plus half the seats for each unit of recognition of the billed stars). The new market's bar stays **1,800**: what it draws depends on whom the half-hour showed it. With the booker's picks the market's Saturday draws a mean 1,288 and meets the bar on 3% of seeds; with the main event and the biggest star on the air, 1,746 and 38%; with the earlier slot as well, 1,840 and 53%.

**Each choice wins on some seeds and loses on others** (shipped bars, 40 seeds): staying local 25%; the hour 38% with the booker's picks, 65% building a prospect, 58% giving away the rematch, 68% with the fourth station; the half-hour 40% with no new market or the booker's picks there, 55% with the stars on the air, 68% with the earlier slot. **What the player shows on the air decides as much as the offer:** the hour's face goes from 13% to 53–63% with the prospect, the new market from 3% to 38–53% with the stars, and giving away the rematch costs the Classic's floor on four seeds in ten.

**Following the page's money figures (backlog 67):** a `forecast` policy takes, in the letters' week, the offer with the most deal money as the Office states it: a week's net (fee less production) for each week through the Classic, plus the guaranteed weeks after it at that net, Channel 6's own deal against both. The terms are the same on every seed, so it takes the network's half-hour on all 40, books the new market's Saturday (the letter says the half-hour reaches it), and leaves the broadcasts to the booker: it plays exactly as `late-market` and wins **40%**, against 68% for either counter. The Office's money line is a true forecast of the deal's money, but the deal's money is not what decides the endings: what the player shows on the air and the counter do. That is what Easy's advice would need to say, and it is a question for Easy's second benchmark (backlog 67).

## Easy's advice (D201, engine 0.56.0)

Easy's second benchmark asks whether the Office's advice, read from the page's own figures, plays the scenario well. `bidsAdvice` (packages/engine/src/ai/bids-advice.ts) reads `bidsFiguresOf`: the offers, the deal on the air and its recognition by town, the roster's Star Power and the office's read of each wrestler's Look and Storytelling, the booker's likely Classic headliners, the new market's price and weeks, the money so far. Nothing else. It gives three plans, one per ending:

- **Money:** counter the network for the term worth most (26 guaranteed weeks), take the network, leave the air to the booker, and book the new market only with 15% to spare over its bar at the last call.
- **A face:** counter the challenger for the fourth station, take the hour, and air one wrestler (the bottom third by Star Power with the best Look; whoever is nearer the ending once on the air) in a bout below the main event and the interview each week, never a decisive result between the Classic's likely headliners or two of its top-third stars.
- **The new market:** counter the network for the earlier slot, take it, air the main event with the card's biggest star talking, and book the new market's Saturday at the last call if its estimate clears the bar.

Each plan has a weekly checkpoint (the counter's record before the answer; then the face at 0.3 by week 46 and the bar by the last loop week, the market's estimate at 1,100 by week 46 and the bar by the last call, the money on pace from week 46), with a warning and a fix when it is behind. When the followed plan's checkpoint can no longer be met, the advice switches to an open plan on the same deal. In the letters' week it recommends the face when the hour, with the counter still pending, reaches the face's three towns strongly (0.75 or more); otherwise the market. After the answer, an agreed station keeps the face, a refused one turns to the market. In every plan the counter's week airs **the record**: the biggest stars' bout that settles no likely headliner, the main event included, with the card's best talker, since the counter is answered on that week's Channel 6 audience alone.

`sim bids` follows it four ways: `advice` (the recommendation, switching when told), and `advice-money`, `advice-face`, `advice-market` (one plan throughout).

### The pass bar and the seeds

The bar was set before the work: on held-out seeds, (1) `advice` within 5 points of the best fixed policy and at least 60%; (2) on the seeds `forecast` loses, `advice` wins at least half; (3) each plan's policy meets its own ending more often than any fixed policy aimed elsewhere (the hour's policies aim at a face, the half-hour's stars and new market at the market, staying put and the forecast at money). A miss is reported by plan and fixed in the advice, not the bars.

The advice was tuned on seeds 1–40 and judged on 41–100. **Seeds 41–100 were looked at three times** while the face plan was fixed (it gave the Classic away by airing its main event, then a decisive bout between two of its stars): `advice` won 72%, 70%, then 73.3%, and bar 2 missed by one seed (14 of 29 against 14.5) while the face plan trailed `hour-giveaway` at the face (63.3% against 66.7%). Tuning against them again would fit the advice to those seeds, so the designer retired them and the fix was made on 1–40 alone and judged **once on fresh seeds 101–160**.

The fix: every face miss on 1–40 followed a refused counter, and the counter is answered on one broadcast, the letters' week's, which the advice had left to the booker. Airing the record there raised the counter's agreement on 1–40 from 21 to 23 of 40 and `advice` from 85% to 95%. Choosing the face's wrestler by Storytelling or by Look and Storytelling, and letting him headline a main event that settles nothing, moved nothing beyond one seed and was not kept.

### The judgment: seeds 101–160

| Policy | Runs | First recommended (money · face · market) | Finished on (money · face · market) | Counter agreed | Weeks warned (mean) | Money | Face | Market | ≥ floor | Won |
|---|---:|---|---|---:|---:|---:|---:|---:|---:|---:|
| advice | 60 | 0% · 100% · 0% | 15% · 50% · 35% | 50% | 2.1 | 43% | 42% | 22% | 87% | 77% |
| advice-money | 60 | 0% · 100% · 0% | 100% · 0% · 0% | 50% | 4.6 | 68% | 0% | 3% | 98% | 72% |
| advice-face | 60 | 0% · 100% · 0% | 0% · 100% · 0% | 50% | 2.5 | 40% | 72% | 0% | 90% | 77% |
| advice-market | 60 | 0% · 100% · 0% | 0% · 0% · 100% | 50% | 2.0 | 52% | 0% | 45% | 93% | 78% |

1. **`advice` 76.7% against the best fixed policy, `late-stars`, at 80.0%:** met (within 5 points).
2. **On the 29 seeds `forecast` loses, `advice` wins 18:** met (14.5 needed).
3. **Each plan at its own ending:**

| Plan | Its policy | Best fixed aimed elsewhere | Best fixed aimed at it | Met |
|---|---:|---|---|---|
| money | 68.3% | late-stars 55.0% | late 56.7% | yes |
| face | 71.7% | local 0.0% | hour-giveaway 63.3% | yes |
| market | 45.0% | forecast 11.7% | late-stars 50.0% | yes |

**What fell short.** Bar 3 is met as written, but **the market plan meets the new market's bar less often (45.0%) than the two fixed policies aimed at it**, `late-stars` (50.0%) and `late-slot` (48.3%): it books the Saturday only when its estimate clears the bar at the last call, and that estimate is cautious. `advice` itself, 3.3 points under `late-stars`, is the second shortfall. The record broadcast's gain is not uniform: on 101–160 the advice's counter was agreed on 30 of 60 seeds against 21 for the booker's pick; on the retired 41–100, 25 against 28.

**Tuning seeds 1–40** (the same code):

| Policy | Runs | First recommended (money · face · market) | Finished on (money · face · market) | Counter agreed | Weeks warned (mean) | Money | Face | Market | ≥ floor | Won |
|---|---:|---|---|---:|---:|---:|---:|---:|---:|---:|
| advice | 40 | 0% · 100% · 0% | 10% · 58% · 33% | 58% | 1.9 | 50% | 58% | 30% | 95% | 95% |
| advice-money | 40 | 0% · 100% · 0% | 100% · 0% · 0% | 58% | 4.4 | 70% | 0% | 5% | 90% | 73% |
| advice-face | 40 | 0% · 100% · 0% | 0% · 100% · 0% | 58% | 2.3 | 43% | 80% | 0% | 90% | 88% |
| advice-market | 40 | 0% · 100% · 0% | 0% · 0% · 100% | 58% | 1.9 | 55% | 0% | 58% | 93% | 80% |

**The retired seeds 41–100** (the same code, for the record, not tuned on): `advice` 80.0% against `hour-station` 75.0%; bar 2, 17 of 29; the plans at their endings: money 61.7% (`late-stars` 53.3%), the face 63.3% (`hour-giveaway` 66.7%, aimed at it; `local` 0.0% elsewhere), the market 55.0% (`late-slot` 53.3%).

**On engine 0.58.0 (I297)**, after the advice learned the plan the owner chose and the new market's estimate moved to the Office's draft price, seeds 101–160 were run again: every advice row and all three bars are as above (`advice` 76.7% against `late-stars` 80.0%; bar 2, 18 of 29). The harness always follows a plan, so the new reasons never fire in it.

**Under the finishes rules (engine 0.63.0, D207)**, seeds 101–160 again, the harness starting as a new game now does (the hall, admission and finishes rules, no moves): `advice` 88.3% against the best fixed policy, `hour-giveaway`, at 90.0%: met; bar 2, 19 of 24: met; the plans at their endings: money 73.3% (`late-stars` 60.0%), the face 71.7% (`local` 0.0%), the market 53.3% (`forecast` 11.7%): met. On the tuning seeds 1–40, `advice` 93% without the rules and 90% with them, every policy within a few points; the bars are unchanged.

**Under the feud rules (engine 0.64.0, D209)**, seeds 101–160 again, a new game's rules now with the feud rules: `advice` 83.3% against the best fixed policy, `late-stars`, at 73.3%: met; bar 2, 23 of 32: met; the plans at their endings: money 65.0% (`late-stars` 53.3%), the face 76.7% (`local` 0.0%), the market 38.3% (`forecast` 6.7%): met. On the tuning seeds 1–40 `advice` won 32 of 40 at the shipped bars against 36 without the rules, so a new game's money bar is $26,000 (`withFeuds`, docs/FEUDS-REPORT.md), at which it wins 34.

## Under the page's New Game rules (engine 0.55.0, the 0.54.0 review)

The run below this section used the move rules alone, and its Classic sweep moved the road's price. Under the admission rules (D199) the Classic charges Saturday's own price, so that sweep priced a night the Classic doesn't charge and moved every loop night's gate with it. `sim bids` now starts as the page's New Game does, with the move, hall and admission rules (each can be switched off with `--moves off`, `--halls off` or `--admission off`), and prints that profile as its report's first line. Its Classic sweep moves Saturday's own price and leaves the road's as the office set it (a test checks the loop nights' prices are unchanged).

The sweep runs the Classic's week at each price and keeps the best gate, so it sees each result before it chooses. Its Classic figures are an upper bound on a player's, who chooses from the forecast.

`pnpm sim bids --seeds 1-40`. Rules: moves on, halls on, admission on. The bars are the admission rules' own (`barsOf`): money $28,000, a face at 0.45 in three towns, the new market's Saturday at 1,300, and the Classic's gate at a full house at week 40's price.

### By policy

| Policy | Runs | Net (median) | Net (mean) | Guaranteed after | Classic (mean) | Classic demand ÷ seats (median) | Classic price (median) | Gate ÷ line (median) | Classic main event aired (runs, episodes) | ≥ floor | Face (mean) | Face is prospect | Market (mean) | Audience | Counter agreed | Won |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| local | 40 | $21,231 | $23,408 | $300 | 96.0% | 0.99 | $2.50 | 1.36 | 90%, 1.9 (1.5 settled) | 88% | 0.000 | 0% | 0 | 21.13 | – | 38% |
| hour | 40 | $24,771 | $27,478 | $5,250 | 94.0% | 0.94 | $2.50 | 1.25 | 95%, 2.5 (2.1 settled) | 85% | 0.402 | 0% | 0 | 24.27 | – | 50% |
| hour-prospect | 40 | $24,592 | $26,396 | $5,250 | 94.0% | 0.95 | $2.25 | 1.22 | 90%, 2.9 (2.3 settled) | 85% | 0.484 | 90% | 0 | 23.31 | – | 70% |
| hour-giveaway | 40 | $25,415 | $27,842 | $5,250 | 90.8% | 0.93 | $2.25 | 1.13 | 100%, 8.6 (5.6 settled) | 60% | 0.544 | 0% | 0 | 26.64 | – | 60% |
| hour-station | 40 | $25,104 | $26,915 | $5,600 | 94.2% | 0.95 | $2.25 | 1.25 | 90%, 2.6 (2.0 settled) | 85% | 0.574 | 90% | 0 | 23.38 | 53% (record 22.40) | 70% |
| late | 40 | $27,788 | $29,982 | $1,600 | 96.1% | 0.98 | $2.50 | 1.35 | 83%, 1.7 (1.4 settled) | 90% | 0.106 | 0% | 0 | 19.51 | – | 48% |
| late-market | 40 | $27,187 | $29,254 | $1,600 | 93.3% | 0.95 | $2.38 | 1.22 | 83%, 1.7 (1.4 settled) | 80% | 0.104 | 0% | 964 | 19.50 | – | 43% |
| late-stars | 40 | $30,401 | $30,765 | $1,600 | 94.2% | 0.97 | $2.50 | 1.23 | 98%, 4.5 (3.0 settled) | 85% | 0.158 | 3% | 1256 | 21.17 | – | 73% |
| late-slot | 40 | $30,789 | $31,453 | $2,400 | 94.5% | 0.96 | $2.50 | 1.26 | 98%, 4.3 (2.9 settled) | 88% | 0.172 | 5% | 1334 | 21.32 | 53% (record 22.40) | 73% |
| forecast | 40 | $27,187 | $29,254 | $1,600 | 93.3% | 0.95 | $2.38 | 1.22 | 83%, 1.7 (1.4 settled) | 80% | 0.104 | 0% | 964 | 19.50 | – | 43% |

### Endings met at the shipped bars (each with the floor)

| Policy | Money | Face | Market | Won |
|---|---:|---:|---:|---:|
| local | 38% | 0% | 0% | 38% |
| hour | 40% | 15% | 0% | 50% |
| hour-prospect | 43% | 55% | 0% | 70% |
| hour-giveaway | 33% | 55% | 0% | 60% |
| hour-station | 43% | 65% | 0% | 70% |
| late | 48% | 0% | 0% | 48% |
| late-market | 40% | 0% | 3% | 43% |
| late-stars | 48% | 0% | 43% | 73% |
| late-slot | 50% | 0% | 48% | 73% |
| forecast | 40% | 0% | 3% | 43% |

**What it shows.** The order holds: staying local wins least (38%), the hour building a prospect or a fourth station and the half-hour with the stars or the earlier slot win most (70–73%), and giving away the rematch (60%) still holds the floor least often (60% against 80–90%). Every policy wins 2–18 points more than in the moves-only run below, mostly on money: the hall rules' rent and Saturday's own price move the nets. Port Adair draws less at its price (a mean 1,256–1,334 for the stars and the slot, against 1,746–1,840), and its bar is 1,300 rather than 1,800, so the market ending is met about as often. No bar is retuned on this run: the spread between choices is what the bars are for, and it is unchanged. The run is a ceiling on the Classic's price, so the next calibration pass should look at a policy that prices from the forecast before moving the bars.

## The run (engine 0.54.0, the move rules alone)

Engine 0.54.0 (rerun with the forecast policy, backlog 67; every other policy's figures are unchanged from 0.52.0), ruleset formula-spec-0.3. 40 territories (seeds 1–40), economy 1, Road to December's territory played on the AI to week 39 with Channel 6 renewed; the letters in week 40, the deadline in week 41, the run judged after week 51 (the Classic). The shipped bars: money $28,000 (the run's net and the guaranteed weeks after it); a face at 0.45 in three towns besides Harbor City; the new market's Saturday at 1,800; and the Classic grossing a full house at week 40's price, which every ending needs.

### By policy

| Policy | Runs | Net (median) | Net (mean) | Guaranteed after | Classic (mean) | Classic demand ÷ seats (median) | Classic price (median) | Gate ÷ line (median) | Classic main event aired (runs, episodes) | ≥ floor | Face (mean) | Face is prospect | Market (mean) | Audience | Counter agreed | Won |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| local | 40 | $19,727 | $21,931 | $300 | 95.3% | 0.98 | $2.50 | 1.36 | 90%, 1.9 (1.6 settled) | 85% | 0.000 | 0% | 0 | 21.12 | – | 25% |
| hour | 40 | $25,224 | $26,617 | $5,250 | 93.3% | 0.94 | $2.50 | 1.25 | 95%, 2.6 (2.1 settled) | 83% | 0.402 | 0% | 0 | 24.30 | – | 38% |
| hour-prospect | 40 | $24,475 | $25,645 | $5,250 | 93.2% | 0.94 | $2.25 | 1.19 | 90%, 2.7 (2.2 settled) | 83% | 0.484 | 90% | 0 | 23.31 | – | 65% |
| hour-giveaway | 40 | $25,574 | $27,139 | $5,250 | 90.6% | 0.93 | $2.25 | 1.10 | 100%, 8.4 (5.6 settled) | 58% | 0.544 | 0% | 0 | 26.64 | – | 58% |
| hour-station | 40 | $24,964 | $26,006 | $5,600 | 93.1% | 0.95 | $2.25 | 1.24 | 90%, 2.4 (1.9 settled) | 83% | 0.573 | 90% | 0 | 23.37 | 53% (record 22.40) | 68% |
| late | 40 | $26,395 | $28,638 | $1,600 | 95.6% | 0.97 | $2.50 | 1.34 | 83%, 1.8 (1.4 settled) | 88% | 0.106 | 0% | 0 | 19.52 | – | 40% |
| late-market | 40 | $26,859 | $28,921 | $1,600 | 93.9% | 0.96 | $2.25 | 1.22 | 85%, 1.8 (1.4 settled) | 83% | 0.104 | 0% | 1288 | 19.51 | – | 40% |
| late-stars | 40 | $27,126 | $30,144 | $1,600 | 95.1% | 0.98 | $2.50 | 1.29 | 98%, 4.5 (2.9 settled) | 85% | 0.157 | 3% | 1746 | 21.17 | – | 55% |
| late-slot | 40 | $28,313 | $30,787 | $2,400 | 94.9% | 0.96 | $2.50 | 1.31 | 98%, 4.2 (2.9 settled) | 88% | 0.171 | 5% | 1840 | 21.30 | 53% (record 22.40) | 68% |
| forecast | 40 | $26,859 | $28,921 | $1,600 | 93.9% | 0.96 | $2.25 | 1.22 | 85%, 1.8 (1.4 settled) | 83% | 0.104 | 0% | 1288 | 19.51 | – | 40% |

### The forecast policy's answers

Taking the offer with the most deal money by the page's figures (backlog 67): local 0%, challenger 0%, network 100%.

### Endings met at the shipped bars (each with the floor)

| Policy | Money | Face | Market | Won |
|---|---:|---:|---:|---:|
| local | 25% | 0% | 0% | 25% |
| hour | 30% | 13% | 0% | 38% |
| hour-prospect | 35% | 53% | 0% | 65% |
| hour-giveaway | 28% | 53% | 0% | 58% |
| hour-station | 35% | 63% | 0% | 68% |
| late | 40% | 0% | 0% | 40% |
| late-market | 38% | 0% | 3% | 40% |
| late-stars | 38% | 0% | 38% | 55% |
| late-slot | 43% | 0% | 53% | 68% |
| forecast | 38% | 0% | 3% | 40% |

### Money: net with guaranteed weeks at or above the bar, with the floor

| Policy | $16,000 | $20,000 | $24,000 | $28,000 | $32,000 | $36,000 |
|---|---:|---:|---:|---:|---:|---:|
| local | 63% | 45% | 35% | 25% | 18% | 18% |
| hour | 70% | 63% | 50% | 30% | 20% | 15% |
| hour-prospect | 70% | 65% | 55% | 35% | 23% | 18% |
| hour-giveaway | 50% | 45% | 40% | 28% | 18% | 15% |
| hour-station | 70% | 65% | 55% | 35% | 23% | 18% |
| late | 75% | 73% | 60% | 40% | 35% | 20% |
| late-market | 70% | 68% | 53% | 38% | 30% | 15% |
| late-stars | 78% | 70% | 55% | 38% | 30% | 20% |
| late-slot | 80% | 75% | 60% | 43% | 30% | 25% |
| forecast | 70% | 68% | 53% | 38% | 30% | 15% |

### A face: recognition in 3 towns besides Harbor City at or above the bar, with the floor

| Policy | 0.3 | 0.35 | 0.4 | 0.45 | 0.5 | 0.55 | 0.6 |
|---|---:|---:|---:|---:|---:|---:|---:|
| local | 0% | 0% | 0% | 0% | 0% | 0% | 0% |
| hour | 78% | 68% | 33% | 13% | 5% | 3% | 0% |
| hour-prospect | 83% | 78% | 65% | 53% | 33% | 18% | 10% |
| hour-giveaway | 58% | 58% | 58% | 53% | 40% | 33% | 18% |
| hour-station | 80% | 78% | 70% | 63% | 53% | 45% | 38% |
| late | 0% | 0% | 0% | 0% | 0% | 0% | 0% |
| late-market | 0% | 0% | 0% | 0% | 0% | 0% | 0% |
| late-stars | 0% | 0% | 0% | 0% | 0% | 0% | 0% |
| late-slot | 3% | 0% | 0% | 0% | 0% | 0% | 0% |
| forecast | 0% | 0% | 0% | 0% | 0% | 0% | 0% |

### The new market: its Saturday at or above the bar, with the floor

| Policy | 1,200 | 1,300 | 1,500 | 1,800 | 2,100 | 2,400 |
|---|---:|---:|---:|---:|---:|---:|
| late | 0% | 0% | 0% | 0% | 0% | 0% |
| late-market | 48% | 35% | 5% | 3% | 0% | 0% |
| late-stars | 75% | 75% | 68% | 38% | 13% | 0% |
| late-slot | 78% | 78% | 70% | 53% | 20% | 3% |

### The Classic's floor: its gate at or above the line times

| Policy | ×1 | ×1.1 | ×1.2 | ×1.3 | ×1.4 | ×1.5 |
|---|---:|---:|---:|---:|---:|---:|
| local | 85% | 73% | 63% | 58% | 40% | 38% |
| hour | 83% | 63% | 58% | 43% | 38% | 30% |
| hour-prospect | 83% | 60% | 50% | 38% | 33% | 25% |
| hour-giveaway | 58% | 50% | 43% | 35% | 33% | 28% |
| hour-station | 83% | 63% | 55% | 40% | 35% | 25% |
| late | 88% | 78% | 63% | 55% | 40% | 38% |
| late-market | 83% | 70% | 55% | 43% | 33% | 30% |
| late-stars | 85% | 83% | 53% | 50% | 38% | 30% |
| late-slot | 88% | 85% | 58% | 50% | 43% | 33% |
| forecast | 83% | 70% | 55% | 43% | 33% | 30% |

### Won at each floor (the other bars as shipped)

| Policy | ×1 | ×1.1 | ×1.2 | ×1.3 | ×1.4 | ×1.5 |
|---|---:|---:|---:|---:|---:|---:|
| local | 25% | 18% | 18% | 15% | 10% | 8% |
| hour | 38% | 33% | 30% | 23% | 20% | 18% |
| hour-prospect | 65% | 45% | 40% | 30% | 25% | 20% |
| hour-giveaway | 58% | 50% | 43% | 35% | 33% | 28% |
| hour-station | 68% | 53% | 45% | 35% | 30% | 20% |
| late | 40% | 33% | 30% | 28% | 20% | 18% |
| late-market | 40% | 35% | 28% | 25% | 23% | 20% |
| late-stars | 55% | 53% | 35% | 35% | 25% | 18% |
| late-slot | 68% | 65% | 48% | 40% | 33% | 23% |
| forecast | 40% | 35% | 28% | 25% | 23% | 20% |

Per run: bids.csv.

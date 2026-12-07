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

## The run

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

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

The first pass, with step 1's numbers, found four problems:

1. **Every choice won.** The money bar ($6,000) sat far below what any choice nets: staying local alone nets a median $19,156 over weeks 40–51, so money was met on 90–100% of seeds and every policy won 90–100%. **Shipped:** money at **$28,000**, the run's net plus the guaranteed weeks after it. Staying local meets it on 28% of seeds (a good autumn at the gate), the hour on 33–38%, the half-hour on 35–43%.
2. **Every hour made a face.** At 0.3 in three away towns, the booker's own picks for the hour made a face on 95% of seeds, so what the player chose to show didn't matter. **Shipped:** a face at **0.45**. The booker's hour makes one on 15% of seeds, building the prospect on 55%, the prospect with the fourth station on 65%. The half-hour never does (its teaching is 0.6 and its stations are far away), so the face is the hour's ending.
3. **The half-hour's money was too easy.** At $1,600 a week, the network's half-hour beat the hour's net by about $4,000 and met any money bar most often. **Shipped:** the network's fee at **$1,400** a week (against $600 production). It still nets the most on the median (its stations pay more than they cost), but by about $1,000 to $3,000, not $4,000.
4. **The counter was near certain.** Channel 6's average audience since the letters (median 22.40 for the countering runs) cleared the bar of 21 on 75% of seeds. **Shipped:** `COUNTER_BAR` **22.5**, which about half the office's records reach (53%). A refusal still leaves the original terms, so a counter costs only the week it waits.

Kept from step 1: the slots' teaching (the hour 1, the late half-hour 0.6, the earlier half-hour 0.8), the challenger's terms ($1,100 a week, 26 weeks; the counter a fourth station or $1,350), the network's 13 weeks and its counter (the earlier slot or 26 weeks), and the new market's demand (15% of the seats plus half the seats for each unit of recognition of the billed stars). The new market's bar stays **1,800**: what it draws depends on whom the half-hour showed it. With the booker's picks the market's Saturday draws a mean 1,288 and meets the bar on 5% of seeds; with the main event and the biggest star on the air, 1,746 and 38%; with the earlier slot as well, 1,840 and 50%.

**The Classic's floor** moved from 85% of the house to a **sell-out**. At 85% the floor never bit (98–100% of seeds held it). A sell-out fails on 2–17% of seeds: most often when the office books a Saturday in the new market the week before (83–88% hold), and when the hour builds a prospect instead of the card's stars (85–88%).

**Each choice wins on some seeds and loses on others** (shipped bars, 40 seeds): staying local 28%; the hour 45% with the booker's picks, 68% building a prospect, 70% with the fourth station; the half-hour 43% with no new market, 38% with the booker's picks there, 58% with the stars on the air, 65% with the earlier slot. **What the player shows on the air decides as much as the offer:** the hour's face goes from 15% to 55–65% with the prospect, and the new market from 5% to 38–50% with the stars.

**Open: giving away the rematch costs nothing.** The hour giving away the loop card's main event and semi-main wins on 90% of seeds, the best of any policy: those pairings make the most recognition (a face on 83%), the audience is the highest (26.6), and the Classic still sells out (95%). The plan says either deal "can cost the home gate if the broadcast gives away what the hall was selling", and it does cost demand — the Classic's demand falls from 1.52 times its seats with the booker's picks to 1.45 — but the Classic's demand is half again its seats, so the cost never reaches the gate at the office's price. Settling it is a design choice (what the floor measures, or what a spent pairing costs at the Classic), left to the designer before the page (step 3).

## The run

Engine 0.52.0, ruleset formula-spec-0.3. 40 territories (seeds 1–40), economy 1, Road to December's territory played on the AI to week 39 with Channel 6 renewed; the letters in week 40, the deadline in week 41, the run judged after week 51 (the Classic). The shipped bars: money $28,000 (the run's net and the guaranteed weeks after it); a face at 0.45 in three towns besides Harbor City; the new market's Saturday at 1,800; and the Classic sold out, which every ending needs.

### By policy

| Policy | Runs | Net (median) | Net (mean) | Guaranteed after | Classic (mean) | Classic demand ÷ seats (median) | ≥ floor | Face (mean) | Face is prospect | Market (mean) | Audience | Counter agreed | Won |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| local | 40 | $19,156 | $21,650 | $300 | 99.7% | 1.58 | 98% | 0.000 | 0% | 0 | 21.12 | – | 28% |
| hour | 40 | $24,690 | $26,474 | $5,250 | 99.7% | 1.52 | 98% | 0.402 | 0% | 0 | 24.30 | – | 45% |
| hour-prospect | 40 | $24,241 | $25,511 | $5,250 | 99.2% | 1.50 | 85% | 0.484 | 90% | 0 | 23.31 | – | 68% |
| hour-giveaway | 40 | $25,859 | $27,230 | $5,250 | 99.7% | 1.45 | 95% | 0.544 | 0% | 0 | 26.64 | – | 90% |
| hour-station | 40 | $24,566 | $25,814 | $5,600 | 99.3% | 1.49 | 88% | 0.573 | 90% | 0 | 23.37 | 53% (record 22.40) | 70% |
| late | 40 | $25,759 | $28,365 | $1,600 | 99.7% | 1.50 | 95% | 0.106 | 0% | 0 | 19.52 | – | 43% |
| late-market | 40 | $26,465 | $28,752 | $1,600 | 97.9% | 1.29 | 83% | 0.104 | 0% | 1288 | 19.51 | – | 38% |
| late-stars | 40 | $26,705 | $29,877 | $1,600 | 98.8% | 1.34 | 88% | 0.157 | 3% | 1746 | 21.17 | – | 58% |
| late-slot | 40 | $28,061 | $30,523 | $2,400 | 98.4% | 1.35 | 88% | 0.171 | 5% | 1840 | 21.30 | 53% (record 22.40) | 65% |

### Endings met at the shipped bars (each with the floor)

| Policy | Money | Face | Market | Won |
|---|---:|---:|---:|---:|
| local | 28% | 0% | 0% | 28% |
| hour | 38% | 15% | 0% | 45% |
| hour-prospect | 33% | 55% | 0% | 68% |
| hour-giveaway | 38% | 83% | 0% | 90% |
| hour-station | 35% | 65% | 0% | 70% |
| late | 43% | 0% | 0% | 43% |
| late-market | 35% | 0% | 5% | 38% |
| late-stars | 40% | 0% | 38% | 58% |
| late-slot | 40% | 0% | 50% | 65% |

### Money: net with guaranteed weeks at or above the bar, with the Classic at 100%

| Policy | $16,000 | $20,000 | $24,000 | $28,000 | $32,000 | $36,000 |
|---|---:|---:|---:|---:|---:|---:|
| local | 70% | 48% | 35% | 28% | 18% | 18% |
| hour | 80% | 73% | 55% | 38% | 25% | 18% |
| hour-prospect | 68% | 60% | 48% | 33% | 23% | 18% |
| hour-giveaway | 80% | 68% | 50% | 38% | 28% | 20% |
| hour-station | 70% | 65% | 53% | 35% | 20% | 18% |
| late | 78% | 73% | 60% | 43% | 30% | 20% |
| late-market | 68% | 65% | 50% | 35% | 28% | 18% |
| late-stars | 75% | 70% | 58% | 40% | 33% | 23% |
| late-slot | 78% | 75% | 58% | 40% | 28% | 23% |

### A face: recognition in 3 towns besides Harbor City at or above the bar, with the floor

| Policy | 0.3 | 0.35 | 0.4 | 0.45 | 0.5 | 0.55 | 0.6 |
|---|---:|---:|---:|---:|---:|---:|---:|
| local | 0% | 0% | 0% | 0% | 0% | 0% | 0% |
| hour | 93% | 80% | 43% | 15% | 5% | 3% | 0% |
| hour-prospect | 85% | 80% | 68% | 55% | 33% | 20% | 10% |
| hour-giveaway | 95% | 95% | 95% | 83% | 68% | 48% | 23% |
| hour-station | 85% | 83% | 75% | 65% | 53% | 45% | 38% |
| late | 0% | 0% | 0% | 0% | 0% | 0% | 0% |
| late-market | 0% | 0% | 0% | 0% | 0% | 0% | 0% |
| late-stars | 0% | 0% | 0% | 0% | 0% | 0% | 0% |
| late-slot | 3% | 0% | 0% | 0% | 0% | 0% | 0% |

### The new market: its Saturday at or above the bar, with the floor

| Policy | 1,200 | 1,500 | 1,800 | 2,100 | 2,400 |
|---|---:|---:|---:|---:|---:|
| late | 0% | 0% | 0% | 0% | 0% |
| late-market | 50% | 8% | 5% | 0% | 0% |
| late-stars | 78% | 70% | 38% | 8% | 0% |
| late-slot | 75% | 68% | 50% | 23% | 3% |

### The Classic's floor

| Policy | 85% | 90% | 95% | 98% | 100% |
|---|---:|---:|---:|---:|---:|
| local | 100% | 98% | 98% | 98% | 98% |
| hour | 100% | 98% | 98% | 98% | 98% |
| hour-prospect | 98% | 98% | 93% | 90% | 85% |
| hour-giveaway | 100% | 100% | 98% | 95% | 95% |
| hour-station | 98% | 98% | 95% | 93% | 88% |
| late | 100% | 98% | 98% | 98% | 95% |
| late-market | 93% | 90% | 88% | 85% | 83% |
| late-stars | 98% | 98% | 90% | 90% | 88% |
| late-slot | 95% | 95% | 90% | 88% | 88% |

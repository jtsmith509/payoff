# Three Saturdays — terms, lift and bars

## What it found, and what shipped (I267)

`pnpm sim saturdays --seeds 1-25` (packages/cli/src/saturdays-harness.ts). Each seed starts the scenario once as New Game will (economy 1, Harbor City's style, and the premise, town, ring-style and settled rules), then plays weeks 23–28 under each approach with fixed choices:

- **none:** his dates taken away: the same Saturdays as the office books them without him (the baseline).
- **office:** every proposal as made.
- **cash / cash-counter:** the office's cards, his three Saturdays at $2.50, $3.00, $3.50 or $4.00, the final Saturday back at the takeover's price; `cash-counter` takes the manager's counteroffer at the takeover.
- **local / local-loss:** the prospect against him on top of each date (he wins dirty, then the prospect wins by DQ twice), and the prospect on top of the final Saturday against the best man on the card, winning clean; `local-loss` asks the manager at the last date to put the prospect over, and when he agrees the prospect wins it clean.
- **town0 … town3:** the office's cards with the final Saturday in Millbrook, and none, the first, the second or the third of his dates there.

The first pass, with the engine's provisional numbers, found three problems:

1. **Harbor City sells out without him.** At the takeover's price the hall is full on every seed (demand 1.3× its seats), so his lift adds nothing at the old price, and the payoffs (51%) and rent (10%) leave the office 39 cents of each extra gate dollar. His first terms ($1,500 plus 25% over $5,000) took more than that on every price tried: cashing in lost money on every seed. **Shipped:** $1,000 plus 15% of each gate over $7,000 (a full house at the old price), the counter $250 plus 30%, and his lift 1.5 (demand ×2.1), so a raised price holds a full hall. Without a raise he still costs the office money on every seed, as the plan asks.
2. **The champion was already a star.** "A headliner with Star Power 500 or more" was met by the office's champion on most seeds without trying. **Shipped:** the star ending is the Star Power a local in the final main event *who faced him on one of his dates* gained since the takeover (the scenario records the roster's Star Power then): +10, before 3,000. A clean win over him is worth about 20 Star Power (TAU_BIG on a man near 1,000); by DQ about 4. The manager's bar on the first meeting is 1.6★ (the critic gave the prospect's first match with him 1.3–2.1★), so he agrees on about two seeds in three, and asking him is what makes the ending.
3. **His Millbrook date left nothing behind.** A town's buzz moves by a twentieth of a star a week, so a sold-out night with a 1.6★ match changed nothing about the return visit, and the town ending was the luck of the final card. **Shipped (engine 0.48.0):** a visiting star's date leaves its town talking: buzz of VISIT_BUZZ (0.3) × the house's occupancy, added like the event budget's build-week buzz and fading with it, 15% a week. So his last date in Millbrook, the week before the return visit, builds the most; the first, the least. Only a visitor with terms carries it; every other run is unchanged.

The money ending now measures his dates against a line the scenario records at the takeover: three full Harbor City Saturdays at the takeover's price, after the payoffs and the rent ($2,000 over it). The baseline nets that line within about $100 (median); the line is what the player can see and check.

**Each approach wins on some seeds and loses on others** (shipped bars, 25 seeds): money 52% cashing in at $3.50 and 48% at $4.00 (12% at $3.00, none at $2.50; the counter is the better deal below about $3.00 and the worse above); a local star 48% asking for the loss (16% without asking, 4% for the office); a town 44% with the last date in Millbrook, 28% the second, 24% the first, none with no date there. Under New Game's rules the return visit drew a little less than without them, so Millbrook's bar is 2,100 (2,200 met it on 36% with the last date). **The decision after the first Saturday changes the outcome:** asking his manager for the loss more than doubles the star ending, and a date moved later builds a stronger return visit. Cashing in without raising the price never meets the money ending.

## The run

Engine 0.48.0, ruleset formula-spec-0.3, constants `4708c1cd355c8ddace685328da55d711e6468293992c9d071ccf8c7416eba926`. 25 territories (seeds 1–25), economy 1; weeks 23–28, his dates in weeks 25, 26, 27, judged on the final Saturday (week 28). His terms: $1,000 plus 15% of each gate over $7,000; the counter $250 plus 30%. His lift 1.5 (the touring giant's 0.125). His manager puts a local over at the last date for $500 after a first meeting of 1.6★ before 3,500. The shipped bars: money $2,000 over three full houses at the takeover's price without him; a local in the final main event 10 Star Power up on the takeover, before 3,000; Millbrook's final house 2,100.

`none` takes his dates away (the baseline: the same Saturdays as the office books them without him). The **line** is what the money ending measures against: three full Harbor City houses at the takeover's price.

## By policy

| Policy | His dates net p25 / median / p75 | Over the line, median | Below the line | Baseline − line, median | His fee median | Demand ÷ capacity: Harbor City / Millbrook | Final house median (town) | Judged headliner (faced him): found, gain median, prospect | Prospect SP start → end | Manager | Refusals | Fallbacks | Money / star / town / won (shipped) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| none | $8,479 / $9,835 / $10,680 | $109 | 44% | $109 | $0 | 1.28 / — | 4,000 (Harbor City) | 0/25, —, 0% | 475 → 454 | — | 16 | 0 | 0% / 0% / 0% / 0% |
| office | $5,744 / $6,835 / $7,733 | −$2,769 | 100% | $109 | $3,000 | 3.23 / — | 4,000 (Harbor City) | 5/25, -0.9, 0% | 475 → 453 | — | 10 | 0 | 0% / 4% / 0% / 4% |
| cash at $2.50 | $7,857 / $9,447 / $10,294 | −$650 | 76% | $109 | $4,350 | 2.10 / — | 4,000 (Harbor City) | 5/25, -1.3, 0% | 475 → 453 | — | 10 | 0 | 0% / 4% / 0% / 4% |
| cash at $3.00 | $8,948 / $10,856 / $11,873 | $917 | 20% | $109 | $5,250 | 1.61 / — | 4,000 (Harbor City) | 5/25, 7.4, 0% | 475 → 453 | — | 10 | 0 | 12% / 4% / 0% / 16% |
| cash at $3.50 | $10,039 / $12,113 / $13,451 | $2,233 | 8% | $109 | $6,150 | 1.23 / — | 4,000 (Harbor City) | 5/25, 7.1, 0% | 475 → 453 | — | 10 | 0 | 52% / 4% / 0% / 56% |
| cash at $4.00 | $9,042 / $11,906 / $13,928 | $1,883 | 16% | $109 | $6,272 | 0.91 / — | 4,000 (Harbor City) | 4/25, -4.2, 0% | 475 → 453 | — | 10 | 0 | 48% / 0% / 0% / 48% |
| cash-counter at $2.50 | $8,757 / $10,347 / $11,194 | $250 | 36% | $109 | $3,450 | 2.10 / — | 4,000 (Harbor City) | 5/25, -1.3, 0% | 475 → 453 | — | 10 | 0 | 12% / 4% / 0% / 16% |
| cash-counter at $3.00 | $8,948 / $10,856 / $11,873 | $917 | 20% | $109 | $5,250 | 1.61 / — | 4,000 (Harbor City) | 5/25, 7.4, 0% | 475 → 453 | — | 10 | 0 | 12% / 4% / 0% / 16% |
| cash-counter at $3.50 | $9,139 / $11,213 / $12,551 | $1,333 | 16% | $109 | $7,050 | 1.23 / — | 4,000 (Harbor City) | 4/25, -3.5, 0% | 475 → 453 | — | 10 | 0 | 24% / 0% / 0% / 24% |
| cash-counter at $4.00 | $9,046 / $10,970 / $12,622 | $976 | 24% | $109 | $7,295 | 0.91 / — | 4,000 (Harbor City) | 4/25, -4.2, 0% | 475 → 453 | — | 10 | 0 | 24% / 0% / 0% / 24% |
| local | $5,744 / $6,835 / $7,733 | −$2,776 | 100% | $109 | $3,150 | 2.98 / — | 4,000 (Harbor City) | 24/25, 2.8, 96% | 475 → 478 | — | 12 | 0 | 0% / 16% / 0% / 16% |
| local-loss | $5,711 / $6,803 / $7,233 | −$3,258 | 100% | $109 | $3,500 | 2.98 / — | 4,000 (Harbor City) | 24/25, 11.1, 96% | 475 → 482 | agreed 17, poor_match 8 | 12 | 0 | 0% / 48% / 0% / 48% |
| town0 | $5,744 / $6,835 / $7,733 | −$2,769 | 100% | $109 | $3,000 | 3.23 / — | 1,611 (Millbrook) | 5/25, -1.1, 0% | 475 → 453 | — | 10 | 0 | 0% / 0% / 0% / 0% |
| town1 | $4,722 / $6,042 / $6,691 | −$4,145 | 100% | $109 | $3,150 | 2.58 / 1.70 | 1,797 (Millbrook) | 5/25, -1.2, 0% | 475 → 453 | — | 10 | 0 | 0% / 0% / 24% / 24% |
| town2 | $4,722 / $6,042 / $6,691 | −$4,150 | 100% | $109 | $3,150 | 2.86 / 1.48 | 1,843 (Millbrook) | 5/25, -1.8, 0% | 475 → 453 | — | 10 | 0 | 0% / 0% / 28% / 28% |
| town3 | $4,567 / $5,607 / $6,356 | −$4,201 | 100% | $109 | $3,000 | 3.16 / 1.32 | 2,060 (Millbrook) | 5/25, -1.1, 0% | 475 → 453 | — | 10 | 0 | 0% / 0% / 44% / 44% |

## Each ending over its bars

*Money:* his dates net at least the column over the line.

| Policy | $0 | $1,000 | $1,500 | $2,000 | $2,500 | $3,000 |
|---|---|---|---|---|---|---|
| office | 0% | 0% | 0% | 0% | 0% | 0% |
| cash at $2.50 | 24% | 12% | 8% | 0% | 0% | 0% |
| cash at $3.00 | 80% | 44% | 28% | 12% | 12% | 8% |
| cash at $3.50 | 92% | 80% | 72% | 52% | 36% | 20% |
| cash at $4.00 | 84% | 60% | 60% | 48% | 40% | 32% |
| cash-counter at $2.50 | 64% | 24% | 16% | 12% | 4% | 0% |
| cash-counter at $3.00 | 80% | 44% | 28% | 12% | 12% | 8% |
| cash-counter at $3.50 | 84% | 60% | 44% | 24% | 20% | 12% |
| cash-counter at $4.00 | 76% | 48% | 44% | 24% | 16% | 16% |
| local | 0% | 0% | 0% | 0% | 0% | 0% |
| local-loss | 0% | 0% | 0% | 0% | 0% | 0% |
| town0 | 0% | 0% | 0% | 0% | 0% | 0% |
| town1 | 0% | 0% | 0% | 0% | 0% | 0% |
| town2 | 0% | 0% | 0% | 0% | 0% | 0% |
| town3 | 0% | 0% | 0% | 0% | 0% | 0% |

*A local star:* the judged headliner (a local in the main event who faced him on his dates) up the row's Star Power on the takeover, before the column's house.

**office**

| Gain | 2,600 | 2,800 | 3,000 | 3,200 |
|---|---|---|---|---|
| +5 | 8% | 8% | 8% | 8% |
| +8 | 8% | 8% | 8% | 8% |
| +10 | 4% | 4% | 4% | 4% |
| +12 | 4% | 4% | 4% | 4% |
| +15 | 4% | 4% | 4% | 4% |

**local**

| Gain | 2,600 | 2,800 | 3,000 | 3,200 |
|---|---|---|---|---|
| +5 | 44% | 44% | 44% | 44% |
| +8 | 24% | 24% | 24% | 24% |
| +10 | 16% | 16% | 16% | 16% |
| +12 | 16% | 16% | 16% | 16% |
| +15 | 4% | 4% | 4% | 4% |

**local-loss**

| Gain | 2,600 | 2,800 | 3,000 | 3,200 |
|---|---|---|---|---|
| +5 | 64% | 64% | 64% | 64% |
| +8 | 56% | 56% | 56% | 56% |
| +10 | 48% | 48% | 48% | 48% |
| +12 | 48% | 48% | 48% | 48% |
| +15 | 36% | 36% | 36% | 36% |

*A town:* the final Saturday in Millbrook at or above the column (`town0` has none of his dates there: the town ending needs one).

| Policy | 1,800 | 2,000 | 2,100 | 2,200 | 2,400 |
|---|---|---|---|---|---|
| town0 | 36% | 16% | 8% | 8% | 0% |
| town1 | 48% | 32% | 24% | 20% | 12% |
| town2 | 56% | 36% | 28% | 24% | 16% |
| town3 | 68% | 56% | 44% | 36% | 28% |

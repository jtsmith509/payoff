# Three Saturdays — terms, lift and bars

## What it found, and what shipped (I267)

`pnpm sim saturdays --seeds 1-25` (packages/cli/src/saturdays-harness.ts). Each seed starts the scenario as New Game will (economy 1) once, then plays weeks 23–28 under each approach with fixed choices:

- **none:** his dates taken away: the same Saturdays as the office books them without him (the baseline).
- **office:** every proposal as made.
- **cash / cash-counter:** the office's cards, his three Saturdays at $2.50, $3.00, $3.50 or $4.00, the final Saturday back at the takeover's price; `cash-counter` takes the manager's counteroffer at the takeover.
- **local / local-loss:** the prospect against him on top of each date (he wins dirty, then the prospect wins by DQ twice), and the prospect on top of the final Saturday against the best man on the card, winning clean; `local-loss` asks the manager at the last date to put the prospect over, and when he agrees the prospect wins it clean.
- **town0 … town3:** the office's cards with the final Saturday in Millbrook, and none, the first, the second or the third of his dates there.

The first pass, with the engine's provisional numbers, found three problems:

1. **Harbor City sells out without him.** At the takeover's price the hall is full on every seed (demand 1.3× its seats), so his lift adds nothing at the old price, and the payoffs (51%) and rent (10%) leave the office 39 cents of each extra gate dollar. His first terms ($1,500 plus 25% over $5,000) took more than that on every price tried: cashing in lost money on every seed. **Shipped:** $1,000 plus 15% of each gate over $7,000 (a full house at the old price), the counter $250 plus 30%, and his lift 1.5 (demand ×2.1), so a raised price holds a full hall. Without a raise he still costs the office money on every seed, as the plan asks.
2. **The champion was already a star.** "A headliner with Star Power 500 or more" was met by the office's champion on most seeds without trying. **Shipped:** the star ending is the Star Power a local in the final main event *who faced him on one of his dates* gained since the takeover (the scenario records the roster's Star Power then): +10, before 3,000. A clean win over him is worth about 20 Star Power (TAU_BIG on a man near 1,000); by DQ about 4. The manager's bar on the first meeting is 1.6★ (the critic gave the prospect's first match with him 1.3–2.1★), so he agrees on about half the seeds, and asking him is what makes the ending.
3. **His Millbrook date left nothing behind.** A town's buzz moves by a twentieth of a star a week, so a sold-out night with a 1.6★ match changed nothing about the return visit, and the town ending was the luck of the final card. **Shipped (engine 0.48.0):** a visiting star's date leaves its town talking: buzz of VISIT_BUZZ (0.3) × the house's occupancy, added like the event budget's build-week buzz and fading with it, 15% a week. So his last date in Millbrook, the week before the return visit, builds the most; the first, the least. Only a visitor with terms carries it; every other run is unchanged.

The money ending now measures his dates against a line the scenario records at the takeover: three full Harbor City Saturdays at the takeover's price, after the payoffs and the rent ($2,000 over it). The baseline nets that line within about $300 (median); the line is what the player can see and check.

**Each approach wins on some seeds and loses on others** (shipped bars, 25 seeds): money 52% cashing in at $3.50 or $4.00 (12% at $3.00, none at $2.50; the counter is the better deal below about $3.00 and the worse above); a local star 36% asking for the loss (16% without asking, 8% for the office); a town 52% with the last date in Millbrook, 32% the second, 24% the first, none with no date there. **The decision after the first Saturday changes the outcome:** asking his manager for the loss more than doubles the star ending, and a date moved later builds a stronger return visit. Cashing in without raising the price never meets the money ending.

## The run

Engine 0.48.0, ruleset formula-spec-0.3, constants `4708c1cd355c8ddace685328da55d711e6468293992c9d071ccf8c7416eba926`. 25 territories (seeds 1–25), economy 1; weeks 23–28, his dates in weeks 25, 26, 27, judged on the final Saturday (week 28). His terms: $1,000 plus 15% of each gate over $7,000; the counter $250 plus 30%. His lift 1.5 (the touring giant's 0.125). His manager puts a local over at the last date for $500 after a first meeting of 1.6★ before 3,500. The shipped bars: money $2,000 over three full houses at the takeover's price without him; a local in the final main event 10 Star Power up on the takeover, before 3,000; Millbrook's final house 2,200.

`none` takes his dates away (the baseline: the same Saturdays as the office books them without him). The **line** is what the money ending measures against: three full Harbor City houses at the takeover's price.

## By policy

| Policy | His dates net p25 / median / p75 | Over the line, median | Below the line | Baseline − line, median | His fee median | Demand ÷ capacity: Harbor City / Millbrook | Final house median (town) | Judged headliner (faced him): found, gain median, prospect | Prospect SP start → end | Manager | Refusals | Fallbacks | Money / star / town / won (shipped) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| none | $8,545 / $9,803 / $10,804 | $310 | 40% | $310 | $0 | 1.32 / — | 4,000 (Harbor City) | 0/25, —, 0% | 475 → 448 | — | 18 | 0 | 0% / 0% / 0% / 0% |
| office | $5,744 / $6,835 / $7,733 | −$2,769 | 100% | $310 | $3,000 | 3.26 / — | 4,000 (Harbor City) | 3/25, 16.7, 0% | 475 → 452 | — | 12 | 0 | 0% / 8% / 0% / 8% |
| cash at $2.50 | $7,857 / $9,447 / $10,294 | −$650 | 76% | $310 | $4,350 | 2.12 / — | 4,000 (Harbor City) | 3/25, 13.9, 0% | 475 → 449 | — | 12 | 0 | 0% / 8% / 0% / 8% |
| cash at $3.00 | $8,948 / $10,856 / $11,873 | $917 | 20% | $310 | $5,250 | 1.62 / — | 4,000 (Harbor City) | 3/25, 12.9, 0% | 475 → 449 | — | 12 | 0 | 12% / 8% / 0% / 20% |
| cash at $3.50 | $10,039 / $12,105 / $13,451 | $2,233 | 8% | $310 | $6,150 | 1.24 / — | 4,000 (Harbor City) | 3/25, 12.0, 0% | 475 → 449 | — | 12 | 0 | 52% / 8% / 0% / 56% |
| cash at $4.00 | $9,577 / $12,169 / $13,277 | $2,044 | 16% | $310 | $6,274 | 0.90 / — | 4,000 (Harbor City) | 2/25, 4.8, 0% | 475 → 448 | — | 12 | 0 | 52% / 4% / 0% / 52% |
| cash-counter at $2.50 | $8,757 / $10,347 / $11,194 | $250 | 36% | $310 | $3,450 | 2.12 / — | 4,000 (Harbor City) | 3/25, 13.9, 0% | 475 → 449 | — | 12 | 0 | 12% / 8% / 0% / 20% |
| cash-counter at $3.00 | $8,948 / $10,856 / $11,873 | $917 | 20% | $310 | $5,250 | 1.62 / — | 4,000 (Harbor City) | 3/25, 12.9, 0% | 475 → 449 | — | 12 | 0 | 12% / 8% / 0% / 20% |
| cash-counter at $3.50 | $9,139 / $11,240 / $12,551 | $1,333 | 16% | $310 | $7,050 | 1.24 / — | 4,000 (Harbor City) | 3/25, 12.0, 0% | 475 → 452 | — | 12 | 0 | 24% / 8% / 0% / 28% |
| cash-counter at $4.00 | $9,136 / $11,004 / $12,245 | $1,094 | 20% | $310 | $7,297 | 0.90 / — | 4,000 (Harbor City) | 2/25, 4.8, 0% | 475 → 452 | — | 12 | 0 | 24% / 4% / 0% / 24% |
| local | $5,744 / $6,835 / $7,733 | −$2,776 | 100% | $310 | $3,150 | 2.94 / — | 4,000 (Harbor City) | 24/25, 3.2, 96% | 475 → 478 | — | 10 | 0 | 0% / 16% / 0% / 16% |
| local-loss | $5,711 / $6,803 / $7,551 | −$3,243 | 100% | $310 | $3,500 | 2.94 / — | 4,000 (Harbor City) | 24/25, 7.2, 96% | 475 → 482 | poor_match 12, agreed 13 | 10 | 0 | 0% / 36% / 0% / 36% |
| town0 | $5,744 / $6,835 / $7,733 | −$2,769 | 100% | $310 | $3,000 | 3.26 / — | 1,786 (Millbrook) | 3/25, 16.9, 0% | 475 → 452 | — | 12 | 0 | 0% / 0% / 0% / 0% |
| town1 | $4,722 / $6,042 / $6,691 | −$4,145 | 100% | $310 | $3,150 | 2.56 / 1.71 | 1,964 (Millbrook) | 3/25, 16.5, 0% | 475 → 452 | — | 12 | 0 | 0% / 0% / 24% / 24% |
| town2 | $4,722 / $6,042 / $6,691 | −$4,150 | 100% | $310 | $3,150 | 2.64 / 1.51 | 2,012 (Millbrook) | 3/25, 17.1, 0% | 475 → 452 | — | 12 | 0 | 0% / 0% / 32% / 32% |
| town3 | $4,567 / $5,607 / $6,356 | −$4,201 | 100% | $310 | $3,000 | 3.15 / 1.35 | 2,294 (Millbrook) | 3/25, 18.5, 0% | 475 → 452 | — | 12 | 0 | 0% / 0% / 52% / 52% |

## Each ending over its bars

*Money:* his dates net at least the column over the line.

| Policy | $0 | $1,000 | $1,500 | $2,000 | $2,500 | $3,000 |
|---|---|---|---|---|---|---|
| office | 0% | 0% | 0% | 0% | 0% | 0% |
| cash at $2.50 | 24% | 12% | 8% | 0% | 0% | 0% |
| cash at $3.00 | 80% | 44% | 28% | 12% | 12% | 8% |
| cash at $3.50 | 92% | 80% | 72% | 52% | 36% | 24% |
| cash at $4.00 | 84% | 68% | 64% | 52% | 32% | 28% |
| cash-counter at $2.50 | 64% | 24% | 16% | 12% | 4% | 0% |
| cash-counter at $3.00 | 80% | 44% | 28% | 12% | 12% | 8% |
| cash-counter at $3.50 | 84% | 60% | 44% | 24% | 20% | 16% |
| cash-counter at $4.00 | 80% | 52% | 40% | 24% | 16% | 16% |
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
| +10 | 8% | 8% | 8% | 8% |
| +12 | 8% | 8% | 8% | 8% |
| +15 | 8% | 8% | 8% | 8% |

**local**

| Gain | 2,600 | 2,800 | 3,000 | 3,200 |
|---|---|---|---|---|
| +5 | 44% | 44% | 44% | 44% |
| +8 | 20% | 20% | 20% | 20% |
| +10 | 16% | 16% | 16% | 16% |
| +12 | 8% | 8% | 8% | 8% |
| +15 | 4% | 4% | 4% | 4% |

**local-loss**

| Gain | 2,600 | 2,800 | 3,000 | 3,200 |
|---|---|---|---|---|
| +5 | 60% | 60% | 60% | 60% |
| +8 | 44% | 44% | 44% | 44% |
| +10 | 36% | 36% | 36% | 36% |
| +12 | 36% | 36% | 36% | 36% |
| +15 | 28% | 28% | 28% | 28% |

*A town:* the final Saturday in Millbrook at or above the column (`town0` has none of his dates there: the town ending needs one).

| Policy | 1,800 | 2,000 | 2,200 | 2,400 |
|---|---|---|---|---|
| town0 | 44% | 24% | 4% | 4% |
| town1 | 64% | 48% | 24% | 20% |
| town2 | 72% | 52% | 32% | 20% |
| town3 | 88% | 80% | 52% | 36% |

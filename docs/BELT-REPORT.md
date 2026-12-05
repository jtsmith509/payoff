# The Vacant Belt — threshold harness

Engine 0.41.0, ruleset formula-spec-0.3, constants `4708c1cd355c8ddace685328da55d711e6468293992c9d071ccf8c7416eba926`. 40 territories (seeds 1–40), economy 1, Feud-first and Mixed; weeks 14–21, judged on May's Saturday (week 21). The shipped bars: May's gate $7,000 or more, and a champion with Star Power 500 or more.

## The policies

`pnpm sim belt --seeds 1-40` (packages/cli/src/belt-harness.ts). Each run starts the scenario as New Game does and plays weeks 14–21:

- **office:** every proposal as made: the AI's own booker and office.
- **veteran:** crown the reliable veteran. He headlines the loop each week and wins; on April's Saturday he wins the vacant title on top of the card, and on May's he defends it on top.
- **prospect:** build the prospect. He and the veteran headline the loop each week and the prospect wins; he takes the vacant title from the veteran on top of April's Saturday and beats him again on May's.
- **prospect-may:** the prospect's build with the title held back for May: April's Saturday is their non-title match (the prospect wins), and he wins the vacant title from the veteran on top of May's.

Each runs at the office's price on the two Saturdays, and at $1.75, $2.00 and $2.25 there. A fallback is a week the policy's cards were refused (a wrestler hurt or unavailable) and the office's ran instead.

## By policy and price

| Policy | Champion: veteran / prospect / other / none | Gate p25 / median / p75 | House median | Demand ÷ capacity, median | Champion SP p25 / median / p75 | Veteran SP start → end | Prospect SP start → end | Appeal median | Refusals | Fallbacks | Won (shipped) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| office | 18% / 0% / 83% / 0% | $6,000 / $6,000 / $6,000 | 100% | 1.41 | 330 / 492 / 567 | 613 → 611 | 428 → 401 | 15.05 | 8 | 0 | 0% |
| office at $1.75 | 18% / 0% / 83% / 0% | $7,000 / $7,000 / $7,000 | 100% | 1.20 | 329 / 491 / 567 | 613 → 610 | 428 → 401 | 15.05 | 8 | 0 | 38% |
| office at $2.00 | 18% / 0% / 83% / 0% | $7,189 / $8,000 / $8,000 | 100% | 1.05 | 328 / 490 / 566 | 613 → 609 | 428 → 401 | 15.05 | 8 | 0 | 38% |
| office at $2.25 | 18% / 0% / 83% / 0% | $7,073 / $8,018 / $8,735 | 89% | 0.92 | 327 / 488 / 564 | 613 → 608 | 428 → 401 | 15.04 | 8 | 0 | 33% |
| veteran | 100% / 0% / 0% / 0% | $4,000 / $5,858 / $6,000 | 100% | 1.35 | 637 / 688 / 736 | 613 → 688 | 428 → 405 | 12.28 | 8 | 0 | 0% |
| veteran at $1.75 | 100% / 0% / 0% / 0% | $6,231 / $6,829 / $7,000 | 98% | 1.02 | 634 / 688 / 736 | 613 → 688 | 428 → 405 | 12.29 | 8 | 0 | 48% |
| veteran at $2.00 | 100% / 0% / 0% / 0% | $6,231 / $6,831 / $7,873 | 85% | 0.89 | 633 / 687 / 735 | 613 → 687 | 428 → 405 | 12.29 | 8 | 0 | 48% |
| veteran at $2.25 | 100% / 0% / 0% / 0% | $6,131 / $6,725 / $7,755 | 75% | 0.78 | 632 / 686 / 734 | 613 → 686 | 428 → 405 | 12.29 | 8 | 0 | 43% |
| prospect | 0% / 95% / 3% / 3% | $4,000 / $4,000 / $5,861 | 100% | 1.53 | 480 / 521 / 573 | 613 → 538 | 428 → 524 | 13.01 | 14 | 9 | 0% |
| prospect at $1.75 | 0% / 95% / 3% / 3% | $6,595 / $7,000 / $7,000 | 100% | 1.09 | 478 / 519 / 572 | 613 → 537 | 428 → 522 | 13.23 | 14 | 9 | 38% |
| prospect at $2.00 | 0% / 95% / 3% / 3% | $6,594 / $7,160 / $8,000 | 90% | 0.95 | 477 / 519 / 571 | 613 → 536 | 428 → 521 | 13.23 | 14 | 9 | 38% |
| prospect at $2.25 | 0% / 95% / 3% / 3% | $6,491 / $7,048 / $8,042 | 78% | 0.83 | 477 / 518 / 570 | 613 → 535 | 428 → 520 | 13.18 | 13 | 9 | 38% |
| prospect-may | 0% / 98% / 3% / 0% | $4,000 / $4,000 / $5,861 | 100% | 1.50 | 493 / 533 / 590 | 613 → 538 | 428 → 529 | 12.87 | 11 | 3 | 0% |
| prospect-may at $1.75 | 0% / 98% / 3% / 0% | $6,595 / $7,000 / $7,000 | 100% | 1.06 | 493 / 532 / 589 | 613 → 537 | 428 → 528 | 13.01 | 11 | 3 | 45% |
| prospect-may at $2.00 | 0% / 98% / 3% / 0% | $6,594 / $7,160 / $8,000 | 90% | 0.93 | 492 / 532 / 588 | 613 → 536 | 428 → 527 | 13.01 | 11 | 3 | 45% |
| prospect-may at $2.25 | 0% / 98% / 3% / 0% | $6,491 / $7,048 / $7,955 | 78% | 0.81 | 491 / 531 / 587 | 613 → 535 | 428 → 526 | 13.01 | 11 | 3 | 45% |

## Reading it

- **The office keeps slipping.** Left alone it prices May's Saturday at $1.50 or less to keep the hall full: $6,000 at best, and no run wins. It crowns someone else four times in five.
- **The veteran is safe on Star Power and risky at the door.** He starts at 613 and ends near 688, so the Star Power goal is never in doubt. But a hall that sells out at the office's price barely sells out at $1.75 with him on top (demand 1.02 of capacity), and at $2.00 it's 85% full: the owner has to judge how far the price will go. He wins about half the runs (48%).
- **The prospect draws the house and has to earn the Star Power.** He fills the hall at $1.75 with room to spare (demand 1.09) and at $2.00 still sells 90%, but he starts near 428 and has to climb past 500 by May. Crowned in April he reaches it in a little over half the runs (38% won); holding the title for May, so the crowning is his biggest win, gets him there more often (45%).
- **So each strategy has its own risk,** which is what the style plan asked of the scenario (step 5): the veteran's is the price, the prospect's is his climb. Neither is a sure thing at the shipped bars, and the bars sit where the two are close.
- **The office at a better price wins too** (38%), with whoever its booker crowns. The scenario doesn't forbid it; the finale says who wore the belt.
- **What moves the verdict** (at $1.75, from the grids below): a $6,000 gate bar would pass 88% of the veteran's runs and 55% of the prospect's, so the price would stop mattering; $8,000 passes none. A Star Power bar of 450 lifts the prospect from 38% to 53% and leaves the veteran where he is; 550 drops the prospect to 20%.

## The whole verdict over the bars

A champion, May's gate at or above the column, and his Star Power at or above the row.

### office

| SP \ gate | $6,000 | $7,000 | $8,000 | $9,000 | $10,000 |
|---|---|---|---|---|---|
| 400 | 53% | 0% | 0% | 0% | 0% |
| 450 | 48% | 0% | 0% | 0% | 0% |
| 500 | 40% | 0% | 0% | 0% | 0% |
| 550 | 28% | 0% | 0% | 0% | 0% |
| 600 | 18% | 0% | 0% | 0% | 0% |

### office at $1.75

| SP \ gate | $6,000 | $7,000 | $8,000 | $9,000 | $10,000 |
|---|---|---|---|---|---|
| 400 | 63% | 48% | 0% | 0% | 0% |
| 450 | 58% | 43% | 0% | 0% | 0% |
| 500 | 45% | 38% | 0% | 0% | 0% |
| 550 | 33% | 28% | 0% | 0% | 0% |
| 600 | 20% | 15% | 0% | 0% | 0% |

### office at $2.00

| SP \ gate | $6,000 | $7,000 | $8,000 | $9,000 | $10,000 |
|---|---|---|---|---|---|
| 400 | 63% | 48% | 30% | 0% | 0% |
| 450 | 58% | 43% | 28% | 0% | 0% |
| 500 | 45% | 38% | 25% | 0% | 0% |
| 550 | 33% | 28% | 18% | 0% | 0% |
| 600 | 20% | 15% | 8% | 0% | 0% |

### office at $2.25

| SP \ gate | $6,000 | $7,000 | $8,000 | $9,000 | $10,000 |
|---|---|---|---|---|---|
| 400 | 63% | 43% | 28% | 8% | 0% |
| 450 | 58% | 38% | 25% | 5% | 0% |
| 500 | 45% | 33% | 23% | 5% | 0% |
| 550 | 28% | 20% | 13% | 3% | 0% |
| 600 | 20% | 13% | 8% | 0% | 0% |

### veteran

| SP \ gate | $6,000 | $7,000 | $8,000 | $9,000 | $10,000 |
|---|---|---|---|---|---|
| 400 | 48% | 0% | 0% | 0% | 0% |
| 450 | 48% | 0% | 0% | 0% | 0% |
| 500 | 48% | 0% | 0% | 0% | 0% |
| 550 | 45% | 0% | 0% | 0% | 0% |
| 600 | 45% | 0% | 0% | 0% | 0% |

### veteran at $1.75

| SP \ gate | $6,000 | $7,000 | $8,000 | $9,000 | $10,000 |
|---|---|---|---|---|---|
| 400 | 88% | 48% | 0% | 0% | 0% |
| 450 | 88% | 48% | 0% | 0% | 0% |
| 500 | 88% | 48% | 0% | 0% | 0% |
| 550 | 85% | 48% | 0% | 0% | 0% |
| 600 | 83% | 48% | 0% | 0% | 0% |

### veteran at $2.00

| SP \ gate | $6,000 | $7,000 | $8,000 | $9,000 | $10,000 |
|---|---|---|---|---|---|
| 400 | 88% | 48% | 25% | 0% | 0% |
| 450 | 88% | 48% | 25% | 0% | 0% |
| 500 | 88% | 48% | 25% | 0% | 0% |
| 550 | 85% | 48% | 25% | 0% | 0% |
| 600 | 83% | 48% | 25% | 0% | 0% |

### veteran at $2.25

| SP \ gate | $6,000 | $7,000 | $8,000 | $9,000 | $10,000 |
|---|---|---|---|---|---|
| 400 | 83% | 43% | 20% | 3% | 0% |
| 450 | 83% | 43% | 20% | 3% | 0% |
| 500 | 83% | 43% | 20% | 3% | 0% |
| 550 | 80% | 43% | 20% | 3% | 0% |
| 600 | 78% | 40% | 18% | 3% | 0% |

### prospect

| SP \ gate | $6,000 | $7,000 | $8,000 | $9,000 | $10,000 |
|---|---|---|---|---|---|
| 400 | 25% | 0% | 0% | 0% | 0% |
| 450 | 25% | 0% | 0% | 0% | 0% |
| 500 | 20% | 0% | 0% | 0% | 0% |
| 550 | 15% | 0% | 0% | 0% | 0% |
| 600 | 10% | 0% | 0% | 0% | 0% |

### prospect at $1.75

| SP \ gate | $6,000 | $7,000 | $8,000 | $9,000 | $10,000 |
|---|---|---|---|---|---|
| 400 | 80% | 53% | 0% | 0% | 0% |
| 450 | 80% | 53% | 0% | 0% | 0% |
| 500 | 55% | 38% | 0% | 0% | 0% |
| 550 | 33% | 20% | 0% | 0% | 0% |
| 600 | 15% | 8% | 0% | 0% | 0% |

### prospect at $2.00

| SP \ gate | $6,000 | $7,000 | $8,000 | $9,000 | $10,000 |
|---|---|---|---|---|---|
| 400 | 80% | 53% | 28% | 0% | 0% |
| 450 | 80% | 53% | 28% | 0% | 0% |
| 500 | 55% | 38% | 20% | 0% | 0% |
| 550 | 33% | 20% | 8% | 0% | 0% |
| 600 | 15% | 8% | 3% | 0% | 0% |

### prospect at $2.25

| SP \ gate | $6,000 | $7,000 | $8,000 | $9,000 | $10,000 |
|---|---|---|---|---|---|
| 400 | 80% | 50% | 25% | 10% | 0% |
| 450 | 80% | 50% | 25% | 10% | 0% |
| 500 | 55% | 38% | 20% | 8% | 0% |
| 550 | 33% | 20% | 8% | 3% | 0% |
| 600 | 15% | 8% | 3% | 3% | 0% |

### prospect-may

| SP \ gate | $6,000 | $7,000 | $8,000 | $9,000 | $10,000 |
|---|---|---|---|---|---|
| 400 | 25% | 0% | 0% | 0% | 0% |
| 450 | 25% | 0% | 0% | 0% | 0% |
| 500 | 20% | 0% | 0% | 0% | 0% |
| 550 | 15% | 0% | 0% | 0% | 0% |
| 600 | 10% | 0% | 0% | 0% | 0% |

### prospect-may at $1.75

| SP \ gate | $6,000 | $7,000 | $8,000 | $9,000 | $10,000 |
|---|---|---|---|---|---|
| 400 | 85% | 58% | 0% | 0% | 0% |
| 450 | 85% | 58% | 0% | 0% | 0% |
| 500 | 63% | 45% | 0% | 0% | 0% |
| 550 | 38% | 25% | 0% | 0% | 0% |
| 600 | 18% | 10% | 0% | 0% | 0% |

### prospect-may at $2.00

| SP \ gate | $6,000 | $7,000 | $8,000 | $9,000 | $10,000 |
|---|---|---|---|---|---|
| 400 | 85% | 58% | 28% | 0% | 0% |
| 450 | 85% | 58% | 28% | 0% | 0% |
| 500 | 63% | 45% | 23% | 0% | 0% |
| 550 | 38% | 25% | 10% | 0% | 0% |
| 600 | 18% | 10% | 3% | 0% | 0% |

### prospect-may at $2.25

| SP \ gate | $6,000 | $7,000 | $8,000 | $9,000 | $10,000 |
|---|---|---|---|---|---|
| 400 | 85% | 55% | 25% | 10% | 0% |
| 450 | 85% | 55% | 25% | 10% | 0% |
| 500 | 63% | 45% | 20% | 8% | 0% |
| 550 | 38% | 25% | 8% | 3% | 0% |
| 600 | 18% | 10% | 3% | 3% | 0% |

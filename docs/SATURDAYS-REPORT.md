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

## Easy's advice (D202, engine 0.57.0)

Easy's third benchmark asks whether the Office's advice, read from the page's own figures, plays the scenario well. `saturdaysAdvice` (packages/engine/src/ai/saturdays-advice.ts) reads `saturdaysFiguresOf` and nothing else: his terms and dates, the prospect, the manager's terms, each local's first match with him, the booker's forecast for the prospect's first meeting with him (from his first week, when the booker's view has him), the office's Saturday house in Harbor City at $3.50 with his lift, from its own Saturdays, his dates' net from the books against the line, and Saturday's price at the takeover. It gives three plans, one per ending:

- **Money:** his three dates at $3.50 in Harbor City, no counteroffer, the booker's cards, then back to the takeover's price on the Saturday after.
- **A local star:** the prospect against him on every date (he wins dirty on the first, then the prospect by DQ, clean on the last if the loss is agreed), the loss asked for at his last date, and the prospect over the best man left on the Saturday after, clean. His later dates at $3.50; the first at $3.50 only when the office's forecast house at that price clears the manager's 3,500, otherwise at the office's price. Before they meet, his second date goes to Millbrook (the hedge), at the office's price there: a date can only be moved in a week before it, so without the hedge a refused loss left Millbrook two moves away, and the switch could only reach his third date.
- **Millbrook:** his second date (while it can still move, else the third) and the Saturday after in Millbrook, at the office's price (it prices each town's Saturdays).

Each plan has a checkpoint: the money plan his dates' net projected against three lines and the bar; the star plan the forecast for the first meeting against the manager's 1.6★ and 3,500, then the manager's answer once they've met; Millbrook whether one of his dates is there or can still move. The star plan is recommended from the takeover, the provisional pick. At the checkpoint after his first date the advice keeps it when the manager will put the prospect over; otherwise it recommends money if his first date is on the line's pace, else Millbrook.

`sim saturdays` follows it four ways: `advice` (the recommendation, switching when told), and `advice-money`, `advice-star`, `advice-town` (one plan throughout).

### The pass bar and the seeds

The bar was set before the work: (1) `advice` at least 5 points over the best fixed policy, and at least 60%; (2) on the seeds the best fixed policy loses, `advice` wins at least a third; (3) each plan's policy meets its own ending at least as often as the fixed policy aimed at it (money: `cash` at $3.50; the star: `local-loss`; Millbrook: the best `town` route). Tune on seeds 1–40, judge once on 201–300; on a miss, fix on 1–40 and judge on 301–400. After the miss on 301–400 the designer chose a fix on 1–40 and one more judgment, on fresh seeds 401–500.

**The rules.** The page always plays under the New Game rules (moves, halls and admission), whose bars are $4,500 and 2,350. `sim saturdays` without `--admission on` plays without them (bars $2,000 and 2,100). The first round of tuning and the look at 201–300 ran without them by mistake; everything after ran with `--admission on`.

**Every look, in order:**

| Seeds | Rules | What changed before it | `advice` | Best fixed | Bars |
|---|---|---|---:|---|---|
| 1–40 (4 runs, 4 switch variants) | base | the takeover's price after his dates; the forecast from his first week; his lift in the office's house; the star plan provisional until the meeting | 70.0% | `cash` 55.0% | all met |
| 201–300 | base | — | 79.0% | `cash` 60.0% | all met (wrong rules: not a judgment) |
| 1–40 | New Game | — | 67.5% | `town2` 60.0% | (3) missed: Millbrook 37.5% against `town2` 60.0% |
| 1–40 | New Game | Millbrook, and the star plan's first date, at the office's price (it prices each town's Saturdays) | 65.0% | `town2` 60.0% | all met |
| 301–400 | New Game | — (the first judgment) | 61.0% | `town2` 65.0% | **(1) missed**; (2) 14 of 35 and (3) met |
| 1–40 | New Game | the hedge: the star plan's second date in Millbrook before the meeting | 70.0% | `town2` 60.0% | all met |
| **401–500** | New Game | — (the second judgment, fresh seeds, the designer's call after the miss) | **70.0%** | `town2` 64.0% | **all met** |

Under the New Game rules the takeover's price is Harbor City's; setting it in Millbrook priced the town plan's dates out of the 2,350 bar, which is what the fourth run fixed. The miss on 301–400 came from the switch: when the manager refused, the advice could move only his third date to Millbrook, and `advice` reached the town ending on 10 seeds against 65 for `town2`, which moves the second. The hedge was found on 1–40 alone: on the 15 seeds the manager refused there, `advice` had won 6 to `town2`'s 11, and with the hedge 9 (it changed four seeds of the 40: three won, one lost) and was judged once on 401–500. The first two tries at 401–500 stopped on two bugs, not on the advice: a Saturday week's loop card short a pair without the visiting star (seed 421, under seven policies, the office's own among them; fixed in the engine and the card builder) and `local-loss` asking for a loss to a prospect who had left (seed 442; fixed in the harness). Only the exit codes were read while they were found.

### The judgment: seeds 401–500 (New Game rules)

| Policy | Runs | First recommended (money · star · town) | Finished on (money · star · town) | Weeks behind (mean) | Manager | Money | Star | Town | Won |
|---|---:|---|---|---:|---|---:|---:|---:|---:|
| advice | 100 | 0% · 100% · 0% | 0% · 54% · 46% | 0.7 | agreed 54 | 0% | 43% | 27% | 70% |
| advice-money | 100 | 100% · 0% · 0% | 100% · 0% · 0% | 1.6 | — | 47% | 2% | 0% | 47% |
| advice-star | 100 | 0% · 100% · 0% | 0% · 100% · 0% | 2.1 | agreed 54, poor_match 45 | 0% | 49% | 0% | 49% |
| advice-town | 100 | 0% · 0% · 100% | 0% · 0% · 100% | 1.0 | — | 0% | 0% | 64% | 64% |

1. **`advice` 70.0% against the best fixed policy, `town2`, at 64.0%:** met (5 points over it and 60% needed).
2. **On the 36 seeds `town2` loses, `advice` wins 15:** met (12.0 needed).
3. **Each plan at its own ending:** money 47.0% (`cash` at $3.50 47.0%), the star 49.0% (`local-loss` 47.0%), Millbrook 64.0% (`town2` 64.0%): met.

**What fell short.** The money plan only ties `cash` at $3.50 (it is the same play), and the recommendation never ends on it: when the manager refused, his first date was behind the money's pace on every seed of 401–500, so the switch went to Millbrook. Millbrook only ties `town2` (the same route). The booker's forecast for the first meeting runs low (under the meeting's stars on 31 of 40 tuning seeds), so it can't choose between the star plan and Millbrook before they meet; the hedge keeps both open instead.

**Tuning seeds 1–40** (the same code):

| Policy | Runs | First recommended (money · star · town) | Finished on (money · star · town) | Weeks behind (mean) | Manager | Money | Star | Town | Won |
|---|---:|---|---|---:|---|---:|---:|---:|---:|
| advice | 40 | 0% · 100% · 0% | 0% · 63% · 38% | 0.7 | agreed 25 | 0% | 48% | 23% | 70% |
| advice-money | 40 | 100% · 0% · 0% | 100% · 0% · 0% | 1.7 | — | 48% | 3% | 0% | 50% |
| advice-star | 40 | 0% · 100% · 0% | 0% · 100% · 0% | 1.9 | agreed 25, poor_match 15 | 0% | 53% | 0% | 53% |
| advice-town | 40 | 0% · 0% · 100% | 0% · 0% · 100% | 1.0 | — | 0% | 0% | 60% | 60% |

Bars on 1–40: (1) 70.0% against `town2` at 60.0%; (2) 7 of 16; (3) money 47.5% (47.5%), the star 52.5% (`local-loss` 52.5%), Millbrook 60.0% (`town2` 60.0%).

**On engine 0.58.0 (I297)**, after the checkpoints moved to the dates as they ran (the manager's answer once given, a Millbrook date worked, the Saturday after out of reach) and the advice learned the plan the owner chose, seeds 401–500 were run again: every advice row and all three bars are as above (`advice` 70.0% against `town2` 64.0%; bar 2, 15 of 36).

**Without the move rules (engine 0.60.0, I302, D203).** A new game no longer starts with the move rules. Without them a town's talk fades week to week, so the later Millbrook date is the better one: `town1`/`town2`/`town3` win 56/60/64% on 401–500 (with moves 50/64/35%). The Millbrook plan now moves his last date that can still move. Judged on 401–500 and, so it isn't tuned to one set, on fresh seeds 501–600:

| Seeds | `advice` | Best fixed | Bar 1 | Bar 2 | Bar 3 (money · star · town) |
|---|---:|---|---|---|---|
| 401–500 | 67.0% | `town3` 64.0% | missed (69% needed) | 17 of 36: met | 56 (56) · 50 (50) · 64 (64): met |
| 501–600 | 69.0% | `town3` 69.0% | missed (74% needed) | 14 of 31: met | 58 (58) · 55 (55) · 69 (69): met |

One more change was tried and reverted: dropping the star plan at the checkpoint when the prospect hadn't gained since the takeover made both sets worse (60% and 67% at a gain of 0 or less). The designer chose to ship with bar 1 missed; the redesign is Parking lot entry 72. Seed 582 had stopped the first run on 501–600: the prospect left at the top of his last date's week and the loss was still asked of him; the advice and `local-loss` now treat him as gone.

**Under the finishes rules (engine 0.63.0, D207).** A new game now starts with draws, stipulations and falls. With them the middle Millbrook date is the better one again: `town1`/`town2`/`town3` win 54/63/35% on 401–500 and 57/70/47% on 501–600, at a Millbrook bar of 2,400 (raised from 2,350 so the best route wins about as often as it did without the rules: 13 of 25 on the tuning seeds, against 12). Easy's Millbrook plan, still sending his last movable date, fell to 35% and 47%, so under the finishes rules it sends his second date, as under the move rules. Judged on both sets:

| Seeds | `advice` | Best fixed | Bar 1 | Bar 2 | Bar 3 (money · star · town) |
|---|---:|---|---|---|---|
| 401–500 | 63.0% | `town2` 63.0% | missed (68% needed) | 12 of 37: missed (12.3 needed) | 51 (51) · 41 (41) · 63 (63): met |
| 501–600 | 71.0% | `town2` 70.0% | missed (75% needed) | 9 of 30: missed (10 needed) | 52 (52) · 47 (47) · 70 (70): met |

Bar 2 moved from met to missed on both sets, each by under one seed; bar 3 is met again with the second-date route (with the last-date route it was missed). The designer chose to ship with bar 2 recorded as missed.

**Under the feud rules (engine 0.64.0, D209).** A new game now starts with the feud rules too. On the tuning seeds 1–25 the best Millbrook route still meets the 2,400 bar 13 or 14 times (13 without, 14 with), so the bars are unchanged (docs/FEUDS-REPORT.md). Judged on both sets, the plans as they were:

| Seeds | `advice` | Best fixed | Bar 1 | Bar 2 | Bar 3 (money · star · town) |
|---|---:|---|---|---|---|
| 401–500 | 65.0% | `town2` 66.0% | missed (71% needed) | 10 of 34: missed (11.3 needed) | 52 (52) · 35 (38) · 66 (66): star missed |
| 501–600 | 70.0% | `town2` 73.0% | missed (78% needed) | 7 of 27: missed (9 needed) | 53 (53) · 41 (43) · 73 (73): star missed |

Bars 1 and 2 are missed as under the finishes rules. Bar 3's star plan, tied with `local-loss` before, now trails it by three points and two; why was not looked into. Recorded, not tuned: a fix would be tuned on 1–40 and judged on fresh seeds, a designer's call. The designer folded it into Parking lot entry 72 on 2026-12-12, so the redesign takes it with bars 1 and 2.

## The run

Engine 0.63.0, ruleset formula-spec-0.3, constants `4708c1cd355c8ddace685328da55d711e6468293992c9d071ccf8c7416eba926`. 100 territories (seeds 401–500), economy 1; weeks 23–28, his dates in weeks 25, 26, 27, judged on the final Saturday (week 28). His terms: $1,000 plus 15% of each gate over $7,000; the counter $250 plus 30%. His lift 1.5 (the touring giant's 0.125). His manager puts a local over at the last date for $500 after a first meeting of 1.6★ before 3,500. The shipped bars (the hall and admission rules' bars, without moves): money $4,500 over three full houses at the takeover's price without him; a local in the final main event 10 Star Power up on the takeover, before 3,000; Millbrook's final house 2,400.

`none` takes his dates away (the baseline: the same Saturdays as the office books them without him). The **line** is what the money ending measures against: three full Harbor City houses at the takeover's price.

## By policy

| Policy | His dates net p25 / median / p75 | Over the line, median | Below the line | Baseline − line, median | His fee median | Demand ÷ capacity: Harbor City / Millbrook | Final house median (town) | Judged headliner (faced him): found, gain median, prospect | Prospect SP start → end | Manager | Refusals | Fallbacks | Money / star / town / won (shipped) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| none | $6,768 / $8,657 / $9,674 | −$441 | 75% | −$441 | $0 | 1.49 / — | 4,000 (Harbor City) | 0/100, —, 0% | 463 → 436 | — | 66 | 0 | 0% / 0% / 0% / 0% |
| office | $3,871 / $5,782 / $6,674 | −$3,436 | 100% | −$441 | $3,000 | 3.78 / — | 4,000 (Harbor City) | 3/100, 1.1, 0% | 463 → 437 | — | 49 | 0 | 0% / 1% / 0% / 1% |
| cash at $2.50 | $8,052 / $9,349 / $10,597 | $839 | 23% | −$441 | $4,350 | 2.21 / — | 4,000 (Harbor City) | 2/100, 6.7, 0% | 463 → 438 | — | 50 | 0 | 0% / 1% / 0% / 1% |
| cash at $3.00 | $9,680 / $11,153 / $12,734 | $2,837 | 0% | −$441 | $5,250 | 1.69 / — | 4,000 (Harbor City) | 2/100, 6.7, 0% | 463 → 438 | — | 50 | 0 | 17% / 1% / 0% / 17% |
| cash at $3.50 | $10,958 / $12,779 / $14,752 | $4,596 | 0% | −$441 | $6,150 | 1.30 / — | 4,000 (Harbor City) | 2/100, 6.7, 0% | 463 → 438 | — | 50 | 0 | 51% / 1% / 0% / 51% |
| cash at $4.00 | $10,344 / $13,154 / $15,585 | $5,215 | 3% | −$441 | $6,410 | 0.97 / — | 4,000 (Harbor City) | 2/100, 6.3, 0% | 463 → 438 | — | 50 | 0 | 59% / 1% / 0% / 59% |
| cash-counter at $2.50 | $8,952 / $10,249 / $11,497 | $1,739 | 4% | −$441 | $3,450 | 2.21 / — | 4,000 (Harbor City) | 2/100, 6.7, 0% | 463 → 438 | — | 50 | 0 | 2% / 1% / 0% / 2% |
| cash-counter at $3.00 | $9,680 / $11,154 / $12,734 | $2,837 | 0% | −$441 | $5,250 | 1.69 / — | 4,000 (Harbor City) | 2/100, 6.7, 0% | 463 → 438 | — | 50 | 0 | 17% / 1% / 0% / 17% |
| cash-counter at $3.50 | $10,177 / $11,885 / $13,852 | $3,918 | 0% | −$441 | $7,050 | 1.30 / — | 4,000 (Harbor City) | 2/100, 6.7, 0% | 463 → 438 | — | 50 | 0 | 31% / 1% / 0% / 31% |
| cash-counter at $4.00 | $9,559 / $11,958 / $14,322 | $3,851 | 3% | −$441 | $7,571 | 0.97 / — | 4,000 (Harbor City) | 2/100, 6.3, 0% | 463 → 438 | — | 50 | 0 | 36% / 1% / 0% / 36% |
| local | $3,871 / $5,782 / $6,674 | −$3,436 | 100% | −$441 | $3,000 | 3.08 / — | 4,000 (Harbor City) | 99/100, 3.5, 99% | 463 → 465 | — | 66 | 1 | 0% / 18% / 0% / 18% |
| local-loss | $3,540 / $5,384 / $6,564 | −$3,457 | 100% | −$441 | $3,000 | 3.08 / — | 4,000 (Harbor City) | 99/100, 7.4, 99% | 463 → 471 | agreed 39, poor_match 60 | 66 | 1 | 0% / 41% / 0% / 41% |
| town0 | $3,871 / $5,782 / $6,674 | −$3,436 | 100% | −$441 | $3,000 | 3.78 / — | 1,835 (Millbrook) | 3/100, 1.0, 0% | 463 → 437 | — | 49 | 0 | 0% / 0% / 0% / 0% |
| town1 | $2,871 / $4,419 / $5,319 | −$4,326 | 100% | −$441 | $3,000 | 3.24 / 1.88 | 2,450 (Millbrook) | 2/100, 7.6, 0% | 463 → 437 | — | 49 | 0 | 0% / 0% / 54% / 54% |
| town2 | $2,692 / $4,346 / $5,093 | −$4,599 | 100% | −$441 | $3,000 | 3.39 / 1.82 | 2,500 (Millbrook) | 2/100, 7.6, 0% | 463 → 437 | — | 49 | 0 | 0% / 0% / 63% / 63% |
| town3 | $2,877 / $4,766 / $5,660 | −$4,142 | 100% | −$441 | $3,000 | 3.56 / 1.37 | 2,239 (Millbrook) | 3/100, 1.7, 0% | 463 → 437 | — | 49 | 0 | 0% / 0% / 35% / 35% |
| advice | $3,035 / $5,016 / $6,026 | −$3,301 | 99% | −$441 | $3,000 | 2.51 / 1.74 | 2,500 (Harbor City, Millbrook) | 43/100, 17.2, 40% | 463 → 468 | agreed 39 | 62 | 0 | 0% / 31% / 32% / 63% |
| advice-money | $10,958 / $12,779 / $14,752 | $4,596 | 0% | −$441 | $6,150 | 1.30 / — | 4,000 (Harbor City) | 2/100, 6.7, 0% | 463 → 438 | — | 50 | 0 | 51% / 1% / 0% / 51% |
| advice-star | $4,651 / $6,140 / $7,401 | −$2,558 | 94% | −$441 | $4,050 | 1.90 / 1.54 | 4,000 (Harbor City) | 99/100, 7.4, 99% | 463 → 471 | agreed 39, poor_match 60 | 65 | 0 | 0% / 41% / 0% / 41% |
| advice-town | $2,692 / $4,346 / $5,093 | −$4,599 | 100% | −$441 | $3,000 | 3.39 / 1.82 | 2,500 (Millbrook) | 2/100, 7.6, 0% | 463 → 437 | — | 49 | 0 | 0% / 0% / 63% / 63% |

## Each ending over its bars

*Money:* his dates net at least the column over the line.

| Policy | $0 | $1,000 | $1,500 | $2,000 | $2,500 | $3,000 | $3,500 | $4,000 | $4,500 | $5,000 |
|---|---|---|---|---|---|---|---|---|---|---|
| office | 0% | 0% | 0% | 0% | 0% | 0% | 0% | 0% | 0% | 0% |
| cash at $2.50 | 77% | 48% | 41% | 33% | 22% | 11% | 4% | 1% | 0% | 0% |
| cash at $3.00 | 100% | 94% | 86% | 74% | 60% | 47% | 36% | 27% | 17% | 12% |
| cash at $3.50 | 100% | 98% | 96% | 95% | 91% | 84% | 77% | 65% | 51% | 42% |
| cash at $4.00 | 97% | 97% | 91% | 87% | 84% | 81% | 73% | 68% | 59% | 56% |
| cash-counter at $2.50 | 96% | 69% | 56% | 47% | 41% | 30% | 19% | 11% | 2% | 0% |
| cash-counter at $3.00 | 100% | 94% | 86% | 74% | 60% | 47% | 36% | 27% | 17% | 12% |
| cash-counter at $3.50 | 100% | 95% | 93% | 88% | 80% | 70% | 57% | 48% | 31% | 20% |
| cash-counter at $4.00 | 97% | 94% | 90% | 85% | 74% | 68% | 57% | 45% | 36% | 27% |
| local | 0% | 0% | 0% | 0% | 0% | 0% | 0% | 0% | 0% | 0% |
| local-loss | 0% | 0% | 0% | 0% | 0% | 0% | 0% | 0% | 0% | 0% |
| town0 | 0% | 0% | 0% | 0% | 0% | 0% | 0% | 0% | 0% | 0% |
| town1 | 0% | 0% | 0% | 0% | 0% | 0% | 0% | 0% | 0% | 0% |
| town2 | 0% | 0% | 0% | 0% | 0% | 0% | 0% | 0% | 0% | 0% |
| town3 | 0% | 0% | 0% | 0% | 0% | 0% | 0% | 0% | 0% | 0% |
| advice | 1% | 1% | 0% | 0% | 0% | 0% | 0% | 0% | 0% | 0% |
| advice-money | 100% | 98% | 96% | 95% | 91% | 84% | 77% | 65% | 51% | 42% |
| advice-star | 6% | 0% | 0% | 0% | 0% | 0% | 0% | 0% | 0% | 0% |
| advice-town | 0% | 0% | 0% | 0% | 0% | 0% | 0% | 0% | 0% | 0% |

*A local star:* the judged headliner (a local in the main event who faced him on his dates) up the row's Star Power on the takeover, before the column's house.

**office**

| Gain | 2,600 | 2,800 | 3,000 | 3,200 |
|---|---|---|---|---|
| +5 | 1% | 1% | 1% | 1% |
| +8 | 1% | 1% | 1% | 1% |
| +10 | 1% | 1% | 1% | 1% |
| +12 | 1% | 1% | 1% | 1% |
| +15 | 1% | 1% | 1% | 1% |

**local**

| Gain | 2,600 | 2,800 | 3,000 | 3,200 |
|---|---|---|---|---|
| +5 | 41% | 41% | 41% | 41% |
| +8 | 26% | 26% | 26% | 26% |
| +10 | 18% | 18% | 18% | 18% |
| +12 | 11% | 11% | 11% | 11% |
| +15 | 6% | 6% | 6% | 6% |

**local-loss**

| Gain | 2,600 | 2,800 | 3,000 | 3,200 |
|---|---|---|---|---|
| +5 | 54% | 54% | 54% | 54% |
| +8 | 44% | 44% | 44% | 44% |
| +10 | 41% | 41% | 41% | 41% |
| +12 | 37% | 37% | 37% | 37% |
| +15 | 29% | 29% | 29% | 29% |

*A town:* the final Saturday in Millbrook at or above the column (`town0` has none of his dates there: the town ending needs one).

| Policy | 1,800 | 2,000 | 2,100 | 2,200 | 2,400 |
|---|---|---|---|---|---|
| town0 | 52% | 42% | 33% | 23% | 16% |
| town1 | 91% | 77% | 70% | 62% | 54% |
| town2 | 93% | 86% | 81% | 76% | 63% |
| town3 | 79% | 64% | 55% | 51% | 35% |

## Easy's advice (D202)

| Policy | Runs | First recommended (money · star · town) | Finished on (money · star · town) | Weeks behind (mean) | Manager | Money | Star | Town | Won |
|---|---:|---|---|---:|---|---:|---:|---:|---:|
| advice | 100 | 0% · 100% · 0% | 1% · 39% · 60% | 0.7 | agreed 39 | 0% | 31% | 32% | 63% |
| advice-money | 100 | 100% · 0% · 0% | 100% · 0% · 0% | 1.5 | — | 51% | 1% | 0% | 51% |
| advice-star | 100 | 0% · 100% · 0% | 0% · 100% · 0% | 2.6 | agreed 39, poor_match 60 | 0% | 41% | 0% | 41% |
| advice-town | 100 | 0% · 0% · 100% | 0% · 0% · 100% | 1.0 | — | 0% | 0% | 63% | 63% |

**The pass bar** (set before the work):

1. `advice` 63.0% against the best fixed policy, `town2`, at 63.0%: missed (5 points over it and 60% needed).
2. On the 37 seeds `town2` loses, `advice` wins 12: missed (12.3 needed).
3. Each plan at its own ending:

| Plan | Its policy | The fixed policy aimed at it | Met |
|---|---:|---|---|
| money | 51.0% | cash at $3.50 51.0% | yes |
| star | 41.0% | local-loss 41.0% | yes |
| town | 63.0% | town2 63.0% | yes |
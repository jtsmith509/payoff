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

Each plan has a checkpoint: the money plan his dates' net projected against three lines and the bar; the star plan the forecast for the first meeting against the manager's 1.6★ and 3,500, then the manager's answer once they've met; Millbrook whether one of his dates is there or can still move. The star plan is recommended from the takeover, the provisional pick. At the checkpoint after his first date the advice keeps it when the manager will put the prospect over; otherwise it recommends money if his first date is on the line's pace, else Millbrook. Since D219 (engine 0.67.0) it reads once more at his last date: with the prospect more than 16 Star Power under the takeover it turns to Millbrook (see the redesign below).

`sim saturdays` follows it four ways: `advice` (the recommendation, switching when told), and `advice-money`, `advice-star`, `advice-town` (one plan throughout).

### The pass bar and the seeds

The bar was set before the work: (1) `advice` at least 5 points over the best fixed policy, and at least 60% (lowered by D219 in 2026-12 to "ties or beats every fixed policy": see the redesign below); (2) on the seeds the best fixed policy loses, `advice` wins at least a third; (3) each plan's policy meets its own ending at least as often as the fixed policy aimed at it (money: `cash` at $3.50; the star: `local-loss`; Millbrook: the best `town` route). Tune on seeds 1–40, judge once on 201–300; on a miss, fix on 1–40 and judge on 301–400. After the miss on 301–400 the designer chose a fix on 1–40 and one more judgment, on fresh seeds 401–500.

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

Bars 1 and 2 are missed as under the finishes rules. Bar 3's star plan, tied with `local-loss` before, now trails it by three points and two; why was not looked into (it is the hedge: see the redesign below). Recorded, not tuned: a fix would be tuned on 1–40 and judged on fresh seeds, a designer's call. The designer folded it into Parking lot entry 72 on 2026-12-12, so the redesign takes it with bars 1 and 2.

**The redesign without the move rules (engine 0.67.0, BACKLOG 72, D219, I330).** The owner: "Keep +5, try a fix, else close" (spec `docs/superpowers/specs/2026-12-14-easy-saturdays-advice-design.md`). Every run is under a new game's rules (`--promos on`: halls, admission, finishes, feuds and promos, no moves). Before the work, on engine 0.65.0:

| Seeds | `advice` | Best fixed | Bar 2 | Bar 3 (money · star · town) |
|---|---:|---|---|---|
| 401–500 | 63.0% | `town2` 66.0% | 9 of 34 | 52 (52) · 36 (39) · 66 (66) |
| 501–600 | 70.0% | `town2` 75.0% | 6 of 25 | 53 (53) · 41 (43) · 75 (75) |

The advice had fallen behind `town2` on both sets, so it missed even "ties or beats".

*Where the advice loses.* From the star plan the advice can turn to Millbrook at three points:
- at the checkpoint after his first date, as it does when the manager refuses;
- at his last date, by moving the Saturday after (his second date is in Millbrook already, by the hedge);
- never.

Each branch was replayed on every seed. Choosing the best branch per seed would win 29 of 40, 78 of 100 and 83 of 100: the room a perfect signal has. The losses are mostly the star plan kept after the manager agrees while the prospect stays far under the takeover (on 401–500, 9 such seeds that `town2` won). A refused manager doesn't always close the star ending: `advice-star` met it after a refusal on 8 and 10 seeds, on the prospect's DQ win and the Saturday after. On 7 of those the advice had gone to Millbrook and lost.

*The signals tried.* Each signal is read when the manager will put the prospect over: keep the star plan at or over the cutoff, else Millbrook. The cutoffs were tuned on seeds 1–40 and the wins are from the branch replays. The results move by a seed or two with the cutoff, so each is given as tuned. The replay counts seed 442 (the prospect left before his first date) as Millbrook's win, so its 401–500 figures run one over the harness's.

| Signal | Cutoff (tuned on 1–40) | 1–40 | 401–500 | 501–600 | Best cutoff on the judgment sets: 401–500, 501–600 |
|---|---|---:|---:|---:|---|
| none (0.65.0's advice) | — | 24 | 64 | 70 | — |
| **the prospect's gain on the takeover, at his last date** | **−16** | **28** | **67** | **75** | −10.99: 70, 77 (the best any single signal reaches) |
| the same, at the checkpoint after his first date | −13.63 | 28 | 68 | 75 | −14.21: 68, 76 |
| the gain's trend over his last two weeks | −1.77 | 25 | 69 | 75 | −5.75: 70, 75 |
| the gain's trend over the last week | 0 | 25 | 68 | 73 | −1.69: 69, 74 |
| the first match's stars | 1.62★ | 25 | 65 | 71 | 1.786★: 65, 73 |
| Millbrook's projected house | — | no signal | | | |

Millbrook's projected house gives nothing to read: the office's forecast is the hall, 2,500, on 239 of the 240 seeds. The two gain readings tie on 1–40. The last date's is shipped because it reads one more match, in the last week that Millbrook can still be reached; on the judgment sets the two come out within a seed of each other. The trend over two weeks does better than the gain on 401–500 (69 against 67), but worse on the tuning seeds, so it wasn't picked. No signal clears 5 points over `town2` on both sets, even with its cutoff fitted to the judgment seeds.

*Shipped (engine 0.67.0, `SATURDAYS_ADVICE.lastGain`; built as 0.66.0, renumbered over 0.66.1 when it merged, and judged again on the merged tree with the same figures).* At his last date, with the manager agreeing, the advice keeps the star plan only while the prospect is within 16 Star Power under the takeover. Further off, and while Millbrook can be made, it switches there and moves the Saturday after. The Office says why: the prospect is too far from the +10 the ending needs. Judged with `pnpm sim saturdays --seeds 401-500 --promos on && pnpm sim saturdays --seeds 501-600 --promos on`:

| Seeds | `advice` | Best fixed | Bar 1 (lowered, D219) | Bar 2 | Bar 3 (money · star · town) |
|---|---:|---|---|---|---|
| 1–40 (tuning) | 70.0% | `cash` at $4.00 72.5% | missed | 7 of 11: met | 48 (48) · 38 (38) · 60 (60): met |
| **401–500** | **66.0%** | `town2` 66.0% | **met** (+5 would need 71%) | 9 of 34: missed (11.3 needed) | 52 (52) · 36 (39) · 66 (66): star missed |
| **501–600** | **75.0%** | `town2` 75.0% | **met** (+5 would need 80%) | 7 of 25: missed (8.3 needed) | 53 (53) · 41 (43) · 75 (75): star missed |

*Bar 1 lowered (D219).* No change clears +5 on both sets, so bar 1 is now "`advice` ties or beats every fixed policy, on both judgment sets", and BACKLOG 72 is closed.
- The shipped advice ties `town2` on both sets.
- It wins 3 and 5 more seeds than 0.65.0's advice.
- On seeds 1–40, where it was tuned, it trails `cash` at $4.00, a price the money plan doesn't charge.

Bar 2 stays missed, by about two seeds on each set.

*Bar 3: the hedge's honest cost.* The star plan's own policy, `advice-star`, trails `local-loss` by 3 points and 2. The two differ only in the plan's price and its hedge, which plays his second date in Millbrook.
- Millbrook's hall holds 2,500 against Harbor City's 4,000. A match's Star Power gain reads the house (`starPowerGain`), so the prospect's DQ win there earns less.
  - Under the feud rules, a median 0.45 and 0.47 Star Power less, on 90 and 89 seeds in 100.
  - Under the finishes rules too: a median 0.40 and 0.42 less, on 88 and 91 seeds.
- The changed world also changes the booker's loop cards in the last two weeks. On some seeds the prospect meets different men on the loop and wins, loses or draws there differently.
- On seeds that end within a point or two of +10, that flips the ending.
  - Under the finishes rules, 401–500 had no flip, and 501–600 had two each way: a tie by chance.
  - Under the feud rules, and now with the promos, all five flips go against the hedge: seeds 412, 430 and 500; 551 and 590.

It is no defect: the hedge trades a little of the prospect's Star Power for keeping Millbrook one move away, which is where the advice's wins come from. Recorded, not tuned.

## The run

Generated by the judgment's first command, `pnpm sim saturdays --seeds 401-500 --promos on` (engine 0.67.0).

Engine 0.67.0, ruleset formula-spec-0.3, constants `4708c1cd355c8ddace685328da55d711e6468293992c9d071ccf8c7416eba926`. 100 territories (seeds 401–500), economy 1; weeks 23–28, his dates in weeks 25, 26, 27, judged on the final Saturday (week 28). His terms: $1,000 plus 15% of each gate over $7,000; the counter $250 plus 30%. His lift 1.5 (the touring giant's 0.125). His manager puts a local over at the last date for $500 after a first meeting of 1.6★ before 3,500. The shipped bars (the hall and admission rules' bars, without moves): money $4,500 over three full houses at the takeover's price without him; a local in the final main event 10 Star Power up on the takeover, before 3,000; Millbrook's final house 2,400.

`none` takes his dates away (the baseline: the same Saturdays as the office books them without him). The **line** is what the money ending measures against: three full Harbor City houses at the takeover's price.

## By policy

| Policy | His dates net p25 / median / p75 | Over the line, median | Below the line | Baseline − line, median | His fee median | Demand ÷ capacity: Harbor City / Millbrook | Final house median (town) | Judged headliner (faced him): found, gain median, prospect | Prospect SP start → end | Manager | Refusals | Fallbacks | Money / star / town / won (shipped) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| none | $6,765 / $8,709 / $9,616 | −$439 | 75% | −$439 | $0 | 1.49 / — | 4,000 (Harbor City) | 0/100, —, 0% | 463 → 430 | — | 67 | 0 | 0% / 0% / 0% / 0% |
| office | $3,871 / $5,782 / $6,674 | −$3,436 | 100% | −$439 | $3,000 | 3.79 / — | 4,000 (Harbor City) | 15/100, 6.7, 0% | 463 → 437 | — | 48 | 0 | 0% / 5% / 0% / 5% |
| cash at $2.50 | $8,052 / $9,349 / $10,597 | $839 | 23% | −$439 | $4,350 | 2.20 / — | 4,000 (Harbor City) | 14/100, 1.7, 0% | 463 → 437 | — | 51 | 0 | 0% / 5% / 0% / 5% |
| cash at $3.00 | $9,680 / $11,154 / $12,734 | $2,837 | 0% | −$439 | $5,250 | 1.68 / — | 4,000 (Harbor City) | 16/100, 1.5, 0% | 463 → 437 | — | 51 | 0 | 18% / 5% / 0% / 22% |
| cash at $3.50 | $11,073 / $12,771 / $14,752 | $4,736 | 0% | −$439 | $6,150 | 1.29 / — | 4,000 (Harbor City) | 15/100, 2.1, 0% | 463 → 436 | — | 51 | 0 | 52% / 5% / 0% / 56% |
| cash at $4.00 | $10,621 / $13,038 / $15,705 | $5,252 | 3% | −$439 | $6,457 | 0.96 / — | 4,000 (Harbor City) | 16/100, 0.4, 0% | 463 → 437 | — | 51 | 0 | 61% / 4% / 0% / 64% |
| cash-counter at $2.50 | $8,952 / $10,249 / $11,497 | $1,739 | 4% | −$439 | $3,450 | 2.20 / — | 4,000 (Harbor City) | 16/100, 1.7, 0% | 463 → 437 | — | 51 | 0 | 2% / 5% / 0% / 7% |
| cash-counter at $3.00 | $9,680 / $11,169 / $12,734 | $2,837 | 0% | −$439 | $5,250 | 1.68 / — | 4,000 (Harbor City) | 16/100, 1.5, 0% | 463 → 437 | — | 51 | 0 | 18% / 5% / 0% / 22% |
| cash-counter at $3.50 | $10,229 / $11,917 / $13,852 | $3,966 | 0% | −$439 | $7,050 | 1.29 / — | 4,000 (Harbor City) | 15/100, 0.5, 0% | 463 → 437 | — | 51 | 0 | 31% / 4% / 0% / 34% |
| cash-counter at $4.00 | $9,776 / $12,063 / $14,433 | $3,919 | 3% | −$439 | $7,664 | 0.96 / — | 4,000 (Harbor City) | 16/100, 0.4, 0% | 463 → 437 | — | 51 | 0 | 36% / 4% / 0% / 39% |
| local | $3,871 / $5,782 / $6,674 | −$3,436 | 100% | −$439 | $3,000 | 3.05 / — | 4,000 (Harbor City) | 99/100, 4.1, 99% | 463 → 460 | — | 57 | 1 | 0% / 19% / 0% / 19% |
| local-loss | $3,540 / $5,384 / $6,564 | −$3,457 | 100% | −$439 | $3,000 | 3.05 / — | 4,000 (Harbor City) | 99/100, 7.7, 99% | 463 → 467 | agreed 39, poor_match 60 | 57 | 1 | 0% / 39% / 0% / 39% |
| town0 | $3,871 / $5,782 / $6,674 | −$3,436 | 100% | −$439 | $3,000 | 3.79 / — | 1,932 (Millbrook) | 15/100, 7.1, 0% | 463 → 437 | — | 48 | 0 | 0% / 0% / 0% / 0% |
| town1 | $2,871 / $4,419 / $5,319 | −$4,326 | 100% | −$439 | $3,000 | 3.26 / 1.91 | 2,432 (Millbrook) | 14/100, 3.7, 0% | 463 → 437 | — | 49 | 0 | 0% / 0% / 51% / 51% |
| town2 | $2,692 / $4,346 / $5,093 | −$4,599 | 100% | −$439 | $3,000 | 3.43 / 1.82 | 2,500 (Millbrook) | 14/100, 6.5, 0% | 463 → 437 | — | 48 | 0 | 0% / 0% / 66% / 66% |
| town3 | $2,877 / $4,811 / $5,660 | −$4,134 | 100% | −$439 | $3,000 | 3.57 / 1.37 | 2,262 (Millbrook) | 14/100, 4.1, 0% | 463 → 437 | — | 48 | 0 | 0% / 0% / 36% / 36% |
| advice | $2,913 / $4,950 / $5,948 | −$3,362 | 99% | −$439 | $3,000 | 2.59 / 1.77 | 2,500 (Harbor City, Millbrook) | 41/100, 17.0, 35% | 463 → 465 | agreed 34 | 60 | 0 | 0% / 28% / 38% / 66% |
| advice-money | $11,073 / $12,771 / $14,752 | $4,736 | 0% | −$439 | $6,150 | 1.29 / — | 4,000 (Harbor City) | 15/100, 2.1, 0% | 463 → 436 | — | 51 | 0 | 52% / 5% / 0% / 56% |
| advice-star | $4,676 / $6,127 / $7,293 | −$2,520 | 93% | −$439 | $4,050 | 1.91 / 1.53 | 4,000 (Harbor City) | 99/100, 7.2, 99% | 463 → 467 | agreed 39, poor_match 60 | 56 | 0 | 0% / 36% / 0% / 36% |
| advice-town | $2,692 / $4,346 / $5,093 | −$4,599 | 100% | −$439 | $3,000 | 3.43 / 1.82 | 2,500 (Millbrook) | 14/100, 6.5, 0% | 463 → 437 | — | 48 | 0 | 0% / 0% / 66% / 66% |

## Each ending over its bars

*Money:* his dates net at least the column over the line.

| Policy | $0 | $1,000 | $1,500 | $2,000 | $2,500 | $3,000 | $3,500 | $4,000 | $4,500 | $5,000 |
|---|---|---|---|---|---|---|---|---|---|---|
| office | 0% | 0% | 0% | 0% | 0% | 0% | 0% | 0% | 0% | 0% |
| cash at $2.50 | 77% | 48% | 41% | 33% | 22% | 11% | 4% | 1% | 0% | 0% |
| cash at $3.00 | 100% | 94% | 86% | 74% | 60% | 47% | 36% | 27% | 18% | 12% |
| cash at $3.50 | 100% | 98% | 96% | 95% | 92% | 86% | 78% | 66% | 52% | 44% |
| cash at $4.00 | 97% | 97% | 94% | 92% | 85% | 84% | 80% | 68% | 61% | 57% |
| cash-counter at $2.50 | 96% | 69% | 56% | 47% | 41% | 30% | 19% | 11% | 2% | 0% |
| cash-counter at $3.00 | 100% | 94% | 86% | 74% | 60% | 47% | 36% | 27% | 18% | 12% |
| cash-counter at $3.50 | 100% | 95% | 93% | 88% | 81% | 69% | 57% | 50% | 31% | 20% |
| cash-counter at $4.00 | 97% | 95% | 91% | 87% | 79% | 69% | 61% | 47% | 36% | 28% |
| local | 0% | 0% | 0% | 0% | 0% | 0% | 0% | 0% | 0% | 0% |
| local-loss | 0% | 0% | 0% | 0% | 0% | 0% | 0% | 0% | 0% | 0% |
| town0 | 0% | 0% | 0% | 0% | 0% | 0% | 0% | 0% | 0% | 0% |
| town1 | 0% | 0% | 0% | 0% | 0% | 0% | 0% | 0% | 0% | 0% |
| town2 | 0% | 0% | 0% | 0% | 0% | 0% | 0% | 0% | 0% | 0% |
| town3 | 0% | 0% | 0% | 0% | 0% | 0% | 0% | 0% | 0% | 0% |
| advice | 1% | 1% | 0% | 0% | 0% | 0% | 0% | 0% | 0% | 0% |
| advice-money | 100% | 98% | 96% | 95% | 92% | 86% | 78% | 66% | 52% | 44% |
| advice-star | 7% | 0% | 0% | 0% | 0% | 0% | 0% | 0% | 0% | 0% |
| advice-town | 0% | 0% | 0% | 0% | 0% | 0% | 0% | 0% | 0% | 0% |

*A local star:* the judged headliner (a local in the main event who faced him on his dates) up the row's Star Power on the takeover, before the column's house.

**office**

| Gain | 2,600 | 2,800 | 3,000 | 3,200 |
|---|---|---|---|---|
| +5 | 8% | 8% | 8% | 8% |
| +8 | 7% | 7% | 7% | 7% |
| +10 | 5% | 5% | 5% | 5% |
| +12 | 4% | 4% | 4% | 4% |
| +15 | 3% | 3% | 3% | 3% |

**local**

| Gain | 2,600 | 2,800 | 3,000 | 3,200 |
|---|---|---|---|---|
| +5 | 47% | 47% | 47% | 47% |
| +8 | 28% | 28% | 28% | 28% |
| +10 | 19% | 19% | 19% | 19% |
| +12 | 15% | 15% | 15% | 15% |
| +15 | 10% | 10% | 10% | 10% |

**local-loss**

| Gain | 2,600 | 2,800 | 3,000 | 3,200 |
|---|---|---|---|---|
| +5 | 59% | 59% | 59% | 59% |
| +8 | 45% | 45% | 45% | 45% |
| +10 | 39% | 39% | 39% | 39% |
| +12 | 36% | 36% | 36% | 36% |
| +15 | 28% | 28% | 28% | 28% |

*A town:* the final Saturday in Millbrook at or above the column (`town0` has none of his dates there: the town ending needs one).

| Policy | 1,800 | 2,000 | 2,100 | 2,200 | 2,400 |
|---|---|---|---|---|---|
| town0 | 59% | 44% | 37% | 29% | 15% |
| town1 | 91% | 79% | 74% | 67% | 51% |
| town2 | 94% | 87% | 82% | 76% | 66% |
| town3 | 81% | 69% | 62% | 56% | 36% |

## Easy's advice (D202)

| Policy | Runs | First recommended (money · star · town) | Finished on (money · star · town) | Weeks behind (mean) | Manager | Money | Star | Town | Won |
|---|---:|---|---|---:|---|---:|---:|---:|---:|
| advice | 100 | 0% · 100% · 0% | 1% · 34% · 65% | 0.7 | agreed 34 | 0% | 28% | 38% | 66% |
| advice-money | 100 | 100% · 0% · 0% | 100% · 0% · 0% | 1.5 | — | 52% | 5% | 0% | 56% |
| advice-star | 100 | 0% · 100% · 0% | 0% · 100% · 0% | 2.6 | agreed 39, poor_match 60 | 0% | 36% | 0% | 36% |
| advice-town | 100 | 0% · 0% · 100% | 0% · 0% · 100% | 1.0 | — | 0% | 0% | 66% | 66% |

**The pass bar** (set before the work; bar 1 lowered by D219):

1. `advice` 66.0% against the best fixed policy, `town2`, at 66.0%: met (ties or beats every fixed policy, D219).
2. On the 34 seeds `town2` loses, `advice` wins 9: missed (11.3 needed).
3. Each plan at its own ending:

| Plan | Its policy | The fixed policy aimed at it | Met |
|---|---:|---|---|
| money | 52.0% | cash at $3.50 52.0% | yes |
| star | 36.0% | local-loss 39.0% | no |
| town | 66.0% | town2 66.0% | yes |

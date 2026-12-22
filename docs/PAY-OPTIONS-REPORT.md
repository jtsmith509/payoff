# Wrestler pay options for backlog 118

**The 80-seed comparison found 21 extra pull weeks at 18 picks under walk-v1.** The owner will decide whether to accept that result or retune. See [the 18-pick results](#18-picks).

## As built

Version 271 (I404, engine 0.71.0) credits each dollar of guarantee given up for points until the opening deal ends. With the Star Power walk, credit met the underpay target at 10 and 14 picks. The owner requested the second set of 40 seeds after the first miss. No pay rule or constant changed between sets.

For each territory and roster size, keep the same picks for all three pay modes and run 52 weeks or until the promotion folds. A pull week counts one wrestler losing loyalty to pay for one week. The target is at most as many pull weeks with credit as at the current ask. “For money” counts only departures the engine attributed to pay, a subset of all departures. Each pooled cash figure is the median of 80 individual closing balances, rounded to the nearest dollar.

### 10 picks

Credit reduced pull weeks by 96 on seeds 1–40 and 35 on seeds 41–80, for **131 fewer** overall. The only pay-attributed exit occurred in territory 69 under all three modes.

| Seeds | Opening pay | Pull weeks | Departures | For money | Folds | Median closing cash |
|---|---|---:|---:|---:|---:|---:|
| 1–40 | Current ask | 1,119 | 56 | 0 | 0 | $69,034 |
| 1–40 | Trade without credit | 1,202 | 64 | 0 | 0 | $70,052 |
| 1–40 | Trade with credit | 1,023 | 62 | 0 | 0 | $70,034 |
| 41–80 | Current ask | 1,158 | 79 | 1 | 0 | $70,424 |
| 41–80 | Trade without credit | 1,303 | 73 | 1 | 0 | $71,795 |
| 41–80 | Trade with credit | 1,123 | 72 | 1 | 0 | $71,605 |
| 1–80 | Current ask | 2,277 | 135 | 1 | 0 | $69,314 |
| 1–80 | Trade without credit | 2,505 | 137 | 1 | 0 | $70,270 |
| 1–80 | Trade with credit | 2,146 | 134 | 1 | 0 | $70,791 |

### 14 picks

Credit reduced pull weeks by 42 and 13, for **55 fewer** overall. On the booker's 14, trading widened the median weekly guarantee gap between teammates within one rating point from $22 to $45 across all 80 seeds. No promotion folded and nobody left for money.

| Seeds | Opening pay | Pull weeks | Departures | For money | Folds | Median closing cash |
|---|---|---:|---:|---:|---:|---:|
| 1–40 | Current ask | 810 | 53 | 0 | 0 | $60,211 |
| 1–40 | Trade without credit | 904 | 58 | 0 | 0 | $64,694 |
| 1–40 | Trade with credit | 768 | 54 | 0 | 0 | $63,472 |
| 41–80 | Current ask | 956 | 65 | 0 | 0 | $61,099 |
| 41–80 | Trade without credit | 1,065 | 64 | 0 | 0 | $64,100 |
| 41–80 | Trade with credit | 943 | 65 | 0 | 0 | $62,776 |
| 1–80 | Current ask | 1,766 | 118 | 0 | 0 | $60,211 |
| 1–80 | Trade without credit | 1,969 | 122 | 0 | 0 | $64,694 |
| 1–80 | Trade with credit | 1,711 | 119 | 0 | 0 | $62,776 |

### 18 picks

Target missed under walk-v1; the owner accepted the miss ("Accept and ship 271"). No retuning.

Credited trades had 73 more pull weeks than ordinary pay on seeds 1–40 and 52 fewer on seeds 41–80. Across 80 seeds, credited trades produced **1,850 pull weeks against 1,829 at ordinary pay (+21)**. Credit removed 151 of the uncredited trade's 172 extra weeks. Departures rose from 151 to 156, but pay-attributed exits remained at zero. Territory 72 folded at the current ask in week 22 and without credit in week 35. It finished the year with credit.

| Seeds | Opening pay | Pull weeks | Departures | For money | Folds | Median closing cash |
|---|---|---:|---:|---:|---:|---:|
| 1–40 | Current ask | 945 | 68 | 0 | 0 | $66,623 |
| 1–40 | Trade without credit | 1,112 | 68 | 0 | 0 | $62,227 |
| 1–40 | Trade with credit | 1,018 | 70 | 0 | 0 | $69,042 |
| 41–80 | Current ask | 884 | 83 | 0 | 1 | $62,815 |
| 41–80 | Trade without credit | 889 | 91 | 0 | 1 | $61,394 |
| 41–80 | Trade with credit | 832 | 86 | 0 | 0 | $63,608 |
| 1–80 | Current ask | 1,829 | 151 | 0 | 1 | $63,701 |
| 1–80 | Trade without credit | 2,001 | 159 | 0 | 1 | $61,394 |
| 1–80 | Trade with credit | 1,850 | 156 | 0 | 0 | $64,858 |

### Reproducing the comparison

The [720 runs](pay-trade-walk.csv) record one row per seed, roster size and pay mode. The three `arm` values are `today` (ordinary ask), `uncredited` and `fixed` (credit for the opening trade). The `jumpedY1` field counts exits for money. Run the following from the repository root to print the underlying trial records for both sets.

```sh
pnpm exec tsx -e "import { promotionTrials } from './scripts/pay-options-study'; for (let seed = 1; seed <= 80; seed++) console.log(JSON.stringify(promotionTrials(seed)))"
```

Pass `false` as the second argument to `promotionTrials` to reproduce the pre-walk measurements.

The shorter `pnpm exec tsx scripts/pay-trade-run.ts` checks seeds 1–40. Its nonzero exit at 18 picks records the first miss. Pass `--before-walk` for the original comparison below. Both versions check every opening offer against rule 3, including the actual dollars given up.

### Before the Star Power walk

The original Version 271 preview used engine 0.70.0. With the walk switched off, engine 0.71.0 reproduced every row below on seeds 1–40. Each run used the same picks as its walk counterpart. The rest of this report describes the original study.

| Picks | Opening pay | Pull weeks | Departures | Folds | Median closing cash |
|---:|---|---:|---:|---:|---:|
| 10 | Current ask | 941 | 54 | 0 | $76,525 |
| 10 | Trade without credit | 1041 | 53 | 0 | $77,778 |
| 10 | Trade with credit | 814 | 56 | 0 | $77,182 |
| 14 | Current ask | 633 | 55 | 0 | $67,084 |
| 14 | Trade without credit | 759 | 48 | 0 | $69,041 |
| 14 | Trade with credit | 575 | 50 | 0 | $68,979 |
| 18 | Current ask | 671 | 72 | 0 | $69,831 |
| 18 | Trade without credit | 835 | 71 | 0 | $77,288 |
| 18 | Trade with credit | 653 | 73 | 0 | $79,048 |

## The booker’s 14 in Promotion Mode

**The original study recommended trading guaranteed pay for gate points in new Promotion Mode careers.** On the booker’s 14, it doubled the typical weekly gap between similarly rated teammates from $22 to $44. Of 188 lower guarantees, 102 cost more once gate checks counted. The loyalty test ignores that extra gate income. Across all three roster sizes, none of the 120 promotions using the trade folded in year one. Pricing from earlier Star Power produced larger savings on individual bargains and two folds. Varying guarantees alone produced one fold and the most weeks of pay pressure on the recommended roster.

| Opening terms | Weekly payroll | Gap | Below / above ask | Closing cash | Renewals | Pulls | Departures | Folds |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Current ask | $3,173 | $22 | 0 / 0 | $67,084 | 278 | 633 | 55 | 0/40 |
| Earlier Star Power | $3,215 | $32 | 109 / 125 | $68,931 | 287 | 641 | 54 | 1/40 |
| Guarantee only | $3,099 | $44 | 188 / 202 | $67,313 | 265 | 991 | 49 | 0/40 |
| Trade for points | $3,099 | $44 | 188 / 202 | $69,041 | 267 | 759 | 48 | 0/40 |

Each row covers the same 40 territories and 560 contracts. Payroll is the median sum of weekly guarantees. Gap is the median absolute difference among 346 pairs of teammates within one unrounded rating point. Below and above compare guarantees with current asks. Closing cash is the median after 52 weeks or at failure. Event columns are totals. Each **pull** is one wrestler losing loyalty to underpay in one week.

The trade finished ahead of today in **26 of 40** matched promotions. The median change within a territory was **+$619**. The difference between the two group medians was larger because the order of the territories changed. Six promotions using the trade ended below the $50,000 they started with, against five today.

## What a contract buys

**Two wrestlers asking the same price.** In Territory 35, Fred Zane, 28, rated 51.31 and “Red” Harv Baker, 38, rated 51.24. Both asked for a $329 guarantee. Pricing from earlier Star Power put Zane at **$237 and 4.19 points** and Baker at **$428 and 5.47**. Those contracts lasted 26 and seven paid weeks respectively. On the dates worked, Zane saved $3,660 and Baker cost an extra $1,009 against their opening asks.

**A cheap guarantee can be expensive.** In Territory 38, Butcher Garrity traded $308 and 4.58 points for $231 and 5.35. A week on the bench would save $77. Across five $2,000 gates the extra 0.77 points would pay exactly $77. Over 32 paid weeks the actual gates made the deal **$558 more expensive** than the opening ask.

For each of the 560 Promotion Mode picks per row, hold the dates and ticket sales fixed. Reprice each guarantee paid and each appearance under the opening contract at the original ask. Stop at replacement, exit, fold or year end. This isolates the difference in contract cost on each run’s actual bookings. The cash comparison below also includes how the office and gates responded.

| Terms | Cheaper contracts | Median saving | Dearer contracts | Median extra | Same cost |
|---|---:|---:|---:|---:|---:|
| Current ask | 0 | — | 0 | — | 560 |
| Earlier Star Power | 109 | $1,160 | 125 | $1,947 | 326 |
| Guarantee only | 188 | $935 | 202 | $875 | 170 |
| Trade for points | 206 | $84 | 184 | $48 | 170 |

With the trade, **120 of 202 higher guarantees saved money** on actual dates. Of the 102 lower guarantees that cost extra, 92 wrestlers also suffered at least one underpay pull during the year. The pull can occur under a later deal. The engine compares the guarantee to a moving market, so this overlap alone cannot establish that a particular complaint was unwarranted.

## Exact opening rules

Use the existing [worth calculation](../packages/engine/src/econ/payroll.ts) at handover. Let **G** be the current weekly ask in whole dollars, **P** the point ask and **S** current Star Power. The control signs at G and P. For every alternative, take **u** from the first `nextFloat()` of a fresh `RngStream(seedKeyedStream(seed, 'opening_terms', wrestlerId))`. Reuse that draw across alternatives. Changing pick order, teammates or roster size cannot reroll the price. Leave the wrestler’s actual ratings, Star Power, deal key, signing week, expiry and underpay history alone.

1. **Earlier Star Power.** If u is below ⅔ and opening age is under 30, call `worthOf` with 0.75 × S. If u is below ⅔ and age is at least 35, use 1.25 × S. Everyone else keeps the ask. Take both terms from that call, with today’s market and temperament. This invents a prior drawing level to represent a rise or decline. Age is a proxy with sharp cutoffs. The [original study](OPENING-PAY-REPORT.md) found 167 veterans among the 200 prospects on the booker’s 14, so the draft tier alone tells us little about career length.
2. **Guarantee only.** Set the swing to the smaller of $100 and one quarter of G rounded to the nearest dollar, halves up. Subtract it for u below ⅓, leave G alone for ⅓ ≤ u < ⅔, add it otherwise. Floor the result at $15. Keep P. This isolates the effect of a seeded discount or premium.
3. **Trade for points.** Use exactly the second rule’s guarantee. Let **d** be the new guarantee minus G in dollars after the floor. Each extra dollar costs the wrestler 0.01 points in Promotion Mode or 0.004 units of pool weight in sandbox and Channel 6. Each dollar given up buys the same amount. Compute `(round(100 × P) − d) / 100` for a gate percentage and `(round(1,000 × P) − 4 × d) / 1,000` for a weight. This represents a preference for gate income, ordinary terms or security at signing. The pool conversion is a study assumption using the 2.5 point scale. A pool weight has no fixed dollar price.

In a future implementation, price candidates before showing or checking picks in a new game. In Promotion Mode sum the **offered** hundredths, including bench contracts, and reject a selection over 7,500. Keep the $35,000 sandbox allowance separate. The study applies the change once to a copy of each legal opening, checks the new limit and stops on an illegal set. Every matched set fit. Visitors on separate terms stay outside the experiment.

## Opening payroll and spread

The rating is the mean of Ring, Talk, Look and the grade for the current side. For each row, **r** is the Pearson correlation of rating and guarantee across all picks. Gaps are dollars per week at the median and 90th percentile of close teammate pairs. Below and above show **count and mean weekly difference** from the guarantee ask. The guarantee-only change and the trade give each wrestler the same guarantee, so one row covers both.

| Start | Opening terms | Payroll | r | Gap | 90th | Below ask | Above ask |
|---|---|---:|---:|---:|---:|---:|---:|
| Promotion · 10 | Current ask | $2,797 | 0.837 | 28 | 72.8 | 0 | 0 |
| Promotion · 10 | Earlier Star Power | $2,870 | 0.742 | 54.5 | 144.9 | 66 at $69 | 95 at $91 |
| Promotion · 10 | Guarantee only or trade | $2,751 | 0.717 | 60.5 | 146 | 139 at $68 | 140 at $65 |
| Promotion · 14 | Current ask | $3,173 | 0.908 | 22 | 61.5 | 0 | 0 |
| Promotion · 14 | Earlier Star Power | $3,215 | 0.848 | 32 | 121 | 109 at $47 | 125 at $73 |
| Promotion · 14 | Guarantee only or trade | $3,099 | 0.835 | 44 | 129 | 188 at $56 | 202 at $52 |
| Promotion · 18 | Current ask | $3,083 | 0.903 | 17 | 55.4 | 0 | 0 |
| Promotion · 18 | Earlier Star Power | $3,151 | 0.859 | 26 | 107.4 | 159 at $32 | 149 at $53 |
| Promotion · 18 | Guarantee only or trade | $3,026 | 0.856 | 34 | 115 | 260 at $41 | 244 at $42 |
| Sandbox · 10 | Current ask | $1,049 | 0.838 | 11 | 27 | 0 | 0 |
| Sandbox · 10 | Earlier Star Power | $1,076 | 0.742 | 20.5 | 54.9 | 66 at $26 | 95 at $34 |
| Sandbox · 10 | Guarantee only or trade | $1,029 | 0.713 | 22 | 55 | 139 at $26 | 140 at $25 |
| Sandbox · 14 | Current ask | $1,191 | 0.909 | 8 | 23 | 0 | 0 |
| Sandbox · 14 | Earlier Star Power | $1,205 | 0.848 | 12 | 45.5 | 109 at $18 | 125 at $27 |
| Sandbox · 14 | Guarantee only or trade | $1,161 | 0.830 | 16 | 49 | 188 at $21 | 202 at $20 |
| Sandbox · 18 | Current ask | $1,156 | 0.902 | 6 | 20.4 | 0 | 0 |
| Sandbox · 18 | Earlier Star Power | $1,183 | 0.857 | 10 | 40 | 154 at $12 | 148 at $20 |
| Sandbox · 18 | Guarantee only or trade | $1,139 | 0.848 | 13 | 42.4 | 241 at $17 | 244 at $16 |
| Channel 6 · 14 | Current ask | $997 | 0.867 | 12 | 30 | 0 | 0 |
| Channel 6 · 14 | Earlier Star Power | $990 | 0.811 | 16 | 46 | 116 at $15 | 111 at $22 |
| Channel 6 · 14 | Guarantee only or trade | $988 | 0.808 | 16.5 | 50 | 171 at $19 | 192 at $18 |

Among the 80 Promotion Mode picks rated 49 to under 51 on the booker’s roster, the middle 80% of guarantees ran from $195 to $311 today, $172 to $374 using earlier Star Power and $174 to $337 under either rule that varies the guarantee by up to 25%.

## Cash, survival and turnover

Each row covers 40 starts. Cash columns show the median close, the 10th percentile close and the lowest balance reached anywhere in the group, including opening cash. Losses count starts ending below opening cash, including folds. One fold in 40 gives a 2.5% fold rate. A fold stops cash and event counts at that week.

| Start | Opening terms | Close | 10th | Low | Losses | Folds | Renewals | Raises | Pulls | Departures |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Promotion · 10 | Current ask | $76,525 | $52,962 | $15,772 | 4 | 0% | 270 | 328 | 941 | 54 |
| Promotion · 10 | Earlier Star Power | $73,017 | $46,218 | $3,224 | 5 | 0% | 262 | 375 | 878 | 61 |
| Promotion · 10 | Guarantee only | $75,404 | $39,115 | $10,921 | 5 | 0% | 252 | 376 | 1,066 | 53 |
| Promotion · 10 | Trade for points | $77,778 | $53,149 | $15,705 | 4 | 0% | 257 | 382 | 1,041 | 53 |
| Promotion · 14 | Current ask | $67,084 | $43,735 | $8,951 | 5 | 0% | 278 | 324 | 633 | 55 |
| Promotion · 14 | Earlier Star Power | $68,931 | $35,849 | −$522 | 6 | 2.5% | 287 | 335 | 641 | 54 |
| Promotion · 14 | Guarantee only | $67,313 | $49,258 | $10,130 | 4 | 0% | 265 | 383 | 991 | 49 |
| Promotion · 14 | Trade for points | $69,041 | $44,389 | $9,146 | 6 | 0% | 267 | 387 | 759 | 48 |
| Promotion · 18 | Current ask | $69,831 | $41,996 | $9,778 | 6 | 0% | 310 | 300 | 671 | 72 |
| Promotion · 18 | Earlier Star Power | $69,877 | $30,332 | −$45 | 8 | 2.5% | 294 | 332 | 595 | 63 |
| Promotion · 18 | Guarantee only | $73,961 | $40,039 | −$472 | 6 | 2.5% | 274 | 364 | 760 | 69 |
| Promotion · 18 | Trade for points | $77,288 | $38,700 | $10,828 | 7 | 0% | 293 | 375 | 835 | 71 |
| Sandbox · 10 | Current ask | $86,608 | $49,230 | $28,021 | 5 | 0% | 275 | 339 | 761 | 57 |
| Sandbox · 10 | Earlier Star Power | $87,104 | $48,889 | $26,761 | 5 | 0% | 263 | 375 | 749 | 51 |
| Sandbox · 10 | Guarantee only | $86,610 | $49,490 | $29,677 | 4 | 0% | 249 | 402 | 907 | 60 |
| Sandbox · 10 | Trade for points | $86,610 | $49,490 | $29,677 | 4 | 0% | 249 | 402 | 907 | 60 |
| Sandbox · 14 | Current ask | $70,237 | $29,406 | $16,890 | 9 | 0% | 344 | 288 | 429 | 67 |
| Sandbox · 14 | Earlier Star Power | $71,873 | $31,439 | $18,577 | 8 | 0% | 322 | 317 | 564 | 63 |
| Sandbox · 14 | Guarantee only | $68,898 | $28,122 | $16,484 | 8 | 0% | 305 | 366 | 563 | 60 |
| Sandbox · 14 | Trade for points | $68,357 | $31,353 | $16,484 | 7 | 0% | 304 | 353 | 566 | 65 |
| Sandbox · 18 | Current ask | $69,989 | $26,898 | $4,389 | 12 | 0% | 370 | 268 | 398 | 74 |
| Sandbox · 18 | Earlier Star Power | $69,671 | $25,239 | $14,458 | 14 | 0% | 355 | 304 | 484 | 73 |
| Sandbox · 18 | Guarantee only | $69,992 | $29,444 | $8,538 | 12 | 0% | 333 | 343 | 520 | 69 |
| Sandbox · 18 | Trade for points | $69,011 | $26,858 | $6,105 | 13 | 0% | 335 | 340 | 524 | 79 |
| Channel 6 · 14 | Current ask | $142,791 | $99,593 | $58,694 | 4 | 0% | 137 | 420 | 787 | 58 |
| Channel 6 · 14 | Earlier Star Power | $141,913 | $96,266 | $59,229 | 5 | 0% | 164 | 437 | 817 | 58 |
| Channel 6 · 14 | Guarantee only | $143,585 | $93,149 | $53,844 | 6 | 0% | 154 | 475 | 722 | 57 |
| Channel 6 · 14 | Trade for points | $144,150 | $96,813 | $53,844 | 5 | 0% | 154 | 474 | 776 | 59 |

All three failures occurred in Promotion Mode. Using earlier Star Power, Territory 26 with 18 picks folded in week 24 and Territory 38 with 14 folded in week 37. Varying only the guarantee, Territory 35 with 18 folded in week 31. All three survived on current asks. The trade’s 18-person median close rose by $7,457, but the median paired gain was only $701 and the 10th percentile fell by $3,296. Forty seeds cannot settle small differences in fold risk.

Across every group, pooled regular pay changed by less than 2% against the control over both the first 12 weeks and the full run. Folds shorten exposure. Guarantees still absorbed much more of the year’s checks in Promotion Mode. Crediting each headliner with half the tickets on the nights actually headlined also left stars consistently ahead. That measure reflects the booker’s use of the wrestler and gives no credit for supporting matches or promos.

| On 14 picks | Guarantees as share of pay, promotion / sandbox | Ticket dollars per $1 paid, promotion stars / prospects | Sandbox stars / prospects |
|---|---:|---:|---:|
| Current ask | 33.9% / 12.4% | 1.85 / 1.03 | 1.83 / 1.32 |
| Earlier Star Power | 34.0% / 12.6% | 1.83 / 0.93 | 1.78 / 1.30 |
| Guarantee only | 34.0% / 12.5% | 1.78 / 0.84 | 1.83 / 1.38 |
| Trade for points | 34.4% / 12.5% | 1.81 / 0.99 | 1.80 / 1.39 |

### How pay decisions changed

The cash table counts signed renewals at expiry, midterm raises, pull weeks and actual departures. The books cover everyone paid, including later hires. The trade produced seven fewer departures and eight more releases than today on the recommended promotions.

| Promotion · 14 | Wrestlers losing loyalty to pay | Loyalty points taken | Failed renewals | Departed after failure | Other departures | Released | Retired | Hired |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Current ask | 318 | 39.0 | 11 | 11 | 44 | 174 | 5 | 126 |
| Earlier Star Power | 315 | 40.4 | 5 | 5 | 49 | 170 | 7 | 127 |
| Guarantee only | 344 | 63.0 | 5 | 4 | 45 | 175 | 4 | 121 |
| Trade for points | 336 | 46.5 | 8 | 7 | 41 | 182 | 5 | 133 |

Count each affected wrestler once per run. Loyalty points sum new losses before recovery. Departures happen at the next boundary, so a failed negotiation can fall inside the year while the exit falls outside it. Releases and retirements are separate. No departure on the recommended promotions was attributed to pay. Across all three Promotion Mode sizes, the engine attributed one to pay today and one under the trade.

### What happens after signing

All three alternatives expire with the opening deal. After that, the wrestler seeks the ordinary current package. The following rules stayed in force in the simulations.

- **Free agents and the market.** A new hire signs for current worth. More Star Power raises both asks. The market changes the guarantee using average loop gates relative to $2,200, a Prestige premium up to 25% and an overall factor clamped to 0.70–2.00. The engine counts loop gates even on short schedules such as Promotion Mode’s four opening nights. This preserves the discrepancy noted in the [opening study](OPENING-PAY-REPORT.md#one-engine-discrepancy). A cheap deal may cease to be cheap when the market falls. No change here creates the rotating talent market in item 88.
- **Checks.** Pay the guarantee even on the bench or injured. Suspension or time away stops it. In Promotion Mode each point pays 1% of each ticket gate worked, rounded to cents. A promo counts and a second appearance that night pays nothing extra. In sandbox and Channel 6, split the owner’s pool by position weight times points. More weight shifts money among workers. It leaves the size of that pool alone.
- **Underpay and raises.** A guarantee counts as short when the natural log of current worth divided by guarantee exceeds 0.15. From the ninth consecutive short week, subtract 0.2 times that log from loyalty each week, capped at 0.08. The accumulated effect fades 1% weekly. The office can raise an active wrestler with over four weeks left to a higher current ask, replacing **both** terms for 52 weeks and clearing the short streak. The AI weighs recent revenue, payroll and point room. Underpay affects departure odds through loyalty. The game calls a departure a jump for money only when restoring the lost loyalty would reverse the draw.
- **Renewals and retention.** Before booking, resolve active expiring deals in key order. Accept the current ask for 52 weeks, counter within it or let the wrestler go. A cooler market can mean a pay cut. The wrestler’s loyalty and the size of both concessions govern a counter, with a repeatable draw keyed to the expiring deal. A failed renewal keeps the old deal through the advertised week. A departure then frees the points. Suspended or absent wrestlers wait until active.
- **Limits.** Promotion Mode reserves points even during absences. Replace old commitments for raises and renewals, and check the whole batch of releases, hires and raises against 75, including on delegated weeks. Preserve the interaction rules in items 109 and 114. Sandbox keeps its 18-person draft ceiling. Its allowance applies to the draft and hiring through week eight. The older economies retain their one-signing and one-release limits.

**What a wrestler might accept.** Suppose the renewal ask is $200 and 4 points and both loyalty scores are 50. The current counter formula gives $180 and 4 points a 79.7% chance, falling to 67.6% at $180 and 3.60 points. The opening trade could have put that wrestler on $150 and 4.50 points. The owner cannot counter with those terms today because points would exceed the ask. Keeping a preference through renewal would need a separate decision about which offers are legal and how the wrestler values them.

| Opening change | Downstream consequence | What to test before adopting it |
|---|---|---|
| Earlier Star Power | Both checks move together. Rising talent may want a raise in dollars and points. A premium ties up both until replacement or exit. | Reduce the historical swing or its frequency and repeat the two folds. Check whether age alone makes the best picks too predictable. |
| Guarantee only | No change to opening point room or to nightly checks for the same card. The AI gave 59 more raises on the 14. Paying a premium buys no extra share. | Try a smaller swing and check pull weeks and how long savings last. A random price needs an explanation the player can use. |
| Trade for points | In Promotion Mode, taking a higher guarantee in exchange for fewer points frees room to sign someone else. A raise can reduce the nightly share. The AI gave 63 more raises on the 14. | Show the break-even gate and both terms at renewal. Test whether a wrestler who chose gate income should judge underpay against that chosen guarantee mix. That would require a new loyalty rule. |

With 18 picks, the **largest opening commitments** were 70.45 points today, 71.56 using earlier Star Power, 70.45 varying only guarantees and 73.04 trading for points. That last roster in Territory 6 had just 1.96 points free. A 2.50-point hire would require a cut or a change of terms. No tested promotion exceeded 75 at opening or any weekly close. These 18 picks favor prospects. They do not test the highest payroll a player can assemble or the downturn in the [roster trials](ROSTER-REPORT.md).

## Written scenario

**Wrestling on Channel 6** keeps its authored 14 and $100,000. The page judges it in week 38. Earn TV renewal with a 20.50 average over the last six judged broadcasts, gross at least $9,500 at the September show and finish above opening cash. Each goal column counts territories meeting it, out of 40. The earlier year-one table continues play after the verdict only to measure pay and turnover through week 52.

| Opening terms | Median cash | TV | House | Cash | Won | Win rate |
|---|---:|---:|---:|---:|---:|---:|
| Current ask | $124,106 | 16 | 15 | 33 | 10 | 25% |
| Earlier Star Power | $122,230 | 20 | 16 | 32 | 11 | 27.5% |
| Guarantee only | $123,214 | 17 | 16 | 32 | 9 | 22.5% |
| Trade for points | $124,064 | 19 | 17 | 33 | 11 | 27.5% |

With the trade, Territories 4, 8 and 35 gained wins while 23 and 32 lost them. I would keep stories on their current rules until the owner chooses to revisit them. Before enabling any option in stories, rerun all written goals against their original win rates, especially Channel 6’s cash and house thresholds, The First Champion’s goals and Road to December’s deliberately stale week-45 renewal. Preserve Road’s 39 simulated weeks and its single authored decision. No other story was simulated here.

## Existing careers and new games

My proposed rollout follows D156–157, D175 and I378–379. Make a chosen opening calculation a versioned part of the start record, separate from the existing payout economy. Missing opening version means the old start path. Missing economy still means the legacy retainer. Never infer either from the installed build.

| Choice | Existing careers, including unfinished drafts | Fresh Promotion Mode career |
|---|---|---|
| Earlier Star Power | Keep stored deals and regenerate old starts without a historical adjustment. | Price from age and Star Power at creation only. Keep the implied signing strength for any explanation. |
| Guarantee only | Keep old guarantees and replay with the old prices. | Derive the same offset for preview and signing. Store the resulting deal. |
| Trade for points | Keep both terms and the original cap or allowance. No conversion of weights. | Preview the adjusted guarantee and percentage, check that selection against 75 and store both terms. |

A normal load reads the live deal, saved cash, loyalty, pay history and pending decisions. Save the version when the draft opens and carry it with seed, recipe, picks, fingerprint and career record through resume, redraft, restart, Replay and log rebuild. Recompute only the original opening under those rules, then replay later transactions. Keep older calculators available. Before release compare worlds, decisions, events and ledgers after a forced rebuild, including a pending counter and a batch of roster changes. The study tests deal stability at opening. Testing a future save format would require an implementation.

## My recommendation for the owner

Prototype **trading for points** in new promotions first. It gives a player a concrete booking choice. A low guarantee helps with a light schedule, while a busy headliner can cost less on a higher guarantee. The current guarantee-only loyalty test is the biggest design issue to settle first. The comparison keeps that rule intact. If the priority is inheriting a few serious mistakes and windfalls, earlier Star Power produced much larger dollar differences. I would retest it at a smaller swing before asking players to carry that risk. None of these results changes the pay rules or settles the separate negotiation review.

## Reproduce the study

From the repository root after the frozen dependency install, using Node 22.23.5 and pnpm 10.28.0, run

```sh
pnpm exec tsx scripts/pay-options-run.ts
```

The command prints the main comparison and rebuilds [runs](pay-options-runs.csv), [opening contracts](pay-options-contracts.csv) and the [28 group summaries](pay-options-summary.csv). Skip the first metadata line. Join on seed, world, roster size and rule, adding wrestler ID for individual deals. Money is in dollars. Shares are fractions. Blank fields are inapplicable. The contract file’s `openingCostDifference` is actual cost less cost at the opening ask on the same dates. In a shared pool that measures the guarantee difference only. Regular pay excludes refusal settlements.

The [study script](../scripts/pay-options-study.ts) adapts the [original harness](../packages/cli/src/opening-pay-harness.ts) on main at `1780670`, engine 0.69.3 with pinned constants, default AI decisions and no shocks. Seeds 1–40 give **1,120 starts and 15,680 opening contracts**. Comparisons repeat territories and many wrestlers. The results describe paired trials with automated offices. They cannot predict how people will play.

- Use the ordinary 28-person pool, recipe 4, balanced booking, mixed recruiting, TV offers and moves off. Sandbox starts with a vacant belt. Promotion Mode starts with no earned features or belt. Both have $50,000. The written start uses the page’s scenario setup and verdict.
- Freeze picks before changing terms. Ten keeps the top ten by card score from the booker’s 14. Eighteen trades the lowest-ranked selected star for the five remaining prospects. Roster size and talent mix change together. The AI can cut, hire and renegotiate.
- The control matched the original harness on all 240 draft runs and 3,360 contracts for shared fields. **Zero deals changed** across fresh regeneration and a JSON round trip. Retained wrestlers kept their prices across sizes, though expiry can move with roster order. [Focused tests](../scripts/pay-options-test.ts) cover pricing boundaries, the original six starts for seed 1 and the story verdict.

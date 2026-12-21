# Roster costs in Promotion Mode

Version 246 uses a **75-point limit, a 2.5× scale for point asks and a $40 weekly guarantee base**. A point pays 1% of the ticket gate on a night worked. All contracts count against the limit, including idle contracts.

Across 30 territories, the booker’s fourteen started at a median **55.90 points and $3,105 a week** in guarantees. Adding the most expensive remaining hires that fit raised that to **74.56 points and $4,357 a week**. The crowded group paid 42.3% of ticket receipts for appearances, close to the booker’s 41.7%. Guaranteed pay was the bigger difference. Even after the AI adjusted both rosters, median first-year guarantees rose from $138,073 to $155,095.

At 75 points, three promotions using the booker’s picks lost money in year one and none folded by week 60. Twelve crowded promotions lost money and one folded. In a downturn, the booker’s picks earned a median $691. Crowded rosters lost a median $10,376 and seven folded. These results describe automated play over the first 60 weeks. The AI can release hires after the draft, so these figures include its efforts to cut costs.

## Comparing the limits

The crowded group started with a median of 18 wrestlers at 75 points, one more than at 70. At 80 the same strategy pushed the median low below $10,000 and three promotions folded even in ordinary conditions. Every pool could fit 19 or more contracts at any of the three limits by choosing the cheapest in points first.

The cap changed who joined a crowded roster, which affected the cards, subsequent releases and offers at renewal. That helps explain why median profits varied even as the lowest cash balances declined with each cap increase. With 30 territories, a one-fold difference between two limits is weak evidence on its own.

Each row covers 30 territories. “All” means the figures were identical at every cap. Losses count promotions that ended year one below $50,000. Folds and renewals count through week 60.

### Ordinary demand

| Cap | Picks | Signed | Points | Weekly guarantees | Year 1 net | Week 60 cash | Low | Gate paid | Renewed / lost | Losses | Folds |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| All | Lean | 10 | 43.34 | $2,745 | $30,796 | $88,903 | $38,158 | 41.8% | 202 / 6 | 2 | 0 |
| All | Booker | 14 | 55.90 | $3,105 | $20,955 | $80,995 | $30,691 | 41.7% | 210 / 8 | 3 | 0 |
| 70 | Crowded | 17 | 69.63 | $4,030 | $1,521 | $58,221 | $15,709 | 42.3% | 227 / 12 | 13 | 0 |
| 75 | Crowded | 18 | 74.56 | $4,357 | $8,094 | $65,335 | $12,388 | 42.3% | 220 / 25 | 12 | 1 |
| 80 | Crowded | 19.5 | 79.55 | $4,627 | $6,414 | $62,161 | $9,807 | 42.5% | 217 / 24 | 14 | 3 |

### Downturn

Gate change compares the total ticket receipts for weeks 27–39 against those weeks in the paired ordinary runs. Folded promotions generate no further receipts.

| Cap | Picks | Gate change | Year 1 net | Week 60 cash | Low | Renewed / lost | Losses | Folds |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| All | Lean | −25.7% | $6,472 | $61,505 | $36,010 | 236 / 9 | 9 | 0 |
| All | Booker | −26.1% | $691 | $61,919 | $30,271 | 237 / 4 | 13 | 3 |
| 70 | Crowded | −28.7% | −$18,134 | $40,981 | $13,020 | 225 / 9 | 22 | 8 |
| 75 | Crowded | −32.4% | −$10,376 | $52,395 | $10,879 | 223 / 23 | 21 | 7 |
| 80 | Crowded | −31.6% | −$24,664 | $34,236 | $6,171 | 214 / 21 | 25 | 10 |

## Method

Run `pnpm exec tsx packages/cli/src/roster-harness.ts 1-30 70,75,80` from the project root using Node 22. The harness generates each 28-person pool once and compares 540 paths in all. Every opening uses the same staff, candidates and towns for that seed. Each promotion starts on engine 0.69.0 with $50,000, balanced booking, mixed recruiting, no earned features and the standard game rules. The AI handles weekly decisions, including pricing, hires, releases, raises and renewals.

- **Lean** keeps the ten highest-ranked of the booker’s picks.
- **Booker** takes the recommended fourteen.
- **Crowded** keeps all fourteen and adds the highest remaining weekly guarantees that fit, in descending order, skipping anyone too expensive. This prioritizes high payroll over headcount.
- **Downturn** replays each opening from the same week 26 state, multiplying `APPEAL_SCALE` by 0.70 for weeks 27–39 and restoring demand for weeks 40–60. Sellouts and later changes to prices or cards affect the actual drop in gate receipts.

Runs end at week 60 or when the promotion folds. Folded promotions count at their last cash balance for all subsequent checkpoints. Headcounts, committed points, weekly guarantees and cash figures are medians. Net is the year-one change from the opening bank. Low includes the opening bank and every weekly close. Gate paid is the sum of ordinary appearance pay divided by total ticket receipts, excluding guarantees from the numerator. The renewal columns tally signed renewals and contracts lost at expiry through week 60. They exclude midterm raises. Figures are rounded for display.

## Settlement checks

Each pair shares the first 26 weeks or ends earlier if the promotion folds. Those shared weeks count once in the settlement checks. Across 24,323 weekly ticks and 121,345 shows the harness independently reconstructed the payees from completed matches and promos. It counted each performer once a night, excluded visitors on separate terms and calculated the amount from the gate in cents and the contract in hundredths of a point. It also checked each weekly guarantee, including idle weeks and excluding suspensions and absences.

All **1,231,902 appearance payments and 256,603 guarantees** reconciled to the cent with the ledger and the Books. The harness also checked the closing cash and committed points after every tick. No limit was exceeded.

## Choosing the asks

In the first ten territories with a 75-point limit, every roster earned a year-one profit at the original $15 base across all three point scales. At 3×, six of the ten pools could no longer fit 19 picks even when taking the lowest points first. Holding points at 2.5× and raising weekly guarantees exposed a cost even on nights when the extra hires stayed home.

Each amount below is the median first-year change in cash. The last column counts pools where at least one legal set of 19 existed. The $40 trial is part of the wider sample above.

| Scale | Base | Booker’s picks | Crowded | Booker in downturn | Crowded in downturn | Pools fitting 19 |
|---:|---:|---:|---:|---:|---:|---:|
| 2.50 | $15 | +$96,093 | +$75,985 | +$70,653 | +$52,663 | 10 |
| 2.75 | $15 | +$69,966 | +$67,972 | +$48,037 | +$42,898 | 10 |
| 3.00 | $15 | +$46,476 | +$44,761 | +$33,637 | +$14,596 | 4 |
| 2.50 | $35 | +$37,840 | +$20,112 | +$18,640 | +$2,388 | 10 |
| 2.50 | $40 | +$23,964 | +$9,599 | +$2,955 | −$11,754 | 10 |

The engine multiplies the unrounded ask by the scale and rounds to hundredths of a point. The guarantee base is the amount before adjusting for Star Power, market and temperament. The $15 minimum still applies.

For the smaller tuning runs, the following example loads the trial terms in memory before the engine reads the constants. Replace the two numbers to reproduce each row.

```sh
node --import tsx --input-type module -e '
  import { PINNED_CONSTANTS_RAW as tuning } from "./packages/constants/src/index.ts"
  tuning.CONTRACT_POINT_SCALE = 2.5
  tuning.CONTRACT_GUARANTEE_BASE = 15
  await import("./packages/cli/src/roster-harness.ts")
' roster 1-10 75
```

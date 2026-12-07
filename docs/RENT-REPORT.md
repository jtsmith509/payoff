# Hall rent: the booker's year from scratch (D198)

Engine 0.53.0. Seeds 1–100 (100). Each run: the booker's draft, a New Game's rules, the AI office for 52 weeks (`pnpm sim rent --seeds 1-100 --rates 0.22/0,0.25/0,0.27/0,0.3/0`).

**Rerun for the 0.53.0 review (I288).** Two corrections to the report I285 and D198 cite. A year that folds now counts its fold week: the harness used to stop before reading that week's cash, so a fold never set the year's lowest (at $50,000 and $0.27 a seat the P10 lowest is −$25, not $768; from $25,000 and $10,000 every P10 lowest is now below zero, since those are the folds). And each town's night is now the night as the books settled it, after travel, production and a star's fee, not the gate less payoffs and rent alone: Lone Pine loses money on every night it plays, under every rent including the old flat one, and Cedar Falls on most. The closing-cash and fold columns are unchanged.

| Rent | Median close − start | P10 | P90 | Median lowest | P10 lowest | Folds |
|---|---|---|---|---|---|---|
| flat $250 + 10% | $13,120 | −$33,673 | $80,956 | $93,886 | $66,180 | 0 |
| $0.22 a seat + 0% | $24,541 | −$23,591 | $95,096 | $94,224 | $70,298 | 0 |
| $0.25 a seat + 0% | $9,371 | −$40,826 | $79,599 | $89,684 | $56,938 | 0 |
| $0.27 a seat + 0% | $3,048 | −$50,016 | $69,266 | $85,066 | $49,577 | 0 |
| $0.30 a seat + 0% | −$14,039 | −$64,752 | $52,928 | $77,318 | $35,248 | 0 |

## Each town's average night

Opening with $100,000. Each night as the books settled it (the night's profit or loss the page now shows): the gate and concessions less the payoffs, the rent, travel, production and a visiting star's fee. The week's guarantees, staff and overhead are in the weekly books, not here. Then the share of nights that lost money, how full the hall was, and its rent.

| Rent | Harbor City (4,000) | Millbrook (2,500) | Fairview (1,800) | Cedar Falls (1,200) | Lone Pine (600) |
|---|---|---|---|---|---|
| flat $250 + 10% | $2,598 · 0% lose · 98% full · rent $831 | $903 · 0% lose · 74% full · rent $516 | $344 · 3% lose · 64% full · rent $414 | −$60 · 71% lose · 53% full · rent $340 | −$361 · 100% lose · 42% full · rent $286 |
| $0.22 a seat + 0% | $2,638 · 0% lose · 98% full · rent $880 | $870 · 0% lose · 73% full · rent $550 | $361 · 5% lose · 62% full · rent $396 | $15 · 48% lose · 51% full · rent $264 | −$208 · 100% lose · 41% full · rent $132 |
| $0.25 a seat + 0% | $2,505 · 0% lose · 97% full · rent $1,000 | $776 · 1% lose · 72% full · rent $625 | $296 · 8% lose · 61% full · rent $450 | −$25 · 61% lose · 51% full · rent $300 | −$225 · 100% lose · 40% full · rent $150 |
| $0.27 a seat + 0% | $2,443 · 0% lose · 97% full · rent $1,080 | $726 · 1% lose · 71% full · rent $675 | $260 · 12% lose · 61% full · rent $486 | −$48 · 67% lose · 51% full · rent $324 | −$236 · 100% lose · 40% full · rent $162 |
| $0.30 a seat + 0% | $2,291 · 0% lose · 97% full · rent $1,200 | $644 · 2% lose · 72% full · rent $750 | $203 · 18% lose · 61% full · rent $540 | −$84 · 77% lose · 51% full · rent $360 | −$252 · 100% lose · 40% full · rent $180 |

The small halls lose money on the night before rent: under the flat rent Lone Pine's 600 seats at 42% full lose $361 a night with $286 of rent, and at $0.22 a seat still lose $208 with $132. Rent decides how much they lose, not whether. A route through them is the territory's cost of keeping its towns, and the case for the owner to see each night's result (I288) rather than the rent beside the gate.

## Starting cash (the same years with a smaller cushion)

`sim rent --seeds 1-100 --rates 0.22/0,0.27/0 --cash 100000,50000,25000,10000`, then `--rates 0.25/0,0.27/0 --cash 50000,35000`. The draft and the pool are the same; only the opening cash differs. The AI office's December budget is a share of the cash above its buffer, so a smaller cushion also spends less on the big show.

| Start | Rent | Median close − start | P10 | P90 | Median lowest | P10 lowest | Weeks below start | Worst fall | Week's swing | Folds |
|---|---|---|---|---|---|---|---|---|---|---|
| $100,000 | flat $250 + 10% | $13,120 | −$33,673 | $80,956 | $93,886 | $66,180 | 33 of 52 | $6,115 | $680 | 0 of 100 |
| $100,000 | $0.22 a seat + 0% | $24,541 | −$23,591 | $95,096 | $94,224 | $70,298 | 24 of 52 | $5,777 | $900 | 0 of 100 |
| $100,000 | $0.27 a seat + 0% | $3,048 | −$50,016 | $69,266 | $85,066 | $49,577 | 45 of 52 | $14,934 | $906 | 0 of 100 |
| $50,000 | flat $250 + 10% | $16,084 | −$30,692 | $83,465 | $44,444 | $19,261 | 29 of 52 | $5,556 | $713 | 2 of 100 |
| $50,000 | $0.22 a seat + 0% | $29,002 | −$23,591 | $95,362 | $44,566 | $22,014 | 23 of 52 | $5,435 | $898 | 1 of 100 |
| $50,000 | $0.27 a seat + 0% | $3,413 | −$50,025 | $68,999 | $35,590 | −$25 | 41 of 52 | $14,411 | $871 | 11 of 100 |
| $25,000 | flat $250 + 10% | $18,662 | −$25,217 | $83,476 | $19,838 | −$217 | 22 of 52 | $5,162 | $693 | 17 of 100 |
| $25,000 | $0.22 a seat + 0% | $30,380 | −$25,152 | $96,069 | $20,022 | −$152 | 19 of 52 | $4,988 | $893 | 14 of 100 |
| $25,000 | $0.27 a seat + 0% | $3,711 | −$25,743 | $68,836 | $10,590 | −$743 | 21 of 52 | $14,411 | $820 | 33 of 100 |
| $10,000 | flat $250 + 10% | $18,662 | −$10,750 | $83,476 | $4,838 | −$750 | 10 of 52 | $5,162 | $705 | 37 of 100 |
| $10,000 | $0.22 a seat + 0% | $31,095 | −$10,702 | $96,078 | $5,022 | −$702 | 10 of 52 | $4,988 | $858 | 37 of 100 |
| $10,000 | $0.27 a seat + 0% | −$10,184 | −$11,028 | $68,838 | −$184 | −$1,028 | 9 of 52 | $10,185 | $839 | 61 of 100 |
| $50,000 | flat $250 + 10% | $16,084 | −$30,692 | $83,465 | $44,444 | $19,261 | 29 of 52 | $5,556 | $713 | 2 of 100 |
| $50,000 | $0.25 a seat + 0% | $13,233 | −$39,512 | $80,148 | $39,747 | $9,336 | 34 of 52 | $10,253 | $887 | 3 of 100 |
| $50,000 | $0.27 a seat + 0% | $3,413 | −$50,025 | $68,999 | $35,590 | −$25 | 41 of 52 | $14,411 | $871 | 11 of 100 |
| $35,000 | flat $250 + 10% | $18,654 | −$30,692 | $83,476 | $29,838 | $4,261 | 27 of 52 | $5,162 | $705 | 8 of 100 |
| $35,000 | $0.25 a seat + 0% | $11,573 | −$35,288 | $77,824 | $25,080 | −$288 | 28 of 52 | $9,921 | $882 | 14 of 100 |
| $35,000 | $0.27 a seat + 0% | $3,711 | −$35,596 | $68,830 | $20,590 | −$596 | 28 of 52 | $14,411 | $858 | 21 of 100 |

Medians over the seeds. *Lowest*: the year's lowest closing cash, counting a fold week's. *Weeks below start*: weeks that closed under the opening cash. *Worst fall*: the biggest drop from a high. *Week's swing*: the spread (one standard deviation) of a week's net.

Fold weeks at $0.27 a seat: from $50,000, weeks 29–49 (11 years, all in the autumn before the December show); from $25,000, weeks 11–45, most of them 11–19 (33 years).

## Under the admission rules (D199, engine 0.54.0)

`sim rent --seeds 1-100 --rates 0.27/0 --cash 100000,50000 --admission on|off`. A 0.54.0 New Game starts under the admission rules: Saturday has its own price, and the AI office prices it on the last two Saturdays in that town and judges the road's price town by town. The same years, with and without:

| Start | Rent | Rules | Median close − start | P10 | P90 | Median lowest | P10 lowest | Weeks below start | Worst fall | Week's swing | Folds |
|---|---|---|---|---|---|---|---|---|---|---|---|
| $50,000 | $0.27 a seat + 0% | admission off | $3,413 | −$50,025 | $68,999 | $35,590 | −$25 | 41 of 52 | $14,411 | $871 | 11 of 100 |
| $50,000 | $0.27 a seat + 0% | admission on | $5,942 | −$44,399 | $74,185 | $37,808 | $5,587 | 36 of 52 | $12,193 | $893 | 7 of 100 |
| $50,000 | flat $250 + 10% | admission off | $16,084 | −$30,692 | $83,465 | $44,444 | $19,261 | 29 of 52 | $5,556 | $713 | 2 of 100 |
| $50,000 | flat $250 + 10% | admission on | $20,803 | −$28,978 | $84,777 | $45,649 | $20,992 | 23 of 52 | $4,352 | $733 | 1 of 100 |
| $100,000 | $0.27 a seat + 0% | admission off | $3,048 | −$50,016 | $69,266 | $85,066 | $49,577 | 45 of 52 | $14,934 | $906 | 0 of 100 |
| $100,000 | $0.27 a seat + 0% | admission on | $4,846 | −$44,399 | $72,021 | $86,918 | $55,587 | 41 of 52 | $13,083 | $910 | 0 of 100 |
| $100,000 | flat $250 + 10% | admission off | $13,120 | −$33,673 | $80,956 | $93,886 | $66,180 | 33 of 52 | $6,115 | $680 | 0 of 100 |
| $100,000 | flat $250 + 10% | admission on | $19,906 | −$29,380 | $83,735 | $95,397 | $70,334 | 24 of 52 | $4,603 | $722 | 0 of 100 |

From $50,000 at $0.27 a seat the year ends +$5,942 (was +$3,413), 36 of 52 weeks close under the start (was 41), the P10 lowest cash is $5,587 (was −$25) and 7 years in 100 fold (was 11). Each town's night barely moves: Saturday's own price lifts Harbor City's average night by about $100, and the road's halls run a point or two less full at the office's town-by-town price:

| Rent | Harbor City (4,000) | Millbrook (2,500) | Fairview (1,800) | Cedar Falls (1,200) | Lone Pine (600) |
|---|---|---|---|---|---|
| $0.27 a seat + 0%, admission off | $2,443 · 0% lose · 97% full · rent $1,080 | $726 · 1% lose · 71% full · rent $675 | $260 · 12% lose · 61% full · rent $486 | −$48 · 67% lose · 51% full · rent $324 | −$236 · 100% lose · 40% full · rent $162 |
| $0.27 a seat + 0%, admission on | $2,545 · 0% lose · 97% full · rent $1,080 | $711 · 1% lose · 69% full · rent $675 | $249 · 12% lose · 59% full · rent $486 | −$54 · 69% lose · 49% full · rent $324 | −$238 · 100% lose · 39% full · rent $162 |

`pnpm check` runs 25 of these years on `HALL_RATES[1]` (cli test `rent-bands`) and fails if the median leaves −$15,000…+$20,000 or more than 4 fold.

## Engine 0.55.0: Saturday's price from each town's own record (the 0.54.0 review, I292)

`sim rent --seeds 1-100 --rates 0.27/0 --cash 50000 --admission on`. The AI office now prices Saturday from that town's last two Saturdays and the price each charged, kept on the promotion, where 0.54.0 read the books' last eight weeks and forgot a town's Saturday a month back (Harbor City's price fell to the road's). The same years under the admission rules:

| Start | Rent | Median close − start | P10 | P90 | Median lowest | P10 lowest | Weeks below start | Worst fall | Week's swing | Folds |
|---|---|---|---|---|---|---|---|---|---|---|
| $50,000 | flat $250 + 10% | $24,063 | −$24,775 | $89,732 | $46,048 | $23,857 | 20 of 52 | $3,953 | $781 | 1 of 100 |
| $50,000 | $0.27 a seat + 0% | $9,021 | −$41,781 | $82,178 | $39,933 | $7,966 | 34 of 52 | $10,068 | $956 | 4 of 100 |

At $0.27 a seat the year ends +$9,021 (0.54.0: +$5,942), the P10 lowest cash is $7,966 (was $5,587) and 4 years in 100 fold (was 7). Harbor City's average night is $2,627 (was $2,545); the other towns move by less than $15. The band check holds; the hall's defaults are unchanged.

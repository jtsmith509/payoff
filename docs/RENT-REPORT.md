# Hall rent: the booker's year from scratch (D198)

Engine 0.52.0. Seeds 1–100 (100). Each run: the booker's draft, a New Game's rules, the AI office for 52 weeks.

| Rent | Median close − start | P10 | P90 | Median lowest | Folds |
|---|---|---|---|---|---|
| flat $250 + 10% | $13,120 | −$33,673 | $80,956 | $93,886 | 0 |
| $0.22 a seat + 0% | $24,541 | −$23,591 | $95,096 | $94,224 | 0 |
| $0.25 a seat + 0% | $9,371 | −$40,826 | $79,599 | $89,684 | 0 |
| $0.27 a seat + 0% | $3,048 | −$50,016 | $69,266 | $85,066 | 0 |
| $0.30 a seat + 0% | −$14,039 | −$64,752 | $52,928 | $77,318 | 0 |

## Each town's average night

The gate and concessions less the payoffs and the rent (before travel and production), the share of nights that lost money, how full the hall was, and its rent.

| Rent | Harbor City (4,000) | Millbrook (2,500) | Fairview (1,800) | Cedar Falls (1,200) | Lone Pine (600) |
|---|---|---|---|---|---|
| flat $250 + 10% | $2,906 · 0% lose · 98% full · rent $831 | $1,210 · 0% lose · 74% full · rent $516 | $651 · 0% lose · 64% full · rent $414 | $247 · 0% lose · 53% full · rent $340 | −$53 · 89% lose · 42% full · rent $286 |
| $0.22 a seat + 0% | $2,946 · 0% lose · 98% full · rent $880 | $1,178 · 0% lose · 73% full · rent $550 | $669 · 0% lose · 62% full · rent $396 | $323 · 0% lose · 51% full · rent $264 | $100 · 1% lose · 41% full · rent $132 |
| $0.25 a seat + 0% | $2,810 · 0% lose · 97% full · rent $1,000 | $1,081 · 0% lose · 72% full · rent $625 | $601 · 0% lose · 61% full · rent $450 | $280 · 1% lose · 51% full · rent $300 | $80 · 3% lose · 40% full · rent $150 |
| $0.27 a seat + 0% | $2,746 · 0% lose · 97% full · rent $1,080 | $1,029 · 0% lose · 71% full · rent $675 | $563 · 0% lose · 61% full · rent $486 | $255 · 1% lose · 51% full · rent $324 | $67 · 6% lose · 40% full · rent $162 |
| $0.30 a seat + 0% | $2,591 · 0% lose · 97% full · rent $1,200 | $944 · 0% lose · 72% full · rent $750 | $503 · 0% lose · 61% full · rent $540 | $215 · 2% lose · 51% full · rent $360 | $48 · 15% lose · 40% full · rent $180 |

## Starting cash (the same years with a smaller cushion)

`sim rent --seeds 1-100 --rates 0.22/0,0.27/0 --cash 100000,50000,25000,10000`, then `--rates 0.25/0,0.27/0 --cash 50000,35000`. The draft and the pool are the same; only the opening cash differs. The AI office's December budget is a share of the cash above its buffer, so a smaller cushion also spends less on the big show.

| Start | Rent | Median close − start | P10 | P90 | Median lowest | P10 lowest | Weeks below start | Worst fall | Week's swing | Folds |
|---|---|---|---|---|---|---|---|---|---|---|
| $100,000 | flat $250 + 10% | $13,120 | −$33,673 | $80,956 | $93,886 | $66,180 | 33 of 52 | $6,115 | $680 | 0 of 100 |
| $100,000 | $0.22 a seat + 0% | $24,541 | −$23,591 | $95,096 | $94,224 | $70,298 | 24 of 52 | $5,777 | $900 | 0 of 100 |
| $100,000 | $0.27 a seat + 0% | $3,048 | −$50,016 | $69,266 | $85,066 | $49,577 | 45 of 52 | $14,934 | $906 | 0 of 100 |
| $50,000 | flat $250 + 10% | $16,084 | −$30,692 | $83,465 | $44,444 | $19,261 | 29 of 52 | $5,556 | $713 | 2 of 100 |
| $50,000 | $0.22 a seat + 0% | $29,002 | −$23,591 | $95,362 | $44,566 | $22,014 | 23 of 52 | $5,435 | $898 | 1 of 100 |
| $50,000 | $0.27 a seat + 0% | $3,413 | −$50,025 | $68,999 | $35,590 | $768 | 40 of 52 | $14,411 | $872 | 11 of 100 |
| $25,000 | flat $250 + 10% | $18,662 | −$25,217 | $83,476 | $19,838 | $626 | 21 of 52 | $5,162 | $693 | 17 of 100 |
| $25,000 | $0.22 a seat + 0% | $30,380 | −$25,152 | $96,069 | $20,022 | $834 | 19 of 52 | $4,988 | $893 | 14 of 100 |
| $25,000 | $0.27 a seat + 0% | $3,711 | −$25,743 | $68,836 | $10,590 | $357 | 21 of 52 | $14,411 | $820 | 33 of 100 |
| $10,000 | flat $250 + 10% | $18,662 | −$10,750 | $83,476 | $4,838 | $315 | 9 of 52 | $5,162 | $719 | 37 of 100 |
| $10,000 | $0.22 a seat + 0% | $31,095 | −$10,702 | $96,078 | $5,022 | $310 | 9 of 52 | $4,988 | $872 | 37 of 100 |
| $10,000 | $0.27 a seat + 0% | −$10,184 | −$11,028 | $68,838 | $937 | $155 | 8 of 52 | $9,063 | $863 | 61 of 100 |
| $50,000 | flat $250 + 10% | $16,084 | −$30,692 | $83,465 | $44,444 | $19,261 | 29 of 52 | $5,556 | $713 | 2 of 100 |
| $50,000 | $0.25 a seat + 0% | $13,233 | −$39,512 | $80,148 | $39,747 | $9,336 | 34 of 52 | $10,253 | $887 | 3 of 100 |
| $50,000 | $0.27 a seat + 0% | $3,413 | −$50,025 | $68,999 | $35,590 | $768 | 40 of 52 | $14,411 | $872 | 11 of 100 |
| $35,000 | flat $250 + 10% | $18,654 | −$30,692 | $83,476 | $29,838 | $4,261 | 26 of 52 | $5,162 | $705 | 8 of 100 |
| $35,000 | $0.25 a seat + 0% | $11,573 | −$35,288 | $77,824 | $25,080 | $801 | 27 of 52 | $9,921 | $882 | 14 of 100 |
| $35,000 | $0.27 a seat + 0% | $3,711 | −$35,596 | $68,830 | $20,590 | $473 | 28 of 52 | $14,411 | $860 | 21 of 100 |

Medians over the seeds. *Lowest*: the year's lowest closing cash. *Weeks below start*: weeks that closed under the opening cash. *Worst fall*: the biggest drop from a high. *Week's swing*: the spread (one standard deviation) of a week's net.

Fold weeks at $0.27 a seat: from $50,000, weeks 29–49 (11 years, all in the autumn before the December show); from $25,000, weeks 11–45, most of them 11–19 (33 years).

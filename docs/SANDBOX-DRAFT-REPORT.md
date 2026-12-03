# Sandbox draft harness (D135 S2)

Engine 0.20.1; 200 seeds (1001–1200); each drafted four ways by the office and played 52 weeks by the AI office, beside the paired stock world on the same seed. The allowance is $35,000; charges $5,000 a star, $2,500 a regular, $1,000 a prospect; signings draw on what's left through week 8.

## The gates for Booker's picks

| Measure | Gate | Value | |
|---|---|---|---|
| Folds | at most 2% | 0.0% | pass |
| Median closing cash | at least $100,000 | $138,261 | pass |
| 10th percentile of the lowest in-season cash | at least $25,000 | $73,589 | pass |
| Median Prestige | at least 90% of the paired stock run | 769 (stock 714: 108%) | pass |

## Each draft

| Draft | Roster | Folds | Median closing cash | 10th pct closing cash | 10th pct lowest cash | Median Prestige | Emergency cards | Median January net | Hires a year |
|---|---|---|---|---|---|---|---|---|---|
| booker | 14 | 0 | $138,261 | $76,023 | $73,589 | 769 | 1 | −$2,997 | 2.1 |
| stars | 12 | 0 | $139,736 | $72,349 | $71,844 | 721 | 5 | −$2,766 | 2.6 |
| depth | 16 | 0 | $119,944 | $63,852 | $63,273 | 701 | 4 | −$4,341 | 1.6 |
| weak | 10 | 9 | $90,238 | $25,154 | $25,154 | 497 | 6 | −$6,324 | 3.4 |
| stock | 14 | 0 | $130,498 | $75,682 | $70,911 | 714 | 12 | −$3,879 | 1.7 |

## The mixed setup (D143, recipe 3): build 2's first cycle

200 pools of 22 men and 6 women, each drafted by the Booker's mixed picks; a year of the women's prospect stream (week 5, then every 6), played twice with different offices. Mixed-season cash, folds, emergency cards, title eligibility and delegated main events wait for cycles 2 and 3.

### Correctness

| Check | Gate | Pools missing | |
|---|---|---|---|
| Pool and world replay (fingerprint twice, world hash) | none | 0 | pass |
| Identity collisions (ids, legal names) after a year | none | 0 | pass |
| Billed-name collisions after a year, archived prospects included | none | 0 | pass |
| Warm-up bouts across divisions | none | 0 | pass |
| Women's arrivals differ between offices | none | 0 | pass |
| Booker's mixed picks over the allowance or illegal | none | 0 | pass |
| Women's slots unfilled (1/3/2, 3 faces and 3 heels) | none | 0 | pass |
| Women placed by the closest-miss fallback | none | 0 | pass |

The warm-up is watched inside the pool's own generation, on its reference roster. Arrivals are compared by what the stream alone decides: the week, legal name, birth week, traits and drawn grade ranges (floor and ceiling). An arrival's ID, side and billed name can follow the week's decisions (the next character number, and the women already on the roster), and so can her grades' values, which have a week's development from the roster's shared stream by the time she's seen; so they aren't compared. Tiers on arrival are read on the week she arrives.

### The pool and the default draft

| Measure | Distribution or median |
|---|---|
| Men's tiers (star/regular/prospect) | 5/9/8 (200) |
| Women's tiers | 1/3/2 (200) |
| Men's sides (faces/heels) | 13/9 (57), 9/13 (55), 12/10 (30), 11/11 (30), 10/12 (28) |
| Booker's picks, men + women | 10 + 4 (200) |
| Booker's women by tier | 1/2/1 (200) |
| Draft cost | $33,500 (200) |
| Allowance left | $1,500 (200) |
| Legal pairs (show uses up to 6) | 7 (200) |
| Women's bouts with one woman out | 1 (200) |
| Warm-up: women's bouts of all bouts (median) | 40 of 240 |
| Typical weekly gain (median, 10th–90th) | 3.32 (2.82–3.89) |
| Opening Star Power, median: men · women | 334 · 320 |
| Opening Star Power, top: men · women | 659 · 606 |

### The women's prospect stream, year one

| Measure | Distribution |
|---|---|
| Arrivals | 8 (200) |
| Weeks | 5 11 17 23 29 35 41 47 (200) |
| Tier on arrival (star/regular/prospect) | 0/0/8 (200) |
| Signed by the AI office | 0 (115), 1 (62), 2 (17), 3 (4), 4 (2) |

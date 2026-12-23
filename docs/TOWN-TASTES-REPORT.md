# Towns with tastes: the measurements (I418)

In new careers every town loves one thing and hates another, dealt fresh for each world. This page checks the rules against the limits in [the design](superpowers/specs/2026-12-23-town-tastes-design.md). "Before" is Version 278 on the same worlds.

**In short.** With nobody named, every limit holds. Matches, crowds and money are where they were, and towns now stay in the middle and change places. Naming a town takes it to about 60 after a year and 64 after two, for about the same money. No plan is best everywhere. Two things to know:

- **Winning over Port Quinlan costs a little more than the other towns.** Its average rating falls 2.2% (the limit is 2%), and its opening leader is still first in 26% of years (the limit is 30%). Averaged over the five towns, both hold.
- **The best-liked town changes more than we aimed for.** It's the same after year five as after year one in 37% of careers. The target was about half, and it was 86% before.

## How it was measured

`pnpm exec tsx packages/cli/src/sameness-harness.ts towns 1-100 2`, with `--name T-A` to `T-E`, `--plan 1` to `5` or `--style feud`. Mode `night` is Version 278. The booker plays both roles. Numbers were tuned on seeds 1–100 and checked on 101–200, with 201–300 added for cash. Runs are two years unless they say five.

## Nobody named

| | Before | Now | Limit | |
|---|---|---|---|---|
| Average match rating | 2.171 | 2.170 | within 2% | holds |
| Attendance a night | 1,428 | 1,443 | within 5% | holds (+1.0%) |
| Gate a night | $2,672 | $2,670 | within 5% | holds (−0.1%) |
| Median closing cash, seeds 1–100 | $111,438 | $110,851 | within 10% | holds (−0.5%) |
| The same, 101–200 | $132,828 | $136,402 | within 10% | holds (+2.7%) |
| The same, 201–300 | $135,739 | $136,637 | within 10% | holds (+0.7%) |
| Folds in 100 | 6, 12, 6 | 7, 11, 6 | at most 20 | holds |
| Breakouts a year | 1.28 | 1.26 | 0.7–1.4 | holds |
| Fades a year | 0.51 | 0.50 | 0.5–1.4 | holds, at the edge |
| Opening leader still first at year's end | 31% | 29% | 30–45% | see below |

Rates and averages are over all 300 worlds. The leader holds in 36%, 30% and 26% of years before, and in 33%, 29% and 26% now. Version 278 is itself on this limit's edge, and the new rules move it by less than the samples differ. Over five years on seeds 1–100 it's 36% (37% before).

**Five years**, seeds 1–100: 14 folds (18 before), closing cash $191,705 ($196,544), rating 2.060 (2.059), attendance 1,350 (1,335), breakouts 1.20 a year (1.27), fades 0.53 (0.51).

**Other booking styles**, seeds 1–100, nobody named. The limit is that the five towns don't average above 55:

| Style | Towns, average | Folds | Closing cash |
|---|---|---|---|
| Ring first | 50.4 | 6 | $122,453 |
| Feud first | 50.3 | 5 | $127,691 |
| Attraction first | 50.3 | 7 | $119,004 |

## Targets, nobody named

| | Before | Now | Target |
|---|---|---|---|
| Towns between 43 and 57 after two years | | 78% | about 80% |
| Best-liked town after year one still best after year five | 86% | 37% | about half |

After five years the towns stand at 52.1 (Port Quinlan), 47.0, 47.4, 48.7 and 47.1.

## A town named

Each town was named in its own run, twice over: seeds 1–100, then 101–200. "After two years" is the named town's popularity, and the changes are against nobody named on the same worlds.

| Named | After two years | Closing cash | Average | Rating | Folds | Leader still first |
|---|---|---|---|---|---|---|
| Port Quinlan | 67.0, 66.3 | $136,004, $133,471 | $134,738 | 2.121 | 7, 15 | 26%, 26% |
| Millbrook | 62.5, 63.2 | $133,943, $124,470 | $129,207 | 2.137 | 7, 8 | 30%, 29% |
| Fairview | 63.5, 64.5 | $115,481, $135,833 | $125,657 | 2.147 | 13, 10 | 38%, 35% |
| Cedar Falls | 61.8, 62.5 | $119,977, $117,847 | $118,912 | 2.145 | 9, 9 | 39%, 35% |
| Lone Pine | 61.7, 61.6 | $121,514, $123,564 | $122,539 | 2.143 | 10, 12 | 33%, 25% |
| **All five** | **63.5** | | **$126,211** | **2.138** | **10** | **32%** |
| Nobody | 50.4 | $110,851, $136,402 | $123,627 | 2.169 | 7, 11 | 33%, 29% |

| Limit | Result | |
|---|---|---|
| Cash 5% lower to 15% higher, over the five towns | +2.1% | holds |
| No single town more than 10% lower | Cedar Falls, −3.8% | holds |
| Rating within 2% | −1.4% over the five. Port Quinlan alone −2.2% | holds on average |
| Folds, at most 20 in 100 | 15 at the most | holds |
| Breakouts 0.7–1.4, fades 0.5–1.4 | 1.21 and 0.51 over the five | holds |
| Opening leader 30–45% | 32% over the five. Port Quinlan alone 26% | holds on average |

**Target:** about 60 after one year and 65 after two. It's 59 to 64 after one, depending on the town, and 63.5 after two.

**Why Port Quinlan differs.** It's the Saturday town, so leaning toward it changes the big card as well as the road. That's the likeliest reason, though these runs don't separate it from anything else.

**How long each taste takes** (weeks for the median named town to reach 60):

| Loves | Seeds 1–100 | 101–200 | After two years |
|---|---|---|---|
| Good guys | 32 | 34 | 68.0, 69.3 |
| Villains | 32 | 35 | 68.0, 67.5 |
| Big names | 43 | 39 | 63.2, 64.7 |
| New blood | 32 | 25 | 65.8, 65.1 |
| A feud | 43 | 43 | 61.0, 61.4 |
| Fresh matches | 44 | 40 | 63.0, 64.8 |
| Talk | 36 | 32 | 66.4, 67.6 |
| Action | 34 | 32 | 67.7, 66.5 |
| Wrestling | not yet | not yet | 57.0, 55.5 |
| A fight | not yet | not yet | 57.7, 58.1 |

The slowest takes at most 1.7 times as long as the fastest (the limit is twice). Wrestling and a fight are left out of that limit on purpose: they go by who's on the roster, and hiring is the way to win those towns.

## Does one plan win everywhere?

Five ways to book every week of a career, in 200 worlds, by total takings:

| Plan | Best in | Takings against no plan |
|---|---|---|
| 1. Good guys, big names, feuds, wrestling, action | 0% | −20%, −23% |
| 2. Villains, big names, feuds, fights, talk | 23% | +1%, 0% |
| 3. Good guys, new blood, fresh matches, fights, talk | 32% | −3%, 0% |
| 4. Villains, new blood, fresh matches, wrestling, action | 7% | −7%, −7% |
| 5. Villains, big names, fresh matches, wrestling, talk | 39% | +6%, +2% |

The target is that no plan is best in more than 40%, and plan 5 is just inside it (43% in the first hundred worlds, 35% in the second). The best plan beats the next by about 6%, so reading your towns is worth something and getting it wrong is survivable. Plan 1 loses a fifth of the takings everywhere, whatever the towns want.

## What was set

- `TASTE.NIGHT` has one number for each taste. What the booker can seldom give counts for more when he does, which is what evens out the waits.
- `TASTE_YARD` has two yardsticks, one for road nights and one for the big Saturday. His Saturdays carry no promos and more feuds, and one yardstick made Port Quinlan drift by what it loved.
- `LEANS`: he tries seven strengths and keeps the card the town likes best, if it costs no more than 3% of the crowd. Leaning harder doesn't always give the town more.
- He weighs a town's love and hate by what each is worth to it, not equally.

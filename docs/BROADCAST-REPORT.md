# What the broadcasts come to

**240 new careers, each on ten plans · 89,170 broadcasts · 120 Channel 6 seasons on each plan**

1. **Reading the week pays, and no single offer keeps up with it.** An office that weighs each week's offers makes **$14,933** more a year than one without television. The best single offer, the audience every week, makes $11,252.
2. **Three limits are missed.** The audience is the best single offer in **48% and 55%** of worlds (limit 40%). The booker's picks bring in **$13,470 and $10,015** a year (limit $3,000 to $8,000). A broadcast week takes **1.4 ms** longer to work out, 12% more (limit 2%).
3. **Channel 6 is easier on the booker's picks and no easier for a good player.** The booker meets all three goals in 31% of seasons, up from 22%. The best player's plan meets them in 43%, against 45% before.

Run it with `pnpm sim air --seeds 1-120`, and Channel 6 with `pnpm sim tv --promo-ends on --offers on --seeds 1-30`.

## The limits

Each career runs 104 weeks from the station's first letter, once on each plan, on the same luck. The first run (seeds 1 to 120) set the numbers. The second (seeds 201 to 320) checks them on worlds nobody tuned against.

| Limit | Target | Seeds 1–120 | Seeds 201–320 | |
|---|---|---:|---:|---|
| Worlds where one offer is the best single plan | 40% at most | audience, 48% | audience, 55% | **missed** |
| Reading the week against the best single offer, on average | ahead | +$3,480 | +$3,681 | met |
| Renewed on the booker's picks | 60–75% | 73% | 69% | met |
| Renewed on the audience every week | 90% or more | 91% | 92% | met |
| Renewed without ever going for the audience | 35% or less | 28% | 34% | met |
| A year's cash on the booker's picks | $3,000–$8,000 | $13,470 | $10,015 | **missed** |
| A year's cash for a good reader | about $15,000 at most | $14,451 | $14,933 | met |
| Broadcasts that flop | 10–25% | 15.5% | 15.7% | met |
| Broadcasts that catch fire | 5–12% | 8.7% | 7.9% | met |
| Extra breakout stars a year | 0.5 at most | −0.07 | −0.01 | met |
| Match ratings | within 2% | +0.23% | +0.26% | met |
| The card's range holds | 8 in 10 | 78.0% | 78.6% | met |
| The card's flop chance is right | within 3 points | 1.0 | 1.4 | met |

A year's cash is the gain over the same career without television. Its standard error is $1,195 to $1,487 on the booker's picks and about $1,400 for the reader.

## The three misses

**The money.** Today's television, one match and one interview a week, already brings in $11,672 and $11,103 a year on the same seeds. The offers land beside it. The limit was set before that was measured. Most of the money comes from fuller road halls, and a smaller weekly fee barely moves it, so the fee stays.

**The audience as the best single plan.** It's the only single plan that keeps the station, and losing the station costs the next season. Making the other offers bigger didn't change that: a Star Power gain four to five times the size still left "make a star" behind over a year.

| Plan, every week | Cash a year | Renewed |
|---|---:|---:|
| Read the week | $14,933 | 87% |
| Win the audience | $11,252 | 92% |
| Sell a show | $2,997 | 5% |
| Win over a town | $1,907 | 12% |
| Heat up a feud | $1,656 | 4% |
| Make a star | −$165 | 1% |
| Anything but the audience | $6,001 | 34% |

*Seeds 201 to 320.*

**The time.** Over 20 careers a broadcast week goes from 11.8 to 13.2 ms. The offers are read from the week's own forecasts, so a forecast is now worked out once and shared, only the offers that reach the desk are read in full, and each wrestler's fixed camera draw is kept. Before that the extra was 2 to 2.5 ms. The faster weeks in Q62 cut about 17% of the whole week.

## What each offer is worth, week by week

The share of weeks each offer is worth the most, seeds 201 to 320:

| | Audience | Feud | Show | Town | Star |
|---|---:|---:|---:|---:|---:|
| Weeks the station counts | 50% | 31% | 13% | 4% | 1% |
| Weeks it doesn't | 0% | 27% | 64% | 7% | 1% |

"Make a star" is almost never worth the most in money. It gives an office a name it wouldn't have had, which this table can't price.

## Channel 6

A season is won with the show renewed, more cash than at the start and a September show that grosses $9,500.

| Plan | Renewed | $9,500 gate | Won |
|---|---:|---:|---:|
| Booker, before the offers | 39% | 39% | 21.7% |
| Booker, with them | 63% | 45% | 30.8% |
| Best player's plan, before | 60% | 66% | 45.0% |
| Best player's plan, with them | 78% | 54% | 43.3% |
| Main event every week, before | 93% | 4% | 4.2% |
| Audience every week, with the offers | 89% | 10% | 10.0% |

The booker's share moves 9 points, past the 5 the design allows. The goals stay. September's gates bunch at $9,000, $9,500 and $10,000: a $9,000 goal makes every plan easier, and $10,250 leaves the best player winning 10% of seasons.

# What the broadcasts come to

**240 new careers, each on ten plans · 87,808 broadcasts · renewals on 600 careers · 120 Channel 6 seasons on each plan**

1. **Reading the week pays, and no single offer keeps up with it.** An office that weighs each week's offers makes **$14,212** more a year than one without television. The best single offer, the audience every week, makes $11,252.
2. **Six limits are missed.** The audience is the best single offer in **48% and 55%** of worlds (limit 40%). The booker's picks bring in **$12,301 and $9,033** a year (limit $3,000 to $8,000). The audience every week keeps the station **88%** of the time (limit 90%). A broadcast week takes **1.4 ms** longer to work out, 12% more (limit 2%). The page grows by **60 KB** (limit 45 KB). The booker wins Channel 6 **10 points** more often (limit 5).
3. **Channel 6 is easier on the booker's picks and a little harder for a good player.** The booker meets all three goals in 32% of seasons, up from 22%. The best player's plan meets them in 40%, against 45% before.

Run it with `pnpm sim air --seeds 1-120`, the renewals with `pnpm sim air --seeds 1-600 --weeks 26`, and Channel 6 with `pnpm sim tv --promo-ends on --offers on --seeds 1-30`.

## The limits

Each career runs 104 weeks from the station's first letter, once on each plan, on the same luck. The first run (seeds 1 to 120) set the numbers. The second (seeds 201 to 320) checks them on worlds nobody tuned against.

| Limit | Target | Seeds 1–120 | Seeds 201–320 | |
|---|---|---:|---:|---|
| Worlds where one offer is the best single plan | 40% at most | audience, 48% | audience, 55% | **missed** |
| Reading the week against the best single offer, on average | ahead | +$2,423 | +$2,960 | met |
| A year's cash on the booker's picks | $3,000–$8,000 | $12,301 | $9,033 | **missed** |
| A year's cash for a good reader | about $15,000 at most | $13,393 | $14,212 | met |
| Broadcasts that flop | 10–25% | 18.4% | 18.9% | met |
| Broadcasts that catch fire | 5–12% | 9.0% | 7.3% | met |
| Extra breakout stars a year | 0.5 at most | −0.18 | 0.00 | met |
| Match ratings | within 2% | 0.00% | +0.44% | met |
| The card's range holds | 8 in 10 | 78.0% | 78.6% | met |
| The card's flop chance is right | within 3 points | 1.0 | 1.3 | met |

A year's cash is the gain over the same career without television. Its standard error is $1,334 on the booker's picks and $1,290 to $1,663 for the reader.

The first renewal turns on so few weeks that 120 careers can't settle it, so it has a run of its own, on 600.

| Renewed after the trial | Target | 600 careers | |
|---|---|---:|---|
| On the booker's picks | 60–75% | 69.2% ± 3.7 | met |
| On the audience every week | 90% or more | 88.3% ± 2.6 | **just missed** |
| Without ever going for the audience | 35% or less | 31.3% ± 3.7 | met |

*Corrected (2026-12-23).* The first count took a career the station dropped and later took back as renewed or not on its second deal. It now keeps the first deal's verdict, which is what the limit is about.

## The misses

**The money.** Today's television, one match and one interview a week, already brings in $11,672 and $11,103 a year on the same seeds. The offers land beside it. The limit was set before that was measured. Most of the money comes from fuller road halls, and a smaller weekly fee barely moves it, so the fee stays.

**The audience as the best single plan.** It's the only single plan that keeps the station, and losing the station costs the next season. It still loses the first deal one time in eight. Making the other offers bigger didn't change that: a Star Power gain four to five times the size still left "make a star" behind over a year.

What each plan brings in, and how often it wins the first renewal:

| Plan, every week | Cash a year | Renewed |
|---|---:|---:|
| Read the week | $14,212 | 79% |
| Win the audience | $11,252 | 92% |
| Anything but the audience | $4,429 | 32% |
| Sell a show | $2,997 | 3% |
| Win over a town | $1,907 | 13% |
| Heat up a feud | $1,656 | 4% |
| Make a star | −$165 | 1% |

*Seeds 201 to 320.*

**The time.** Over 20 careers a broadcast week goes from 11.8 to 13.2 ms. The offers are read from the week's own forecasts, so a forecast is now worked out once and shared, only the offers that reach the desk are read in full, and each wrestler's fixed camera draw is kept. Before that the extra was 2 to 2.5 ms. Version 321, live already, takes 13.6% off the whole week, so a week with the offers is about as quick as one was before it.

**The page.** The five offers, their words and the desk come to 60 KB. The page is 2.97 MB of the 3 MiB it's allowed.

## What each offer is worth, week by week

The share of weeks each offer is worth the most, seeds 201 to 320:

| | Audience | Feud | Show | Town | Star |
|---|---:|---:|---:|---:|---:|
| Weeks the station counts | 51% | 28% | 15% | 5% | 1% |
| Weeks it doesn't | 0% | 11% | 79% | 9% | 1% |

In the weeks the station doesn't count, selling a show is worth the most four times in five. The booker still picks something else in one of those weeks in three.

"Make a star" is almost never worth the most in money. It gives an office a name it wouldn't have had, which this table can't price.

## Channel 6

A season is won with the show renewed, more cash than at the start and a September show that grosses $9,500.

| Plan | Renewed | $9,500 gate | Won |
|---|---:|---:|---:|
| Booker, before the offers | 39% | 39% | 21.7% |
| Booker, with them | 62% | 44% | 31.7% |
| Best player's plan, before | 60% | 66% | 45.0% |
| Best player's plan, with them | 79% | 53% | 40.0% |
| Main event every week, before | 93% | 4% | 4.2% |
| Audience every week, with the offers | 89% | 10% | 10.0% |

The booker's share moves 10 points, past the 5 the design allows. The best player's moves 5. The goals stay. September's gates bunch at $9,000, $9,500 and $10,000: a $9,000 goal makes every plan easier, and $10,250 leaves the best player winning 10% of seasons.

## Q82 · When nobody's counting

**Keep the current offers.** A week off between sales pitches cut their lead the most. Across 240 fresh territories, selling a show went from the most valuable offer in 78.8% of uncounted weeks to 50.1%. It still ranked first **93.8% of the time it was available**. The price of variety was losing the option on about four uncounted weeks in ten. Making a star still led less than once in a hundred. Keeping the rules leaves a predictable choice in most uncounted weeks.

**For the owner** — Is a more varied run of broadcasts worth taking the sales pitch off the desk the week after it airs?

### The first 40 territories

Each pair is the percentage of weeks that offer was worth the most **while the station was counting / while it wasn't**. The reader values all the options, including the odds of renewal. Both the booker's and the reader's desks count here, just as above. A win means the highest forecast before the roll. Cash is the actual gain per year over declining television in the same territory, averaged over 104 weeks.

| Rule | Audience | Feud | Show | Town | Star | Booker | Reader |
|---|---:|---:|---:|---:|---:|---:|---:|
| Current offers | 51.1 / 0.0 | 28.9 / 11.1 | 15.3 / 78.3 | 4.2 / 9.7 | 0.4 / 0.9 | $11,468 | $17,334 |
| Heat of 1.30 or more | 49.3 / 0.0 | 29.7 / 14.3 | 15.5 / 74.2 | 5.0 / 10.6 | 0.5 / 0.9 | $11,939 | $16,491 |
| One pitch per show | 49.9 / 0.0 | 29.5 / 17.2 | 15.7 / 72.8 | 4.3 / 9.0 | 0.6 / 1.0 | $11,058 | $16,967 |
| A week between pitches | 49.5 / 0.0 | 29.7 / 34.1 | 15.6 / 50.1 | 4.5 / 14.9 | 0.7 / 0.9 | $14,043 | $15,937 |
| Keep the gain for a year | 50.9 / 0.0 | 28.8 / 11.0 | 15.4 / 78.4 | 4.3 / 9.5 | 0.5 / 1.1 | $11,074 | $17,260 |

Each trial changes one thing.

- Heat uses the office's estimate for each pair, with 1.30 the midpoint the broadcast already uses.
- One pitch covers the same town, day and week even if the rivals change.
- To test the strongest possible fatigue effect, the office drops the sales pitch the week after one airs, even after a flop. A missing act doesn't count.
- The star gets the usual award. Only a positive gain escapes the next 52 weekly deductions. At the usual $2 per point, 52 protected weeks add about $1.18 to the forecast per positive point. This assumes the office keeps the wrestler.

The week off moved the most uncounted weeks away from sales. On the current desk a pitch led on 2,269 of the 2,674 uncounted weeks that offered it (85%). With the break it led on 1,518 of 1,607 (94%). The other choices gain ground mainly when the pitch disappears. The feud takes most of those weeks.

### The week off on 240 fresh territories

Both groups confirmed the change in the mix. The table again gives counted / uncounted percentages and annual dollars.

| Territories and rule | Audience | Feud | Show | Town | Star | Booker | Reader |
|---|---:|---:|---:|---:|---:|---:|---:|
| 1101–1220, current | 50.4 / 0.0 | 26.7 / 11.5 | 17.2 / 79.0 | 5.1 / 8.7 | 0.6 / 0.7 | $7,203 | $14,321 |
| 1101–1220, week off | 50.0 / 0.0 | 27.1 / 34.6 | 17.2 / 49.9 | 5.3 / 14.7 | 0.4 / 0.8 | $7,834 | $16,396 |
| 1301–1420, current | 49.4 / 0.0 | 27.9 / 11.6 | 16.8 / 78.7 | 5.1 / 9.0 | 0.8 / 0.8 | $6,866 | $13,841 |
| 1301–1420, week off | 49.9 / 0.0 | 27.6 / 35.3 | 16.4 / 50.3 | 5.5 / 13.5 | 0.7 / 0.8 | $8,012 | $14,546 |

- **What came up.** The pitch appeared on 93.0% of 17,423 uncounted weeks before and 53.4% of 18,263 after. When it appeared it won 13,737 of 16,212 times before and 9,149 of 9,752 after. The booker actually picked it on 66.4% of all uncounted weeks before and 49.2% after. On counted weeks it led 17.0% before and 16.8% after.
- **What it paid.** The booker went from $7,035 to $7,923 a year and the reader from $14,081 to $15,471. The paired changes were +$889 (−$771 to +$2,548) and +$1,390 (−$449 to +$3,229). Neither establishes a cash gain. First renewals went from 169 to 175 for the booker and 201 to 195 for the reader.
- **How sure.** The pitch's share of uncounted weeks fell by 28.7 percentage points (27.9 to 29.6). Ranges are approximate 95% intervals from paired territories. For a share, both plans' weeks stay together in each territory, weighted by their contribution to the total. Weeks on the same career are related.

### Where the money comes from

**About four dollars in five from a sales pitch came from extra tickets.** On the plan that always tries to sell a show, 963 pitches across 40 territories brought in $1,730 per territory from volume and $428 from higher prices over two years. The star plan aired 938 interviews and 115 matches. Giving away a result can cost the next paid meeting. Its broadcasts cost $756 at the gate per territory.

These are effects recorded on the nights the shows ran, including 154 later settlements on the sales plan and 14 on the star plan. Extra seats are valued at the posted price. The price column allows for people put off by the rise. Heat and Star Power are the changes credited on the air, before later decay. The periods start at the first broadcast.

| Plan and weeks | Extra seats | Volume | Price | Heat | Star Power |
|---|---:|---:|---:|---:|---:|
| Sell, 1–13 | 221 | $347 | $431 | +0.090 | 0 |
| Sell, 14–52 | 2 | $3 | $0 | +0.002 | 0 |
| Sell, 53–104 | 517 | $1,380 | −$3 | +0.105 | 0 |
| Star, 1–13 | −59 | −$95 | $0 | −0.073 | +85.9 |
| Star, 14–52 | 0 | $0 | $0 | 0 | 0 |
| Star, 53–104 | −231 | −$661 | $0 | −0.093 | +99.1 |

Only one of the 40 selling offices and none of the star offices won the first renewal. That explains the quiet stretch. The station can come back. Week 73 alone averaged $231 in extra volume for selling and a $206 loss for the star plan.

**Cash after costs and later bookings.** The next table uses replays. Read it separately from the gate above. Each row adds up to the year's gain over no TV, within rounding.

| Plan and weeks | Tickets | Price | Heat | Star Power | Other | Net |
|---|---:|---:|---:|---:|---:|---:|
| Sell, 1–52 | $40 | −$106 | $812 | $0 | $355 | $1,101 |
| Sell, 53–104 | $631 | −$164 | $716 | $0 | $9,360 | $10,542 |
| Star, 1–52 | −$23 | $0 | −$835 | $1,853 | −$1,097 | −$102 |
| Star, 53–104 | −$1,225 | $0 | $2,621 | −$4,698 | $7,196 | $3,894 |

For each specialist, replay from the same letter. First remove the Saturday price rise or the star's award. Then also undo the broadcast's actual heat change. Finally remove its direct crowd effect, keeping booking promises. Each column is the difference in weekly cash flow across that step. Other is the remainder against no TV, including recognition, station money, substitutes for missing offers and the cards the office books. The order matters because later careers diverge. The direct gate effects are already included.

Over two years the star award's cash estimate is −$2,846 with an approximate 95% interval of −$12,341 to +$6,650. Selling beat the star plan by $3,926 a year on average, with an interval from −$986 to +$8,837. Forty territories can't settle either sign.

### What became of the stars

**The office used them. A lasting gain in paid seats is uncertain.** All 70 hits on the star plan (67 distinct wrestlers across 32 territories) got another booking. In 64 cases the wrestler went on to headline. The average award was 54.6 Star Power.

For each hit we replayed the choice from the same save at the start of the week. The other office filled the slot with the first audience match without the subject. Both returned to the star plan and ran 52 more weeks, even for the 38 hits in year two. All 70 pairs reached the anniversary. The comparison includes the opportunity cost of the other broadcast.

| Per hit | Made a star | Other match |
|---|---:|---:|
| Nights worked in the next year | 206.1 | 208.4 |
| Main events | 39.5 | 37.1 |
| Still on the roster a year later | 53 of 70 | 56 of 70 |
| Seats drawn by the name in weeks 49–52 | 967 | 741 |
| Seats drawn in week 52 alone | 250 | 190 |

Seats drawn means the difference in paid attendance on each actual card with that wrestler's Star Power and with it set to zero, on the same luck. A missed night counts as zero. The week 52 difference averaged +60 seats per hit (roughly −25 to +145). The 50 kept by both offices were 20 points ahead on average.

We also held the booking fixed. On 220 nights in week 52, both offices still had the wrestler at the start of the week and the office that aired the hit booked the wrestler. On those cards, using the Star Power after the hit instead of the other office's value was worth **1.4 seats a night** (−2.3 to +5.0). Across the last four weeks it was 0.3 a night on 880 nights. Cash a year later split 35 wins each. The gains for individual hits don't establish that the desk generally undervalues the offer. The intervals here group repeat hits by territory.

### Repeating the study

From `f5ec09f3` with the Q82 CLI, Node 22 on an Apple silicon Mac. These switches exist only in the study.

```sh
pnpm sim air --seeds 901-940 --out out/first
pnpm sim air --study ledger --seeds 901-940 --out out/first
for rule in heat once rest lasting; do
  pnpm sim air --study "$rule" --plans booker,reader --seeds 901-940 --out out/first
done
for seeds in 1101-1220 1301-1420; do
  pnpm sim air --seeds "$seeds" --plans none,booker,audience,reader --out "out/$seeds"
  pnpm sim air --seeds "$seeds" --study rest --plans booker,reader --out "out/$seeds"
done
```

The ordinary runs here write the rows before exiting 1 on calibration limits. The four-plan runs omit some plans those limits require. Ignore their single-plan rankings and missing renewal comparisons. Use all ten plans in the first pass. In the fresh groups only the no-TV, audience, booker and reader controls are needed. Match rows by seed and plan, subtract opening cash from closing cash, subtract the same change for `none`, then divide by two. Keep early closures at closing cash. Each trial prints the counts behind the percentages. The ledger writes the two plans' 104 weekly means to `weekly.csv` and the underlying weeks and paired follow-ups to `ledger.json`.

# A living talent market, names that draw, and a share of the gate you set

**Status:** draft for the owner's approval, 2026-12-23. Nothing is built.

Backlog 139. The owner picked the living market on 2026-12-23 ("Design a living market"). Everything marked *my call* is the release owner's choice, open to change.

## Why

In the owner's words:
- "The pool needs to not dwindle. … the pool needs to be dynamic, and randomly generate new wrestlers to enter the territory and others to get signed and leave the pool. But only having one mediocre wrestler left after a few months doesn't work. We also need to replenish the pool to bring in new wrestlers, especially to experience booms and busts."
- "The primary budget constraint needs to be a percentage of the gate allocated to wrestlers. … that puts a hard cap on the maximum percentage shares you can give out. Then, you have to balance the guarantees against the fixed and variable costs and revenues and profit margins to run a profitable company."

What the game does today:
- By week 21, half of all worlds have two free agents or fewer, all of them beginners with no Star Power.
- Pay is capped at a fixed 75 points, 75% of the gate.
- **Star Power barely sells tickets.** Giving every wrestler on the roster 200 more, from about 375 to 575 on average, raised the gate only 3% (6 worlds, 26 weeks).

The third one matters most. A full market is no use if nobody in it is worth paying for. In the first trial of the gate share, 30% earned the most in all 16 worlds, because bigger names never paid for themselves.

## Goals

- There are always free agents worth looking at, from week 1 to the last week of a career.
- Everyone on the list has a reason to be there and a limited stay. Names leave first.
- The list has rich stretches and thin ones, and the paper says why.
- A bigger name sells noticeably more tickets.
- You set the share of the gate that goes to wrestlers. It caps the points you can promise, and no one share is best in every world.
- People you let go turn up again: elsewhere, and maybe back on the list later.

## Non-goals

- No rival promotion running its own shows. That's backlog 131. The outside offices here are names, addresses and rosters, nothing more.
- No bidding against another office for the same wrestler.
- No change to written storylines, sandbox, Channel 6 or careers already under way. New Promotion Mode careers only.
- No new grades or wrestler types. Backlog 140 covers those, and this market will use whatever it makes.

## Anti-goals (a failure even if it works)

- A shop: a full list of strangers, refilled every week, with no story behind anyone.
- One right answer: a share, or a size of name, that's always best.
- A signing whose cost or effect the player can't see coming.
- The same face on two people in your territory at once.

## Approaches considered

- **Top it up.** Keep about a dozen on the list and replace them at random. It's simple and never empty, but it's the shop.
- **A living market (chosen by the owner).** A cast of outside wrestlers comes free, signs elsewhere and comes back. Costs more to build and to keep in the save.
- **Real rivals with real rosters.** The truest version, but it needs backlog 131 first. The cast here is built so it can become those rosters.

## The design

It ships as two versions. The first fixes the dead list. The second changes pay.

### Release 1: the living market and names that draw

**1. The outside cast**
- Each new career also creates 56 wrestlers who work for the four outside offices the game already has (`info/contacts.ts`). They come from the same recipe as the draft, in the same mix of men and women, on their own random stream, so the draft itself doesn't change.
- They're saved with the world from week 0. Their faces, names and records never change.
- Each has an office, a deal that ends in week 3 to 52, and a Star Power that moves while they're away: a normal swing of 90 each time a deal ends, kept between 0 and 900. Someone can come back hotter or colder than you remember.
- They grow older. Under 28, the swing leans upward. From 37 it leans downward, and they retire at the ages wrestlers do now. New beginners top the cast back up to 56 once a quarter, so it lasts the full eight years.
- The game tracks nothing else about them. They have no matches, feuds or towns.

**2. Who comes free**
- When an outside deal ends, the wrestler either joins the list or signs with an office again for 8 to 25 weeks.
- The chance depends on whether a wrestler that big would work for a territory like yours. It rises with your average weeknight gate and your Prestige, and falls with their Star Power. In release 2 it also rises with your gate share.
- Newcomers still turn up, 0.4 a week as now: 0.25 from the wrestling schools and 0.15 from anywhere else. The second kind can boom or bust, as the game already has it.
- The 14 wrestlers nobody drafted start on the list, as now. When they leave it, they join the outside cast instead of vanishing.
- Someone you release joins the outside cast. They can't come back to your list for 12 weeks.
- After signing with you and leaving, by release, a jump or an unrenewed deal, a wrestler is part of the cast like anyone else. A retirement still ends a career.

**3. How long they stay**
- 3 to 10 weeks. Bigger names tend to go sooner.
- When they go, the list says where: "Signed with the Gulf Plains office."

**4. Rich and thin stretches**
- The market runs in stretches of 8 to 16 weeks. About half are ordinary, a quarter rich and a quarter thin.
- A rich one starts because an outside office closed, lost its hall or cut its roster. A thin one starts because an office got television, opened a new town or had a hot year, and signed people up.
- Each start is one Courier headline and one line at the top of the list, and it names the office.
- *My call:* you aren't told how long a stretch will last, at any level.

**5. Names draw**
- Today a match's pull uses `1 + 0.15 × (ln(1 + A) + ln(1 + B))` for the two wrestlers' Star Power (`econ/draw.ts`). It flattens out so fast that 700 pulls barely more than 500.
- New careers use `2.865 × (0.5 + 0.5 × (A + B) / 840)`. Two wrestlers at 400 pull what they do now. Two at 700 pull 29% more, and two at 200 pull 18% less.
- In the trial, the same 200 more Star Power for everyone raised the gate 11% instead of 3%. The biggest hall already sells out about nine nights in ten, so more of the gain shows in the other towns, or in a higher ticket price.
- Every forecast and comparison on the page reads the same formula.

**6. The first weeks**
- You can sign and release from week 1, as now. The booker says who's worth a look from week 1 too, instead of waiting for four weeks of results. It's advice only.

**7. The Free agents page**

```
FREE AGENTS  ·  11                      Rich stretch: the High Desert office closed its doors.
Since last week:  + Cal Dempsey, + Rose Tully      − Buck Farrow, signed with Lakeshore

  Cal Dempsey        Star Power 612   between territories, from High Desert   leaves within 3 weeks
  "Iron" Ed Pruitt   Star Power 388   on the way down, age 41                 leaves within 6 weeks
  Rose Tully         Star Power   0   new from a wrestling school             leaves within 7 weeks
  Sam Orr            Star Power 204   you let him go in March                 leaves within 2 weeks
```

- The names are made up. The table, its views and the side panel stay as they are. This adds the line at the top, the changes since last week, and a reason and a leaving time on each row.
- The reasons: between territories, on the way down (37 or older with falling Star Power), new from a wrestling school, new to the business, you let them go, not drafted.
- **What each level shows:** Jobber gives the weeks left. Veteran says "leaving soon" in the last three weeks. Champion gives the reason but not the time.
- An empty list, which the trial saw in fewer than 1 week in 200, says who was last to sign and where.

### Release 2: the share of the gate

**1. You set the share**
- 30%, 35%, 40%, 45%, 50%, 55% or 60% of every gate goes to the wrestlers. You choose it at the draft, and 40% is preselected.
- It's a hard cap. The points you've promised can't add up to more. It replaces the fixed 75.
- **The whole share is paid out every show.** Promised points come first. What's left is split evenly among everyone who worked that night. *This is the most important rule in the design. If the leftover stayed with you, 60% would cost nothing and always win.*
- You can change it in the first week of each quarter. You can't take it below the points you've promised.

**2. Points are for names**
- What a wrestler asks for: `3.5 × (Star Power ÷ 600)^1.5` points, times their temperament. Under half a point, they ask for none.
- That's about 1 point at 260, 3.5 at 600 and 5 at 750. The usual opening fourteen come to about 25 points.
- Someone with no points still gets a guarantee and an even part of what's left. At 40% with 25 promised and ten people working, that's about $37 a night on a $2,500 gate.

**3. A higher share means lower guarantees**

| Share | New guarantees, against today's |
| --- | --- |
| 30% | about 1.55 times |
| 40% | about the same |
| 50% | about 0.6 times |
| 60% | about 0.2 times |

- The steps between are in proportion. It applies to new deals and renewals. A deal already signed keeps its terms.
- So a low share means fixed bills you owe in a bad week. A high share means pay that falls when the gate does, and bigger names willing to come.
- Version 271's trade between guarantee and points stays, for anyone who asks for points.

**4. Seeing the money**
- Beside the control, and again in the Books: what $100 at the door turns into, from your last four weeks. At the draft, it uses the sample week the draft already shows.

```
Out of every $100 at the door        40%       50%
  Wrestlers' share                   $40       $50
  Guarantees                         $24       $14
  Rent and running costs              …         …
  You keep                            …         …
Points promised   25.6 of 40
A house that covers the week         $2,140 a night
```

- Jobber and Veteran compare the current share with the one you're considering. Champion shows only the current one, with last month's real figures.
- The figures in the sketch are examples. The page uses the real books.

## What the trial showed

A throwaway copy of the engine, with the computer running the office: 16 worlds, two years each. Yearly gates run about $740,000 to $850,000.

**Release 1 on its own**, with today's pay

| Middle world | Today | Release 1 |
| --- | --- | --- |
| Free agents after week 17 | 3 | 11 |
| The thinnest tenth of weeks | 1 or fewer | 6 or fewer |
| Best Star Power on the list | 0 | 559 |
| First-year profit | $30,600 | $31,100 |
| Two-year profit | $71,400 | $80,800 |
| Top draw's Star Power after two years | 591 | 657 |

**Over a full eight-year career** (8 worlds, release 1 only), the list held 8 to 12 people in the middle week of every year, with someone around 500 to 570 on it, and was empty in fewer than 1% of weeks. Today it holds 3 and is empty in about 1 week in 11. The top draw still fades, to about 480 after eight years against 440 today, so the market slows that but doesn't fix it. In this run nobody in the outside cast retired and nobody new joined it.

**Release 2: which share made the most money over two years**, counted in worlds out of 16

| Setup | 30% | 40% | 50% | 60% |
| --- | --- | --- | --- | --- |
| Star Power sells what it sells today (first trial) | 16 | 0 | 0 | 0 |
| Names draw, a steady office | 2 | 3 | 9 | 2 |
| The same, with demand down 30% for a season | 2 | 3 | 6 | 5 |
| Names draw, an office that keeps swapping people for bigger names | 0 | 0 | 1 | 15 |

**And how much**, two-year profit in the middle world

| Office | 30% | 40% | 50% | 60% |
| --- | --- | --- | --- | --- |
| Steady | $91,000 | $100,000 | $111,000 | $100,000 |
| Chasing bigger names | $31,000 | $32,000 | $82,000 | $101,000 |

- So the share has to fit how you run the place. A cheap share with a restless roster is the worst of both.
- In the first trial, 4 of the 16 went broke at 60%. In the others nobody did.
- With a steady office, the top draw ended about 90 Star Power higher at 50% than at 30%.

These are starting numbers from a rough copy. The build measures them again.

## Limits to meet before each release

On 40 worlds, two years, with the computer running the office:

**Release 1**
- After week 17 the list has 8 to 14 people in the middle week, and is empty in fewer than 1% of weeks.
- In at least 75% of weeks the best free agent has 375 Star Power or more, the average of an opening roster.
- Over eight years (20 worlds), the middle week of every year has 8 or more on the list.
- 200 more Star Power for the whole roster raises the gate by 8% to 14%.
- The top draw after two years is at least 40 Star Power higher than today's in the same worlds.
- First-year profit in the middle world is within 15% of today's, and no more promotions go broke in year one than today.

**Release 2**
- With a steady office, no share is best in more than 60% of worlds, and every share is best in at least one.
- With a steady office, the middle two-year profits of the best and worst shares are within $30,000.
- The top draw is at least 50 Star Power higher at 50% than at 30%.
- No more promotions go broke at any share than today.

If a limit can't be met, stop and bring the numbers to the owner.

## For the builder

- **Rules in the save.** `CareerOpening` gets `market: 'living-v1'` and `draw: 'names-v1'` in release 1, and `gateShare: 'share-v1'` in release 2. Missing means today's rules. Never work them out from the installed version.
- **The outside cast** is a new part of the world record: the character, the wrestler, the office, the deal's end, and where they last worked for you. They stay out of `world.wrestlers` until they're on the list, so nothing that loops over wrestlers has to change.
- **Their own random streams.** Create the cast and run the market on new named streams. The draft, matches and tickets must draw exactly as they do now.
- **Portraits** go out in creation order across everyone the world has made (`portraits.ts`). The 28 in the draft and the 56 in the cast are more than the 78 painted faces, and faces run out sooner by sex, build and age. Put the cast after the draft in the order. When a face has to repeat, never repeat one that's on your roster or the list. More painted faces go to the Art lane as a separate job.
- **The even split** goes through the same `payoff` ledger entry, one per wrestler. The odd cents stay with the promotion.
- **Underpay and renewals** use the new asks. Changing the share must never make a signed wrestler count as underpaid.
- **The computer's office** hires from the new list with its current rules. Teach it one thing: a swap has to be a clear gain in Star Power. The trial office that swapped at every chance made $60,000 less over two years at 30% than the steady one.
- **Old saves:** the owner has said they can go if they get in the way. Prefer loading them under today's rules.
- **Left to you:** how the cast is stored, the exact wording on the page, the headlines, and tuning inside the limits.

## Ties

70, 88 and 108 (hiring, money, the 75 points), 131 (rivals), 133 (television, which also builds names), 134 (the name for Star Power), 138 (then beside now), 140 (types of wrestler and where they come from).

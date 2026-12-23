# Towns with tastes: visible change over time (sameness step 6)

**Status:** approved by the owner on 2026-12-23. Nothing is built yet. [The plan](../plans/2026-12-23-town-tastes.md) takes it as Version 285, I418 and browser checks 850–879.

Backlog 123, step 6. The owner's choices in conversation on 2026-12-23: "Towns with tastes", a different set in every world, "Love and hate" (one of each per town), and "You be able to tell the booker which town to win over." Everything marked *my call* is the designer's proposal and the owner can change it.

## Why

The five towns are the slowest-moving thing in the game. Over 60 booker-run careers:

- A town's popularity moves about 1 point in a year. After five years the towns average between 46 and 53.
- The town that likes you best after year one is still the one after year five in 86% of careers.
- Only two towns have a taste of their own, and it's the same in every world: Millbrook minds a cheap finish and Port Quinlan forgives one.

So the road never changes, and a plan that works in one career works in the next. The owner: "I want each world to have towns with a different taste. It's part of the variability. What works in Millbrook in one world may not work in another. So the strategies completely change."

## Goals

- **Every world deals its towns new tastes.** Each town loves one thing and hates another.
- **Giving a town what it loves warms it over a season or two.** Giving it what it hates cools it.
- **A town that likes you turns out.** A town you've won over (65) draws about an eighth more than an ordinary one. The very hottest (75) draws about a fifth more, and the coldest (25) a fifth fewer.
- **You can't please everyone.** One road card plays all five towns.
- **You can name a town, and the booker will try to win it over.** This also works when he books the week for you or you play ahead.
- **You can see it happen**, on the card before the show and on the town's page over the years.

**Targets (my call):**

| Measure | Today | Target |
|---|---|---|
| Best-liked town after year one is still best-liked after year five | 86% | about half |
| A town you name, on average | 50 | about 60 after one year, 65 after two |
| Towns when you name nobody, after two years | nearly all 46 to 53 | 8 in 10 between 43 and 57 |
| The booking plan that earns the most is the same one from world to world | not measured | no plan is best in more than 4 worlds in 10 |

The last one is the owner's request as a test (*my call* on how). Five plans are played through the same 100 worlds for two years, under the same limit as naming a town. The winner is the plan that takes the most at the gate, road and Saturdays together, and it should keep changing. Each plan picks a side in all five pairs of tastes, so it pleases some towns and upsets others:

1. Faces win, big names, running feuds, wrestling, action
2. Heels win, big names, running feuds, fights, talk
3. Faces win, new blood, fresh matches, fights, talk
4. Heels win, new blood, fresh matches, wrestling, action
5. Heels win, big names, fresh matches, wrestling, talk

If the build can't reach this inside the limits below, it comes back to the owner before anything ships.

## Non-goals

- A separate card for each town, or tastes that change during a career.
- Moving the big Saturday show. It stays in Port Quinlan.
- New prices, halls or towns.
- Changing older saves or the written storylines. They play as before.

## Anti-goals

- **Homework.** You never have to check five towns for every match. If you ignore tastes, nothing goes badly wrong.
- **A free win.** No town turns hot because the Balanced booker did what he always does.
- **A hidden rule.** When a town moves because of its taste, the game can say so.
- **One right answer.** If the same plan wins everywhere, the feature has failed.

## Approaches considered

**What a taste is**
1. **One love and one hate from five opposite pairs (chosen).** 80 kinds of town, easy to say in a sentence. Measured on real cards, the five pairs are nearly independent (correlation 0.04 or less).
2. **Five set personalities (Review 23).** Richer names, but they overlap heavily (0.61 to 0.76), and there are only five to learn.
3. **One love only.** Simpler, but a town could never turn on you.

**How it reaches the crowd**
1. **Through the town's popularity (chosen).** It already sets the crowd and moves slowly. The page doesn't show it today, so the words for it are new.
2. **Straight onto tonight's crowd.** Faster to feel, but the past wouldn't matter, so nothing would build.

**What you do about it**
1. **Name a town (chosen).** One choice that lasts until you change it. It works even when you don't book the matches.
2. **Advice only.** Less to build, but careers played ahead would never change.
3. **A card per town.** Most control, and five times the work every week.

## The tastes

| A town can love or hate | What counts (my call) |
|---|---|
| **A wrestling match** | both wrestlers are Technical or Aerial, or it's two out of three falls |
| **A fight** | both are Brawlers or Power, or it's No DQ or a cage |
| **Faces winning** | a face beats a heel |
| **Heels winning** | a heel beats a face |
| **Big names** | wrestlers near the top of your Star Power order |
| **New blood** | wrestlers near the bottom of it |
| **A running feud** | the two are in a feud |
| **A fresh match** | the two haven't met in eight weeks and aren't feuding |
| **Talk** | more promos on the card |
| **Action** | fewer promos on the card |

- Rows go in opposite pairs. A town's love and hate come from two different pairs.
- **Match types count, but he doesn't book one just to win a town (my call).** No DQ and cage matches still belong to big shows, so on the road a fight comes from who's wrestling. You can book two out of three falls on the road yourself.
- Each town is dealt on its own, so two towns may want the same thing, or opposite things.
- The deal comes from the world's seed on its own random stream. Every other result for that seed's opening stays the same.
- **Cheap finishes follow the taste (my call).** A town that loves wrestling or hates a fight minds a dirty finish, as Millbrook does now. A town that loves a fight or hates wrestling forgives one, as Port Quinlan does now. Everyone else is ordinary. In new careers this replaces the two fixed grades.

## The rule

- After each night, the town compares the card with what the booker normally books. The main event counts most and the opener least, using the weights the card already has.
- More of what it loves than usual warms the town. More of what it hates than usual cools it. An ordinary card does neither.
- A full night of what a town loves is worth about 0.6 of a popularity point (*my call*, to be tuned). Popularity still drifts back toward 50, so a town stays hot only while you keep giving it what it wants.
- "What the booker normally books" is one fixed yardstick, the same in every world. A roster full of brawlers therefore suits a town that loves a fight from the start, and that's intended. It's the yardstick for every booking style too (*my call*). If you pick Feud-first in New Game, towns that love a feud warm to you and towns that hate one cool. That's your plan working or not working.
- A big Saturday counts for Port Quinlan as its night that week.

**What a test of the idea showed.** A quick copy of the booker leaned toward each taste for 16 one-year careers. Its cards were then scored for a town with that taste and carried over two years.

| Leaning toward | Town after two years | Same card, in a town that hates it | Road crowds that year, before any warming |
|---|---|---|---|
| Faces winning / heels winning | 65 / 67 | 35 / 33 | −2% / no change |
| Talk / action | 69 / 70 | 31 / 30 | +1% / −10% |
| New blood / big names | 58 / 57 | 42 / 43 | +3% / no change |
| A fresh match / a running feud | 59 / 54 | 41 / 46 | −4% / −2% |
| A wrestling match / a fight | 53 / 53 | 47 / 47 | +3% / −3% |

With no lean, towns stay near 50 and 8 in 10 finish between 45 and 55. Two lessons:

- **Wrestling and fighting depend on who you've signed.** With 14 wrestlers and 12 on the card, the booker can't change the style of a show much. The way to win a town like that is to sign for it, and he should say so.
- **He can't lean all the way.** Booking nothing but fresh matches costs the road 12% of its crowd, more than one town gives back. By estimate the road draws 7,800 a week and a won-over Millbrook adds 220, just under 3%. So he may give up at most 3% of the road's expected crowd for the town you name (*my call*).

The build tunes each taste so that winning a town over takes about as long whichever one it is.

## Naming a town

- You name one town at a time, and it stays named until you change it. "Nobody in particular" is the default.
- The choice sits on the town's page and beside the booker's note on This Week. Play Ahead shows who's named before it starts.
- The booker leans his own choices: who's in the main event, which matches fill the card, how many promos there are, and who wins when he has no strong reason to go the other way.
- **He never touches your choices (my call):** locked matches, your feuds and their endings, plans you've pinned, or the title rules.
- He names the town he's working on, what he did, and who won't like it.
- If he can't do it with this roster, he says what's missing.
- **Small towns are for pride (my call).** Lone Pine can be won like any other town, but at best it adds about 30 fans a night. The town's page says about how many more it would draw, so you can see what you're buying.

```
WINNING OVER   Millbrook                    [Change]
"Boyle and Becker go on last. That's a fight, and Millbrook
 wants one. Fairview won't thank us."
```

```
"Millbrook wants a fight, and we've got two brawlers.
 Sign me another."
```

## What the player sees

**On the card.** One line under a match, only when a town cares about it, and only the towns that do. Whole-card tastes (talk and action) go beside the running time.

```
Red Gil Boyle vs. Otis Becker          13 min
Millbrook will love it. Fairview won't.
```

**After the show.** One line for a town that got a lot of what it loves or hates. Ordinary nights say nothing.

```
MILLBROOK   1,940   On its feet for the fight.
FAIRVIEW    1,012   Didn't care for it.
```

**On the town's page.** Its taste in a sentence, how it feels about you in a word, and its story by year.

```
MILLBROOK
Loves a fight. Hates a lot of talk.
Warm to you, and warming.              [Win them over]

1952   Fair in January, warm by December.
       Best house: 2,340 for Boyle and Becker, October 10.
1953   Hot all year. Full eleven times.
```

The words are Cold, Cool, Fair, Warm and Hot, at 35, 45, 55 and 65 (*my call*).

**At the year's end.** The year in review names the town that warmed most and the one that cooled most.

**When a town turns Hot or Cold**, the results and the Courier say so once.

**By difficulty:**

| | Easy | Normal | Hard |
|---|---|---|---|
| Tastes on the town's page | from the start | after four shows there | never written down |
| Lines under matches | yes | once the town is known | no |
| Lines after the show | yes | yes | yes |
| Naming a town | from the start | after four shows there | after four shows there |

On Hard, what the booker does for a named town is itself a clue (*my call*). He says what he changed and never why: "Boyle and Becker go on last." He doesn't say who won't like it or what's missing. The hall's card also stops describing how the town takes a cheap finish, which it does today. He still speaks up about one after four shows there.

## Money

- A hot town fills seats only if its hall has them. Millbrook sells about 1,830 of 2,500, so there's room.
- Port Quinlan's hall is already nearly full on a Monday. Winning it over pays through steadier Saturdays and a higher Saturday price, and the town's page should say so (*my call*). The five weeknights share one price, so it can't pay through Monday's.

## Older saves and storylines

New careers get the rule wherever they already get the night's rules (I411). It's saved as its own marker, `townRules: 'tastes-v1'`, beside `nightRules`. A save without the marker plays exactly as today, including Millbrook's and Port Quinlan's fixed grades. The written storylines are unchanged.

## Measuring it

Same harness as steps 1, 4 and 5 (`packages/cli/src/sameness-harness.ts`), with a new mode. Limits, with no town named, against Version 278:

| Limit | Range |
|---|---|
| Average match rating | within 2% |
| Attendance and gate | within 5% |
| Median closing cash, 300 seeds | within 10% |
| Folds in 100 seeds | 20 or fewer |
| Breakouts a year / fades a year | 0.7 to 1.4 / 0.5 to 1.4 |
| Opening leader still first at the year's end | 30% to 45% |

With a town named:

- The same limits on rating, folds, breakouts, fades and the opening leader.
- After two years, median cash is between 5% lower and 15% higher than naming nobody, averaged over the five towns. No single town leaves you more than 10% lower. It should be worth doing, but not every time.
- No taste takes twice as long to win over as another, apart from wrestling and a fight, which depend on the roster.

The other booking styles are measured too, with nobody named. Their towns may spread wider than Balanced's, but the five shouldn't average above 55.

If a limit and a target conflict, the limit wins and the report says by how much the target was missed.

## Left to the builder

- The exact size of each taste's effect, within the targets and limits.
- How the booker weighs a named town, as long as it comes after his random draws, so naming nobody books exactly the card he'd have booked.
- Where the year-by-year town record is saved. It must be small and survive old weeks being archived.
- Final wording, following the game's house style, and the placement at 320 to 1280 px.

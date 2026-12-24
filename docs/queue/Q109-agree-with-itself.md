# Q109 · Does the game agree with itself?

**Lane** Test · **Branch** `queue/q109-agree-with-itself` · **Version** none · **Decision** none

## Why

The worst faults of the last week were one part of the game contradicting another:

- The plan said "on track" while the office meant to drop the feud ([play-306](reports/play-306.md)).
- The booker named a payoff after the visitor's last date ([play-327](reports/play-327.md)).
- The paper said a wrestler was out for the rest of the season while the Roster named the week he'd be back (I464).

Each was found by luck, one at a time. This job looks for the rest on purpose.

## What to do

1. **List the facts the page states in more than one place.** At least: who is away and until when, a visitor's last date and dates left, the next big show and its hall, ticket prices, attendance and gate, a match's stars, a feud's age and state, a plan's status, Star Power and its change, cash and profit, the station's count and next decision, who holds the belt.
2. **Read each one from the page, not from the save,** at every place it appears, on the same week. A script that plays and compares is better than reading by eye, as long as it can be run again.
3. **Play** a Promotion career for 30 weeks, Road to December from start to finish, and Channel 6 from start to finish. Use the latest release, one career on each level. Take over the booking on at least half the weeks, and include a visitor, an absence, a pinned plan, a broken plan, a broadcast and a big show.
4. **Report every pair that disagrees,** with the two screens, the exact words, the career, the level and the week. Say which one is right. Rounding that a reader would notice counts. On Champion, a figure that one screen hides and another shows counts too.

Follow the reporting rules in [Q5](Q5-play-careers.md). Don't fix anything in the game.

## You decide

How the script finds each fact. Which careers and seeds. Whether two wordings of the same fact are close enough.

## Ask

Nothing.

## Done when

- The report starts with the count of facts compared, the places read and the disagreements, worst first.
- The script is on the branch and one command repeats it in under five minutes.
- `pnpm check:docs` passes. The game hasn't changed.

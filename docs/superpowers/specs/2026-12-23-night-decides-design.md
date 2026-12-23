# The night decides: match times and stipulations (sameness step 5)

**Status:** approved by the owner (2026-12-23). Plan: [`2026-12-23-night-decides.md`](../plans/2026-12-23-night-decides.md). Version 278, I411 and browser checks 765–784 are reserved for it.

Backlog 123, step 5. The owner made three choices in conversation on 2026-12-23: "The night decides" (over a crowd that remembers formats), "One roll for both" (over a separate clock or named incidents) and "The booker tells me" (over a sharper critic). Everything marked *my call* is the designer's proposal and the owner can change it.

## Why

The owner's playtest found that play feels like pulling a series of established levers. Match times and stipulations are two of the plainest levers (SAMENESS-REPORT §5, 100 careers of 5 years):

- Every match runs exactly as long as it was booked, in every town of the week.
- Half of weeknight main events run exactly 20 minutes.
- Any length within about four minutes of what suits the pair rates the same, so the choice rarely matters.
- No DQ and cage each add about 0.1★ on average, with no more risk to the rating than an ordinary match (both raise the injury chance by half). They come up 8 times a year between them.
- Results land on the forecast. The true rating is half a star or more over it 3.5% of the time and under it 0.7%. A full star either way is about 1 match in 1,700.

## Goals

- **A booked time is a plan.** The match runs its own time, and the same match differs from town to town.
- **One roll per match per town sets both its length and its rating.** Good surprises are about as common as bad ones.
- **No DQ and cage are gambles:** the same average lift as today, with better highs and worse flops.
- **Every surprise is explained honestly** (backlog 91). The booker says what really happened that night, and why only when there was a real cause.

**Targets (my call):**

| Measure | Today | Target |
|---|---|---|
| Matches within 3 minutes of the booking | all | about 7 in 10 |
| Matches 6 or more minutes off the booking | none | about 1 in 10 |
| Gap between the shortest and longest running of a match over one week's towns | 0 | about 8 minutes on average |
| Most common weeknight main event length | 20 min, 49% | no length above 20% |
| The night moves the true rating half a star or more | about 4% (measured against the forecast) | about 10%, neither direction more than twice the other |
| The night moves it a full star or more | about 1 in 1,700 | about 1 in 50 |
| No DQ and cage: average lift | +6% and +8% | unchanged |
| No DQ and cage: the night moves them half a star or more | as an ordinary match | about 3 in 10, against 1 in 10 for an ordinary match |

A week has about 27 performances (5 or 6 matches in about 5 towns). These targets give two or three half-star surprises a week and a full-star one every two weeks.

This also does what step 2 (nights with a long tail of ratings) was for. If the star targets are met, step 2 closes with it (*my call*).

## Non-goals

- Changing who wins or how. The booked winner, finish and fall score hold exactly as they do now, including refusals and broken finishes.
- A crowd that remembers formats (backlog 14), named incidents, or a tiredness system.
- Changing how often the booker picks a stipulation, or which one.
- Saved games and the written storylines. They play as before.

## Anti-goals

- **Noise that hides cause and effect.** Over a week or two, better booking must still clearly beat worse booking. The forecast stays right on average.
- **A made-up reason.** If there was no real cause, the line says what happened and stops there.
- **A nagging report.** Ordinary nights get no comment.
- **Punishing the player's plan twice.** A match that runs long because it's going well isn't also marked down for running long.

## Approaches considered

1. **One roll for both (chosen).** One roll per match per town drives rating and length together. Every match becomes a little uncertain and both directions are possible. Trade-off: long tends to mean good, so it needs exceptions.
2. **A separate clock.** Length gets its own roll and today's rules judge the result. Smallest change, but surprises would mostly hurt: for a typical pair, booking 18 and running 26 cuts the match's score by about a third, and running 22 gains nothing.
3. **Named incidents.** Best stories, but most matches would still run exactly as booked, and a season would exhaust them. They can be added later on top of this.

**Who tells the player how a match really went.** The stars on screen are the critic's estimate, with a random error of about a third of a star (D99); the true rating shows only in the final report. So most star surprises on screen are the critic's, not the match's.

- **The booker (chosen).** A line in the results follows what really happened. The critic keeps his own opinion and sometimes disagrees. Trade-off: the line hints at whether the true rating was high or low.
- **A sharper critic.** Shrinking his error in new careers would let his stars track the night. Trade-off: it nearly gives away the true rating.

## The rule

**The roll.**
- Each match in each town gets one roll. It takes the place of today's execution noise on the match's rating (`skewedNoise` on `mOut` in `match/resolve.ts`); the wrestlers' own performance rolls stay as they are.
- Most rolls are small. A few are drawn from a much wider spread, which gives the long tail. The roll is balanced so the average match rates as it does today.
- Better storytellers and a better booker still narrow the roll, the bad side most, as today.
- Running the same card again from the same save gives the same night, as now.

**The clock.**
- The same roll moves the match's length. A good roll runs it longer and a bad one shorter, in proportion.
- About one match in six goes the other way (*my call*): a short one that tears the house down, or a long one that drags. This is decided from the same bout's key, so no other result shifts.
- A match never runs under half its booking or over one and a half times it, and never under 3 minutes (*my call*). A match booked for 18 runs 9 to 27.
- **Time-limit draws always run their full limit.** That's what makes them a draw.
- **Two out of three falls** can end before its 20-minute booking minimum, for example in two quick falls. Its length swings about half as much again as an ordinary match's.

**What the plan is judged on.** Everything that rates or reads the *plan* uses the booked minutes: the length factor (`f_time`), ring-style fit, card validation, the booker's advice, the 6-minute squash rule and the results note that a pair "ran long and tired". The last two read the minutes worked today, which are the same number, so they switch to the booked minutes. The night's minutes aren't judged again. Only real consequences use the minutes worked: wear on the wrestlers, the show clock below, and what the player is shown and the records keep.

**A packed card.** The show still has to end on time (100 minutes on weeknights, 130 on big shows, promos included). If the earlier matches run long enough that the main event no longer has its booked time, the main event is cut to what's left, never under half its booking, and its rating uses that shorter time in the length factor. An average weeknight card uses about 73 of its 100 minutes on matches, so only a card packed nearly full risks this. A time-limit draw in the main event is never cut.

**No DQ and cage.** Their rating roll swings about twice as wide as an ordinary match's, around the same average lift, freshness fade included. Loser leaves town and falls keep the ordinary rating swing.

**What leans the roll.** Two real conditions push it a little, and the pushes are balanced out across a season (*my call*, starting sizes for the builder to tune):
- **the house:** nearly full (95% or more) helps, and under 40% full hurts;
- **the match before it:** following one that tore the house down is harder.

How the two wrestlers worked together or against each other in the ring already moves the rating today, and still does. It counts as part of the night.

**The night's own part.** A "surprise" is how far the night itself moved the match: the roll, the pushes, and how the two worked together. It is never the gap to the forecast. When the booker underrates a pair, that isn't luck, and the weekly review already says so in its own words.

**The forecast.** Its centre stays where it is, with one addition: a stipulation's average lift is included, so a cage's normal bonus no longer counts as beating the forecast.

**New careers only.** A world rules flag (for example `world.nightRules: 'night-v1'`), set and carried exactly as `repeatRules` is, for the sandbox and Promotion Mode. Worlds without it play and hash as today.

## What the player sees

Before the show, the booking editor and the forecast treat the time as a plan:

```
Oakes vs Zeller · Main event · 18 min
Likely 13–23 minutes · about 3¼★, likely 2¾–3¾★
```

A No DQ or cage match shows its wider range, with one plain line: "A cage can go either way."

After the show, the booker says what happened in a match that surprised. "Surprised" means 6 or more minutes off its booking, or moved half a star or more by the night:

```
Thursday, Millbrook
Main event   Oakes beat Zeller     24 min (booked 18)   Critic 3¾★
             They had a full house with them and kept going.

Friday, Harbor City
Main event   Oakes beat Zeller     11 min (booked 18)   Critic 3★
             It never got going.
```

- **The line is the booker's, and it follows the true night.** The critic's stars stand beside it unchanged. When they disagree, as on Friday above, nothing on the page explains it away.
- **It says what happened, then why if there is a why.** What happened comes from the night: long and good, short and flat, short and hot, or long and dragging. A cause is added only when it made the difference, meaning the match wouldn't have counted as a surprise without it. The possible causes are the house, the match it had to follow, the two working together or against each other, and a main event cut short by a long undercard. A signature move counts only where moves are on. With no real cause the line gives none.
- **Where it shows:** the night's results table, and the show itself at the end of that match. An ordinary match shows only its minutes. The Courier prints only what a reader could have known: the minutes and the critic's stars, never the booker's line (*my call*).
- **No numbers.** The line never states a rating or a size, so the true rating stays hidden until the final report.
- **The weekly review** keeps its own reasons, which compare a week's average with the booker's read. For a match that ran one night, the night's line replaces "Under the booker's read this once".
- **Easy, Normal and Hard** all show the line, because it describes the night and compares nothing with a forecast. They keep their existing rules for which numbers show.

## The booker

He plans as he does today, on averages. The roll is balanced, so his estimates stay right and his cards don't change (*my call*). His forecast ranges widen to match: about 80% of results should fall inside them.

## Measuring it

The sameness harness gains a `night` mode on top of `rotate`, with Version 277 as "before". It reports every target above and these limits, which win over the targets if they conflict:

- breakouts 0.7–1.4 a year, fades 0.5–1.4, the opening leader still first in 30–45% of years, Spearman ρ 0.6–0.8;
- average match rating within 2%; average Star Power, attendance and gate within 5%;
- median closing cash within 10%, judged on 300 seeds (step 4 showed that 100 can't settle it);
- folds at most 20 in 100 seeds.

**The main risk is breakouts.** A match that beats its forecast already moves Star Power further, so wider surprises push breakouts up, and step 3 was stopped by that cap. If breakouts pass 1.4, the builder first reduces how far a single surprise moves Star Power, and only then narrows the roll (*my call*).

It also checks that good booking still shows: with everything else equal, a week's card forecast a quarter of a star better per match must out-rate the other in at least 95% of weeks.

## Left to the builder

- The exact shape of the roll and its constants, tuned to the targets.
- The size of the two leans, and how they are balanced.
- Exact wording, within the house style.
- Where results and archives store the booked minutes beside the minutes worked. The match event already carries both.
- Browser checks from 765: the likely range in the editor, a surprise with the booker's line in the results and in the show, beside the critic's own stars, a cage's wider range, a packed card's cut main event, and an old save playing as before.
- The engine minor version bump and its note.

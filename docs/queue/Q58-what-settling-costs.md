# Q58 · What does settling a feud cost?

**Lane** Test · **Branch** `queue/q58-what-settling-costs` · No version number

## Why

Never settling a feud beats the booker in 45 of 47 territories and earns about $70,000 more over three years. [Q34 and Q49](../STOP-THE-TRICK-REPORT.md) tried several rules, and none stopped it. Most of them made *not* settling worse. Nobody has measured what a player loses by settling, and that may be the real cause: a paid-off feud drops out of the card, and the two in it have nothing left to do.

## What to find out

Use the ordinary office draft, the current game and seeds not used in Q28, Q34 or Q49.

1. **The bill for a payoff.** Take 200 feuds that reach a payoff. Play each territory on twice from the same saved week: once settling on the date, once keeping the feud alive with a dirty finish. Compare the next 4, 12 and 26 weeks, for the promotion and for the two wrestlers: gate, heat on the card, ratings, Star Power, and how often each is on top.
2. **Where the gap comes from.** Split it into the payoff night itself, the next feud's slow start, the heat thrown away, and who the booker puts on top afterward.
3. **What the booker does next.** After a payoff, how many weeks until each of the two is in another feud? How hot is that feud at its first match compared with the one that ended?
4. **When settling already pays.** Is there a heat, an age or a kind of show where the settled copy ends up ahead?

## Then try three ideas, one at a time

Study only, over 40 territories and three years, beside the booker and the never-settle rule:

- **The winner moves on hot.** The winner's next feud starts with part of the heat of the one just settled.
- **The payoff sells itself.** The advertised last match of a feud draws more, growing with the feud's age up to about 12 weeks.
- **A grudge goes stale.** After a set age, a feud that's still open stops gaining heat.

For each, give never-settle's wins against the booker and the change to an ordinary career.

## What to write

A third part of `docs/STOP-THE-TRICK-REPORT.md`, with the answer first: what settling costs, why, and which idea closes most of the gap.

## Files

The report, and a study script with its test in `packages/cli`. The engine and the game stay as they are.

## You decide

The strengths to try and the sampling.

## Ask

Nothing.

## Done when

Question 1 has a number with its range at 4, 12 and 26 weeks, and each idea has its win count. Keep the machine time under an hour. If it runs out, report what finished.

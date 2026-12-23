# Q33 · What five years wore out

**Lane** Build · **Branch** `queue/q33-year-five-fixes` · **Version** 300 · **Decision** I433 · **Browser checks** 1020–1029

## Why

[Q30](../YEAR-FIVE-REPORT.md) played 260 weeks of one career and saw eight problems at least twice. Two give the wrong date. The rest are places where the game stops paying attention in a long career.

## What to fix

Use the report's own steps, on territory 32, and see each one fail first.

1. **The investigation's date.** The recovery page says "last week" about a refusal two game weeks back. Name the night: "Saturday, December 19".
2. **Two counts for one Classic.** Home says three weeks away and the call says two. Both should name the date. Where a number helps, say how many cards are left to book before it, and count it one way everywhere.
3. **Lock & fill runs over.** Lock one draw, fill the rest, and the card reaches 118 of 100 minutes with two one-minute bouts. The five automatic picks must fit the time that's left, with no bout under the shortest length the booker uses himself. If the locked bouts leave too little, say so before filling.
4. **Choose a headliner can't be chosen.** The panel compares three pairs and only closes. Give each pair the way to book it, using the action the page already has for that. Where it can't be booked, say why in one line.
5. **The year's review of the Classic.** Two different Classics read the same. Add who won, and "for the belt" or "kept the belt" when it was a title match.
6. **The booker's monthly Saturday advice.** All 60 reports said the same two sentences. It should name a pair, a town or a price, taken from the last Saturday's house and rating. Write at least four shapes and don't use the same one twice running.
7. **The columnist's openings.** The same rulebook lecture opened six columns in five years. When a wrestler has done it before, say so ("again, as in March"). An opening rests for 52 weeks before it returns, and the plain account is used when all of them are resting.
8. **"Pilot" on a renewal offer.** Say "trial", as the broadcast recap does. Q32 changed some of these lines: start from its wording.

## Files

`packages/web/src/` (page and copy files), tests and `smoke.cjs`. No engine or save changes. If number 3 needs the engine's planner, keep the change to how much time it's given.

## You decide

The wording, within the voice of the lines around it, and where the headliner button goes on a phone.

## Ask

Anything that changes how a match, a crowd or a rating is worked out.

## Done when

- Each of the eight has a test or browser check that failed before the fix.
- Number 7: count repeated openings over five years on three seeds, before and after.
- A career saved in year three on the old build loads and reads correctly.
- `pnpm check` and the browser suite pass. I433 is in `docs/DECISIONS.md`.

# Q47 · Can giants and idols win when the booker understands them?

**Lane** Test · **Branch** `queue/q47-types-that-win` · Starts from `queue/q35-ring-talk-look` · A study, no version

## Why

[Q35](../RING-TALK-LOOK-REPORT.md) tried the owner's idea that Ring makes the match, Talk makes the heat and Look lifts both ([backlog 140](../BACKLOG.md)). Three kinds of roster can win. Giants and idols won 1 territory in 60. Q35's first doubt was that the booker still ranks pairs by today's formula, so he may not know what he has. The design needs to know if that's the reason before anyone changes a price.

## What to measure

Use the 0.8–1.2 range for Look and Q35's sixty territories, contracts and rosters.

1. **A booker who knows.** Give the booker the study's formula for judging matches, heat and who should be on top. Run the five rosters again. Who wins now, and by how much?
2. **If giants and idols still trail,** try each of these alone: a wider range for Look (0.7–1.3), Look counting for more in ticket sales, and shorter matches for them. Report which one closes the gap and what it does to the other four.
3. **Two finishes over a full season.** Take each roster's best two from Q35 and give each a whole year. Does the difference hold?
4. **What the game deals today.** Over 200 draft pools, count how many wrestlers fit each of Q35's six types, how many fit none, and how many pools have at least one of each. The owner asked if there are enough kinds of wrestler for different plans to work.

## What to hand over

A section added to `docs/RING-TALK-LOOK-REPORT.md` with the answer in its first five lines, and what you'd build. No game changes. Extend Q35's script and its test.

## Done when

- Every comparison uses the same territories and gives its margin.
- The commands in the report give the same tables again.
- `pnpm check` passes, apart from failures already known on the Mac. Name them.

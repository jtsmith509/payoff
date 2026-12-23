# Q49 · Where should a trick stop paying?

**Lane** Test · **Branch** `queue/q49-where-a-trick-stops-paying` · Starts from `queue/q34-stop-the-trick` · A study, no version

## Why

A player who books a draw on top every night makes about twice what the booker does ([Q28](../ONE-TRICK-REPORT.md)). [Q34](../STOP-THE-TRICK-REPORT.md) tried three small rules, and none stopped it. Its advice was to leave the first draw alone and act on a run of the same finish, whoever is in the ring. A draw now and then should stay a good idea. Doing it every night shouldn't.

## What to measure

Use Q34's 60 territories (121–180), three years and its paired comparison.

1. **The curve today.** Book draws in 0, 10, 20, 35, 50 and 100% of the main events that can take one, spread evenly, and leave the rest to the booker. Do the same for disqualifications. For feuds, end them at weeks 4, 6, 8, 12, 16 and never. Where does each curve peak? This shows how much of the gap is the trick and how much is the booker using too few.
2. **Four rules, one at a time.** Choose two strengths for each on 20 other territories first.
   - **The town has seen it.** Count how many of a town's last four main events ended the same way without a winner. The first costs nothing. Each one after that takes more off the night's rating and the next house.
   - **It stops building.** The extra heat from a finish without a winner shrinks with every one used on top anywhere in the last four weeks, whichever pair it is.
   - **Nobody rises without winning.** A wrestler on top who hasn't won clean in eight weeks slowly loses Star Power.
   - **A payoff leaves something.** When a feud ends clean at its peak, the winner gains Star Power that lasts, and the next feud for either wrestler starts warmer.
3. **The best pair of rules together,** with the curves drawn again.
4. **Who gets hurt.** The ordinary booker, a player who uses one draw or disqualification a month, and Q28's other twelve habits for one year.

## A good answer

- The best share for draws and disqualifications on top lies between 5 and 25%, and the best length for a feud is somewhere in the middle.
- Every night the same way wins no more than 36 of 60 against the booker.
- The occasional player loses no more than 3% of profit.
- One sentence can explain each rule to a player: "Cedar Falls has seen three draws in a row on top."

If nothing reaches all four, say which comes closest and what it misses.

## What to hand over

A second part in `docs/STOP-THE-TRICK-REPORT.md` with the answer in its first five lines, the curves as tables, and the rule you'd build with its numbers. Add to Q34's script and test. No game changes. The owner chooses.

Allow up to 60 minutes for the whole run. Print progress as it goes, and let a stopped run carry on from where it was.

## Done when

- The commands in the report give the same tables again.
- `pnpm check` passes, apart from failures already known on the Mac. Name them.

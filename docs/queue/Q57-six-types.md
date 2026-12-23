# Q57 · Six clear types in every draft

**Lane** Test · **Branch** `queue/q57-six-types` · No version number

## Why

The owner asked: "do we have a diverse enough roster, with enough permutations, to allow lots of different strategies? Do we have different archetypes?" [Backlog 140](../BACKLOG.md) has the design's direction. [Q47](../RING-TALK-LOOK-REPORT.md) found that giants and idols can compete once Look counts at the gate, winning 12 of 60 territories instead of 3. It also found that not one of 200 real draft pools held all six types. The design needs to know if a more varied draft fixes the rest.

## What to find out

1. **A draft with clear types.** In the study only, build pools where at least four of the six types always turn up, and which four differs by territory:
   - the giant, high Look, poor Ring;
   - the idol, high Look, middling Ring and Talk;
   - the talker, high Talk, poor Ring;
   - the technician, high Ring, poor Talk and Look;
   - the plain worker who can talk, high Ring and Talk, poor Look;
   - the all-rounder.

   Let real weaknesses reach the 20s and strengths the 80s. Keep each pool's average the same as today's. Size feeds Look.
2. **Does each kind of roster have a chance?** With Look counting at the gate as in Q47, draft each kind on purpose in 60 territories, over two years. How many does each win? What does a mixed roster win?
3. **Does the best kind change from one territory to the next?** The owner wants strategies to differ by world. Compare towns that love talk, a hard-fought match, or a big name.
4. **What it does to the game.** Average gate, ratings, heat, closures and the first year's profit against today's draft. The aim is within 5%.
5. **Do people feel different?** Count near-twins the way [Q7](../CHARACTER-DISTANCE-REPORT.md) did.

## What to write

A third part of `docs/RING-TALK-LOOK-REPORT.md`, with the answer first. End with the recipe you'd build: the types, how often each turns up, and the grade ranges.

## Files

The report, and a study script with its test in `packages/cli`. The engine and the game stay as they are.

## You decide

The exact ranges and the sampling. If the time runs short, cut questions 5 and 3 before 1 and 2.

## Ask

Nothing.

## Done when

The report says whether at least four kinds of roster can each win 8 or more of 60 territories, and what the draft must look like for that to happen. Keep the machine time under an hour.

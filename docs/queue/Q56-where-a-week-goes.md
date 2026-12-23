# Q56 · Where does a week's time go?

**Lane** Test · **Branch** `queue/q56-where-a-week-goes` · Starts from `build/living-market` · No version number

## Why

Every new rule makes a week a little slower to play out. The living market (Version 295) adds about 16 to 19%, a little over its limit. The TV offers and the share of the gate come next. If the same results can be worked out faster, those rules stop competing for time.

## What to find out

1. **Where it goes.** Profile an ordinary Promotion Mode career on `build/living-market`: weeks 1–12, 40–52 and 196–208, on four seeds. List the ten functions that take the most time of their own, with the share of a week each takes and who calls it.
2. **What's worked out twice.** Look for the same thing computed more than once in a week, such as the forecast behind each candidate match, chemistry between a pair, town history, or sorting and copying the whole roster.
3. **What a player feels.** Time from the press to the results for one week, and for **Play ahead** over eight weeks, in a real browser with the processor slowed four times. Say how much is the engine, the save and the drawing.
4. **What's worth changing.** For the five best candidates, try the change in a scratch copy and measure it. Every saved world must stay the same to the last byte: compare week by week over 104 weeks on ten seeds.

## What to write

`docs/WEEK-TIME-REPORT.md`: the answer in the first three lines, then the table of the ten functions, then the five changes with the time each saves, its size in lines and its risk. Say which you'd build first. Attach each trial as a patch file in the report's folder, and commit no engine change.

Run each timing at least five times on a quiet machine and give the middle value and the range.

## Files

The report, the patches in `docs/week-time/`, and a study script with its test in `packages/cli`.

## You decide

The tools and the seeds.

## Ask

Nothing.

## Done when

The report says how much faster a week could be with the same results, and which change gets the most of it.

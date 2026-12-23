# Q67 · Prove the paper

**Lane** Test · **Branch** `queue/q67-prove-the-paper` · **Version** none · **Decision** none · **Browser checks** none

## Why

The owner approved [a plan to make the writing better](../writing/VOICE-PLAN.md). Its last step is proof: no story twice in a year, no line from the booker twice in eight weeks, and every fact checked against what happened. That needs a script before the new writing arrives, so we can compare the two.

**Start from `origin/main`.** Read [SITUATIONS.md](../writing/SITUATIONS.md) for what's been counted, and `packages/web/test/writing-seasons.test.ts` for the pattern.

## What to build

One script in `packages/cli/src` that plays 40 careers of 52 weeks on the booker's picks and collects every line the player would read: the paper's lead and second story, the road stories, the crowd's lines, the booker's ideas and the reasons beside them. Then it reports:

1. **Repeats.** For each kind of line: how often the same wording comes back within 8 weeks and within 52, ignoring names, towns and numbers. The ten worst wordings, with counts.
2. **Reach.** How many of the written lines are ever used, and how many two careers share.
3. **Truth.** For every line that states a fact (who won, how, where, how full the hall was, what week of a feud it is), check it against the saved result. List every miss with the seed and week.
4. **Two situations nobody has counted yet:** the belt (won, lost, kept, vacant, a rematch) and television (the first broadcast, a renewal, a refusal, a broadcast that went well or badly). Count them the way SITUATIONS.md counts the others, and add them to its table.

Run it on the live game as it is today. That's the "before".

## You decide

How to strip names from a line, how to split the work across processes, and which lines carry facts worth checking. Aim for under three minutes for all 40.

## Done when

- `docs/writing/PROOF-REPORT.md` has the four parts, with one table for each and three real examples of the worst repeat.
- One command runs it all again, and its test covers the wording comparison and one false fact.
- Any wrong fact it finds is listed under "Found on the way" with the file that writes it. Fix nothing here.

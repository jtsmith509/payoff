# Q61 · Stop the obvious repeats

**Lane** Build · **Branch** `queue/q61-stop-the-repeats` · **Version** 320 · **Decision** I453 · **Browser checks** 1230–1239

Start from `origin/release-next`.

## Why

The owner says the new copy still reads as "mechanical, wooden, rote and formulaic", and has approved [the plan to fix it](../writing/VOICE-PLAN.md). This is step 1: the repeats that need no new writing. Read the plan's "Why it feels mechanical" first. New stories come later, from other hands.

## What to build

1. **Each promotion gets its stories in its own order.** `chooseEdition` in `packages/web/src/courier.ts` takes the first fresh story on the list, so almost everybody opens with the same one. Pick among the fresh, eligible stories from the career's seed instead. The rule that a story rests before it runs again stays as it is. A paper already printed never changes: after a reload or a rebuilt save, last month's front page still says what it said.
2. **The booker doesn't repeat a wording for eight weeks.** This covers his reason for the main event (`ideaReason` in `ideas.ts`) and his note about the towns (`crowdSay` in `styles.ts`, joined in `main.ts` by "I'm keeping it anyway"). Give each kind of reason enough versions to last, and pick one he hasn't used in the last eight weeks. If every version is resting, he says the shortest one that's still true.
3. **He doesn't say a town has had enough when it just sold out.** "Port Quinlan's had enough" is for a town whose last house was worse than the one before it. For a full house, he can say they'll take it, or say nothing.
4. **No reason, no line.** At ringside doesn't print "Nobody can say why, but…". Drop the note and give its place to the next reaction that has a cause. If there isn't one, print fewer lines. The reaction still happens in the simulation. Only the sentence goes.
5. **Full names once.** In a Courier story, a booker's note or a ringside line, a ring name such as "Mean" Gus Farrell runs in full the first time and then as people say it: Farrell, or the Professor. Look for a helper that already does this (`short` in `courier.ts`) and use one rule everywhere. Two people with the same last name on one card keep their full names.

## Files

`packages/web/src/courier.ts`, `ideas.ts`, `styles.ts`, `report.ts`, the lines in `main.ts` that join them, `road-stories.ts` only if a story's fill-ins need the shorter name, their tests and `smoke.cjs`. In the engine, only `packages/engine/src/sim/crowd.ts`, for which reactions get a line. Results, forecasts, random draws and saved worlds don't change: the same career gives the same `worldHash`.

## You decide

- The extra wordings for the booker, in the voice of the plan's samples: short, dry, and about these two wrestlers this week. "Let Farrell steal it. The day he wins fair, I've got nothing to sell." is right. "The feud stays unresolved" isn't. No em dashes. Every line must be true each time it can appear, for any wrestler, using `pronouns()`.
- How to know what he said lately: from the saved reports if they hold it, or worked out again from the seed and the week. Don't add more than 2 KB to a year's save.

List every new wording in the report. The release owner reads them all.

## Ask

If a wording needs a fact the page doesn't have, leave it out and list it. Don't add facts to the simulation.

## Done when

- A script plays 40 careers of 52 weeks and counts. No two careers share more than 4 of their first 11 stories on average, against about 6 now. No booker's wording comes back within eight weeks. The line "Nobody can say why" never appears. The report has the numbers before and after.
- Tests cover the order of the stories, a printed paper that stays the same after a reload, a sold-out town, a week whose only reactions have no cause, and two wrestlers with the same last name. Each failed first.
- The report prints eight weeks in a row from one career: the front page, the booker's lines and At ringside.
- The page grows by 10 KB at most.
- `pnpm check` and the browser suite pass. I453 is in `docs/DECISIONS.md`, and backlog 129 says step 1 is built.

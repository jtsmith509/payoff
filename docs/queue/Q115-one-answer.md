# Q115 · One answer on every page

**Lane** Build · **Branch** `queue/q115-one-answer` · **Version** 355 · **Decision** I488 · **Browser checks** 1580–1589

## Why

Two test runs on Version 331 compared what different pages say about the same fact ([Q109](reports/Q109.md) and [play-331](reports/play-331.md), [backlog 168](../BACKLOG.md)). Five disagreements are left. Each one makes a player doubt a page that is otherwise right. This is a repair job: the same rules, results and saves, with truer words.

## What to build

1. **The hottest feud.** Home's tile skips the pair already in the face-off and still calls the next one *Hottest feud*. That was wrong in 33 of 59 weeks. Keep the second pair, which is useful. When the face-off pair is hotter, or level with it, call the tile **Another hot feud**. Keep *Hottest feud* when it's true. Compare the unrounded heat, as the Feuds page does.
2. **What the broadcast sold.** "It let us charge 25¢ more a seat on Saturday, worth $868" doesn't match 3,333 tickets at 25¢, which is $833.25. The $868 is right: it counts the change in tickets sold as well (`dearer` in `packages/engine/src/sim/tick.ts`). Say that the broadcast was worth $868 in all, with the price rise and the extra or lost buyers together. Never tie the whole sum to the price.
3. **The booker's pitch for a new feud knows about this week's turn.** With a turn waiting in the Office, *Start a feud* still judges the pair on who's cheered and booed today. The warning about two heels comes only at the main event, after the story has started. Judge the pair as they'll be on the night, and give the same warning in the pitch, before *Start*. If the turn is undone, the pitch changes back.
4. **"Keep building" stops at a visitor's last date.** Version 332 (I465) taught the pitch and the plan about a visitor's dates. The paper's line for next week (`nextCall` in `packages/web/src/call-lead.ts`) still says "Next week: keep building" after the visitor has worked the last one. Say the visitor has gone, and what that leaves: a new opponent for the one who stays.
5. **Heavy bookings in week one.** In a new career's first week the paper can say "Lone Pine went quiet for the Terror after four weeks of heavy bookings." The dates behind it are from before the player arrived. In the first four weeks, say the town had seen plenty of the wrestler before you took over. The same goes for the *Lately* line in the Talent File, which uses the same reason.

6. **Two small ones on the booking page (Version 345).** Each big portrait has a small copy of the same face in its corner. It opens the Talent File, and nothing says so. Use the file mark the game already has for that, or a short word, at the same 44 px. And a rating's range says "(centre 2.50)", which is British spelling in an American town. Say "about 2.50" or drop it where the range is enough. Look for the same word in the crowd's range and in Matchups' tooltips.

Then one line, not a rule: on Champion, *Then and now* leaves the average crowd out, and one press away each night's crowd is public. Keep both. Say in the comparison's note that the crowds are in each night's report.

Start from `origin/release-next`.

## Files

`packages/web/src/hub/model.ts`, `packages/web/src/ui/Home.tsx`, `packages/web/src/air-words.ts`, `packages/web/src/call-lead.ts`, `packages/web/src/main.ts`, `packages/web/src/screens/board-rows.ts`, `packages/web/src/screens/bout-steps.ts`, `packages/web/src/match-wall.ts`, the tests beside them, `packages/web/test-browser/smoke.cjs`, `docs/DECISIONS.md`, `docs/BACKLOG.md`. For item 5 you may also change `reactionLine` in `packages/engine/src/sim/crowd.ts` and its callers, if that changes only words. If it would change a saved world or a replay, fix the words on the page and leave the engine alone.

## You decide

The exact words, inside the house style. Where the turn is read from, as long as the pitch, the matchup and the main event use one function for it.

## Leave alone

What the booker recommends, the size of any effect, and Version 345's line about the live call, which already answers play-331's third finding.

## Ask

Anything that would change a result, a forecast or a save.

## Done when

- A test for each item fails on `origin/release-next` first.
- Item 1: play 20 careers of 52 weeks and compare Home's label with the Feuds page every week. No disagreements.
- Item 2: over the same careers, no sentence gives a price rise a sum that isn't tickets times the rise.
- Item 4: Road 333 on Jobber, as in Q109, through week 45.
- Thirty-five weeks in four territories give identical worlds before and after.
- `pnpm check` and the browser suite pass on GitHub. I488 is in `docs/DECISIONS.md`.

# Q117 · A payoff at every December Classic

**Lane** Build · **Branch** `queue/q117-a-payoff-in-december` · **Version** 356 · **Decision** I489 · **Browser checks** 1590–1599

## Why

The owner said yes on 2026-12-24 (D241, [backlog 161](../BACKLOG.md)). In Road to December, 26 of 100 territories reach the Lamplight Classic with no feud ready to settle, and the first of the story's three goals is a payoff there. A player who follows the booker has lost those seasons before the week begins. [Q100](reports/Q100.md) found why and tested the repair: 26 becomes 0.

## What to build

A rule for new Road to December games, with two parts. Both are in `packages/cli/src/ready-by-december.ts` on `queue/q100-ready-by-december`, as the plan called `both`. Move them into the booker.

1. **Start a third feud.** In weeks 44 to 47, when he's running two and both would be past his ten-week limit by the Classic, he starts another. The usual pairing rules apply. Not after week 47.
2. **Save one.** In November's big week, if his card would settle every feud he has, he keeps the hottest for December. His ten-week limit stretches for that pair alone, and only as far as the Classic.

The first is checked first and often makes the second unnecessary. Nothing else changes: no extra heat, no early readiness, and the usual cost for a feud that runs long.

- **The rule travels with the save**, as `nightRules` and `townRules` do. New Road to December games take it. A game already under way, and every other mode, plays exactly as before.
- **The player's plans come first.** A feud they planned to end in November still ends. If their own card would leave nothing for the Classic, the booker says so once before *Run* and the choice stays theirs. He says nothing if a new feud can still be ready.
- **He gives his reason** where he already gives one: why there's a third feud, and why this one waits. A few words each, in his voice, with enough versions that a player starting again won't see the same line twice running. On Champion he keeps his reasons to himself, as he does now.

Start from `origin/release-next`. It should have Q88's change to the booker's reasons in it, so take this job after that one.

## Files

`packages/engine/src/ai/booker.ts`, `packages/engine/src/ai/view.ts`, `packages/engine/src/model/world.ts`, `packages/engine/src/play/scenario.ts`, `packages/engine/src/sim/tick.ts`, `packages/engine/src/version.ts`, `packages/web/src/scenarios.ts`, `packages/web/src/save.ts`, `packages/web/src/booker-lines.ts`, `packages/web/src/ideas.ts`, `packages/web/src/plan-status.ts`, `packages/web/src/main.ts` for the one warning, `packages/cli/src/rules.ts`, the tests beside them, `packages/web/test-browser/smoke.cjs`, `docs/DECISIONS.md`, `docs/BACKLOG.md`, `docs/INTERACTIONS.md`, `docs/CALIBRATION-REPORT.md`.

This is a new engine version. Add the old one to `COMPATIBLE_ENGINES` and cover the new field in the damaged-save check.

## You decide

The rule's name, its exact shape in the booker, and the words.

## Leave alone

The story's three goals and their bars. Ordinary careers, where all 100 already had a feud ready. The ten-week limit everywhere else. The office's weeks 36 to 39, before the player takes over.

## Ask

- If the story's win rate with the booker making every choice rises by more than 15 points, report it and leave the goals alone. The owner decides whether they should be harder.
- Anything that would change another mode.

## Done when

- Tests come first and fail on `origin/release-next`: seed 5 in Road to December, which settles both feuds in November today and starts two too late.
- **Fresh territories.** Run seeds 101–300, not Q100's, before and after. No more than 2 of 200 reach the Classic with no feud ready. Explain each one that does.
- On the same seeds: average autumn gate and average Classic gate each within 2% of today or better, and November's main event back at the Classic in no more than 45%.
- `pnpm sim road` before and after: the win rate, each goal by itself, and the best payoff.
- With the rule off, 100 Road to December games and 100 careers match today's worlds exactly. A Road to December save from the last engine version loads in week 44 and finishes the same as before.
- A browser check plays a season into November, sees the reason, and sees the warning when the player settles the last feud. Read it at 390 and 1280 px.
- The table goes into `docs/queue/reports/Q117.md`. `pnpm check` and the browser suite pass on GitHub. I489 is in `docs/DECISIONS.md`.

# Q135 · What a loss does to Drawing Power

**Lane** Build · **Branch** `queue/q135-what-a-loss-does` · **Version** 380 · **Decision** I514 · **Browser checks** 1830–1839

## Why

The owner: *"Does it make sense that Drawing Power is always an inverse relationship between winner and loser? … In real life, it seems like most matches will increase the drawing power of the loser, even at least a little. … There are circumstances, like a monster heel getting beaten cleanly by a low ranked face, that should result in lower star power. But it needs to be dynamic across a range of variables."* It was studied and the proposal is approved ([backlog 208](../BACKLOG.md), D254).

## Read first

- Backlog 208: what happens now, the proposal, and the table of what it should give.
- [`design/what-a-loss-does/`](../../design/what-a-loss-does/README.md): the rule I tried, the study and its reader.
- `packages/engine/src/sim/transfer.ts` (`splitTransfer`), `crowd.ts` (`expectedReaction`), `crowd-week.ts`, and how an older rule was put behind a version: `econ/talks.ts` and `openingEconomy` in `packages/web/src/scenarios.ts` (Version 389) are the newest example.
- `forecastPower` in `packages/web/src/main.ts`: the page's own forecast must use the same rule.

## What to build

1. **The rule, in the engine,** with its four numbers in the constants and named for what they do. Tests first, one for each line of the table in backlog 208.
2. **New careers only.** The rule is recorded on the world. A career under way, and every recorded replay, plays exactly as before. Prove it by playing old saves on both builds and comparing.
3. **The page tells the truth.** The forecast for a match, the Card tab, Home's finished card, the results and the wrestler's file all read the same rule. Where the page says why somebody went up or down, it says the real reason: he lasted with a bigger name, or he was beaten by a smaller one.
4. **The booker.** He chooses winners by looking at what each result does. Check what he does with the new rule over whole careers. If he starts feeding stars to small men, or never lets anybody rise, say so and give the smallest fix.
5. **Calibration.** The full run, as `docs/CALIBRATION-REPORT.md` describes. The engine's version goes up, and the old one joins `COMPATIBLE_ENGINES` in `packages/web/src/save.ts`.

**What it should give,** over 24 careers of 104 weeks: about 67% of losers go up, 63% after a clean loss, and the page shows a plus for about 59%. A star who loses clean to somebody half his size goes up 1% of the time. Average roster power after two years stays within 2% of today's, and cash within 10%.

**Goals that depend on it.** Television Bids, Road to December and the others were set on today's rule. If a new game in one of them takes the new rule, measure how often each level wins, before and after, on forty territories. If any moves by more than two in forty, leave that story on the old rule and say so.

Start from `origin/release-next`.

## Room

Under **2 KB** on `packages/web/dist/site/index.html`. No pictures.

## Files

`packages/engine/src/sim/`, `packages/engine/src/version.ts`, `packages/constants/constants.json`, `packages/web/src/scenarios.ts`, `save.ts`, `main.ts` (the forecast and the reasons), tests, `packages/web/test-browser/smoke.cjs`, `docs/CALIBRATION-REPORT.md`, `docs/DECISIONS.md`, `docs/BACKLOG.md`.

Touch no page's layout.

## You decide

The four numbers, if the engine as it is now needs different ones to give the table. Show both sets.

## Ask

If the table can't be met with roster power and cash inside their limits, stop there. Report what each choice costs and which you'd take.

## Done when

- The table in backlog 208 is met on the current engine, with the study's command and output in the report.
- Old saves and recorded replays are proven unchanged.
- The calibration report is rebuilt, with a section for Version 380.
- New checks 1830–1839 fail on the build you started from. `pnpm check` and the browser suite pass. The report gives the page's size before and after.
- I514 and backlog 208 say what's built, with ten real matches from one career as examples: who fought, what happened, and what each man's Drawing Power did.

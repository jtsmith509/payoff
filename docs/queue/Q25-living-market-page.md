# Q25 · The living market: the page

**Lane** Build · **Branch** `queue/q25-living-market-page` · Starts from `build/living-market` · **Version** 295, part 2 of 2 · **Decision** I428 · **Browser checks** 970–979

## Why

[Q24](Q24-living-market.md) builds the market. This job switches it on for new careers and shows it: who's free, why, how long they'll stay, and where the others went.

The engine is reviewed and joined to everything waiting to ship on `build/living-market`. The release owner is setting how strongly names draw (`NAMES.SCALE` in `packages/engine/src/econ/draw.ts`). Leave that number and the tests that pin it alone. If the branch moves while you work, merge it.

[Q24's report](https://github.com/jtsmith509/payoff/blob/queue/q24-living-market/docs/queue/reports/Q24.md) lists what the page still has to handle. Call `writeMarketSave` when saving and `readMarketSave` before the page checks a loaded world. If it refuses, treat the save as one that can't be read. Cover signings still to come, the names and faces of people who have left, an empty list, storage for saves and backups, and reload and replay.

## What to build

**Tasks 7, 8 and 9 of [the plan](../superpowers/plans/2026-12-23-living-market.md)**, up to Step 3 of Task 9. The design is [here](../superpowers/specs/2026-12-23-talent-market-design.md). Its sketch of the Free agents page is what the owner approved. The names and numbers in it are made up.

Leave Step 4 of Task 9, the last review, to the release owner.

## How to work

- Follow the plan's steps. Each test and browser check is written first and seen to fail. Make one commit per task, with the message the plan gives.
- The levels are called Jobber, Veteran and Champion on the page, and `easy`, `normal` and `hard` in code.
- Pictures of the list, its side panel and the Courier's clipping at 320, 390 and 1280 px go in the report.

## Files

The ones each task lists. If the page file has been split further, follow the function to where it lives now.

## You decide

The wording of the headlines and the help card, how a row wraps on a phone, and where the paper puts the clipping.

## Ask

- If saves run out of room in Task 7, Step 5.
- If the page can't show something without giving away what a level hides.

## Done when

- Checks 970–977 pass in Chromium and WebKit, and so does the whole browser suite.
- The year you played in Task 9, Step 1 is in the report: what read badly, and what you changed.
- `pnpm check` passes, apart from the nine failures already known on the Mac. Name them.
- I428 is in `docs/DECISIONS.md`. Backlog 139 says release 1 is built and release 2 is left.

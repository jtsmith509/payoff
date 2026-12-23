# Q51 · A share of the gate you set: the page

**Lane** Build · **Branch** `queue/q51-gate-share-page` · Starts from `build/gate-share` · **Version** 296, part 2 of 2 · **Decision** I429 · **Browser checks** 980–989

**Held.** The release owner opens this job once [Q50](Q50-gate-share.md) is reviewed.

## Why

Q50 builds the rule. This job switches it on for new careers and shows it: seven shares to choose from at the draft, a chance to change it each quarter, and what $100 at the door turns into.

## What to build

**Tasks 7, 8, 9 and 10 of [the plan](../superpowers/plans/2026-12-23-gate-share.md)**, except the last review and the owner's numbers in Task 10, which are the release owner's. The design is [here](../superpowers/specs/2026-12-23-talent-market-design.md), under Release 2. Its sketch of the panel is what the owner approved. The figures in it are examples; the page uses the real books.

## How to work

- Follow the plan's steps. Each test and browser check is written first and seen to fail. Make one commit per task, with the message the plan gives.
- The levels are called Jobber, Veteran and Champion on the page, and `easy`, `normal` and `hard` in code.
- Pictures of the draft control, the Office control and the Books panel at 320, 390 and 1280 px go in `design/gate-share/` and in the report.

## Files

The ones each task lists. If the page file has been split further, follow the function to where it lives now.

## You decide

The wording of the notes and the help card, how the seven buttons wrap on a phone, and where the panel sits in the Books.

## Ask

- If the control can't fit at the draft without pushing the wrestlers off the first screen of a phone.
- If the page can't show something without giving away what a level hides.

## Done when

- Checks 980–989 pass in Chromium and WebKit, and so does the whole browser suite.
- The three careers you played in Task 10 are in the report: what read badly, and what you changed.
- `pnpm check` passes, apart from the nine failures already known on the Mac. Name them.
- I429 is in `docs/DECISIONS.md`. Backlog 139 says both releases are built.

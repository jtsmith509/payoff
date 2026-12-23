# Q22 · Jobber, Veteran, Champion

**Lane** Build · **Branch** `queue/q22-level-names` · **Version** 293 · **Decision** I426 · **Browser checks** 950–959

## Why

The owner, 2026-12-23: "The difficulty levels should be changed to 'Jobber', 'Veteran', and 'Champion'."

## What to build

| Now | New | The line under it |
|---|---|---|
| Easy | **Jobber** | Full forecasts and costs |
| Normal | **Veteran** | Staff estimates in ranges |
| Hard | **Champion** | Grades and advice only |

- **Only the names change.** What each level shows, the odds, the booker and the results stay exactly as they are. Normal is still where New Game starts.
- **One list.** `DIFFICULTIES` in `main.ts`, the small map in `verdict-band.ts` and the masthead's own `'Easy' : 'Hard'` each spell the names today. Keep them in one place and have the rest read it.
- **Say "level" where the name stands alone.** "Champion" is also whoever holds the belt, and "veteran" describes wrestlers. New Game's own heading makes the names clear. In the masthead, Load Game, a save's suggested name, the season's report and the feedback form, write "Champion level" so nobody thinks it's a title won.
- **The code keeps its words.** `easy`, `standard` and `hard` stay in saves, addresses and tests' setup.

## Read first

- `DIFFICULTIES`, `mast-level` and every use of `.title` from that list in `packages/web/src/main.ts`; `verdict-band.ts`
- Decisions that set what each level shows (D216 in `docs/DECISIONS.md`)
- The browser suite has about 140 lines that name a level. Most are notes in the test's own name. Change what reads the page, and the wording of the rest where it's quick.

## Files

`packages/web/src/`, its tests, `smoke.cjs`, and pages that tell a person which level to pick: `docs/queue/Q5-play-careers.md`, `docs/BETA-PLAN.md` and the playtest assignments. Old reports and decisions keep the old names. The engine isn't touched.

## You decide

How "level" is worded in a tight space, and where the one list lives.

## Ask

If a name doesn't fit somewhere at 320 px without shrinking the text.

## Done when

- No page of the game shows Easy, Normal or Hard as a level. A check opens New Game, starts one game on each level, and reads the name in the masthead, Load Game and Save As.
- A save made before this version loads and shows the new name.
- A test finds the level names in one file only.
- Pictures at 320, 390 and 1280 px of New Game and Load Game are in the report.
- `pnpm check` and the whole browser suite pass.
- I426 is in `docs/DECISIONS.md`, and backlog 136 is closed.

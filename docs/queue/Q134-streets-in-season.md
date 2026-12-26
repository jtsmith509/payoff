# Q134 · Streets in the right season

**Lane** Build · **Branch** `queue/q134-streets-in-season` · **Version** 411 · **Decision** I545 · **Browser checks** 2200–2209

## Why

A reviewer who'd never seen the game noticed snow in Millbrook in June. Each town has one painted street, so Millbrook is always snowed in and Fairview is always in August. The missing three are painted ([Q126](reports/Q126.md)); the month still has to choose ([backlog 220](../BACKLOG.md)).

## Read first

- [`design/seasons-and-a-station/`](../../design/seasons-and-a-station/README.md) and its three masters: `fairview-winter`, `cedar-falls-winter`, `millbrook-summer`.
- `packages/web/art/derive-streets.ts`, `packages/web/art/streets/manifest.json`, and everywhere `main.ts` uses `streets/`: a hall's page (`streetView`), Home's next big show, the ticket, and the results page.
- How the road already chooses by the month (`packages/web/src/scenes.ts` and `sceneBackground` in `main.ts`).

## What to build

1. **The month picks the street,** by one function that every place asks. Use the road's own rule for when winter starts and ends, so the car and the town agree. The date is the date of the thing shown: a clipping from June shows June, even when it's read in January.
2. **Lettering on the new streets.** Their signs are blank, while today's five carry painted lettering. The page sets the type on the new ones, in the hall's own words, in perspective with the sign. It has to look painted on. The owner said of an earlier try that pasted lettering *"looks cheap"*. Compare the two side by side at full size before you're satisfied.
3. **The close view of the hall under the street** keeps the weather it was painted in, and the Armory has snow in every month. A June street above a hall in snow is the same fault again. Look at all five. Where the two disagree, find an answer with the paintings there are: a different crop, or no close view that month.
4. **Every place that says what the picture shows** (its description for a screen reader) says the right season.
5. **The circuit's map** is painted in autumn all year. Leave it. Say in the report whether that jars now.

Start from `origin/release-next`.

## Room

Under **2 KB** on `packages/web/dist/site/index.html`. The pictures are separate files, sized as the five are now (1,296 × 432). Only the season on show is fetched.

## Files

`packages/web/art/derive-streets.ts`, `packages/web/art/streets/`, a small new file in `packages/web/src/`, `main.ts` where `streets` is read, `page.html`, tests, `packages/web/test-browser/smoke.cjs`, `docs/DECISIONS.md`, `docs/BACKLOG.md`.

Leave the station (Q132 has it) and `art/halls/` alone.

## You decide

How the lettering is made, and which month each street changes.

## Ask

A new painting. Say which, and what it should show, and ship the best answer without it.

## Done when

- A script walks every week of a year through every place a street appears, and no picture disagrees with its month or with the picture beside it.
- The lettering lines up with its sign at 320, 390, 820, 1,100 and 1,656 pixels wide, at every text size, with the font late or missing.
- With a street blocked, the booking sheet still reads as it does now.
- New checks 2200–2209 fail on the build you started from. `pnpm check` and the browser suite pass. The report gives the page's size before and after.
- I545 and backlog 220 say what's built. Pictures of all eight streets as the game shows them, desktop and phone, go in `design/seasons-and-a-station/built/`.

This one isn't in the owner's standing go-ahead: they'll see the pictures before it ships.

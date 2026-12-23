# Q15 · What this town saw last time

**Lane** Build · **Branch** `queue/q15-last-time-here` · **Version** 289 · **Decision** I422 · **Browser checks** 910–919

## Why

[Q13](../SECOND-MEETING-REPORT.md) put the same pair in Millbrook twice. The town's memory changed what happened next, and the page mostly kept quiet about it. A better rematch, a rushed one and a change of winner all moved the next house, and the player had to work that out from two separate screens. The owner has also asked for results that can be acted on.

## What to build

The study's four changes, in its order:

1. **Beside the finish buttons,** show who won the last meeting and how. Say that another dirty win **or DQ** by the same wrestler is the same escape to the crowd. Keep that apart from the cost of booking the same pair again.
2. **On each town's row,** carry forward what happened on the last visit: the result, the critic's stars and the number paid. After the show, give the change in the number paid. Don't say the finish caused it. The price, the season and the rest of the card move it too.
3. **When a feud reads "not booked",** give the booker's reason if he kept the pair apart on purpose. After a week off, the card says they're fresh, next to any warning about the finish that still holds.
4. **"Seen him escape twice"** names only the first town now. Let the player open the line and see every town it's true of.

Easy gives numbers, Normal gives words with a direction, and Hard says only what a person in the office could know. Follow what the page does today for each level.

## Read first

`docs/SECOND-MEETING-REPORT.md` with its pictures, I419 on Q11's branch, `recap-notes.ts`, `ideas.ts`, and `boutSteps` in `main.ts`.

## Files

`packages/web/src/`, its tests, `smoke.cjs` and the docs below. The engine isn't touched, and results must not change for any seed. The results page is being redesigned, so on that page keep to the rows that are there.

## You decide

The wording, and where each line sits.

## Ask

Anything that needs a new number saved in the engine.

## Done when

- A check replays seed 7, 10 or 15 from the study and finds each of the four lines, on Easy and on Hard, at 390 px.
- Nothing scrolls sideways at 320 px, and every tap area is at least 44 px.
- `pnpm check` and the whole browser suite pass.
- I422 is in `docs/DECISIONS.md`.

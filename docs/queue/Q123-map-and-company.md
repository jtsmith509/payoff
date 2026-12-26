# Q123 · The circuit as a map, and the company's file

**Lane** Build · **Branch** `queue/q123-map-and-company` · **Version** 393 · **Decision** I527 · **Browser checks** 2010–2029

## Why

The owner, on the Circuit tab: *"I want to be able to use arrows or buttons to scroll through the other cities without having to go back to the main screen. Also, it might be fun to have a map of the Tidewater Circuit, instead of a table."* And on the promotion's file: *"The circuit info also needs a UI/UX/visual upgrade."* They're [backlog 203 and 216](../BACKLOG.md). Both are drawn, and the owner approved the drawings (D254).

## Read first

- [`design/next-pages/`](../../design/next-pages/README.md), pages **1 (the circuit), 2 (a hall) and 7 (the company)**. Open it through a small web server and click through it. That's what was approved: build it as drawn.
- Backlog 203 and 216 in full.
- [`design/illustrated-route/`](../../design/illustrated-route/README.md) for the painted map and its plates.
- In `packages/web/src/main.ts`: `circuitPage`, `circuitCard`, `venueCard`, `promotionCard`, `townPage`.

## What to build

1. **The map is the Circuit page.** Five halls on the painted road, each a button with its town, its night, what it loves and how its last house was. Empty in week one, then "Sold out" or "Half full". Port Adair joins it in Television Bids. The list stays one press away for whoever wants figures.
2. **Every hall leads to the next.** *‹ Port Quinlan* and *Fairview ›* in the order of the road, round from Friday's hall to Monday's. The left and right arrow keys and a swipe do the same. A strip of the five halls at the top makes any town one press from any other.
3. **The company's file.** One round seal for the promotion, drawn from its own letters and two colors, in place of both the badge at the top of the screen and the two-color flag. The five halls in road order in place of the table. The champion, the best match and the biggest crowd as pictures near the top. The history once, and short. "Colors", spelled the American way.
4. **Champion** hides what a town loves, as it does today, on the map too.

Leave the television station off the map. It comes with the studio (Version 397).

Start from `origin/release-next`. Version 389 (salary talks) is being built beside you and changes the Inbox and the contract letter, so stay out of those.

## Room

The page may not pass 3 MiB (3,145,728 bytes), and Version 389 needs most of what's left. **This job may add 6 KB at most** to `packages/web/dist/site/index.html`. The pictures load beside the page and don't count. If you need more, make it: `packages/web/art/page-tables.ts` lifts long lists out of the script, and the next two are the city table in `packages/engine/src/gen/naming/cities.ts` and the lists in `ring-names.ts`.

## Files

`packages/web/src/main.ts`, new files in `packages/web/src/screens/`, `packages/web/src/page.html`, `packages/web/art/` for the map's pictures and their script, `packages/web/art/page-tables.ts`, tests, `packages/web/test-browser/smoke.cjs`, `docs/DECISIONS.md`, `docs/BACKLOG.md`.

## You decide

How the code is split, the words on a label when there's nothing to say yet, and how the map becomes a list at 320 px if it must.

## Ask

Anything that has to differ from the drawing. Build the rest, and put a picture of the difference in the report.

## Done when

- From the Circuit tab, all five halls can be seen with four presses, four arrow keys or four swipes.
- Focus goes where the eye goes: on the new hall's name after an arrow, back on the same hall after leaving it.
- It fits at 320 × 568, 390 × 844, 640 × 360, 760, 1,100 and 1,656 × 930, in both themes and at the Largest text. Nothing scrolls sideways.
- A picture that arrives late or never leaves a page that still works.
- Every older check that reads the Circuit tab, a hall's page or the promotion's file is found with a search of `smoke.cjs` and updated. New checks 2010–2029 fail on the build you started from.
- `pnpm check` and the browser suite pass, and the report gives the page's size before and after. I527 and the backlog items say what's built.
- Pictures of all three pages at 1,656 × 930 dark and 390 × 844, in `design/map-and-company/`, beside the approved drawing.

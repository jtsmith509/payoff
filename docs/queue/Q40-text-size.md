# Q40 · Bigger text and roomier tables

**Lane** Build · **Branch** `queue/q40-text-size` · **Version** 304 · **Decision** I437 · **Browser checks** 1060–1069

## Why

The owner asked for this in November ([backlog 29](../BACKLOG.md), D132). The game has a lot of small print, and Settings can't change it.

## What to build

Two choices in Settings, kept with the other settings on this device:

- **Text size:** Standard, Large (about 115%), Largest (about 130%). It applies everywhere people read or tap: pages, panels, tables, cards, letters, the bar. Printed pieces that are pictures of paper (posters, tickets, the belt) keep their size.
- **Tables:** Comfortable (today's) or Compact, which tightens the rows so more fit on a computer. Rows a finger taps stay 44 px tall on a touch screen.

Each applies at once, without a reload, and shows an example line beside the choice.

## What must hold

- At Largest, no page scrolls sideways at 320, 390, 768 or 1280 px, nothing is cut off, and no button's label leaves its button.
- The bar at the bottom stays usable and never hides the control being used.
- The browser's own zoom and text settings still work on top.
- Standard and Comfortable look exactly as they do now.

## Files

`packages/web/src/page.html` (sizes), the settings code, `main.ts` where a size is set in code, tests and `smoke.cjs`. No engine or save changes.

## You decide

The exact steps, how sizes are scaled, and which printed pieces are exempt. List them.

## Ask

Changing today's sizes, or adding a colour theme.

## Done when

- A browser check walks the title, New Game, the draft, all eight tabs, the card builder, the call, results and Settings at Largest, on four widths, and measures for overflow and cut text.
- Screenshots at Standard match the ones from before by pixel, on ten screens.
- Pictures of the ten screens at Largest on a phone are in `design/text-size/` (WebP, each under 150 KB).
- `pnpm check` and the browser suite pass. I437 is in `docs/DECISIONS.md`.

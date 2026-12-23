# Q3 · Download the wall poster

**Lane** Build · **Branch** `queue/q3-poster-download` · **Version** 281 · **Decision** I414 · **Browser checks** 800–819

## Why

The Show File prints a handsome poster for every big show, and it can't leave the game. This is the first release of [Review 37](../BACKLOG.md#review-37-create-downloadable-event-posters), which the owner has accepted: "a public, spoiler-free PNG from the existing Show File first."

## Read first

- Review 37 in `docs/BACKLOG.md`, all thirteen points, to see what comes later
- The Show File in the page: `posterSheet`, `deluxeSheet`, `showFile`, and `packages/web/src/bill.ts`
- `docs/art/README.md` and the four approved paintings
- `exportSave` in `packages/web/src/slots.ts`, for how a download works in each place the game runs

## What to build

1. **A Download poster button** in the Show File when the wall poster or the Classic's deluxe bill is showing.
2. **A high-resolution PNG** at 3:4, 2400 × 3200. It must look the same whatever the screen size, zoom or colour scheme.
3. **Drawn from the bill.** Draw it on a canvas from the same `ShowBill` the page uses. Don't photograph the page's HTML: Safari can lose the fonts that way. Wait for the fonts before drawing.
4. **Both designs.** The two-ink wall poster with its portraits, and the Classic in oxblood, aged gold and cream.
5. **The full bill.** Promotion, slogan, event, town, hall, street, date, main event, supporting bouts, title and stipulation billing, attractions, taglines, admission, doors, bell and "Card subject to change". Long names wrap or shrink and never clip.
6. **No spoilers.** The poster shows the card as advertised, before and after the show. A card that hasn't run is marked "Proof". Nothing about winners, finishes, forecasts, money or the save appears in the picture, the file name or its metadata.
7. **A small printer's credit** in the bottom margin: "Printed with PAYOFF Wrestling · payoffwrestling.com".
8. **A plain file name:** promotion, event or town, and date.
9. **Say what happened.** "Poster saved." or why it couldn't be. A failed or cancelled download changes nothing.

## Not in this job

Handbills, tickets, programs, results editions, other designs, headline choices, PDF, sharing menus and the scrapbook.

## Files

A new file for the drawing, the Show File's code, `page.html`, tests, `smoke.cjs`, and the docs below. If Q2 has moved the Show File, work in its new file.

## You decide

The canvas layout, type sizes, where the button sits and its loading state.

## Ask

Anything that needs a new library, a saved field or more than 25 KB on the page.

## Done when

- Checks open the Show File, download both designs and read the PNG back. They confirm its size, that it isn't blank, and that the result of a finished show isn't in the name or the text drawn.
- Unit tests cover long names, one announced bout, a full bill, a vacant title, an attraction and an older reconstructed card.
- The report includes both posters at 1200 px wide, made in Chromium and WebKit, beside the page's own version. Playwright's WebKit is close enough. Say so if it won't run.
- The button answers a 44 × 44 tap at 320 px, works by keyboard and returns focus.
- `pnpm check` and the whole browser suite pass. The report gives the page size before and after.
- I414 is in `docs/DECISIONS.md`, and Review 37's status says what shipped and what remains.

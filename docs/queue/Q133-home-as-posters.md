# Q133 · Your card, as the town sees it

**Lane** Build · **Branch** `queue/q133-home-as-posters` · **Version** 405 · **Decision** I539 · **Browser checks** 2140–2149

## Why

The owner, on Home with the card set and not yet run: *"Shouldn't we be using in universe artifacts like posters, announcements, etc. here?"* The game already prints a wall poster, a handbill, a ticket and a program for every big show, and hides them in the Show File. The new Home is drawn and approved as drawn ([backlog 232](../BACKLOG.md), D258).

## Read first

- [`design/feuds-and-posters/`](../../design/feuds-and-posters/README.md), **Home**. Open it through a small web server, look at both weeks and all levels, turn the notes over, and press the window cards. Build it as drawn.
- Backlog 232 in full.
- In `packages/web/src/main.ts`: `finishedCard` and `billRead` (today's page and its figures), `posterSheet`, `handbillSheet`, `deluxeSheet`, `programSheet`, `billOfWeek`, `openShow`. `src/ui/Home.tsx` and `src/ui/frame.css` (the `fc-` styles). `src/bill.ts`.

## What to build

1. **A big show:** the wall poster, large, with the main event's faces in one ink, the names, the hall, the date and the price, and the rest of the card in order beneath. Under it, the advertisement from the paper.
2. **A road week:** a large window card in the poster's place, and one for each town in that town's own card stock, with its hall and date. Pressing one opens the town's page and moves it to the large place.
3. **Your notes,** on yellow legal paper: the winner ringed, the finish and the minutes, how good it should be, heat now and after, Drawing Power, the house and the gate. *Saturday* and *On the road* turn them over. Pressing a match opens it on the Card tab.
4. **December** keeps the Classic's own bill.
5. **In the same style, when they apply:** a title match called as one across the poster, a telegram from a visiting star, and the *Change of bill* slip when a match changes after the poster is up.

**The one rule that matters: print never says who wins.** No result, rating, heat, Drawing Power or expected house appears on anything a town could read. They belong on the notes.

**Keep** *Approve & run* as the one main button, *Change the card* and *Undo*. The Card tab is where a card is changed; this is where you look at it before you run it.

**Every line rests on a fact.** In the drawing the pencil remarks, the short line under the semi-main and the advertisement's words are illustrations. In the game each comes from the card, the feud or the hall. The booker's and the paper's [voices](../writing/VOICES.md) say how. List every line the page can say in the report.

**Levels.** Champion's notes keep who wins, the finish, the minutes and what each town likes, and lose every estimate.

Start from `origin/release-next`.

## Room

Under **12 KB** on `packages/web/dist/site/index.html`, and less if the old finished card's styles go. No new pictures: the faces are the game's own portraits, turned to one ink with CSS, and the sheets are the ones the Show File prints.

## Files

`packages/web/src/main.ts` (`finishedCard` and what it calls), a new file in `src/screens/`, `src/ui/Home.tsx`, `src/ui/frame.css`, `page.html`, tests, `packages/web/test-browser/smoke.cjs`, `docs/DECISIONS.md`, `docs/BACKLOG.md`.

Leave Home before the card is set, the Card tab, the Feuds tab, the Inbox, the farewell and the broadcast desk alone. Version 408 changes the empty hall on Home's big panel; you'll meet it when you merge.

## You decide

How the pieces stack between 700 and 940 pixels, the order on a phone (the drawing shows one), and the words, inside the voices.

## Ask

Anything that has to differ from the drawing. Build the rest, and put a picture of the difference in the report.

## Done when

- A script reads the finished card of twenty weeks across five careers (big weeks, road weeks, a title match, a visitor, a December): every name, hall, date and price on the print is the card's, and no print holds a result or a forecast. A test keeps it that way.
- Each figure on the notes equals the one the old page showed for the same week.
- It fits at 320 × 568, 390 × 844, 640 × 360, 700, 820, 1,100 and 1,656 × 930, in both themes and at the Largest text. No name is cut or broken in the middle. The poster is readable, not a thumbnail.
- *Approve & run* can be reached without scrolling at 1,656 × 930 and on a phone.
- Every older check that reads the finished card is found with a search of `smoke.cjs` for `fc-` and its words, and updated. New checks 2140–2149 fail on the build you started from. `pnpm check` and the browser suite pass, and the report gives the page's size before and after.
- I539 and backlog 232 say what's built. Pictures at 1,656 × 930 dark, 1,100 light and 390 × 844, for a big week, a road week and Champion, go in `design/posters-on-home/`, beside the approved drawing.

This one isn't in the owner's standing go-ahead: they'll see the pictures before it ships.

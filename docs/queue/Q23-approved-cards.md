# Q23 · The approved cards as printed bills

**Lane** Build · **Branch** `queue/q23-approved-cards` · **Version** 294 · **Decision** I427 · **Browser checks** 960–969

## Why

Once the week's cards are approved, the Card tab shrinks to one receipt line, a sentence and a button on an empty page. The owner: "I'm not sure what we want here, but I know this definitely doesn't look finished." The owner then approved [this sketch](../../design/approved-cards/approved-cards.html) ([wide](../../design/approved-cards/two-bills.webp), [phone](../../design/approved-cards/phone.webp)).

## What to build

Replace what `cardsOffStep()` draws.

- **Two bills, side by side:** the road card and the big Saturday, on the game's poster paper and stamped Approved. They stack on a phone, road first. A week without a Saturday card has one bill, centred, no wider than one of the two.
- **On each bill, in this order:**
  1. *When and where.* The road bill names its nights and towns, from the week's real loop. Saturday has its date, hall and bell.
  2. *The main event.* Both faces, both names, the title or stipulation if there is one, then who wins, how and how long.
  3. *The rest of the card,* in running order, a line each: the two names, who wins and how, the minutes.
  4. *The foot.* Total minutes and the ticket price.
- **Everything else on the card shows too:** promos and who speaks, a visiting attraction, and a match that ends a feud. They get a line or a word, never a new box.
- **Under each bill:** whose card it is, in a sentence, using what the receipt knows now ("You booked the main event. The booker did the rest."). Then **Change the road card** or **Change Saturday**. Saturday also has **See the poster**, which opens the wall poster it already has.
- **Change opens on that card.** It reopens the cards step as today, with both cards exactly as approved, and lands on the one that was pressed. The other card's matches, locks and minutes don't move. The player approves again as they do now.
- **The Classic and other special nights** keep their own name on Saturday's bill.
- **What each level shows** is what the receipt and the running order show today on that level. Nothing new is given away, on Hard above all.

The sketch's undercards, results and prices are made up. Its layout, order and wording are what was approved.

## Read first

- `cardsOffStep`, `changeAnswer`, `receipt` and `officeOffStep` (the Office's Approved report, this page's sibling) in `packages/web/src/main.ts`. If Q2 has moved some of it, follow it.
- `bill.ts` for halls, bells and dates; `posterSheet` and the `.sf-*` rules for the paper and its inks; `finish-words.ts` and `running-order.ts` for the words
- D121 (the working-desk look) and D181 (what a button commits) in `docs/DECISIONS.md`

## Files

`packages/web/src/`, `page.html`, its tests, `smoke.cjs` and the docs below. The engine isn't touched. Reuse the faces and the poster's styles. Add no pictures.

## You decide

Sizes, how a long name wraps, and the wording for promos and attractions.

## Ask

If opening on one card would change anything on the other.

## Done when

- A check approves both cards, reads every match, winner, finish and time off the bills and compares them with the cards that were submitted.
- A check presses Change Saturday, sees Saturday's card, changes one match, approves, and finds the road card byte for byte as it was. Then the same the other way round.
- Checks cover a week with one card, a title match, a draw, a promo, and the Classic's week.
- At 320 and 390 px nothing scrolls sideways and the buttons are at least 44 px tall. Pictures at 320, 390 and 1280 px are in the report.
- `pnpm check` and the whole browser suite pass.
- I427 is in `docs/DECISIONS.md`, and backlog 137 is closed.

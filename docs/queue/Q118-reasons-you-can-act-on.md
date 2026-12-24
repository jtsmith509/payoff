# Q118 · Reasons you can act on

**Lane** Build · **Branch** `queue/q118-reasons-you-can-act-on` · **Version** 358 · **Decision** I491 · **Browser checks** 1610–1619

## Why

[Q116](reports/Q116.md) played the next release for 36 weeks. The new paper changed the next booking or price in eight of them. In the others the reason was true but hard to use: it didn't say what it was compared with, or its button opened a page that didn't show the thing. This job finishes those ([backlog 169](../BACKLOG.md)). Q116's two serious problems are already fixed in Version 357.

## What to build

1. **Say what a price is compared with.** At Lone Pine one line said 46 more paid and another said 367, down from 430. The first compares this week's show at two prices. The second compares two visits. Put both prices and the money in the first line, for example: "At $1 instead of $1.25, this show sold 46 extra tickets and took $34.25 less." When the button opens the hall and the price can't be changed there yet, say when it can.
2. **Mark the night.** A timing reason opens the wrestlers' record on five nights with the best match on top. Mark the night the reason is about and put its stars and minutes beside the estimate.
3. **Say the minutes.** "Those minutes" becomes the number. **Set minutes** opens the right match with last week's minutes shown beside the box, along with the ideal the page already gives. Leave the box for the player to fill in.
4. **Name the match.** When the reason is about roles or feuds, name the pairing behind most of it and open that match in the week's results. Two opposite reasons must never open the same page without saying which part to read.
5. **Champion.** Put the hall's capacity and the night's profit or loss beside the paid figure. Both are already public. Don't use green for a night that lost money. Champion still withholds the explanation.
6. **The cage.** A steel cage match keeps its cage in the paper's picture and the Courier tile on Home. The show already draws one.

## Files

`packages/web/src/screens/paper.ts`, `paperPicks` and `paperAction` for the reasons and their buttons, `week-money.ts` for the price line, `screens/bout-steps.ts` for the minutes, and the talent file's record. The figures come from `report.forecast.causes`.

Start from `origin/release-next`. It has to include Version 357, which changes which match the paper pictures.

## You decide

The exact words, inside the house style. How the night is marked. What counts as "most of" a reason, as long as the page never names a match that moved the figure the other way.

## Leave alone

The size of any effect, which reasons come first, the forecast and the save format. The words about a pairing being fresh or wearing thin belong to [Q96](Q96-when-a-pairing-wears-thin.md).

## Ask

Anything that needs a new figure in the save.

## Done when

- A test for each item fails on `origin/release-next` first.
- Over 20 careers of 26 weeks at each difficulty, every price line's two prices, tickets and dollars agree with the forecast's own figures.
- Every button on the paper opens a page that shows the night or the pairing its reason names.
- Pictures at 320, 390 and 1280 px for each item, with Standard and Largest type.
- Thirty-five weeks in four territories give identical worlds before and after.
- `pnpm check` and the browser suite pass on GitHub. I491 is in `docs/DECISIONS.md`.

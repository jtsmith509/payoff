# Q106 · A finished card worth looking at

**Lane** Build · **Branch** `queue/q106-the-finished-card` · **Version** 347 · **Decision** I480 · **Browser checks** 1500–1509

**Follows Q105.** Take it once [Q105](Q105-book-the-bout.md)'s report says ready, or its row has left the table.

## Why

The owner, with a whole card set and not yet run: "We just show two photos and a bit of info. We need to get people excited about the card, about the circuit, about the matchups, about the impact the matches will have on the feuds and the wrestlers, etc." They approved [the sketch](../../design/week-in-pictures/week-in-pictures.html), page 2 ([still](../../design/week-in-pictures/finished-card.webp)). It's [backlog 159](../BACKLOG.md). [The design](../superpowers/specs/2026-12-24-week-in-pictures-design.md) says what's settled. Read *2. The finished card* and *The three levels*.

## What to build

1. **The page,** in place of Home's big panel in the states `locked`, `mine` and `booker`. The main event uses Q105's still with `lockup`.
2. **What's riding on it:** the first three that apply, in the design's order. Every line comes from something the game already works out: `forecastPower`, the pair's heat forecast, `optionMark`, `bookingWarnings`, the plans and the title.
3. **The other matches,** opener last, each a button that opens it on the card.
4. **The towns** in the order of the trip. The line on what the card gives a town comes from `suiting`, `boutReaction` and `underClock`, and shows only when `tasteKnown` says so. The crowd comes from the road's forecast, and a town without one says "Your first visit".
5. **A big Saturday** opens on that show, with a switch to the road card. The Classic keeps its own colours.
6. **Everything else on Home stays:** *Approve & Run* as the only main button, *Change the card*, *Take it back*, *Undo*, the plan stop, the receipt, the booker's report, other business, and the tiles that don't repeat what the page now shows.

Start from Q105's branch if it isn't on `origin/release-next` yet.

## Files

`packages/web/src/ui/Home.tsx`, `packages/web/src/ui/frame.css`, `packages/web/src/hub/model.ts`, `packages/web/src/hub/facts.ts`, `packages/web/src/main.ts`, `packages/web/src/page.html`, their tests, `packages/web/test-browser/smoke.cjs`, `docs/DECISIONS.md`, `docs/BACKLOG.md`.

## You decide

The words, in the booker's voice where the booker is speaking. Which tiles would repeat the page. How the two cards switch.

## Ask

A forecast the game doesn't make today. A second main button.

## Done when

- Pictures of six cards at 390 and 1280 px: an ordinary week 1, week 20 with known towns, a title match, a feud's payoff on a big Saturday, a card where someone may refuse to lose, and the Classic. Each on Veteran, and the first two on Jobber and Champion.
- Every figure on the page matches the one on the bout's own page. A test compares them.
- Champion shows no rating, heat, Star Power change or taste anywhere on the page.
- `pnpm check` and the browser suite pass. I480 is in `docs/DECISIONS.md`. The report gives the page's size.

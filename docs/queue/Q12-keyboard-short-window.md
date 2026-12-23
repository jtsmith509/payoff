# Q12 · Keyboard play in a short window

**Lane** Build · **Branch** `queue/q12-keyboard-short` · **Version** 287 · **Decision** I420 · **Browser checks** 890–899

## Why

A player with a small laptop window, or a phone on its side with a keyboard, can tab to a button that's hidden behind a bar. [Backlog 61](../BACKLOG.md#61-playing-by-keyboard-in-a-short-window-raised-2026-12-06-d190) has the list, agreed in D190. Half of it is built.

## Read first

- Backlog 61, and D190, D191, I263 and I382 in `docs/DECISIONS.md`
- Q4's notes on items 29 and 61 in [its report](reports/Q4.md)

## What to build

Work through the list in item 61 in its order. First check each part on today's game, because some may already be fixed.

1. **Focus is never covered.** At 640 × 360, tab through the Office, the Cards, the main event call, the results and the Books, forwards and back. Every focused control must be in view, clear of the top bar and the action bar.
2. **Play ahead in a short window:** one scrolling area, with the button that confirms it in view.
3. **A way past the card:** a "Jump to card actions" link by the heading. It appears on focus and moves focus to the action bar.
4. **The Roster at 390 px:** tabbing to a wrestler's pay never hides whose pay it is.

Keep how the talent file and pay envelope work: they focus their titles, and Escape goes back to the button that opened them.

## Not in this job

Text size, table spacing and a saved theme (item 29). Those need the owner's design first.

## Files

`packages/web/src/page.html`, `main.ts` (or wherever Q2 moved these parts), their tests, `smoke.cjs` and the docs below.

## You decide

How each control is brought into view, and the exact wording of the link if it doesn't fit.

## Ask

Anything that changes how a screen looks to a player who isn't using the keyboard, beyond a few pixels.

## Done when

- One browser check tabs through each of those screens at 640 × 360 and fails if any focused control is covered. It fails on the old code, or the report says the part was already fixed.
- `pnpm check` and the whole browser suite pass.
- I420 is in `docs/DECISIONS.md`, and item 61's status is up to date.

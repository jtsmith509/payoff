# Q110 · Repair the phone

**Lane** Build · **Branch** `queue/q110-repair-the-phone` · **Version** 350 · **Decision** I483 · **Browser checks** 1530–1539

## Why

The owner, on the iPhone layout: "The buttons and text are still a little confusing, and haven't adapted perfectly." We walked 53 views at the size Safari leaves on an iPhone (393 × 659) and wrote up [what we found](../PHONE-REVIEW.md). The owner approved this first release on 2026-12-24: the three broken things, the boxes that make Safari zoom, and the small buttons.

## What to build

**1. Three broken things.** All three are in the live game.

- **The Card tab.** Open a bout's row and the Winner, Finish and Minutes boxes sit on top of each other ([picture](../../design/phone-review/overlap.jpg)). `page.html`, inside `@container lineup (max-width: 840px)`, gives `.bout .c-win`, `.c-fin` and `.c-min` grid areas that beat `.bout-fields > * { grid-area: auto; }`, so all three land in one cell. The rule follows the panel's width, not the phone's, so check a tablet and a narrow computer window too.
- **The bell.** The Inbox mark covers the word HOME in the bottom bar ([picture](../../design/phone-review/bell.jpg)). See `nav.bottombar .tab .mark` in `ui/frame.css`.
- **More.** The sheet runs up under the top bar and its first row is cut off ([picture](../../design/phone-review/more.jpg)). Its height has to stop at the top bar, and what doesn't fit scrolls inside it. See `.more .sheet-body`.

**2. No zooming.** Safari on an iPhone zooms the page when you tap a box whose text is under 16 px, and it stays zoomed. On a phone or a touch screen, every text box, number box and list you choose from is at least 16 px, at every text size the player can pick. We found 15: the seed, the bout's minutes, the number of bouts, the Card tab's winner, finish and minutes, and the search and sort boxes on Roster, Feuds, Start a feud and Free agents, with the ending and the storyline in the feud form. Write it as a rule for all boxes, not as a list of these.

**3. Room for a thumb.** On a phone or a touch screen these are at least 44 px tall and wide, and no two overlap.

| Where | Now |
|---|---|
| Wrestlers' names on the Roster (14 on screen) and in Start a feud (54) | 18 px, 35 when they wrap |
| The two names of a feud on Feuds | 35 px |
| Start a feud's form: storyline, ending, the booker's call | 32 px |
| *Start this feud*, *Take it over* | 34 px |
| *Cancel*, *Close*, *Drop* | 28 px |
| Inbox: *Carry on*, *Play The First Champion* | 32 and 34 px |
| *Reopen the office*, *Playtests*, *The Records*, the circuit's name | 18 to 29 px |

Give the target the room, not the page. A name can keep its size and take the space around it, so the lists don't grow much longer.

Start from `origin/release-next`.

## Files

`packages/web/src/page.html`, `packages/web/src/ui/frame.css`, `packages/web/src/screens/`, `packages/web/src/main.ts` where a name needs a wrapper, their tests, `packages/web/test-browser/smoke.cjs`, `docs/DECISIONS.md`, `docs/BACKLOG.md`.

Q106 and Q108 also change `frame.css` and `page.html`. Keep your rules together so they join easily, and merge `origin/release-next` before you finish.

## You decide

Where the bell goes. How a name gets its room. Whether a box grows or only its text does.

## Leave alone

Tags that look like buttons, the names of the steps, the order of a screen and the words in the bars. They're the next two releases, [backlog 163 and 164](../BACKLOG.md). Computer screens look the same as today, except where the Card tab's boxes overlap there too.

## Ask

Anything that removes a control or changes what one does. Turning off pinch to zoom is never the answer.

## Done when

- One browser check walks the screens and measures **every** box and button it finds, so the next small one fails too. The report lists each exception and why. A link inside a sentence is a fair one.
- It runs at 320 × 568, 393 × 659 and 667 × 375, with touch, at the standard and the largest text size.
- In the Card tab the three boxes never overlap at 320, 393, 768 and 1024 px. On every tab of the bottom bar the bell and the word don't touch. More's first row shows whole under the top bar.
- Each new check fails on `origin/release-next` before your change. The report says so.
- Nothing scrolls sideways that doesn't today. The report gives the length of Roster, Feuds and Start a feud before and after. None grows by more than a tenth.
- Pictures before and after of the three broken things, Roster, Start a feud with its form open, and the Inbox, at 393 × 659.
- `pnpm check` and the browser suite pass on GitHub. I483 is in `docs/DECISIONS.md`. The report gives the page's size.

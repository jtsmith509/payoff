# Q105 · Book the bout face to face

**Lane** Build · **Branch** `queue/q105-book-the-bout` · **Version** 346 · **Decision** I479 · **Browser checks** 1490–1499

## Why

The owner, on the page that sets a match's winner and finish: "It's still a text screen/spreadsheet/table." They approved [the sketch](../../design/week-in-pictures/week-in-pictures.html), page 1 ([still](../../design/week-in-pictures/book-the-bout.webp), [phone](../../design/week-in-pictures/phone.webp)). It's [backlog 158](../BACKLOG.md). [The design](../superpowers/specs/2026-12-24-week-in-pictures-design.md) says what's settled. Read *The pictures*, *1. Book the bout* and *The three levels*.

## What to build

1. **The shared still.** A new module, `packages/web/src/ring-still.ts`. Give it two wrestlers, which one is on top, and an ending or `lockup`. It returns an element of fixed shape that fills itself in when its files arrive. The design's table says which drawing each ending uses. It keeps to the four picture rules there. Finished stills are kept, so going back to a winner redraws nothing. Q106 and Q108 will use it, so give it its own tests.
2. **The page,** as the sketch shows it, for both *Call the finish* and the card builder. The work is in `boutSteps` and the header above it.
3. **Keep all of this,** wherever it now fits best: refusal risk, the story's marks and billing, the falls score, special matches and what they cost, a closed choice's reason and the link that opens it, the feud's payoff question, the last finish between the two, styles that fit, the vacant belt's note, the warning over the card's time, *Other* minutes, *Consider for TV*, the two booker's ideas, the first-week guide, and a wrestler's Talent File from their picture.
4. **Keep every id** the browser suite presses (`winner-…`, `finish-…`, `stip-…`, `minutes-…`, `step-…`), and today's focus order: winner, ending, kind, length, lock.

Start from `origin/release-next`.

## Files

`packages/web/src/ring-still.ts` (new), `packages/web/src/screens/bout-steps.ts`, `packages/web/src/main.ts`, `packages/web/src/finish-load.ts`, `packages/web/src/flash-plan.ts`, `packages/web/src/page.html`, their tests, `packages/web/test-browser/smoke.cjs`, `docs/DECISIONS.md`, `docs/BACKLOG.md`.

## You decide

Spacing, sizes and how the running order folds. The sentence that says the plan in words. Which pictures to fetch ahead, as long as a player who never opens a match downloads none.

## Ask

Removing anything in item 3. Any change to a forecast or a rule. A new picture.

## Done when

- Pressing each face and each ending redraws the right wrestlers for ten pairs: two men, two women, a giant and a light man, one mask, two masks, and five of your choosing. Put a contact sheet in the report.
- A press answers within 100 ms with the processor slowed four times, first visit, pictures still loading.
- With every picture blocked, the page still books a card from start to finish.
- Pictures at 320, 390, 768 and 1280 px, on all three levels, beside the old page.
- The report gives the page's size before and after, and the kilobytes a week of booking downloads.
- `pnpm check` and the browser suite pass. I479 is in `docs/DECISIONS.md`.

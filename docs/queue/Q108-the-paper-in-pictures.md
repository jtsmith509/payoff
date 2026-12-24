# Q108 · The paper in pictures

**Lane** Build · **Branch** `queue/q108-the-paper-in-pictures` · **Version** 349 · **Decision** I482 · **Browser checks** 1520–1529

**Follows Q105 and Q107.** Take it once both reports say ready, or their rows have left the table.

## Why

The owner, on the Courier after a week: "No graphics, no visuals, nothing to engage the player." And: "It also needs to be more practical, about what worked, what didn't, and why, so its actionable." They approved [the sketch](../../design/week-in-pictures/week-in-pictures.html), page 3 ([still](../../design/week-in-pictures/paper.webp)). It's [backlog 130](../BACKLOG.md). [The design](../superpowers/specs/2026-12-24-week-in-pictures-design.md) says what's settled. Read *3. The paper* and *The three levels*.

## What to build

1. **The front page.** The photograph is Q105's still of the ending as it happened, substitutes and broken finishes included. The headline, the story and the names' rule stay exactly as they are. The week's money appears once.
2. **What worked, what didn't,** at most three each, from Q107's causes. Each has a picture, the fact, the reason and one button that lands on the right control. A cause that led either list in the last two weeks rests, whatever the pair or town, and the next one takes its place. Use the function Q107 is adding for this ([its answer](https://github.com/jtsmith509/payoff/blob/queue/q107-why-it-went-that-way/docs/queue/reports/Q107.md), 2026-12-24). Without the rest, feud heat led 13 weeks running in one career. A heat line names the feud.
3. **The matches** as photo results, main event first. Pressing one opens its record.
4. **Around the circuit.** Each hall coloured in as far as it filled, with the figures in words too. Pressing one opens the night.
5. **Who's moving,** from Q107's Star Power figures.
6. **Keep all of this,** below or on the thing it's about: *Your calls*, records, ringside, titles, the visiting star, bids, who left and returned, towns that turned Hot or Cold, plans kept and missed, Channel 6, feuds ended, cancellations, the papers that came in, the Show File, the played-ahead recap, the night-by-night report and the week's numbers.
7. **Older weeks** open in the new layout with what they saved. Without causes, they keep today's advice.

Start from `origin/release-next` once it holds Q105 and Q107. Until then, start from Q105's branch and merge Q107's.

## Files

`packages/web/src/main.ts` (move the paper into `packages/web/src/screens/paper.ts` as you go), `packages/web/src/recap-notes.ts`, `packages/web/src/results-copy.ts`, `packages/web/src/report.ts`, `packages/web/src/page.html`, their tests, `packages/web/test-browser/smoke.cjs`, `docs/DECISIONS.md`, `docs/BACKLOG.md`.

## You decide

The fact and reason lines: plain, short, no lesson at the end ([VOICES.md](../writing/VOICES.md)). The stamps' words. What folds on a phone.

## Ask

Removing anything in item 6. Any change to the Courier's stories.

## Done when

- The study's 12 weeks, replayed, at 390 and 1280 px beside the old page. The report lists the line the page chose for each week and the biggest cause it had.
- Pictures of a broken finish, a substitute, a draw, a big Saturday, a week with a cancelled show, and an old save.
- Every button lands on the control it names. A browser check presses each kind.
- Champion gives no reasons and no heat.
- `pnpm check` and the browser suite pass. I482 is in `docs/DECISIONS.md`. The report gives the page's size and main.ts's length.

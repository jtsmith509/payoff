# Q11 · The booker says one thing at a time

**Lane** Build · **Branch** `queue/q11-one-booker` · **Version** 286 · **Decision** I419 · **Browser checks** 880–889

## Why

Two playtests of Version 278, on different territories, found the same fault. On Hard, the booker's badge names one winner and the sentence under it names the other. One tester followed the sentence, and the paper then said the crowd had wanted the other ending. The player can't trust the advice, and on Hard the advice is all they have.

## Read first

- [Q5's report](reports/Q5.md), problems 1 to 6, and [the second playtest](reports/play-278.md), problems 1 to 3, with their pictures
- `boutSteps` in `packages/web/src/main.ts`, from `markWinner` to `finWhy`, and `ideasOf` below it
- `packages/web/src/ideas.ts` and `packages/web/src/recap-notes.ts`

## The cause of the first two

On the call, the badges read the card the booker proposed (`callMain`). The sentences `winWhy` and `finWhy` read the first entry of `ideasOf(pair)`, which is worked out afresh for the bare pair and never sees the proposed card. The finish he chose for the whole card, such as a draw, isn't among those ideas at all.

## What to build

1. **One recommendation.** The winner badge, the finish badge, both sentences and the booker's quote all describe the booking he marked.
   - When one of his ideas matches it, use that idea's reason. When none does, say why he marked it. A draw needs a reason for keeping them level.
   - When his choice goes against how the feud was sold, he says so and names the cost: the crowd was promised the other ending.
   - When the badge says **your plan**, the sentence backs the plan or says plainly that he'd do something else.
   - Check the ideas box ("Stan's pick") against the badges on all three levels.
2. **Names keep their capitals.** "put "steady" sam calder over" comes from lower-casing the whole heading.
3. **A practice review isn't a missed one.** Channel 6's halfway review can come before any broadcast counts. The Play ahead row, Goals and the Books must agree that it's an early look with no effect on renewal. `StationReview.counted` tells you which kind it is.
4. **The target in the last counting week.** A broadcast that wins the renewal still reads "under the 20.50 it wants". In the deciding week, compare it with what the show needed that night.
5. **"Worth a bigger spot on the card"** appears for a pair that just headlined and ended their feud. Leave it out when the pair was in the main event or the feud ended that week.
6. **Two plans, same words.** The final paper lists the December plan twice, once ✗ and once ✓. Give each the week it was made and the week it was dropped or kept.
7. **The right name on the letter.** Memos are always signed "S.", and the belt letter is always "Stan's". Use the booker's own name and initial. Then search the page's text for "Stan" and fix any other line shown when somebody else is the booker.

## Files

`packages/web/src/main.ts` (or wherever Q2 moved these parts), `ideas.ts`, `recap-notes.ts`, `call-lead.ts`, `desk-letters.ts`, `belt-proposal.ts`, `broadcast-copy.ts`, their tests, `smoke.cjs` and the docs below. The engine isn't touched. Results must not change for any seed.

## You decide

The wording, and where the reason for a marked booking comes from.

## Ask

If the honest fix would change what the booker proposes, rather than what he says about it.

## Done when

- A test takes at least 200 booker's cards over several territories, on all three levels, and finds no badge and sentence that disagree. It fails on the old code. Give the old rate in the report.
- Browser checks replay both reported cases: Channel 6 on territory 2, Hard, weeks 1 and 8, and territory 13, Hard, weeks 1, 6 and 8.
- `pnpm check` and the whole browser suite pass.
- The report has pictures at 320, 390 and 1280 px.
- I419 is in `docs/DECISIONS.md`, and backlog 78 and 91 say what was fixed.

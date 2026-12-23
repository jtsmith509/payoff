# Q53 · A memo from the bookkeeper

**Lane** Build · **Branch** `queue/q53-bookkeepers-memo` · **Version** 315 · **Decision** I448 · **Browser checks** 1180–1189

## Why

[The office's paper](../PAPER-PLAN.md#slice-2-the-offices-memo) (D179, [backlog 53](../BACKLOG.md)) plans one typed memo from the promotion's bookkeeper, sent only when something needs a look. The owner has answered who writes it and how often it may come. [Q46](../MEMO-REPORT.md) has now measured when it should.

## What to do

1. **When.** At most one memo a week, about one night:
   - first, a night whose gate didn't cover its payoffs and rent. The biggest shortfall wins;
   - otherwise, a hall under a third full on the third poor visit in a row or later. The emptiest wins.

   Use the report's definition of a poor visit and its tie-breaks.
2. **Don't nag.** He skips a town he wrote about last week, unless tonight's shortfall is bigger. Run the study's script again with this rule and aim for 10 to 20 memos a year in ordinary careers.
3. **What it says.** A subject, one underlined figure, and two or three short lines: what happened, how it compares with the town's last visits, and what he'd look at. Facts only, each one true of that night. For example:

   > LONE PINE — 156 PAID / 600 SEATS
   > Third thin house there in a row. The hall costs the same either way. I'd look at the price or the main event before we go back.

4. **Who.** One named bookkeeper for each promotion, on the letterhead, who signs with initials. If the page already gives the bookkeeper a name, use it.
5. **Where.** Under the week's results, attached to that town's night, folded like the other papers, with a link to that town in **Circuit Returns**. It's kept in the Books with that week.

## Files

`packages/web/src/` (the results page, the Books, the paper components and `papers.css`), `page.html`, tests and `smoke.cjs`. The rule goes in a small file of its own with its own tests. No engine changes: the ledger already holds each night's gate, payoffs and rent. If the save must keep anything, old saves start without memos.

## You decide

The wording and the drawing of the memo, within the paper plan's rules. Write at least six versions of each kind so a season doesn't repeat itself.

## Ask

Nothing.

## Done when

- Tests cover both reasons, the order between them, the ties, the skipped week and a week with no memo. Each failed first.
- The report gives the new count of memos a year beside Q46's.
- The memo reads well at 320, 390 and 1280 px, with the three pictures in the report.
- The page grows by 12 KB at most.
- `pnpm check` and the browser suite pass. I448 is in `docs/DECISIONS.md`. The paper plan and backlog 53 are up to date.

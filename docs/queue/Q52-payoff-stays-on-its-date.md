# Q52 · A payoff stays on its date

**Lane** Build · **Branch** `queue/q52-payoff-stays-on-its-date` · **Version** 314 · **Decision** I447 · **Browser checks** 1170–1179

## Why

The [Version 313 playtest](reports/play-313.md) found two things that would cost a player trust. The player pressed **Book it as scripted**, the call said the December plan was on track, and the feud was about to end in November. The warning that followed asked for the winner and finish already on the card. In another career, a save from September said the Classic was over.

## What to do

1. **Follow the plan's date.** When a plan ends a feud on a later date, **Book it as scripted** and the call keep the feud going until that date. The winner, the finish and the time come from the script as today.
2. **Never say "on track" about a card that breaks the plan.** The call's three lines (the plan, its mark, and who ends the feud) agree with what locking will do.
3. **The warning names what's wrong.** If a card would end the feud early, say so and give both dates: "This ends it on Nov. 22. The plan pays it off on Dec. 20." The button beside it is **Keep it going**. A warning about the wrong winner or finish keeps its own words and button.
4. **A save says what finished.** "Classic finished" shows only when a Classic was the last show. Name the September show for Channel 6 and find the true ending for every other storyline. Use one source for Load Game's list and for **Where you left it**.
5. **Two small ones.**
   - In the roster's Opening, Current and Change table, every number shows one decimal, so the columns line up ("55.0" under "54.8").
   - In WebKit, start a game at 390 px, open the Circuit, resize to 320 × 568 and open a hall. The Home road behind it is 364 px wide. Make it fit.

## Files

`packages/web/src/` (start with `plans.ts`, `opening.ts`, `save.ts` near `'Classic finished'`, and the call in `main.ts`), `page.html`, tests and `smoke.cjs`. No engine changes.

## You decide

The words, in the booker's voice, and where the fix belongs.

## Ask

If a plan can't be kept without changing an engine rule.

## Done when

- A test plays the playtest's week 47 from a saved position: script picked, card locked, feud alive after the show, no warning. It failed first.
- A second test ends the feud early on purpose and gets the dated warning.
- Every storyline's finished save reads correctly in Load Game, with a browser check on Channel 6.
- `pnpm check` and the browser suite pass, and I447 is in `docs/DECISIONS.md`.

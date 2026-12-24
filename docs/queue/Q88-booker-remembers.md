# Q88 · The booker and the paper remember

**Lane** Build · **Branch** `queue/q88-booker-remembers` · **Version** 334 · **Decision** I467 · **Browser checks** 1370–1379

## Why

New careers already make a settled feud cost something when it comes back too soon (I260, I261). The words don't say so. The booker passes over a settled pair in silence, the paper treats their return as new, and a changed main event can hide behind a smaller reason. These are the last wording pieces of [backlog 59](../BACKLOG.md), 52 and 57.

## What to build

Look at the current game first. If a part is already there, say so in the report with the version that built it, and leave it alone.

1. **A settled pair, in the booker's words.** When he passes over one, or brings one back, one line says which and why: what settled it, how long ago, and what reopened it (a turn, a title, a disputed result). Use the saved record, never a guess.
2. **The paper names what reopened it.** When a settled pair returns for a reason, the headline or first line says the reason. No reason, no claim.
3. **The booker's line names the change it made.** `styleNote` picks one reason by priority, so a changed main event or speaker can go unmentioned. Put each reason beside the choice it touched.
4. **Credit the owner's main event.** If the owner put the match on top, the results never call it the booker's.
5. **A payoff that slips gets a line.** "Settle Keller and Phantom on Saturday" when a planned payoff misses its date, with the next date it could happen.

Write to [the approved voices](../writing/VOICES.md). Two sentences at most for each. Three wordings at least for each kind, chosen so none repeats within eight weeks.

Start from `origin/release-next`.

## Files

`packages/web/src/booker-lines.ts`, `packages/web/src/booker-main.ts`, `packages/web/src/courier.ts`, `packages/web/src/report.ts`, `packages/web/src/plan-status.ts`, `packages/engine/src/ai/style.ts`, `packages/engine/src/rel/settled.ts`, their tests, `packages/web/test-browser/smoke.cjs`, `docs/DECISIONS.md`, `docs/BACKLOG.md`.

## You decide

Which of two true reasons comes first, and where a line goes when the space is taken.

## Ask

Any change to which pairs he picks. This job changes words only.

## Done when

- A test plays eight weeks in four territories and finds no line that contradicts the saved record, and no repeat.
- World hashes match the starting build.
- `pnpm check` and the browser suite pass. I467 is in `docs/DECISIONS.md`, and the backlog item says what's built.

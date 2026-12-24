# Q96 · When a pairing wears thin

**Lane** Build · **Branch** `queue/q96-when-a-pairing-wears-thin` · **Version** 342 · **Decision** I475 · **Browser checks** 1450–1459

## Why

A repeat warning tells the player to stop and leaves out the history behind it. It can also give wrong advice: a dirty win and a disqualification count as the same kind of escape. The owner accepted Review 19 in [backlog 117](../BACKLOG.md).

## What to build

Look at the current game first. If a part is already there, say so in the report with the version that built it, and leave it alone.

Read Review 19 in full. Build points 1 to 4 and point 6, on today's rules:

1. **The pair's history where the match is chosen:** the last meeting, their dates and results over a stated period, repeated finishes, and a link to the full record.
2. **Which towns.** For each town on this week's road, what its crowd last saw from the pair and whether tonight repeats it. The strongest warning first, the rest a press away.
3. **Finish advice that's right.** Preview only legal choices, and redo the affected towns after every edit.
4. **What each cost is.** A local repeat, a settled feud and a feud losing steam are three different things. Say which one, how long it lasts and what clears it. Read the active rules for every figure.
5. **A pairing that's merely familiar gets no warning.**
6. **Say what's fresh and what's worn.** [Q116](reports/Q116.md) found one line in the list of matches that called a pairing "Fresh now" and also "Met three or more weeks running · −12%". The feud was fresh, and the match in that town was worn out. Name both, so the two never read as one claim.

Hide matchups with warnings and Show all keep working, including getting back when every choice is hidden.

Start from `origin/release-next`.

## Files

`packages/web/src/matchup-warnings.ts`, `packages/web/src/repeat-words.ts`, `packages/web/src/match-wall.ts`, `packages/web/src/screens/matchups.ts`, `packages/web/src/finish-words.ts`, `packages/engine/src/rel/settled.ts`, their tests, `packages/web/test-browser/smoke.cjs`, `docs/DECISIONS.md`, `docs/BACKLOG.md`.

## You decide

How much history fits on the wall of matchups before it needs a press.

## Ask

Any change to the rules or to what the booker picks.

## Done when

- For forty saved weeks, the advice on screen matches what the engine then does.
- The page has about 150 KB left under its 3 MiB limit. Keep this under 10 KB and report the figure.
- `pnpm check` and the browser suite pass. I475 is in `docs/DECISIONS.md`, and the backlog item says what's built.

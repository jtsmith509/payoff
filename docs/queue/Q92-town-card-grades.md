# Q92 · The town's card

**Lane** Build · **Branch** `queue/q92-town-card-grades` · **Version** 338 · **Decision** I471 · **Browser checks** 1410–1419

## Why

[Backlog 65](../BACKLOG.md) settled a rule: quantities get numbers, judgments get letters. The venue sheet still has only the numbers. The approved line is "600 seats · Atmosphere A · Local appetite B+".

## What to build

Look at the current game first. If a part is already there, say so in the report with the version that built it, and leave it alone.

1. **Local appetite** on each venue sheet, as a letter: how keen this town is on the promotion today, from the town facts the office may see. Give the date it was judged and which way it's going.
2. **Atmosphere** only if something true stands behind it. If no saved fact describes the room itself, leave it out and say so in the report. Don't make one up.
3. **The same letters on Jobber,** with the range beside them, where a raw score still shows today.
4. **Never give away a town's taste.** Tastes are found out by running shows there (always known on Jobber, after four shows on Veteran, never on Champion). The new letter must not move when only the hidden taste differs. Prove it with paired worlds.

Start from `origin/release-next`.

## Files

`packages/web/src/towns.ts`, `packages/web/src/town-tastes.ts`, `packages/web/src/potential.ts`, `packages/web/src/range-bar.ts`, the venue sheet in `packages/web/src/main.ts`, their tests, `packages/web/test-browser/smoke.cjs`, `docs/DECISIONS.md`, `docs/BACKLOG.md`.

## You decide

The bands for the letter, written down with an example town in each.

## Ask

Star Power or money compared across eras. Both wait.

## Done when

- Paired worlds that differ only in tastes show the same letters until the player has earned the difference.
- The sheet reads at 320 px with nothing cut off.
- `pnpm check` and the browser suite pass. I471 is in `docs/DECISIONS.md`, and the backlog item says what's built.

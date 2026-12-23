# Q32 · Six small fixes from the next-ten playtest

**Lane** Build · **Branch** `queue/q32-playtest-fixes` · **Version** 299 · **Decision** I432 · **Browser checks** 1010–1019

## Why

[Q27](reports/Q27.md) played three careers on the ten versions waiting to ship. Nothing was broken. These are the rough edges, all of them words.

## What to build

1. **One length warning, not two.** On a phone the builder prints "That puts 92 minutes in the ring…" twice, one under the other. Keep the one beside the button it disables.
2. **Neighbors don't share a childhood.** Two people next to each other on the draft list opened their files with the same sentence. When a pool's life stories are dealt, no two neighbors in the default order share an opening sentence, and no opening sentence appears twice until every one that fits has been used.
3. **The trial is over.** Channel 6's interview-only choice says "$200 net pilot cost" all through the paid deal's weeks. Say "pilot" during the pilot and "$200 net cost" after it. Q27 saw the same word in a promotion's Office and in the Play ahead offer in week 12; check those too.
4. **The payoff line reads as a sentence.** "The payoff is Baron Wilhelm von Richterhof wins clean at the blowoff" joins two sentences. So does "the payoff is A clean finish at the blowoff, either way: the argument settled." Rewrite the join for every premise, not just these.
5. **A single Saturday isn't "a night".** "They drew 4,000 a night" was printed for a week with one show. Use "4,000 on Saturday" there.
6. **The same story twice in a season.** "One blind official in {Town}" ran in weeks 2 and 22 of one career. The survey says the shortest gap is eight weeks. Measure how often a reader meets the same opening line twice in one season, and prefer an unused story whenever one fits.

## Read first

Q27's report and its three pictures. `premise.ts` and the line in `main.ts` that begins `Sold as`. `packages/web/src/road-stories.ts` and how the Courier picks a story.

## Files

`packages/web/src`, its tests, `smoke.cjs` and the docs below. No engine changes.

## You decide

The wording, in the house voice: short, plain, true to 1952.

## Ask

If fixing 2 would change the life story of anyone already in a saved career.

## Done when

- Each fix has a test that failed first.
- For 2 and 6, the report gives the counts before and after over the same 60 pools and 20 seasons that Q17 used.
- `pnpm check` and the whole browser suite pass.
- I432 is in `docs/DECISIONS.md`.

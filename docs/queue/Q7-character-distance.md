# Q7 · How different are two wrestlers?

**Lane** Study · **Branch** `queue/q7-character-distance` · No version number

## Why

The owner wants a generator that makes an endless supply of distinct wrestlers who feel true to life and are new to the player ([backlog 125](../BACKLOG.md#125-a-wrestler-generator-for-endless-distinct-characters-raised-2026-12-22)). Its first open question is how to measure "distinct". Without a measure, nobody can say whether today's wrestlers repeat or whether a new generator is better.

## What to do

1. **List what makes a wrestler today:** name, ring name, side, division, build, age, hometown, ring style, grades, background, biography and portrait. For each, say where it comes from, how many values it can take, and which ones a player sees first. Start in `packages/engine/src/gen/`, `packages/web/src/biography.ts` and `packages/web/src/portraits.ts`.
2. **Propose a distance** between two wrestlers, from 0 (the same person to a player) to 1. Weigh what a player notices, not what the code stores. Explain it in one paragraph and one worked example.
3. **Test it against judgment.** Choose 40 pairs across the range. Read each pair's file as a player would and label it "same person", "similar" or "different" before you calculate the distance. Report how well the two agree, and show the worst misses.
4. **Measure today's generator.** Over 200 careers of eight seasons:
   - how many wrestlers a player meets
   - how many have a near-twin in the same career
   - how many have a near-twin in the player's previous three careers
   - which trait repeats first
5. **Find the cheapest gain.** Which one or two traits, given more written material, would do most for variety? Estimate how much writing that means.

Treat the men's and women's divisions separately and compare them.

## Files

A harness in `packages/cli/src/` with tests, `docs/CHARACTER-DISTANCE-REPORT.md`, and data in `design/character-distance/`. Don't change the generator, names, biographies or portraits.

## You decide

The measure, its weights and the pairs.

## Ask

Nothing. End the report with up to five questions for the owner about the generator itself, each with your recommended answer. They'll shape its design.

## Done when

- The report opens with the answer in five lines and gives a target the new generator should meet.
- One command reproduces it, in under 15 minutes. Say how long it took.
- `pnpm check` passes.

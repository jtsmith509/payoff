# Q99 · Room in the first year

**Lane** Test · **Branch** `queue/q99-first-year-room` · **Version** none · **Decision** none

## Why

A player who prices sensibly fills 80.2% of the seats in year one. The target is 40–80%, so there's no room left to grow into. That was measured on Version 278, before the living market and the broadcast offers. [backlog 28](../BACKLOG.md) asks for a starting world that leaves headroom.

## What to do

1. **Measure it again** on today's game: 100 territories, owner prices, year one, both modes. Give the average, the spread, and the share of nights that sell out, by town.
2. **Try three starting worlds** that change nothing after week 1: lower starting popularity, lower starting prestige, a younger opening roster. Two sizes of each.
3. **For each, report** year-one seats filled, profit, closures, year-three seats filled, and the win rate of each written story it touches.
4. **Recommend one, or leave it.** Say what the player would notice.

Leave the finish factors alone (O106). Put the switches behind harness options and keep the engine work on the branch.

## You decide

The sizes, after a small trial. How to pair the seeds.

## Ask

Nothing. The owner decides from the report.

## Done when

- The answer comes first in the report, in plain words, with paired figures and their spread.
- `pnpm check:docs` passes. Shipped behavior hasn't changed: world hashes match main.

# The scripts behind the first stories

These fill and check [the first stories](../../docs/writing/STORIES.md). They aren't part of the game.

| File | What it does |
|---|---|
| `careers.ts` | Plays promotions and saves the public facts: matches, houses, titles, comings and goings |
| `memory.mjs` | Walks a career week by week and works out what there is to write about |
| `stories.mjs` | The stories, and which one leads the paper each week |
| `verify.py` | Recounts the scores, streaks and records from the saved results, without using `memory.mjs` |
| `mkdoc.mjs` | Writes `STORIES.md` |
| `feud-trial-sealed.txt` | One entry in the [blind trial](../../docs/writing/FEUD-TRIAL-BRIEF.md), packed so nobody reads it by accident. It was finished before the brief went out |

To run them, from the top of the project:

```bash
cp design/stories/careers.ts packages/cli/src/zz-careers.ts
for n in 1 11 21 31; do pnpm exec tsx packages/cli/src/zz-careers.ts $n $((n + 9)) 52 design/stories/c-$n.json; done
rm packages/cli/src/zz-careers.ts
node design/stories/stories.mjs 3
python3 design/stories/verify.py
node design/stories/stories.mjs count
node design/stories/stories.mjs run 34 1 13
node design/stories/mkdoc.mjs docs/writing/STORIES.md
```

`stories.mjs 3` prints three examples of each story. `run 34 1 13` prints one promotion's paper, week by week.

The `c-*.json` and `told.json` files are left out of the project because they're large and quick to make again.

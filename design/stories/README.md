# The scripts behind the first stories

These fill and check [the first stories](../../docs/writing/STORIES.md). They aren't part of the game.

| File | What it does |
|---|---|
| `careers.ts` | Plays promotions and saves the public facts: matches, houses, titles, comings and goings |
| `memory.mjs` | Walks a career week by week and works out what there is to write about |
| `stories.mjs` | The stories, and which one leads the paper each week |
| `verify.py` | Recounts the scores, streaks and records from the saved results, without using `memory.mjs` |
| `mkdoc.mjs` | Writes `STORIES.md` |
| `rest.mjs`, `rest-intro.txt` | Pick a real week for each of the next 84 stories and write [the brief](../../docs/writing/REST-BRIEF.md) |
| `rest.json` | The weeks it picked, for checking what comes back |
| `feud-trial-sealed.txt`, `feud-trial-sealed-2.txt` | The two entries in the [blind trial](../../docs/writing/FEUD-TRIAL-RESULT.md) as they were packed before the owner read them |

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
node design/stories/rest.mjs docs/writing/REST-BRIEF.md
```

`stories.mjs 3` prints three examples of each story. `run 34 1 13` prints one promotion's paper, week by week.

The `c-*.json` and `told.json` files are left out of the project because they're large and quick to make again.

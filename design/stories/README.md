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
| `belts.ts` | Plays promotions that have a championship and a weekly television program |
| `belts.mjs`, `belts-intro.txt` | Pick a real week for each of 35 stories on the belt and television and write [the brief](../../docs/writing/BELTS-BRIEF.md) |
| `belts.json` | The weeks it picked, for checking what comes back |
| `check.py` | Checks what comes back: every name and number against its week, the length, and anything left out of brackets |
| `paper.ts` | Plays careers with the game's own rules and prints every story the paper could truthfully have run each week, beside the week's results |
| `recount.py` | Recounts every one of those stories from the results alone, and stops if a fact is wrong or a story ran twice in a year |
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
python3 design/stories/check.py EDITED.txt design/stories/rest.json
cp design/stories/belts.ts packages/cli/src/zz-belts.ts
for n in 1 11 21 31; do pnpm exec tsx packages/cli/src/zz-belts.ts $n $((n + 9)) 52 design/stories/b-$n.json; done
rm packages/cli/src/zz-belts.ts
node design/stories/belts.mjs docs/writing/BELTS-BRIEF.md
```

To check the stories as the game now tells them:

```bash
cp design/stories/paper.ts packages/cli/src/zz-paper.ts
for n in 1 11 21 31; do pnpm exec tsx packages/cli/src/zz-paper.ts promotion $n $((n + 9)) 104 design/stories/c-paper-$n.json & done; wait
pnpm exec tsx packages/cli/src/zz-paper.ts road 1 20 12 design/stories/c-paper-road.json
rm packages/cli/src/zz-paper.ts
python3 design/stories/recount.py design/stories/c-paper-*.json
```

`stories.mjs 3` prints three examples of each story. `run 34 1 13` prints one promotion's paper, week by week.

The `c-*.json`, `b-*.json` and `told.json` files are left out of the project because they're large and quick to make again.

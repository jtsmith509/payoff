# What a loss does to Drawing Power: the trial

The study behind [backlog 208](../../docs/BACKLOG.md), from 25 December 2026. **Nothing here runs in the game.** [Q135](../../docs/queue/Q135-what-a-loss-does.md) builds it properly.

| File | What it is |
|---|---|
| [trial.diff](trial.diff) | The rule as I tried it, with the four numbers read from the environment. A sketch for measuring, not code to keep. It was cut against Version 375. |
| [study.ts](study.ts) | Plays careers from week one with the full rules and writes down both sides of every match. Goes in `packages/cli/src/`. |
| [read.py](read.py) | Counts the results: who goes up, by finish, by place on the card, by how much bigger the winner was. |

**The rule.** For the loser of a match with a winner:

- `close` runs from 0 to 1 with how well the loser worked, and counts only when the engine already calls it a good loss.
- **What rubs off:** the match's rate × 2 × (winner's power − loser's power, if that's above zero) × `close`.
- **The fall:** the match's rate × 3 × the finish's own factor × (loser's power − winner's power, if that's above zero), halved after a good loss.
- The loser's change is what it was, less the fall, plus the rub.
- The small chance that the crowd turns on him is a quarter as likely after a good loss and twice as likely after losing an upset.

**What it gave** over 24 careers of 104 weeks: 66.9% of losers go up (63.2% after a clean loss), and the page shows a plus for 58.9%. Average roster power after two years is 496, against 499 today. Cash is $115,015, against $122,824.

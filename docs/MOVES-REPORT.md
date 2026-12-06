# sim moves: signature moves (D196 step 2)

Seeds 1–25 (25); engine 0.49.0; MOVE_POP 0.08, MOVE_LEARN 0.04, MOVE_TOWN 0.12, MOVE_SPOIL 0.08, MOVE_PAYOFF 0.15; a finish at reliability 0.7 and recognition 0.5, catching on at 0.25; a veteran at 1000 career matches. Matched seeds: both arms start from the same world, and the booker books every card on his routine calls.

`pnpm sim moves --seeds 1-25` (packages/cli/src/moves-harness.ts). A deciding fall is a clean win by the man who hit his move; a payoff, a blowoff won that way. A bout is matched when the same two men met on the same night in both arms.

## Road to December (week 40 to the Classic)

| Move rules | Bouts | Mean stars | 4★ bouts | Sellouts | Median cash | Won |
|---|---:|---:|---:|---:|---:|---:|
| off | 8270 | 2.352 | 224 | 266 | $150,582 | 10/25 |
| on | 8270 | 2.374 | 240 | 267 | $150,676 | 15/25 |

Under the rules:

| Bouts with a try | Tries | Hit | Deciding falls | Blowoffs won with a move | Towns caught on | Towns came to know | Top move's share of deciding falls (median run) | Top man's share (median run) |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 57% | 5662 | 67% | 3235 | 99 | 61 | 9 | 33% | 25% |

Matched bouts: the same pairing on the same night in both arms, by what the move did with the rules. Mean stars.

| With the rules | Bouts | Without the rules | With them | Difference |
|---|---:|---:|---:|---:|
| hit | 3523 | 2.02 | 2.08 | +0.056 |
| tried and missed | 1198 | 1.89 | 1.87 | −0.021 |
| no try | 3549 | 2.84 | 2.84 | +0.001 |

Veterans at the end: reliability 0.90, towns knowing his move 5.0.

Developing men (under 1000 career matches when the rules first saw them, and worked in the run): 64, by experience then. Medians; towns are those knowing the move (in the territory).

| Career matches then | Men | Reliability then | at 8 weeks | Towns then | at 8 weeks | at 26 weeks | A town came to know it | Weeks to the first |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| none | 30 | 0.30 | 0.50 | 0 | 0 | — | 0% | — |
| 1–249 | 30 | 0.41 | 0.79 | 0 | 0 | — | 7% | 12 |
| 500–999 | 4 | 0.84 | 0.89 | 5 | 5 | — | 25% | 1 |

## The stock world, one year

| Move rules | Bouts | Mean stars | 4★ bouts | Sellouts | Median cash |
|---|---:|---:|---:|---:|---:|
| off | 36805 | 2.288 | 805 | 1451 | $146,760 |
| on | 36792 | 2.321 | 769 | 1451 | $149,230 |

Under the rules:

| Bouts with a try | Tries | Hit | Deciding falls | Blowoffs won with a move | Towns caught on | Towns came to know | Top move's share of deciding falls (median run) | Top man's share (median run) |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 58% | 22884 | 78% | 16783 | 466 | 121 | 84 | 30% | 21% |

Matched bouts: the same pairing on the same night in both arms, by what the move did with the rules. Mean stars.

| With the rules | Bouts | Without the rules | With them | Difference |
|---|---:|---:|---:|---:|
| hit | 16524 | 2.01 | 2.06 | +0.055 |
| tried and missed | 3884 | 1.92 | 1.89 | −0.030 |
| no try | 14860 | 2.73 | 2.74 | +0.008 |

Veterans at the end: reliability 0.97, towns knowing his move 5.0.

Developing men (under 1000 career matches when the rules first saw them, and worked in the run): 48, by experience then. Medians; towns are those knowing the move (in the territory).

| Career matches then | Men | Reliability then | at 8 weeks | Towns then | at 8 weeks | at 26 weeks | A town came to know it | Weeks to the first |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| none | 12 | 0.30 | 0.38 | 0 | 0 | 0 | 33% | 22 |
| 1–249 | 22 | 0.40 | 0.82 | 0 | 0 | 5 | 55% | 15 |
| 500–999 | 14 | 0.80 | 0.85 | 5 | 5 | 5 | 36% | 2 |


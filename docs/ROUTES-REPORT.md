# sim routes: the planner's old layout against the booker's routes (D182)

Seeds 1–25 (25); engine 0.43.0. Matched seeds: each arm starts from the same world.

`pnpm sim routes --seeds 1-25` (packages/cli/src/routes-harness.ts). Arms:
- **booker:** the AI booker alone.
- **old:** every program laid out the old planner's way, then booked by the script. The bigger draw wins dirty every build week, then the other wins clean at the first legal big show.
- **routes:** every program laid out along the booker's route (D182).

A program's "same beat" is the same winner with the same kind of finish in consecutive meetings.

## Road to December (week 40 to the Classic)

| Arm | Programs | Longest same beat (mean) | Programs with 3+ the same | Different beats per week | Blowoffs | Weeks to blowoff | 4★ bouts | Sellouts | Folds | Won | 4★ blowoff | House | Cash | Viable headliners |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| booker | 121 | 2.10 | 22 | 0.53 | 67 | 8.2 | 224 | 266 | 0 | 10/25 | 11/25 | 24/25 | 24/25 | 3.1 |
| old | 121 | 4.61 | 99 | 0.40 | 69 | 8.1 | 217 | 259 | 0 | 10/25 | 11/25 | 24/25 | 24/25 | 3.1 |
| routes | 121 | 1.36 | 1 | 0.59 | 66 | 8.3 | 222 | 258 | 0 | 10/25 | 11/25 | 24/25 | 24/25 | 3.1 |

Routes laid out (routes arm): escape 170, trade 13, hold 102.
Premises the booker opened (booker arm): Cut Him Down to Size 2, Last Word 2, The Old Guard 0; 0 picked differently from the first fit by the D182 tiebreak.

## The stock world, one year

| Arm | Programs | Longest same beat (mean) | Programs with 3+ the same | Different beats per week | Blowoffs | Weeks to blowoff | 4★ bouts | Sellouts | Folds |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| booker | 851 | 2.44 | 185 | 0.46 | 560 | 7.6 | 805 | 1451 | 0 |
| old | 855 | 4.59 | 778 | 0.38 | 563 | 7.7 | 712 | 1409 | 0 |
| routes | 871 | 1.35 | 5 | 0.57 | 568 | 7.7 | 744 | 1460 | 0 |

Routes laid out (routes arm): escape 593, trade 79, hold 427.
Premises the booker opened (booker arm): Cut Him Down to Size 21, Last Word 25, The Old Guard 5; 0 picked differently from the first fit by the D182 tiebreak.


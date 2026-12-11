# sim feuds: declared or grown (D209)

Seeds 1–40 (40); engine 0.63.0 with the feud rules at commit 990441d. Each seed is a new sandbox year (a new game's rules: Harbor City's style, the premise, town, style-fit and settled rules, the hall, admission and finishes rules; the office's draft), the booker booking every card, played under today's rule (any pair that meets runs a program) and under the feud rules at each line of the sweep. R0 is the growth line out of reach (`--grow 99`): only the feuds the booker declares.

`pnpm sim feuds --seeds 1-40` (packages/cli/src/feuds-harness.ts).

**The line: `FEUD_GROW_HEAT` = 1.2.** Two good matches grow a feud for a median pair. The spec asked for about three, and for the rate to win if the two disagree: three matches (1.25, 1.3) start 24.4 and 23.0 feuds a year, under the band's floor of 25.1; 1.2 starts 25.9, inside it. 1.1 is inside it too (29.4, the closest to the target), but there a single match grows a feud, which is today's rule again.

## The target

Under today's rule every pair that meets is a program: 65.8 starts a year, 42.1 that ran two weeks or more. Neither is the booker's choice. His step 1 keeps the hottest running programs up to PROGRAMS_MAX (3) and starts new ones to PROGRAMS_MIN (2); counted from his hook, 39.5 pairs a year entered that set and **29.5 stayed a second week**. Those are his programs, and the target: total feud starts (declared plus grown) within ±15%, 25.1–33.9 a year.

| Line | Matches to grow | Starts | Declared | Grown | Running/wk | Blowoffs | Heat at blowoff | Lapsed | Faded | Dropped | Left | In band |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1.1 | 1 | 29.4 | 5.3 | 24.1 | 3.6 | 20.9 | 5.81 | 0.0 | 0.0 | 1.3 | 4.0 | yes |
| 1.2 | 2 | 25.9 | 6.9 | 19.0 | 2.9 | 19.2 | 6.04 | 0.0 | 0.0 | 0.7 | 3.7 | yes |
| 1.25 | 3 | 24.4 | 8.1 | 16.3 | 2.8 | 17.8 | 6.13 | 0.0 | 0.0 | 0.5 | 3.5 | no |
| 1.3 | 3 | 23.0 | 9.4 | 13.6 | 2.5 | 16.9 | 6.22 | 0.0 | 0.0 | 0.4 | 3.6 | no |
| 1.35 | 4 | 22.0 | 11.0 | 11.0 | 2.4 | 16.1 | 6.22 | 0.0 | 0.0 | 0.3 | 3.3 | no |
| 1.4 | 4 | 21.4 | 12.0 | 9.3 | 2.3 | 15.7 | 6.27 | 0.0 | 0.0 | 0.2 | 3.3 | no |
| 1.5 | 5 | 19.9 | 13.9 | 6.0 | 2.1 | 14.3 | 6.27 | 0.0 | 0.0 | 0.3 | 3.3 | no |
| 1.6 | 7 | 19.1 | 14.7 | 4.5 | 2.0 | 13.7 | 6.25 | 0.0 | 0.0 | 0.2 | 3.1 | no |
| 1.7 | 8 | 18.6 | 15.9 | 2.7 | 1.9 | 13.1 | 6.24 | 0.0 | 0.0 | 0.2 | 3.2 | no |
| 1.8 | 10 | 18.4 | 16.4 | 2.0 | 1.9 | 13.0 | 6.25 | 0.0 | 0.0 | 0.1 | 3.2 | no |
| 1.9 | 11 | 18.1 | 16.8 | 1.4 | 1.8 | 12.8 | 6.24 | 0.0 | 0.0 | 0.1 | 3.2 | no |
| 2 | 14 | 17.9 | 16.9 | 1.0 | 1.8 | 12.7 | 6.24 | 0.0 | 0.0 | 0.1 | 3.1 | no |
| 2.2 | 23 | 17.9 | 17.4 | 0.5 | 1.8 | 12.7 | 6.21 | 0.0 | 0.0 | 0.1 | 3.2 | no |
| 2.4 | 53 | 17.8 | 17.6 | 0.2 | 1.8 | 12.6 | 6.22 | 0.0 | 0.0 | 0.1 | 3.2 | no |
| R0 (off) | — | 17.8 | 17.8 | 0.0 | 1.8 | 12.4 | 6.21 | 0.0 | 0.0 | 0.1 | 3.2 | no |

Matches to grow: a new game's median pair (seed 1's median base and exponent, its booker's Long-Term Planning and announcer's Framing), one 3★ clean match a week, no program, until a week crosses the line from below (53: not in a year).

## Reading it

- **Starts.** The declared feuds are the booker's own (he declares a program he starts and books it the same week); the grown ones fill in as the line comes down. At 1.2 a year has 6.9 declared and 19.0 grown, 2.9 running in a week against today's 4.8 programs.
- **Blowoffs.** 19.2 a year at 1.2 against 24.0 under today's rule, each paying off hotter (an exponent of 6.04 going in, against 5.49): fewer, longer feuds.
- **Ends.** No feud lapsed or faded in any run: the booker books what he declares, and a grown feud he keeps is worked. A feud ends at a blowoff, at a drop (0.7 a year: his own past MAX_RUN), or when a wrestler leaves (3.7).

## Found on the way

The sweep's low lines made the booker's cards refused twice, both fixed with a test before the line was picked (commit 990441d):

- A feud whose partner was out that week (injured, away) wasn't among the booker's pairs, so he declared its other wrestler into a second feud. The booker's view now carries everyone in a running feud (`feuding`).
- He dropped a stale feud and declared one of its wrestlers into a new one the same week; the tick's check still counted the dropped feud. A feud dropped on the same cards now frees its wrestlers.

## The storylines under the rules (Task 5)

A new game starts under the feud rules from 0.64.0. Each storyline's harness ran `--feuds off` and `--feuds on` (the hall, admission and finishes rules either way, no moves) on the seeds and the strategy its last retune used (docs/FINISHES-REPORT.md); a goal whose win rate moved more than a seed or two took a `withFeuds` bar that restores it (`barsOf`, packages/engine/src/play/scenario.ts).

| Storyline | Seeds | Anchor | Off | On, today's bars | Bar under the rules | On, at it |
|---|---|---|---:|---:|---|---:|
| Road to December | 1–100 | the office, 4★ blowoff and a sellout | 36 | 13 | 3.25★ (4★ before) | 35 |
| The First Champion | 1–40 | `main`, the defense at 3.25★ | 18 | 14 | 3★ (3.25★ before) | 19 |
| Wrestling on Channel 6 | 1–40 | the booker, $9,500 | 11 | 9 | unchanged | 9 |
| The Vacant Belt | 1–40 | `veteran` at $1.75 | 20 | 21 | unchanged | 21 |
| Three Saturdays | 1–25 | `town2`, Millbrook 2,400 | 13 | 14 | unchanged | 14 |
| Television Bids | 1–40 | Easy's `advice` | 36 | 32 | money $26,000 ($28,000 before) | 34 |

Road has no single bar nearer: 3.5★ at a sellout gives 31, 3.5★ at 85% of the house 35 (two bars moved). Channel 6 at $9,000 gives 14. Bids' Classic floor changes nothing (its misses fail another bar too); money and the new market together ($26,000 and 1,200) give 35.

**Seen on the way.** Road loses most: in 26 of 100 runs the office reaches the Classic with no feud built long enough to blow off. Under today's rule a rematch after the November big show starts a program on its own; under the feud rules the booker keeps two feuds running, blows them off at the last big show and declares new ones too late to build (seed 5: declared week 48, four weeks built at the Classic). A player who declares a December feud early doesn't meet it. Channel 6's booker renews less often (45% to 35% of seeds); the Bids' money ending falls most (53% to 43% under `advice`).

**A harness fix the rules needed.** The Three Saturdays harness lists its rules by hand and left the feud rules out, so its first `--feuds on` run was today's rule; it passes them now (`saturdaysStart`, with a test), and the row above is from the rerun.

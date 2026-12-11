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

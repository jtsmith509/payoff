# When the same two meet again · Version 278

A better rematch in Millbrook added 0.41 stars and just six tickets on the next visit.<br>
Cutting it to three minutes cost 0.85 stars and seventeen tickets.<br>
Changing the winner moved the booker's next call in 27 of 40 cases, against three for the better match.<br>
A DQ after a dirty win still counts as the same escape. A week apart clears the rating penalty but the town remembers.<br>
The player sees the result and the next house separately. Put the last visit beside the new call.

| Second meeting | Millbrook stars | Town count · feud exponent · local buzz | Booker repeats / changes call | Third visit paid · gate · night net | Where the difference shows |
|---|---:|---|---|---|---|
| Same winner, dirty, 9 min | 2.54 | 2 · 1.930 · −.0115 | 27 / 0 | 1,436.10 · $2,154.15 · $345.15 | Card says “Met last week · −4%” on Easy, “Met last week” on Hard. Results say “The crowd saw them last week too.” |
| 16 min | 2.95 | 2 · 1.973 · −.0097 | 29 / 3 | +5.75 · +$8.63 · +$5.44 | Card drops the short warning for a suitable pair. Open bout shows minutes and critic. The escape note stays. |
| 3 min | 1.69 | 2 · 1.799 · −.0153 | 27 / 1 | −16.75 · −$25.13 · −$15.64 | Card says “rushed” and gives the preferred length. The next gate has no reference to the short match. |
| Same winner, DQ | 2.54 | 2 · 1.976 · −.0160 | 29 / 4 | −3.35 · −$5.03 · −$3.20 | Finish choice says “minds more”. Results still say “escape twice”. No separate local buzz figure there. |
| Same winner, clean | 2.54 | 1 · 1.943 · −.0070 | 29 / 7 | +6.18 · +$9.26 · +$5.83 | Clean result replaces the escape. The repeat note for the pairing remains. No explicit reset message. |
| Other winner, dirty | 2.54 | 1 · 2.080 · −.0115 | 29 / 27 | +8.53 · +$12.79 · +$8.00 | Your calls names the new winner. Feuds shows the next slot or “not booked”. A fresh call marks the recommended finish. |
| One week off, same escape | 2.81 | 2 · 1.922 · −.0125 | 40 / 27 | +98.38 · +$147.56 · +$90.93 | The main row loses “Met last week”. The warning about Millbrook survives. Different dates make the money comparison noisy. |

Only the return column uses changes from the first row. Numbers are means across the same 40 careers. The two booker counts are out of 40 each. The first counts proposals with this pair on the loop, the second changes of pairing status, winner or finish from the nine-minute control. A changed call can still book the pair. I followed a fixed return card to measure demand even when the booker wanted them apart.

## What matters

All six immediate versions sold the same tickets in each save, averaging 1,337.08 paid and $252.86 net on the second night in Millbrook. The crowd paid before it saw the finish. The next time, even the largest immediate change averaged just 1.2% of the control house. A short match hurt in all 40 cases (7–35 fewer paid). A better one helped in 39, with a range of −1 to +13. Every 16-minute match beat its nine-minute control, 31 beat the actual first meeting (mean 2.63★). All 40 three-minute matches lost to the control.

The town counts a winner plus clean or escape. Dirty and DQ both mean escape. Each of five towns seeing the same escape twice takes 0.03 off the heat exponent, 0.15 altogether. Reversing the winner recovered exactly that much on average. Cleaning up the finish also removes the charge but builds less heat. The DQ actually built more heat than the dirty win while depressing Millbrook's buzz and next house. The exponent drives a multiplier. Easy prints the booker's heat estimate, Hard a direction. Neither shows the exponent as such.

The week off swapped a 0.96 rating factor for 1.10. The rematch itself averaged 1,403 paid and $314.43 net. The return fell in a Saturday week, after a five-bout week without the pair. Even the random draws changed. Return differences ranged from −366 to +610 people. Do not budget for a $91 gain from rest.

## At 390 pixels

I loaded the engine saves with the Office answered and the cards still open, approved each on the page, read the Courier, opened the bout and checked the next visit's books. I ran the first meeting, every variation, the idle week and all seven returns on both Easy and Hard for seeds 7, 10 and 15. The rematch heat exponents and both houses matched the study. A fresh proposal used the same save without the drafted return. These are individual saved weeks, so the test covers the current report and the engine's memory, not browsing an accumulated archive.

- **Moose Malloy and Stan Radford, 7.** The [nine-minute card](../design/second-meeting/easy7-same-card.webp) says “their work suits 15–19 minutes”. On Easy, [giving them 16](../design/second-meeting/easy7-better-results.webp) changed “Heat this week 1.14 → 1.24” to “Heat this week 1.14 → 1.25”. Millbrook's critic went from 2★ to 2.5★ and the next paid went from 1,225 to 1,232. The critic is a noisy estimate of that night's official 2.5★ and 3.25★. [Hard after a DQ](../design/second-meeting/hard7-dq-results.webp) says “Heat rose this week. Port Quinlan has seen Moose Malloy escape twice.” The report names the first town. [After rest](../design/second-meeting/easy7-rest-card.webp), Ralph still says “Millbrook's had enough.”
- **Mad Dog Pike and Roy Easton, 10.** [Open bout](../design/second-meeting/easy10-clean-file.webp) says “Roy Easton beat Mad Dog Pike clean all week. Critic 2.25★ average.” Tuesday alone reads 2★. Millbrook paid 1,462 either way, then 1,433 against 1,426 for another escape. Only the night ledger supplies that comparison, one week at a time.
- **Rex Pike and Red Sutter, 15.** Hard says “Red Sutter beat Rex Pike with a dirty finish all week.” The next call changes from “He'd go dirty” to [“He'd go with a DQ”](../design/second-meeting/hard15-other-proposal.webp). The booker still wants Sutter. Both Easy forecasts give 5,188–6,266 for the loop. The fixed return actually moves from 1,536 to 1,542 in Millbrook.

## Smallest changes, in order

1. Put the previous winner and kind beside the finish buttons. Say that another dirty win **or DQ** by that winner repeats the escape. Keep the pairing penalty separate.
2. Carry the last local result, critic and paid onto the next town row. Show the change in paid after the show. Avoid promising that the finish caused the whole swing.
3. When Feuds reads “not booked”, add the booker's reason if the pair was deliberately split. After a week off, show “Fresh match” beside the surviving finish warning on the card.
4. Let the repeated-escape line expand to name every affected town. The first stop alone can give the impression that only one crowd remembers.

## Reproduce

Run `pnpm exec tsx packages/cli/src/second-meeting.ts` from the root. The summary precedes the individual observations in JSON. The first timed run of the sweep took 7.8 seconds on Node 22.23.5.

Use the first 40 complete seeds from 1 through 119. A complete case needs every proposed and edited week to play without another decision, the declared feud still running, and the intended pair, winner and finish to reach Millbrook. This selects uninterrupted runs. Start a night-rules sandbox, use the opening booker's lineup without promos, declare the main pair, and hold admission at $1.50. Both the first and third matches are nine-minute dirty wins for the original pick. Only the middle meeting varies. The other bouts stay fixed on the loop. The Saturday card, when present, follows the booker. Millbrook stays on Tuesday throughout. Money is for that night after its direct costs, before weekly overhead.

The script, `packages/cli/src/second-meeting.ts`, and its test are on the branch `queue/q13-second-meeting`. Only this report and its evidence are on `main`.

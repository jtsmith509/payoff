# Version 278 · Channel 6 on a second territory

State: ready
Start: 28184d9 (main)
Head: 32d0aea (pictures)

## What changed

The booker's conflicting instructions can lead directly to a disappointed crowd. On territory 13 the text recommended a clean win for Red Kincaid. I followed the text. The paper told me that was the wrong ending for The Sinister Panther's story. A different booker and different cast reproduced the two conflicting calls and the early station review seen in Q5.

Standing Test run on **28184d9**, Wrestling on Channel 6, territory **13**, Hard, **320 × 568** touch. Played through all 38 weeks. Won with a 21.07 renewal average, an $11,000 September gate and $221,902.58 in cash. No game or save changes.

## Decisions I made

I used this standing playthrough to test whether the Hard advice problems travelled to another territory. Motion off. I followed the sentence instead of the badge in week 8 to see what the paper would say. I used the same guest for two interview-only shows to see when the audience mattered. The guest's fame and opponents changed between weeks, so the two broadcasts cannot isolate the effect of an interview.

## Problems, worst first

All steps below use the career and screen above. The week-by-week choices follow the findings.

1. **High · The booker recommends breaking the promise without saying so.** In week 8 open Saturday's main event before choosing. The badge and the Cut Him Down to Size payoff name The Sinister Panther. The explanation says Vic would put Red Kincaid over clean. Close the call and open it again. The same conflict remains. Pick Kincaid clean, run the show and read the clipping. The crowd wanted a different ending. I expected the sentence and the badge to identify the same winner, with the cost of going against the story visible. [The call](../../../design/playtests/278/territory-13-payoff.webp) · [The clipping](../../../design/playtests/278/territory-13-crowd.webp). Related to 78, 91 and 117 Review 29.
2. **High · A draw and a victory are both Vic's call.** In week 1 keep the opening $1.50 price, Review cards and scroll down to the draw in Wilder–Brandt. Its badge says Vic's call, but the line below calls for a clean Brandt win. Reopened after reload. In week 6 Panther–Kincaid gets the same draw badge while the line calls for a dirty win. I expected an explanation of why to keep them level. [Week 1](../../../design/playtests/278/territory-13-draw.webp) · [Week 6](../../../design/playtests/278/territory-13-draw6.webp). Related to 78 and 91.
3. **Medium · Trial results look like a failed station review.** After the interview in week 14, play ahead from 15 to 21. The week 20 row says 18.99 against 20.50, missed. Open Books → Channel 6, then return Home. All seven were trials and the same missed review still appears. The recap should identify a practice average separately from the six that decide renewal. The station did renew in week 26. [Recap](../../../design/playtests/278/territory-13-review.webp) · [Station ledger](../../../design/playtests/278/territory-13-zero.webp). Item 58.

## How it played

**Week 4.** I had turned Sailor Gene Brennan face in week 3. That let me match Brennan with heel Doctor Dawes on top of a six-bout Saturday. I ignored the 15-minute ideal and picked the tired 22-minute option. The critic gave them 0.75★. Wilder and Brandt, whom I had kept together in the second slot, stole the show at 3.5★. The promotion made $664 even with a poor main event. A bad match and a good night for the office made sense together.

**Week 8.** After a DQ, a draw and a stolen win, the crowd came for Panther's payoff. Kincaid won a four-star main event in a sold-out hall. The disappointed clipping was the thing I remembered. It separated good wrestling from giving people the ending they had bought. I would have enjoyed making that trade knowingly.

**Week 26.** I had already seen a Talbot interview draw 11.2 in the trial. Five counting shows averaged 22.52, so the last one needed just 10.41. I left the bout off TV again and let Talbot talk. The audience was 13.8. That was enough to renew even though the weekly report compared it with 20.50. The trial didn't count, but it gave me something to base the gamble on.

The quietest stretch was **weeks 17–20**. The same Kincaid–Brandt broadcast appeared four times in the recap. Its audiences went 18.9, 19.7, 20.3 and 20.2. I couldn't tell what was changing for the viewers. The clearest choice came in week 38. At $2.25 every seat sold would still leave me $500 short. I set $2.75 and needed 3,455. All 4,000 came to see Mullins beat Talbot. The previous closing promo had no extra seats to fill.

## Checks

- `pnpm install --frozen-lockfile` and `pnpm build:web` passed on 28184d9.
- `node ../second.cjs` served the fresh build on loopback and drove Chromium using on-screen choices. I rotated to 568 × 320 and back during the first call. Reloaded mid-call in weeks 1 and 3. Week 3 returned to Choose finish with the winner picked. Exported and imported the week 2 save, loaded the imported slot and continued. No live feedback.
- Weeks 1–4 by hand. Wilder clean, Brandt dirty in the rematch through Feuds, Panther dirty at $3.25 with Brennan's turn, then Brennan clean at $1.75 road and $2.25 Saturday. The high price drew 3,472 on the road, down from 7,028.
- Weeks 5–8 by hand. Kincaid by DQ, a draw, Panther dirty, Kincaid clean. Weeks 9–12 by hand. Radford dirty, Dolan by DQ, a draw, Radford clean in a cage. The booker filled the open bouts.
- Play ahead stopped before the first broadcast. I picked the interview in 14, played ahead to 21 and then 26, picked the interview again and played ahead to 38. I kept the main event off TV and aired Brandt–Kincaid for the finale. Confirmed the three winning marks on the final paper.
- `node ../verify.cjs docs/queue/reports/play-278.md` decoded all six 320 × 568 WebPs in Chromium. Each was under 150,000 bytes. `git diff --check` passed.

## Questions

None.

## Found on the way

The draw mismatch appeared with both two-out-of-three-falls cards and different pairs in the opening six weeks. Include a time-limit draw and a premise-led payoff when checking the advice alongside Q5.

# A draw has no winner in the promo forecasts (engine 0.69.2)

**Problem.** Every `MatchBooking` carries a `plannedWinner`, a draw included (`boutsToMatches` defaults it to
`wrestlers[0]`; the page's finish picker keeps the earlier pick). The sim gives a draw no winner (`match/resolve.ts`,
`winnerId: null`), and the tick's promo rules read that real winner, so a promo after a drawn bout is neither after a win
nor after a loss. Three forecasts read the stored winner instead:

1. `rel/promos.ts` `promoHeatPart`: a heat promo after a draw by the stored loser was forecast with the after-loss term
   (`PROMO_AFTER_LOSS_TERM`). The page's promo row (`main.ts`, the bout row's heat part) and `promoForecast`'s heat use it.
2. `ai/promo-forecast.ts` `promoForecast`: a self push after a draw by the stored winner was forecast with the after-win
   exposure bonus (`PROMO_AFTER_WIN`).
3. `ai/booker.ts` `openingWorth`: the booker read a heat promo after a drawn feud opener by the stored loser as a loser's
   heat promo, so the place after the bout could outweigh the opening spot.

**Fix.** Where the value is used, a bout with `finish === 'draw'` has no winner. Stored data is unchanged.
`promoHeatPart`'s `matches` parameter gains an optional `finish`.

**Tests first.** `promos.test.ts` (a heat promo after a drawn bout gets no after-loss term), `promos-booker.test.ts`
(a self push after a draw the speaker is stored as winning forecasts the same Star Power as after a loss; `openingWorth`
reads nothing after a drawn opener). All three failed on 0.69.1.

**Engine version.** 1 and 2 are read-only forecasts. 3 changes the booker's choice, so the engine goes to 0.69.2, and
0.69.1 joins `COMPATIBLE_ENGINES` with a note.

**Do old saves replay identically?** Yes. A 0.69.1 save loads as it is and is not replayed; it plays on under 0.69.2
from its next week. A replayed log is identical too: on the page every played week's cards are in its answers (the
session stops for a `cards` decision when they are missing, `play/session.ts`), so a replay books the logged cards and
never asks the booker again. Only a new proposal changes, and only in a world with the promo ends (D218) whose opener
is a feud bout booked as a draw, with a match-focused heat promo by the side the draw stored as the loser: the place
after the bout now reads 0 rather than the after-loss heat, so the booker may open the show with that promo. The forecasts
read a world and change none. The calibration world has no promo ends, so its measures cannot change: the rerun harness
(100 seeds × 30 years, 20 fixed-price runs, the `LENGTH_RULE=0` rerun) reproduced every measure, and only the stamp
and the timing line of the report moved.

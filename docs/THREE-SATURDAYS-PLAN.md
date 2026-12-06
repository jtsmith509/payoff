# Three Saturdays: a national star's three dates (plan, D192)

**Status (2026-12-06): step 1 (the engine) built, I266, engine 0.47.0; step 2 (the harness) run and the terms, lift and bars set, I267, engine 0.48.0 (`docs/SATURDAYS-REPORT.md`); step 3 (the page) built, I268; step 4 (the paper and cards) built, I269; step 5 (the acceptance run) passed, I270. Complete.** The designer proposed the scenario; this plan checks it against the game as it stands. The designer answered the four choices that shape the engine with the recommendations; the other two take the recommended default.

**The idea.** A nationally known wrestler's tour has a gap, and his manager offers Harbor City three Saturdays. He fills a hall on his name alone. The player decides what the territory should have when he leaves: more money, a local star, or a second Saturday town. It's the mirror of The Vacant Belt: there the player had a wrestler the public didn't yet care about; here the public already cares about the man just signed.

**Ready when:** each of the three approaches wins on some seeds and loses on others when played sensibly; the decision after the first Saturday changes the outcome; and the ending says, in money, Star Power and a town's house, what his dates left behind.

## The scenario as proposed

- **The opening:** a telegram from the star's manager. "VANE AVAILABLE THREE SATURDAYS STOP GUARANTEE PLUS SHARE OF GATE STOP SEND DATES AND PROPOSED OPPONENTS"
- **Voices at the desk:** Stan wants the debut in Harbor City. The accountant points out that Harbor City was already close to full at the old price. The local champion asks whether Vane comes in as a challenger or as the whole show.
- **Three approaches:**
  - *Cash in on the attraction:* book Vane against names people know, raise Saturday admission, keep the belt with the regulars. The test: does the extra gate cover his guarantee and share when the building has only so many seats?
  - *Make a local star:* put a wrestler you believe in across from Vane, and give the local enough to earn a return match. Asking Vane to put him over on the way out is one route; a strong showing followed by a well-drawn main event of his own counts too.
  - *Build a second Saturday town:* give one date to Millbrook, use Vane to give that crowd a reason to come, then send back a card that sells on its own. The return visit says whether a market was built or one hot night was sold.
- **The deal:** money and dates agreed up front. Later opponents and finishes stay open to negotiation.
- **The decision after the first show:** say Vane sells out Harbor City, but the loudest reaction is for the local standing up to him. Two dates are left: book the rematch while it's hot, take Vane to Millbrook as planned, or ask his manager to change the last finish.
- **The end:** one Saturday after Vane leaves. The player runs that card, then opens the accountant's settlement and the newspaper: what his dates earned after his cut, how the local headliner's standing changed, and what the first house without him paid. Each success (money, a star, a town) gets its own ending.
- **The trading cards:** a Jack Vane guest card for his first appearance. If the local headlines the first show after Vane leaves, the local's next card is issued alongside it.

## What's in the game today

Checked against `81a114f`:
- **The calendar** (`sim/calendar.ts`): a week is five loop nights, Monday to Friday, one per town. The big show is a Saturday in week 4 of each month, always in Harbor City, replacing that week's Monday Harbor City show. December's is the tentpole. **There is no Saturday in Millbrook, and no two Saturdays in a row.** This is the plan's largest engine change.
- **The towns** (`gen/towns.ts`): Harbor City seats 4,000, Millbrook 2,500, Fairview 1,800, Cedar Falls 1,200, Lone Pine 600. Each town keeps its own demand and memory (D185 a town remembers a feud; D188 a settled payoff).
- **The Special Attraction** (`sim/attraction.ts`, I199): an authored record on a wrestler, with a hook, an optional market, an appearance window and a number of dates. While he's advertised, the show's appeal rises by `ATTRACTION_APPEAL` (0.125), about +10% on the house. Outside his window he can't be booked or substituted, and he leaves at the window's end (`tour_ended`). Road's touring giant uses it. **A national star needs a much larger lift**, enough to sell out Millbrook and push Harbor City's demand past its seats.
- **Star Power** (`dev/ratings.ts`): grows with a good performance before a big crowd high on a hot card; a decisive win takes fame from the loser, more in an upset and on a clean finish (`starPowerTransfer`: clean 1, dirty 0.5, DQ 0.2, up to double for an upset, more at a big show). So both of the designer's "local star" routes already work in the engine: a clean upset of Vane moves a lot of Star Power; a strong losing showing earns only the performance gain.
- **Prices:** the Saturday price is set at the Office, with the target's price ladder beside it, so raising admission for his dates needs no new control.
- **Pay:** personal deals with versioned terms (`econ/payroll.ts`, D175). There is no guarantee-plus-percentage deal, and nothing is paid out of a night's gate.
- **Refusals:** a wrestler can refuse a finish, and the desk shows the question (D119). It is the natural model for the manager's answer to a changed finish.
- **Scenarios** (`play/scenario.ts`): Road to December, A Year From Scratch, The Vacant Belt, The First Champion, Wrestling on Channel 6. The Vacant Belt's opening authors a veteran and a prospect on keyed streams and judges on one Saturday's gate and a Star Power bar; this scenario can follow the same pattern.
- **Paper** (`docs/PAPER-PLAN.md`): the payoff check and pay envelope, the Show File's bill, ticket, program and Courier clipping. A yellow telegram is in the plan's list of shapes; "a small HCW trading-card set" is in its list of later pieces. Neither is built.

## What's new

1. **Added Saturdays.** A scenario can schedule a Saturday in a named town on a week without a big show. It replaces that town's loop night that week, as the monthly big show replaces Monday's Harbor City night, and it is a big card (two cards that week: the loop and the Saturday). The monthly calendar is otherwise unchanged.
2. **Vane, a national attraction.** A new man on his own keyed stream: high Star Power (well above the roster's best), a heel or a tweener by the seed, ring and microphone good but not the best in the building, so the critic doesn't do the selling for him. His attraction record carries his three dates and a larger lift than the touring giant's, measured so that he sells out Millbrook and lifts Harbor City's demand past 4,000 at the old price.
3. **The deal: a guarantee plus a share of the gate.** Paid from each Saturday he works, in the night's settlement: the guarantee, then a share of the gate above a line. The telegram's terms are fixed; the player chooses the three dates' towns and sends proposed opponents. One counteroffer: a lower guarantee for a larger share (the manager's choice, shown before agreeing).
4. **The negotiation after each Saturday.** Before each remaining date the player can change Vane's opponent and ask for a finish. The manager agrees to any finish that protects Vane (clean win, dirty win, DQ either way, a draw). A loss is asked for once, for his last date only, and the manager answers by the record: a local who has drawn well against Vane and done well before the crowd is put over for a fee; otherwise the manager refuses and says why, and the player keeps the old finish or changes the match.
5. **The local champion's question.** Asked at the start, answered by the bill: if Vane headlines every date over the champion, the champion says so after the second one (words only in the first build; no loyalty rule).
6. **Judging and three endings,** one Saturday after Vane leaves:
   - *Money:* the office's net from his three dates after his guarantee and share, against the same Saturdays booked without him (the harness's baseline), at or above a bar.
   - *A local star:* the wrestler who headlines the Saturday after he leaves has Star Power at or above a bar, and that house is at or above a bar.
   - *A town:* if one date was in Millbrook, the Saturday after he leaves is in Millbrook and its house is at or above a bar.
   - More than one can be met; the ending names each one met, best first, and a fold or none met is a loss.
7. **Paper:** the telegram (the opening), the accountant's settlement for each of his dates and for the run, a Courier headline, and the trading cards (Vane's guest card for his first appearance; the local's next card if he headlines the final Saturday).

## The order of work

1. **Engine:** added Saturdays, Vane's record, the deal in the settlement, the manager's answers, the judge. An engine version bump; other worlds play byte-for-byte as before.
2. **Harness (`sim saturdays`):** the three approaches played by the AI with fixed choices (cash in at three prices; a local star with and without a requested loss; Millbrook's date at each of the three positions), over 25 seeds. It sets Vane's lift and the three bars so that each approach wins on some seeds, and so that cashing in without raising the price loses money after his cut.
3. **Page:** New Game's entry, the telegram and the deal, the Saturday-by-Saturday negotiation on the desk, the endings.
4. **Paper and art:** the settlement, the Courier, the trading cards.
5. **Acceptance:** a browser check that plays each approach to its ending.

## Choices for the designer (answered 2026-12-06)

1. **The dates.** *Answered: three in a row.* Four Saturdays in a row always cover one month's big-show week; there the scenario's Saturday is that month's show, moved to its town (the designer, 2026-12-06: "Replace that month's show is fine"). three Saturdays in a row (weeks n, n+1, n+2), then the final Saturday at n+3, all added Saturdays, so the run is four or five weeks long. *Alternative:* the next three monthly Saturdays, which needs no calendar change but makes the run three months long and puts every date in Harbor City unless a monthly show is moved.
2. **Where it starts.** *Answered: Harbor City in summer.* the stock Harbor City territory in early summer (week 23), handed over with its champion (a veteran) and an authored prospect (a face newcomer, as The Vacant Belt's), so a player has an obvious local candidate and can still pick another.
3. **How the manager answers a loss.** *Answered: earned, on the last date, for a fee.* only on the last date, only for a local whose first match with Vane drew well, and for a fee. *Alternatives:* never (the local can only earn it with a strong showing), or always for a fee.
4. **The counteroffer.** *Default taken:* one choice of split (higher guarantee or higher share), no haggling.
5. **The belt.** *Answered: no title matches.* Vane doesn't wrestle for it. A title match with a guest needs recognition and protection rules (D145's later "visiting champion").
6. **The trading cards outside this scenario.** *Default taken:* built here first as the guest card and the local's card; a set for the whole roster waits.

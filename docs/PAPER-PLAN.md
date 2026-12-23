# One night from both sides of the curtain (plan, D179)

**Status (2026-12-23) · Slices 1 and 2 built (I248, I448). Slices 3–5 planned.** Five slices, the payoff check first. The designer has answered the three questions at the end.

**The idea.** Show one wrestling night from both sides of the curtain, through the paper each person kept:
- the fan keeps the ticket and circles the winner in the program;
- the booker keeps his penciled card with the finish marked;
- the office keeps the gate settlement and the checks.

Each piece tells the player something different about the same night: **what the office planned, what the crowd was promised, and what actually happened.**

**Why the check comes first.** The payoff check puts the game's name in the player's hands. It makes a line in the Books feel like money somebody earned.

**The period basis.** Two collections document these formats:
- Notre Dame's Jack Pfefer collection has admission tickets, contracts, handbills, publicity portraits, clippings, telegrams and financial records from thousands of bookings;
- the Tacoma Sports Museum has a run of actual 1952 wrestling programs.

The pieces below mix those documented formats with Harbor City's own fictional paperwork.

## What's in the game today

| Piece | Today | Where |
|---|---|---|
| The fan's paper | Each big Saturday has a Show File with these pieces:<br>• the wall poster or the Classic's deluxe bill;<br>• the handbill;<br>• the ticket, torn and numbered with the paid house after the night;<br>• the folded program;<br>• the *Courier* ad;<br>• the Change of Bill slip and the marquee snipe. | D170, D171, I211, I214–I216; `main.ts` Show File |
| The paper's account | The *Courier* clipping of the big Saturday, with its photograph of the bout that delivered. | I178, I202 |
| The office's paper | • The box office tally.<br>• The talent file, letterhead, itinerary and booking sheet (one paper and ink, D161, I222).<br>• Channel 6's letters. | I202, I222, I218 |
| The money, by wrestler and night | Each week's ledger posts these per wrestler:<br>• a `guarantee` every paid week;<br>• a `payoff` for each night worked, with the day and the town.<br>`WeekRecord.pay` sums them. Each `ShowRecord` keeps the night's capacity, attendance, price, gate, concessions, payoff pool, rent and lineup. | `sim/tick.ts` `post`, `splitPayoffs`; `model/types.ts` |
| The booker's calls | The card in running order. For each bout:<br>• the winner, finish and minutes;<br>• who called them (booker or owner);<br>• **Open bout** on the results. | `main.ts` results, `showBout` |

The printed pieces of a big show are done. Missing are the office's side of an **ordinary** week and any paper for the **loop nights**.

## Rules for every piece

- **It opens from a figure already on the page.** Examples: a wrestler's pay, a town's night, a bout row. No new tab or screen. Close it and you're back where you were, as with the talent file.
- **Each kind of paper has a recognizable shape.** A long check, a narrow torn ticket, an upright clipping, a yellow telegram, a folded memo. A player can pick out the check in the Books before reading a word.
- **The small version has one job.** The check shows the amount. The memo shows its underlined figure. The clipping carries its headline. Names, figures and full copy are live text, legible when the piece opens.
- **Each writer has their own hand.**
  - The booker circles names and scratches out finishes.
  - The office underlines a number and says what to check.
  - The paper prints "Logan takes bout on foul."
  - In-world writing never carries star ratings (O88, O97). They stay in the result details.
- **Every fact comes from the save.** No figure is invented for the paper.
- **Variants come after the ordinary version.** A check with a larger payoff, or a poster with a pasted-over opponent, carries character because the player remembers the ordinary one. Souvenirs are kept for things the player did or saw.
- **Difficulty:** money is the owner's own, so the check, slip and memo show exact dollars at every level. Grades and forecasts keep their difficulty rules.
- **Pronouns come from the wrestler's division** (backlog 34).
- **1952 throughout.** A local bank's name, a check number, ruled lines and a signature. No magnetic-ink number strip, which came in later.

## Slice 1: the payoff check and the pay envelope

- **Where:**
  - a wrestler's **Pay/wk** in the Roster;
  - the pay line in his Talent File;
  - each week's payroll in the Books.
  Each opens that wrestler's paper for that week.
- **The check:** a long check drawn on a local bank named with the promotion. It carries:
  - the check number, counting up through the save;
  - the date, the Saturday ending the week;
  - "Pay to the order of" and his legal name;
  - the amount in words and figures;
  - the promotion's name and the owner's signature.
  A counterfoil stays in the office's book.
- **The envelope and slip:**
  - on the envelope, his name and "Harbor Circuit, week ending Oct. 4";
  - inside, **GUARANTEE**, then a **PAYOFF** line for each night he worked (day, town and amount), then **TOTAL**.
  Before economy 1 (the flat retainer), the slip reads **RETAINER** instead of GUARANTEE.
- **What's kept:** these go into his Talent File as keepsakes, beside the clipping that item 36 plans as career history:
  - his first main-event check;
  - the Classic's payoff;
  - the largest check he has had from the office.
- **Data:** the week's ledger already has every line. This slice needs no engine change, provided the page can read past weeks' ledgers from a reloaded save; the detail pass checks that first. If it can't, the save keeps each wrestler's slip per week (a small additive record, with an engine version as usual).
- **Tests:**
  - The slip's lines sum to `WeekRecord.pay[id]` to the cent.
  - The guarantee matches the ledger's guarantee posting.
  - One payoff line appears per night worked.
  - The check number never repeats in a save.
  - A browser check opens the main eventer's week from the Roster.

### What slice 1 built (I248)

- **Where it comes from:** the page records each week's checks as the week commits (`recordPay`, `web/src/paper.ts`), from the week's ledger: the `guarantee` (or `retainer`) and each night's `payoff` posting, with the night's card and main event from its results. A rebuilt save replays through the same path. No engine change: the engine keeps only eight weeks of totals.
- **What the save keeps (`Save.pay`):** the last eight weeks' checks, the next check's number (the first is No. 1001), and each wrestler's keepsakes. An older save starts its book with the next week it plays.
- **Where it opens:**
  - a wrestler's **Pay/wk** in the Roster opens last week's check and envelope in the folder, and closing returns to the figure;
  - his Talent File has a **Pay** section with the latest check and the ones the file keeps;
  - each week's file in the Books lists its **Pay envelopes**.
- **The check:** on green safety paper, drawn on the home town's trust company ("Harbor City Trust Company"), the number in red, dated the Saturday ending the week, to his legal name, in words ("One thousand six hundred seventy-four and 71/100") and figures, a memo line, the signature over the promotion's name.
- **The envelope:** manila, his billed name in pen, "Harbor Circuit, week ending Oct. 4", and the slip: GUARANTEE (RETAINER under the flat retainer), a PAYOFF line for each night with its day, town and whether he worked the main event or the Classic, and TOTAL.
- **Keepsakes:** his first main event on a big night, each Classic's payoff, and the largest check he has had from the office (it moves to a larger one; an old check kept for nothing else leaves the file).

## Slice 2: the office's memo

Built in Version 315 (I448). A typed memo folds under one night's result and stays with that week in the Books. The subject gives the town and one underlined figure. Open it for the comparison, a suggestion and a link to **Circuit returns** for that visit. The same bookkeeper appears on the promotion's letterhead and signs with initials. Each reason has six versions.

1. Set aside last week's town unless its shortfall grew. Take the biggest shortfall of the gate against payoffs plus rent.
2. If no such shortfall remains, take the emptiest hall under one third full on its third consecutive poor visit or later. Either a shortfall or a house under one third full makes a poor visit. Count actual visits, Saturdays included.
3. Break ties by the smaller share of seats filled, then the earlier night. With no qualifying visit, send nothing.

Skipping the repeat town brought the ordinary rate from [15.6 memos per year](MEMO-REPORT.md) to [10.7](queue/reports/Q53.md). All figures come from the ledger.

## Slice 3: the booker's marked-up card

- **What:** behind **Open bout** and on the results' card, the night's card on an index card in the booker's pencil:
  - the two names, with the winner circled;
  - the finish written as CLEAN, DIRTY, DQ or DRAW;
  - the minutes.
  Where the owner overruled him, his finish is scratched out and the owner's written beside it.
- **After the night:** nothing new is written on it. What happened stays in the clipping and the box office, as with the program (D170). The bout's details keep the change in heat and Star Power.

## Slice 4: a ticket for every town

- **What:** the loop nights get the Show File's ticket (I215) on their own stock. For example:
  - a Lone Pine Grange Hall ticket on buff card;
  - a Millbrook ticket on green;
  - the Harbor City Saturday on its own.
  It's torn and numbered with the paid house after the night. It sits in that town's night in the results and the Books.
- **Data:** the venue cards (I222) already hold each building.

## Slice 5: feud clippings in the scrapbook

- **What:** short *Courier* clippings for a feud's turns, with one big headline and a coarse halftone, for example "ROURKE DEMANDS ANOTHER BOUT". The events:
  - a DQ or a dirty finish in a running feud;
  - a blowoff;
  - a title change.
  They're kept in both wrestlers' files. This is item 36's "first title-change clipping, and the clipping kept in the wrestler's file".

## The acceptance packet: the week we played

After one ordinary week and one big Saturday, a player can find:
- the main eventer's check and slip in the Books;
- the bookkeeper's memo on a short gate or a run of poor visits, if one qualified;
- the booker's card for the main event;
- the next morning's clipping.

For the Classic, the advance poster, the torn ticket and the result's clipping sit side by side. The Show File already has them.

## The longer list

The designer's list of a hundred pieces is kept as an inventory, in ten groups:
- wrestler pay;
- the office's desk;
- the booker's desk;
- talent and other territories;
- the hall and box office;
- promoting the card;
- the sports desk;
- Channel 6;
- life on the road;
- what fans keep.

The Show File and Channel 6 have built several. Two have strong period precedents and would read real game state:
- **a mail-in favorite-wrestler ballot** for Channel 6 (a *TV-Radio Life* issue of January 1952 reported one), revealing who viewers ask to see. That's TV recognition and Presence (D178 slice 2) in the audience's hand;
- **a small HCW trading-card set** (Al Haft's "Stars of the Mat", circa 1954, came in a wrapper advertising televised wrestling).

Nothing on the longer list is planned until slices 1–5 are built.

## The designer's answers

1. **How a wrestler is paid on paper:** a weekly check from the office, covering his guarantee and every night of the week. The envelope's slip itemises each night. That's one piece a week per wrestler. A cash envelope each night was declined: five pieces a week.
2. **Who writes the memo:** a named bookkeeper made with the promotion, who signs with initials. An unsigned memo from "the office" and the owner's own note were declined.
3. **When a memo appears:** at most once a week, only when a rule fires; otherwise none. A memo every week and a monthly summary were declined, because the memo should mean something needs a look.

## Order

Slice 1, then 2 and 3, then 4 and 5. Each is a page release unless slice 1's detail pass finds the past ledgers aren't kept. None changes how the game plays.

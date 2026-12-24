# A week in pictures: the bout, the finished card and the paper

**Status:** approved by the owner on 2026-12-24 from [the sketch](../../../design/week-in-pictures/week-in-pictures.html), to be built the way it shows. Backlog 158, 159 and 130. Four queue jobs: [Q105](../../queue/Q105-book-the-bout.md), [Q106](../../queue/Q106-the-finished-card.md), [Q107](../../queue/Q107-why-it-went-that-way.md) and [Q108](../../queue/Q108-the-paper-in-pictures.md). Anything marked *my call* wasn't in the sketch, and the owner can change it.

## Why

Three pages in a row are text. The owner on each, in week 1:

- **Booking a bout:** "This page needs a UI/UX enhancement like the other booking pages. It's still a text screen/spreadsheet/table."
- **The finished card:** "We just selected a whole card, and we just show two photos and a bit of info. We need to get people excited about the card, about the circuit, about the matchups, about the impact the matches will have on the feuds and the wrestlers, etc."
- **The paper:** "Same thing with this page. No graphics, no visuals, nothing to engage the player." And earlier: "It also needs to be more practical, about what worked, what didn't, and why, so its actionable."

## Goals

- **The choice is a picture.** You pick a winner by their face and an ending by looking at it.
- **The same match runs through the week.** The ending you pick on Monday is the photograph in Sunday's paper.
- **The whole card gets a page.** Every match, every town, and what each could change.
- **The paper teaches one thing you can act on.** A fact, a reason the game can stand behind, and a button.
- **Nothing is lost.** Every figure, link and warning on today's three pages still has a place.

## Not in this design

New rules, new forecasts, new pictures or animation. Any change to results. The Courier's writing, which has its own plan ([VOICE-PLAN](../../writing/VOICE-PLAN.md)). The approved bills on the Card tab, which stay as they are.

## The pictures

All of them exist. Nothing new is drawn by hand.

| Where | Picture | How the game draws it |
|---|---|---|
| Clean win | The winner's arm raised, the loser down | `planFinish`, kind `slam`, the result view |
| Stolen win | The referee's back turned | `planFlash`, frame `cheat` |
| Disqualification | The referee pointing | `planFinish`, kind `decisive`, the moment view |
| Draw | The referee between them, arms out | `planFinish`, kind `called_off` |
| The finished card's main event | The two locked up | `planFlash`, frame `lockup` |
| The towns | The four painted halls and the home hall | `bld-*` and `harbor-venue` in `scenes/` |

These load beside the page, so the page's own 3 MiB limit isn't touched. Measured on Version 331's build for one pair: the four endings take 275 KB the first time, the other winner's four another 278 KB, and nothing after that. Drawing all four took about a quarter of a second here once loaded, and three quarters on a processor slowed four times.

So the rules for every picture are:

- The button works before its picture arrives. The space is there from the start, and nothing moves when it fills.
- Pictures are drawn one at a time, between presses, never in the press itself.
- If a file fails or a wrestler has no painted portrait, the two portraits stand in, winner bright and loser dim. `payoff.html`, which carries no picture files, always shows them that way.
- A screen reader hears the words, not the picture.

One shared module draws a still for any pair and ending. Q105 builds it. Q106 and Q108 use it.

## 1. Book the bout

Both ways in use it: *Call the finish* on an ordinary week and the full card builder.

1. **Who wins?** Two large portraits. A press picks the winner: a WINS ribbon, Star Power now and after, and the loser goes dark. Between them: the expected rating, heat now and after, one sentence that says the plan in words, and *Lock & next*.
2. **The booker** with the reason and the two ideas, each a button.
3. **How does it end?** Four picture cards, redrawn for whoever is winning. Each has heat, both wrestlers' Star Power, the crowd, and whether it moves the story on. The booker's pick is marked.
4. **What kind?** and **How long?** as today, with the lengths drawn as a strip that shows the rating to expect.

*My calls:*

- Before a winner is picked, the endings show the booker's winner, as the table does today.
- Picking a draw lights both portraits and removes the ribbon.
- The running order at the left shows small faces for each match as it's locked. A phone keeps today's folded running order.
- An ending the rules close stays in place, dim, with its reason and the link that opens it.

## 2. The finished card

It replaces Home's big panel once every match is set and the week hasn't run (states `locked`, `mine` and `booker`). The other states keep today's panel.

1. **The main event** in the ring, as large as the page allows, with *What's riding on it* beside it: at most three rows, each a face, a headline and one line.
2. **The other matches** as photo pairs in card order: the winner in the light, the finish and length, the rating to expect, heat after, and the winner's Star Power change.
3. **The towns** in the order of the trip: the hall, its seats, what the town loves and hates, one line on what this card gives it, and the crowd to expect.
4. **The microphone spots,** and the next big show with the weeks left.

*Approve & Run* stays the page's one main button. *Change the card*, *Undo*, the booker's report and every notice above and beside the panel stay.

*My calls:*

- **What's riding on it** takes the first three that apply: a title, a feud's payoff, a date the player pinned, a wrestler who may refuse to lose, the feud that heats most, the biggest Star Power change, and the story's next step.
- **A week with a big Saturday** opens on that show, in its own hall. A switch beside the heading turns to the road card.
- **A first visit** says "Your first visit", with no crowd figure, because the game has none.
- Pressing a match opens it on the card. Pressing a town opens its card.

## 3. The paper

1. **The front page:** the main event's ending as a photograph with a dated caption, the headline and the story as written today, and the week's money once: paid, gate, and the week's result.
2. **What worked, what didn't:** at most three each. A face or a hall, the fact, the reason, one button.
3. **The matches** as photo results: winner lit, loser dark, a stamp for how it ended, the critic's stars and best night, and heat before and after. Pressing one opens the bout's record, as *Open bout* does today.
4. **Around the circuit:** each hall coloured in as far as it filled, with paid, seats, the main event's stars and what the night made.
5. **Who's moving:** up to six faces whose Star Power moved most.
6. Then what today's page has below: ringside, the papers that came in, Channel 6, feuds ended, and the week's numbers, folded.

*My calls:*

- **The photograph is the ending as it happened.** A broken finish, a substitute or an injury changes the picture as well as the words. When the undercard stole the show on a big Saturday, it gets the photograph, as now.
- **Your calls** move onto the thing they're about: a match card says "your call" and what came of it. A call that's about money sits under the money.
- **A career saved before this version** shows today's advice in the new layout, and never invents a reason.

### Why it went that way

[The study](../../WHAT-WORKED-REPORT.md) found that over 12 weeks the page never named the biggest thing the player could have changed. The page can't work it out afterward, because the inputs are gone. So the game works it out while the week runs and saves it with the result (Q107).

- **For each night's house:** feud heat, the ticket price against the last visit, sides and roles, a rematch whose question is already settled, a return or a special match, and the last visit's closing promo.
- **For each match's rating:** feud heat, the weaker partner, sides and roles, a pairing that needs a rest, the time it was given, and a cut for time.
- **A cause earns a line** when it moved the house by 5% or the rating by a quarter star. Each side takes the biggest first, with one line a cause and one a match or town.
- **A price line says the gate too.** A lower price can fill a hall and still lose money.
- **Chance gets its due.** If a match fell a quarter star or more on the night's luck and nothing booked explains it, the line says so and offers no fix. Luck alone moved 31% of ratings that far.
- **No cause is added to another.** They overlap.

The button goes where the reason points: the price, the pairing in Matchups, the match's time or place on next week's card, the town, or the wrestler's file.

## The three levels

| | Jobber | Veteran | Champion |
|---|---|---|---|
| Book the bout | Narrow ranges and marks, as today | As today | Words, no figures: what each ending does to the feud and the crowd |
| The finished card | Everything | Tastes once they're known, as today | No ratings, heat, Star Power changes or tastes. The faces, endings, halls, seats and dates stay |
| The paper | Facts and reasons with figures | The same, with today's Veteran ranges | Facts only. *What worked* names what happened and gives the button, without the reason (*my call*) |

## Checks that matter

- Every ending the player can pick shows a picture of these two wrestlers, for men, women and giants, masked and not.
- A press answers within a tenth of a second on a processor slowed four times, while pictures are still loading.
- All three pages work by keyboard in the order they read, and at 320, 390, 768 and 1280 px without scrolling sideways.
- The browser checks that press `winner-…`, `finish-…`, `stip-…` and `minutes-…` keep working, because the ids don't change.
- Over 1,000 weeks, saving the causes changes no result and no random number, and adds no more than 5% to a week.
- On the study's own 12 weeks, the page names the biggest booking cause for the house and for a rating wherever one clears the bar.

## The order

Q105 first, since it makes the shared picture. Q107 can run beside it. Q106 follows Q105, and Q108 follows both Q105 and Q107.

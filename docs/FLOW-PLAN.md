# Decision flow: from recommendation to result (plan, D159)

**Status (2026-12-04): pass 1 built (I187); pass 2 built (I189).** This plan comes from a playtest review of the live build: book one main event, delegate the rest, change a finish when a wrestler refuses, and read Saturday's paper. All of it is page work: no engine rule, save format or simulated result changes.

**The idea.** The sequence already plays like a management game. The rough parts are the handoffs. What explains *why* to make a call and what shows *what happened because of it* often sit in different places, at different levels of detail. Each change below puts the stakes where the choice is made, or the result where the choice can be found again.

**The acceptance test** (the reviewer's): a Normal game through an ordinary week and the first big Saturday. Book one match, delegate the rest, change a finish when a wrestler refuses, and read the paper. At the end the player can say why they made the call, what changed on the loop, and what still happened on Saturday.

## The designer's choices (D159)

- *Plan all five changes; build pass 1 now.* Pass 1 is the reviewer's first set: the refusal copy, the finish comparison and the Courier's decision line, which together improve one complete sequence. Pass 2 is the Office's one priority, the links between files, and the pacing of ordinary and big weeks.
- *The Office's priority is deadline first:* what expires soonest comes first (see pass 2, step 4).

## What's in the game today

Checked against `main` at the salary plan's step 3:
- **Refusals.** Paying a refuser resolves it with probability `PAYOFF_RESOLVES = 0.9` (`packages/engine/src/sim/refusal.ts`); otherwise it is settled as a called bluff. The button says "He does the job as booked." The other three options already describe uncertainty in words ("Whether he folds depends on…", "He may double-cross you").
- **Finish choices** in the bout builder (`boutSteps` in `packages/web/src/main.ts`): each option's detail line joins whichever parts apply: heat now → after, the Star Power swing (or its share of the swing), and the crowd's view. Clean has no crowd entry, so the parts sit in different places on each button. Hard shows words only.
- **The results screen** (D140): the night scene, the Courier's front page (banner, lead, money, title lines, the nights and the papers), then the week's review with the owner's decision lines (`decisionLines`, L3), plans, a takeaway and the forecast table in "The week's numbers", then the night-by-night report. The decision lines sit below the paper, and a bout in them can't be opened directly.
- **The Office** has a December nudge and a takeaway ("Try this week") but no single "what needs you" line.
- **The Roster's** Ring, Talk and Look headers are icons only.
- **Approving cards** offers "Approve and review" and "Approve and run".

## Pass 1: from the choice to the paper

### 1. The refusal says what paying buys
- Pay's consequence, by level: Easy "He does the job about 90% of the time. Otherwise it comes down to one night." Normal and Hard "Usually keeps the booked finish. He can still go off-script."
- The share of the gate stays where it is (not on Hard).
- The decision lines already say when the money didn't settle it. Keep that wording.

### 2. The finish options read in the same order
- Every finish option shows the same three lines in the same places, labelled: **Heat**, **Star Power**, **Crowd**.
  - Heat: the level after, and the change from now (`2.81 (+0.37)`), or "ends the feud".
  - Star Power: the swing this week with the chosen winner, or its share before a winner is chosen.
  - Crowd: "doesn't mind", "minds a little" or "minds more" on every option, Clean included.
- Options within 0.05 of each other's heat say so ("about the same heat as DQ"), so a near-tie reads as one.
- Hard keeps words: **Feud** (settles it / leaves it unresolved) and **Crowd**.
- The winner step keeps its present detail; only the finish step changes.

### 3. The owner's calls on the Courier's first screen
- The decision lines move into the front page as **Your calls**, right after the lead and before the money, each on one line.
- A bout in a line gets **Open bout**: it opens that night in the night-by-night report and scrolls to the bout.
- The forecast stands beside the result when one was made, with both sources named: "Hale over Boyle by DQ on all five nights. Critic average 2.75★ · Booker expected 2.25–3.25★." Easy gives the booker's likeliest figure, Normal his range, Hard nothing.
- On a refusal week the refusal line comes first, then which card it touched.
- An ordinary week with no owner call shows no box. "The week's numbers" keeps its table.
- Old saves' reports have the text lines only; they show without links.

Browser check: play to the refusal in Road, change the finish, run the week, and find the refusal line first in Your calls on the front page, with Open bout opening the right night, and the Pay button's wording at Normal.

## Pass 2: the Office and the files

### 4. One live decision at the top of the Office
- One line, ahead of the rest, naming the most urgent thing with a button into it. It replaces the December nudge in that space.
- As built (I189), December's budget on its week also counts as this week's decision; a refusal or a renewal takes the whole desk, so it needs no line.
- Deadline first (D159):
  1. This week's decision: a refusal, a renewal, Saturday's main event on a big week ("The Weasel vs Calder is on the bill" and a way into the card).
  2. A deadline within four weeks: the December headliner, a deal ending.
  3. A warning from last week: towns under a third full at the price ("Fairview and Lone Pine were under a third full at $2.25"), a feud going stale.
- Only facts the page already has, at the reader's level (Hard uses the booker's words).

### 5. Names and figures open their evidence
- **December shortlist:** each candidate gets three aligned lines, **Rating outlook**, **Heat**, **Timing risk**, so "Best shot at 4★" and "stale by the Classic" read as the trade-off they are. An Open feud link that returns to the same place in the shortlist.
- **Books' occupancy:** a cell (and its row in the table) opens that town's night in that week's report; Back returns to the same week in the Books.
- **Roster:** Ring, Talk, Look and Star Power in words on desktop (icons stay on a phone), with accessible names on their sort buttons.

### 6. Ordinary weeks and big nights paced differently
- On a big week the venue becomes a short attendance strip (the queue art, the crowd and "Sold out") so the paper's lead and first clipping fit on the first screen. The tall scene is kept for the Classic, a title change and a new attendance record.
- "Approve and review" becomes **Review before running**, and "Approve and run" becomes **Run now**. Book Saturday's main event stays primary on a big week, and Booker finishes card stays where it is.

Browser check: the Office's top line in an ordinary week, a renewal week and a big week; a shortlist feud opened and returned from; an occupancy cell opened; named Roster headers; the short strip and the tall scene on the right weeks.

## Not in this plan

- No new information panels: every change uses figures the page already shows somewhere.
- No change to what any level reveals beyond moving it (Hard stays in words).
- No engine change. If a pass needs one, it comes back here as a decision first.

# Call the main event: the week opens on the player's decision

BACKLOG 78, "the first three minutes", from the mobile playtest of 0.65.0 (a3945f4). Page only: the engine, its rules
and saves are unchanged.

## Intent

The playtest found the short session good but the player's own decision hard to find and its effect unsaid. Testers
ran weeks on the booker's card without noticing they had decided nothing. On a phone the opening Office is 3,748 px
tall at 390 px: Review cards at 803 px, the first instruction at 888, the headliner pick at 2,726, the goals at 3,573.

This release makes one real decision the first thing on screen every week: **call the main event's finish**. The
booker fills the rest. The Courier then leads with that call, so the player sees what their decision did.

Success: a new player on a phone books a finish and can explain it within three minutes, unaided, and no week
advances without the player making a call or handing the week over on purpose.

## Goals

- Every ordinary week opens on the call, under the December goal.
- One decision, one primary action, all above the fold at 360 × 800.
- The booker's choice is visible but never pre-ticked.
- The Courier leads with the player's call, the forecast against the result, and the feud's heat change.

## Non-goals

- The rest of BACKLOG 78 (management at 360 px, 44 px targets, the booker's single voice, the next playtest). Each is a
  later release, designed with the owner.
- Any engine, rule, balance or save change.
- Changing the builder, Book a Feud, delegation, Play ahead, the Office's own contents, or the Show File.

## Anti-goals (a failure even if it works)

- A week that runs without the player choosing a finish or choosing to delegate.
- Office business (a budget, an offer, a commission) answered silently.
- A second competing primary button on the opening screen.
- A call whose estimate disagrees with the builder's numbers for the same bout.

## Approaches considered

**Where the call goes** (owner, 2026-12-13: "A").
- A. Every routine week opens on the call. *Chosen.* The player makes one real call each week. The cost: the opening
  screen, the bottom bar and many browser checks change.
- B. Only the guided first weeks open on it. Cheaper, but after the guide the player returns to "Run the booker's card".
- C. The call at the top of today's opening. Least work, but two primary buttons compete on a phone.

**What happens to the Office on an ordinary week** (owner: "A").
- A. The call first; the Office shrinks to one line on it. Weeks with Office business owed still open on the Office.
  *Chosen.*
- B. A short Office screen, then the call. Two screens every week.
- C. The call first even when business is owed, collected before Run. An offer could change the call after it's made.

**Big weeks** (owner: "A").
- A. Call the Saturday (or Classic) main event only; the booker fills the rest of both cards. *Chosen.*
- B. Call both main events. Two calls on the busiest week.
- C. Call the loop's main event every week. Saturday's goes to the booker by default.

**Above the call on a phone** (owner: "A").
- A. The program insert and last week's results fold to one line each above the call. *Chosen.*
- B. Both move below the call at full size.
- C. Both stay above at full size; the call needs a scroll.

**Pre-ticking** (owner: "A").
- A. Nothing ticked; Stan's choice marked with his reason; Lock greyed until a pick. *Chosen.*
- B. Stan's finish pre-ticked. Fastest; brings back the playtest problem.
- C. Nothing ticked with "Let Stan decide" as a row. Makes skipping look normal.

## The design

### 1. Which screen a week opens on

The engine's step order is unchanged: deals (renewals), Office, Cards, broadcast, refusals, Run.

- **Deals owed** (a renewal step) still come first, as today.
- **The Office opens first when business is owed.** Owed means any answer the Office needs that it can't take as it
  stands:
  - the scenario's opening week (the opening price);
  - the December budget week;
  - a TV offer due (`tvOfferDue`);
  - the championship commission due (`commissionDue`);
  - a Three Saturdays visitor ask or a Television Bids ask awaiting the owner;
  - the guide's price step.

  The builder makes this one predicate with unit tests per case. Anything else the Office shows (underpaid list,
  talent, status, price stepper, budget adjustments) is not owed.
- **Otherwise the Office is taken as it stands.** The page answers the Office with today's Office draft: the office's
  suggestions, or the player's pending edits if any. This happens once, when the week's Office step is first reached,
  never inside a render. The week opens on the Cards step, which shows the call.
- The Office line on the call: "Ticket $1.50, as last week · Change". When the answer changes something (an office
  price suggestion), it says so: "Ticket $1.50 → $1.75, the office's suggestion · Change". "Change" reopens the Office
  (the existing `changeAnswer('owner')`). Answering it again returns to the call with the player's picks kept when the
  pairing is still the booker's main event; otherwise the picks are dropped and the call says why in one line.

### 2. The call

The Cards step opens on the call instead of the booker's full card. Top to bottom:

1. The week label and the December goal (the scenario's current goal line, as the goals panel words it).
2. The Office line (§1).
3. **Call the main event**: the booker's main-event pairing, the two portraits, and the format as one line: "Two of
   three falls · 20 min, Stan's", or "One fall · 15 min, Stan's". The format is the booker's: stipulation, falls and
   minutes are kept from his card, as the guided main event does now (`guideSlot`).
4. **Winner**: two options side by side. **Finish**: one row per finish the rules allow (`finishOptions`), each naming
   its format consequence (the fall score on a falls bout, "time limit" on a draw). A draw needs no winner. Each option
   carries what the builder's steps show for it at the player's level: Easy the likeliest figure, Normal the range,
   Hard words only. These come from the same functions as the builder's Winner and Finish steps, so the numbers can't
   disagree. *My call:* two steps rather than one row per winner-and-finish (seven rows), to match the builder and its
   tested logic.
5. **Nothing is ticked.** Stan's winner and finish are marked "Stan's call", with his one-line reason under the steps.
   *My call (builder check):* "Stan's call" is the winner and finish on his actual card's main event, not a fresh ask
   of the bare pairing, and the reason shown is the one for that winner and finish (his `boutIdeas` entry for it, or
   none). The builder's own badge stays as it is inside the builder. Plan warnings (a pinned clean win, a refusal risk,
   a premise mark) show on the options exactly as in the builder.
5a. **When the main event is already the player's plan** (a headliner script or Book a Feud set its winner and finish),
   *my call (builder check):* the call opens with the plan's winner and finish ticked, marked "your plan", and Lock
   enabled. The player made that decision when they set the plan; changing it here shows the plan's warnings as the
   builder does. The Courier treats it as the player's call.
5b. **The feud's ending.** *My call (builder check):* when Stan's card ends the feud on this bout (his planned
   blowoff), the format line says so, "Stan ends the feud tonight", with "Keep it going" beside it, the same choice the
   Cards screen offers today for his planned ends. The call keeps his blowoff unless the player keeps it going, so the
   heat figures, the closed draw and the Courier line match what will run. When his card doesn't end the feud, the call
   continues it, as today; ending a feud early stays in the builder and the Feuds view.
6. **The estimate**: the main event's crowd doesn't depend on the winner or finish, so the line shows the card's crowd
   per night as the Cards screen words it today (`cardCrowd`, by level), and, once picked, the feud's heat change and
   the star power the win moves. Before a pick the heat part reads "Pick a winner and finish". *My call (builder check).*
7. **Actions**:
   - Primary: "Lock & fill five bouts" (big weeks: "Lock & fill both cards"), disabled until a full pick exists. It
     locks the main event as the player called it and runs the existing booker fill (`completeCard`) around it, then
     `finishBuild`.
   - Secondary: "Book every bout myself", which opens today's builder with an empty card (`startBuild`).
   - Link: "Different pairing or format", which opens the builder on the main event, prefilled with Stan's pairing and
     format and the player's picks so far (*my call*).
   - Delegate… stays in the bar where it is today.

   "Run the booker's card" leaves the routine bar: running Stan's card unchanged would skip the call. Handing the week
   over stays possible on purpose through Delegate… (*my call*).

On a phone the call, from week label to primary button, fits in 800 px with the bar.

### 2a. What sits above the call on a phone

Measured at 360 × 800 on week 41 today: masthead 172 px, tabs 40, the week turn (program insert or road scene) 200,
last week's results about 170; the desk starts at 628 px and the bar takes the last 100.

On phone widths (the page's 640 px rule) the week turn and last week's results each fold to one line above the call
(owner, 2026-12-13: "A"):
- "From the program: Sid Tully had the week's best match · Open" (or the road scene's line on its weeks);
- "Week 40: Harbor City sold out · +$635 · See the results".

Tapping a line opens it at full size in place. Wider screens keep both as today (*my call*). The week turn, which today
shows only on the Office step, shows on the call when the week opens there. The masthead stays as it is; its height is
the later fit release's.

### 3. After the lock

The page goes to today's Cards screen for an edited card: the running order folded to one line ("Stan's five bouts ·
Show", the existing phone summary), the main event marked "your call", and "Run week" as the primary. The player can
open the card, change any bout, or run (*my call*).

### 4. Big weeks

On a week with a Saturday card, the call is the Saturday card's main event (on the Classic's week, the Classic's). The
heading names the night: "Saturday, Harbor City". Lock fills the rest of the Saturday card and the whole loop card. The
semi-main of the Classic stays the booker's unless the player books it. Three Saturdays' added Saturdays follow the
same rule: the big card's main event.

### 5. The guide

The first-week guide's main-event steps become the call itself, with the guide's coaching notes on top (*my call*). Its
steps become: 1 the Office (the opening price), 2 the call, 3 run the week, 4 how it went. The guide's own "Choose its
winner and finish" button and the builder detour go away. `reconcileGuide` follows the new steps.

### 6. The Courier and the week in review

- **The lead.** When the player called a main event, the Courier's first item and the week in review's first line say:
  the call ("You called Condor over Tully by pinfall"), the result, the forecast at lock time against what happened (the
  crowd), and the feud's heat change.
- **The forecast is recorded when the week runs**, not at lock: the card's crowd per night by level (`cardCrowd` for the
  cards as run) and the heat change for the called bout, in the page's save state beside the week's own ids
  (`game.mine`). The Courier compares it with the nights' real crowds and the feud's real heat change. Undercard edits
  after the lock don't matter, since the forecast is for the card that ran. If the player changed the main event's
  pairing, winner or finish after the lock, the call is theirs from the builder and leads the same way. A save from
  before this release leads without the forecast comparison. *My call (builder check).*
- **One next decision** after the heat line, from what the page already knows, for example: "Next week: run Condor–Tully
  back or end it." (*my call*) The builder picks from existing signals (planned blowoff due, feud heat, headliner plan
  milestone) in that order, and shows nothing when none applies.
- A week the player delegated, or ran from "Book every bout myself", keeps today's results.

### 7. Old saves and other paths

- Saves load as they are. A save opened mid-week on the Office step follows §1. A save with a build in progress resumes
  in the builder, as today (check 174).
- Play ahead and delegated weeks don't stop for the call.
- Scenario starts with the guide off still open on the Office (the opening price is owed).

## Constraints

- Page only: `packages/web/src/main.ts`, `page.html`, and new or changed modules beside them. No engine, constants or
  calibration change.
- The page budget (6 MiB) and the scene budget hold.
- The house style for words (docs/NAMING.md, the text plan): plain, concrete, the booker by name, neutral pronouns for
  the player.
- Tap targets on the call at least 44 × 44 px (the rest of the milestone's fit work comes later).
- Every behaviour change gets a failing browser or unit test first. About 160 browser checks click `confirm-owner`
  today, and about 40 click `run-booker`. The builder migrates them, preferably through one suite helper that reaches
  the call. Checks that test the Office's contents open it through the Office line's Change.

## Left to the builder

- The predicate's exact form and where it lives, with unit tests for each owed case.
- Component structure: reuse the builder's Winner and Finish step functions, or extract them, so the call and the
  builder share code.
- The suite migration strategy, and which old checks become redundant.
- The words of each line, within the house style.
- How the forecast at lock time is stored, within `game.mine` or beside it, saved and reloaded.

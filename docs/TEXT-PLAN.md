# Read less to play a week: the text pilot (page only)

From Codex's text audit of 0.57 (2026-12-08): "Payoff can be a text-rich game, and it should feel fast to play one week at a time." The audit found the game's writing worth keeping and its screens asking for too much reading before the player can act. The designer chose to pilot the edit on three screens, check it in play, and then roll it out screen by screen. This plan is the pilot.

## Why

- The rule already exists (D183, backlog 57): *keep the information; change who says it, when it appears and how much shows by default.* It has only been applied to This Week. Backlog 57 lists "the same editing pass, screen by screen" as next.
- Measured on 0.58 (`scratchpad/text-audit/measure.cjs`, words and labels in the main region; select options count as words):

  | Screen | Phone: words / prose / height | Desktop height |
  |---|---|---|
  | Three Saturdays opening (territory 16) | 330 / 246 / 1,363 px | 819 px |
  | Its Office once dismissed, Normal / Easy | 613 / 311 and 646 / 346 / 2,159 px | 1,585 px |
  | The Bids broadcast desk, counter week (territory 21, Easy) | 703 / 566 / 2,578 px | 1,732 px |
  | An ordinary Road result (week 40) | 311 / 116 / 1,419 px | 885 px |

  "Prose" counts sentences of eight words or more.
- What repeats:
  - **Three Saturdays:** his terms are in the opening, the priority line and his block. The three endings are in the opening and the Goals panel.
  - **Broadcast:** the station's judging weeks are said twice. Three general paragraphs come before the choices. The counter's 22.5 is nowhere near the audience estimates.
  - **Results:** the loop's result is under both "Your calls" and "Around the territory".

## Goals

- A player can answer these at a glance, on a phone and on a desktop, without opening anything unrelated:
  - **Three Saturdays:** When does the counter close? What can I do now? Where are all the ways to win?
  - **Broadcast:** What does the station need this week? What does each choice give away? Who goes on TV?
  - **Results:** What changed because of what I decided? Which town needs a look? Where is the full report?
- Every fact on these screens has one home. Anywhere else it appears is a short reminder that links to that home.
- Each screen still shows on every level what it shows now. Explanations move into details the player can open; no fact is removed.

## Non-goals

- The other screens and scenarios (New Game, the other openings, Cards, Feuds, Roster, Books, Inbox, finales). They come in the rollout, with what the pilot teaches.
- After airing, reporting the audience and who became known. That belongs to the results side of TV, in the rollout.
- A shared "one home per fact" system (approach B below). It waits until the rollout shows which facts actually repeat.
- Any engine, save or balance change. The engine version doesn't move, and no harness is rerun.

## Anti-goals

- **Losing the voice:** the telegram, the booker's judgment, the champion's line and the Courier stay, each where it helps.
- **Hiding a fact behind a click that the player needs to make the decision in front of them.** A deadline, a cost, a target or a risk stays beside its choice.
- **Leaking across levels:** Normal and Hard must not gain Easy's advice, and no level gains a figure it doesn't show now.
- **Two places disagreeing:** where the same words must appear twice (the endings in the opening and in Goals), one function writes both.

## Constraints

- Page only: `packages/web/src/main.ts`, `page.html` for styles, and the browser checks.
- Saves and old reports load and read as before. Reports already saved keep the decision lines they were saved with.
- The Saturday row's level rules from I297 stand: Easy gives the central estimate and the gate, with the range in a detail; Normal gives the range; Hard gives none.
- Browser checks that read the changed wording are updated to the new wording, not loosened. Checks known to read it: "You approved the booker" (2), "Monday to Friday" (1), "Expected attendance" (1), "To cover the hall" (2), "Interview only" (1), the judging-weeks line (1), and the opening's `intro-*` ids (5).
- Text checks read `innerText` (I297).
- Phone (390 × 844) and desktop (1440 × 900).

## Approaches

- **A. Edit each screen where it's drawn (chosen).** Rewrite the text and layout inside the functions that draw the opening, the Office's rows, his block, the broadcast desk and the results. Add only the two shared pieces the pilot needs: an explanation box that opens the first time and is folded after, and "Your calls" built from what the owner set. Cheapest, and it is what a pilot is for.
- **B. A "one home per fact" system first:** a shared list of facts, each with its home and a standard reminder that links to it, with the screens built on it. More uniform for the rollout, but larger, and designed before the pilot shows which facts repeat. Kept for the rollout if the same reminder-and-link pattern recurs.
- **C. Both versions behind a setting:** dropped. Every later change would be made twice, and the designer has decided the edit.

## What the designer decided

1. Pilot three screens first (the Three Saturdays opening and Office, the broadcast desk, an ordinary week's results), check them in play, then roll out.
2. The opening stays a panel above the Office that the player dismisses.
3. The pilot includes the road price and Saturday price rows, which every scenario's Office shares.
4. The broadcast choices are labelled by what they do ("Settles a pairing", "Keeps the rematch open", "Interview only"), with "Booker's pick" and "Plan's pick" as badges.
5. "Your calls" shows only what the owner set: a price, a finish, a signing, a broadcast choice, a refusal answered. A week left to the booker has no "Your calls".

## The screens

### 1. The Three Saturdays opening (`introPanel`, `satIntro`)

```
[crest] You've taken over Harbor City Wrestling          [Dismiss]
LOU STEIGER AVAILABLE THREE SATURDAYS STOP …     (telegram, dark ink)
A national name, Star Power 78: more than anyone you have.
His dates   Sat. June 21 · June 28 · July 5     After he leaves   Sat. July 12
His terms   $1,000 a date + 15% of each gate over $7,000.
            His manager's counter is open until Sat. June 21.
Any one of these wins
 · The money: $4,500 over three full Harbor City houses without him ($9,943)
 · A local star: a man who faced him headlines July 12, Star Power +10, before 3,000
 · Millbrook: one of his dates there, then July 12 there, 2,350 or more
“Put Johnny Landry across from him …”  (the booker: see below)
[See his terms]
```

- **The history paragraph** is not shown in this scenario's panel. It is already on the promotion's card (`promotionCard`, `promo-history`), which the masthead crest opens. The panel's tagline stays. Other scenarios keep their history until the rollout.
- **The telegram** keeps its words and its typewriter face. It gets dark ink at full contrast (AA in both themes) and leads the panel.
- **Dates** are the civil dates (`saturdayWords`). Week numbers stay where the calendar and the Office use them.
- **The endings** keep their full conditions and numbers in three lines. One function writes them for the opening and for Goals (`satGoals`).
  - The money ending carries the accountant's figure, three full houses without him, because on Hard it has no other home.
  - The town ending names the town ("Millbrook"), as the plans do.
- **The voices:**
  - *The accountant:* his line goes; his figure moves into the money ending.
  - *The champion's "He can have the Saturdays. He doesn't get near the belt.":* moves to the Cards, in `attractionLine`, beside the rule that the visitor doesn't lose without his manager's word. It shows when the visitor is on the card.
  - *The booker:*
    - On Easy, his line is tied to the star plan's hedge (D202): "Put {prospect} across from him, and send his second date to Millbrook: if his manager won't put {prospect} over, we can still make a Saturday there." It only shows while the star plan is the recommendation, which D202 makes it at the takeover.
    - On Normal and Hard he gives judgment, not the plan: "Put {prospect} across from him. Whoever stands with him on the poster comes out a bigger man."
    - *(My call.)* On Easy, when the star plan isn't the recommendation (no prospect, so money is) or the owner has picked another plan, he gives the Normal judgment line, or none when there is no prospect. The opening never names a plan the Office isn't showing.
- **"He doesn't lose unless his manager agrees, and he doesn't work for the belt"** moves out of the opening. The loss rule is already in `attractionLine` and his block's last-date fieldset (`visitor-loss`). The belt rule goes beside the champion's line.
- **"See his terms"** scrolls to his block and focuses the counter, as the priority line's link does today.
- **Target:** about 90 words besides the goals list, and at most half today's height at 390px.

### 2. The Three Saturdays Office

- **The priority line** (`satPriorities`, before his first date): "{name}'s manager's counter closes Sat. June 21." with the link "See his terms". It drops "His manager's counteroffer and the towns of his dates are set at the Office".
- **His block** (`#visitor`) is the one home for his terms:
  - One line for the deal, with what a full house at the current Saturday price pays him.
  - The counter as its own row, with its consequence and its date: "Take the counter: $250 + 30% of each gate over $7,000 (a full house pays him $250) · open until Sat. June 21".
  - The dates table keeps its towns. The sentence "A Saturday away from Harbor City plays that town's hall; his date there leaves the town talking…" (`visitor-towns-help`) moves to a short detail on the table's Town heading.
- **The plans** are unchanged; I297 settled them.
- **Goals** are unchanged, except that the endings share the opening's function, so the money ending gains its figure.

### 3. The price rows, every scenario (`#price-row`, `#sat-row`)

```
Road price · Mon–Fri   [$1.75]   6,932–8,963 on the loop · last week 8,480 at $1.75
                                 ▸ Cover the hall
Saturday price         [The office's price ($1.75)]
                       Sat. June 21 · Harbor City, 4,000 seats
                       2,801 to a full house: every Saturday there sold out
                       Covers the hall at 618 paid ($1,080)
```

- **Road price:**
  - "Monday to Friday on the loop." becomes part of the label.
  - "Current $1.75" shows only when the draft price differs from the current one ("$1.75 → $2.00"), not when it repeats the select.
  - The attendance line keeps its numbers and drops the sentence around them.
  - The five-town "To cover the hall" list moves into a "Cover the hall" detail.
- **Saturday price:**
  - The show line is the date, the town and the seats.
  - The expected house keeps its level rules (I297) in shorter words.
  - The cover line is one town's figure and stays visible.
  - Channel 6's ceiling and the target's ladder (D184, I292) stay, in the same short form.
- **The status lines above the rows** ("Lately about $X a week at the gate", "Payroll …", "Last week …") join into one line where they fit. If they don't, the builder keeps them on separate lines.

### 4. The broadcast desk (`#broadcast`, every TV scenario)

```
Channel 6 · episode 27 · judged weeks 47–52 at 20.50 · last week 21.3
Tapes Monday in Harbor City: one bout and one interview from the loop card.
This week's audience answers your counter: 22.5 or better.          (counter week only)
“Put Malloy and the Spectre on: keep the main event for the house.”  Homer Brandt
Settles a pairing   Malloy vs Spectre · semi-main · Malloy dirty          [Booker's pick]
   18.4–20.1, short of 22.5 · settles them in 3 towns for two weeks
Settles a pairing   Carver vs Barlow · main event · Barlow dirty
   21.1–23.4 · settles them in 3 towns for two weeks
Keeps the rematch open   …                                               (when a DQ or draw is the choice)
Interview only      10.7 · keeps every finish off TV
Who talks …
▸ How TV affects the gate
```

- **The station's status** is one line: the deal's phase, the episode, the judging weeks and their bar, and last week's audience. Only the duplicate goes: in the audition weeks, the `tvPhase` note and `renewalStatus` both state the judging weeks, and the status line keeps one. *(My call.)* In the judged weeks the line keeps `renewalLine`'s count, average and "needed tonight", since those are facts with no other home on the desk.
- **The counter week** (the Bids' record week, D201) gets one line with the target, and each choice's audience says whether its range reaches it. It shows on every level that shows audience estimates; the target line shows on all levels, because the letter states it.
- **The three general paragraphs** (the station's reach, TV Presence, what airs free) go into one detail, "How TV affects the gate". It is open while no broadcast has aired in this run, which is read from the run's own TV record so nothing new is saved, and folded after. *(My call.)* This is the only detail that opens the first time. "Cover the hall", the Town heading's detail and Easy's range are folded from the start: each sits beside a figure that already answers the question at hand. Today's level gating inside it stays: the reach paragraph on every level, the other two on Easy.
- **The choices** are titled by what they do: "Settles a pairing" (a clean or dirty win on the air), "Keeps the rematch open" (a DQ or a draw), "Interview only".
  - The badges say whose choice it is: "Booker's pick", and on Easy "Plan's pick".
  - *(My call.)* The "Plan's pick" badge goes on the choice that matches the plan's pick (`samePick`). The "Use the plan's pick" button stays, because the plan's pick also sets who talks and the finish; it is what the badge's choice applies. When the plan's bout isn't among the choices shown, no choice carries the badge and the button stays as today. Checks 142 and 144 keep reading the button.
  - Today's titles ("Air the main event instead", "Give the station a result") go.
  - Each choice's consequence line keeps its numbers.
- **The booker's line, Easy's plan and "Who talks"** stay as they are.

### 5. An ordinary week's results (`frontPage`, `callLines`, `decisionLines`)

- **"Your calls"** lists only what the owner set this week. It is hidden when there is none.
  - *(My call.)* "Set" means a value the owner chose that differs from what the page would have submitted on its own: a manual price that differs from last week's, a bout or finish that isn't the booker's, a broadcast choice that isn't the booker's pick. Leaving a select on "The office's price" or keeping the booker's card is not a call. The scenario's own answers the owner gives (the manager's counter, the towns of his dates, the loss ask, the Bids answers) are calls, like a refusal answered.
  - **Kept:**
    - a refusal answered;
    - a bout the owner booked;
  - **Added:**
    - a price the owner changed, with what it drew;
    - a signing or release;
    - a broadcast choice that differed from the booker's.
  - **No longer a call:** "You approved the booker's …". The result shows once, under "Around the territory".
  - **The pointers that aren't calls** move to the page's own lines:
    - the cash swing, with its link to the Books, goes to the money line;
    - a broken finish, with its link to the Inbox, goes under "Around the territory".
  - Old reports keep their saved lines.
- **"Around the territory"** gives each result once, with its house. The feuds that ended this week share one line: "Conley–Novak and Wilder–Wade are over: they stopped working together."
- **The hint** (`lead-take`) is the town, the figure and the link: "Lone Pine: 153 of 600, under the forecast. One visit isn't a trend. Compare Lone Pine's visits". *(My call.)* The Books are out of the pilot, so the sentence explaining what "under the forecast" means goes into a short detail on the hint itself, not into the link's view. A fact the hint carries today ("came in under it on the last visit too") stays in the visible line; only the explanation folds.
- **The foot** has one instruction. "Open a town below for its card. Continue … when you're done." becomes "Open a night for its card." The Continue button keeps its label.
- **Unchanged:** the Courier, its headline and deck, the photo, the ring shot and the numbers.

## How it's checked

- `measure.cjs` runs before and after on the same four screens, at both widths, with the results in the I-entry. The targets are guidance, not gates:
  - the opening at about 90 words besides the goals, half its height;
  - the Office's prose down by a third;
  - the broadcast desk's prose before the first choice under 60 words once the detail is folded;
  - the ordinary result with no sentence said twice.
- The browser checks:
  - Every check that read the old wording reads the new wording.
  - A new check walks the three screens and asks each screen's questions from Goals: the counter's date beside "See his terms" and the endings in the opening; the target beside the audiences in the counter week; "Your calls" absent in a week left to the booker and present when the owner changed the price.
  - It also checks that the history is on the promotion's card and not in the panel, and that the champion's line shows on the Cards when the visitor is booked.
- Screens of each, desktop and phone, for the designer.
- A few routine weeks played on Three Saturdays and the Bids before the merge.
- `pnpm check`, then the full browser suite. Merge and publish when it passes.

## Left to the builder

- The exact words of each shortened line, within D183's rule and the sketches above.
- Whether the status lines join into one line at 390px.
- The detail and link styling, from the existing `details`, `.note` and `.link` styles.
- Where a counter-week line sits when the desk has no audience estimates on that level.

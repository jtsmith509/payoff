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

- A second critique of the Office (2026-12-08) found the same screen visually flat: a forecast, a routine setting and a time-sensitive booking all carry the same weight, and the price control sits apart from its consequence. It asks for more depth in the controls and one distinct object for the week's live issue.

## Goals

- A player can answer these at a glance, on a phone and on a desktop, without opening anything unrelated:
  - **Three Saturdays:** When does the counter close? What can I do now? Where are all the ways to win?
  - **Broadcast:** What does the station need this week? What does each choice give away? Who goes on TV?
  - **Results:** What changed because of what I decided? Which town needs a look? Where is the full report?
- **The Office:** at a glance, what needs attention this week, what changing the price does, and which button moves the week forward.
- Every fact on these screens has one home. Anywhere else it appears is a short reminder that links to that home.
- Each screen still shows on every level what it shows now. Explanations move into details the player can open; no fact is removed.

## Non-goals

- The other screens and scenarios (New Game, the other openings, Cards, Feuds, Roster, Books, Inbox, finales). They come in the rollout, with what the pilot teaches.
- After airing, reporting the audience and who became known. That belongs to the results side of TV, in the rollout.
- The game-wide icon vocabulary (ticket, lock, belt, TV set, telegram) beyond the icons the pilot's screens already use, the venue vignettes, the bout builder's paired portraits and lock, and paper looks for the Books and telegrams. They come with the rollout.
- A shared "one home per fact" system (approach B below). It waits until the rollout shows which facts actually repeat.
- Any engine, save or balance change. The engine version doesn't move, and no harness is rerun.

## Anti-goals

- **Losing the voice:** the telegram, the booker's judgment, the champion's line and the Courier stay, each where it helps.
- **Hiding a fact behind a click that the player needs to make the decision in front of them.** A deadline, a cost, a target or a risk stays beside its choice.
- **Leaking across levels:** Normal and Hard must not gain Easy's advice, and no level gains a figure it doesn't show now, with one exception the designer chose: the rent warning (decision 8).
- **Two places disagreeing:** where the same words must appear twice (the endings in the opening and in Goals), one function writes both.

## Constraints

- Page only: `packages/web/src/main.ts`, `page.html` for styles, and the browser checks.
- The shared control styles change for every screen (decision 7), so every screen is shot before and after, both themes, both widths.
- Saves and old reports load and read as before. Reports already saved keep the decision lines they were saved with.
- The Saturday row's level rules from I297 stand: Easy gives the central estimate and the gate, with the range in a detail; Normal gives the range; Hard gives none.
- Browser checks that read the changed wording are updated to the new wording, not loosened. Checks known to read it: "You approved the booker" (2), "Expected attendance" (1), "To cover the hall" (2), "Interview only" (1), the judging-weeks line (1), and Three Saturdays' `intro-*` ids (check 128 only; the other scenarios' openings are untouched and their checks keep passing). No check reads "Monday to Friday". Only check 142 reads `#broadcast-plan-use`.
- The road row gets `id="price-row"` (it had none). The Port Adair price fix is already in (`satDraftPrice`, check 147).
- There is no 44px rule for phone targets: new controls (the price steps, Talent, the slip's action) get `min-height: 44px` at `max-width: 640px`, and existing controls are unchanged.
- "Your calls" is absent in a week left to the booker, so checks 112 and 114 wait for `#front-page`. The booker's approval stays in the report data (kind `booker`), so the bout's record still shows it.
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
6. The Office visual critique (2026-12-08) folds into the pilot: the price rows rebuilt around control → consequence, Steiger's booking slip as the one distinct object, and distinct states for the price controls, "Delegate…" and "Review cards". The game-wide icon vocabulary and the 8-bit art wait for the rollout.
7. The new control styles (three degrees of depth) apply everywhere, through the shared styles, with before-and-after screens of every screen.
8. The road price row warns of a town that won't cover its rent, on Easy with the shortfall and on Normal without a number. Hard gets nothing.
9. The plans' "Set this week as this plan does" button is a secondary button. Copper is kept for the one button that moves the week forward.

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

- **The booking slip (the designer, new):** the priority line (`satPriorities`, before his first date) becomes the one object on the Office with its own surface: a slip with the ticket icon and his portrait (`portraitOpts`), "{name} · Sat. June 21", and the action "Review terms" with its deadline beside it: "Counter closes Sat. June 21". It scrolls to his block and focuses the counter. It drops "His manager's counteroffer and the towns of his dates are set at the Office", and the Office's own "Week 23 · June 2–7" line, which the masthead already gives.
  - *(My call.)* The slip is for a live issue with an action and a deadline. Other scenarios' "Coming up" strips stay as they are until the rollout decides which of their issues earn a slip.
  - *(My call.)* The slip is its own element at the top of the Office, not the priority line restyled. `officePriority()` shows only the top-ranked item, and on Easy a slipping plan (tier 1) would otherwise push the slip off in the week its deadline matters most. The priority line keeps working as today below it, minus the visitor item while the slip shows (one home). The slip shows only on the Office; the Cards keep today's line.
  - *(My call.)* Its states, each an action and a deadline:
    - before his first date, counter open: "Review terms · Counter closes Sat. June 21";
    - before his first date, counter answered, a town can still move: "Review his dates · Towns set by Sat. {next date}";
    - in his date weeks (25, 26, 27): "Review his dates · He works Sat. {date}", and on his last date the loss ask: "His manager hears a loss ask this week";
    - after his last date: no slip; a flat note as today.
- **His block** (`#visitor`) is the one home for his terms:
  - One line for the deal, with what a full house at the current Saturday price pays him.
  - The counter as its own row, with its consequence and its date: "Take the counter: $250 + 30% of each gate over $7,000 (a full house pays him $250) · open until Sat. June 21".
  - The dates table keeps its towns. The sentence "A Saturday away from Harbor City plays that town's hall; his date there leaves the town talking…" (`visitor-towns-help`) moves to a short detail on the table's Town heading.
- **The plans** are unchanged; I297 settled them, except for their button (decision 9): on Easy, the recommended or chosen plan's "Set this week as this plan does" (`sat-plan-*-use`, and `bids-plan-*-use` on the Bids) is no longer copper. It takes the secondary style, and `aria-pressed` still marks the plan in use.
- **Goals** are unchanged, except that the endings share the opening's function, so the money ending gains its figure.

### 3. The price rows, every scenario (`#price-row`, `#sat-row`): control → consequence

Each row puts the price and what it does on one line. The detail is a level down.

```
Road price · Mon–Fri   [−] $1.75 [+] ▾   ~7,217 paid · $11,482–$13,187 at the gate      (Easy)
                                          ▸ Last week and the forecast's assumptions
                                          Lone Pine: ~70 paid, 23 short of the rent      (Easy, only when a town misses)
                                          ▸ Paid seats needed to cover rent
Saturday price         [The office's price ($1.75) ▾]  = $1.75 · ~3,501 paid · ~$6,127 at the gate  [Range]
                       Sat. June 21 · Harbor City, 4,000 seats · covers the hall at 618 paid ($1,080)
```

- **Road price:**
  - The amount is the control: an inset value with raised **−** and **+** steps beside it that move one step along the existing price list, and a chevron that opens the full list. It is still one native select underneath for the keyboard and screen readers; the steps only move its value. *(My call.)*
  - The consequence sits on the same line, at each level's precision:
    - Easy: "~{central} paid · {gate range} at the gate".
    - Normal: "{low}–{high} paid".
    - Hard: "last week {n} at {price}" (Hard gives no estimate today and gains none).
  - "Current $1.75" shows only when the draft differs ("$1.75 → $2.00"). "Monday to Friday on the loop" becomes the label's "Mon–Fri".
  - Last week's nights and the forecast's assumptions (Easy's central range, "Saturday aside") go into one detail beneath.
  - **The rent warning (the designer, new):** a town whose own forecast at this price misses its hall's rent is named beside the price, at each level's precision:
    - Easy: "Lone Pine: ~70 paid, 23 short of the rent", from that town's central estimate.
    - Normal: "Lone Pine may not cover the rent", when the low end of its range misses. No number.
    - Hard: nothing.
    - This is the one figure the pilot adds. It is computed per town with the same forecast the loop uses (`priceForecast` with one town), so the towns add up to the loop line.
    - *(My call.)* Both levels warn on the same test, so Normal never warns where Easy is silent: the low end of the town's full range misses the rent. They differ only in what they say. Easy gives its central figure and either the shortfall ("~70 paid, 23 short of the rent") or, when the central figure covers it, the risk ("~105 paid; a thin night falls short of the rent's 93"). Normal says "may not cover the rent".
  - The five-town list becomes a small table in a detail, "Paid seats needed to cover rent": town, seats, paid needed, rent.
- **Saturday price:**
  - It keeps a labelled select, because the office's price, the same as the road and a fixed price are different modes. The effective price shows beside it ("= $1.75"). It is the same effective price the forecast and the submitted decision use. That single calculation is the 0.58 review's Port Adair fix (today `satDraftPrice` ignores the Office's recompute that `officeSatPrice` makes), which merges before the pilot starts; the pilot builds on it and doesn't redo it.
  - The consequence follows on the same line at the I297 level rules: Easy the central house and gate, with **Range** as a small labelled detail beside it; Normal the range; Hard none.
  - The second line is the date, the town and seats, and the cover figure for that one hall, visible.
  - Channel 6's ceiling and the target's ladder (D184, I292) stay, in the same short form, under the consequence.
- **The status lines above the rows** ("Lately about $X a week at the gate", "Payroll …", "Last week …") join into one flat line where they fit. If they don't, the builder keeps them on separate lines.
- **Talent** becomes a small icon-and-label button ("Talent") with the counts beside it: "No roster changes · 15 on the roster, 4 free agents". When there is a change, that line names it ("Signing Pete Rourke").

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

### 6. Controls, everywhere: three degrees of depth

- **Flat:** the ledger and reference figures, status lines and notes. No border or shadow beyond today's rules.
- **An edge:** anything that takes input.
  - Buttons get a raised edge (a 1px lighter top, a darker bottom), a pressed state that sinks it, and a strong focus ring (2px, the accent at full contrast, offset 2px) in both themes.
  - Value fields and selects get a slight inset.
  - The four Office controls read as four kinds:
    - the price, a value you adjust, is an inset field with steps;
    - Talent, which opens a file, is a small icon button;
    - "Delegate…", which opens a menu, gets a chevron;
    - "Review cards", which moves the week forward, stays the copper primary, raised.
  - **Secondary** is the raised button without copper: the plans' "Set this week as this plan does" and "Use this plan's answer this week", which today are copper on Easy for the recommended plan, become secondary (decision 9). Copper marks only the button that moves the week forward, on every screen.
- **Its own surface:** the week's one live issue (the booking slip) and, as today, the paper objects (telegram, Courier, ticket).
- *(My call.)* Only the control styles (buttons, fields, selects, focus, pressed states) change on every screen. Which things sit on their own surface changes only on the Office in the pilot; other screens keep their cards and panels until the rollout. The before-and-after screens of every screen are there to judge the controls.
- **The step strip** (`weekSteps`, "Office › Cards › Run") carries the orientation. Its done steps get a check and its current step a clear marker, at a size that registers at a glance. It is in the page today but hard to see; the builder finds out why.
- Respect `prefers-reduced-motion` for the pressed animation, and keep the 44px phone targets.

## How it's checked

- `measure.cjs` runs before and after on the same four screens, at both widths, with the results in the I-entry. The targets are guidance, not gates:
  - the opening at about 90 words besides the goals, half its height;
  - the Office's prose down by a third;
  - the broadcast desk's prose before the first choice under 60 words once the detail is folded;
  - the ordinary result with no sentence said twice.
- The browser checks:
  - Every check that read the old wording reads the new wording.
  - Check 150 walks the three screens and asks each screen's questions from Goals: the counter's date beside "See his terms" and the endings in the opening; the target beside the audiences in the counter week; "Your calls" absent in a week left to the booker and present when the owner changed the price.
  - It also checks that the history is on the promotion's card and not in the panel, and that the champion's line shows on the Cards when the visitor is booked.
- Screens of each, desktop and phone, for the designer.
- Every screen in the game before and after the control styles, both themes, both widths, side by side for the designer.
- The Office answers its three questions in a glance test on the screens: the slip is the only surfaced object, the price's consequence is on the price's line, and "Review cards" is the only primary.
- Check 148: one copper button per screen, raised secondaries, the accent focus ring, the step pill, nothing moving under reduced motion.
- The rent warning (check 149): a check where Lone Pine misses on Easy (with the number), on Normal (without), and on Hard (absent), and where the towns' figures add up to the loop's.
- Keyboard: the price steps, the select and the focus ring work with the keyboard alone; the steps have labels ("Lower the road price", "Raise the road price").
- A few routine weeks played on Three Saturdays and the Bids before the merge.
- `pnpm check`, then the full browser suite. Merge and publish when it passes.

## Left to the builder

- The exact words of each shortened line, within D183's rule and the sketches above.
- Whether the status lines join into one line at 390px.
- How the price row wraps at 390px: the consequence goes under the control, never beside it in a squeezed column.
- The exact edge, inset and shadow values, from the existing tokens, checked for contrast in both themes.
- The detail and link styling, from the existing `details`, `.note` and `.link` styles.
- Where a counter-week line sits when the desk has no audience estimates on that level.

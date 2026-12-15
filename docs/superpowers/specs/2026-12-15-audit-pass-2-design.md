# Audit pass 2: the Inbox, the closed Office, empty Feuds, and unavailable actions

Approved by the owner on 2026-12-15 ("Approve the design"). BACKLOG 94, pass 2: "Incomplete states: Inbox, the closed Office, empty
Feuds, actions that aren't available". Page only: no engine, rule or save-format change.

## Intent

The audit's guiding question is "what would the promoter actually be looking at or doing in this moment?" Pass 2 takes
the screens that are empty or half-finished most of the time and makes each one a desk you work at. It drops screens that
are empty destinations and paragraphs that explain the interface (two of the audit's ten patterns to stop using).

What the recon found (1440 × 900, a year from scratch):

- **Inbox.** Weeks 1–3 hold one sentence: "Nothing on your desk yet. Papers, memos and calls arrive here as the weeks
  run." By week 11 there are five pieces: four Courier clippings and one memo from Stan about Rocky Oakes's contract. The
  memo's only action opens the wrestler's file. The renewal itself is answered in a side panel opened from the top bar
  ("Answer: Renewal — …"). The pile (a list, and the picked paper lying open beside it) already exists.
- **The Office, once closed.** It shows one receipt line ("The office · tickets $1.50 · yours"), a sentence ("Changing
  the office reopens it; the week waits until you confirm.") and a Change the office button, then empty page.
- **Feuds in week 1.** There is a search box, five filter chips, "0 of 0", "No feuds match." and a paragraph of rules.
  In week 4, every row says both "Eligible by December" (Status) and "Stale by December" (December). With the Classic 48
  weeks away, the first is true but useless: each of these feuds can pay off on Feb. 23.
- **Unavailable actions.** About 38 controls can be greyed out. A few say why; most don't.

## Goals

1. Letters that need an answer carry it. They come from someone putting a question to you: a renewal, a refusal,
   underpaid wrestlers, and Stan's price suggestion. You answer on the letter, and the top bar and Home lead to it.
2. The Inbox reads as the promoter's desk. It has a masthead, the answers waiting at the top, an empty state that says
   when you're caught up, and no sentence about how mail works.
3. The closed Office is a document: the week's Office report, stamped APPROVED, listing what was actually decided, with
   a quiet way to reopen it.
4. Feuds with nothing to show say so in a sentence, not with an empty search. The rules leave the page for a help card,
   and the Status column gives a feud's real date.
5. Every unavailable action either says why, beside it, or isn't shown.

## Non-goals

- Your own desk work keeps its place: the Office, the broadcast pick, the main event call, plans, the broken-finish
  recovery, the December headliner and a fault ("That won't work").
- No new kinds of mail beyond the four above, and no change to the engine's mail (the Courier, the memos it already
  writes).
- No change to how long the Inbox keeps mail (the last three weeks).
- Feuds "organized by time" (the audit's larger Feuds idea) is not in this pass.
- No change to what any answer does. A reply on a letter records exactly the answer its panel records today.

## Anti-goals

- The same decision in two places. Once a letter carries an answer, its side panel no longer offers it.
- A flood of letters. Underpaid wrestlers follow today's call grouping: the champion's own, one wrestler's own, or the
  rest as one letter. That gives at most three letters, never one per wrestler per week.
- Dead buttons left on screen with no word of why.
- New explanatory paragraphs. Reasons are a few words beside the control; rules live in help cards.

## Constraints

- Copy rule: never "his"/"her" for wrestlers (the `pro(id)` helper or wording without a pronoun). Stan is a fixed male
  character. The visitor's own pronouns via `vp` are fine.
- Phones (360 px and up) keep working: the pile stacks, the list above the open letter, as today.
- Keyboard: the rows stay buttons with arrow-key movement. The reply slip's controls are in tab order after the letter.
- The first-week guide must keep working. While the guide leads, the top bar shows no answers owed (today's rule), and
  nothing in the guide may depend on a panel this pass removes.
- Saves made before this pass load unchanged (no save-format change).

## Approaches

- **Letters made from the owed call (chosen).** The page builds each letter from the answer owed this week, as it
  already builds the TV bid letters (`bidsMail`). While the answer is owed, the letter sits under Needs your answer.
  Once answered, it stays this week with the reply stamped on it, and after that week the engine's own mail about the
  outcome is the record. There is no engine or save change.
- *Saved as real mail.* The engine would write each letter into the week's mail and saves would keep it. That needs an
  engine version bump, a save upgrade and a harness rerun, for a permanent paper trail nobody asked for.
- Within the chosen approach, **the reply slip reuses each panel's own controls and handlers** (renewal, refusal, the
  Office's Raise, the Office's price). It doesn't reimplement them, so the answer logic stays in one place.

## The design

### 1. The Inbox

**Masthead.** Across the top of the Inbox sits a masthead with the promotion's name, "Office of the Promoter", and the
week's date (the Monday, as the top bar says dates). It replaces the tab's plain heading.

**The list, in two groups.**
- **Needs your answer.** This group holds the letters carrying a reply slip whose answer is still open, newest first.
  Each row has a stamp: "Answer owed" for a renewal or refusal (the week waits on it), and "When you're ready" for
  underpaid and prices (optional). The group appears only when it has a letter in it.
- **Earlier.** Everything else, newest first, as today, including answered letters this week. The heading shows only
  when Needs your answer is also showing.
- When a letter is waiting, the Inbox opens on the first one. Otherwise it opens on the newest piece, as today.

**The letters.** Each is a paper of the kinds the pile already draws:

| Answer | Paper | From | Re / subject | The reply slip |
|---|---|---|---|---|
| Renewal (owed) | Inter-office memo | Stan Colter | "<Name>'s contract" | The renewal panel's contents: the deal terms table, Stan's advice, Sign at the ask / Let go, and Or offer less with its fields |
| Refusal (owed) | "While you were out" slip | the wrestler, taken by the office | "Won't do the job" | The refusal panel's contents: where it hits (the mini running order), Stan's advice, the four choices |
| Underpaid (optional) | Letter | the wrestler, or "the dressing room" for the grouped one | "About my pay" / "About our pay" | The Office's Underpaid row(s): each name with its Raise, or its when-it-can-be-settled line |
| Prices (optional) | Inter-office memo | Stan Colter | "Ticket prices" | Stan's new price beside last week's, with "Keep $X" and "Go back to $Y" |

- The letter's body says the situation in the sender's voice, in a sentence or two. The reply slip under it holds the
  controls. The slip is headed "Reply" and drawn as a slip attached to the paper.
- **Renewal: the page always writes the memo** in the week the deal ends (builder check: the engine's own "Re: <Name>'s
  contract" memo is a four-week warning, already out of the three-week Inbox by then, and its result memo comes after the
  answer). The new memo's subject is "<Name>'s contract is up". If the old warning is somehow still in the pile, it stays
  under Earlier as it is.
- **Underpaid and prices when the Office is closed** (owner, 2026-12-15: "Reopen with it"). On most weeks the page
  settles the Office as the week opens, so these letters usually arrive with the Office closed. Their replies work anyway:
  - **Raise** on a closed Office reopens it with that raise drafted, and the week waits until you confirm. This is
    today's Change the office, with the raise already in.
  - **Prices.** Stan's memo says what he changed: "I've put tickets at $X; last week was $Y." "Keep $X" changes nothing
    and stamps the memo KEPT. "Go back to $Y" reopens the Office with $Y drafted, and the week waits for confirm.
  - While the Office is open (owed, or reopened), the same replies draft into it directly, as its own Raise and price
    controls do.
- **When an optional letter counts as answered** (my calls):
  - Each name on an underpaid letter is answered when its raise is in the Office's draft or answer. The name is stamped
    RAISED. Taking the raise back unstamps it.
  - A name that can't be raised this week (its deal ends within the clear weeks) shows its when-it-can-be-settled line
    in place of a Raise. It doesn't hold the letter under Needs your answer.
  - A letter leaves Needs your answer when no name on it still has a Raise to press. A letter with no raisable name
    never sits there; it goes straight to Earlier.
  - "Keep $X" on the prices memo is remembered in the browser, keyed by the run and the week. There's no save change, and
    nothing changes in the game.
  - Every other stamp is read from the week's answers and the Office's draft, so it is always true.
- **After a reply.** The page does what answering in the panel does today: the commit line, the next step, and where
  the page goes. If you come back to the Inbox, the letter is under Earlier with the reply stamped across the slip
  ("RENEWED · Mar. 3", "LET GO", "OFFERED $… · … points", "PAID $…", "FINISH CHANGED", "LEANED ON", "BLUFF CALLED",
  "RAISED", "PRICE CHANGED", "KEPT"). A reply that can be changed today can still be changed. One that can't, can't.

**Where the answer used to be.**
- The top bar's "Answer: Renewal — <Name>" and "Answer: Refusal — <Name>" open the Inbox at that letter, focused on its
  heading. So do Home's calls for those four kinds and the Roster's contract mark where it opens the renewal today.
- The step panel no longer draws the renewal or refusal. The Office no longer lists Underpaid as a section. Home's
  underpaid and prices calls open their letters, not the Office. The Office's own price steppers stay; the Raise on the Roster's Underpaid mark
  stays (it's the same raise).
- On phones, opening a letter scrolls to it, as picking a row does today.

**The empty desk.**
- When the list is empty, the desk shows a small drawing of an empty desk tray (flat art in the house style) and one
  line: "No new mail. You're caught up through Saturday, <the last Saturday played>."
- Before any week has run: "No mail yet."
- The sentence "Papers, memos and calls arrive here as the weeks run." is removed.

### 2. The Office once closed

The off-step view (Office tab and panel, once the Office is answered) becomes the **Weekly Office Report**:

```
WEEKLY OFFICE REPORT · week of Jan. 21, 1952                    [APPROVED]
Tickets      $1.50 on the road · $2.00 Saturday
Signed       …            (only when there is one)
Released     …
Turned       …
Raises       …
December     $… production, $… promotion
Announced    the … championship
Television   …
                                                    Reopen the office
```

- It is a paper document in the house paper style, with a rubber-stamp APPROVED, whose rows are the decisions actually
  taken. Tickets always show. Every other row shows only when that decision was made this week. Its contents are the
  receipt row's details for the Office, one per line, plus raises and the television answer where the Office holds them.
- "Reopen the office" is a quiet link-style button. It does what Change the office does today. The sentence "Changing
  the office reopens it; the week waits until you confirm." is removed.
- Before the Office's step (a renewal or recovery comes first), the view stays as it is today (what comes first, with
  its button).

### 3. Feuds with nothing in them

- **No feud running and none ended recently.** The search, the filter chips, the count and the table aren't drawn.
  The panel shows one sentence and the action:
  - when some pair could start one: "No feuds running." with Start a feud as the panel's one primary;
  - when no pair could: "Everyone available is already in a rivalry." Start a feud then follows the unavailable-
    action rule (section 4).
- **None running, but some ended recently.** The same sentence, then the table on the Ended filter.
- **Start a feud with no candidates.** The chooser shows "Everyone available is already in a rivalry." instead of an
  empty search.
- **The rules paragraph** under the table ("Heat is the booker's estimate…") moves into a help card, "How feuds work",
  beside the panel's heading, as the Talent and renewal help cards do. This applies in every state.
- **The Status chip's date.** A feud not yet eligible now, but eligible before the end, says its first date:
  "Eligible Feb. 23", the next payoff date already worked out. "Eligible by December" stays only for a feud whose first
  payoff date is the Classic itself. The December column is unchanged.

### 4. Actions you can't take

One rule for every control the page can disable:

- **Something this week can make it usable** (pick a winner, answer the Office, drop a feud): it stays, greyed, with a
  reason of a few words beside it, e.g. "Pick a winner first". Where a single step unlocks it, the reason is a link to
  that step's control. The reason is the control's accessible description (`aria-describedby`).
- **Nothing this week can make it usable**: it isn't drawn. That covers a scenario without that feature, a choice ruled
  out for the season, and a control that only a later week can unlock. Examples of the last: Book this feud while one of
  the pair is out injured, the commission checkbox with no dates left, Pin this plan with nothing to pin, a feud ending
  with no choice to make. The owner's rule is about this week, so these are hidden. Where the row or panel would then
  look unexplained, a short status word may stand in its place, e.g. "Out injured".
- **Steppers at a bound** (a price at its floor) keep today's greyed arrow with no reason. The bound is visible in the
  number itself.
- **Brief busy states** (while saving or exporting) are left alone.

The builder applies this to every disabled control. The inventory found 46: 25 that this week can unlock, 16 that it
can't (6 of them steppers or move buttons at a limit), 3 busy states, and 2 that are never actually disabled (the promo
editor's `enabled=false` path and `run-booker`). The 2 dead paths are removed. The full table (each control, its
condition, and a suggested reason and link) goes into the plan.

The ones met most in a normal week:
- **Lock & next** (`lock-bout`, `ideas-lock`). Its reason is screen-reader-only today; it becomes visible.
- **Lock the call** (`call-lock`). Its reason gains a link to the open step.
- **Home's waiting main event call.** "After the office" becomes a link to the Office.
- **The bout picker's booked wrestlers.** The option links to the slot that holds the wrestler.
- **Book this feud** while the Office is open. Its reason moves out of hover text and links to Review cards.

## What's left to the builder

- The empty-tray drawing (flat, small, in the art system's palette), and the slip and stamp styling, within the paper
  styles the pile already has.
- Exact letter wording, within the copy rule. Stan's memos in his voice, a wrestler's letter in plain words.
- The stamp words for each reply, keeping to the list above or close to it.
- Which existing ids the suite's checks follow. New ids for the slips: `reply-<kind>`, and keep the panels' control ids
  (`renewal-accept`, `refusal-pay`, …) on the slip so the controls are the same ones.
- Updating the browser checks that open these answers through the panel, so they go through the letter instead.

## Done when

- A year from scratch: weeks 1–3 show the masthead and the empty desk. The first renewal arrives as Stan's memo under
  Needs your answer, answered on the memo, and the top bar's Answer opens it.
- A refusal is answered on its slip. On a week the Office settled itself, an underpaid letter's Raise reopens the Office
  with the raise drafted. Stan's price memo can be kept, or sent back to last week's price, which reopens the Office.
- The closed Office shows the report with only the decisions taken.
- Week-1 Feuds shows a sentence and Start a feud, not "0 of 0". Week 4 shows "Eligible Feb. 23".
- Every disabled control in the inventory says why or is gone.
- At 360 px, 900 px and 1440 px nothing scrolls sideways.
- The full browser suite passes, and DECISIONS (D232, I352) and BACKLOG 94's status are updated.

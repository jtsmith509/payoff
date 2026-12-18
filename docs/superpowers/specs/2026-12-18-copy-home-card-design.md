# Copy pass release 1: Home and the card (Version 232)

The owner's copy deck §2 (Home) and §5 (the card and the booker), set "as written": the deck's bold lines go in word for
word, braces take the game's real values, and wrestler lines keep the pronoun rule (`pro(id)`, never "his/her").

**Why:** PAYOFF explains what the player can already see. Home and the card builder are the screens seen every week, so
they go first.

**Non-goals:** deck §3–4 and §9 (release 2), §6–8 (release 3). No change to any rule, number or forecast. No new
layout beyond removing duplicates.

## Approach

Edit the copy where it is made (the pure hub modules, `ideas.ts`, `styles.ts`, the builder in `main.ts`) and cut the
duplicates at the model, so Home draws less instead of hiding more. The alternative, a string table swapped at render,
was dropped: most of these lines are built from game values, and the deck also removes lines, which a table can't.

Release check 1 comes first: the builder's lock reason and Home's waiting links stop matching on wording. Each gets a
stable key (`winner`, `finish`, `length`, `feud-call`, …; `after-office`, `after-card`, …) and the focus target hangs
off the key. Only then does the wording change.

## Home (deck §2)

| Now | Ships | Where |
|---|---|---|
| Face-off label "Stan Colter's pick" | **Stan's pick** (the booker's first name) on the night line: **Stan's pick · Mon–Fri · 5 towns** ("The loop" goes) | `hub/model.ts` pairLabelOf, nightLine |
| "Your decision" heading, "Card in progress" line, "Continue" button; week button "Finish the card" / "Card in progress" | **Finish card** once: the week button, with no line under it. The hero keeps **Delegate…**. The heading stays for screen readers only | `hub/next.ts`, `hub/model.ts` bigLine, `ui/Home.tsx` |
| Chip "Feud heat 2.44" | **Heat 2.44**, a link to the pair's feud | `hub/model.ts`, `ui/Home.tsx` |
| Chip "Road crowd · 6,450–7,319 · 5 nights" | **Forecast for 5 nights · 6,450–7,319 paid** (a single night: **Forecast · … paid**) | `crowd-scope.ts` roadChip |
| Hottest feud tile shows the hero's own pair | That pair is skipped; the next hottest feud shows. No tile if there is none | `main.ts` hubFacts |
| "December headliner · No headliner plan yet" row and the date tile's "No headliner yet. One feud could carry it." | One row: **Lamplight Classic** · **11 weeks away** · **Choose headliner**. If the headliner left: **{name} is out** · **Replace headliner**. The date tile is drawn only when that row isn't | `hub/calls.ts`, `hub/model.ts`, `main.ts` |
| "The gate · $15,825 · a week at the gate, lately" | **Avg. weekly gate · {n} weeks** over the 2–4 weeks actually averaged; with one week, **Last week's gate**. The columns still show up to 8 | `ui/Home.tsx`, `hub/model.ts` |
| Courier: "Week 40 Harbor City sold out · See the results" | **Week 40 · Harbor City sold out**, the headline is the link; **6,648 paid · +$616 net** under it. The thin towns' View gate rows stay | `main.ts` lastWeekLine |
| "Answer: That won't work" | **Fix {what}**, named by the step that refused (Fix the card, Fix the office, Fix the renewal…), with the refusal's reason under it | `hub/next.ts` |
| "Answer: Your plans" / "A plan needs your answer before the week runs" | **Review conflict** with the plan's pairing under it; **Review plan** when the stop has no conflict | `hub/next.ts`, plan facts |
| "Answer 3 calls" / "First: …" | **Answer {name}** with **3 calls waiting** under it; the first call due still goes first. One call: **Answer {name}** with its line | `hub/next.ts` |
| "Run the week ▶" / "The week runs to its results" | **Run week ▶** | `hub/next.ts` |
| "Run the week ▶" / "Approves the card and runs the week" | **Approve & run ▶** | `hub/next.ts` |
| "Approve the card ▶" / "then the broadcast pick" | **Approve card ▶** / **Broadcast next** | `hub/next.ts` |

The deck's phone rule ("one primary action within reach") is already true of the week button: it is pinned to the
bottom on a phone and to the top bar on a wider screen. So the hero gives up its copies of that button (**Continue**,
and on a phone **Call the main event ›**). Delegate… stays where it opens its menu.

## The card and the booker (deck §5)

| Now | Ships | Where |
|---|---|---|
| "Build from the main event down, or let the booker finish the card." | Cut | `main.ts` |
| "Running order, main event first · 0 of 6 locked" | **0 of 6 locked** | `main.ts` |
| "Harbor City will forgive one on the way to the rematch. Millbrook's tired of finishes that settle nothing. It won't stand for a DQ." | **Harbor City'll take a DQ.** (a dirty finish: **…'ll take a dirty finish.**) **Millbrook's had enough.** Shown only where the game already shows town tastes | `styles.ts` crowdSay |
| Idea: "Sid Tully wins by DQ, nothing settled" + "Booker's pick" + "Sid Tully wins · DQ · 16 min" + "Sid Tully wins, but not cleanly…" | **Sid Tully by DQ · 16 min** with one **Stan's pick** mark. The reason line appears only when `reasonAdds` says it tells something new | `ideas.ts`, `main.ts` ideasBlock |
| Idea: "Give The Midnight Condor a clean win" + "Alternative" + booking + reason | **The Midnight Condor wins clean · 14 min** (no "Alternative" mark) | same |
| Escape evidence: "Boyle has escaped the last two weeks" | **That's twice he's slipped away** through `pro()` (three: **three times**). Hard keeps "keeps slipping away" with no count | `ideas.ts` ideaReason |
| "This pair's ideal length is about 16 minutes; they tire after about 21." | **Best around 16 min · Fatigue after about 21**, in the Time step and under the forecast. The stipulation minimum and the overrun warning stay | `main.ts` |
| The "Ranges:" paragraph | Moves into a help card by the forecast: **Stan estimates the match. The critic's score can differ.** The third sentence, **Official stars decide the goal.**, appears only in a story whose goal is scored in stars | `main.ts` |
| Lock reason "Choose the winner." plus a "Next: Choose the winner" link | One link, **Choose winner**, to the Winner step. The disabled Lock still names it for screen readers. Finish and length follow suit: **Choose finish**, **Choose length** | `main.ts` whyNot, nextTo |
| "Booker finishes card" + "Stan Colter books all 6." | **Let Stan book all 6** / **Let Stan book the other 4** / **Let Stan book the last bout**. Locked bouts are never offered back. The line beside it goes, and the guide's "Press Booker finishes card" follows the new name | `main.ts` |
| "Lock & next" / "Lock & finish card" | Kept, with the shortcut and the second button by the ideas | — |
| Office slip "Coming up · The Weasel's deal runs out in week 45, in 4 weeks: worth $170–$215 a week." | **The Weasel · Deal ends Week 45**, then **Estimated value · $191/week** on Easy, the range on Normal, and nothing on Hard | `main.ts` officePriorities |
| "Set this week as this plan does" (Saturdays, Bids) | **Use this week's picks**, naming what changes (**Port Adair price → $2.50**, **Vane's terms**); the Edited mark stays | `main.ts` |

## What a reason must earn

A reason stays only for a refusal, a manager's terms, last week's upset, fatigue, a payoff due, or a run of escapes. This
is `reasonAdds` as it stands. The idea buttons now apply it too.

## Tests and checks

- Unit: `hub-next`, `hub-model`, `hub-calls`, `styles`, `ideas` (new), and `feud-table` where it shares wording.
  New cases: a single week of gate history, a hottest feud that is the hero's own pair, headliner out, plan stop with
  and without a conflict, 1/2/several owed calls, all of Fix {what}.
- Browser (`smoke.cjs`, 83 lines hold the old wording): migrated to the new words. New coverage covers 0, 1 and
  several locked bouts; the five-night loop, a shorter loop and a Saturday; a TV stop week and an approve-and-run week;
  focus for a missing winner, finish, feud call and a bad length.
- Era words: none of the new lines uses a banned word; the era-words test runs as usual.
- Docs: I365 in DECISIONS, BACKLOG 99 marks §2 and §5 done.

## Rulings (mine, for the owner to check)

1. **One Finish card is the week button.** The frame's one primary stays as it is, and the hero loses its copy. If you
   want the hero's own button instead, it's a one-line swap.
2. **Stan's pick on the night line**, not on its own line over the face-off, matching the deck's mock.
3. **"Fix {what}" names the step**, because a refusal's message is a sentence and doesn't fit on a button.
4. **"Choose finish" and "Choose length"** match the deck's "Choose winner", though the deck names only the winner.
5. **Settle ideas read "{name} ends it clean"**, so the bout's job isn't lost when the pitch title goes.
6. **The help card for ranges** uses the existing help pattern, not the once-only "Got it" note.

## Folded in from the Ringside audit (owner, December 18)

These three fixes touch the same lines, so they ship in this release.

- **A01, the road's days:** the span comes from the week's actual loop nights, so the opening week reads **Tue–Fri**, an
  ordinary week **Mon–Fri**, and a one-night loop its one day. Saturday stays separate. The same helper feeds Home's
  night line and the Office's road price label.
- **A02, a missing estimate:** the forecast carries the towns it covers. A complete week reads
  **Forecast for 5 nights · 6,450–7,319 paid**. An incomplete one reads **Forecast for 4 of 5 towns · 1,910–2,780 paid**
  with **No estimate yet for Harbor City**. An unknown house is never counted as zero, and Hard keeps its words.
- **A05, the town line counts:** a mark-leaning town with one non-clean finish reads **Harbor City'll take a DQ.**
  (or **a dirty finish**, or **a draw**). With two or more it reads **Harbor City usually gives us some leeway.** A smart
  town reads **Millbrook's had enough.** No new penalty, and the existing cost figures are unchanged.

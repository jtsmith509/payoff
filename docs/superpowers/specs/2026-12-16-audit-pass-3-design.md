# Audit pass 3: daily play (Home's calls, the running order, promos, Talent)

Approved by the owner on 2026-12-16 ("Approve the design"), after answers given one question at a time. BACKLOG 94,
pass 3: "Daily play: Talent, home, booking, promos".
Page only: no engine, rule or save-format change. Two releases from this one spec.

## Intent

The audit's guiding question is "what would the promoter actually be looking at or doing in this moment?" Pass 3 takes the
screens of the weekly routine and the roster and makes them read like a promotion's working papers, not a web form. It
works against four of the audit's ten patterns to stop using: repeated generic cards, generic action labels, the same
warning repeated, and editing controls always showing.

What the recon found (Version 219, 1440 × 900 and 390 × 844; Road to December week 40 and a year from scratch week 1):

- **Home's calls.** The large panel holds the week's step (the main event call: the two portraits, Feud heat, Tickets,
  Road crowd, then Call the finish · Book every bout myself · Other ways). Beside it, "This Week's Calls" is a box of
  boxes: each call is a bordered card with an icon, a title, a line, an "OPTIONAL" or "NEEDS AN ANSWER" tag and a
  generic Open button. In week 1 the only call ("Opening prices") is the same step the large panel and the top bar
  already lead to.
- **The running order** (the Card tab once the card is set). It is already a running order (slot, the pair, winner,
  finish, minutes), but around it: a "+ Promo here" link between every two rows (ten on a six-bout card with three
  promos); each promo row carries five buttons (Switch to before …, Up, Down, Drop, Edit); every bout row carries live
  winner, finish and minutes fields and a Change link; finishes are cut off ("Time-Li…"); the same two-faces warning is
  printed in full under the main event and again under the opener.
- **The promo editor.** Opened in place at the top of the order: "no speaker yet · 3 min", a warning, Up/Down/Drop/Close,
  then nine speaker tiles; Target, Focus and Tone stay greyed ("Pick the speaker first") until a speaker is picked. Nothing
  shows what the segment will be.
- **The booker's main event.** After Stan's call (Lefty Logan vs Otto Rourke), "Book every bout myself" opens the main
  event on "The booker's pairing: Sid Tully vs The Midnight Condor": the per-slot suggestion (`suggestBout`) and the call
  (`opening.ts`) disagree. The booker's full card puts Logan–Rourke on top and Tully–Condor third.
- **Talent.** One table of 16 columns (wrestler, side, style, age, Ring, Talk, Look, Potential, Progress, Star Power,
  Record, Face, Heel, Feud, This week, Deal) with Turn and Release buttons on every row; filters (Face, Heel, In a feud,
  On the card, Unavailable, Underpaid) and a search above; tabs for Your roster, Free agents, Other promotions. Clicking a
  name opens the Talent File (the dossier) as a dialog over the table.

## The owner's answers

1. **Releases:** two. Release 1 is the weekly routine: Home's calls, the running order, the promo editor. Release 2 is
   Talent. One spec, so the screens share one vocabulary.
2. **Editing a bout:** the row reads as print; clicking the row opens it in place (winner, finish, time, Change); opening
   another closes it; Escape closes it.
3. **Adding a promo:** on the open row ("Promo before", "Promo after"), plus one "Add a promo" at the foot that puts it
   after the main event. Promo rows open the same way, with Up, Down and Drop inside.
4. **The promo preview:** a segment slip with a quoted line, filling in as each choice is made.
5. **Release 1 playback:** approved as played back (below).
6. **Talent's selected wrestler:** a panel beside the table; the Talent File stays, opened from the panel.
7. **Talent's first view:** Booking, then whichever view was last used (kept in this browser); the Underpaid filter goes
   straight to Contracts.
8. **The running order's direction** (after the builder check): main event on top, as today, like a poster's bill.
   "After the main event" is therefore above it, and "Add a promo" sits at the top of the list.

Calls I made after the builder check (marked *my call* where they appear below): Change keeps today's swap and move
section; the big card's Blowoff and Title boxes move into the open row; the large panel always carries the action for
whatever holds up the week, phones included; the booker's main event follows Stan's whole call (pairing, winner,
finish) as he made it; Talent rows on a phone lose the ⋯ menu and the on-row Raise.

## Goals

1. Home says what is yours to decide this week and what is other business, and every row does what it says.
2. The set card reads as a printed running order; editing is there on demand, one bout at a time.
3. Adding and arranging promos happens where you are on the card, not from ten links.
4. Booking a promo shows the segment you are making, as you make it.
5. The booker speaks with one voice: the builder's suggested main event is Stan's call.
6. Talent opens on what you look at while booking, gives other lenses for scouting and contracts, and acts on one
   wrestler at a time.

## Non-goals

- The bout-by-bout builder's own steps (pairing, winner, finish, length, Lock & next), the call panel, the Office, Feuds,
  the Inbox and the match show are unchanged, apart from where a row opens from the running order.
- No new promo rules, effects or placements: the slip shows what the existing promo booking already records.
- No new talent data. Views use only what the roster rows already hold.
- Home's tiles (Top star, Hottest feud, The gate, The big date) and the large panel's contents are unchanged, apart from
  the heading and what moves beside it.
- Other promotions (locked) is unchanged.

## Anti-goals

- The same decision in two places: a call that holds up the week is offered once, under Your decision.
- Controls on every row again by another route (hover-only controls on desktop with nothing on a phone, for instance).
- Quotes that read as the game explaining itself, or that use "his"/"her" for a wrestler.
- A panel that hides the roster on a laptop: the table stays readable beside it at 1280 px and up.

## Constraints

- Copy rule: never "his"/"her" for wrestlers (the `pro(id)` helper, which picks by division, or wording without a
  pronoun). Stan is a fixed male character. The visitor's own pronouns via `vp` are fine.
- Phones (360 px and up) keep working, with no horizontal page scroll, and taps of at least 44 × 44 px on what is new.
- Keyboard: every row that opens is a real button with `aria-expanded`; Escape closes an open row or the panel and gives
  focus back to what opened it; the views are a tablist with arrow keys, Home and End.
- Reduced motion: opening and closing are instant when motion is off.
- Pass 2's rule holds: an action that can't be taken says why beside it, or isn't shown.
- Ids the browser suite relies on may change; each changed check gets a ledgered ruling, and the checks keep pinning the
  behaviour, not the old markup.

## Approaches

- **Chosen: rework in place, pure pieces in small modules.** New tested modules hold what can be pure (Home's two lists,
  the running order's row lines and grouped warnings, the promo slip and quote pick, Talent's view columns and the
  remembered view); `main.ts` rewires the screens to use them. Same pattern as passes 1 and 2.
- *Rejected:* a component rewrite of the page (risks both releases for nothing the player sees); a per-screen release
  train (the owner chose two releases).

## Release 1: the weekly routine

### Home: Your decision and Other business

- The large panel gets the heading **Your decision**. It holds the step that holds up the week, as today.
- *My call:* the panel always carries the action for that step, on a phone too. Where it is passive today ("First:
  Opening prices", a renewal, a recovery, the Office first), it gains one button that opens that call ("Open the Office
  ›", "Answer Rocky Oakes ›"); on a phone the main event call's button is "Call the main event ›". So the step is never
  also a row in a list, at any width.
- Any other call stamped as needing an answer this week ("owed": a renewal, a refusal, a fault, a recovery) that is not
  the panel's step is listed under the panel, inside Your decision, as a row: "Also needs your answer · Renewal — Rocky
  Oakes ›". A call is never also under Other business. (Today's call order puts owed answers before the cards step, so
  this list is usually empty; it exists for weeks with two owed answers.)
- Everything else (optional and waiting calls) is listed under **Other business**: one box, rows divided by rules, no
  card inside the box, no "OPTIONAL" tag (the heading says it).
- Each row is one button: icon or portrait, the title, the line, and the action in words at the right ("Review pay ›",
  "Choose a headliner ›", "Read the letter ›"). The action word comes from the call's kind; no row says "Open".
- A waiting call ("After the office") reads as a row with its reason and no action, as pass 2 left it.
- When Other business is empty it is not drawn.
- Phone: the same two headings, stacked; rows full width.

```
YOUR DECISION                                   OTHER BUSINESS
[ Lefty Logan  VS  Otto Rourke ]                (o) Underpaid — The Weasel       Review pay ›
  Feud heat · Tickets · Road crowd               (T) December headliner           Choose a headliner ›
  Call the finish · Book every bout myself           No headliner plan yet

YOUR DECISION  (a renewal week)
[ (o) Rocky Oakes wants a new deal ]
  Answer Rocky Oakes ›
Also needs your answer · Recovery — Sid Tully ›
```

### The running order

Applies to every set card (the loop card and a big night's card), wherever it shows as the running order.

- **Direction.** Main event on top, opener at the foot, as today (the owner's answer 8). "After" a bout is the row
  above it; "before" is the row below. Up and Down move a promo up or down the list as shown.
- **Rows read as print.** A bout row: slot label (MAIN EVENT, SEMI, THIRD … OPENER), the pair (the main event in display
  type as today), then winner · finish · minutes as plain text at the right. Finishes are spelled in full and may wrap
  ("Time-limit draw"). The row's quiet line keeps today's marks (your call, feud weeks, stipulation, special attraction).
- **One row opens at a time.** The whole row is a button (`aria-expanded`). Opening shows, under the row: the winner,
  finish and minutes controls (today's), Change, Promo before and Promo after. Opening another row closes this one;
  Escape or clicking the row again closes it, focus back on the row.
- *My call:* Change keeps today's behaviour on a set card: it shows the bout's job, the Replace/trade choices for each
  wrestler and Move up/Move down, now inside the open row. No new route into the builder.
- *My call:* on a big card, the Blowoff and Title boxes and their reason notes move into the open row; the closed row
  shows them as print marks in its quiet line ("blowoff", "title"). The Easy level's centre line stays on the row's
  quiet line.
- **Promo rows** read as print too: "PROMO  Otto Rourke on Lefty Logan · sells the match · 3 min · after the main
  event". Opening one shows the promo editor (below) with Up, Down, Drop and the switch of place (before/after the
  neighbouring bout) inside it.
- **Adding a promo.** Promo before / Promo after on an open bout insert a promo there (below / above the bout) and
  open it. One "Add a promo" at the top of the running order, above the main event, inserts one after the main event
  and opens it. No "+ Promo here" links remain.
- **Warnings once.** A warning that applies to several rows is said once, above the order, naming the rows as links that
  open them ("Two faces in the main event and the opener: with nobody to boo, the crowd holds back (×0.85). …"). A row
  carries a short mark (⚠) and nothing more.
- **Problems open the row.** A row with a problem (a promo with no speaker, a bout over time) shows it on its line; "Go
  to it" from the bar or the forecast opens that row.
- **Phone:** the pair on one line, winner · finish · minutes on the next; the open row's controls stack below it.

```
Add a promo
  PROMO     Otto Rourke on Lefty Logan · sells the match · 3 min · closes the show ›
MAIN EVENT  LEFTY LOGAN vs OTTO ROURKE        Lefty Logan · DQ · 20 min      ›
SEMI        "Sunny" Sam Hale vs "Red" Gil Boyle   Hale · Dirty · 7 min ⚠     ›
            [Winner ▾] [Finish ▾] [7 min]  Change · Promo before · Promo after
```

### The promo editor and its slip

- At the top of an open promo: the **segment slip**, period type on paper.
  - The kind, set in type: **RINGSIDE INTERVIEW** when there is a target, **IN-RING ADDRESS** without one. When the
    promo opens or closes the show, the slip says so ("Opens the show", "Closes the show").
  - The speaker's portrait, and the target's facing it when there is one; empty frames until chosen.
  - A quote in the speaker's voice, chosen by focus (self / the match) and tone (gets over / heat), with or without a
    target, from a small authored set: at least six lines for each of the eight combinations. The pick is fixed by the
    promo's id, so the same promo always shows the same line. Before focus and tone are chosen, the quote reads as a
    blank rule. Lines use names, "I" and "you", never "his"/"her" for a wrestler.
  - Under the quote, what it does: "sells the match · heat · 3 min · after the main event" (today's promo words).
- Below the slip, the existing steps (Speaker, Target, Focus, Tone) as today; the slip fills in as each is chosen.
- The Up, Down, Drop and switch-place controls sit on one line under the slip; Close shuts the row.

```
┌ RINGSIDE INTERVIEW ─────────────── after the main event ┐
│ (Rourke)  →  (Logan)                                     │
│ "Logan, you got lucky in Bay Port. Saturday, luck runs   │
│  out."                                                   │
│ sells the match · heat · 3 min                           │
└──────────────────────────────────────────────────────────┘
```

### The booker's main event

- When the week's call has named a pairing, the builder's main event offers that pairing as "The booker's pairing"
  (Stan's call), not the per-slot suggestion. Other slots keep today's suggestion. If the called pair can't be booked
  (a wrestler now out), today's suggestion stands.
- *My call:* the booker follows his whole call. Once that pairing is booked, the winner and finish steps mark Stan's
  called winner and finish as the booker's choice, not the per-pair suggestion.
- *My call:* "the booker's pairing" is Stan's call as he made it. If the player changed the pairing, winner or finish
  before choosing "Book every bout myself", the builder still marks Stan's original as the booker's; the player's own
  choices are theirs to make again.

## Release 2: Talent

### Views

A tablist above the table: **Booking · Scouting · Contracts · Performance · All attributes**. Every view keeps the
wrestler column (a larger portrait than today, the ring name, the real name under it when different, and a face or heel
marker), search and filters, and sorting by any column.

| View | Columns (all from today's roster rows) |
|---|---|
| Booking | Style, Star Power, Feud, This week (on the card / out / suspended), the grade for the current side |
| Scouting | Age, Ring, Talk, Look, Potential, Progress |
| Contracts | Pay and points, deal to week, underpaid mark |
| Performance | Record, Star Power, Face grade, Heel grade |
| All attributes | today's columns, without the row buttons |

- Opens on Booking the first time; after that on the last view used, kept in this browser (a per-viewer convenience; it
  never touches the save). The Underpaid filter switches to Contracts.
- Free agents use the same views where their data exists (Scouting, Contracts, All attributes) and their own Booking
  view (style, Star Power, asking pay).

### The selected-wrestler panel

- Clicking a row (or Enter on it) selects the wrestler; the row is marked selected; the panel on the right shows:
  a large portrait, ring and real name, the side marker and grade, this week's status, the deal (pay, points, to week,
  underpaid), and the actions that fit: Turn heel / Turn face, Raise (to the Office), Release, Start a feud with…, and
  for a free agent Sign. Each follows pass 2's rule (a reason beside it, or not shown).
- "Open Talent File" opens today's dossier dialog.
- No row carries Turn or Release buttons any more.
- Nothing selected: the panel shows the roster's summary line (this week's roster changes, as today) and "Pick a
  wrestler".
- Phone: no panel beside the table; selecting opens it as a full-width sheet with a close button; the rows keep the
  Management-at-360 layout. *My call:* the rows lose the ⋯ menu (Turn, Raise, Release) and the on-row Raise shown with
  Underpaid on; those actions live in the sheet, as on a laptop. The phone checks that use the ⋯ menu are rewritten to
  select the row and act in the sheet.

```
TALENT  [Booking] Scouting  Contracts  Performance  All
(o) The Iron Stranger  ◆face  All-rounder  672  —     on the card │ (O) THE IRON STRANGER
(o) Rocky Oakes        ◆face  Technical    647  feud  —           │  Stan Webb · face · A-
                                                                   │  On the card · $142 · 1.87 pts to wk 43
                                                                   │  [Turn heel] [Raise] [Release]
                                                                   │  Open Talent File ›
```

## Testing

- Unit tests for each pure module: Home's split (owed vs other, no call in both, action words by kind); the running
  order's row lines and grouped warnings; the promo slip (kind, opens/closes, words) and the quote pick (fixed per id,
  every combination has six lines, no "his"/"her"); the builder's main event offer after a call; Talent's view columns and
  the remembered view.
- Browser checks per release, written to fail first: Home's two headings and row actions; one row open at a time,
  Escape, Promo before/after and Add a promo; the slip filling in; the booker's main event after a call; Talent's views,
  the remembered view, Underpaid to Contracts, the panel and its actions, the phone sheet.
- The full browser suite passes before each merge.

## Left to the builder

- Exact markup, class names and ids; CSS within the house style (paper, ink, Big Shoulders for type).
- The action word for each call kind, within "verb + object".
- The quote lines themselves, in the era's voice, within the rules above.
- Which existing Home and builder functions to split into the new modules.

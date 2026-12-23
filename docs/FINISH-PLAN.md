# Close the small gaps (plan, D181)

**Status (2026-12-23) · Built.** Release 1 is in I250. I444 completes the page work in releases 2 and 3, including the resume details from I264. The separate D179 bookkeeper's letter still depends on the frequency study. The designer's answers are recorded at the end.

**The finding (from a playtest of 0.41.0).** Payoff feels less finished where the player has to wonder **what just happened, whether it saved, or what to do next**. Close those gaps before adding art or systems.

**The test for the first release.** Play one week from a fresh save, then:
- reload;
- open the main event's result;
- set the December headliner.

Each link should land on the right record, each confirmation should say what it commits, and Continue should return to the stage you expect.

## What the game does today

| # | Item | Today | Where |
|---|---|---|---|
| 1 | **Open bout** | Scrolls the results screen down to the first night the bout ran and flashes its row. It opens nothing, and nothing brings you back to the recap. The Show File and the Books' week report can open a night, but not a bout. | `showBout`, `showNight`, `callLines` |
| 2 | **Lay it out** from the headliner shortlist | Carries the pairing but not the Classic. The Ends at choice defaults to the *earliest* big show the feud will be old enough for (`endOptions[0]`), which is why the tester saw Week 47. The start is always this week, not the shortlist's best start. **Make it the headliner** already targets the Classic. | `openShortlistFeud`, `endOptions` |
| 2 | Town results | Already open the Books on those towns (Circuit returns). | `openFile('books', towns)` |
| 2 | Contract reminders | The Office's "{name}'s deal runs out…" links to the whole Talent tab. The Inbox's deal memo has no link at all. Neither opens the wrestler's file. | `officePriority`, `inboxFile` |
| 3 | **Feud timing** | The board and the detail compute "can end" differently. The board says **Can end now** once a feud is four weeks old, even with no big show this week. The detail names the next big show where it can actually end (**Can end week 43**). The board also works out whether a feud will be stale by December but never shows it, so a feud can read **Ready by December** and **Fresh** while the detail says **Stale by then**. | `feudOutlook`, `feudRows`, `feudsFile`, `feudPath` |
| 4 | **What a button commits** | The Office bar lists your changes ("Your changes: tickets $2.00 (office $1.75)."). It doesn't show the December money committed. **Booker finishes card** explains what it keeps only once a bout is locked ("Your main event is locked. The booker fills 5 bouts."), and that line is in the bar's status, not beside the button. | `changeText`, `commitLine`, `handoffLine` |
| 5 | **Saving** | Saves silently. The only sign is the Main menu button's tooltip ("Your game is saved"). Load Game rows already show promotion · scenario · difficulty · week · stage · territory. **Import** is on Load Game; **Export** is in Save as… in the game. | `continueFromResults`, `loadScreen`, `saveAsDialog` |
| 6 | **Keeping your place** | Roster sort and filters are kept and saved. The search is kept for the session. **Show more** resets on every draw, so a file opened from the second page loses its row on close. The selected week in Feuds is kept. In the Books, the opened town histories close whenever you leave the tab. | `listState`, `simTable`, `openFile` |
| 7 | **Keyboard** | Ctrl+Enter locks a bout (the only shortcut hint), and focus then goes to the next bout's title, not its winner. Esc closes a file and returns focus to the name that opened it. Esc on another tab goes back to This week. | `lock`, `focusAfter`, the keydown handlers |
| — | The last result | Every feud row already keeps its last result ("{winner} won, {finish} ({week})"). It shows on the Feuds board, the feud's detail and the Book a Feud preview, but not in the bout editor where the next call is made. | `FeudRow.last`, `#bout-feud` |

## Release 1: land where you meant, say what it commits

1. **Open bout opens the bout.**
   - A bout record over the results: the pairing, then **your call** (winner and finish) at the top, then the nights it ran, grouped, with town, crowd and stars.
   - Closing it returns to the recap where you were, with focus back on **Open bout**.
   - The same record opens from the Feuds board's last result. *(Built.)* From the Books' week report: moved to release 2, with the Books' remembered place.
2. **A link carries what you meant.**
   - **Lay it out** from the Lamplight Classic shortlist fills in the pairing, the Classic's week (51) and the shortlist's best start.
   - The rule everywhere: a link from a town opens that town (already true); a link from a contract opens that wrestler's file; a link from a feud opens that feud.
   - The Office's deal reminder becomes **Open {name}'s file**. The Inbox's deal memo gets the same link.
3. **One vocabulary for feud timing,** computed once and used on the board, the detail, Matchups, the bout header and the headliner shortlist:
   - **Eligible for a payoff:** old enough (four completed weeks).
   - **Next payoff date · Oct. 25:** the next big show where it can actually end.
   - December's two separate facts: **Eligible by December** (old enough by the Classic) and **Fresh in December** / **Stale by December** (heat at the Classic).
   - The board's status comes from the same projection as the detail, so the two can't disagree.
4. **The button stays short, and the line beside it says what it commits.**
   - The Office: **Tickets $2.00 → $2.25 · $1,395 committed to December** (the changes as before → after, then the December money).
   - **Booker finishes card:** "Keeps your 1 locked bout. {Booker} fills the other 5." beside the button, before anything is locked ("{Booker} books all 6.") as well as after.

**Tests:** one browser check plays the acceptance path above:
- a fresh week;
- a reload, then Continue lands on the expected stage;
- Open bout lands on the main event and closes back to the recap;
- the shortlist's Lay it out shows the Classic;
- the board and the detail agree on a feud's payoff date;
- both commit lines read as above.

## Release 2: saved, remembered, by keyboard

**Built in I444.** Empty bouts still need a pairing first. Lock & next offers the next booking action by keyboard until there are two wrestlers. The Roster and Books remember places only within the current game session. The Roster shows its full list. Start a feud still uses Show more.

5. **Saves you can see.**
   - After the week's write succeeds: **Week 41 saved · at the Office**, quietly in the bar's status.
   - Load Game leads with promotion, scenario, week and stage on the first line.
   - **Export save** and **Import save** sit together on Load Game, with Export also kept in Save as….
6. **The game remembers where you were looking.**
   - Roster: **Show more** is kept with the sort and filters, and closing a file restores the row and its scroll position.
   - The selected week in Feuds stays selected (already true).
   - The Books: the selected night and the opened town histories survive a visit to another tab.
7. **A whole booking by keyboard.**
   - After **Lock & next**, focus goes to the next bout's winner.
   - Esc closes a file and returns to the wrestler who opened it (already true; kept under test).
   - Shortcut hints sit beside their actions: Esc on a file's Close.
   - A browser check books a complete card without the mouse.

## Release 3: three touches of personality

**Built for the existing notes in I444.** The books note starts with cash on hand. The existing venue and price reports already cite the crowd. A rematch counts nights only where the report identifies both wrestlers.

- **Staff notes with a point of view.**
  - The bookkeeper (D179's named office character) starts with the figure: "156 paid against 177–243 expected. Check the last visit before changing the price."
  - The booker starts with the booking call.
  - The venue man tells you what the crowd said on the way out.
  - One specific observation replaces generic advice.
- **The game remembers what you did.** When a pairing comes up again, the bout editor shows **Last week · Logan won dirty on all five nights**, from the feud's last result, beside the next decision.
- **Quiet screens say when to look again.**
  - Inbox: **Nothing new. Check back after the next show.**
  - A town with one recorded visit: **1 visit on file**, next to the comparison.

## Questions for the designer

1. **Where does Open bout land? (answered)**
   - **A bout record over the results:** your call at the top, then the nights grouped; closing it returns to the recap.
   - Declined: the Books' week report opened at the night (organised by night, so the nights aren't grouped) and the Show File (big shows only today).
2. **Which words for feud timing? (answered)**
   - **The tester's:** **Eligible for a payoff**, **Next payoff date · Oct. 25**, and **Eligible by December** with **Fresh in December** / **Stale by December**. They replace every "Can end".
   - Declined: keeping "Can end" with the two made to agree, and "Ready to blow off" / "Next blowoff".

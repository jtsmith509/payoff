# The front end as a game's front end (BACKLOG 94, pass 1): New Game, Settings, Continue, Save As

**Status:** design, from the owner's answers on 2026-12-15. Load Game, the first screen of the pass, shipped as Version 216 (D229, I349).

## Why

The owner's audit of 0.67.0 says "this still feels like a website". Every screen should answer one question: *what would the promoter be looking at, or doing, at this moment?* Pass 1 covers the front end, where a player lands before any wrestling happens. Load Game now has its own layout: saves listed on the left, the selected one as a poster on the right. This pass gives the other four front-end screens the same game-like look.

**Goals**
- New Game is a campaign catalog.
- Settings is an options screen.
- Continue resumes your game.
- Save As is a save screen with slots.

**Non-goals**
- No engine, constants or save-format changes.
- No new scenario rules.
- The title painting and menu layout from D222 stay as they are.
- Playtests and replies stay below the title.

**Anti-goals.** The audit's ten patterns:
- repeated generic cards
- facts strung together with middle dots
- paragraphs explaining the interface
- generic action labels
- empty destinations
- the same warning repeated
- editing controls always showing
- decorative badges
- more than one primary action
- page width standing in for composition

A screen that ships with any of these has missed the point, even if it works.

## Approaches considered, and the owner's picks

| Screen | Considered | Picked |
|---|---|---|
| New Game | (a) Two columns like Load; (b) keep the large painting and pick from a strip of thumbnails; (c) keep D225's Storylines menu, restyled | **(a)** |
| Settings | (a) A full options screen with tabs; (b) a tidier pop-up | **(a)** |
| Continue | (a) Resume at once, with a line on the title naming the game; (b) resume at once, with no line; (c) keep the card (D222) | **(a)**, with the card kept only where resuming isn't safe |
| Save As | (a) A save screen: New save plus this career's saves to save over; (b) tidy the pop-up, always a new save | **(a)** |

Picking (a) for New Game reverses D225's "storylines behind one menu". Picking (a) for Continue reverses D222's "Continue opens a menu", except in the unsafe cases below.

## New Game (replaces `setupScreen`'s scenario part)

Two columns at 900px and wider, using the same grid and look as Load Game (`.load-screen`, max-width 1080px).

**The header.** PAYOFF and "New game" on the left, ← Back on the right. The Storylines menu button goes.

**The left column: the catalog.** A list of radio rows inside a `fieldset` with legend "Choose a campaign". Radios and the keyboard keep working: arrow keys move between rows, as radios do today.
- Row 01 is A Year From Scratch.
- A small label, "Or start from a storyline · Beta", sits above rows 02 to 07, in the registry's order. Every storyline's `badge` is "Beta scenario", so it is said once here, not on each row.
- Each row shows:
  - a two-digit number;
  - the title, in the poster face;
  - one line: the scenario's `pitch`;
  - its length, a fact: "13 weeks", or "Year after year" for the sandbox, worked out as `endWeek − firstWeek + 1` from each scenario's data.
  - The audit's "shared information said once" applies: "The 1950s" is true of every row, so it goes in the right column's kicker, not on each row.
- The selected row is marked as on Load Game.
- Radio ids stay `scenario-<id>`.

**The right column: the selected campaign.**
- At the top, the scenario's painting: `scenarioScene(sc)`, as today, which is the arena on the Classic's night or an empty hall, by scenario. It changes with the choice. Under the title sits the scenario's `span` ("October to December, year one").
- Over or under the painting: a kicker ("Sandbox · The 1950s" becomes "The 1950s"), the title, and the `challenge` line.
- The `description` as one paragraph.
- "How it's scored" or "Victory conditions", as now: a `details`, closed.
- **Career setup**, always showing:
  - Difficulty: the segmented control, id `difficulty`, as today.
  - For scenarios without an authored style: "What you feature" and "How you build the roster", the two segmented controls and their one-line notes, as today.
  - "Show me around my first week", the checkbox (`guide-on`), where the scenario offers the guide.
- **Advanced**, a `details` closed by default:
  - Territory number (`#seed`), with its help line;
  - Random territory (`#random-territory`).
  - Advanced opens by itself when the territory number has an error, as Customize does today.
- One primary action: the scenario's `startLabel` ("Go to the draft →", "Start Road to December").
  - The confirmation for replacing a game in progress (`confirmReplace`) is unchanged.

**On a phone (below 900px).** One column: the catalog list first. Choosing a row opens its details right under it, the way Load Game opens a save in place. The start button stays in the bottom action bar, as now.

**What goes.** The `#story-menu` details and its summary; the `#customize` wrapper; the repeated "The 1950s · Beta scenario" line on every row.

## Settings (replaces the Settings & info dialog)

A screen of its own (`screen === 'settings'`, reached from the title's link, which is renamed **Settings**). It uses the title's navy colouring: "the system itself: restrained navy menus". ← Back returns to the title and puts focus back on the Settings link.

**Desktop.** Tabs down the left, a pane on the right. On a phone, the tabs become a row across the top. The tabs are a real tablist (`role="tablist"`, arrow keys move between tabs, Home/End jump to the ends).
- **Options** (opens first). A heading, "Presentation". Then:
  - **Sound**: a switch (`#sound-toggle`, `role="switch"`, `aria-checked`), with the line "The bell, the crowd and the cues in the match show."
  - **Motion**: a switch (`#motion-toggle`), with the line "Scenes play once, then hold still." when on, and "Scenes are drawn still." when off.
  - Both are kept in this browser, as now.
- **About**:
  - the build stamp (`#build-stamp`);
  - the privacy line (`#privacy-note`, with today's two versions of the wording, for testers and everyone else);
  - the copyright;
  - for a signed-in tester, the tester line and, for the owner, Reports and testers.
- **Credits**: today's credits text, shown in full in the tab instead of folded.
- **Feedback**: today's feedback link, or the Give feedback button for testers (`#feedback-title`).

The ids above stay as they are, so the checks keep their selectors. The `#title-info-dialog` goes.

## Continue

The title's Continue button (`#continue`) resumes the autosave at once by calling `continueAuto()`. Under the menu buttons, one quiet line (`#continue-what`) names what it resumes: the promotion's short name, then the week and year, for example "HCW — Week 40, 1952". A finished run reads "HCW — the final paper". The line uses `infoParts()`. It is not a dotted string of every fact.

**The card stays only when resuming isn't safe or isn't plain.** In these cases Continue opens the "Your game" card (`#continue-menu`) as today:
- The save will be rebuilt on this version (`saved.info.status === 'rebuild'`). The card says so.
- Other failure states already have their own handling, and Continue isn't offered for them: the autosave is damaged (the `rare` warnings), or it's an older game that can't be continued (`#autosave-old`). These stay as they are.

The "Other saves" link in the card stays. When there's no card, Load Game is right beside Continue.

## Save As → the save screen

The menu's "Save as…" (`#save-as`) and the end-of-run "Save or export" buttons open the same dialog (`dialogFor = { kind: 'save' }`). Its content becomes:

1. **A small poster.** The crest, the promotion's name, the week and year, and on a second line the scenario and the step. It's built from `infoParts()` like Load Game's poster, at a smaller size. This replaces today's dotted `infoLine`.
2. **New save.** The Name box (`#save-name`, prefilled as today) and one primary **Save** (`#save-confirm`). This writes a new slot, as today.
3. **This career's saves.** The saved slots whose game key (`gameKey`, from `load-list.ts`) matches the running game's run id, newest first. Each row shows the save's name and when it was saved (`playedWhen`).
   - Choosing a row, then **Save over it** (`#save-over`), asks first: "Replace “<name>” with this week?" with **Replace** / **Keep it**.
   - Replace writes the current game into that slot's id. It keeps the slot's name unless the Name box was edited away from its default, and sets `savedAt` to now.
   - With no earlier saves, this part doesn't show.
   - The autosave and backups are never listed here.
4. **Export to a file…** (`#export-current`) as a quiet link at the foot. The hidden-ratings line ("The file is the whole game, including wrestlers' true ratings your office can't see.") shows only once Export is pressed, next to its status (`#export-status`), as on Load Game.

The notices after saving are unchanged ("Saved as …", and the no-room message). For an overwrite the notice reads "Saved over “<name>”."

Overwriting goes through the same `writeSlot` path, so held backups and the room checks still apply. If the write fails, the old slot is left as it was: the existing slot write is atomic (R7-P1).

## Constraints

- No new information in the save format; `writeSlot` takes an existing id.
- Copy rules: no "his"/"her" for wrestlers. Stan is the booker. No model IDs anywhere.
- Accessibility:
  - The New Game radios keep their group and keyboard behaviour.
  - The Settings tabs follow the tab pattern, and the switches use `role="switch"`.
  - The Save As overwrite confirmation is focusable and Escape-safe.
  - Phone width is 390px, with no horizontal scroll.
- Every browser check that touches these screens is migrated to the new selectors in the same release. That includes `#story-menu-summary`, opening `#continue-menu` from Continue, and `#title-info`. The smoke helper `openMenu`'s Storylines step is removed.

## Calls I made (the owner can correct any)

- **Length, not a difficulty rating, on each catalog row.** The audit lists "length and difficulty". Scenarios have no authored challenge rating, and the player's difficulty is chosen in Career setup. Inventing a rating would need new tuning data. Recorded as a follow-up.
- **The title link becomes "Settings".** About, Credits and Feedback live inside it.
- **"Booker assistance" from the audit means the existing "What you feature" and "How you build the roster" choices,** shown in Career setup. No new option is added.
- **Save over is limited to this career's saves.** Overwriting another game's save from inside a game would be surprising.
- **The rebuild case keeps the card.** It's the one resume that changes something before you see it.
- **Arrow keys in the catalog select, as native radios do.** The right column follows each arrow press, and focus stays on the chosen radio across the re-render.
- **The Continue line uses the full promotion name** from `infoParts()`: "Harbor City Wrestling — Week 40, 1952". The short name would mean parsing the whole save on every title render.
- **A one-click resume that fails behaves as Resume does today.** `continueAuto()` sets `rejectedSave`, and the title shows the "couldn't be loaded" panel. "Read the final paper" resumes at once too.
- **Save As hides "This career's saves" when the running game has no run id.** `gameKey` is null for it, so there's nothing to match.
- **Save over writes the same `saveText(game)` as New save.** The slot keeps its name unless the Name box differs from its prefilled default.
- **Settings opens on Options every visit.** The chosen tab survives re-renders, such as flipping a switch, until you leave. The title link keeps the id `#title-info`, so focus-return, feedback and Reports keep working.
- **The demo and tester gating mirror today's.** The demo shows the same catalog New Game shows it now. Tester-only items (the tester line, Reports and testers, Give feedback) appear only for signed-in testers.

## Left to the builder

- Exact spacing and type sizes, within Load Game's look.
- Whether the poster is shared code with Load Game's `.save-poster` or a small variant of it.
- How the switches are drawn, within the existing control kinds (UI polish T1).

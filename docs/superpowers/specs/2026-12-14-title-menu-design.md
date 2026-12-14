# The title on one screen (short design)

*Approved by the owner 2026-12-14 ("Approve, build it").*

## Intent

The owner, looking at the title on payoffwrestling.com: "The vertical stacking seems like a waste of screen space. Also, 'continue' should bring up a menu, not show the details on the screen. It's too messy. Get rid of the fine print at the bottom." The title should read as one screen — the painting, the name and the way in — with nothing to read before you play.

## What changes (the owner's decisions)

- **The menu sits on the painting.** On a wide screen the buttons go on the painting's plain right side, under PAYOFF and the tagline: Continue · Load Game · New Game, then a small **Settings & info** link. The title fits in the window with no scrolling. On a phone (wherever the cover already drops under the painting) it stacks: painting, cover, buttons.
- **Nothing is printed under a button.** The line under Continue (scenario, difficulty, week, booking, territory) goes.
- **Continue opens a menu** (the owner chose "Your game + Resume"): a small card naming your game (promotion, scenario · difficulty, week and date, and the "rebuilt on this version" note when it applies), a primary **Resume** button, and an **Other saves** link to Load Game. A finished game's paper still due: the button on the title reads "Read the final paper" as today, and the card's primary reads the same.
- **The fine print at the bottom goes.** Copyright, the feedback link, the build number, the privacy line, the Motion toggle and Credits move into the **Settings & info** panel, in that order of use: Motion (and Sound when the match show lands), Feedback, then the build, privacy, copyright and Credits. A signed-in tester's line ("Signed in as … · Reports and testers") goes there too.
- **Beta testers' playtest list and replies stay below** the title, as today.

## My calls (the owner can correct them)

- The card and the panel are `<dialog>`s like the page's others: Escape and a Close button shut them, focus goes to Resume (the card) or the Motion toggle (the panel) on open and back to the button that opened them on close.
- Play Demo's and Resume roster draft's printed lines go too; each becomes the button's tooltip (`title`) so nothing is lost for the curious.
- The rare states — the last game can't be continued (Export original / Start over), the roster-draft notice, a damaged autosave's Discard — show in the same column under the buttons when they apply; they are warnings, not fine print.
- The existing ids stay on what moves (`#motion-toggle`, `#feedback-note`, `#feedback-title`, `#build-stamp`, `#privacy-note`, `#tester-line`, `#owner-open`, `#credits`; `#title-foot` on the panel's body) so the suite moves with one extra click; new ids: `#continue-menu` (the card), `#resume`, `#other-saves`, `#title-info` (the link), `#title-info-dialog` (the panel).
- Opening Feedback or Reports from the panel closes the panel first (one dialog at a time).

## Approaches

1. **Menu on the painting, details behind Continue, fine print in a panel** — chosen: one screen, the save's details one tap away, nothing lost.
2. Drop the fine print outright (the owner was offered it, chose the panel): saves a link but loses the Motion/Sound settings' home and the build number testers quote.
3. Continue merges with Load Game (offered, not chosen): one fewer button but the commonest action — back into your game — needs a pick from a list.

## Non-goals

No change to Load Game, New Game's setup, the painting or its crop (D217), or the save rules behind Continue (`continueAuto` reads the autosave when Resume is pressed, as Continue does today).

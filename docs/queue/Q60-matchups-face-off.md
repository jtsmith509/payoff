# Q60 · Matchups as a face-off, not a table

**Lane** Build · **Branch** `queue/q60-matchups-face-off` · **Version** 319 · **Decision** I452 · **Browser checks** 1220–1229

## Why

The owner, on the Cards screen: "The Matchups Page needs the same UI/UX improvements as the Pick Wrestlers page, with showing the two portraits larger, details about the match, etc. Again, I like this experience better than the table/spreadsheet."

They approved [the sketch](../../design/matchups/matchups.html) on 2026-12-23 ([desktop](../../design/matchups/desktop.webp), [another match picked](../../design/matchups/another-match.webp), [phone](../../design/matchups/phone.webp)). This is [backlog 155](../BACKLOG.md). Open the sketch and click through it before you start.

Matchups answers "what are the best matches I could book?" Pick wrestlers answers "who do I want?" Keep them as two tabs.

## What to build

**One match in the ring.** It looks and reads like the face-off on Pick wrestlers. Share that code from `wrestler-wall.ts`, so a later change reaches both tabs.
- Each corner has the large portrait, name, side, style, age, Star Power, Ring, Talk, Look and running feud.
- Between them: any tags, the rating, heat now and after, the length, one line of reasons, any warning, and **Book this match**.
- The reasons keep what the table says today: the feud's week and whether it's fresh, the matches or weeks it still needs, that they met lately and what that costs, a settled feud, and the TV tag.

**What it opens on**, first that applies:
1. The match already booked in this bout.
2. A plan that's due, with its label ("Your headliner, due to end tonight").
3. The booker's pairing.
4. The first tile.

The step with "The booker's pairing" and "Choose another matchup" goes away.

**A wall of matches under it.**
- Each tile has both faces, the rating, the heat after, both names, and "!" when there's a warning. Clicking one puts it in the ring, and brings the ring into view if it's off screen. It doesn't book it.
- Show ten, then a button for the rest. Keep today's list: the best 25, plus every running feud.
- A tile has room for one tag. Use the first that applies: your plan, the booker's pick, Can end tonight, Best on paper, Hottest feud. The ring shows them all. They replace the line of advice above the table.
- **Best rating** or **Most heat** sets the order. Best rating puts tagged matches first. **Feuds only** and **Hide warnings** narrow the list. Hide warnings is the setting players already have, so it stays on or off between weeks. Say how many are hidden.

**Each level keeps what it hides today.** Champion has no ratings, no heat forecast and no Best on paper. It lists every pairing, running feuds first and then by name, and has no Best rating or Most heat. It does show the booker's pairing, as today's first step does.

**Phones:** two corners side by side, then the match, then tiles two across, down to 320 px. No sideways scrolling.

**Keyboard and screen readers:** the arrows move through the tiles as they do on Pick wrestlers. Enter puts a match in the ring and moves focus to Book this match. A tile's label says the names, sides, rating, heat, tags and warning.

## Files

`packages/web/src/wrestler-wall.ts`, a new module for the matches, `main.ts` (`matchupsTable`, `quickPicks` and the calls that focus `matchups-search`), `page.html`, tests and `smoke.cjs`. Remove the table's code and styles once nothing uses them. No engine or save changes.

About 190 lines of `smoke.cjs` mention the table or its first step. Put the new way of booking in the shared helpers, so most of them don't change. A check that loses its subject is rewritten to test the same promise. Don't delete it.

## You decide

The module's name, the element ids, how the rest of the list appears, and how the lite game draws the faces.

## Ask

- Anything the table shows today that has no place in the ring or on a tile.
- Any wish to change the forecast or the booker's choice.

## Done when

- At all three levels, a check compares every tile and the ring with the forecast behind them, for a running feud, a new pairing, a settled feud and a pair who met last week.
- A check opens on each of the four cases above.
- Booking from the ring keeps the order of the names and leads to the same winner, finish and length steps as today. Changing a booked match reopens the ring on it.
- Undo, a reload in the middle of choosing, the first-week guide and Saturday's card all work.
- Opening a bout takes no more than 100 ms longer than on `release-next`, at the largest roster you can make. Today the first step forecasts two or three pairs, and the ring needs them all. Write both times in the report.
- Text on the dark panel has a contrast of at least 4.5 to 1 in both themes, and everything that can be pressed is at least 44 px on a phone.
- Screenshots at 320, 390, 768 and 1280 px are in the report, beside the sketch.
- The page stays under 3 MiB. `pnpm check` and the browser suite pass. I452 is in `docs/DECISIONS.md`, and backlog 155 is marked built.

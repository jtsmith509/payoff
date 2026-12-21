# The storyline bugs (Version 229): short design

Approved by the owner on 2026-12-17 ("Approved").

## Why

An outside playtest of all six storylines (the Promotion Mode audit) found five bugs, plus one stale playtest
question. The owner chose to fix them before designing Promotion Mode, because Promotion Mode makes standalone
storyline wins its currency. A verdict that reads wrong, or a choice that silently doesn't reach the engine,
would undermine the rewards it hands out.

## Goals

1. **Vacant Belt.** A champion crowned on a belt that has had champions before is "A new champion", never "A first
   champion". This covers the results' ring moment and the booker's title-match note.
2. **Owner edits.** An Office edit the owner made is never dropped by Delegate or Play ahead. That includes the
   First Champion belt name and early announcement, Saturday's own price, the Three Saturdays visitor and the Bids
   answer. Whenever anything the owner would submit differs from Stan's draft, those buttons offer
   "Keep my edits…".
3. **Road to December's headliner plan.**
   - The plan counts a feud as started only when it is running or declared on this week's cards. Under the older
     no-feud rules, booked together still counts.
   - It warns on exactly the last week a feud can start (the Classic's week minus the blowoff minimum: Week 47 in
     Road) and says what is lost: the Classic can't have the blowoff.
   - From the next week it says the plan can no longer be ready, with a reschedule fix.
   - Play ahead stops before simulating that week.
   - A storyline already blocked when Play ahead was pressed still stops when its deadline week arrives.
4. **Winning verdicts.**
   - Three Saturdays and Television Bids lead a win with the route that won it (e.g. "Won through Millbrook").
   - Routes not taken appear plainly as other routes, with no ✗.
   - Bids' common condition (the Classic's floor) has its own row.
   - ✗ marks stay only on losses.
   - The roles come from the scenario on the page, not a new engine field, so saved verdicts read correctly.
5. **Channel 6 home goal.**
   - The renewal row is marked done once the station has answered.
   - Home's goal tile and the call then lead with the next unmet goal: "Week 38: the big show must gross $9,500",
     with the most a sellout grosses at the current Saturday price, the paid crowd needed and the forecast together
     in one line.
   - The c6-w38 playtest question says $9,500, not $7,000.

## Non-goals

- No engine change, no retune, no new save format.
- No Promotion Mode work.
- The calendar's Dec 31, 1951 start stays as it is. It is part of Promotion Mode's design.
- Nothing about the sandbox auto-crowning a champion or offering TV. Those are also Promotion Mode questions.

## Anti-goals

- A real first crowning (The First Champion, a new sandbox belt) must still say "A first champion".
- "Keep my edits" must not appear when nothing differs from Stan's draft. The plain buttons stay the default.
- No new false warning in Road before Week 47, and none for a plan already declared.

## Approaches

1. **Fix at the page, per bug (chosen).** Each cause is in the page: a label, an edit check, a plan check, a
   verdict layout, a goal list. Fixing them there touches no engine numbers and needs no save migration.
2. **Fix through the engine.** An engine `first` flag on title changes, and a route field on verdicts. This was
   rejected: saved verdicts and archived title changes lack the fields, so the page would still need fallbacks.
3. **Bug 2: add only the belt choice to the existing edit list.** This was rejected: the list also misses
   Saturday's price, the visitor and the Bids answer. Comparing what the two drafts would submit covers every
   field, now and later.

## Constraints

- House copy rules apply:
  - no his/her/him for wrestlers;
  - minus signs are U+2212;
  - none of the words taped, audition, pilot fee or episode;
  - Stan is male.
- Each fix starts with a test that fails before the fix: vitest for the pure pieces, plus a browser check per
  bug where the page path is the bug.

## Left to the builder

- Exact wording of the "can no longer be ready" stop and the other-route rows, within the house style.
- Where the pure helpers live. The defaults are next to the code they serve: `moment.ts`, `title.ts`,
  `office-draft.ts`, `plans.ts`, and a small verdict-rows module.
- Whether browser checks extend existing ones (115, 161, the Saturdays and Bids endings, 107b) or are new
  numbered checks.

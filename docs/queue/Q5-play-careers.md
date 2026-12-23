# Q5 · Play three careers

**Lane** Test · **Branch** `queue/q5-play-careers` · No version number

## Why

Versions 273 to 278 changed how stars rise, how repeats wear, how long matches run and what the booker says. Each was checked alone. Nobody has played a long stretch with all of them on. The owner's complaint is that the game reads "like a set of levers instead of a simulation" ([backlog 123](../BACKLOG.md#123-a-simulation-not-a-set-of-levers-raised-2026-12-22)).

## What to play

Build `origin/main` and play it in a real browser, as a person would.

| Career | Screen | Difficulty | How far |
|---|---|---|---|
| Promotion Mode, as New Game offers it | Phone, 390 × 844, touch | Veteran | 52 weeks |
| Road to December | Desktop, 1280 × 800, half of it by keyboard | Jobber | To its ending |
| Channel 6 | Phone, 320 × 568, touch | Champion | To its ending |

- Read what's on the screen and decide from that. Don't read the engine to choose.
- Make your own choices for at least twelve weeks in each career. Try a grudge, a turn, a weak main event, a full card and an unpopular price. After that, use Play ahead between the weeks that matter.
- Reload in the middle of a decision, export and import a save, and turn a phone sideways at least once in each.

## What to write

**Problems,** at most fifteen, worst first. Each one needs:
- what the player sees, and what they'd expect
- the steps: scenario, seed, difficulty, week and screen size
- a screenshot, as WebP under 150 KB, in `design/playtests/278/`
- High (loses work, blocks play or tells the player something false), Medium or Low
- the backlog item, if it's already there

**How it played.** For each career, half a page:
- three weeks you'd tell a friend about, and why
- the longest stretch where nothing felt different, with its week numbers
- one choice that mattered and one that turned out not to
- whether you could tell why the big results happened

See each problem twice before you report it.

## Files

The report and the pictures. Don't fix anything: the release owner turns findings into Build jobs.

## You decide

Seeds, choices, and which findings make the fifteen.

## Ask

Nothing. If a career can't be finished, report why and play the next one.

## Done when

The three careers are played, the report is complete and the pictures are in place. Name the build you played by its commit.

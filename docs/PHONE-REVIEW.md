# The phone, and what players dislike about AI-made games

2026-12-24. The owner asked for two reviews on the same day: the iPhone layout, and players' common complaints about games made with AI, with Payoff judged against them. This page keeps the findings and the plan. Pictures are in [design/phone-review](../design/phone-review).

## How it was done

53 views at 393 × 659 with touch, in Chrome set up as an iPhone. That isn't Safari on a real phone. The Compare table and the promo editor weren't seen. Reddit can't be opened or searched from where we work, so its complaints come through other people's summaries.

## The phone

**Broken, in the live game:** the Card tab's Winner, Finish and Minutes boxes overlap. The bell covers HOME. The More sheet cuts off its first row.
**Broken, fixed before it shipped:** the main event opened with "Who wins?" half hidden (Version 346).

**Confusing:**

- Tags, links and buttons look alike, and there are at least five button shapes ([picture](../design/phone-review/tags.jpg)).
- *Dismiss* is the loudest button on Home, and can show twice.
- One step has several names ([picture](../design/phone-review/steps.jpg)). "First: Opening prices", "Answer opening prices", "Opening prices" and "The office" are one step. So are "Run the booker's card", "Approve & Run" and "Run week".
- The bars take 120 to 170 px of 659 at the bottom, about a third of the Roster, and up to 46% of the Card tab in a big week ([picture](../design/phone-review/bars.jpg)).
- The Card tab opens on prices and reminders, with the match below the screen.
- Draft headings wrap over two rows and the draft runs six screens ([picture](../design/phone-review/draft.jpg)).
- On a Roster row, *Release* is the biggest thing, Face or Heel and the booking each appear twice, and "Took $95 less" repeats down the page ([picture](../design/phone-review/roster.jpg)).

**Small:** 15 boxes under 16 px, which makes Safari zoom. Names 18 px tall. Buttons of 28 to 34 px. *Cash* and *Prestige* in 10 px type.

**Long, in phone screens:** Books 7.3, Matchups 6.5, draft 6, calling a match 4.6, the bout builder 4.4, Roster 4.4.

**Good:** nothing scrolls sideways, the main button is always in reach, and nearly every button is 44 px. The title page, Matchups, Pick wrestlers and the broadcast desk work well.

## What players complain about

| Complaint | Payoff | The fix, by [backlog](BACKLOG.md) number |
|---|---|---|
| AI pictures that nobody told them about | Weak. Credits doesn't say. | 165, a plain line in Credits |
| It looks like everything else | Mixed. The posters and halls are its own. All-caps labels, left bars and dots are the familiar marks. | 166, and 163 on a phone |
| Low effort, made in a weekend | Good, though a new player can't see the work. | 167, What's new |
| Writing that sounds like a machine | Weak. 52 of 60 biographies have exactly five sentences. | 129, the writing plan, the biographies and the crowd's lines |
| Broken screens and not knowing what to press | Mixed. Solid on a computer, not yet on a phone. | 162 (queued), then 163 |
| One trick beats the game | Mixed. Never settling a feud beat the booker in 56 of 60 worlds. | 148, a design with the owner |
| Nothing moves | Mixed. Big nights do. | 158, 159 and 130, the three pages in pictures, then 143, music |
| Too much to read | Weak. The evidence for this one is thin. | 164, and 150, the introduction |

The owner asked for all of these on the list on 2026-12-24.

The most useful sources: [a player who tried the demos on Reddit's AI game-making group](https://news.ycombinator.com/item?id=48541318), [another on why sports management sims are the hardest to get right](https://news.ycombinator.com/item?id=48541521), [a study of 3.2 million Reddit posts](https://github.com/iamneilroberts/claude-skills/blob/main/skills/unslop-ui/SKILL.md) about sites and apps, and [players on games that hide it](https://news.ssbcrack.com/players-frustrated-by-games-hiding-ai-generated-content-despite-steams-disclosure-policy/).

## The plan

1. **Repair the phone** (backlog 162): the broken things, the zooming and the small targets. Approved, [Q110](queue/Q110-repair-the-phone.md).
2. **One look, one name** (163): an outline only on what you can press, three button styles, one name for each step, a small × in place of *Dismiss*, nothing under 12 px. Needs a sketch and the owner's yes.
3. **Shorter first screens** (164): one line for the week, one row above the tabs, the Card tab opens on the match, Draft and Roster rows rebuilt, one note at a time on Home. Needs a sketch and the owner's yes.

The honest line in Credits (165) joins whichever release is next once the owner has picked the words.

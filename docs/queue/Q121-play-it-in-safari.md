# Q121 · Play the live game in Safari

**Lane** Test · **Branch** `queue/play-388` · **Version** None

## Why

Four pages are new since the last playtest ([play-331](reports/play-331.md)): the Office with its tickets and folders (Version 385), the Books as a ledger and checkbook (386), the Inbox as a desk of paper (387), and a newspaper that tells the week's own story (388). The ring pictures, the show's sound and the results cards changed too.

They were tested in Chrome only, because the release owner's machine has nothing else. The owner plays in Safari on a Mac, and on 2026-12-25 found a fault there that every Chrome test had missed. So play in Safari, and play long enough to grow tired of things.

## What to do

1. Start from `origin/main`. Build it with `pnpm build:web` and write down the commit. It's the game that's live at payoffwrestling.com.
2. Play in **Safari's engine**: Playwright's WebKit, or Safari itself if you can drive it. Say which, and its version.
3. Play three careers as a person would. Decide from what's on the screen, never from the code.

   | Career | Screen | Level | How far |
   |---|---|---|---|
   | Promotion Mode, seed 388 | 1656 × 930, dark | Veteran | Weeks 1–16 by hand, Play ahead to December, then the last four weeks by hand |
   | Road to December, seed 389 | 390 × 844 touch, light | Champion | To its ending, every week by hand |
   | Promotion Mode, seed 390 | 1024 × 768, Largest text, light | Jobber | Weeks 1–8, by keyboard alone |

4. In the first career use everything on the four new pages at least once: change the price, sign and release somebody, answer a contract three ways (his ask, less, let him go), open the checkbook and a ticket stub, and open every kind of paper in the Inbox. Reload in the middle of a letter.
5. **Read the paper every week you play by hand.** For each week, copy the lead headline and give it one word: *good*, *flat*, *odd* or *untrue*. For anything untrue, say what really happened. For anything you've read before, say in which week.
6. Watch four shows from start to finish with the sound on, and skip the rest the way a player would. Note the week you first wanted to skip.

## Leave alone

- No game code, and no fixes.
- Three faults that are already being fixed ([backlog 222](../BACKLOG.md)): the Office opening in a panel over Home, "Not yet" on the championship letter, and names squeezed in the Roster's All view.
- Offers refused for being a dollar short. The new salary talks ([backlog 212](../BACKLOG.md)) replace that rule.
- Anything else already open in the [backlog](../BACKLOG.md), unless you can add something it doesn't say.

## You decide

Your choices in the ring, which findings make the list, and which weeks to tell us about.

## Ask

Nothing. If a career can't be finished, say why and play the next one.

## Done when

`docs/queue/reports/play-388.md` has, in this order:

1. **One line:** would you have kept playing if nobody had asked you to? If not, name the week you'd have stopped.
2. **Problems,** at most fifteen, worst first, each seen twice. Give what the player sees, what they'd expect, the steps (career, seed, level, week, screen), a picture, and High, Medium or Low. High means it loses work, blocks play or says something false.
3. **The paper:** the table from step 5, then the three best stories and the three worst, copied in full.
4. **How it played:** for each career, two weeks you'd tell a friend about, the longest stretch where nothing felt different, one choice that mattered and one that didn't.
5. **The skeptic's post:** the short forum post you'd write if you disliked games made with AI and had just played this one. Be specific about what gives it away. That's the finding the owner most wants.

Pictures go in `design/playtests/388/` as WebP, under 150 KB each and 2 MB in all. Only the report and the pictures change, so end the last commit's subject with `[skip ci]`.

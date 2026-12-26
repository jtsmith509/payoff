# Q130 · Play the live game in Safari, again

**Lane** Test · **Branch** `queue/play-392` · **Version** None

## Why

Twelve versions have gone live since the last playtest ([play-388](reports/play-388.md)): the Office as its own page (390), a limit on what you promise wrestlers (391), the full card in pictures (394), new tunes with a radio and Channel 6 on the air (401), one house style for the referee and the hall (402 and 403), a page a third smaller (404), and the ticket at the start (392).

The release owner's machine has only Chrome, and the owner plays in Safari on a Mac. Last time you found two untrue things on the page and a broken key that every Chrome test had passed.

## What to do

1. Start from `origin/main`. Run `pnpm build:web` and write down the commit. Serve `packages/web/dist/site/` over http, not from a file. It's the game that's live at payoffwrestling.com.
2. Play in **Safari itself** if you can drive it, or Playwright's WebKit. Say which, and its version.
3. Play three careers as a person would. Decide from what's on the screen, never from the code.

   | Career | Screen | Level | How far |
   |---|---|---|---|
   | Promotion Mode, seed 392 | 1656 × 930, dark | Veteran | Weeks 1–12 by hand, Play ahead to week 40, then to the Classic by hand |
   | Promotion Mode, seed 393 | 390 × 844 touch, light | Jobber | Weeks 1–10, every week by hand |
   | Road to December, seed 394 | 1280 × 720, Largest text, light | Champion | To its ending, half of it by keyboard alone |

4. In the first career use everything that's new at least once: set the limit on promised pay and try to go over it, build a whole card and change it from the pictures, leave the Office on for an hour with the music playing, and watch the opening twice.
5. **Listen.** Write down each time a tune, the radio or Channel 6 starts late, stops, stutters or repeats too soon, with what you'd just pressed. Do the same with Sound off and Music on, and the other way round.
6. **Check what play-388 found.** For each of its problems, say whether it's gone, and where you looked.
7. Watch four shows from start to finish. Look at the two wrestlers, the referee and the crowd in each picture, and name any that look as though they came from different hands.

## Leave alone

- No game code, and no fixes.
- The Feuds tab, Home's finished card, Start a feud and the Inbox desk. New ones are built or on their way, so judge the rest.
- The bell, the count and the crowd shots that are still painted ([Q127](Q127-close-ups-in-ink.md)).
- Anything else already open in the [backlog](../BACKLOG.md), unless you can add something it doesn't say.

## You decide

Your choices in the ring, which findings make the list, and which weeks to tell us about.

## Ask

Nothing. If a career can't be finished, say why and play the next one.

## Done when

`docs/queue/reports/play-392.md` has, in this order:

1. **One line:** would you have kept playing if nobody had asked you to? If not, name the week you'd have stopped.
2. **Problems,** at most fifteen, worst first, each seen twice. Give what the player sees, what they'd expect, the steps (career, seed, level, week, screen), a picture, and High, Medium or Low. High means it loses work, blocks play or says something false.
3. **What play-388 found,** one line each: gone, still there or changed.
4. **The sound:** the list from step 5.
5. **How it played:** for each career, two weeks you'd tell a friend about, the longest stretch where nothing felt different, one choice that mattered and one that didn't.
6. **The skeptic's post:** the short forum post you'd write if you disliked games made with AI and had just played this one. Be specific about what gives it away. That's the finding the owner most wants.

Pictures go in `design/playtests/392/` as WebP, under 150 KB each and 2 MB in all. Only the report and the pictures change, so end the last commit's subject with `[skip ci]`.

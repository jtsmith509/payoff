# Q114 · The office music

**Lane** Build · **Branch** `queue/q114-the-office-music` · **Version** 354 · **Decision** I487 · **Browser checks** 1570–1579

## Why

The game has a bell and a crowd and no music. The owner wants a slow 1952 small band behind the office, and "enough music so it's not noticeably repetitive" ([D239, D240](../DECISIONS.md), [backlog 143](../BACKLOG.md)). [The brief](../MUSIC-BRIEF.md) plans twelve tunes, made by the owner and arriving one at a time. This job builds the player and the way tunes get in.

## What to build

1. **A folder tunes go into.** One command takes the owner's WAV or MP3 files, trims the silence at each end, matches the loudness across the set, and writes the playing copies and an index with each one's name, length and size. Adding a tune is a file and that command, with no change to the code. The command refuses a file with no license note beside it.
2. **The line-up.** Play a tune, leave 45 to 75 seconds of quiet, play the next. Play in rounds: every tune once, in a new shuffled order each round. A tune from the second half of one round waits for the second half of the next, so with twelve there are always at least six others in between. The round carries on across a reload or a new career. Keep that history beside the Sound setting, outside the career. Never draw from the career's random numbers.
3. **Where it plays.** On every screen between shows. It fades out over about two seconds when a show or the opening sequence starts, and comes back at the results with the next tune.
4. **Music in Settings,** a switch and a volume, apart from Sound. It starts after the first press, as browsers require. Whether it's on for a new player is one constant. Set it to off. The owner decides later.
5. **Good manners.** It pauses when the page is hidden and picks up where it was. On an iPhone it must not stop music the player already has on, and it follows the silent switch (`navigator.audioSession` where there is one).
6. **One at a time.** Fetch a tune when it's needed and the next one during the quiet. Never fetch anything with music off. A tune that fails to load is skipped without a message.
7. **With no tunes, or in the offline single file,** the setting isn't shown and nothing is fetched.

Start from `origin/release-next`. The real tunes aren't in the repository yet. Test with short tones the test makes itself, and don't add any music of your own.

## Files

A new `packages/web/src/office-music.ts` with its test, `packages/web/src/show-sound.ts` (its mixer and keys), `packages/web/src/main.ts` (Settings and the show's start and end), `packages/web/build.ts`, `packages/web/src/sw.ts`, a new command beside `packages/web/art/derive-finishes.ts`, `packages/web/test-browser/smoke.cjs`, `docs/DECISIONS.md`, `docs/BACKLOG.md`.

## You decide

Playing through the mixer or a plain audio element, whichever passes on an iPhone. The file type and bit rate, within 2.5 MB for a three-minute tune. The volume's steps. What the service worker keeps, as long as the offline copy doesn't fill up with music.

## Ask

A track name or a player bar on screen. Music during a show. Different music for different screens.

## Done when

- A test runs the line-up for 500 tunes with sets of one, two, six and twelve: each round plays every tune once, the orders differ, the gap rule holds (with twelve, six others in between; with six, three; with two they take turns), and a reload carries on the round.
- Browser checks cover: silent before the first press, plays after it, fades for the show and returns, off means nothing fetched, a missing file is skipped, hidden pauses, and no setting without tunes. Chromium and WebKit.
- A year played with music on and with it off gives the same career, byte for byte.
- The page grows by less than 5 KB.
- The report says how the owner adds a tune, in three steps at most.
- `pnpm check` and the browser suite pass on GitHub. I487 is in `docs/DECISIONS.md`.

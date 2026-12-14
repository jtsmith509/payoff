# The big Saturday played out: the flashes in the game (BACKLOG 83)

**Status:** draft for the owner's approval, 2026-12-14.

## Intent

The owner (2026-12-14) asked for "a way to watch progress live. Something that simulates the match, maybe anime/Street
Fighter style flashing images that fade in every few seconds, that way you can build some anticipation while things are
simulating", and for where it plays: "just the big Saturday shows." The engine settles the week in an instant. On a big
night the game now replays the card for drama, bout by bout: a few painted flashes for each bout, picked from what the
result recorded, then that bout's result, then the next; the main event lands on its painted finish. The point is
anticipation: the player sees the night happen before reading it.

The art is done and approved (`docs/art/FLASH-BRIEF.md`, batches 1–5, `packages/web/art/flashes/`). This is the code that
shows it.

## The owner's decisions

- **Big nights only** (2026-12-14): a big Saturday and the Classic. An ordinary week, and the loop nights of a big week,
  stay exactly as fast as today.
- **It plays on its own** (2026-12-14, "Plays on its own"): after Run, the show starts straight away. "Show results now"
  is always in reach, and a tap moves to the next bout. With Motion off the show is skipped.
- **Show first, then the results; the Show File is the keepsake** (amended 2026-12-14 by the 0.66.0 playtest review,
  proposal C, approved by the owner; it replaces "Show first, then Show File"): Run starts the show at once. When it
  ends or is skipped, the results are in view from the top, with the painted finish's still and the verdict, and focus on
  their heading. The Show File no longer opens by itself after a show; it is one click away on the results (its existing
  link). Both playtesters lost the finish behind the File. With Motion off there is no show, and the Show File opens
  after Run as today; closing it lands at the top of the results (proposal A).
- **Sound on, with a toggle** (2026-12-14, "On, with a toggle"): the recorded B set (`packages/web/art/sounds/b/`)
  plays with the show from the first big night. A Sound on/off setting sits beside Motion in the footer and on the
  show itself, and is remembered in this browser (as Motion is, not in a save).

## Goals

1. After Run on a week with a big night, a show plays that night's card in running order, then gives way to the
   results page exactly as it is today.
2. Each bout gets its own short sequence of flashes chosen from its recorded result, with any two wrestlers composited in
   their own skin, ring wear, build and head, as the painted finishes are.
3. The main event's sequence ends on its painted finish (the ring moment, I323), which the results then show as its
   still.
4. Each flash lands with its sound. The finish lands with the bell and the house.
5. One tap or key gets the player past a bout or the whole show, at any moment.

## Non-goals

- No engine change. The show reads the settled report and nothing else; it never moves a draw or a hash.
- No change to the results page, the Show File, the Courier or any other screen after the show.
- No show for the loop nights, an ordinary week, Play Ahead or a rebuilt or replayed week's history.
- No new art. A bout whose frames can't be drawn gets fewer frames, never a placeholder.
- No commentary or words over the frames beyond the bout's names and its result line (BACKLOG 80 may add them later).

## Anti-goals

- **A routine week must not get slower** (BACKLOG 83). Nothing here touches a week without a big night.
- **The show must never block the result.** If art or sound fails to load, the show shortens or steps aside; it never
  waits on a spinner longer than a short grace, and never leaves the player without a way out.
- **The show must never contradict the result.** A flash never shows the loser winning the last exchange, a pin on a
  draw, or a clean finish on a dirty one.
- **No surprise noise on a page the player didn't act on.** Sound starts only from the player's own Run (which also
  satisfies the browser's autoplay rule), never on a reload or a reopened report.

## What the player sees

```
┌──────────────────────────────────────────────────┐
│ SATURDAY · HARBOR CITY · 3,812 / 4,000    🔊  ✕  │   the night, sound toggle, Show results now
│ Bout 3 of 5 · Radford vs. Slade                  │
│ ┌──────────────────────────────────────────────┐ │
│ │                                              │ │
│ │          painted flash, 5:3, full width      │ │
│ │                                              │ │
│ └──────────────────────────────────────────────┘ │
│ Radford beat Slade · clean, 14 min.              │   appears when the bout ends
│ [ Next bout ]              [ Show results now ]  │
└──────────────────────────────────────────────────┘
```

- **A full-screen layer over the results**, in the page's ink and paper. The results are built underneath as today, so
  "Show results now" simply removes the layer. The frame is 5:3 and fills the width, up to the size of the results'
  ring picture on a desktop; on a 360-px phone the frame is the full width, with the names above and the two buttons
  below, nothing scrolling.
- **The night's line** at the top: the day and town, and the house.
- **Each bout:** "Bout N of M · A vs. B" (the main event says "Main event"), then its flashes, then its result line in
  the report's own words, held for about 1.5 seconds, then the next bout. A tap anywhere on the frame, Space or the
  right arrow skips to the bout's result line, and from there to the next bout. "Next bout" does the same.
- **Show results now** (✕, Escape) ends the show at once and leaves the results in view, scrolled to the top.
- **The ring moment's bout** (the bout `ringMoment` picks: a title change's bout, else the main event) plays its
  flashes, then its painted finish: the moment, then the result painting, as the ring moment draws them. The ring moment
  on the results is then marked seen (its existing reveal memory), so it shows its still. When a title changed hands in
  the semi-main, that bout ends on the belt raise and the main event ends as an undercard bout does. *(Builder's
  question, my call.)*
- **When the painted finish can't be drawn** (a wrestler not painted, a file that fails), that bout ends as an
  undercard bout does, and the ring moment is not marked seen: the results play it as today (pixel shot or painting).
  *(My call.)*
- **The results' other reveals wait for the show**, as they wait for the Show File today (`showFileFirst`): the arena
  crowd, the marquee change, the title wall and the week turn play when the show ends or is skipped, not unseen under the
  layer. A skip before the finish leaves the ring moment to play its own reveal on the results. *(My call.)*

## Timing (proposed; the owner can tune it after seeing it)

| Piece | Time |
|---|---|
| The night's opening (the night's line, the house sound) | 1.0 s |
| A flash | 1.2–1.8 s by its kind: an insert 1.2 s, a wide beat 1.6 s, a held beat (`hold`, `nearfall`) 1.8 s |
| The hit within a flash | the cut lands at full size, a 120 ms push-in and shake from the manifest's `hit` point, the burst flashing in on the hit |
| A bout's result line | 1.5 s |
| Between bouts | 0.3 s cut to paper |

An undercard bout gets 2–3 flashes (about 5 s with its result), a semi-main 3–4, the main event 6–8 plus its finish
(about 15 s). A five-bout card runs about 35 seconds.

## Which flashes a bout gets

A pure planner reads the bout's recorded result (`MatchLine`: the two wrestlers by ID, the winner, the finish, the
minutes, the critic's rating, `upset`, `broken`, `blowoff`, the falls and who took the first, the stipulation) and each
wrestler's side (face or heel) and build, and answers the frames in order: each frame's id, who is `a` (the upper hand)
and who is `b`, its time and its sound. The same bout always plays the same sequence: any choice between frames is
drawn from a stream keyed by the bout's key (the ring moment's `week:night:bout`), never `Math.random`.

The rules, in order:

1. **Every bout opens with `bell`.** A main event opens with `bell` then `lockup`.
2. **The middle is the story,** and its length grows with the bout's place on the card and its rating (a bout the critic
   rated 3★ or more gets one more frame):
   - The eventual **loser has the upper hand first** (a `hold` or a `strike`/`chop` with the loser as `a`), so the
     winner's turn reads as a turn.
   - `cheat` follows the result, not the sides *(my call)*: a **dirty win** gets `cheat` with the winner as `a`, as his
     last wide beat before the finish; a **disqualification** gets `cheat` with the disqualified wrestler (the loser) as
     `a`, in the middle of the bout, and the bout ends on `crowd`. No other bout gets `cheat`, so a face against face
     bout never shows one unless its result says someone cheated.
   - A **falls** bout or a close one (rated 3★ or more, or longer than 12 minutes) gets a `nearfall`; in a falls bout
     the first fall's taker is `a` in it.
   - The **winner's comeback** (`comeback`, the winner as `a`) comes after the loser's last beat. An **upset** always
     gets its comeback.
   - `crowd` sits between two wide beats in a main event or a blowoff, when the house is full (a sellout) or the bout
     was rated 3★ or more *(my call: "hot" means one of those)*.
   - Inserts (`chop`, `mat`) cut between two wide beats so two wide beats never play back to back more than twice.
3. **The end:**
   - The **main event** ends on its painted finish (as the ring moment chooses it).
   - An **undercard win** ends on `mat` then `count` (a pinfall), or on `count` alone.
   - A **draw, a DQ, a no contest or a broken finish** ends without a pin: on `crowd` for a draw, on `cheat` for a DQ,
     and on `crowd` for a broken finish, then its result line says what happened. (A DQ's `cheat` sits mid-bout, rule 2,
     so rule 4 holds.)
4. **Never contradict the result:** the last wide beat before the finish always has the winner as `a`; a bout with no
   winner never ends on `count`.

## Who appears

The same rules the painted finishes use (`finish-plan.ts`): each wrestler's build, skin tone, trunks colour and head
(portrait) come from `planFinish`'s `Fighter`; women use the women's builds (`lean`, `strong`) and the `-w` inserts.
A man and a woman are never on the same card (C2). Where a wide beat can't be drawn for this pair (a build not painted,
a head missing), that beat is dropped and the inserts carry the bout. A bout with no drawable frame shows its names and
its result line only.

## Sound

- The recorded B set, as the manifest names each frame's sound: `bell-open` on the bell, `chop`, `bump`, `hush`,
  `count`, `pop`, `boos`. The finish lands with `bell-finish` and `pop`.
- **The house is a quiet bed** under the whole show *(my call)*: `house-light`, `house-strong` or `house-sellout` (7.5 s
  loops) by how full the night was (the arena reveal's own three states), looping low under the frames' sounds, fading
  in at the opening and out in half a second when the show ends or is skipped.
- One short sound a frame, started on the frame's hit. A skip stops what's playing.
- The Sound setting (on by default) sits in the footer beside Motion and on the show's own bar. Turning it off mutes at
  once. It is kept in this browser.
- Sound starts only from the Run click that started the show.

## Motion and access

- **Motion off:** no show. The results land as today.
- **Screen readers:** the show is a dialog with a live line: "Bout 3 of 5, Radford against Slade", then the result line.
  The frames have no alt text beyond that (they are decoration; the words carry the facts). Focus starts on "Next bout"
  and returns to the results' first heading when the show ends.
- **Keys:** Space or right arrow, next; Escape, show results now.

## Art, files and loading

- **Copies:** the flash masters are 1920 × 1152 and about 25 MB. As for the finishes, a derive step
  (`art/derive-flashes.ts`, `pnpm art:flashes`) writes trimmed, packed, content-hashed 720 × 432 WebP files and an
  index of where every layer sits, committed to `flashes/derived/`, so the build needs no image library. Heads are the
  finishes' own derived heads (one set for both).
- **Serving:** beside the page, as the finishes (`/flashes/` on payoffwrestling.com and pinned builds, `flashes/`
  relative elsewhere), with the sounds beside them (`/sounds/`).
- **Loading:** the show's files start loading at Run, for that night only. A frame plays when its files are in; one that
  isn't ready when its turn comes is skipped. If nothing for the first bout is ready within 1.5 s, the show steps aside
  and the results land.
- **Hosting:** the site's Content-Security-Policy (`build.ts`) gains `media-src 'self'` so the sounds can play.
- **A cage match** lays the shared cage (`finishes/cage.webp`) over every wide beat, as the finishes do *(my call)*.
- **Drawing:** the finishes' compositor (`finish-draw.ts`) draws each wide beat (base, react, figures in `order`, the
  `-over` layers by `tone`, the referee, the ropes) and each insert (its parts tinted, `-w` where a woman's); the burst
  is its own layer, flashed on the hit and left out with Motion off.

## The code (the builder's call within this outline)

- **`show-plan.ts`** (pure, unit-tested): from the night's report line, the wrestlers' sides, builds and looks, and the
  flash index, the show's sequence. No DOM.
- **`show-play.ts`** (DOM): the layer, the canvas, the timing, the controls, the sound, the skip.
- **`main.ts`:** after Run, when the week has a big night and Motion is on, the results are built as today and the show
  is opened over them. The ring moment's reveal is marked seen when the show plays the main event's finish.
- **Browser checks:** a big Saturday's run opens the show; "Show results now" lands the results unchanged; a tap moves
  bout to bout; the main event ends on its painted finish and the results show the still; Motion off skips it; an
  ordinary week never opens it; a missing file shortens it and never stalls it; 360 × 800 fits with no scroll.

## Left to the builder

- The exact frame counts and times inside the ranges above.
- The visual treatment of the layer (paper, ink, the result line's type), within the page's existing styles.
- How the derive step packs the files, following `derive-finishes.ts`.

## Open after it ships (not in this build)

- Commentary or the ring announcer between bouts (BACKLOG 80).
- A "Watch again" from the results.
- Flashes on loop nights or ordinary weeks.

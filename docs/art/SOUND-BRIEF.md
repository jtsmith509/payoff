# Sound brief: the listening samples (BACKLOG 89, step 1)

The game has no sound today: no audio files and no Web Audio. The owner wants the crowd, the bell and the bodies hitting
the mat worked in (BACKLOG 89, 2026-12-14). Before anything is designed or wired, we need to hear it.

This brief asks for a **listening set**: about a dozen short sounds, each made two ways, plus a page that plays them
side by side and in one short sequence. It is the sound equivalent of the finishes' style frames. Nothing here goes
into the game yet. The owner listens, then decides the open questions in item 89, and the game's sound design is
written from that.

The sounds are made outside this repo (by Codex) and delivered here. This file is the contract: what each sound is, how
long, how loud, its name, where it came from, and how it's delivered.

## What the owner will decide by listening

1. **Made in code, or recorded?** Version A of every sound is synthesised by a script; version B is built from
   recordings that are free to use. The owner picks one approach, or a mix (for example, recorded crowd and synthesised
   bell).
2. **Which sounds earn a place in the first release.**
3. **Can you hear the house?** A thin house, a strong house and a sell-out each get their own murmur. They should be
   told apart with eyes closed. If they can't, the crowd's sound stays atmosphere only; if they can, it can carry
   information (a cold house you can hear).

## The period and the place

- **1950–52, a regional wrestling territory in the United States.** The big night is a Saturday at the Harbor City
  arena: a brick city arena seating about 4,000, wooden seats, a high roof, cigarette smoke, no PA music. The rest of
  the week is the loop: small halls (a grange hall, an armory, a cinder-block hall) seating a few hundred.
- **The ring of the period** is canvas over a hard board base with little give. Bodies land with a flat, heavy
  slap-and-thud, not the springy boom of a modern ring. The ropes are hemp or wire wrapped in cloth.
- **The bell** is a hand-struck brass ring bell (a timekeeper's bell on the apron), not an electronic tone.
- **The crowd** is in the room with you. It is mostly men in hats and coats, and it is loud and partisan: it cheers the
  hero, boos the villain, roars on a finish and groans at a draw. There is no music and no chanting of slogans.

## Never

- No modern arena sound: no rock or entrance music, no PA announcer, no pyro, no modern crowd chants, no air horns.
- No voices saying words. No announcer and no referee counting aloud: words come later (BACKLOG 80). Crowd shouts may
  be heard as part of the roar, but no word should stand out.
- No real person's voice or likeness, and no recording of a real event, broadcast, film or game.
- No sound you can't prove the right to use. Recorded material is **CC0 or public domain only**, with its source
  recorded. If you can't reach a source that is clearly CC0, leave that sound out of version B and say so.

## The two versions

- **A, made in code.** A script committed beside the files (`make-sounds.mjs` for Node, or `make_sounds.py`) renders
  every A sound from scratch, with no network, no samples and no third-party sound files.
  - Use any synthesis (noise shaping, filters, additive partials, modal synthesis for the bell, granular crowd).
  - It must be deterministic: a fixed seed per sound, so a rerun gives the same files.
  - Note at the top of the script how it could run in a browser later (Web Audio nodes, or pre-rendered files).
- **B, recorded.** Built from CC0 or public-domain recordings: trimmed, layered, filtered and levelled to fit the period
  and the room.
  - Record every source in the manifest (below).
  - **If you can't reach any recordings from your environment, deliver A only** and say so in the commit message.
    Don't fake B with A under another name.

## The sounds

Lengths are targets (±20%). "Loop" means it must repeat without an audible seam.

| Id | What it is | Length | Notes |
|---|---|---|---|
| `bell-open` | The bell to start a bout: three or four quick strikes | 2 s | Brass, a bright attack and a long ring. |
| `bell-fall` | One strike for a fall in a two-out-of-three-falls bout | 2 s | A single strike, letting it ring. |
| `bell-finish` | Rapid ringing at the end: the timekeeper hammering it | 3 s | Six to ten fast strikes, then the ring dies away. |
| `house-light` | A thin house's murmur before the bell: a few hundred people in a hall built for 4,000 | 8 s, loop | Sparse, with distinct voices and coughs, the room's echo audible. It should sound empty. |
| `house-strong` | A good house: about three-quarters full | 8 s, loop | A steady crowd murmur, warmer and closer. |
| `house-sellout` | A sell-out: every seat, people standing | 8 s, loop | Dense and restless, a low roar with whistles. The size should be obvious. |
| `pop` | The crowd erupting on a finish | 4 s | A sudden roar that peaks in under half a second and stays up, then settles. Made for the strong house. |
| `boos` | Boos for the villain | 3 s | A sustained, low, rough boo with some whistles. |
| `groan` | Disappointment: a draw, a disqualification, a finish that cheats the crowd | 3 s | A falling "aww", mixed with some boos. |
| `hush` | The house going quiet in a near fall | 3 s | The murmur dropping away to near silence, leaving a cough or a shuffle. |
| `count` | The referee's hand slapping the mat: one, two, three | 3 s | Three flat palm slaps on canvas, evenly spaced (about 0.8 s apart). No voice. |
| `bump` | A body landing on the mat | 1 s | The flat slap-and-thud of the hard ring; a rattle of the ropes after. |
| `chop` | A slap or chop to the chest | 0.5 s | A sharp skin slap. |

## The sequence

`sequence-light`, `sequence-strong` and `sequence-sellout` are about 25 s each. They are the same short bout over each
house, so the owner hears how the house size reads in context:

1. That house's murmur (4 s).
2. `bell-open`.
3. Two `chop`s.
4. A `bump`.
5. A `hush` with a `count`.
6. The `pop` and `bell-finish` together on the third slap.
7. The house again, settling.

For the light house, use a thinner pop. For a sell-out, a bigger one. Make each sequence from A sounds and again from B
sounds where B exists (six files at most).

## Format and levels

- **Masters:** WAV, 48 kHz, 16-bit. The house murmurs, `pop`, `boos`, `groan` and `hush` in stereo; everything else mono.
- **Listening copies:** MP3 at 128 kbps (mono effects at 96 kbps), each under 150 KB, the loops under 200 KB. These
  are the files the listening page plays. The game picks its own format later.
- **Levels:**
  - Ring sounds (the bell, `count`, `bump`, `chop`) at about −16 LUFS short-term.
  - Crowd beds about 8 dB under them.
  - True peak below −1 dBTP on everything.
  - A and B versions of the same sound matched in loudness, so the comparison is fair.
- **Loops:** zero-crossing or crossfaded ends, with no click at the seam. Check by looping each one 4 times.

## The listening page

`packages/web/art/sounds/listen.html` is one standalone page with no external requests, opened from the folder.

- One row per sound: its id, its one-line description from the table, a play button for A and one for B ("not
  delivered" when missing), and the length.
- A loop toggle on the murmurs.
- A section for the three sequences, A and B.
- A note at the top: what to listen for (the three decisions above).
- Plain and readable, in the game's paper and navy colours (`#F3EBDD`, `#142338`). It works on a phone.

## The manifest

`packages/web/art/sounds/manifest.json`:

```json
{ "version": 1,
  "sounds": [
    { "id": "bell-open", "version": "A", "file": "a/bell-open.mp3", "master": "a/bell-open.wav",
      "seconds": 2.1, "loop": false, "channels": 1, "made": "make-sounds.mjs, seed 1101" },
    { "id": "bell-open", "version": "B", "file": "b/bell-open.mp3", "master": "b/bell-open.wav",
      "seconds": 2.0, "loop": false, "channels": 1,
      "sources": [ { "title": "…", "author": "…", "url": "https://…", "licence": "CC0 1.0", "edits": "trimmed, high-pass 120 Hz, layered x2" } ] }
  ] }
```

Every B entry lists every recording used in it. A sound with no clear licence is not delivered.

## Delivery and review

- **Folder:** `packages/web/art/sounds/` (`a/`, `b/`, `seq/`, the script, `listen.html`, `manifest.json`).
- **Branch:** push to `sound-samples` (create it from `main`). Commit only files under that folder: no code, docs or
  other assets.
- **Commits:** one commit, its message naming what was delivered (and whether B is complete, partial or missing).
- **Size:** keep the whole folder under 25 MB. The WAV masters are most of it; that's fine for a review branch.
- **Review:** the owner listens on the page, on a laptop and on a phone. Nothing else is made until the samples are
  approved. Approval decides item 89's open questions, and then the in-game sound is designed and wired separately.

# The opening sequence

BACKLOG 113. Draft for the owner's approval, 2026-12-21. The owner chose a press-start screen, an opening on every visit that can be skipped, and "Cut A · Saturday night" from a playable [mockup](https://claude.ai/artifact/AfMggHofcYFnbZr878Ffmy) (version 3). They asked for the best image on the press screen. The rest of the rules below are the coordinator's proposals, which the owner accepted with "nothing's missing".

## Why

The title screen opens like a web page. The owner wants it to open like a late-1980s or early-1990s game: a press-start screen, then a short attract sequence of the game's own paintings and sounds, set on a Saturday night in 1952, ending on PAYOFF and the menu. The opening should make the first few seconds feel like a game and show off the art.

## Goals

- **The first screen must blow people away.** The "Press any key" screen shows the game's best image: the title painting (`title-tall`, the lit ring under the lights) full bleed, with the PAYOFF wordmark over its quiet right side and "PRESS ANY KEY" under it. Many people will see nothing else, because they will skip. This screen must never be blank or wait for a download.
- A montage of about 16 seconds after the keypress, then the real title screen with its menu.
- The opening plays on every page load and can always be skipped.
- It follows the game's Sound and Motion settings.

## Non-goals

- No replay when returning to the title without reloading the page.
- No opening in the lite copy (`payoff.html`); it opens on the title as now.
- No changes to the title screen's menu, layout or wording.
- No new music. The montage uses the existing ringside sounds.

## Anti-goals (a failure even if it works)

- A blank, black or half-loaded first screen, or a loading spinner anywhere.
- Rapid flashing: every cut is held at least 1.1 seconds. No strobe and no white flash frames.
- Two near-identical shots back to back (the owner rejected the chest strike followed by the forearm strike).
- A key that does nothing visible, or an opening that traps keyboard or screen-reader users.
- Breaking the page budget (3 MiB, docs/PLATFORM-PLAN.md).

## What the player sees

```
┌──────────────────────────────────────────────┐
│ [title painting, lit ring]      PAYOFF       │
│                                 PRESS ANY KEY │   ← any key, click or tap
└──────────────────────────────────────────────┘
        ↓ montage, about 16 s (any input skips)
┌──────────────────────────────────────────────┐
│ [title painting]   PAYOFF                     │
│                    Continue · New Game · …    │   ← today's title screen
└──────────────────────────────────────────────┘
```

1. **Press screen.** The title painting, PAYOFF and a slow brass "PRESS ANY KEY" that pulses gently (no pulse with Motion off). On a touch screen the line reads "TAP TO START". The whole screen is one button.
   - The painting is always `title-tall` (the 4:3 one), whatever the window's shape, covering the screen with the ring kept in view. Landscape: the painting is anchored left and the wordmark sits over its quiet right side, as in the mockup. Portrait (phones): the ring is centred in the upper part and PAYOFF and the prompt sit in the lower third, over a soft navy fade so they read.
   - `title-tall` is already packed into the page for every visitor (`derive-scenes.ts` `SCENE_IDS`, packed by `pack.ts`), so the press screen draws with the page and needs no download.
   - PAYOFF uses the title screen's own wordmark markup and style, so the end of the montage lands on the title with no jump.
2. **Montage (Cut A).** Each beat with its hold time, painting and sound:

| # | Beat | Hold | Painting (master) | Sound (`art/sounds/b`) | Motion |
|---|------|------|-------------------|------------------------|--------|
| 1 | The armory, crowd going in | 3.2 s | `docs/art/references/millbrook-armory.png` | murmur | fade in from black, slow push-in |
| 2 | The hall, lights come up | 2.6 s | `scenes/title-tall`, the packed copy (`object-position: center 62%`, ring centred) | hush | darkness lifts over 1.9 s |
| 3 | The bell | 1.3 s | `flashes/bell` | bell-open | cut |
| 4 | Lock-up | 1.2 s | `design/stroud-slade/Frames/01-lock-2` | murmur | cut |
| 5 | Strike, fist to the chest | 1.3 s | `docs/art/references/stroud-slade-chest-strike.png` | chop | short push-in |
| 6 | Front row, a clap starts | 1.1 s | `design/stroud-slade/Frames/05a-clap-2` | murmur | cut |
| 7 | The slam | 1.3 s | `design/stroud-slade/Frames/09-slam-2` | bump | short push-in |
| 8 | The count | 1.5 s | `flashes/count` | count | cut |
| 9 | Near fall, the crowd gasps | 1.1 s | `flashes/crowd-two` | hush | cut |
| 10 | The pop | 1.8 s | `flashes/crowd` | pop + house-sellout | push-in |
| 11 | PAYOFF | — | the title screen itself | bell-finish | the menu fades in |

   Every sound named here already exists in `packages/web/art/sounds/b`. The holds add up to 16.4 s.
3. **Title screen.** The montage ends on today's title screen, unchanged. Focus goes to its first menu button, as it does now.

## Rules

- **Skip.** During the montage, any key, click or tap goes straight to the title screen and stops every sound. It doesn't also press a menu button. A small "Any key · skip" tag sits in a corner while the montage plays.
- **Sound.** With Sound on, the keypress unlocks audio and the montage plays its sounds through the existing mixer (`show-sound.ts`), at the show's level. With Sound off, the press screen still shows and the montage plays silently. A failed sound fetch or decode is silent, never an error.
- **The clock.** Beat timing starts at the keypress and never waits for a sound. Sounds are fetched and decoded while the press screen is up (decoding works on a suspended audio context), so the keypress only resumes playback. A sound not decoded by the time its beat starts is skipped.
- **Motion.** With Motion off (the game's setting, which defaults to the system's reduced-motion preference), every beat is a plain cross-fade with no push-ins, no lights-up effect and no pulse. Beat lengths stay the same.
- **Loading.** The press screen uses the title painting the page already carries, so it appears with the page. The montage's paintings and sounds are separate files, fetched as soon as the press screen is drawn, the way the match show's flashes and sounds are. Playback is progressive: each beat shows its painting if it has arrived, and otherwise holds the previous one. If the armory painting (beat 1) hasn't arrived at the keypress, the montage starts at beat 2, the hall, which the page already carries. The opening never waits and never shows an empty frame.
- **When it plays.** Once per page load, before the title screen: a flag in the page's memory, set when the press screen first draws, so later renders and returns to the title skip it. It plays on payoffwrestling.com's demo title and on the beta's title alike. It doesn't play on the tester home, the owner page, a playtest or prepared-save link, or any other page that opens somewhere other than the title, nor in the lite copy.
- **Keyboard and screen readers.** The press screen is a focusable button named "Press any key to start." Enter, Space or any other key starts the montage. During the montage, the paintings are decorative and hidden from screen readers, and focus stays on the skip control. An announcement says "Opening. Press any key to skip." When the title appears, focus moves to its first button.
- **Tests.** The browser suite turns the opening off the way it turns the match show off: a `payoff-intro` key set to `off` in its start script, so existing checks are unchanged. Not `payoff-opening`, which already picks the Road's starting territory for development (`main.ts`, `OPENING_DEV`). One new check covers the press screen, the montage starting, a skip landing on the title with focus on the first button, Sound off, and Motion off.

## Art

- The three Stroud vs. Slade frames (lock-up, front row, slam) exist only at 800 × 480 and look soft at full screen. Before release, a Codex chat renders larger versions (at least 1600 px wide), matching the frames and the approved paintings' style. The game ships the current frames until those arrive.
- Every montage painting gets a derived copy at most 1600 px wide, WebP at the game's usual quality, made by a new `art/derive-opening.ts` (`pnpm art:opening`) from the masters in the beat table and committed to `packages/web/art/opening/`, like the other derived art. The build copies that folder beside the page as `opening/`, located by the same rule as `flashes/` and `sounds/` (`flashBase`). The montage's sounds come from the existing `sounds/` folder; nothing is copied twice.
- The press screen uses the title painting the page already packs. If a sharper copy is cheap within the budget, load the master copy as a file and swap it in when it arrives. Never wait for it.

## Size

About 1.2 MB of new files (paintings about 0.8 MB, sounds about 0.4 MB, less where the sounds are already shipped for the match show). None of it is in the page, so the page budget is unchanged.

## Approaches

1. **Recommended: an opening module in front of the title screen.** A small module (`opening.ts`) owns the press screen, the beat list and the timing. Pure functions decide whether it plays and what happens on each input; a thin DOM layer draws it. The paintings and sounds load as files through the existing folder rules. Small, testable, and reuses the match show's mixer and the scenes' file handling.
2. **A video file.** Render the montage to one MP4 or WebM. Simple timing and smooth push-ins, but about 3–6 MB, a second copy of the art, no way to follow Motion beat by beat, and every art change means re-rendering. Rejected on size and upkeep.
3. **Build it into the match show.** Reuse the match show's player for the montage. It already sequences paintings with sound, but its frames are composited per bout and tied to a game's results. Bending it to a fixed attract reel couples two features. Rejected.

The owner handed over how it's built, so this goes with approach 1.

## Left to the builder

- The exact CSS for push-ins and the lights-up effect, within the rules above. The mockup's values are a fine start.
- How the montage's file list is described: an index the build embeds, or a constant in `opening.ts`. A constant is fine at this size.
- Whether the press screen's sharper painting swap is worth its bytes.
- Where the new check sits in the suite. Use the next free check numbers in docs/INTEGRATION-PLAN.md.

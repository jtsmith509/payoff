# PAYOFF • The Regulars

**An art and sound study for Port Quinlan.** Open the included HTML file in a modern browser. Everything except the external archive links is embedded. This is a demonstration with fictional match data. It never opens or modifies a save.

## Direction for Claude

Start with the title and the crowd inserts. Keep the match result, attendance state, scheduling and save format unchanged. Preserve the existing cheer and its thin version. The supplied JSON files describe additions, not replacements for whole manifests. Review against the current branch before importing. This study used [PAYOFF at f568d49](https://github.com/jtsmith509/payoff/tree/f568d49c47f73dac443721f56596fbc6d451ea09), especially backlog items 82, 89, 92 and 93.

### 1 • Give the cover a second ending

For the biggest attempted pin by a crowd favorite, cut to the watchers once. A near fall and the actual winning pin share the same first two slaps. The crowd should give away nothing before the shoulder comes up. On a successful, popular pin, use PAYOFF's existing cheer. If the crowd wants the other wrestler to escape, the emotional direction can reverse. If there is no reliable read on whom the house wants to win, leave out the partisan reaction.

| From the start of the cue | Near fall in the study | Winning fall in the study |
| --- | --- | --- |
| 0.00 s | crowd-hush + existing B hush, count-2 | Same image and hush, existing B count |
| 0.22 s and 1.02 s | First and second contacts | Identical first and second contacts |
| 1.65 s | crowd-two, then B groan 60 ms later | Hold on the same faces |
| 1.82 s | No third contact, bell or pencil | Third contact, existing crowd, B pop 60 ms later |
| 2.02 s | Return to the match | B bell-finish |
| 3.45 s | No mark on the slip | A pencil check for the deciding fall |

These timings are for review. Drive production from actual match beats. Let the image follow the recorded finish and suppress the built-in count on any other nearfall frame during this sequence. Fire each cue once. The preview reduces the crowd level for a thin house. A separate sparse recording would be better. For a fall that only ties a match, use the existing fall bell. Keep submissions, time limits and non-pin decisions on their own paths. Cancel future cues on seek, skip, pause or unmount. Results-only play should stay instant and quiet.

* Four paint masters go with `packages/web/art/flashes/`. Merge the two objects in `flash-additions.json` into the existing flashes list. They are untinted inserts with no heads. Use the current attendance lookup and generate the 720 × 432 copies with the web package’s art:flashes command. Do not duplicate a sound if a cue is already controlled by the playback timeline.
* A second optional pair in `alternates/` depicts six people in the front row with scattered spectators behind them. Keep those outside the current two-state import. There is no matching intermediate cheer. The official thin variant keeps just the original two front-row spectators.
* `graphics/fall-slip.svg` is a sample at one fall each. The first two checks are illustrative. Build the pencil group from awarded falls only. Check centers in the 720 × 310 viewBox are x = 436, 538, 640 and y = 146, 209. Replace names and edition as text. Hide a third column mark on a straight two-fall win. Change the accessible title and the standing with the marks. Leave unknown or unplayed falls blank. Never infer a fall-by-fall sequence from a final total.

### 2 • Fill the title screen

Keep the current wide strip available. Try `scenes/title-tall.webp` at 4:3 through 16:9 landscape with the original menu. Use a native 680 × 510 viewBox and preserve aspect ratio. A left-aligned cover fit with a 53% vertical anchor keeps the steps and lights. The right 42% stays free of focal detail. Avoid stretching the 4:3 painting through the current 680 × 180 image box. Preserve the phone's existing stacked treatment until it has been tested. Add the new ID to the explicit scene list in the web package's derive-scenes.ts and apply the title’s 0.5 scale. Check the extra packed bytes before shipping both plates.

### 3 • Bring the TV audience back on Saturday

Use the scene sparingly, for a first broadcast or the first interview in a new slot. The man has put his fedora on the table. The woman wears the same pearl earrings. Let players recognize them later. This is visual continuity, never evidence that a particular telecast sold two tickets.

Stack `graphics/receiver.svg` over `scenes/tv-parlor.webp` at the exact same size. Both use 1920 × 1152. The SVG contains an original WHCV-TV example and a reusable clip path. Swap the station group for the guest image with a local URL. In the preview the game’s named portraits are sized to fill the tube. Keep the guest's name as live text outside the set. Use the station actually on air. Do not assert a live transmission, an archived recording, a particular date or a guest without data. A station-only card works if the portrait is missing.

### 4 • Source and sound notes

The new scene and crowd WebPs are opaque, quality 90 with an sRGB profile. They are generated paintings guided by original PAYOFF art. The title was produced at 1448 × 1086, then resampled to the 2720 × 2040 delivery canvas. The others were made at 1619–1620 × 971 and resampled to 1920 × 1152. No outside photo, logo or broadcast was inserted. The HTML also uses reduced copies of the game's title, crowd, crowd-thin, weasel and flash-radford art. The menu is a visual approximation, not a working game menu.

The five local WAVs are mono, 48 kHz, signed 16-bit. The count edits come from the project’s B master with a tail fade before the next slap. Their source trail is inherited, including a secondhand reference for the melon sample. See `provenance/payoff-existing-sounds.json`. The pencil, turnstile and wire machine are original seeded synthesis. They are listening studies with peak measurements, not loudness-matched final mixes. The included script rebuilds the five cues given the original B count master. The preview adds PAYOFF's previously made B hush, groan, pop and bell. The eight archive recordings are linked only.

Use the [recordist’s account](https://blog.freesound.org/?p=1064) and individual CC0 listings in the Sound desk or `provenance/listening-list.json`. These are vintage effects with incomplete original histories. Their specific years and events are unverified. Descriptions in the listening guide are search and editing notes, not an audition log. Before any import, listen to the original WAV, check its listing and retain a source record. Exclude intelligible speech, identifiable events, stray action and redundant bells. Use uncertain sports sources for listening only under the current brief. Never download or load from Freesound in the game.

## What to paint next

| Priority | Moment | Reference and proposed asset |
| --- | --- | --- |
| 1 | The heel cheats in full view | [Shirlie Montgomery’s crowd study, circa 1955](https://artsandculture.google.com/asset/crowd-watching-a-wrestling-match-at-san-jose-civic-auditorium-c-1955-shirlie-montgomery/dAEcjAl6jezzjQ). Give the woman in red the first accusatory gesture. The man is still watching the referee. Paint the same two house sizes. Use it only for a witnessed offense. |
| 2 | The agent sends a photograph | [Notre Dame’s Santos family papers](https://archivesspace.library.nd.edu/repositories/3/resources/2664) describe photographs, embossed printing mats and business records. Build a reusable publicity envelope with the game portrait, its reversed impression and a grease-pencil crop. Bring that same crop back on the bill. |
| 3 | The card changes after printing | [Tacoma’s 1952 programs](https://www.tacomasportsmuseum.org/wrestling-programs/). Set a small substitution slip across only the altered bout on the actual program. Let players unfold the underlying bill. Show both names only if the old booking was retained. |
| 4 | An urgent call from the road | [R20-20 booth recording](https://freesound.org/people/craigsmith/sounds/483338/). Paint the same pay phone with receiver in place and off hook, a folded highway map and a paper message pad. Cue a single mechanical click. Use the real cancellation text. |
| 5 | The broadcaster goes off air | [Chicago Film Archives](https://www.chicagofilmarchives.org/news/2014/09/announcing-our-new-youtube-channel-wrestling-from-chicago/) and [a circa-1950 console at The Henry Ford](https://www.thehenryford.org/collections/explore/artifact/219102). Keep the same parlor, replace the picture with an end slide, and cut to a bare ring under work lights. Use a fictional announcer. |

These links supply historical context and references for original work. The score slip, station graphic and fan continuity are proposed designs, not reproductions of historical objects.

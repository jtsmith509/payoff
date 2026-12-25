# Show-night sounds

The originals for [backlog 170](../../docs/BACKLOG.md), exactly as the owner's generator made them. `packages/web/art/derive-show-sounds.ts` cuts them, brings them to one loudness and writes the game's copies to `packages/web/art/sounds/show/` (Version 372).

## Music

Made with Google's Lyria 3 Pro through MegaScenes from written prompts, 2026-12-24. The owner confirmed that these can be used in the game (D244). Each one carries Google's inaudible SynthID mark.

| File | For | Length | Measured |
|---|---|---|---|
| `before-the-bell.mp3` | The band, before the first bell | 1:55 | 129 beats a minute, −11.7 LUFS, much brighter than the office tunes, ends on one loud hit |
| `new-champion.mp3` | A new champion | 0:37 | 123 beats a minute, −10.7 LUFS, big from the first second, ends on loud hits |
| `december-classic.mp3` | The Classic's opening | 1:01 | 89 beats a minute, −10.8 LUFS, climbs steadily to one long chord. The first ten seconds are very quiet, so lift them for a phone speaker |

All three clip here and there. Nobody has checked them by ear except the owner.

## The ring announcer

Made with ElevenLabs v3 through MegaScenes, voice Brian, 2026-12-24. The owner confirmed that the voice can be used in the game (D245). A speech-to-text check read every word correctly and found no stage directions read aloud.

| File | Calls, in order |
|---|---|
| `announcer-1.mp3` | Ladies and gentlemen · This contest is scheduled for one fall · This contest is two out of three falls · And now, the main event of the evening · The winner of this match · The winner, by disqualification · The time limit has expired, this match is a draw · And still champion · And new champion |
| `announcer-2.mp3` | And new champion · And still champion · Loser leaves town · This is a steel cage match · There are no disqualifications · This is the December Classic |
| `announcer-3.mp3` | This contest is for the heavyweight championship · Good evening, Port Quinlan · Good evening, Millbrook · Good evening, Fairview · Good evening, Cedar Falls · Good evening, Lone Pine |

Use the second take of "new champion" and "still champion". The first take of "new champion" falls away.

## The radio and Channel 6

Made with ElevenLabs v3 through MegaScenes, 2026-12-25, from the lines in [the brief](../../docs/MUSIC-BRIEF.md#the-radio-and-channel-6). Placeholders until January, when they're recorded again with the announcer (backlogs 229 and 233). `packages/web/art/derive-air-voices.ts` cuts them, gives them a small speaker's sound and writes them to `packages/web/art/sounds/air/` (Version 401). A speech-to-text check read every line correctly. Each take also reads its own heading aloud, which stays out.

| File | Voice | Lines, in order |
|---|---|---|
| `radio-1.mp3` | Bill | Saturday night · Tickets · Out on the road · The Lamplight Classic |
| `radio-2.mp3` | Bill | The house band · Half past ten · Small craft warning · Found in the lobby · Fair skies in Fairview · Working late |
| `channel-6.mp3` | Roger | The station's name · Stand by · Good evening · Thirty seconds left · Our sponsor · Trouble with the picture · The switchboard · Good night |

## The crowd

Made with ElevenLabs Sound Effects through MegaScenes, 2026-12-24.

| File | For | Length | Measured |
|---|---|---|---|
| `crowd-waiting.mp3` | A packed hall before the bell and between matches | 0:22, loops | −23.2 LUFS, no clipping. The two ends match in level and tone. The middle is about 4 dB louder than the ends, so a script should even it out before it plays for long |
| `crowd-cheer.mp3` | A big win | 0:10 | −13.4 LUFS. Full volume by 0.9 seconds, then a smooth fade to nothing. Trim the 0.35 seconds of silence at the front |
| `crowd-boo.mp3` | The villain wins, or cheats | 0:10 | −10.8 LUFS, peaking at −0.1 dBFS: turn it down about 3 dB to match the cheer. Builds for 1.5 seconds, holds for 3, then dies away |
| `crowd-uneasy.mp3` | A tense moment, under a close count | 0:05 | −16.6 LUFS. Asked for as a gasp, but it is one level murmur with no hush. It stops mid-sound, so fade the last half second |
| `crowd-gasp.mp3` | A shock: a foul the referee missed, a stolen win | 0:05 | −9.0 LUFS, peaking at 0.4 dBFS: turn it down about 5 dB. One sharp gasp at 0.3 seconds, gone by 2.5. Cut the silence after that |
| `crowd-swell.mp3` | The build to a main event's finish | 0:22 | −16.9 LUFS. Low for fifteen seconds, then a swell that peaks at sixteen and eases off. Asked for as a steady roar, and it isn't one |
| `crowd-two-peaks.mp3` | Not used alone | 0:15 | −10.6 LUFS, peaking at 1.1 dBFS. Loud at both ends and 14 dB lower in the middle |
| `crowd-roar.mp3` | Under a hot match or a main event | 0:10, loops | −10.0 LUFS, level to 0.4 dB. Made here by [roar.py](roar.py) from the loud parts of the cheer, the swell and the two peaks |

Terms: https://megascenes.com/legal/terms, https://ai.google.dev/gemini-api/terms and https://elevenlabs.io/terms-of-use

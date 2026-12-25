# The office music

Twelve short tunes for the hours between shows, with their own on and off switch. The owner asked for "enough music so it's not noticeably repetitive" on 2026-12-24 ([D240](DECISIONS.md), backlog 143). The owner makes the tunes in a music generator. Codex builds [the player](queue/Q114-the-office-music.md).

## What it's for

It's a weekday night in 1952. The show's over in the next town, the phone has stopped, and the promoter is at the desk with next week's card. The player will hear this for an hour at a time while reading, so it has to sit behind the reading. A tune you'd whistle on the way out is too much. You should notice it when it stops.

## How it stays fresh

- **Twelve tunes of two to three minutes,** three seconds apart. That's roughly 28 minutes before you hear anything twice. (Until Version 364 a minute of quiet followed each. It sounded like the music had stopped.)
- **The order changes every time round.** Every tune plays once before a new round starts, and a tune from the end of one round never opens the next. With twelve, no tune comes back until at least six others have played. The game remembers where it was between sessions.
- **Each has its own speed, key and lead instrument,** so two in a row don't sound like the same tune.
- **One small band plays them all,** so it still sounds like one game.
- Tunes can be added one at a time. Six is enough to switch music on, at about 14 minutes before a repeat.

## The first tune

The owner sent one on 2026-12-24 and chose it as **the sound for the whole set**: "Yes, use this sound for the whole set." Every other tune is the same band on another night. Nobody here can hear it, so these are measurements.

- 76 seconds at 75 beats a minute, with B flat as its home chord. The brief asked for 76 and F. Either key is fine.
- The loudness is even all the way through, which suits reading. It's recorded very hot and touches the ceiling in about 20 places, so we turn it down. If the generator offers a WAV, send that instead.
- What looks like a horn leads the first 40 seconds and is the strongest thing in it. The piano leads from there. The owner likes it that way. Keep the horn at that level in the tunes that have one, and no louder.
- It has a proper ending, so it doesn't need to loop. **It's short for the set.** If the generator has an *extend* button, take it to about two and a half minutes.

## In hand

| Tune | Length | What we measured | Closest to |
|---|---|---|---|
| 1 | 1:16 | 75 beats a minute, B flat, a horn then the piano | 1 |
| 2 | 2:29 | 65 beats a minute, F minor, exactly as loud as the first, darker, and the lead sits further back. The bass drops out for about ten seconds at two minutes, then the band comes back and it rings to a close | 5 |
| 3 | 2:27 | 89 beats a minute, B flat, an easy walk, very even. Sounds closest to tune 2. It stops for half a second near the end, then one last chord | 3 |
| 4 | 2:28 | 86 beats a minute, C major, steady, with a quiet last 25 seconds. It has the speed and key of the waltz but it's in four, not three | 4, without the waltz |
| 5 | 2:29 | 60 beats a minute with a slow swing, F major. The lead waits 24 seconds. It's the furthest from the others in sound, and it grows: the middle is about 6 dB louder than the opening | 12 |
| 6 | 2:31 | 86 beats a minute, F major, the piano alone. By far the most different from the rest: hardly any bass and almost nothing above the middle, like an old record. It thins out for the last 45 seconds | 11 |
| 7 | 2:28 | 81 beats a minute, D minor, the guitar trio with no drums. Even all the way through and it doesn't clip. The guitar plays the melody through, then again a minute later. Closest in sound to tune 1 | 7 |
| 8 | 2:37 | 74 beats a minute, E major, the organ blues. The steadiest of the set. Closest in sound to tune 1 | 10 |
| 9 | 2:28 | 108 beats a minute, D, a light swing with a clarinet. The quickest of the nine, and very quiet for its first eight seconds. Closest in sound to tune 1 | 6 |
| 10 | 2:24 | About 123 beats a minute, G major, muted horns together | The second set, 1 |
| 11 | 2:29 | About 81, A major, a lap steel guitar | The second set, 2 |
| 12 | 2:27 | About 89, B flat major, the waltz. Among the closest in sound to the first nine | The second set, 3 |
| 13 | 2:16 | 112, F major, a harmonica | The second set, 4 |
| 14 | 2:30 | 99, D minor, the rumba | The second set, 5 |
| 15 | 2:27 | About 117, F major, a vibraphone. The closest in sound to the first nine | The second set, 6 |
| 16 | 2:28 | About 91, C major, an accordion | The second set, 7 |
| 17 | 2:28 | 129, E flat major, boogie piano alone. By far the least like the others | The second set, 8 |
| 18 | 2:28 | 70, D minor, the bass has the tune | The second set, 9 |
| 19 | 2:17 | About 60, F major, a tenor saxophone. The slowest | The second set, 10 |

**Nineteen office tunes, 45 minutes of music** (the second ten came on 2026-12-25, for Version 401). Three seconds apart, about 46 minutes pass before a repeat. All are in the repository, trimmed and brought to one loudness. Most are recorded hot enough to clip, tune 3 the most, so a WAV or a quieter export is worth having if the generator offers one.

**Show night (backlog 170).** Three pieces and the ring announcer are in hand. The originals are in [design/show-sounds](../design/show-sounds/README.md). Nothing plays them yet.

## The next ones

The owner bought 1,000 credits on 2026-12-24. Lyria 3 Pro costs 23 a tune, so that's 43 tries. The order:

1. **Done: three more office tunes** (7, 10 and 6 in the list below).
2. **Done: show night and the big moments.** A big band before the bell, a short piece for a new champion and an opening for the December Classic.
3. **Done: the ring announcer.** Lyria makes music, not speech, so these come from ElevenLabs v3 through MegaScenes, at [29 credits for 1,000 characters](https://megascenes.com/pricing). Wrestlers' names are made up fresh in every territory, so the lines have to be general, such as "This is the main event of the evening."
4. **Next: sound effects.** The bells and ring sounds are real recordings and stay. The crowd is built from other sounds (backlog 89), so a real one comes first: the hall murmur, a cheer, a boo, a gasp and a full house. MegaScenes lists ElevenLabs Sound Effects from 1 credit.

**The voice is Brian.** The owner tried George first, whom ElevenLabs' help pages suggest is British. Brian is one of ElevenLabs' [default voices](https://elevenlabs.io/docs/voices/default-voices), and those [expire on December 31, 2026](https://elevenlabs.io/docs/help-center/product/voices/my-voices/what-are-default-voices), so his calls need to be recorded before then. The voice settles as a take goes on, so put the biggest line first.

The owner confirmed on 2026-12-24 that the voices can be used in the game (D245).

## The second set

The owner, 2026-12-25: *"The music is starting to get repetitive. We'll need some more tracks."* Backlog 231.

Nine tunes last about 22 minutes, and five of the later eight measured closest in sound to the first. One small band at nearly one speed was the aim of the first set (D240). It holds together, and it's also why it wears thin. These ten keep the room, the year and the even loudness, and change the rest: horns together, lap steel, harmonica, accordion, vibraphone, tenor saxophone, a bass that carries the tune, a waltz and a rumba, from 60 to 128 beats a minute. Each prompt stands alone and is under 400 characters. Don't start them from the first tune.

### 1. Swing with muted horns

Quick and cheerful. Horns playing together, which none of the nine has.

```text
Instrumental, early 1950s small swing band, 124 BPM, F major. Three muted horns play a short riff together and leave gaps for the upright piano to answer. Walking bass, brushes. Cheerful, light on its feet, never loud. Small wooden room, warm old microphone. Even volume, plain ending, about two and a half minutes. No vocals, no solos that show off.
```

### 2. Steel guitar on the porch

Lazy and sunny.

```text
Instrumental, early 1950s, 78 BPM, G major. A sliding lap steel guitar leads, with a soft strummed guitar and upright bass. No drums, no piano. Lazy and sunny, like a radio on a porch. Small wooden room, warm old microphone. Even volume, plain ending, about two and a half minutes. No vocals.
```

### 3. The waltz

In three, which none of the nine is.

```text
Instrumental, slow jazz waltz in 3/4 time, 88 BPM, C major, early 1950s. Upright piano leads, with upright bass and brushes. A little old-fashioned, like the last dance at a lodge hall. Small wooden room, warm old microphone. Even volume, plain ending, about two and a half minutes. No vocals, no horns.
```

### 4. The road at night

For driving between towns.

```text
Instrumental, early 1950s road tune, 112 BPM, A major. Harmonica leads softly over a strummed acoustic guitar, upright bass and a shuffle on brushes. No piano. Two-lane highway at night, windows down, in no hurry. Warm old microphone. Even volume, plain ending, about two and a half minutes. No vocals, no wailing.
```

### 5. Rumba

Warm, with a hand drum in place of the brushes.

```text
Instrumental, soft early 1950s rumba, 98 BPM, F minor. Upright piano leads over a hand drum, quiet maracas and upright bass. A warm night with the windows open. Small room, warm old microphone. Even volume, plain ending, about two and a half minutes. No vocals, no horns, no big finish.
```

### 6. Monday morning

Bright and busy.

```text
Instrumental, early 1950s vibraphone quartet, 116 BPM, E flat major. Vibraphone leads, with light piano, walking bass and brushes. Bright and busy, like an office on a Monday morning. Small wooden room, warm old microphone. Even volume, plain ending, about two and a half minutes. No vocals, no horns.
```

### 7. The harbor cafe

Port Quinlan is a harbor town.

```text
Instrumental, early 1950s, 92 BPM, D minor. Accordion leads, played gently, with a plucked acoustic guitar and upright bass. No drums, no piano. A cafe by the harbor late at night, a little wistful. Warm old microphone. Even volume, plain ending, about two and a half minutes. No vocals.
```

### 8. Boogie in the next room

The quickest, and piano alone.

```text
Instrumental, solo upright piano, light boogie-woogie, 128 BPM, C major, early 1950s. Rolling left hand, played softly, as if somebody is practicing in the next room. Slightly worn piano. No bass, no drums. Even volume, plain ending, about two and a half minutes. No vocals, no showing off.
```

### 9. The bass has the tune

Slow and a little sly.

```text
Instrumental, early 1950s trio, 70 BPM, A flat major. The upright bass plays the tune and the piano answers it in a few notes. Brushes. Dry and a little sly, with lots of space. Small wooden room, warm old microphone. Even volume, plain ending, about two and a half minutes. No vocals, no horns.
```

### 10. Last call

The slowest. A tenor saxophone, which none of the nine has.

```text
Instrumental, last-call ballad, 60 BPM, B flat major, early 1950s. Tenor saxophone, low and breathy, with a few piano chords, upright bass and brushes. The chairs are going up on the tables. Small wooden room, warm old microphone. Even volume, plain ending, about two and a half minutes. No vocals, no showing off.
```

## The radio and Channel 6

Three recordings, ElevenLabs v3 through MegaScenes (backlog 233). Every line holds in any career, whoever is on the roster. Placeholders until January 2027.

### 1. The radio, selling the show

Voice: **Bill**. In a big-show week the Saturday lines play, the road line in the other weeks, the Classic line in December.

```text
[warm, unhurried, a small-town radio man] Wrestling, this Saturday night, at Memorial Hall in Port Quinlan. Doors open at seven thirty. Bring a cushion.

Tickets for Saturday's wrestling are on sale at the box office. The good ones face the ring.

[dry] The wrestlers are out on the road again this week. If one of them stops you for directions, he wants Route Nine.

[quietly proud] The Lamplight Classic. Memorial Hall, one night only. Dress warm, and get there early.
```

### 2. The radio, late at night

Voice: **Bill**. Heard now and then between two tunes while you're at the desk.

```text
[relaxed, late at night, close to the microphone] That was the house band. They'll play something else if you ask them. They'd rather you didn't.

It's half past ten in Port Quinlan. If you're still at your desk... go home.

[reading a notice] Small craft warning on the harbor tonight. Large craft, use your judgment.

Found in the lobby at Memorial Hall: one brown hat, one black glove, and a set of teeth. Call the station.

[amused] Fair skies tomorrow in Fairview. We'll never hear the end of it.

[softly] This next one goes out to everybody working late.
```

### 3. Channel 6

Voice: **Roger**. Before, during and after your broadcast.

```text
[bright, clear, live on the air] This is WHCV, Channel 6.

Wrestling is next. Stand by.

Good evening, everybody. It's half an hour of wrestling, and we'll do our best to keep them out of the front row.

[quickly, off balance] We have thirty seconds left, and nobody has told THEM.

And now, a word from our sponsor.

[apologetic] We're having some trouble with the picture. Please don't hit the set.

[pleased] Our switchboard is lit up like a tree. One at a time, please.

That's our time. Good night, and go easy on the furniture.
```

## License

All the music was made with **Google's Lyria 3 Pro through [MegaScenes](https://megascenes.com/legal/terms)**, the first six tunes on free credits and the rest on bought ones (the owner, 2026-12-24). This comes from the published pages that day, read through search because this project's network can't open them. It isn't legal advice.

| Whose rules | What they say |
|---|---|
| MegaScenes | It claims no ownership of what you make. Commercial use is allowed within the rules of whoever makes the model. |
| Google, for its developer service | It [claims no ownership](https://ai.google.dev/gemini-api/terms) of what's generated. No line says yes or no to selling music. A general clause limits redistributing content that comes back from Google's services, and people have asked whether it reaches music without an answer from Google. |
| Google, for its cloud service | The [Lyria 3 page](https://docs.cloud.google.com/gemini-enterprise-agent-platform/models/lyria/lyria-3) says customers may use it "for production or commercial purposes". |

MegaScenes doesn't say which of the two Google services it uses, and that decides whether the clear yes applies. **The owner settled it on 2026-12-24: "Confirmed we can use the songs."** A license note sits beside each tune in `packages/web/art/music/`. Keep whatever MegaScenes sent with your own records, and send a copy to go with the notes.

Every Lyria tune carries an inaudible mark that says it was made by AI (Google calls it SynthID). That fits the honest line planned for Credits (backlog 165). Google may also make something similar for someone else.

## Paste this

**If the generator can start from a tune you already have,** start each one from the first tune. That holds the band and the room together better than words can. Then paste the first block and add one line from the list under it. If the words you used for the first tune were different, send them and this block will be rewritten to match.

```text
Instrumental only. Early 1950s small-group jazz, after hours in a small wooden room. Brushes on snare, upright bass, warm upright piano. Sparse and unhurried, lots of space. Mono-era ribbon-microphone warmth, no vinyl crackle. Steady volume. Starts straight in, ends quietly on its own, no fade. About two and a half minutes.
```

| | Add this line |
|---|---|
| 1 | Slow blues with a lazy swing, 76 BPM, B flat major, muted trumpet far back in the room. *(The one the owner sent.)* |
| 2 | Slow ballad, 64 BPM, D flat major, piano leads, a few notes at a time. |
| 3 | Easy walking blues, 92 BPM, G major, soft vibraphone leads. *(The third one sent is closest to this.)* |
| 4 | Slow waltz in three, 84 BPM, C major, piano leads, no horn. |
| 5 | Minor blues, 70 BPM, C minor, muted trumpet, a little lonely. *(The second one sent is closest to this.)* |
| 6 | Light easy swing, 104 BPM, E flat major, clarinet in its low register, very soft. |
| 7 | Trio with no drums, 80 BPM, A minor, hollow-body jazz guitar leads, played gently. |
| 8 | Slow rumba, 88 BPM, F minor, soft hand drum in place of the brushes, piano leads. |
| 9 | Slow swing, 72 BPM, A flat major, the upright bass carries the tune and the piano answers it. |
| 10 | Slow blues, 78 BPM, F major, small electric organ, very soft, in place of the piano. |
| 11 | Solo upright piano, 86 BPM, G major, old stride style played slowly, no bass or drums. |
| 12 | Last-call ballad, 60 BPM, B flat major, tenor saxophone, low and breathy, no showing off. |

**Leave out**

```text
vocals, humming, crowd noise, applause, drum solo, showy solos, strings, synthesizer, lo-fi hip hop beat, modern drums, vinyl crackle, tempo change, build-up, dramatic ending
```

If there's one box for everything, paste the first block and your line, then add "No vocals."

Make two or three of each and keep the best. Don't name a song, a band or a player in the box, even as "in the style of". They have to be original tunes.

## How to choose

Play each one for ten minutes while you do something else.

- Could you read a page of the game over it?
- Does it sound like a room in 1952, or like a film about one?
- Is it the same loudness all the way through?
- Play it straight after the first tune. Is it the same band in the same room?
- Play it to a song-recognition app. If it names a record, bin it.

Keep the ones you forgot were on.

## What to send

- Each whole file, WAV if the generator offers it, or the best MP3. A link that runs out in an hour is fine if it comes while we're talking.
- The generator's name, the date and the plan you're on.
- **Its license terms, once, saved as a page or a PDF.** They have to allow music in a game that's sold. The six Lyria tunes are settled (see License above). A different maker needs its own check.

## What happens next

- We match the loudness across the set and trim the silence at each end.
- Each tune is its own file, about 2 MB, fetched one at a time and only when music is on. The game's page grows only by the switch. The offline single file has no music.
- **Music** gets a switch and a volume in Settings, apart from Sound. It starts only after the player presses something, as browsers require. It drops out for the show, where the crowd and the bell do the work, and comes back at the office.
- **It's on for a new player** (D244). The first tune brings a note with *Turn it off*, and the menu in a game has the same button.
- Credits says how the music was made, in the same line as the pictures (backlog 165).

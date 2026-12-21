# The Regulars: the cover's second ending, the couple at home, a taller title, the falls slip, and five sounds

**Status:** design for the owner's approval. Page and art only: the engine, constants and saves are unchanged.

**Sources:**
- The owner's demo `PAYOFF-The-Regulars.html` and proposal (2026-12-16).
- "Plan Regulars next", and five answers:
  1. "A, plus the part of B the game can already support": the pictures follow what happened tonight, plus the couple at home and the thin house.
  2. The couple at home appears in the **broadcast week's results**.
  3. The scorecard fills in **during the match show**.
  4. Sound reaches the gate tally and the telegrams **under the same Sound switch**.
  5. **"Add to what's there, one release".**
- **The art pack:** the owner's branch `regulars-art` (commit 88318c0), folder `packages/web/art/regulars/`. Its `README.md` is the owner's written direction. Where this design quotes it, the README is the authority.

## Why

The match show already shows the ring and one cheering crowd. The demo shows that the crowd is a character too.

Two regulars are in every crowd painting: the man in the gray hat and the woman in the red coat with pearls. They lean in over a cover, and the count reaches two over their faces. Then the shoulder comes up and they sag, or it doesn't and they leap. When the hall is nearly empty, the two of them are still there. On a Saturday the station is on the air, they are at home in front of the set. The man's fedora is on the table and she wears the same pearl earrings, so a player can recognize them later.

The game already knows each fact this needs:
- who covered whom;
- whether the pin held;
- who the house favors (face or heel);
- whether the house was thin;
- what aired.

This release lets the pictures and sounds answer those facts. It also:
- gives tall screens a title painting that fits them (BACKLOG 92);
- gives falls matches the paper slip that their result already implies.

Success is two things. A player watching a big cover can't tell from the crowd whether it's over until the shoulder comes up. And a player who sees a thin house sees the two regulars still there.

## Goals

1. **The cover's second ending.** Once per bout that qualifies, the show cuts to the watchers for a cover. The first two counts are the same whether the pin holds or not. Then the crowd answers the result.
2. **The thin house** uses each crowd painting's thin version. The two regulars stay in an empty hall, and the crowd sounds play quieter.
3. **The couple at home.** On the results of a first broadcast, or of the first interview in a new slot, they watch the set. The guest is in the tube, or the station's card is.
4. **The taller title painting** on landscape screens from 4:3 through 16:9.
5. **The falls slip** in the match show, for a falls bout. It is checked as each fall is awarded.
6. **Five new sounds**, all under the one Sound switch:
   - `count-1` and `count-2` in the cover;
   - `pencil-tick` on the slip;
   - `turnstile` on the box office tally;
   - `wire-desk` on opening a telegram.

## Non-goals

- **The Freesound recordings.** They are listening material only. The game never downloads or loads anything from Freesound. A later swap of files needs the owner's listening, the original listing and a source record (README §4).
- **The archives and the "What to paint next" list:** the heel cheats in full view, the agent's photograph, the substitution slip, the road call, the station going off the air. These are later collections.
- **The `alternates/` pair** (six people in the front row, scattered behind). The README keeps them out of this two-state import, because they have no matching cheer.
- **Empty-seat paintings.** The official thin version keeps the two regulars.
- **A slip the player writes on.** The slip records what happened; it is not a control.
- **Crowd moments outside the big night's match show.**
- **Any change to results, money, attendance, scheduling or saves.**
- **The playback options decided in BACKLOG 93** (watch modes, Pause, Speed). This design must not make them harder. Its cues cancel on skip, seek, pause and unmount, and a results-only show stays instant and quiet.

## Anti-goals (a failure even if it works)

- **The crowd giving the result away early.** Nothing in the first two counts may differ between a near fall and a winning pin: not the picture, the sound, the timing or the slip.
- **The crowd contradicting the result,** or picking a side the house has no reason to take. Every choice is read from the same report the result line reads. When there is no reliable read on whom the house wants, there is no partisan reaction.
- **Telling the player something the data doesn't hold.** That includes:
  - a guest in the tube without one in the broadcast;
  - "live", "recorded" or a date for the broadcast;
  - a fall-by-fall order guessed from a final score;
  - two tickets sold because of a telecast (the couple are continuity, not evidence).
- **A longer show.** A five-bout card stays under 55 s (BACKLOG 93).
- **Sound that surprises.** No sound plays when Sound is off, or before the player has clicked anything. No cue fires twice, and no cue fires after a skip.
- **Wrestler copy with "his" or "her".** Any line naming a wrestler goes through `pro(id)` or is written without a pronoun. The regulars aren't wrestlers.
- **The 1952 words broken.** No "taped", "audition", "pilot fee" or "episode" in a page string. The era-words test stays green.

## Flag for the owner

My earlier framing was "their seats go empty in a thin house". The art and the README do the opposite: in the thin paintings the two regulars stay in their seats in an empty hall. This design follows the art.

## Constraints

- **The pack's files.** The masters are already the right shape:
  - `flashes/crowd-hush.webp`, `crowd-hush-thin.webp`, `crowd-two.webp`, `crowd-two-thin.webp`: 1920×1152, inserts, untinted, no heads.
  - `scenes/title-tall.webp`: 2720×2040.
  - `scenes/tv-parlor.webp`: 1920×1152, with the `window` [681, 207, 549, 422].
  - `graphics/receiver.svg` (1920×1152, the tube's clip path and the WHCV-TV card).
  - `graphics/fall-slip.svg` (720×310).
  - `sound/*.wav`: mono, 48 kHz, 16-bit.
  - `flash-additions.json` and `scene-additions.json` are additions to merge into the existing manifests, not whole manifests.
- **Where they go.** The flash masters go with `art/flashes/`; their copies come from `art:flashes`. The scene masters go with `art/scenes/`; their copies come from `art:scenes`, with `title-tall` added to the explicit list in `derive-scenes.ts` at the title's 0.5 scale. The owner's commit is merged into the build branch, not rebased, so its history stays.
- **Budgets.** The scene budget is 1,310,720 bytes, with 988,705 used, about 322 KB free. The page budget is 6,291,456 bytes, with about 487 KB free.
  - Measured at the pipeline's quality 80: `title-tall` at 0.5 scale is 77,288 bytes, and `tv-parlor` at 0.75 scale is 163,196 bytes. That is about 240 KB of scene data, and about 320 KB of page once encoded.
  - Both fit. The budget tests must stay green.
  - The crowd frames and the sounds are folder files and don't count toward either budget.
- **Thin house rule.** A thin version is used when `venueState(attendance, capacity) === 'light'`, as today (`matchShowOf` → `planFlash`).
- **The planner is pure** (`show-plan.ts`): no DOM, no `Math.random`, and every choice comes from the bout's keyed stream.
- **The existing cheer** (`crowd`, `crowd-thin`, sound `pop`) is kept as it is. Its mid-bout use stays.
- **Sound** plays through `show-sound.ts` (`makeMixer`, `SOUND_KEY = 'payoff-sound'`, on by default). The new WAVs are encoded to mp3 beside the wav, as the existing sounds are. The `source`, `sha256` and provenance files from the pack are kept with them.

## Approaches considered

1. **Add to what's there, one release (chosen by the owner).**
   - The pieces: two new flash inserts beside `crowd`, one new sequence in the existing planner, two new packed scenes, the slip drawn as game paper, and the new sounds through the existing mixer.
   - The trade-off: one release touches the show, the results, the title and the paper. Each change is small and reuses a system already in the game.
2. **A crowd layer under every frame.** The regulars would be painted into each wide frame's background, with poses per beat. It looks right, but it means new art for every wide frame in both divisions.
3. **Ship in pieces** (title, then crowd, then the parlor, then sounds). Each piece ships sooner, but it takes four suite runs and four publishes. The owner asked for one release.

## The design

### 1. The cover's second ending (match show)

**New frames** (inserts, from `flash-additions.json`):

| id | painting | thin | sound | hit |
|---|---|---|---|---|
| `crowd-hush` | the house leans in | the two regulars alone, leaning in | `hush` | 0 |
| `crowd-two` | hands to heads: two, not three | the two alone, groaning | `groan` | 0.06 |

The existing `crowd` (with `pop`) is the cheer.

**Which bouts** (the owner: "Every main event"):
- **every big night's main event**, in any house, thin or full;
- **a blowoff** under today's rule (`crowdOk`: a sellout or a hot bout, not a plain short bout).

Either way, the cover needs a read (below). The thin paintings therefore show on every thin night whose main event is face against heel.

**Which cover: "the biggest attempted pin by a crowd favorite", once per bout.**
- The house favors the face. A cover has a **read** only when the two wrestlers are on opposite sides.
- The owner chose "near fall if one". The sequence goes on the bout's **near fall with a read** (the `nearfall` beat), when the bout has one. Otherwise it goes on the **winning pinfall with a read**. That way a player sees both endings over a season and can't tell from the crowd shot which one is coming.
- A bout ending by DQ, count-out, submission, time limit or a broken finish keeps that ending on its own path. Its near fall can still carry the sequence.
- A falls bout's first fall is its `nearfall` beat, but it is a real pin. When it carries the sequence, it takes the "pin holds" ending, except that no `bell-finish` plays, because the bout goes on.

**The sequence** (README §1's table; timings are review values, and the production timing follows the match's beats):

| From the cue | A near fall | A pin that holds |
|---|---|---|
| 0.00 s | `crowd-hush` with `hush`, and `count-2` | the same picture and `hush`, and the full `count` |
| 0.22 s and 1.02 s | first and second contacts | identical first and second contacts |
| 1.65 s | `crowd-two`, then `groan` 60 ms later | hold on the same faces |
| 1.82 s | no third contact, no bell, no pencil | third contact, then `crowd` and `pop` 60 ms later |
| 2.02 s | back to the match | `bell-finish` (only when the pin ends the bout) |
| 3.45 s | no mark on the slip | a pencil check for the fall, when the bout is a falls bout (§4) |

**Which way the reaction goes.** This is the "reverse" in README §1. The reaction pictures follow what the house wanted:
- **A face covers a heel.** Near fall: `crowd-two` (the favorite didn't get it). Pin holds: `crowd` (cheer).
- **A heel covers a face.** Near fall: `crowd` (cheer: the favorite escaped). Pin holds: `crowd-two` (dismay).
- **No read** (face against face, or heel against heel). No sequence and no partisan reaction. The bout is drawn as it is today.

**Other details.**
- **The built-in count:** during the sequence, the `count` that any `nearfall` frame carries is suppressed, so the count is heard once. *My call:* `count-1` and `count-2` are used only inside the sequence. Every other near fall keeps today's sound.
- **The mid-bout cheer** is not added to a bout that gets the sequence. That keeps one crowd moment per bout.
- **Time.** The sequence takes the place of the cover's own frames and the planner's filler inserts, inside the bout's target count. *My call:* the show may differ in length from today's for the same seed, but a five-bout sellout card stays under 55 s. A unit test pins it.
- **Thin house.** Both pictures use their thin versions, and the crowd sounds (`hush`, `groan`, `pop`) play at a reduced level. *My call:* that level is set by the builder and kept the same for all three.
- **Cancelling.** Every scheduled cue in the sequence cancels on Next bout, skip, seek, pause, leaving the show, or Sound turned off. A cue fires at most once.
- **What a screen reader hears:**
  - "In the stands, the crowd leans in over the count."
  - Then either "… groans: two, not three", or "… is on its feet".
  - In a thin house: "In a thin house, the two regulars lean in" and so on.

  No wrestler pronouns.

### 2. The couple at home (broadcast week results)

**When.** On the results of a week with a broadcast, only:
- for the **first broadcast** of a run (the first week anything aired for this promotion in this game); or
- for the **first interview in a new slot** (the first week an interview aired in a slot that hadn't carried one before).

This covers every station path that uses the shared station line (`tvRundown`): Channel 6, TV Bids and the sandbox offer. It's sparing by design, so the couple stay a recognition, not wallpaper.

**What.** `tv-parlor` as a packed scene, with `receiver.svg` stacked over it at the same 1920×1152 size, clipped to its tube.
- **The tube shows the guest:** the interviewee's portrait, sized to fill the tube. The guest image comes from a local URL, never a remote one.
- **Otherwise the station's card**, for the station actually on air: its call letters and channel in place of WHCV-TV and 6. Only data the game has goes on the card. For example, "Harbor City" appears only when the station is the home town's.
- **If the guest has no portrait,** the station card shows instead.

**The caption.** The guest's name sits outside the set as live text, one line under the picture:
- "<Name> on <station>"; or
- "<station>" alone when the card is shown.

It never says live, recorded, a date or a time.

**Where.** It goes beside the station line on a wide screen, and full width just above it on a phone, wherever that line sits in the week's report. It doesn't move the line up the page. *My call:* at 390×844 the picture and the line fit on one screen together, so one scroll shows both.

**What a screen reader hears.** "At home, a couple watch <station> on the set: <Name>." or "… : the station's card."

### 3. The taller title painting (BACKLOG 92)

- **When.** `title-tall` (4:3) shows on **landscape** screens from 4:3 through 16:9. *My call:* the cut is the viewport's width ÷ height ≤ 1.8, which takes in 16:9 = 1.78. Wider screens keep the strip.
- **Portrait phones** keep their existing stacked treatment until it has been tested (README §2).
- **How it's drawn.** A native 680×510 viewBox, cover fit, left-aligned, anchored at 53% vertically. That keeps the steps and the lights, and the right 42% stays free for the menu. It is never stretched through the strip's 680×180 box. The menu is unchanged.
- **One painting at a time.** Only one of the two is drawn, and the choice is redone on resize.
- **Loading.** It is a packed scene, so it loads with the page and has no blank first frame.

### 4. The falls slip (match show)

**When.** Only in a falls bout (`m.stip === 'falls'`, or `m.falls` is set).

**What.** The `fall-slip.svg` design (720×310), drawn as game paper:
- the promotion's name;
- the night's edition line;
- "Best two falls in three", with columns 1st, 2nd and 3rd;
- the two billed names, in live text;
- a standing line ("One fall apiece", "<Name> leads", "<Name> wins, two falls to one"), so the line holds no wrestler pronoun.

The accessible title says the same as the marks.

**Marks.** A mark goes only for an **awarded** fall, in that fall's column, on the row of the wrestler who took it. The check centres are x = 436, 538, 640 and y = 146, 209.
- The order comes from data only: the first fall's taker (`firstFall`) and the final score. With both known, the order is determined, not guessed:
  - `2-0`: W, W;
  - `2-1`: the first fall's taker, then the other wrestler, then W;
  - `1-1`: the first fall's taker, then the other wrestler, then "Time" in place of a third mark.
- **Without `firstFall`** (older reports), no fall is marked; the standing line alone gives the final score.
- **On a straight two-fall win** the third column stays empty.

**When each mark appears**, with a `pencil-tick` (Sound on):
- **The first fall:** at its cover's third count. When the sequence is on that cover, the mark appears at the 3.45 s point.
- **A fall that only ties the match**, with the existing `bell-fall`. *My call:*
  - When the winner ties it (the first fall was the loser's), the mark goes at the winner's `comeback` frame. If the bout has no `comeback`, it goes at the first frame after the first fall where the winner is on top.
  - When the loser ties it (the first fall was the winner's, or on a draw), the mark goes at the first frame after the first fall where the loser is on top. If there is none, it goes at the frame right after the first fall.
  - The planner adds no beat for this.
- **The deciding fall:** at the closing `count`, or as the result line shows on a DQ or a painted finish.

**On screen.** The slip stays through the bout's closing picture and Next bout, until the next bout's bell. A polite live region reads each mark once ("First fall: <Name>.").

*My call:* the plan carries each mark on the frame where it lands, so the rule is tested without a browser.

### 5. Sounds beyond the show (one Sound switch)

- **Turnstile:** once, the first time a week's Show File shows its box office tally (`sf-tally`). It plays only when Sound is on and the File was opened by a click, or right after the Run click that played the show. It doesn't replay on re-render or on reopening the same week's File.
- **Wire desk:** once each time a click opens a telegram (`wire-top`). That covers picking it in the Inbox and a link that jumps straight to it. *My call:* it doesn't play for the telegram already open on top when the Inbox opens.
- Both go through the show's mixer path. With no running audio context and no click to start one, they stay silent and never throw.

### Wording

New page strings are:
- the frame descriptions in §1;
- the parlor caption and description in §2;
- the slip's heading, column labels, standing lines, mark announcements and "Time".

None of them gives a wrestler a pronoun, and none uses an era word.

## Left to the builder

- Each new frame's hold time and the scheduling of the timed cues, within the sequence's order and the 55 s budget.
- The thin house's reduced crowd level.
- How the slip is placed on a phone and on a wide screen, provided it covers no wrestler's face in any flash frame at 390 px or 1280 px.
- How the receiver overlay and the portrait are composed in the results.
- Which pack folder (`a`/`b`) the new sounds sit in, provided the mixer finds them on both sound sets the game ships.
- The test hook that reads which sounds played and when.

## Tests

**Planner unit tests (`show-plan`):**
- A face's near fall on a heel: crowd-hush, then crowd-two, with count-2 and no third contact.
- A face's winning pin, in a bout with no near fall: crowd-hush, then crowd, with the full count and bell-finish.
- A bout with both a near fall and a winning pin: the sequence on the near fall only.
- A heel's near fall on a face: the cheer.
- A heel's winning pin on a face: crowd-two.
- Face against face: today's frames exactly.
- No mid-bout cheer in a bout that gets the sequence.
- A semi or undercard bout that isn't a qualifying blowoff is unchanged. A thin house's main event gets the sequence.
- The first two seconds are identical between the two endings, for the same bout key.
- A five-bout sellout card's length stays under 55 s.
- The slip's marks land as §4 says for `2-0`, `2-1` and `1-1`, with none when `firstFall` is missing.

**Manifest and budget tests:**
- The two new frames are merged, each with its thin version, and their sounds exist.
- `title-tall` is in the scene list at 0.5.
- The scene and page budgets hold.

**Browser checks:**
- A sellout main event plays the sequence in order.
- A thin house loads the thin files.
- Next bout during the sequence cancels its cues.
- A falls bout's slip shows its marks and stays to the closing picture.
- The parlor shows on a first broadcast's results with the guest or the card and the caption, and does not show on an ordinary broadcast week.
- The title shows `title-tall` at 1024×768 and 1280×720, the strip at 1600×600, and the stacked treatment at 390×844.
- With Sound off, no sound plays.
- With Sound on, the turnstile plays once per week's File, and the desk once per telegram opened.

**Standing tests:** the era-words test and the pronoun rule stay green.

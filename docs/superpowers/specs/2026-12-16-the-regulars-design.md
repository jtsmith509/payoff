# The Regulars: crowd reactions, the couple at home, a taller title, the falls scorecard, and five sounds

**Status:** design, for the owner's approval. Page and art only; the engine, constants and saves are unchanged.
**Source:** the owner's demo `PAYOFF-The-Regulars.html` and proposal (2026-12-16), then "Plan Regulars next" and five answers:
1. "A, plus the part of B the game can already support": the pictures follow what happened tonight, plus the couple at home and the thin house.
2. The couple at home appears in the **broadcast week's results**.
3. The scorecard fills in **during the match show**.
4. Sound reaches the gate tally and the telegrams **under the same Sound switch**.
5. Approach: **"Add to what's there, one release"**.

## Why

The match show already shows the ring and one cheering crowd. The demo shows that the crowd is a character too. Two regulars, the man in the gray hat and the woman in the red coat with pearls, are in every crowd painting. They lean in before a count, sag when the favorite is kicked out on, and leap up when the favorite survives. They are still there when the hall is nearly empty. The game already knows each part of that: who is on top at a near fall, who is the favorite (face or heel), and whether the house was thin. This release lets the crowd answer those facts. It also puts the same pair at home in front of the television when a bout airs, gives tall screens a title painting that fits them (BACKLOG 92), and gives falls matches the paper scorecard that the result already implies.

Success means two things. A player who watches a main event can tell from the crowd alone whether the favorite was in trouble. A player who sees a thin house sees the two regulars still there.

## Goals

1. **Crowd reactions in the match show** follow the bout. The crowd hushes before a near fall, then groans or cheers after the kickout, depending on who was on top.
2. **Thin house:** in a thin house, every crowd beat uses its thin painting, chosen by the rule that already picks thin frames.
3. **The couple at home** appear in the results of a week with a broadcast. The person shown on their screen is the one the broadcast featured.
4. **The taller title painting** shows on screens nearer 4:3 than the strip's 3.8:1.
5. **The falls scorecard:** a paper slip in the match show for a falls bout. It is ticked as each fall happens and stays on the bout's closing picture.
6. **Five new sounds:** the referee's "one" and "two" on a near fall, a pencil tick on the scorecard, a turnstile when the box office tally first shows, and a telegraph desk when a telegram is opened. Every sound is under the one Sound switch.

## Non-goals

- The Freesound recordings (Craig Smith's USC CC0 set). They are a later swap of files once the owner has downloaded the ones they like. This release uses the demo's own sounds.
- The archives (Santos Papers, Tacoma 1952 programs, Shirlie Montgomery) and the eight further art collections in the proposal.
- Empty-seat paintings. The art keeps the two regulars in a thin house (see "Flag" below).
- A scorecard the player writes on. The owner chose "fills in during the match show". The slip records what happened; it is not a control.
- Crowd reactions anywhere but the match show's big night. The road nights have no show.
- Any change to results, money, attendance or the engine. The pictures read the report; they never change it.
- The playback options decided in BACKLOG 93 (Full show / Main event only / Results only, Pause, Speed). They are a separate release. This design must not make them harder.

## Anti-goals (a failure even if it works)

- **The crowd contradicting the result.** For example, a cheer when the heel kicks out of the face's cover. The reaction is decided from the same report the result line reads, never by chance.
- **A longer show.** BACKLOG 93 holds a five-bout card under 55 s. The new beats replace filler inserts; they do not add time (see "Time").
- **Sound that surprises.** No sound plays with Sound off, before the player has clicked anything, or twice for the same moment on a re-render.
- **Wrestler copy with "his" or "her".** Any line naming a wrestler goes through `pro(id)` or is written without a pronoun. The regulars are not wrestlers, so "the man in the gray hat" is fine.
- **1952 words broken.** No "taped", "audition", "pilot fee" or "episode" in any page string. The couple watch "a broadcast" on "the set". The era-words test stays green.

## Flag for the owner

My earlier framing was "their seats go empty in a thin house". The demo's art does the opposite: in the thin paintings the two regulars are still in their seats, and the hall around them is empty. This design follows the art. The thin house reads as "even here, these two came". If the owner wants their seats empty on the worst nights, that is a new painting and a rule for "worst", and it is not in this release.

## Constraints

- **Flash frames** are 1920×1152 sources in `packages/web/art/flashes`, listed in `manifest.json` and served from that folder (not packed into the page). An `insert` frame has a `base`, an optional `thin`, a `hit` and a `sound`. The thin version is used when `venueState(attendance, capacity) === 'light'` (`main.ts` `matchShowOf`). The new frames follow the same shape and rule.
- **The demo's crowd paintings are half size** (960×576). The owner's zip with the full-size files did not arrive. The build waits on the full-size files. If the owner says to go ahead without them, the half-size files are used upscaled, and they look soft on high-density screens. *(A question for the owner at handoff.)*
- **Packed scenes** (`art/pack.ts`) have a budget of 1,310,720 bytes; 988,705 is used, leaving about 322 KB. The page budget is 6,291,456 bytes, with about 487 KB left. The parlor painting and the tall title are packed scenes and must fit both budgets with the existing budget tests green. The crowd frames and the sounds are folder files and do not count.
- **Sounds** live in `art/sounds/{a,b}` as mp3 and wav, and play through `show-sound.ts` (`makeMixer`, `SOUND_KEY = 'payoff-sound'`, on by default). The demo's `groan`, `pop`, `hush`, `bell-finish` and `count` already exist in the game. The new files are `count-1`, `count-2`, `pencil-tick`, `turnstile` and `wire-desk`, taken from the demo's embedded WAVs and encoded to mp3 beside the wav, as the existing sounds are.
- **The planner is pure** (`show-plan.ts`): no DOM, no `Math.random`, and every choice comes from the bout's keyed stream. The new rules keep that.
- **Motion:** the existing Motion setting governs push-ins and shakes. The crowd frames use the same hit and the same setting.

## Approaches considered

1. **Add to what's there, one release (chosen by the owner).** New flash frames beside `crowd`, new beats in the existing planner, two new packed scenes, the slip drawn by the show, and the new sounds through the existing mixer. *Trade-off:* the release touches four places (the show, results, the title and paper), but each change is small and reuses a system already in the game.
2. **A crowd layer under every frame.** Paint the regulars into the background of each wide frame and swap their pose per beat. *Trade-off:* the right effect, but it means new art for every wide frame and both divisions. That is weeks of art, for a later collection.
3. **Ship in pieces.** Crowd first, then the parlor, then the title, then sounds. *Trade-off:* each piece ships sooner, but there are four suite runs and four publishes, and the owner asked for one release.

## The design

### 1. Crowd reactions in the match show

**New frames** (all `insert`, all with a thin version):

| id | painting (demo name) | thin (demo name) | sound | when |
|---|---|---|---|---|
| `hush` | they lean in (hush) | the two alone, leaning in (sparse2) | `hush` | before a near fall |
| `groan` | hands to heads, "two!" (two) | the two alone, groaning (twosparse2) | `groan` | after a kickout the crowd didn't want |
| `crowd` (exists) | they leap up (pop) | the two alone, leaping (popthin) | `pop` | after a kickout the crowd wanted; and the existing mid-bout cheer |

The existing `crowd` and `crowd-thin` are already the demo's pop and popthin, so they stay as they are.

**When the crowd reacts.** These beats appear only in a bout where `crowdOk` is true (the main event or a blowoff, in a sellout or a hot bout, not a plain short bout; `storyOf`). That is the rule that already places the mid-bout cheer. In that bout:

- **A near fall that is not a fall** (a bout without falls that is `close`, with the `nearfall` wide frame on `lead`) becomes three beats: `hush`, then `nearfall`, then the reaction.
  - The reaction is `groan` when the wrestler on top (`a` of the `nearfall` frame) is a face (`sides(a) === 'face'`). The favorite was kicked out on.
  - Otherwise it is `crowd`: a heel was on top and the crowd's side survived.
  - Face against face is decided by the same rule (the one on top is a face, so it groans). *My call:* one rule with no exceptions, so a player can learn it.
- **A falls bout's first fall** is a real fall, not a kickout. It gets no `hush`. After it comes `crowd` when a face took the fall and `groan` when a heel took it.
- When the near-fall beats are placed, the bout's **mid-bout cheer is not added** (one crowd moment per bout, not three).
- **Fitting the bout's frame count:** the reaction goes in first. `hush` goes in only if the count still has room. If neither fits, the bout is drawn as it is today. In every case the existing guarantees hold: the bout opens on the bell, and the winner holds the last wide beat.

**Time.** The new inserts take the place of the planner's filler inserts (`chop`/`mat` gap inserts) inside the same target count `n`. The show's total length doesn't change, so the 55 s budget stands. A unit test pins this (see Tests).

**Thin house.** Each new frame has a `thin` file. `planFlash` already picks `thin` when `thin: state === 'light'`. Nothing new decides this.

**Sounds on the near fall.** On a near fall that isn't a fall, the `nearfall` frame plays `count-1` at its hit and `count-2` one count later. The count audibly stops at two. The full `count` (to three) stays only on the `count` insert that ends a pin. A falls bout's first fall keeps the existing `count`, because that fall was counted to three. *My call:* how the mixer schedules a second sound in one frame is the builder's, as long as Sound off stops both and skipping to the next bout cuts the second.

**What a screen reader hears.** Each new frame gets a description in the show's words, in the style of the existing ones:
- "In the stands, the crowd leans in."
- "In the stands, the crowd groans: two, not three."
- The thin versions: "In a thin house, the two regulars lean in" and "… groan."

No wrestler pronouns appear.

### 2. The couple at home (broadcast week results)

**Where.** On the results screen of any week with a broadcast, beside the station line (`tvRundown`, the `tv-line` built in the results at `main.ts` ~14416). That covers Channel 6, TV Bids and the sandbox offer, since all of them use the same line. It appears in the results only, not in the Inbox or the Books.

**What.** The parlor painting: the couple in their armchairs, the set between them. It is a packed scene with a `window` (the set's glass) in the scene manifest, as the champion frame has. The game draws into the window:
- **the featured wrestler's portrait** when the broadcast aired a bout: the winner, or the first name billed on a draw. If there was no bout and there was an interview, it shows the interviewee;
- otherwise **the station's card**: the station's call letters in real text on a plain plate, as the demo shows.

**The name is outside the glass.** It is a one-line caption under the picture, in real text: "<Name> on <station>", or "<station> off the air" when nothing aired. The caption names no pronoun.

**Size.** The picture is a strip beside the line on a wide screen and full width above the line on a phone. Its height must keep the tv-line on the first screen of the results at 390 px wide, as the results already guarantee for the big night's lead. *My call:* the builder sets the size, and the guarantee is the test.

**Description.** "At home, a couple watch <station> on the set: <Name>." or "… : the station's card."

### 3. The taller title painting (BACKLOG 92)

The title screen keeps its one rule: the painting fills the width, and the menu sits on its plain side. There are now two paintings:
- **the strip** (`title.webp`, 2720×720, 3.8:1) on wide, short screens;
- **the rafters** (the demo's 4:3 painting, with more roof above and more seats below, and its right side left dark for the menu) on screens nearer 4:3.

**The cut.** Use the rafters when the title area's width ÷ height is under 2.2. That is the point where the screen is closer in proportion to 4:3 than to 3.8:1 (2.2 ≈ the geometric mean of 1.33 and 3.8). So an iPad in either orientation and a portrait phone get the rafters, and a laptop and a wide monitor keep the strip. The choice is redone on resize. Only one of the two paintings is drawn at a time, so the page never shows both.

The rafters painting is a packed scene, so it loads with the page like the strip and shows no blank first frame.

### 4. The falls scorecard (in the match show)

**When.** Only for a bout with a falls stipulation (`m.stip === 'falls'` or `m.falls` set).

**What.** A paper slip in the show's corner, drawn in the game's paper style and not painted. It has:
- the heading "Falls";
- the two billed names, in real text, one per line;
- one box per fall to be won (two each).

**Ticks.**
1. The first fall is ticked for its taker when the first-fall frame hits (the `nearfall` frame of a falls bout).
2. On `2-1`, the equalizer is ticked for the other wrestler when that wrestler's `comeback` frame hits.
3. The deciding fall is ticked for the winner when the closing `count` hits. On a DQ or a painted finish, it is ticked when the result line shows.
4. On a `1-1` draw, both ticks land as above, and the slip reads "Time" in place of a third tick.

Each tick plays `pencil-tick` (Sound on).

**Hold.** The slip stays on the bout's closing picture, and on "Next bout", until the next bout's bell. A screen reader reads each tick once, from a polite live region: "First fall: <Name>."

The planner says which frame carries which tick. The show only draws ticks. *My call:* this is a field on the frame in the plan, so the rule is tested without a browser.

### 5. Sounds beyond the show (one Sound switch)

- **Turnstile:** plays once, the first time a week's Show File shows its box office tally (`sf-tally`). It plays only if Sound is on and the File was opened by a click, or by the Run click that played the show. It doesn't play again on re-render or on reopening the same week's File.
- **Telegraph desk:** plays when the player opens a telegram in the Inbox (the `wire-top` paper), once per opening.
- Both use the show's mixer path. If there is no running audio context and no click to start one, they stay silent. They never throw.

### Wording

New page strings:
- The frame descriptions in §1.
- The parlor caption and description in §2.
- "Falls", "First fall: <Name>", "Equalizer: <Name>", "Deciding fall: <Name>" and "Time" on the slip.

None of them names a wrestler with a pronoun. None uses an era word the test forbids.

## Left to the builder

- How the art is derived and packed (sizes and quality), within the budgets and the existing pipeline.
- The window rectangle in the parlor's scene manifest, and how a portrait is fitted to the glass.
- How the mixer plays two sounds in one frame, and how the tally and telegram reach the mixer.
- The slip's exact placement on a phone and on a wide screen, provided it covers neither wrestler's face in any flash frame at 390 px and 1280 px.
- The test hook used to read which sounds played.

## Tests

- **Planner unit tests (`show-plan`):**
  - face on top at a near fall gives hush, nearfall, groan;
  - heel on top gives hush, nearfall, crowd;
  - a falls bout's first fall gives no hush and the reaction by the taker's side;
  - no mid-bout cheer when the near-fall beats are placed;
  - a bout outside `crowdOk` is unchanged from today;
  - the frame count stays within `n`, and a five-bout sellout card's timeline length is unchanged from today's for the same seeds;
  - the scorecard ticks land on the frames §4 names for `2-1`, `2-0` and `1-1`.
- **Manifest and budget tests:** the new frames are listed with thin versions and their sounds exist in `a` and `b`. The scene and page budgets hold with the parlor and the rafters packed.
- **Browser checks:**
  - a sellout main event with a near fall shows hush then the reaction, in order;
  - the same in a thin house loads the thin files;
  - a falls bout shows the slip with its ticks and keeps it on the closing picture;
  - a broadcast week's results show the parlor with the portrait or the card and the caption;
  - the title shows the rafters at 1024×768 and 390×844, and the strip at 1440×600;
  - with Sound off, no sound plays (the test hook records none);
  - with Sound on, the turnstile plays once for a week's File and the desk plays once per telegram opened.
- **The era-words test and the pronoun rule** stay green.

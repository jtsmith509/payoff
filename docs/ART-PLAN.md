# Pixel art that shows time passing and decisions landing (plan, D167)

> **Current art direction (D237).** Use the [four approved paintings](art/README.md) for all new and revised art.
> They supersede earlier style examples. The technical requirements below still apply.

**Status (2026-12-04):** slice 1, the Harbor City arena's interior crowd reveal, is built (I209), with the reveal
recorded in the save, the Motion setting and the `?arena` preview. Slice 2's road scene and program page are built
(I210); its office, paper and Saturday scenes are still to come. Slice 3's marquee substitution is built, with the
Show File's Change of Bill slip (I211), and so is the title-change photo on the office wall, repeated in the lineage
and the Show File (I212). The First Champion's wall, belt, crowning bill and ringside belt are built (I213), and so are the Show
File's slice 3, the Classic's deluxe bill (I214), its ticket and folded program (I215), and the Courier ad (I216).

**The idea.** The snow on New Game works because it makes Harbor City feel like somewhere you're about to go. The next
step is to make the same street, and the same room, look different because of what you did. A sold-out Saturday, a
light house and a late change of bill should each leave a picture behind.

Payoff already has a start. `harborVenueSvg` draws the arena's exterior from the night's actual crowd against the hall
(`venueState`: light, strong, sellout):
- a light house leaves gaps on the sidewalk;
- a strong house has a queue;
- a sellout puts a sign across the ticket booth.

The pre-show scene and the night's scene animate their bulbs and a couple of walkers the first time they're drawn
(`pv-anim`). The snow settles on New Game, and both respect `prefers-reduced-motion`.

## Rules for every animated scene

- **The facts are never hidden.** A scene sits beside the exact numbers, such as the attendance, the gate and the
  result, never in place of them. Anyone who looks away still reads the outcome.
- **Illustrative, not tracked.** A scene draws the night's real totals in a stable pattern. It doesn't claim the
  game tracked seats, sections or who sat where.
- **It plays once, when the event happens.** After that, the scene is its finished still frame: when a report is
  reopened, a save reloaded, or the event looked up in the Show File or the record book.
  - Today's `firstReveal` remembers only the current session.
  - A reveal will be recorded in the save by its event key (for example `night:47`), so a reload doesn't replay it.
- **It never holds up play.** Every animation can be skipped (a click or Escape). Nothing waits on it, and controls
  stay live while it plays.
- **One motion setting.** It defaults to the system's reduced-motion preference: Motion on, or Motion off with the
  illustrations kept as stills. All the scenes below obey it.
- **Small, at the scale pixel art does best:** a few walkers, a row of seats, a name coming off a sign, a portrait
  going up. Match action stays in the paper; a major moment gets a still or a brief silhouette at most.

## Slice 1: the house you drew (the arena interior)

- **One fixed shot of the Harbor City arena.** The camera sits at the back corner and looks at the ring. Ringside
  seats are up front, and a few distinct bleacher sections are behind them. The angle never changes, so the player
  learns what a good house looks like in that building.
- **Where it shows.** It's on the results screen of a Harbor City Saturday (and the Classic), above the result, with
  the attendance and the gate beside it. The exterior stays the pre-show picture, and stays in the Show File.
- **The reveal (about 1.5 seconds; stills with motion off):**
  1. The house lights are low.
  2. The ring lights come up.
  3. The occupied sections fill in, ringside first and the back rows last.
  4. A few sprites shift, wave or find their seats.
  5. The crowd settles into a still frame.
- **The fill.**
  - The final image comes from the actual attendance over the hall's capacity.
  - Seats fill in a stable order: ringside, then the side bleachers from the front back, then the back rows.
  - The seats chosen are seeded by the week, so the same house always draws the same picture.

| What happened | What the shot shows |
|---|---|
| **Light house** (under two thirds) | Plenty of empty rows, especially at the back, visible at a glance. |
| **Strong house** | Busy ringside and mostly filled bleachers, with a few clear gaps. |
| **Sellout** | Every section full, standing room at the back rail, and the biggest reaction of all, kept for a real sellout. It matches the exterior's SOLD OUT sign. |

- **The test.** A preview page plays the same shot with a poor house and a sellout, the numbers hidden. The difference
  has to be obvious at once, and the sellout has to be worth a screenshot.
- **Recognition over time.** Empty back rows on the first visit and full ones two months later are the payoff. The
  angle and the seating pattern must not change between visits.
- **Later:** a few venue silhouettes do more for the territory than more crowd sprites. A packed low-ceilinged small
  hall (six hundred in Lone Pine should feel like a local triumph) and a half-full armory should each read differently.
  `smallHallSvg` is the starting point.

## Slice 2: turning the page between weeks

- **When:** on Continue to the next week, after the paper.
- **How:** the Office is there at once, with a short scene at the top of the screen. The scene can be skipped and
  never blocks input. The aim for an ordinary week is under about a second; a big night gets a little more.
- **The scenes:**
  - **On the road.** A car or bus crosses a dark stretch of highway, with the next town and venue on a route sign.
  - **Back at the office.** A desk lamp comes on over a folded card, or next week's paperwork slides in.
  - **The paper comes in.** A press or a delivery beat introduces an important edition of the Courier.
  - **Saturday night.** The marquee lights up, the ticket window opens, and the headliners' names appear. A monthly
    show gets the fuller sequence, and the Classic gets an extra beat.
- **Play Ahead** shows one travel scene with the current week and the stop. If play pauses for a decision, it lands
  on the memo or the booking issue that caused the stop.
- **From the program.** Some week turns carry a program insert instead: a wrestler worth thinking about next week,
  with their pixel portrait, two lines and a link to the full dossier.
  - It shows only facts from the save. The show line ("This Saturday: meets Bob Tully again in Harbor City") appears
    only for a confirmed bout; otherwise it gives a fact such as "First Harbor City appearance last week", "Just joined
    the circuit" or "Challenged for the title in June".
  - **Subjects:**
    - a debut or a return;
    - someone the owner put over who just earned a meaningful result;
    - an upcoming challenger, and what got them there;
    - someone the office needs looked at, such as a deal running out. The actionable note stays in the Office, where
      the owner can respond.
  - It rotates with the travel and arena scenes, not every week, and the same wrestler doesn't repeat within a few
    weeks.

## Slice 3: punctuation for the biggest events

| Moment | The small animation, and its job |
|---|---|
| **Late substitution** | A hand takes one name off the marquee and puts up the replacement, with a link to the Change of Bill (the Show File, slice 2). The original poster stays in the Show File. |
| **The title changes hands** | The new champion's photo goes up on the office wall, or the belt goes into the Courier's photo. The same image repeats in the title's lineage. |
| **A feud pays off** | The two portraits as a match bill before the show; after it, the headline with the actual winner and finish. |
| **An attraction arrives** | Luggage on the station platform, or the name going up on the marquee. Kept for a debut, a short tour or a rare appearance. |
| **The Lamplight Classic** | The snow and the arena from New Game come back. Now the marquee carries the owner's main event, and the sidewalk reflects the owner's gate: the opening screen paid off. |
| **Television arrives** (D166) | A monochrome station card and a small ON AIR light. The first broadcast gets the full reveal; later ones keep the light as a status cue. |

The marquee substitution and the title-change photo come first. Both can be reopened in their final, still state from
the Show File or the record book.

## Order

1. The arena interior: light, strong and sold out, on Harbor City's Saturdays and the Classic, with the reveal
   recorded in the save and the Motion setting.
2. The week turn: the road scene and the program insert.
3. The marquee substitution (with the Show File's Change of Bill) and the title-change photo.
4. The rest of slice 3, then venue silhouettes for the small halls.

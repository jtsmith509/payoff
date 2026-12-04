# Cards: wrestlers, the promotion, the circuit and its buildings (plan, D161)

**Status (2026-12-04): the wrestler card is built (I196)**, from a hand-written phrase catalog, since Road's roster is generated per seed: Road's great talker and the specialists get their own lines. View profile in the draft and Book a Feud's comparison come with that step. The wrestler card is the promotion's **talent file** (I201): a printed sheet in a navy folder with an oxblood tab. The world cards are built in the same folder (I222): the promotion's letterhead from the crest, the circuit's itinerary, and a booking sheet for each of the five buildings with its own pixel front.

**Planned before that:** The wrestler card is built as the first step of Book a Feud (`docs/FEUD-PLAN.md`), after the salary review's fixes (D160). The promotion, circuit and venue cards are the second slice. This is page and catalog work. No simulation rule, draft, replay or simulated result changes, and opening a card never draws from a game stream.

**The idea.** When the booker suggests an opponent, the owner should be able to click the name, see who that person is and what they've been doing, then return to the same pairing. The same card, around a different picture, gives Harbor City a home building, a regular route and crowds the owner gets to know.

**Ready when:** any available wrestler opens from the feud builder, the card has enough to change a booking, and closing it loses nothing. Checked on an older save, a masked wrestler, a new prospect, and a departed wrestler reached from an old result. For the world cards, the history fits both starts, and a venue's capacity matches the show report.

## The designer's choices (D161)

- **Build the wrestler card with Book a Feud.** It is step 1 of the feud revamp, after the salary fixes. The promotion, circuit and venue cards follow as a second slice.
- **A sandbox is a new company.** A from-scratch sandbox's promotion card describes the company opened that run: founded that year, no past. It keeps the Harbor Circuit and its five buildings. Road to December keeps Harbor City Wrestling's 1946 history.
- **Hand-written cards for Road's roster.** Road to December's opening roster and the curated sandbox veterans get hand-written billing and program blurbs. Prospects and arrivals get generated billing and blurbs that repeat for the same wrestler, from a fixed phrase catalog.
- **Readable profiles now; editing and gameplay effects later.** "Known for" and crowd character are descriptions. If the booker or the crowds come to use them, the card explains the effect once it exists.

## What's in the game today

Checked against `a6e7607`:
- **The wrestler file** (`fileOn` in `packages/web/src/main.ts`): pixel portrait, scouting at the reader's level, the active feud and recent results, opened from a name.
- **The promotion's identity** (`PromotionProfile` in `packages/engine/src/gen/identity.ts`, D128 H1): short name, founding year, home town, tagline, history, booking identity, brand colours, the circuit's and the tentpole's display names. Nothing in the simulation reads it.
- **The towns** (`STANDARD_LOOP` in `packages/engine/src/gen/towns.ts`): five towns with stable ids, population and one venue's capacity, 600 to 4,000 seats. Harbor City's arena already has its art (D152).

## One interaction

- Click a name to open its card. Close it to return exactly where you were: the same pick, the same sort, the same scroll and focus.
- Wrestlers open from the Roster, the draft, the feud builder and bout comparisons, the card builder and results. The promotion opens from its crest, and a venue from the calendar or a show report. The circuit card links to its venues.
- One shared card frame for every kind: a picture (a headshot, the crest or the building), a title block, a short authored passage, then the live record.

## The wrestler card

- **The program:** the large pixel portrait, the ring name in the posters' condensed type, and one billing line: billed from, height and weight. Under it, **From the program**: one or two sentences with a detail to remember (a habit, a selling point, how they work a crowd). The billing can be a worked claim: a masked wrestler is billed from Parts Unknown.
- **The Office file:** availability this week, alignment, the feud, the deal, belts, the booker's read on ring work and talking at the reader's level, and the last few results. Age and legal name appear here when the office knows them.
- **Writing rules:** no invented title runs, former employers or accomplishments that the game's own history would contradict. Earned history (a belt, a Classic headline) comes from the record, not the blurb. The blurb doesn't restate the scouting grades in prose.
- **In the feud builder:** View Profile sits beside Select Wrestler. Closing the card keeps the first wrestler selected, the opponent list in the same order, and the place in it.

## Identity and the live record

- **Permanent identity** (billing and blurb) resolves from a profile catalog keyed by the character's id. Hand-written entries come first. Everyone else gets a versioned generator with its own fixed inputs and its own seeded source, never a game stream, so the same wrestler has the same billing across reloads, hiring, release and retirement, and no draft, replay or result changes.
- **The live record** (alignment, injuries, feud, deal, belts, results) is read from the current game under the existing disclosure rules. A turn or a title change needs no rewrite, and Hard sees the same fictional wrestler as Easy without any hidden scouting.
- Older saves get cards with no migration: nothing is added to the save.

## The world cards (second slice)

- **The promotion: the office's taste.** Crest, home base, tagline, short history, signature event, and **Known for** in two lines. Harbor City Wrestling is already known for long-running grudges and big Saturday rematches. A sandbox's card describes the company opened that run.
- **The circuit: the route and its crowds.** The five stops in show order, the regular nights, the home base and links to the buildings. Each stop gets a line grounded in what the game knows (a weeknight hall against the city's big Saturday building); recent crowds come from the record. No "this town rewards talkers" until the simulation does that.
- **The venue: the room.** Name, town, one pixel illustration with a single memorable detail (a low ceiling, a balcony, folding chairs, a marquee), capacity, the next show, and recent attendance and sellouts from the record. A 600-seat room that keeps selling out reads as a success beside a half-full arena.
- **The five Harbor Circuit buildings are hand-written**, keyed to the stable town ids. The simulation keeps one venue per town; the card shows that town's real capacity and results. The illustrations reuse the venue art with differences in silhouette, framing and signage.
- **Scenario baselines:** each scenario carries its own promotion profile; custom scenarios later override the same fields and inherit the rest.

## Build order

1. With Book a Feud's step 1: the profile catalog (Road's roster and the curated veterans by hand, the generator for everyone else), the card frame, the wrestler card, and View Profile in the feud builder, the Roster, the draft and results.
2. **Built (I222).** The promotion, circuit and venue cards, the five buildings, the sandbox's own company profile, and links from the crest, the show report and the Records. (The month-grid calendar is gone; a venue opens from a week's report instead.)
3. Browser checks: open a wrestler from the feud builder and come back to the same pick, sort and place; an older save; a masked wrestler; a new prospect twice across a reload; a departed wrestler from an old result; Hard showing no hidden scouting; the promotion card in both starts; a venue's capacity against its show report.

## Not in this plan

- No editing of profiles, and no gameplay effect from "Known for" or a crowd's character.
- No change to what any level reveals.

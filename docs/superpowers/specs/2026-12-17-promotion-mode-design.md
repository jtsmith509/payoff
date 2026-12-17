# Promotion Mode, release 1: the championship path

**Status:** design, decided in conversation piece by piece (2026-12-17) and checked by a fresh reviewer; for the owner's approval.
**Sources:** the owner's Promotion Mode build brief and audit (2026-12-16, uploads `PAYOFF-Promotion-Mode-Build-Brief.md`,
`PAYOFF-Promotion-Mode-Audit.pdf`), BACKLOG 98, D225 (the sandbox as the default New Game), D168 (the commissioned title),
D138 (the local championship), K1/R7/R8 (save slots and their integrity rules).

## 1. Intent

Promotion Mode is the full game: one promotion run from January 1, 1952 to January 1, 1960 (416 weeks). It starts
small, with the draft, the five-town loop, the monthly Saturdays, booking, feuds, prices, contracts and the December
Classic. Each of the six storylines, won on its own, earns one feature for the player's *next* promotion. Two of them
are sequels that open only after their foundation is won.

The why, as the owner put it: a reason to play the storylines, since each win buys something lasting, and a reason to
keep playing past the first year. The basic promotion must stand on its own: a zero-win owner still has eight seasons
of roster, audience and ledger to play for.

**Release 1 proves the whole loop on one story, The First Champion:** a zero-win promotion meets a locked invitation,
the player leaves to play the story, wins (or loses and retries), returns to an unchanged promotion and starts a new
one that can commission a belt. The other five stories convert in later releases (§10).

## 2. Decisions the owner made

From the brief (2026-12-16):
1. The playable era starts January 1, 1952 and closes January 1, 1960. The first day of 1960 is the ending.
2. A standalone story keeps its own starting position (its own territory, roster and dates). Its career counterpart
   uses the live promotion.
3. Only a **winning verdict in standalone play** earns its feature. Finishing, losing, meeting one goal, or succeeding at
   something inside a career earns nothing.
4. A win affects only **new promotions**. A promotion's feature set is fixed when it begins. Starting a new promotion
   leaves the existing one available to resume.
5. A locked story sends a short, persistent in-world invitation at its window, offering to play it separately or carry
   on. Carrying on costs nothing.
6. The First Champion must be won before The Vacant Belt can be played; Wrestling on Channel 6 before The Television
   Bids. This holds on every launch path (release 1 enforces it for the menu; §8).
7. The First Champion earns championships.

In this conversation (2026-12-17):
8. **Promotion Mode replaces A year from scratch as the default New Game** (it takes the sandbox's place under D225).
   The Storylines menu stays. Saves of A year from scratch keep loading and playing on their own rules; no new ones are
   started.
9. **It goes to everyone, one feature at a time.** Release 1 makes Promotion Mode the default for every player with
   only championships earned; TV, touring, the December budget, succession and rights stay open as today until the
   release that converts each.
10. **Any winning verdict counts:** any difficulty, with the booker and Play ahead allowed. The win records its
    difficulty and route as an honor.
11. **Everyone starts at zero.** Wins from before this release, even ones still sitting in saves, earn nothing.
12. **The feature locks live in the engine**, so the booker, the office, delegation, Play ahead and the simulation obey
    them, not just the buttons.
13. **The Television Bids gate waits for the Channel 6 release.** Release 1 gates only The Vacant Belt; the Bids stays
    open on the Storylines menu until a Channel 6 win earns local TV for careers too.

## 3. Goals, non-goals, anti-goals

**Goals (release 1)**
- G1. New Game opens on Promotion Mode: draft, then a desk on Tuesday, January 1, 1952; 416 weeks; a short close.
- G2. A promotion carries its feature set from creation; a zero-win promotion has no championship of any kind, and
  nothing in the game can create one.
- G3. A player wins record, kept outside every save, gains `first-champion` only from a finished, winning standalone
  run of The First Champion, exactly once.
- G4. The championship invitation reaches a zero-win promotion early in 1952 and stays filed; "Play The First Champion"
  leaves the promotion safely and the player can return to it unchanged.
- G5. A promotion begun with championships gets Stan's belt proposal in 1952 and runs it through the existing
  commission rules: the owner names the belt, picks the crowning night and the contenders, and defends it.
- G6. Each promotion has its own autosave; starting a story or a new promotion never overwrites one.
- G7. The Vacant Belt can't be started from the Storylines menu until The First Champion is won.

**Non-goals (release 1)**
- Converting Three Saturdays, Road to December, Channel 6, the Television Bids or the Vacant Belt into career
  introductions or locks (§10).
- The full eight-year final Courier and ledger (the audit's "last edition"); release 1 closes with the 1959 review and
  a short final screen.
- A schedule planner for many stories; release 1 has one window, written as data so the planner can replace it.
- Syncing wins between devices; recovering wins from old saves (decision 11).
- Changing any standalone story's rules, seeds, dates, bars or verdicts.

**Anti-goals (what would make this a failure even if it works)**
- A promotion's past changes because the player won something: same week, card, cash, RNG and rules after a win.
- The player loses a promotion by following an invitation (a failed write, a full browser, a second tab).
- A win counted twice, counted from a loss, a fold, a replay, a rebuild, a prepared test, a preview or an import.
- A zero-win promotion showing a belt anywhere: the booker's card, match advice, the paper, the review, the wall.
- Eight years that feel disposable: nothing nudges the player to abandon a good promotion for a newly earned feature.

## 4. Approaches considered

- **Chosen: the feature set lives in the engine world.** A promotion's world carries its features from creation; the
  engine's commission check, the title rules and (later) the TV, tour, budget and rights entry points read it. It costs
  an engine version and save-format change (old saves load as before: no feature field means "the old rules").
- *Not chosen: page-only locks* (hide the controls, filter the booker's suggestions). The audit saw the simulation fill
  a vacant belt on its own with every choice delegated; a page lock can't stop what the engine does.
- *Not chosen: change A year from scratch in place* (give it a 1960 end and locks). Its saves must keep their own
  rules (decision 8), so Promotion Mode is a new scenario definition beside it.
- *Ruled out by the owner's rules: stories as in-career episodes that earn the feature.* Only a standalone win counts.

## 5. What the player sees

### 5.1 New Game
New Game opens on **Promotion Mode** where A year from scratch was (D225's layout: the feature panel full width, the
Storylines menu in the head row). The Storylines menu lists Promotion Mode first ("The full game: build a territory
from 1952 to 1960"), then the six storylines. A year from scratch leaves the menu.

The panel shows the span ("January 1, 1952 to January 1, 1960 · 416 weeks") and a **compact feature list**: what this
promotion will open with, earned and not, for example:

```
This promotion opens with
  ✓ Television, touring stars, the December budget   (open to every promotion for now)
  ✗ Championships          Win The First Champion to bring titles to your next promotion
Wins after today apply to your next promotion.
```

With championships earned, that row reads "✓ Championships · earned <date>, <difficulty>". Actions: **Start
promotion** (to the draft) and, beside it, **Play a storyline first** (opens the Storylines menu). The draft follows as
today.

A Vacant Belt row in the Storylines menu, with The First Champion not yet won, reads "Needs a win in The First
Champion" and can't be chosen (§8).

### 5.2 The first week
The desk opens on **Tuesday, January 1, 1952**. Week 1 runs the loop nights from Tuesday on: the loop's Monday town
simply doesn't play that week (it isn't moved to Saturday; Week 1 has no Saturday show). Monday, December 31,
1951 holds no show and appears nowhere: no booking, travel, attendance, gate, forecast, log, news, payroll tied to a
performance or cumulative fact. Weekly pay that isn't tied to a night (guarantees, salaries) is paid for the whole week
as contracted. Every later week keeps today's civil dates, including weeks that start in late December.

### 5.3 Zero wins: the invitation
A zero-win promotion has no championship: no vacant belt, no title matches, nothing about a title in the booker's
card, match advice, office proposals, the paper, the wall, the review or the Books.

After the player commits Week 1's cards, Week 2 opens with a letter from Stan in the Inbox and a line on the desk:

> **A belt for Harbor City?** Stan has sketched a championship. Win The First Champion to bring titles into your next
> promotion. This promotion stays exactly as it is.
> **[Play The First Champion · 12 weeks]**   **[Carry on]**

- **Carry on** files the letter (Office → Letters) and costs nothing: no money, goodwill, turn or flag.
- The filed letter keeps its button for the rest of the promotion, so the story can be played at any time.
- Play ahead never stops for it; its summary lists "Stan's belt letter: filed" with a link.
- Once The First Champion has been won (in this or another promotion's detour), the letter reads **"Earned for your
  next promotion"** and offers **[Play it again]** and **[Start a new promotion]**. The promotion itself never gains a
  championship.

### 5.4 The detour
**Play The First Champion** (from the letter, the filed letter or the Storylines menu while a promotion is open):
1. The game writes the promotion's current state, including the half-built card, pending answers, the screen and the
   Office edits, to the promotion's own autosave, reads it back and checks it. If that fails (a full browser, a write
   error), the player stays at the desk with a message offering Export and space management. Nothing else happens.
2. It records a **return point**: which promotion to come back to. A detour never writes over a promotion's save.
3. The story starts in its own story autosave, on its own territory and dates, exactly as from the Storylines menu.
4. The story's header carries a quiet link: **Back to <promotion name> · Week N**.

### 5.5 The verdict
- **Win:** the finale (unchanged otherwise) adds a band: **"Championships earned for new promotions. The Vacant Belt
  is now playable."**, the difficulty and the date. Actions: **Return to <promotion name>** (when there's a return
  point), **Start a new promotion**, **Play The Vacant Belt**, each its own button with equal weight. A second win
  shows "Already earned · <first date>" and changes nothing.
- **Loss or fold:** "Championships still need a win." with **Try again** and **Return to <promotion name>**.
- The award is written when the run's winning verdict is final, before the finale draws, so closing the browser on
  the last results screen still keeps it (§7.3).

### 5.6 Return
**Return** reloads the promotion's own autosave: the same week, screen, card in progress, cash, RNG, pending mail,
answers and rules, as if the player had never left. The belt letter now reads "Earned for your next promotion".

### 5.7 A promotion begun with championships
- In **Week 2's office**, after the first card has run (the same moment a zero-win promotion gets its letter), Stan
  proposes the belt with The First Champion's commissioning panel (D168): a name (the default "Heavyweight
  Championship", or the player's own) and a crowning night. **Accepting commissions it that week**: the belt exists,
  vacant, from Week 2, and the paper and the bill announce it. Stan's suggested crowning night is **Week 8 (February
  23)**; the earliest allowed is the next big show but one (at least four weeks' build, as the standalone's 17→21), and
  any later monthly Saturday may be chosen. Week 4's Saturday bill advertises the coming crowning, and Week 12 (March 22)
  is Stan's suggested first defense, which the ordinary title rules (D138) book anyway; neither is a binding beat.
- The owner may accept, change the name, pick a later crowning Saturday, or put it off ("Not yet"); a put-off proposal
  is filed with the same button and comes back in a quieter form at each later monthly Saturday's office, until it's
  taken. There is no deadline: a promotion can run without a belt.
- Until commissioned there is no belt. Once commissioned, the existing rules hold: vacant until its crowning night, not
  bookable before it (`titleOpen`), the wall's empty frame, the poster's line, then the ordinary title rules (D138):
  reigns, defenses, prestige, lineage.
- **The crowning night runs as in the standalone:** the contenders are chosen that week (the owner from the crowning
  shortlist, or the booker's pick if delegated), and the crowning bout is booked with a decisive finish
  (`crowningBooking`), so a draw or DQ can't leave it vacant. Play ahead stops for the crowning week, as The First
  Champion's does. *(The audit's "draw keeps it vacant, offer the next date" isn't needed: the existing rule never
  allows that outcome. If the crowning card can't be run at all (no eligible pair), the belt stays vacant and the
  ordinary rule crowns it at the next big show, as D138 already does.)*
- The AI owner never commissions (already true), and the booker never puts a belt on the line before its crowning
  night (already true).

### 5.8 The close
- After Week 416 settles, the 1959 review runs once (the year review that exists), then a **final screen** dated
  January 1, 1960: the promotion's name, its eight years in one line each (cash at year end, the Classic's main event
  and gate, the champion if any), and **Browse the archive**, **Export career**, **Start a new promotion**. It shows
  which wins were earned since this promotion began. No Week 417, no further card or bill.
- A fold ends earlier with its own copy ("<Name> closed its doors in <month year>") and the same three actions. A
  promotion's close never awards a story win.
- The full final Courier and the eight-year ledger come later.

### 5.9 Saves
- Each promotion has **its own autosave**, kept apart from the rolling backups. Load Game lists promotions first, each
  with its name, year and week ("Harbor City · 1953 · Week 18"), then the story autosave, named saves and backups.
- **Continue** resumes the last game played: a promotion or a story.
- Starting a new promotion never touches an existing one. Deleting a promotion's autosave asks twice (as Discard does).
- **The wins record** is a separate key, never evicted for space, never part of a promotion's save. Export offers
  "Export progress" (the wins record) beside "Export save"; Import accepts either. A promotion imported on its own
  brings its feature set (it was born with it) but no wins.

## 6. The rules (engine)

### 6.1 The opening record
A promotion's world carries its **opening record**, set once at creation and never changed:

```ts
type Feature = 'championships' | 'succession' | 'touring' | 'flagshipPlanning' | 'localTV' | 'rights';
interface Opening {
  mode: 'promotion-1952-v1';
  /** Features this promotion may use. Release 1: championships if earned, plus every feature not yet converted. */
  features: readonly Feature[];
  /** The last turn: 416. */
  lastTurn: 416;
}
```

- **Release 1's features at creation:** `championships` only if the wins record holds `first-champion`; plus
  `touring`, `flagshipPlanning` and `localTV`, which are not yet converted and so open to every promotion. `succession`
  and `rights` come with The Vacant Belt and the Bids, whose career introductions don't exist yet; nothing in a
  promotion uses them in release 1. *(Builder's note: list them in the record when their systems exist; a promotion
  begun in release 1 keeps what it was born with, decision 4.)*
- A world with no opening record (every existing save and storyline) runs today's rules unchanged.

### 6.2 What the engine enforces in release 1
- `commission` is refused unless the opening record holds `championships` ("the promotion hasn't earned
  championships"). The check sits with `commissionProblems`, so the page, the office, delegation and rebuild all meet it.
- A Promotion Mode world is created with **no championship** (`title: false`), whatever its features.
- Every path that could create or fill a title outside a commission (the draft's vacant title, the sandbox's own
  crowning, a scenario start helper) is checked to be unreachable for a Promotion Mode world. A test asserts no
  `title_*` event in a delegated zero-win year on a sample of seeds.
- TV, tour and December entry points are unchanged in release 1 (their features are open). They will each read the
  record when converted.

### 6.3 Calendar
- Week 1 of a Promotion Mode world has no Monday night: its loop runs Tuesday to Friday, four towns, and the Monday
  town sits the week out (Week 1 is not a big-show week, so there is no Saturday). Every other
  week, and every other mode, keeps today's schedule.
- The scenario's last week is 416 (the end of 1959). `over` is true after it, `judge` reports "finished" with no
  win/loss (a scorecard, like the sandbox's yearly review), and a fold is its own outcome.
- Absolute week = `(year − 1952) × 52 + weekOfYear`, as the calendar already counts.

### 6.4 The invitation and proposal as data
One window, written as data so a later planner can replace it:

```ts
interface StoryWindow { story: 'first-champion'; feature: 'championships'; introduction: number; beats: readonly { key: string; week: number }[] }
// release 1: introduction week 2 (the letter or the proposal), beats announce 4, crown 8, defend 12.
```
The window is stored in the promotion's save at creation, so a later release's schedule never moves an older
promotion's dates. Whether a letter has been read, filed or acted on is page state in the promotion's save, never
simulation state, never an RNG input, never part of a replay digest.

## 7. The wins record

### 7.1 Shape
```ts
interface Win { story: Story; at: number /* ms */; difficulty: string; route?: string; rulesVersion: string }
interface PlayerRecord { schema: 1; wins: Partial<Record<Story, Win>> }
```
Release 1 writes only `first-champion`, but the record accepts any story so the later releases add nothing to its shape.

### 7.2 What counts
A win is recorded when, and only when, a **standalone run of the story** reaches its
authoritative verdict with `finished && won` (`ScenarioVerdict`). Never from headline text, cash, green rows or a goal
count. Any difficulty, booker and Play ahead allowed. The story's own judge stays the authority.

**Which runs may earn (a launch stamp):** a run started on this release or later, from New Game's Storylines menu, a
detour, Try again, Replay or Start again, carries a stamp in its save. The stamp survives save and load, named slots,
backups and an engine-upgrade rebuild (all the same run). A run started before this release has no stamp, so it earns
nothing (decision 11). **Import removes the stamp** (an imported run plays normally but can't earn), as do the beta's
prepared test positions, which never get one. Reopening a finished run's finale re-reads the verdict but writes nothing
new.

### 7.3 Writing it
- The winning week's commit writes the run's final save and a **pending award** together; then the award is merged
  into the wins record by story id (a second win keeps the first's date and honors; it may add "also won on Hard" to
  the honor list, never a second grant). On load, a pending award not yet in the record is merged (recovery if the
  browser closed in between).
- Concurrent tabs: merge by story id, never replace the record with an older copy.
- Rendering, rebuilding, replay, the harness, previews and the beta's prepared tests never write the record.

### 7.4 The sequel gate
The Storylines menu refuses The Vacant Belt without `first-champion` in the record ("Needs a win in The First
Champion"), on New Game, Replay, Start again with these settings and the beta playtest launcher. A Vacant Belt save
already in progress still loads and plays (the owner's rule is about launching; it doesn't take a game away). The
Bids' gate (needs Channel 6) is written the same way but **switched on in the Channel 6 release**, since Channel 6
itself isn't earned-only in release 1 (decision 13).

## 8. Saves: the protected return

- Slots gain a kind `promotion` (one autosave per promotion, keyed by a promotion id) and a kind `story` (the story
  autosave, one at a time, as today's single autosave behaves for storylines). Existing saves load: today's autosave
  becomes a promotion's or a story's by what it holds (a sandbox or storyline save keeps its own kind and rules).
- The **return point** is one small key naming the promotion to come back to. It's written after the promotion's save
  is verified and cleared when the player returns or starts that promotion again.
- Rolling backups stay as they are for whatever is being played; a promotion's own autosave is never evicted for
  space (as named slots aren't today).
- **Storage:** an eight-year promotion's save will be much larger than today's (~200–375 KB at a storyline's end) and
  browser storage is about 5 MB. The plan includes measuring a delegated eight-year save and, if needed, compacting
  what a promotion keeps of old weeks. **Start promotion checks for room first**: without room it says so and offers
  Export and deleting an older promotion or named save (asked twice), never deleting anything itself. The same check
  guards the detour (§5.4).
- **Saves of A year from scratch:** an existing sandbox autosave gets the same protected treatment as a promotion's
  (its own slot, listed in Load Game, never pushed into the backups when a promotion starts). It keeps its own rules.
  Its fold screen's "Start a fresh draft" and "Replay" now start a Promotion Mode draft.
- **A story already in progress** when a detour starts (an unfinished storyline save) is offered as "Resume" or "Save
  it as…" before it's replaced; nothing is replaced silently.
- The two-tab guard and revision check (R8) apply to every promotion autosave.
- The audit's critical usability test: before leaving the desk, the player can say **which save gets the reward**
  (none: the next promotion) **and which week they will return to** (Week N of this promotion). The detour's confirm
  line says exactly that: "Your promotion is saved at Week N. A win earns championships for your next promotion; this
  one stays as it is."

## 9. Acceptance (release 1)

1. **Unchanged return.** Start a zero-win promotion, book half of Week 2's card with one manual finish, save a control
   copy. Follow the letter, lose the story, retry, win. The record holds one `first-champion` win; the failed attempt
   wrote nothing. Return: same week, same half-card, cash, RNG, pending mail, rules. Commit the same choices in the
   returned save and the control copy: identical world and events.
2. **New promotion.** Start a second promotion on the same territory: the feature list shows Championships earned; no
   title exists in Week 1; Stan's proposal appears; the commission works; the booker never crowns anyone before the
   crowning night; a draw on the crowning night keeps it vacant and offers the next Saturday.
3. **Zero wins, delegated.** A zero-win promotion played by Play ahead for a full year on several territories: no
   `title_*` event, no title text in the booker's cards, office, paper, review or Books; the letter filed once and
   linked from the Play ahead summary.
4. **Frozen record.** Win after a promotion began; reload, export, import and rebuild it: its features are unchanged.
5. **Award integrity.** No award from a loss, fold, a goal met in a loss, a replay, a rebuild, a prepared test, an
   import or a preview; exactly one from a win even if the page closes on the results screen; a second win adds no
   grant.
6. **Sequel gate.** The Vacant Belt can't be launched from any path before the win; an in-progress Vacant Belt save
   still loads.
7. **Calendar.** Week 1 has no December 31 show on any surface; Week 416 settles once; the 1959 review runs once; no
   Week 417; a fold closes with its own copy.
8. **Storage.** A full browser at the detour leaves the player at the desk with Export; an unfinished story save is
   offered Resume / Save as; two tabs can't overwrite a promotion.
9. **Standalone regression.** Every storyline's start, bars, events and verdict are unchanged on its seeds (the existing
   suite plus a digest comparison on a few seeds per story).
10. **Old saves.** A save of A year from scratch, and every storyline save, loads and plays on its own rules.
11. **Phones and keyboard.** The letter's two actions, the feature list, the verdict band and the Back link are
    reachable by keyboard and fit at 320 px without color carrying meaning.

## 10. Later releases (for the record, not built now)

Each converts one story the same way: lock its feature in the opening record for new promotions, write its career
introduction (the brief's §4 table: the live-world version and the branch when its setup is missing), its letter for
zero-win promotions, and its award. Suggested order (the audit's): Three Saturdays (touring) and Road to December
(flagship planning) with 1952 windows; Channel 6 (local TV) in 1953, switching on the Bids gate; the Bids (rights) late
1953; the Vacant Belt (succession) in 1954. Then the schedule planner (the brief's §5), the final Courier, the
eight-year ledger, and the remaining calendar notes (late-December weeks across a year boundary).

## 11. Left to the builder
- Where the opening record lives in `World` (a promotion field or a rules field) and its validation in save loading.
- The exact copy of the proposal, the letter's filed form and the final screen, within the house style (no
  his/her/him for wrestlers, 1952 words, U+2212 minus).
- How Load Game groups promotions, the story save, named saves and backups, within D229's layout.
- The promotion id's form and how a promotion is named (the draft already names the promotion).
- Whether the commission proposal reuses The First Champion's commissioning panel (preferred) or a lighter Office card.
- The engine version bump and the save fingerprint/upgrade path.

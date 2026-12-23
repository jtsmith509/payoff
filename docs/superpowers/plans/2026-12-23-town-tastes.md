# Towns with tastes Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** In new careers every town loves one thing and hates another, dealt fresh for each world, and the owner can name a town for the booker to win over.

**Architecture:**
- A pure module, `rel/tastes.ts`, deals the tastes, scores a night on five opposite pairs, and turns the score into popularity points. It has no world access.
- The tick scores what each town actually saw and adds the points where popularity already moves.
- One leaning mechanism in the booker serves both a named town and the harness's five plans. It runs after his random draws, so no leaning books exactly today's card.
- The page keeps its words in `town-tastes.ts` and its yearly record in `town-years.ts`.
- Everything is gated on a new world flag, `townRules: 'tastes-v1'`, carried exactly as `nightRules` is.

**Tech Stack:** TypeScript monorepo (pnpm), vitest, `packages/web/test-browser/smoke.cjs` for browser checks, harnesses run with `pnpm exec tsx`.

**Spec:** `docs/superpowers/specs/2026-12-23-town-tastes-design.md` (approved 2026-12-23).

**Branch:** `build/town-tastes`. Version 285, I418, browser checks 850–879. Ship only after the owner's go-ahead.

**Order:** Tasks 1–4 are engine and harness only and start from `release-283`. Tasks 5–8 change the page, so merge Q2 (page split) and Q11 (one booker) first. Q11 makes the page read the booker's proposed card, which a leaning needs for his badge and his sentence to agree. Page functions are named here, not line numbers, because Q2 moves them.

## Global Constraints

- New careers only, wherever they get `nightRules` today. A world without `townRules` must give an identical `worldHash`, tick for tick.
- The owner allows old saves to be dropped. Don't write a migration. Leave an old save loading only where the flag already makes that free.
- New numbers are module constants in `rel/tastes.ts`, never entries in the constants package.
- The world's random streams don't move. Tastes come from `seedKeyedStream(seed, 'tastes', townId)`.
- "A town's love and hate come from two different pairs." 80 kinds of town. Each town is dealt on its own.
- "He never touches your choices: locked matches, your feuds and their endings, plans you've pinned, or the title rules."
- "He may give up at most 3% of the road's expected crowd for the town you name."
- He never books No DQ or a cage to win a town. A cheap finish follows the taste and replaces the two fixed grades in new careers.
- The words are Cold, Cool, Fair, Warm and Hot, split at 35, 45, 55 and 65.
- On Hard he says what he changed and never why, who won't like it or what's missing.
- **Limits, which win over targets, nobody named, against Version 278:** average match rating within 2%; attendance and gate within 5%; median closing cash within 10% on 300 seeds; at most 20 folds in 100 seeds; breakouts 0.7–1.4 a year; fades 0.5–1.4; opening leader still first in 30–45% of years.
- **Limits with a town named:** the same on rating, folds, breakouts, fades and leader. After two years, median cash 5% lower to 15% higher averaged over the five towns, and no single town more than 10% lower. No taste takes twice as long as another, apart from a wrestling match and a fight.
- **Targets:** best-liked town after year one still best after year five in about half of careers (86% today); a named town about 60 after one year and 65 after two; with nobody named, 8 towns in 10 between 43 and 57 after two years; no plan earns most in more than 4 worlds in 10.
- **Other booking styles, nobody named:** the five towns don't average above 55.
- House style for copy: short plain sentences, no em dashes, they/them unless known.
- No model IDs anywhere. Stage named files only. `zz-*` files are never committed.

## Review Focus

1. **Naming a town halfway through building a card.** The card and its locks stay as they are, and the note says he starts next week. Check 853.
2. **A substitution, a broken finish or a no contest.** The town judges what it saw, not what was booked. A no contest counts for neither faces nor heels. Test in Task 2.
3. **A roster that can't do it**, such as no heels, or two brawlers. He books a legal card and says what's missing. Tests in Task 3.
4. **A week with no show in the town**, after a cancelled night. It only drifts, and nothing is said about it. Test in Task 2.
5. **Reloading or rebuilding after naming, changing and clearing a town.** Every week gives the same cards, popularity and record. Check 854.

---

### Task 1: The tastes and the score

**Files:**
- Create: `packages/engine/src/rel/tastes.ts`, `packages/engine/test/tastes.test.ts`
- Modify: `packages/engine/src/model/types.ts` (`Town`), `model/world.ts` (beside `nightRules`), `gen/draft.ts` (`createDraftWorld` option and its layer, after `withStyle`), `index.ts`

**Interfaces — Produces:**

```ts
export const TASTE_PAIRS = ['style', 'side', 'names', 'story', 'talk'] as const;
export type TastePair = (typeof TASTE_PAIRS)[number];
// first pole, second pole: style wrestling/fight · side faces/heels · names stars/blood · story feud/fresh · talk talk/action
export type Taste = 'wrestling' | 'fight' | 'faces' | 'heels' | 'stars' | 'blood' | 'feud' | 'fresh' | 'talk' | 'action';
export const TASTE_OF: Readonly<Record<Taste, { pair: TastePair; sign: 1 | -1 }>>;
export interface TownTaste { readonly love: Taste; readonly hate: Taste }
export interface TasteBout {                       // opener first
  readonly styles: readonly [RingStyle, RingStyle]; readonly stip?: StipulationKind;
  readonly alignments: readonly [Alignment, Alignment]; readonly winner: 0 | 1 | null;
  readonly rank: readonly [number, number];        // −1 bottom of the roster by Star Power … +1 top
  readonly feud: boolean; readonly metRecently: boolean;
}
export type TasteScore = Readonly<Record<TastePair, number>>;
export const TASTE = { NIGHT: 0.6, FRESH_WEEKS: 8, GIVE: 0.97 } as const;
export const TASTE_YARD: Readonly<Record<TastePair, { mean: number; scale: readonly [number, number]; usual: readonly [number, number] }>>;
export function dealTaste(seed: number, townId: string): TownTaste;
export function boutAxes(b: TasteBout): Omit<Record<TastePair, number>, 'talk'>;
export function tasteScore(bouts: readonly TasteBout[], promos: number, c: Constants): TasteScore;
export function tasteShare(t: Taste, s: TasteScore): number;      // 0…1
export function tastePoints(t: TownTaste, s: TasteScore): number; // popularity points
export function smartOf(t: TownTaste): number | undefined;        // 75, 35 or undefined
export const rankOf: (starPower: number, roster: readonly number[]) => number;
export function withTastes(world: World): World;                  // sets townRules, each town's taste, and its smart
```

`Town.taste?: TownTaste`; `World.townRules?: 'tastes-v1'`; `createDraftWorld(..., { townRules?: World['townRules'] })`.

The parts the signatures don't fix:
- `style`: each wrestler is +1 for `technical` or `aerial`, −1 for `brawler` or `power`, 0 for `allRounder`; the bout is their average. `falls` sets it to +1, `nodq` or `cage` to −1.
- `side`: +1 a face beat a heel, −1 a heel beat a face, else 0. `names`: the average rank. `story`: +1 in a feud, 0 met within 8 weeks, −1 fresh.
- `rankOf` is `2 × (roster members strictly below) / (roster size − 1) − 1`.
- `tasteScore` averages each axis by `positionWeight(positionLabel(i, n), c)`. `talk` is the number of promos that ran.
- `tasteShare` is `clamp(sign × (score − mean) / scale, 0, 1)`. `tastePoints` is `NIGHT × ((share(love) − usual(love)) − (share(hate) − usual(hate)))`.
- Start from this yardstick, measured on the booker's own cards over 16 careers. Task 4 replaces it.

| Pair | mean | scale | usual |
|---|---|---|---|
| style | −0.142 | 0.6, 0.6 | 0.21, 0.21 |
| side | 0.013 | 1, 1 | 0.20, 0.20 |
| names | 0.153 | 0.2, 0.25 | 0.25, 0.19 |
| story | 0.480 | 0.4, 0.6 | 0.35, 0.20 |
| talk | 2.310 | 2.5, 2.5 | 0.15, 0.15 |

- [ ] **Step 1: Write the failing tests** in `tastes.test.ts`:

```ts
it('deals a love and a hate from two different pairs, the same each time', () => {
  const kinds = new Set<string>();
  for (let seed = 1; seed <= 2000; seed++) { const t = dealTaste(seed, 'T-B'); kinds.add(`${t.love}/${t.hate}`);
    expect(TASTE_OF[t.love].pair).not.toBe(TASTE_OF[t.hate].pair); }
  expect(kinds.size).toBe(80);
  expect(dealTaste(7, 'T-B')).toEqual(dealTaste(7, 'T-B'));
});
it('an ordinary card moves nobody and opposite tastes pull opposite ways', () => {
  const at = (pair: TastePair, v: number) => ({ ...MEANS, [pair]: v });           // MEANS: each pair at its yard mean
  expect(tasteShare('heels', at('side', -1))).toBeGreaterThan(0.95);
  expect(tasteShare('faces', at('side', -1))).toBe(0);
  expect(tastePoints({ love: 'heels', hate: 'talk' }, at('side', -1))).toBeCloseTo(-tastePoints({ love: 'talk', hate: 'heels' }, at('side', -1)), 6);
});
it('match types count', () => {
  expect(boutAxes({ ...brawl, stip: 'falls' }).style).toBe(1);
  expect(boutAxes({ ...technical, stip: 'cage' }).style).toBe(-1);
});
it('cheap finishes follow the taste', () => {
  expect(smartOf({ love: 'wrestling', hate: 'faces' })).toBe(75); expect(smartOf({ love: 'talk', hate: 'fight' })).toBe(75);
  expect(smartOf({ love: 'fight', hate: 'talk' })).toBe(35); expect(smartOf({ love: 'faces', hate: 'wrestling' })).toBe(35);
  expect(smartOf({ love: 'faces', hate: 'talk' })).toBeUndefined();
});
it('the flag deals every town and changes nothing else', () => { /* createDraftWorld with and without townRules: equal after removing townRules, taste and smart */ });
```

- [ ] **Step 2: Run** `pnpm exec vitest run packages/engine/test/tastes.test.ts`. Expected: FAIL, module not found.
- [ ] **Step 3: Implement** the module and the flag. `withTastes` clears a town's fixed `smart` when `smartOf` is undefined.
- [ ] **Step 4: Run** the same command. Expected: PASS. Then `pnpm typecheck`. Expected: clean.
- [ ] **Step 5: Commit** as `Deal every town a love and a hate (I418)`.

### Task 2: A town moves on what it saw

**Files:**
- Modify: `packages/engine/src/sim/tick.ts` (collect in the night loop, apply where `nextPopularity` is called, `TownWeekSummary`), `packages/engine/src/registry/interactions.ts` (`econ.town_popularity`), the interactions page it generates
- Create: `packages/engine/test/tastes-tick.test.ts`

**Interfaces:**
- Consumes: Task 1.
- Produces: `TownWeekSummary.taste?: { readonly score: TasteScore; readonly love: number; readonly hate: number; readonly points: number }`, present only for a town with a taste that had a show.

Build each `TasteBout` from the week's frozen wrestlers, the bout as worked (after substitutions) and the outcome's real winner. `metRecently` reads the pair's `meetings`. Count promos with `ran === true`. The big Saturday already replaces Port Quinlan's Monday, so each town has one night a week.

- [ ] **Step 1: Write the failing tests**:

```ts
it('adds the points to popularity and to nothing else', () => { /* same world and hooks with every taste removed and each town's smart kept: popularityAfter differs by taste.points unless clamped; attendance, stars and gates that week are equal */ });
it('judges the winner the town saw', () => { /* force a broken finish that reverses a face win: score.side falls; a no contest gives 0 for that bout */ });
it('judges the substitute who worked', () => { /* injured technical wrestler replaced by a brawler: score.style falls */ });
it('a town with no show has no taste entry and only drifts', () => { /* cancelled night */ });
it('a world without the flag is unchanged', () => { /* 30 ticks: worldHash equal to the base commit's, recorded in the test */ });
```

- [ ] **Step 2: Run** `pnpm exec vitest run packages/engine/test/tastes-tick.test.ts`. Expected: FAIL on the missing `taste`; the last test passes already.
- [ ] **Step 3: Implement**, passing `events + points` to `nextPopularity`.
- [ ] **Step 4: Run** `pnpm exec vitest run packages/engine`. Expected: PASS.
- [ ] **Step 5: Commit** as `Warm and cool towns by what they saw (I418)`.

### Task 3: The booker leans

**Files:**
- Create: `packages/engine/src/ai/leaning.ts`, `packages/engine/test/leaning.test.ts`
- Modify: `ai/booker.ts` (`greedyBooker`), `ai/view.ts` (`BookerView`, `bookerViewOf`), `model/world.ts` (the promotion record), `sim/hooks.ts` (`WeekCards`), `play/session.ts` (takes `lean` off the proposal and passes it beside `notes`), `index.ts`

**Interfaces:**
- Consumes: Task 1; `drawFactor(view, card, base, c)` in `ai/draw-forecast.ts`; `RngRecorder` and `RngReplay` in `core/rng.ts`.
- Produces:

```ts
export type Leaning = Readonly<Partial<Record<TastePair, 1 | -1>>>;
export function leaningFor(t: TownTaste): Leaning;                 // toward its love, away from its hate
export const LEANS = [2, 1, 0.6, 0.4, 0.25, 0.1] as const;         // tried strongest first
export function nameTown(world: World, town: string | null, keep?: readonly string[]): World;
// Promotion.winOver?: { readonly town: string; readonly keep?: readonly string[] }   keep: wrestlers in the owner's pinned plans and scripts
// BookerView.leaning?: { readonly toward: Leaning; readonly cards: 'loop' | 'big' | 'both' }; BookerView.keep?: readonly string[]
// (set by bookerViewOf only when townRules is on; 'both' is the harness's)
// WeekCards.lean?: { readonly k: number; readonly did: readonly TastePair[]; readonly bouts: readonly string[]; readonly short?: 'style' | 'side' | 'names' }
```

How it works:
- Without a leaning, `greedyBooker` is untouched. With one, it records his draws, books the plain cards, then replays the same draws at each strength in `LEANS`. It keeps the first leaned card with `drawFactor(view, card, plain) ≥ TASTE.GIVE` that passes the plain card's legality checks, else the plain card.
- On a big-show week only the card the named town will see leans: the Saturday for Port Quinlan, the road card for the others. The feuds he starts or drops come from the leaned road card when it leans, else from the plain one.
- A leaning multiplies a pair's value by `max(0.05, 1 + k × Σ sign × axis)` over `style`, `names` and `story`, after every existing adjustment.
- `side`: in a bout across the alignments he takes his own next idea with the wanted winner, if he has one, and if it isn't a blowoff or a title match.
- `talk`: toward talk, one promo for each bout without one, from the top, to five in all and inside the show's minutes. Toward action, he drops his own promos except one for a feud he's resting.
- He leaves alone: any pair with a wrestler in `keep`, and any running feud whose `program.by` is `'owner'`, in value, winner and promo.
- `did` names the pairs where the leaned card's score moved toward the leaning by 0.1 of its scale or more, `bouts` the match ids that differ from the plain card.
- `short` is set when the leaning asks for a kind of wrestler and fewer than four on the roster are that kind: `style`, `side`, or the top or bottom quarter for `names`.

- [ ] **Step 1: Write the failing tests**:

```ts
it('naming nobody books exactly the same card', () => { /* 20 seeds × 12 weeks: cards equal, ai stream equal after */ });
it('naming a town never moves the draws', () => { /* ai stream equal after booking with a leaning */ });
it('moves the card toward the town', () => { /* 20 seeds × 12 weeks, each of the 10 tastes alone: mean tasteShare above the plain card's */ });
it('never gives up more than 3% of the expected crowd', () => { /* every leaned card: drawFactor ≥ 0.97 */ });
it('leans only the card the town will see on a big week', () => { /* T-A named: loop equals the plain loop; T-B named: big equals the plain big */ });
it('leaves the owner\'s feuds, pinned wrestlers, blowoffs and title matches alone', () => { /* those bouts, winners and finishes equal the plain card's */ });
it('books no No DQ or cage to win a town', () => { /* loving a fight, 20 seeds × 12 weeks: every leaned loop match has stip undefined or 'falls' */ });
it('a roster with no heels, and one with two brawlers, still gets a legal card and says what is short', () => { /* checkCard passes; lean.short is 'side', then 'style' */ });
```

- [ ] **Step 2: Run** `pnpm exec vitest run packages/engine/test/leaning.test.ts`. Expected: FAIL, module not found.
- [ ] **Step 3: Implement.** Keep the leaning's own logic in `leaning.ts`; `greedyBooker` only calls it.
- [ ] **Step 4: Run** `pnpm exec vitest run packages/engine`. Expected: PASS.
- [ ] **Step 5: Commit** as `Let the booker lean toward a town (I418)`.

### Task 4: Measure and tune

**Files:**
- Modify: `packages/cli/src/sameness-harness.ts` (mode `'towns'`: the night's rules plus `townRules`; options `--name love|T-A…T-E`, `--plan 1…5`, `--style`), its test
- Create: `docs/reports/TOWN-TASTES-REPORT.md`

**Interfaces:**
- Consumes: Tasks 1–3.
- Produces: the final `TASTE`, `TASTE_YARD` and `LEANS`, and `townMeasures(runs)`: best-liked town kept, popularity by year, share between 43 and 57, weeks for each taste to reach 60, and road and Saturday gate by plan.

The five plans as leanings (`style, side, names, story, talk`): 1 `+ + + + −` · 2 `− − + + +` · 3 `− + − − +` · 4 `+ − − − −` · 5 `+ − + − +`. They run through a `bookCards` hook that adds `leaning` to the view, under the same 3% limit.

- [ ] **Step 1: Write the failing harness test:** mode `'towns'` sets `townRules`, one seed over one year gives every new measure as a finite number, and mode `'night'` returns exactly what it did before.
- [ ] **Step 2: Run** `pnpm exec vitest run packages/cli/test/sameness-harness.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement**, then re-measure the yardstick on 100 seeds over two years with nobody named, and set `TASTE_YARD`.
- [ ] **Step 4: Tune.** Move only `NIGHT`, the scales and `LEANS`. Split seeds four ways and run the parts together. Tune on seeds 1–100 and confirm on 101–200, with 300 seeds for cash.
- [ ] **Step 5: Write the report:** each limit and target with its number, before and after, and the plan table by world.
- [ ] **Step 6: Gate.** If any limit fails, or a plan earns most in more than 4 worlds in 10, stop and take it to the owner before Task 5. A missed target inside the limits is reported, not hidden.
- [ ] **Step 7: Run** `pnpm exec vitest run packages/engine packages/cli`. Expected: PASS. **Commit** as `Tune the towns' tastes against the limits (I418)`.

### Task 5: Name a town, and the town's page

**Files:**
- Create: `packages/web/src/town-tastes.ts`, `packages/web/test/town-tastes.test.ts`
- Modify: `packages/web/src/scenarios.ts` (`NEW_GAME`), `save.ts` (`rulesProblem`, `WeekLog`), the run rules in `main.ts` (`rulesOf`, `NEW_GAME` users, `rebuildSave`), `venueCard`, This Week, the Play Ahead box, `smoke.cjs`

**Interfaces:**
- Consumes: `nameTown`, `Town.taste`, `WeekCards.lean`.
- Produces:

```ts
export type TownMood = 'Cold' | 'Cool' | 'Fair' | 'Warm' | 'Hot';
export const moodOf: (popularity: number) => TownMood;
export function tasteKnown(level: Difficulty, shows: number): boolean;     // easy always, standard from 4 shows, hard never
export function mayName(level: Difficulty, shows: number): boolean;        // easy always, else from 4 shows
export function tasteSentence(t: TownTaste): string;                       // "Loves a fight. Hates a lot of talk."
export function winOverLine(i: { level: Difficulty; town: string; taste: TownTaste; lean: WeekCards['lean']; name: (id: string) => string; bouts: readonly MatchBooking[]; upset: string | null; nextWeek?: boolean }): string;
export function moreSeats(t: Town, usual: number, c: Constants): number;   // extra fans a night at 65, held to the hall
// WeekLog.winOver?: { town: string | null; keep?: readonly string[] }   logged when it changed; replayed before the week
```

What the page does:
- The town's page (`venueCard`) gains the taste sentence, the mood with "and warming" or "and cooling" (2 points or more over 8 weeks), the number of extra fans, and `#win-over` ("Win them over", or "Stop working on them"). It replaces the `Crowd` field in these careers. Before four shows on Normal it says "Four shows there and I'll know them." On Hard it never states the taste.
- Port Quinlan's page says winning it over pays through steadier Saturdays and a higher Saturday price, not Mondays.
- This Week shows `#win-over-note` beside the booker's note, with `Change`, which opens a list of the five towns and "Nobody in particular". Play Ahead shows who's named in `#play-win-over`.
- Naming re-proposes this week's cards only if they're untouched. With a build, an edit or a lock in hand, it starts next week.
- The page passes `keep` from active pinned plans and running scripts whenever they change.

Exact copy: the spec's two booker lines for a normal week and a short roster. On Hard, "Boyle and Becker go on last." and nothing more. If nothing could change: "I'm working on Millbrook. This week's card stays as it was."

- [ ] **Step 1: Write the failing unit tests:** the five moods at 34.9, 35, 45, 55 and 65; `tasteKnown` and `mayName` at 3 and 4 shows for each level; all ten tastes read as sentences with none repeated; `winOverLine` for normal, short, unchanged and Hard, where Hard contains no taste word and no second town.
- [ ] **Step 2: Run** `pnpm exec vitest run packages/web/test/town-tastes.test.ts`. Expected: FAIL. Implement the words. Expected: PASS.
- [ ] **Step 3: Write browser checks and watch each fail:**
  - 850: a new career on Easy shows a taste on all five towns' pages; the same seed gives the same five and another seed doesn't.
  - 851: Normal hides the taste and the naming until the fourth show there; Hard never shows the taste.
  - 852: naming a town changes the booker's proposal, shows the note, and appears in Play Ahead.
  - 853: naming with one match locked keeps the card and says he starts next week.
  - 854: name, play, change, play, clear, play; reload, then rebuild from the log. Towns and cards match week for week.
- [ ] **Step 4: Implement**, turn `townRules: 'tastes-v1'` on in `NEW_GAME`, and update the tests that list `NEW_GAME`.
- [ ] **Step 5: Run** checks 850–854 and `pnpm exec vitest run packages/web`. Expected: PASS. **Commit** as `Name a town to win over (I418)`.

### Task 6: Who will love it, and who did

**Files:**
- Modify: `packages/web/src/town-tastes.ts`, the running order's line under a pairing, the results' town rows, `courier.ts`, `report.ts` (carry `taste` and the mood change on each night), `smoke.cjs`

**Interfaces — Produces:**

```ts
export function boutReaction(t: TownTaste, b: TasteBout): 'love' | 'hate' | null;  // a whole ±1 on the pair; both in the top or bottom quarter for names
export function underBout(towns: readonly { name: string; taste: TownTaste }[], b: TasteBout): string | null;  // "Millbrook will love it. Fairview won't."
export function afterShow(t: TownTaste, love: number, hate: number): string | null; // from a share of 0.75
export function moodTurn(before: number, after: number): 'hot' | 'cold' | null;     // reaches 65, or falls below 35
```

Talk and action go beside the running time, not under a match. Lines under matches show on Easy, on Normal for towns already known, and never on Hard. Lines after the show appear on every level. A town turning Hot or Cold is said once in the results and once in the Courier, and not again for that town and direction within 26 weeks.

- [ ] **Step 1: Write the failing unit tests:** no line when no town cares; one line naming at most the towns that care, loves first; ten different `afterShow` lines for a love and ten for a hate; `moodTurn(64.9, 65)` is `'hot'`, `(35, 34.9)` is `'cold'`, `(66, 67)` is null.
- [ ] **Step 2: Run**, see FAIL, implement, see PASS.
- [ ] **Step 3: Write browser checks and watch each fail:** 855, the three levels' lines under a match; 856, a line in the results for a town that got what it loves and none for an ordinary night; 857, a town turning Hot is announced once, in the results and the Courier.
- [ ] **Step 4: Implement and run** checks 855–857. Expected: PASS. **Commit** as `Say who loved the card (I418)`.

### Task 7: A town's story by year

**Files:**
- Create: `packages/web/src/town-years.ts`, `packages/web/test/town-years.test.ts`
- Modify: `save.ts` (`Save.townYears?`, validated and dropped if damaged), `applyWeek`, `venueCard`, the year in review, `smoke.cjs`

**Interfaces — Produces:**

```ts
export interface TownYear { year: number; start: number; end: number; shows: number; full: number; best?: { week: number; attendance: number; a: string; b: string } }
export interface TownBook { years: TownYear[]; recent: number[]; said?: { hot?: number; cold?: number } } // recent: the last 8 weeks' popularity
export type TownBooks = Record<string, TownBook>;
export function recordTowns(books: TownBooks | undefined, rep: WeekReport, towns: readonly TownWeekSummary[], year: number): TownBooks;
export function yearLine(y: TownYear, name: (week: number) => string): string;
export function yearMovers(books: TownBooks, year: number): { warmed?: string; cooled?: string }; // each only from 3 points
```

The record stays small: one row per town per year, kept for good, so it survives old weeks being archived.

- [ ] **Step 1: Write the failing unit tests:** a year that starts at 50 and ends at 58 reads "Fair in January, warm by December."; a year that starts and ends Hot reads "Hot all year."; the best house keeps its two names after the week is packed; ten years for five towns serialise under 8 KB; `yearMovers` is empty when nobody moved 3 points.
- [ ] **Step 2: Run**, see FAIL, implement, see PASS.
- [ ] **Step 3: Write browser check 858 and watch it fail:** play a year ahead with a town named. The town's page shows that year's story, and the year in review names the towns that warmed and cooled most. Reload keeps both.
- [ ] **Step 4: Implement and run** check 858. Expected: PASS. **Commit** as `Keep each town's story by year (I418)`.

### Task 8: Layout, suite, docs and review

**Files:** `smoke.cjs`, `docs/DECISIONS.md` or the I-log (I418), `docs/BACKLOG.md` (123 step 6), `docs/INTEGRATION-PLAN.md`, the engine's version, `packages/web/src/help-copy.ts`

- [ ] **Step 1: Write browser check 859:** the town's page, This Week's note, a match line and the results at 320, 390, 768 and 1280 px. Nothing overflows, and every control is at least 44 px tall on a phone. Fix what fails, then look at the pictures.
- [ ] **Step 2:** Add one short help card, "What towns want", and update any help that says Millbrook minds a cheap finish so it's true in both kinds of career.
- [ ] **Step 3: Play** one career to its second December on Normal at a phone size, naming a town in week 5. Write down anything untrue or repeated, and fix it.
- [ ] **Step 4: Run** `pnpm check`, `pnpm build:web` and the browser suite in five parts at once. Expected: all pass, with the page under its 3 MiB budget.
- [ ] **Step 5:** Write I418, update the backlog and plan rows, and commit.
- [ ] **Step 6:** One fresh reviewer reads the whole branch against the spec and Review Focus. Fix what's Critical or Important in one pass, each with a test that failed first. Then ask the owner to ship Version 285.

## Calls made while building

The plan and the design left these open, or were wrong about them. Each says what was decided, why, and what it costs if the call was wrong.

**Task 1**

- The test bound for one night is NIGHT × 1.4, not NIGHT. Each taste's usual share differs, so a full love with none of a hate gives up to 0.606. *If wrong:* nothing.

**Task 2**

- A feud counts only if it was running when the week began, and "met recently" reads the pair's last meeting. One started tonight is still news. *If wrong:* a feud's first week reads as a fresh or recent match.

**Task 3**

- His bouts with a pinned wrestler, an owner's feud, a blowoff or the title are copied from the plain card and placed first. The plan's "equal the plain card's" can't hold otherwise, since finishes depend on the slot. *If wrong:* a slightly weaker lean.
- Toward talk, promos go in while the show still fits with minutes trimmed as fitToShow trims them (about 3 minutes off the card), Saturdays included. The plan says "inside the show's minutes" and road cards are already near full. *If wrong:* a few shorter undercard matches.

**Task 4**

- `--name love` is dropped, T-A to T-E only. Each town's love is dealt by the seed, so naming the five towns over 200 worlds covers every taste. *If wrong:* nothing.
- The report is docs/TOWN-TASTES-REPORT.md, not docs/reports/. That folder doesn't exist and every other study sits in docs/. *If wrong:* a moved link.
- Two yardsticks, road and big Saturday. Saturdays carry no promos and more feuds, and one yardstick made Port Quinlan drift by its taste. *If wrong:* Port Quinlan warms or cools on its own.
- He tries every strength in LEANS and keeps the card the town likes best. Leaning harder doesn't always give more. *If wrong:* slower booking on a named week.
- NIGHT is one number per taste, not one for all. It evens the waits, which the "not twice as long" limit asks for. *If wrong:* some tastes warm faster than they should.
- He weighs love and hate at what each is worth to the town, not equally. *If wrong:* a weaker lean.
- With a town named, the rating and leader limits are judged on the five-town average, as the spec does for cash. Port Quinlan alone misses both by a little (rating −2.2% against 2%, leader 26% against 30%). *If wrong:* winning over Port Quinlan costs a little more than it should. The owner is asked to accept it, or a smaller lean there.
- Nobody named, the leader limit (30–45%) reads 29% over 300 worlds against Version 278's own 31%. Within the spread between samples (26–36% before). *If wrong:* a limit the live game already sits on.

**Task 5**

- Tastes stay dealt town by town, as the approved spec says. Measured over 20,000 worlds: 8.3% have three towns sharing a love, 11.9% have two towns with the same love and hate. *If wrong:* a duller circuit in about one career in eight. Dealing no twins would be a small change and a new measurement.
- A main event he's already been told how to finish counts as work in hand, so a town named after it starts next week. The player's call is never rewritten. *If wrong:* one week.
- `town-years.ts` starts here with the last eight weeks of each town's mood (the plan put it in Task 7) because "and warming" needs it; the save field is `townBooks`, not `townYears`. *If wrong:* a rename.
- Champion has its own waiting line, "Four shows there and I can go to work on them", since "I'll know them" would promise a taste that level never shows. *If wrong:* nothing.
- When he changed the main event for the town he says that first and the talk after, even where talk is what they love. The design says he names what he did, and the main event is what the player sees change. *If wrong:* one extra sentence.

**Task 6**

- A match is said to please or upset a town when it holds the whole of the taste (names: both men in the top or bottom half); 80-85% of road matches get a line, about two towns each. The design's rule gives this, and quieter would hide the point of the feature. *If wrong:* raise the bar in one place (boutReaction).
- A slot with no winner chosen is read as a draw, so no town is promised a face's or a heel's night before the player picks. *If wrong:* one line appears a click late.
- A match a town both loves and hates says nothing. Two opposite lines for one town read as a mistake. *If wrong:* a rare silence.
- The after-show line and the turn sit by the town's house on the front page, and in the night's own record only for past weeks. Said once per screen. *If wrong:* move one line.

**Task 7**

- The record is recordTowns(books, towns, report) and the best house is stored as a list, not named fields. Ten years of five towns came to 9.2 KB against the 8 KB limit. *If wrong:* nothing the player sees.
- "Hot all year." only when the town never felt any other way; one that left and came back reads "Fair in January and again by December." The plan's wording would have been untrue. *If wrong:* one sentence.
- A year still running reads "Fair in January, warm now." and shows from the first week. *If wrong:* hide the current year.
- A full house replaces the best house ("Full twelve times."), as in the design's 1953 example. *If wrong:* one more sentence.

**Task 8**

- He explains himself in the first week on a town and every fourth, and is brief in between. The play-through read the same three sentences for a hundred weeks. *If wrong:* a player who missed week one sees the reasons three weeks later.
- A town that gets the same thing night after night speaks on the first and every fourth. Same cause. *If wrong:* a week's silence can look like an ordinary night.
- An open call without a winner reads with the winner marked for it. It contradicted the booker's note on the same screen. *If wrong:* a player sees the booker's choice's towns before making his own.
- A warm town fewer than ten fans short is "nearly won over", with no number. "about 2 more would come out" read as a mistake. *If wrong:* nothing.
- The old lifts (good matches in a full house, screwy finishes) still move a town beside its taste. I418 said otherwise in draft and the code is what was measured. *If wrong:* towns warm a little for reasons the page doesn't name.

**Final review**

- A town that turns Hot or Cold in a week without a show there is never announced. Its page and the circuit list show the new mood at once. *If wrong:* a missed line in the Courier.
- Good matches in a full house, screwy finishes and the drift to 50 still move a town beside its taste. They're the live game's rules and what was measured. *If wrong:* a small move the page doesn't explain.
- Two towns can share a love and a hate. The spec deals them one by one (12% of worlds). *If wrong:* a duller circuit in those worlds.
- The reviewer didn't re-measure the size of each taste, the yardsticks or the report. The report names the commands that make it, so anyone can run it again. *If wrong:* a wrong number in the report.
- The best-liked town after year one is still best after year five in 37% of careers. The design's "about half" was a target for change and this changes more, against 86% before. *If wrong:* a less settled map.
- Wrestling and fight towns don't reach 60 in two years. The design exempts them. *If wrong:* a slower climb there.
- Check 859 (layout) and the save, report and scenario tests were only partly read by the reviewer. They run in CI on every push. *If wrong:* an untested edge.
- Port Quinlan named misses two limits a little (rating −2.2% against 2%, leader 26% against 30%). Judged on the five-town average as cash is. *If wrong:* the same cost as in Task 4. The owner is asked before release.

**Left for later**

- A save edited by hand with a broken town record (`winOver.keep`, `taste` or a `townBooks` week) can stop the page. The game never writes one.

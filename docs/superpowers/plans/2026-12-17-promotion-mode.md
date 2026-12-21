# Promotion Mode, release 1 (the championship path) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** New Game opens on Promotion Mode, an eight-season promotion from Tuesday, January 1, 1952 to January 1, 1960. Its championships are locked until the player wins The First Champion standalone, and the win carries only to the next promotion.

**Architecture:**
- The engine gets a career record on `World` (`world.career`), set once at creation. It holds the mode, the features, the last turn (416) and the story window.
  - The commission check refuses a belt without `championships`.
  - The calendar drops Week 1's Monday night for a career world.
- The page gets:
  - a new scenario definition (`PROMOTION`) that replaces A year from scratch on New Game;
  - a wins record kept in its own storage key, outside every save;
  - a per-promotion autosave key;
  - the belt letter and the detour to the standalone story;
  - Stan's proposal for an earned promotion;
  - a close screen dated January 1, 1960.

**Tech Stack:**
- TypeScript, pnpm workspaces: `packages/engine`, `packages/web`, `packages/media`.
- Unit tests: vitest. Browser checks: Playwright through `packages/web/test-browser/smoke.cjs`.
- Build: `packages/web/build.ts` builds a single page, `dist/payoff.html`.

**Spec:** `docs/superpowers/specs/2026-12-17-promotion-mode-design.md` (approved 2026-12-17). Read it before any task. Where this plan and the spec disagree, the spec wins, except for the one ruling below.

**Spec ruling carried here:** Acceptance item 2's clause "a draw on the crowning night keeps it vacant and offers the next Saturday" is superseded by §5.7: the crowning bout is booked decisive (`crowningBooking`), so that outcome can't happen. Check 305 asserts the crowning ends with a champion instead.

## Global Constraints

**Copy**
- Never "his/her/him/himself" for a wrestler. Use `pro(id)` or wording with no pronoun. Stan, the booker, is male.
- No "taped", "audition", "pilot fee" or "episode" in page strings. `packages/web/test/era-words.test.ts` enforces this.
- Minus signs in copy are U+2212 (−).

**Model IDs**
- Never put a model ID in code, copy, docs or commits. The commit trailer is the only exception.

**Staging and commits**
- Stage named files only. Never `git add packages/web` or `git add -A`.
- Commit trailer, exactly:
  ```
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01NHnCSYJ5BGtXnXmPib5Zv2
  ```

**Engine**
- Engine version goes from `0.67.0` to `0.68.0`. `'0.67.0'` joins `COMPATIBLE_ENGINES` in `packages/web/src/save.ts`, with a one-sentence reason: 0.68.0 changes only worlds with a career record, which no 0.67.0 save has.
- A world with no `career` field runs exactly as today. Every storyline's start, events and verdict are byte-identical (Task 1's golden digests).

**The career record**
- Mode string: `'promotion-1952-v1'`.
- Last turn: `416`.
- Story window:
  - Release 1's features at creation: `championships` if earned, plus `touring`, `flagshipPlanning` and `localTV`.
  - Story `'first-champion'`, feature `'championships'`, introduction week `2`.
  - Beats: `announce` 4, `crown` 8, `defend` 12.

**Storage keys**
- Wins record: `payoff-wins`.
- A promotion's autosave: `payoff-promo-<promotionId>`.
- Last game played: `payoff-last`.
- Return point: `payoff-return`.
- The story autosave stays `payoff-road-to-december` (`AUTO_KEY`).

**Browser checks**
- New checks are numbered 299–308 in `packages/web/test-browser/smoke.cjs`.

**Working files**
- Temp files go in the scratchpad, never the repo.
- Remove any `zz-*` shard file before `pnpm -s check` and before any commit.

**Commands (from the worktree root)**
- Units: `npx vitest run packages/web/test packages/engine/test`.
- Types: `npx tsc --noEmit -p packages/web` and `npx tsc --noEmit -p packages/engine`.
- Repo check: `pnpm -s check`.
- Build: `cd packages/web && npx tsx build.ts`.
- Browser checks: `bash $S/runchecks.sh <webdir> <smoke.cjs> "<list>" <log>`.

## Review Focus

1. **Two tabs.**
   - Case: a promotion is open in one tab and its story detour in another, or two tabs on one promotion.
   - Expected: the wins record merges by story id and is never replaced by an older copy. A promotion's autosave refuses a stale write (R8's revision check, per key).
   - Tests: Task 3 (`mergeWins` with a stale copy) and Task 5 (check 301's second tab).
2. **A full browser at the three writes.**
   - The writes: Start promotion, the detour's save, and the winning week's commit.
   - Expected: nothing is lost. The player stays where they were with Export offered, and a win is still granted (the wins record is tiny and written first).
   - Tests: Task 5 (`roomFor` false at Start promotion), Task 6 (a quota error on the winning save still grants), Task 7 (the detour stays at the desk).
3. **Saves from before this release.**
   - The kinds: a sandbox autosave in `payoff-road-to-december`, any storyline save, a Vacant Belt save in progress, a beta prepared position.
   - Expected: each loads and plays on its own rules. A won storyline save from before has no stamp, so it never grants.
   - Tests: Task 5 (migration unit test plus check 301), Task 6 (an unstamped won save grants nothing), Task 4 (a Vacant Belt save loads past the gate).
4. **Import.**
   - A stamped, won story save imported grants nothing.
   - An imported promotion keeps its features and plays without the wins record.
   - Tests: Task 6 (`stripStamp` on import) and Task 6's check 302.
5. **Closing the page mid-flow.**
   - Between the detour's verified save and the story's start, Continue still offers the promotion.
   - On the winning results screen, the next load grants once.
   - Tests: Task 7 (check 304 reloads mid-detour) and Task 6 (`claimPending` on load).

---

### Task 1: Engine — the career record and the championship lock (0.68.0)

**Files:**
- Modify: `packages/engine/src/model/world.ts` (types and `World.career`).
- Create: `packages/engine/src/sim/career.ts`.
- Modify:
  - `packages/engine/src/sim/title.ts` (`commissionProblems`);
  - `packages/engine/src/sim/tick.ts:746` (pass the record);
  - `packages/engine/src/gen/draft.ts` (`createDraftWorld` opts);
  - `packages/engine/src/index.ts` (exports);
  - `packages/engine/src/version.ts`;
  - `packages/web/src/save.ts` (`COMPATIBLE_ENGINES`).
- Test: `packages/engine/test/career.test.ts`.
- Test: `packages/engine/test/storyline-digests.test.ts` with `packages/engine/test/fixtures/storyline-digests.json`.

**Interfaces:**
- Produces, in `model/world.ts`:
  ```ts
  export type CareerFeature = 'championships' | 'succession' | 'touring' | 'flagshipPlanning' | 'localTV' | 'rights';
  export interface StoryWindow { readonly story: 'first-champion'; readonly feature: 'championships'; readonly introduction: number; readonly beats: readonly { readonly key: 'announce' | 'crown' | 'defend'; readonly week: number }[] }
  export interface CareerOpening { readonly mode: 'promotion-1952-v1'; readonly features: readonly CareerFeature[]; readonly lastTurn: 416; readonly window: StoryWindow }
  // World gains: readonly career?: CareerOpening;
  ```
  - The type is named `CareerOpening`, not the spec's `Opening`: `withOpening` (the hall cash) and the page's `opening.ts` already use "opening".
- Produces, in `sim/career.ts`:
  - `CAREER_MODE = 'promotion-1952-v1'`, `CAREER_LAST_TURN = 416`, `OPEN_FEATURES: readonly CareerFeature[] = ['touring', 'flagshipPlanning', 'localTV']`, `FIRST_CHAMPION_WINDOW: StoryWindow`.
  - `careerOpening(earned: readonly CareerFeature[]): CareerOpening`. Features are the earned ones plus `OPEN_FEATURES`, deduplicated, sorted, frozen.
  - `careerAllows(world: Pick<World, 'career'>, f: CareerFeature): boolean`. True when `world.career` is absent (today's rules) or lists `f`.
  - `earliestCrowning(week: number): number`. The second big-show week after `week`. `earliestCrowning(2) === 8`.
- Produces in `title.ts`: `commissionProblems(x, week, existing, career?: CareerOpening): string[]`.
  - With `career` lacking `championships`: `['the promotion hasn\'t earned championships']`.
  - With `career` and `x.crowning < earliestCrowning(week)`: `[\`the crowning must be week ${earliestCrowning(week)} or later\`]`.
  - Otherwise today's checks, unchanged.
- Produces in `draft.ts`: `createDraftWorld(..., opts: { ...; career?: CareerOpening })` sets `world.career` and forces `title: false` whenever `career` is given.

- [ ] **Step 1: Record golden storyline digests on the base commit**

`storyline-digests.test.ts` has two parts:
- The six authored starts (`startRoadToDecember`, `startFirstChampion`, `startChannelSix`, `startVacantBelt`, `startThreeSaturdays`, `startTelevisionBids`), with `NEW_GAME`-equivalent opts `{ halls: true, admission: true, finishes: true, feuds: true, promos: true, promoEnds: true }`.
- A sandbox `createDraftWorld` with Booker's picks.

For each, on seeds `[1, 7]`, tick 8 weeks with `DEFAULT_HOOKS`, then take the SHA-256 of `JSON.stringify(world)`. With `UPDATE_DIGESTS=1` it writes `fixtures/storyline-digests.json`; otherwise it asserts equality.

Run: `UPDATE_DIGESTS=1 npx vitest run packages/engine/test/storyline-digests.test.ts`, then without the variable.
Expected: the file is written, then PASS (14 digests).

Commit the test and the fixture before any engine edit.

- [ ] **Step 2: Write the failing tests in `career.test.ts`**

- `careerOpening(['championships']).features` equals `['championships','flagshipPlanning','localTV','touring']`. `careerOpening([])` lacks `championships`. Both have `lastTurn === 416`, `mode === 'promotion-1952-v1'`, and `window.beats` deep-equal to `[{key:'announce',week:4},{key:'crown',week:8},{key:'defend',week:12}]`.
- `earliestCrowning(2) === 8`, `earliestCrowning(4) === 12`, `earliestCrowning(5) === 12`.
- `commissionProblems({name:'Heavyweight Championship', crowning: 8}, 2, undefined, careerOpening([]))` equals `["the promotion hasn't earned championships"]`.
- `commissionProblems({ ...same, crowning: 4 }, 2, undefined, careerOpening(['championships']))` equals `['the crowning must be week 8 or later']`.
- `commissionProblems(..., crowning: 8, ..., careerOpening(['championships']))` equals `[]`. Without a `career` argument, crowning 4 at week 2 is still `[]` (today's rule).
- A career world drawn with `createDraftWorld(pool, officeDraft(pool,'booker'), c, { title: true, career: careerOpening(['championships']) })` has `promotion.title === undefined` and `world.career.features` including `'championships'`.
- Ticking that zero-win world (`careerOpening([])`) with `decisions.commission` at week 2 throws `DecisionRejected` whose message contains `hasn't earned championships`.
- **Zero-win delegated year:** for seeds `[3, 11, 29]`, a `careerOpening([])` world ticked 52 weeks with `DEFAULT_HOOKS` emits no event whose `type` starts with `title_`, and `promotion.title` stays undefined.
- An earned world, commissioned at week 2 for crowning 8, emits `title_commissioned` in week 2 and has no title holder before week 8's settlement.

- [ ] **Step 3: Run the tests to see them fail**

Run: `npx vitest run packages/engine/test/career.test.ts`.
Expected: FAIL, "Cannot find module '../src/sim/career'" or missing exports.

- [ ] **Step 4: Implement the record, the lock and the draft option**

- Types and `World.career` go in `world.ts`.
- `sim/career.ts` holds the constants, `careerOpening`, `careerAllows` and `earliestCrowning`. `earliestCrowning` walks `calendarWeek(w).isBigShowWeek` from `week + 1` and returns the second hit.
- `commissionProblems` gets the 4th parameter. The new checks run before the existing ones, and the existing ones are unchanged.
- `tick.ts:746` passes `world.career`.
- `createDraftWorld` adds `career` to opts. When `career` is set, `assemble(..., title = false)` and `world = { ...world, career }` (frozen).
- Export the new names from `index.ts`.
- Bump `ENGINE_VERSION` to `'0.68.0'`, with a one-sentence note in the existing comment style (the career record, D236).
- Add `'0.67.0'` to `COMPATIBLE_ENGINES`, with its reason sentence prepended to the comment.

- [ ] **Step 5: Run the tests to see them pass**

Run: `npx vitest run packages/engine/test/career.test.ts packages/engine/test/storyline-digests.test.ts packages/engine/test/title.test.ts packages/engine/test/first-champion.test.ts`.
Expected: PASS, with the digests unchanged.

- [ ] **Step 6: Commit**

```bash
git add packages/engine/src/model/world.ts packages/engine/src/sim/career.ts packages/engine/src/sim/title.ts packages/engine/src/sim/tick.ts packages/engine/src/gen/draft.ts packages/engine/src/index.ts packages/engine/src/version.ts packages/web/src/save.ts packages/engine/test/career.test.ts
git commit -m "Engine 0.68.0: the career record; commission needs earned championships"
```

### Task 2: Engine — Week 1 without its Monday night

**Files:**
- Modify: `packages/engine/src/sim/calendar.ts` (`calendarOf`, `weekNights`, `CalendarWeek` type).
- Modify: `packages/media/src/civil.ts` (`weekSpan`, a first-night variant).
- Test: `packages/engine/test/career-calendar.test.ts`.
- Test: `packages/web/test/civil.test.ts` (add cases).

**Interfaces:**
- Consumes: `World.career` (Task 1).
- Produces:
  - `CalendarWeek` gains `readonly quietMonday?: true`.
  - `calendarOf(world: { saturdays?; career? }, week)` sets `quietMonday: true` when `world.career` is present and `week === 1`.
  - `weekNights(cal)` leaves out the loop night of `townIndex 0` (Monday) when `cal.quietMonday`. That week has no big show, so there is no Saturday.
- Produces in media `civil.ts`:
  - `firstNightOf(week: number, quietMonday?: boolean): Weekday` returns `'Tue'` when `quietMonday`, else `'Mon'`.
  - `weekSpan(week, quietMonday?: boolean)` starts on that night: week 1 quiet reads "Jan 1 – Jan 5", not "Dec 31 – …".

- [ ] **Step 1: Write the failing tests**

- `weekNights(calendarOf({ career: careerOpening([]) }, 1)).map(n => n.day)` equals `['Tue','Wed','Thu','Fri']`.
- Week 2 of the same world has five loop nights, `Mon` first.
- `calendarOf({}, 1)` has no `quietMonday` and five nights.
- Tick two worlds one week from the same pool and picks: one with `career: careerOpening([])`, one with nothing.
  - The career world's week-1 events hold no show, attendance or gate for the Monday town (`townAtIndex(world, 0)`). The other world's do.
  - The sum of payroll ledger entries in week 1 is equal in both worlds: pay not tied to a night is paid in full.
  - The career world's week 1 reports 4 loop shows.
- `civil.test.ts`: `weekSpan(1, true)` contains `'Jan 1'` and not `'Dec 31'`. `weekSpan(1)` is unchanged from today.

- [ ] **Step 2: Run them to see them fail**

Run: `npx vitest run packages/engine/test/career-calendar.test.ts packages/web/test/civil.test.ts`.
Expected: FAIL on the night count and the span.

- [ ] **Step 3: Implement**

- `calendarOf` adds the flag. `weekNights` skips index 0 when the flag is set.
- No change to `calendarWeek(week)` without a world: storylines and the sandbox stay identical.
- `civil.ts` gains `firstNightOf`, and `weekSpan` takes the flag.

- [ ] **Step 4: Run them to see them pass, plus the digests**

Run: `npx vitest run packages/engine/test/career-calendar.test.ts packages/engine/test/storyline-digests.test.ts packages/web/test/civil.test.ts`.
Expected: PASS.

- [ ] **Step 5: Commit**

Stage by name: `calendar.ts`, media `civil.ts`, `career-calendar.test.ts` and `civil.test.ts`. Message: "Engine: a career's Week 1 opens on Tuesday, January 1".

### Task 3: Web — the wins record and the launch stamp

**Files:**
- Create: `packages/web/src/wins.ts` (pure, with storage passed in).
- Test: `packages/web/test/wins.test.ts`.

**Interfaces:**
- Produces:
  ```ts
  export type Story = 'first-champion' | 'road' | 'channel6' | 'vacant' | 'saturdays' | 'bids';
  export interface Win { story: Story; at: number; difficulty: string; route?: string; rulesVersion: string; also?: string[] }
  export interface PlayerRecord { schema: 1; wins: Partial<Record<Story, Win>> }
  export interface LaunchStamp { release: 'pm1'; at: number }
  export const WINS_KEY = 'payoff-wins';
  export const LAUNCH_RELEASE = 'pm1';
  export function readWins(st: Pick<Storage, 'getItem'> | null): PlayerRecord;
  export function mergeWins(a: PlayerRecord, b: PlayerRecord): PlayerRecord;
  export function grantWin(st: Pick<Storage, 'getItem' | 'setItem'> | null, win: Win): { record: PlayerRecord; granted: boolean; first?: Win };
  export function earnedFeatures(r: PlayerRecord): CareerFeature[];
  export function storyGate(r: PlayerRecord, scenarioId: string): string | null;
  export function stripStamp<T extends { stamp?: LaunchStamp }>(save: T): T;
  export function canEarn(save: { stamp?: LaunchStamp; scenario: { id: string } }, inTest: boolean): boolean;
  ```
- Behavior:
  - `readWins` returns an empty record on a missing or bad value.
  - `mergeWins` merges by story id. The earlier `at` is kept; the later win's difficulty joins `also` if new. It never drops a win.
  - `grantWin` re-reads storage, merges, writes, and returns whether this was the first grant.
  - `earnedFeatures`: `first-champion` maps to `championships`.
  - `storyGate`: `'vacant-belt'` without `first-champion` returns `'Needs a win in The First Champion'`; everything else returns null.
  - `canEarn` is true only for `stamp.release === 'pm1'`, `scenario.id === 'first-champion'` in release 1, and `!inTest`.
- Scenario ids: compare against the constants, never literals. Import `FIRST`, `VACANT` and `BIDS` from `scenarios.ts`. `canEarn` tests `scenario.id === FIRST.id`, and `storyGate` tests `scenarioId === VACANT.id`. The `Story` key `'first-champion'` is the wins record's own name, recorded as `story` in the `Win`.

- [ ] **Step 1: Write the failing tests**

- `mergeWins` keeps the first date on a second win and adds `'hard'` to `also` once.
- `mergeWins(newer, olderCopy)` never loses a win present in either.
- `grantWin` on a fake storage that already holds a win returns `granted: false` and does not change `at`.
- `grantWin` on a storage whose `setItem` throws still returns the merged record and `granted: true`, and does not throw. The caller retries on the next load (Task 6).
- `earnedFeatures({schema:1,wins:{}})` is `[]`, and with `first-champion` it is `['championships']`.
- `storyGate(empty, VACANT.id)` is the exact string. `storyGate(withFirstChampion, VACANT.id)` is null. `storyGate(empty, BIDS.id)` is null (decision 13).
- `canEarn`:
  - false without a stamp;
  - false with a stamp but `inTest`;
  - false for the Road scenario;
  - true for First Champion with a stamp.
- `stripStamp` removes `stamp` and nothing else.

- [ ] **Step 2: Run them to see them fail.** Run: `npx vitest run packages/web/test/wins.test.ts`. Expected: FAIL, the module is missing.

- [ ] **Step 3: Implement `wins.ts`.**

- [ ] **Step 4: Run them to see them pass.** Same command. Expected: PASS.

- [ ] **Step 5: Commit** `wins.ts` and its test. Message: "Wins record: merge by story, launch stamp, the Vacant Belt gate".

### Task 4: Web — Promotion Mode on New Game

**Files:**
- Modify: `packages/web/src/scenarios.ts` (`PROMOTION`, the shared draft start, `Drafted.career`, `StartOptions.career`, `SCENARIOS`).
- Modify `packages/web/src/main.ts`:
  - `goSetup` (2858);
  - `setupScreen` (3591);
  - the Storylines menu;
  - `newGame` (1926);
  - the rebuild path (1675);
  - `startOverLabel` (3017);
  - the sandbox fold/finale actions;
  - the date surfaces for Week 1.
- Test: `packages/web/test/promotion.test.ts`.
- Browser checks 299 and 300 in `packages/web/test-browser/smoke.cjs`.

**Interfaces:**
- Consumes:
  - `careerOpening`, `CAREER_LAST_TURN`, `CareerFeature` (Task 1);
  - `calendarOf`, `weekSpan(week, quietMonday)` (Task 2);
  - `readWins`, `earnedFeatures`, `storyGate` (Task 3).
- Produces in `scenarios.ts`:
  - `export const PROMOTION: ScenarioDef`, with:
    - `id: 'promotion-1952'`, `title: 'Promotion Mode'`, `badge: 'Career'`;
    - `span: 'January 1, 1952 to January 1, 1960 · 416 weeks'`;
    - `pitch: 'The full game: build a territory from 1952 to 1960.'`;
    - `goals: 'scorecard'`, `firstWeek: 1`, `lastWeek: 416`, `guide: true`, `drafts: true`.
  - `start` shares one function with `SANDBOX.start`:
    ```ts
    function draftStart(def: ScenarioDef, seed: number, c: Constants, saved: { drafted?: Drafted } | undefined, opts: StartOptions | undefined, career?: readonly CareerFeature[]): { world; scenario; drafted }
    ```
    `SANDBOX.start` calls it without `career`, so its behavior is byte-for-byte today's.
  - `PROMOTION.start` passes `saved?.drafted?.career ?? opts?.career ?? []`. A rebuild always uses the save's own features.
    - The world gets `career: careerOpening(features)`. The scenario state's `endWeek` is `CAREER_LAST_TURN`. `drafted.career = features`.
  - `horizon: (_s, now) => Math.min(yearEnd(now), 416)`.
  - `over: (_s, w) => w.status === 'folded' || !w.promotion || w.week >= 416`.
  - `judge`: like `SANDBOX.judge` for a fold. At week 416 it returns `{ finished: true, won: false, goals: [] }`, a scorecard.
- `Drafted` gains `career?: CareerFeature[]`. `StartOptions` gains `career?: readonly CareerFeature[]`.
- `SCENARIOS` lists `PROMOTION` first. `SANDBOX` stays registered so its saves load, but leaves the Storylines menu and New Game.
- `scenarioDef('sandbox-year')` still resolves.
- In `main.ts`:
  - `goSetup()` chooses `PROMOTION`.
  - `newGame` passes `career: earnedFeatures(readWins(localStorage))` when `def === PROMOTION`.
  - The rebuild path passes nothing; `drafted.career` carries it.
- Produces in a new pure module, `packages/web/src/feature-list.ts` (imported by `main.ts`): `featureRows(r: PlayerRecord, difficultyName: (d: string) => string): Array<{ ok: boolean; label: string; note: string }>`.
  - Its two rows, as spec §5.1 fixes them:
    - `{ ok: true, label: 'Television, touring stars, the December budget', note: 'open to every promotion for now' }`;
    - championships: zero-win reads `{ ok: false, label: 'Championships', note: 'Win The First Champion to bring titles to your next promotion' }`; earned reads `{ ok: true, label: 'Championships', note: \`earned ${dateLong(new Date(win.at))}, ${difficultyName}\` }`.
  - Footer line: "Wins after today apply to your next promotion."
- Week 1 date surfaces: every page call that shows a date or span for week 1 uses the world.
  - Replace `calendarWeek(x)` with `calendarOf(game!.world, x)` where a game is open.
  - `weekSpan(wk)` becomes `weekSpan(wk, calendarOf(game!.world, wk).quietMonday)`.
  - The desk's date line reads "Tuesday, January 1, 1952".
  - The month grid's leading Dec 31 cell is drawn blank for a career world.

- [ ] **Step 1: Write the failing unit tests (`promotion.test.ts`)**

- `PROMOTION.start(seed 5, C, undefined, { ...NEW_GAME, career: [] })`:
  - the world has no `promotion.title`;
  - `world.career.features` lacks `championships`;
  - `scenario.endWeek === 416`;
  - `drafted.career` deep-equals `[]`.
- With `career: ['championships']`, `drafted.career` is `['championships']` and the world still has no title.
- **Rebuild uses the save:** `PROMOTION.start(5, C, { drafted: { ...drafted, career: ['championships'] } }, { career: [] })` has `championships`.
- `SANDBOX.start(5, C, undefined, NEW_GAME)` still opens with a vacant title (regression).
- `horizon(s, 400) === 416`, `horizon(s, 10) === 52`, `over(s, worldAtWeek416) === true`.
- `featureRows(empty)[1].note` equals the zero-win string exactly. With a win, it starts `'earned '`.
- The Storylines menu entries: `SCENARIOS.filter(menuListed)` has `PROMOTION` first and no `SANDBOX`.
  - `menuListed` is a new exported predicate in `scenarios.ts`, `(d) => d !== SANDBOX`.

- [ ] **Step 2: Run them to see them fail.** Run: `npx vitest run packages/web/test/promotion.test.ts`. Expected: FAIL.

- [ ] **Step 3: Implement the scenario, the shared start and `feature-list.ts`.** Run the units again. Expected: PASS.

- [ ] **Step 4: Wire the page**

**New Game panel** (D225 layout):
- Shows Promotion Mode's span line and the feature list (`id="feature-list"`, rows `ok`/`no` with ✓/✗ glyphs plus text, never color alone).
- Buttons: **Start promotion** (`id="start-promotion"`, to the draft) and **Play a storyline first** (`id="play-storyline"`, opens the Storylines menu).

**Storylines menu:**
- Lists Promotion Mode first with its pitch, then the six storylines.
- The Vacant Belt row, while `storyGate` returns a string, is disabled (`aria-disabled="true"`) and shows that string.
- The same gate refuses Replay, "Start again with these settings" and the beta playtest launcher's Vacant Belt entries, with the same words.
- A Vacant Belt save in progress loads as today: the gate is checked only where a run is started.

**Sandbox runs:** the sandbox's fold/finale "Start a fresh draft" and "Replay" start a Promotion Mode draft (`goSetup()` with `PROMOTION`). `startOverLabel` keeps its words.

**Week 1 dates:** convert the surfaces as stated in Interfaces.

- [ ] **Step 5: Write browser checks 299 and 300**

**Check 299: New Game.**
- With an empty `payoff-wins`:
  - `#feature-list` shows "✗ Championships" and the exact zero-win note;
  - the Storylines menu shows Promotion Mode first;
  - The Vacant Belt row is disabled with "Needs a win in The First Champion".
- Set `payoff-wins` to a record holding `first-champion` and reload:
  - the row reads "✓ Championships · earned …";
  - The Vacant Belt is enabled.
- A Vacant Belt save placed in the autosave still loads to its desk with the empty record.

**Check 300: Week 1.**
- Start promotion with Booker's picks and reach the Week 1 desk. The desk date reads "Tuesday, January 1, 1952".
- `document.body.innerText` contains no "Dec 31" and no "1951", on:
  - the desk;
  - the calendar dialog;
  - the Week 1 forecast;
  - after Run, on the results, Books and Inbox.
- Week 1's results list 4 loop nights, Tuesday to Friday.

- [ ] **Step 6: Build and run the checks**

Run: `cd packages/web && npx tsx build.ts`, then `bash $S/runchecks.sh <webdir> <smoke.cjs> "299,300" <log>`.
Expected: `299 ok`, `300 ok`.

- [ ] **Step 7: Run the units, types and era words; commit**

Run: `npx vitest run packages/web/test && npx tsc --noEmit -p packages/web`. Expected: PASS, 0 errors.

Commit `scenarios.ts`, `feature-list.ts`, `main.ts`, `promotion.test.ts` and `smoke.cjs`. Message: "Promotion Mode on New Game: draft to Tuesday, January 1, 1952; feature list; Vacant Belt gate".

### Task 5: Web — each promotion's own autosave

**Files:**
- Modify: `packages/web/src/slots.ts`.
- Modify `packages/web/src/main.ts`:
  - `save()` (1526);
  - `continueAuto` (2984);
  - `oldAutosave` (3028);
  - `newGame`;
  - the Load Game screen;
  - the two-tab guard and revision check;
  - delete.
- Create: `packages/web/test-browser/measure-promotion.cjs` (a one-off measurement, not in the suite).
- Test: `packages/web/test/promo-slots.test.ts`. Browser check 301.

**Interfaces:**
- Produces in `slots.ts`:
  ```ts
  export const PROMO_PREFIX = 'payoff-promo-';
  export const LAST_KEY = 'payoff-last';
  export const RETURN_KEY = 'payoff-return';
  export interface PromoMeta { id: string; name: string; year: number; week: number; savedAt: number; scenarioId: string }
  export function usePromotion(id: string): void;          // autoKey = PROMO_PREFIX + id
  export function useStory(): void;                         // autoKey = AUTO_KEY
  export function listPromotions(): PromoMeta[];            // newest first, from each key's description line
  export function readPromotion(id: string): string | null; // the save text, without its description line
  export function writePromotion(meta: PromoMeta, data: string): boolean; // description line + data in one key; never evicted
  export function deletePromotion(id: string): void;
  export function setLast(key: string): void; export function lastKey(): string | null;
  export interface ReturnPoint { id: string; name: string; week: number }
  export function setReturn(p: ReturnPoint): void; export function readReturn(): ReturnPoint | null; export function clearReturn(): void;
  export function roomFor(chars: number): boolean;          // probe write of `chars` to 'payoff-room-probe', removed after
  export function migrateSandboxAutosave(now: number): string | null; // moves a sandbox-year AUTO_KEY save to a promotion key; returns its id
  export const newPromotionId = (): string => `p-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`;
  ```
- Behavior:
  - `readAuto`/`writeAuto` read and write the description-line format when `autoKey` starts with `PROMO_PREFIX`.
  - `inTest()` becomes `autoKey.startsWith(TEST_PREFIX)`.
  - `evictOldestBackup` never touches a `PROMO_PREFIX` key, `WINS_KEY`, `LAST_KEY` or `RETURN_KEY`.
- `Save` (in `save.ts`) gains:
  ```ts
  promo?: { id: string; begun: number; letter?: 'new' | 'filed'; proposal?: 'later' };
  stamp?: LaunchStamp;
  award?: 'pending' | 'granted';
  ```
  - `checkSave` accepts these shapes and drops malformed ones.
- `newGame` for `PROMOTION` makes a new id, calls `usePromotion(id)` and writes `g.promo = { id, begun: Date.now() }`. It never backs up or overwrites another key.
- `setLast(autosaveKey())` runs on every successful save.
- Continue resumes `lastKey()`.
- Load Game lists promotions first, each `"<name> · <year> · Week N"` plus "begun <date>". Then the story autosave, named slots and backups (D229's layout).
- Deleting a promotion asks twice, as Discard does.

- [ ] **Step 1: Write the failing unit tests (`promo-slots.test.ts`, using jsdom `localStorage`)**

- `writePromotion` then `listPromotions` returns the meta. `readPromotion` returns the data without the description line.
- Filling storage until `setItem` throws, then `backUp` of a story save, evicts backups but never a promotion key.
- `migrateSandboxAutosave`:
  - an `AUTO_KEY` holding a save with `scenario.id === 'sandbox-year'` moves to a promotion key (meta `scenarioId: 'sandbox-year'`); `AUTO_KEY` is then empty and `lastKey()` names the new key;
  - a Road save in `AUTO_KEY` is left alone and returns null;
  - a failed write leaves `AUTO_KEY` untouched and returns null.
- `roomFor(10)` is true on an empty store and false after storage is filled; the probe key is gone either way.
- `useStory()` after `usePromotion('x')` restores `AUTO_KEY`. In a test position, `inTest()` is true and in a promotion it is false.

- [ ] **Step 2: Run them to see them fail.** Run: `npx vitest run packages/web/test/promo-slots.test.ts`. Expected: FAIL.

- [ ] **Step 3: Implement `slots.ts` and wire `main.ts` as in Interfaces.** Call `migrateSandboxAutosave` once at boot, before the title screen reads Continue. Run the units. Expected: PASS.

- [ ] **Step 4: Measure an eight-year save**

`measure-promotion.cjs` drives the built page:
- New Game → Start promotion → Booker's picks.
- Then, year by year, Play ahead to each year's end, through the review, to Week 415.
- At each year end, log `localStorage.getItem(PROMO_PREFIX+id).length`.
- At Week 415, write the save to `packages/web/test-browser/fixtures/promo-w415.json` (Task 9 uses it).

Run: `node packages/web/test-browser/measure-promotion.cjs packages/web/dist/payoff.html` (background; it takes minutes).
Expected: eight sizes printed and the fixture written.

Set `PROMO_ROOM = 2 × (the Week 415 size)` in `slots.ts`, rounded up to the next 100,000 characters. That is room for the autosave and one backup.

Decision rule:
- **Week 415 size ≤ 1,500,000 characters:** no compaction, and promotions keep today's three rolling backups.
- **Over 1,500,000:** promotion autosaves keep one rolling backup (`BACKUPS_PROMO = 1`), and the ledger gets a `Ruling:` line with the measured sizes. Page-side compaction of old weeks becomes a BACKLOG 98 follow-up, not this release.

Record the sizes in the D236 entry (Task 10).

- [ ] **Step 5: Add the room checks**

- **Start promotion:** when `!roomFor(PROMO_ROOM)`, stay on New Game. Show "There isn't room in this browser for a new promotion." with Export (the current game) and Load Game (to delete a promotion or named save, asked twice). Nothing is deleted automatically.
- The same check and message guard the detour (Task 7).

- [ ] **Step 6: Write browser check 301 (saves)**

- Place a sandbox autosave (an existing sandbox fixture in `AUTO_KEY`) and boot:
  - Load Game lists it under promotions;
  - Continue opens it on its own rules, with its vacant belt as before.
- Start a promotion: the sandbox key is untouched and its backups unchanged.
- Start a second promotion: Load Game lists both. Continue opens the last played.
- A second tab on the same promotion that tries to save gets the existing other-tab refusal.
- Fill storage, then press Start promotion: the room message shows, and no key was removed.

- [ ] **Step 7: Build, run check 301, run the units and types, commit**

Run: `bash $S/runchecks.sh <webdir> <smoke.cjs> "301" <log>`. Expected: `301 ok`.

Commit `slots.ts`, `save.ts`, `main.ts`, `promo-slots.test.ts`, `measure-promotion.cjs`, the fixture and `smoke.cjs`. Message: "Each promotion keeps its own autosave; sandbox saves move beside them; room check".

### Task 6: Web — the award and the verdict band

**Files:**
- Modify: `packages/web/src/main.ts`:
  - `newGame` (stamp);
  - the commit path at 2620–2622;
  - load;
  - import;
  - the finale/end screen.
- Modify: `packages/web/src/save.ts` (`checkSave` for `stamp` and `award`).
- Create: `packages/web/src/verdict-band.ts` (pure copy).
- Test: `packages/web/test/award.test.ts`. Browser check 302.

**Interfaces:**
- Consumes: `grantWin`, `canEarn`, `stripStamp`, `readWins`, `WINS_KEY` (Task 3), and `readReturn` (Task 5).
- Produces:
  ```ts
  export function claimPending(g: Pick<Save, 'award' | 'verdict' | 'stamp' | 'scenario' | 'difficulty' | 'run'>, inTest: boolean): Win | null;
  ```
  - Returns the `Win` to grant when `g.award === 'pending' && g.verdict?.finished && g.verdict.won && canEarn(g, inTest)`.
  - `route` is `g.run?.origin`. `rulesVersion` is `ENGINE_VERSION`. `difficulty` is `g.difficulty ?? 'normal'`.
- Produces in `verdict-band.ts`:
  ```ts
  export function verdictBand(o: { won: boolean; first?: Win; earnedNow: boolean; returnTo?: ReturnPoint; storyLabel: string }): { lines: string[]; actions: Array<{ id: string; label: string }> }
  ```
- Copy (spec §5.5):
  - **Win, first time:** lines `['Championships earned for new promotions. The Vacant Belt is now playable.', '<difficulty> · <date>']`.
  - **Win, already earned:** `['Already earned · <first date>']`.
  - **Win actions:** `return` "Return to <name>" (only with `returnTo`), `new-promotion` "Start a new promotion", `vacant` "Play The Vacant Belt".
  - **Loss or fold:** `['Championships still need a win.']`. Actions: `retry` "Try again", and `return` "Return to <name>" with `returnTo`.
- Where it is used:
  - **Stamp:** `newGame` sets `g.stamp = { release: 'pm1', at: Date.now() }` for every new run except a test position. That covers New Game, the detour, Try again, Replay and Start again. A rebuild copies the old save's stamp.
  - **Award:** at the winning commit, after `g.verdict = …`, when `canEarn(g, inTest())`:
    1. set `g.award = 'pending'`;
    2. `save()`;
    3. `grantWin(localStorage, claimPending(g)!)`;
    4. set `g.award = 'granted'`;
    5. `save()` again.
    `grantWin` runs even if the first `save()` failed.
  - **On load:** if `claimPending(g, inTest())` is non-null, grant it and mark the save `granted`.
  - **Import:** passes the save through `stripStamp` and drops `award`.
  - **Export:** gains "Export progress", which downloads `payoff-wins` as `payoff-progress.json`. **Import** accepts that file and merges it with `mergeWins`.

- [ ] **Step 1: Write the failing tests (`award.test.ts`)**

`claimPending` returns null for each of these:
- a lost verdict;
- `finished: false`;
- no stamp;
- a Road scenario;
- `award: 'granted'`;
- `inTest`.

It returns a `Win` with `story 'first-champion'` for a stamped, pending, won First Champion save.

`verdictBand` gives the exact §5.5 lines and action ids for each of these:
- win first;
- win again;
- loss with a return point;
- loss without one.

Import path: `stripStamp(JSON.parse(wonStampedSave))` then `claimPending` returns null.

- [ ] **Step 2: Run them to see them fail.** Run: `npx vitest run packages/web/test/award.test.ts`. Expected: FAIL.

- [ ] **Step 3: Implement `claimPending` (in `wins.ts`, beside `canEarn`) and `verdict-band.ts`, then wire `main.ts`.** Run the units. Expected: PASS.

- [ ] **Step 4: Write browser check 302 (the award)**

Find a First Champion seed and difficulty that Play ahead wins with the booker, using `sim champion` or a quick loop of the scenario start with `DEFAULT_HOOKS`. Record it in the check's comment.

- Start it from the Storylines menu and Play ahead to the end:
  - the band reads "Championships earned for new promotions. The Vacant Belt is now playable.";
  - `payoff-wins` holds one `first-champion`.
- Reload on the finale: still one win, same `at`.
- Try again on a seed that loses:
  - the band reads "Championships still need a win.";
  - the record is unchanged.
- Import the won save's export: Load Game plays it, and the record is unchanged.
- Export progress and re-import it: still one win.

- [ ] **Step 5: Build, run check 302 with the units and types, commit**

Run: `bash $S/runchecks.sh <webdir> <smoke.cjs> "302" <log>`. Expected: `302 ok`.

Commit `main.ts`, `save.ts`, `wins.ts`, `verdict-band.ts`, `award.test.ts` and `smoke.cjs`. Message: "The First Champion's win earns championships once; band on the finale; Export progress".

### Task 7: Web — the belt letter, the detour and the return

**Files:**
- Modify: `packages/web/src/desk-letters.ts`.
- Modify `packages/web/src/main.ts`:
  - `deskLettersNow` (7535);
  - Office → Letters / Inbox;
  - `playAhead` summary (2246);
  - the story header;
  - load;
  - the detour flow.
- Create: `packages/web/src/detour.ts` (pure decisions).
- Test: `packages/web/test/detour.test.ts`, plus cases in `desk-letters.test.ts`. Browser checks 303 and 304.

**Interfaces:**
- Consumes: `PlayerRecord`/`readWins` (Task 3); `usePromotion`, `useStory`, `setReturn`, `readReturn`, `clearReturn`, `roomFor`, `PROMO_ROOM` (Task 5); `world.career.window` (Task 1).
- Produces in `desk-letters.ts`: `LetterKind` gains `'belt'`. `beltLetter(o: { week: number; window: StoryWindow; earned: boolean; filed: boolean }): DeskLetter | null`.
  - Non-null from `week >= window.introduction` for a world whose `career.features` lacks `championships`.
  - Its words are fixed by the spec.
  - Heading: "A belt for Harbor City?"
  - Body: "Stan has sketched a championship. Win The First Champion to bring titles into your next promotion. This promotion stays exactly as it is."
  - Actions: `play` "Play The First Champion · 12 weeks" and `carry` "Carry on".
  - When `earned` the body is "Earned for your next promotion" and the actions are `again` "Play it again" and `new-promotion` "Start a new promotion".
  - "Harbor City" is the promotion's town name from `world.promotion.profile`. Use the profile's town field, not a literal.
- Produces in `detour.ts`:
  ```ts
  export type DetourStep = { kind: 'no-room' } | { kind: 'story-in-progress'; name: string; week: number } | { kind: 'go' };
  export function detourStep(o: { room: boolean; storyAuto: { scenarioId: string; finished: boolean; name: string; week: number } | null }): DetourStep;
  export function detourConfirm(week: number): string;
  ```
  - `detourConfirm(N)` returns "Your promotion is saved at Week N. A win earns championships for your next promotion; this one stays as it is."
- The detour (spec §5.4), from the letter, the filed letter or the Storylines menu while a promotion is open:
  1. `save()` the promotion, then read it back with `readPromotion(id)` and compare the text. On a mismatch or a failure, stay at the desk with the Task 5 room message.
  2. `setReturn({ id, name, week })`.
  3. If the story autosave holds an unfinished storyline, offer **Resume it** (load it and do not start the new story) or **Save it as…** (Save As into a named slot, then continue). Nothing is replaced silently.
  4. `useStory()` and `newGame` for The First Champion.
  5. The story's header shows `id="back-to-promotion"`, "Back to <name> · Week N", while `readReturn()` is set.
- **Return** (from the band, the header link or Continue's return point):
  - `usePromotion(id)`, then load that key exactly as Continue does;
  - `clearReturn()`;
  - the belt letter re-renders from `readWins`.
- **Carry on** sets `g.promo.letter = 'filed'` and costs nothing; this is page state only.
  - The filed letter sits in Office → Letters with the same buttons for the rest of the promotion.
  - Play ahead never stops for it. Its summary lists "Stan's belt letter: filed" with a link that opens it.

- [ ] **Step 1: Write the failing tests**

`desk-letters.test.ts`:
- `beltLetter({ week: 2, window: FIRST_CHAMPION_WINDOW, earned: false, filed: false })` has the exact heading, body and action labels.
- At week 1 it is null. With `earned: true` the body is "Earned for your next promotion".
- No copy contains "his", "her", "him" or "himself".

`detour.test.ts`:
- `detourStep({ room: false, storyAuto: null })` is `no-room`.
- An unfinished storyline gives `story-in-progress` with its name and week.
- A finished one, or none, gives `go`.
- `detourConfirm(2)` is the exact sentence.

- [ ] **Step 2: Run them to see them fail.** Run: `npx vitest run packages/web/test/detour.test.ts packages/web/test/desk-letters.test.ts`. Expected: FAIL.

- [ ] **Step 3: Implement `beltLetter`, `detour.ts` and the page flow.** Run the units. Expected: PASS.

- [ ] **Step 4: Write browser checks 303 and 304**

**Check 303: the letter.**
- On a zero-win promotion, commit Week 1. Week 2's desk shows the letter with both buttons.
- Carry on: the letter is filed under Office → Letters with its buttons, and cash and the Office proposal are unchanged from before.
- Play ahead 6 weeks: it never stops for the letter, and its summary has "Stan's belt letter: filed" whose link opens it.

**Check 304: acceptance 1, the unchanged return.**
1. On a zero-win promotion at Week 2, book half the loop card with one manual finish.
2. Export a control copy.
3. Press Play The First Champion: the confirm line is the exact `detourConfirm` sentence.
4. Reload the page mid-detour, after the save and before the story starts. Continue still offers the promotion, and Back works.
5. Start the story again, lose it (a losing seed from check 302), then Try again and win it (the winning seed). One `first-champion` win is recorded.
6. Return: the same week, the same half-card with its manual finish, the same cash. The letter now reads "Earned for your next promotion".
7. Commit the same choices in the returned save and in an import of the control copy. The two worlds' `JSON.stringify` match, and their events match.

- [ ] **Step 5: Build, run checks 303 and 304 with the units and types, commit**

Run: `bash $S/runchecks.sh <webdir> <smoke.cjs> "303,304" <log>`. Expected: `303 ok`, `304 ok`.

Commit `desk-letters.ts`, `detour.ts`, `main.ts`, both tests and `smoke.cjs`. Message: "The belt letter and the detour to The First Champion, with a protected return".

### Task 8: Web — Stan's belt proposal in an earned promotion

**Files:**
- Modify `packages/web/src/main.ts`:
  - `commissionDue` (206);
  - the owner-decision proposal at 416;
  - `officeReason` (3805);
  - `commissionSection` (10473);
  - the priority list (9671–9677);
  - Play ahead stops (2318);
  - the Week 4 bill line.
- Create: `packages/web/src/belt-proposal.ts` (pure).
- Test: `packages/web/test/belt-proposal.test.ts`. Browser check 305.

**Interfaces:**
- Consumes: `careerAllows`, `earliestCrowning`, `FIRST_CHAMPION_WINDOW` (Task 1), and `g.promo.proposal` (Task 5).
- Produces in `belt-proposal.ts`:
  ```ts
  export function proposalDue(o: { career?: CareerOpening; hasTitle: boolean; week: number /* the week being played */; later?: boolean; isBigShowWeek: boolean }): 'full' | 'quiet' | null;
  export function crowningChoices(week: number, last: number): number[]; // big-show weeks from earliestCrowning(week) to last, at most 8
  export const SUGGESTED_CROWNING = 8;
  ```
  - `proposalDue` returns `'full'` at `week === window.introduction` for an earned world with no title.
  - It returns `'quiet'` at each later big-show week while `later` is set and there is no title.
  - Otherwise it returns null, and always null for a world without `championships`.
- `commissionDue(world)` becomes `champRun() ? <today's rule> : proposalDue(...) !== null`. Everything that reads it follows.
  - That covers the proposal merged into the Office, the priority line, the Play ahead stop and `officeReason`.
- `commissionSection`, in a career:
  - offers `crowningChoices(now, 416)`;
  - preselects `SUGGESTED_CROWNING` when it is in the list, else the first choice;
  - keeps the belt-name select as is.
- **Not yet** (`id="commission-later"`) sets `g.promo.proposal = 'later'`. The proposal is filed under Office → Letters with the same panel and returns in its quiet form at each later monthly Saturday's office.
- **Delegate and Play ahead:** the proposal stops Play ahead at Week 2 with "Stopped at Week 2: Stan proposes a championship." Delegating the Office at Week 2 accepts the office's proposal (name and Week 8), as First Champion's announcement does (Version 229 behavior).
- **The crowning week:** Play ahead stops for it, as First Champion's does. The crowning runs through the existing shortlist and `crowningBooking`. Week 4's Saturday bill carries the coming crowning line that the standalone's bill uses.

- [ ] **Step 1: Write the failing tests**

`proposalDue`:
- an earned career with no title at week 2 → `'full'`;
- week 3 → null;
- week 4 with `later` → `'quiet'`;
- week 4 without `later` → null;
- a zero-win career at week 2 → null;
- no career → null;
- with a title → null.

`crowningChoices(2, 416)` starts `[8, 12, …]` and has length 8. `crowningChoices(410, 416)` is `[]` (no big show far enough ahead).

- [ ] **Step 2: Run them to see them fail.** Run: `npx vitest run packages/web/test/belt-proposal.test.ts`. Expected: FAIL.

- [ ] **Step 3: Implement and wire.** Run the units. Expected: PASS.

- [ ] **Step 4: Write browser check 305 (the earned promotion)**

Set `payoff-wins` with `first-champion` and start a promotion.
- **Week 1:** no title anywhere: no `#commission`, no belt on the wall, no title on the cards.
- **Week 2's Office:**
  - the panel shows "Heavyweight Championship" and Week 8 preselected;
  - Week 4 is not offered.
- **Accept:**
  - the belt exists, vacant;
  - Week 4's bill carries the crowning line;
  - the booker puts no belt on the line before Week 8.
- **Play ahead** stops at Week 8.
- **The crowning:** take the shortlist's pair and Run. The result names a champion, since the bout is booked decisive.
- **A second promotion where the player picks Not yet at Week 2:**
  - no belt is created;
  - Week 4's Office shows the quiet proposal;
  - Office → Letters holds it.

- [ ] **Step 5: Build, run check 305 plus the First Champion regressions, units and types, commit**

Run: `bash $S/runchecks.sh <webdir> <smoke.cjs> "305,296" <log>`. Expected: `305 ok`, `296 ok`.

Commit `belt-proposal.ts`, `main.ts`, `belt-proposal.test.ts` and `smoke.cjs`. Message: "An earned promotion's belt: Stan's Week 2 proposal, Not yet, the crowning".

### Task 9: Web — the close on January 1, 1960

**Files:**
- Modify: `packages/web/src/main.ts` (`endScreen`, the review flow after week 416, the fold copy for `PROMOTION`).
- Create: `packages/web/src/career-close.ts` (pure lines).
- Test: `packages/web/test/career-close.test.ts`. Browser check 306.

**Interfaces:**
- Consumes:
  - `PROMOTION.over`/`judge` (Task 4);
  - `g.reviews: YearReview[]` (existing);
  - `readWins` and `g.promo.begun` (Tasks 3 and 5).
- Produces:
  ```ts
  export function closeLines(o: { name: string; reviews: readonly YearReview[]; folded?: { week: number } ; winsSince: readonly Win[] }): { title: string; dateLine: string; years: string[]; earned: string[] }
  ```
- Behavior:
  - **Finished:** `title` is the promotion's name and `dateLine` is "January 1, 1960".
  - **Folded:** `title` is "<Name> closed its doors in <Month YYYY>", with the month taken from the fold week's civil date.
  - `years`: one line per closed year, from 1952 on: "<YYYY> · cash <$> · the Classic: <main event> · <gate> · champion <name | none>".
  - `earned`: one line per win dated after `begun`.
- Copy is in civil years. Minus signs are U+2212.
- The end screen for `PROMOTION`, once the 1959 review has been read, shows `closeLines` plus three buttons:
  - **Browse the archive** (`id="close-archive"`, the existing post-finale browse);
  - **Export career** (`id="close-export"`, the existing export of this save);
  - **Start a new promotion** (`id="close-new"`, `goSetup()`).
- No Week 417: Play ahead's horizon and `over` already stop at 416.
- A fold uses the same screen with the fold title.
- A promotion's close never calls `grantWin`; `canEarn` is false for `PROMOTION`.

- [ ] **Step 1: Write the failing tests**

- `closeLines` with 8 reviews gives 8 year lines, starting "1952 ·", and `dateLine` "January 1, 1960".
- With `folded: { week: 70 }` the title is "<Name> closed its doors in <the civil month of week 70>".
- `winsSince` empty gives `earned` `[]`.
- No line contains "his", "her" or "him".

- [ ] **Step 2: Run them to see them fail.** Run: `npx vitest run packages/web/test/career-close.test.ts`. Expected: FAIL.

- [ ] **Step 3: Implement and wire.** Run the units. Expected: PASS.

- [ ] **Step 4: Write browser check 306 (the close)**

Import `fixtures/promo-w415.json` (from Task 5) and Run Week 416.
- The 1959 review shows once. Continue leads to the final screen with "January 1, 1960", eight year lines and the three buttons.
- No control offers Week 417, and Play ahead is absent.
- Reload: the same final screen, and the review is not shown again.
- Then fold a promotion (an early promotion with cash forced low, the way existing fold checks do; grep `smoke.cjs` for `folded`). The fold title shows with the same three buttons.

- [ ] **Step 5: Build, run check 306 with the units and types, commit**

Run: `bash $S/runchecks.sh <webdir> <smoke.cjs> "306" <log>`. Expected: `306 ok`.

Commit `career-close.ts`, `main.ts`, the test and `smoke.cjs`. Message: "Promotion Mode closes on January 1, 1960 after the 1959 review".

### Task 10: Acceptance, docs and the suite

**Files:**
- Modify: `packages/web/test-browser/smoke.cjs` (checks 307 and 308).
- Modify: `docs/DECISIONS.md` (D236; I363 for anything fixed while building).
- Modify: `docs/BACKLOG.md` (98).
- Modify: the shard lists in `$S/shardlists.txt` (scratch, not committed).

**Interfaces:** consumes everything above; produces no new code names.

- [ ] **Step 1: Write browser check 307 (acceptance 3, a zero-win delegated year)**

On two territories (seeds from New Game's Random territory), start zero-win promotions and Play ahead with the booker and a delegated Office to Week 52.
- At each stop, and on the review, the Books (every tab), the Courier and the cards: visible text matches `/champion|title match|the belt/i` only inside the belt letter and Office → Letters.
- The letter is filed once, and the Play ahead summary links it.

- [ ] **Step 2: Write browser check 308 (acceptance 11, phones and keyboard)**

At 320 × 640:
- the feature list, the letter's two buttons, the verdict band's buttons and the Back link fit with no horizontal scroll (`scrollWidth <= clientWidth`);
- each is reachable by Tab and fires on Enter;
- the ✓/✗ rows carry a text glyph, not color alone.

- [ ] **Step 3: Run checks 307 and 308.** Run: `bash $S/runchecks.sh <webdir> <smoke.cjs> "307,308" <log>`. Expected: both `ok`.

- [ ] **Step 4: Write the docs**

**D236, Promotion Mode release 1:**
- the owner's thirteen decisions by reference to the spec;
- the `CareerOpening` field and why it is not named `Opening`;
- the Week 1 Monday rule;
- the keys;
- the measured save sizes and the backup rule (Task 5 Step 4);
- the crowning ruling (acceptance item 2's draw clause superseded by §5.7);
- every `Ruling:` line from the ledger.

**BACKLOG 98:** status "release 1 built (Version 230)", with the open list: the other five stories, the planner, the final Courier, the eight-year ledger, and compaction if Task 5 ruled it needed.

- [ ] **Step 5: Run the full verification**

- `npx vitest run packages/engine/test packages/web/test` → PASS (count recorded).
- `npx tsc --noEmit -p packages/engine && npx tsc --noEmit -p packages/web` → 0 errors.
- `pnpm -s check` → 0.
- Build, then run the full browser suite in three shards with checks 299–308 added to `$S/shardlists.txt`. Expected: every check ok. Check 221 runs as "44,221".

- [ ] **Step 6: Commit the docs and the checks**

```bash
git add packages/web/test-browser/smoke.cjs docs/DECISIONS.md docs/BACKLOG.md
git commit -m "Promotion Mode release 1: acceptance checks, D236, BACKLOG 98"
```

---

## Self-review notes (for the executor)

**Spec coverage:**

| Spec section | Task |
|---|---|
| §5.1 | 4 |
| §5.2, §6.3 | 2, 4 |
| §5.3 | 7 |
| §5.4 | 7 (room check from 5) |
| §5.5 | 6 |
| §5.6 | 7 |
| §5.7 | 8 (engine lock 1) |
| §5.8 | 9 |
| §5.9, §8 | 5, plus Export progress in 6 |
| §6.1, §6.2, §6.4 | 1 |
| §7 | 3, 6 |
| §7.4 | 3, 4 |

Acceptance 1–11 map to checks:

| Item | Check |
|---|---|
| 1 | 304 |
| 2 | 305 |
| 3 | 307 |
| 4 | Task 4's rebuild unit plus check 302's import |
| 5 | 302 plus `award.test.ts` |
| 6 | 299 |
| 7 | 300 and 306 |
| 8 | 301 and 304 |
| 9 | the digests (Task 1) plus the existing suite |
| 10 | 299 and 301 |
| 11 | 308 |

**Names used across tasks:**
- `CareerOpening`, `careerOpening`, `careerAllows`, `earliestCrowning`, `FIRST_CHAMPION_WINDOW`
- `quietMonday`
- `PlayerRecord`, `grantWin`, `canEarn`, `claimPending`, `stripStamp`, `storyGate`, `earnedFeatures`
- `PROMOTION`, `menuListed`, `featureRows`
- `usePromotion`, `useStory`, `PROMO_ROOM`, `readReturn`, `setReturn`, `clearReturn`
- `beltLetter`, `detourStep`, `detourConfirm`
- `proposalDue`, `crowningChoices`
- `closeLines`

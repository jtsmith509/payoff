# A living market and names that draw Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** In new careers the free agent list never dries up, everyone on it has a reason and a limited stay, and a bigger name sells more tickets.

**Architecture:**
- A pure module, `sim/market.ts`, holds the outside cast and works out each week: whose deals end, who joins the list, who signs elsewhere, and what stretch the market is in. The tick calls it once, before the owner's step.
- Each person outside is a whole record in `world.outside`, apart from `world.wrestlers`, until they're on the list. Nothing that loops over wrestlers changes.
- A face becomes part of a wrestler's record, chosen by the engine from a small table, so the market can keep two people with one face apart.
- `CareerOpening` carries two flags, `market: 'living-v1'` and `draw: 'names-v1'`. Missing means today's rules.
- The page's words live in one new file, `free-agents.ts`.

**Tech Stack:** TypeScript monorepo (pnpm), vitest, `packages/web/test-browser/smoke.cjs` for browser checks, harnesses run with `pnpm exec tsx`.

**Spec:** `docs/superpowers/specs/2026-12-23-talent-market-design.md`, Release 1 only (approved 2026-12-23).

**Numbers:** Version 295, I428, browser checks 970–979. Release 2, the share of the gate, is Version 296 with its own plan. Ship only after the owner's go-ahead.

**Order:** Tasks 1–6 touch the engine and the harness. Tasks 7–9 touch the page, so start the branch from the newest Build job, `queue/q22-level-names`, which holds every finished page change. The levels are called Jobber, Veteran and Champion there. In code they're still `easy`, `normal` and `hard`. Towns with tastes (Version 285) isn't in that branch and adds its own flag to `createDraftWorld`, `rulesOf` and the save checks. Whichever lands second merges the two.

## Global Constraints

- New Promotion Mode careers only. A world without the two flags must give the same `worldHash`, tick for tick. Never work a flag out from the installed version.
- "The draft, matches and tickets must draw exactly as they do now." The market draws only from its own keyed streams: `seedKeyedStream(seed, 'market', …)`, one key for each person and week. Signing one person must not change what happens to another. Don't add to `STREAM_NAMES`: that would change every world's hash.
- "Names in the cast count as taken for everyone made later."
- An ordinary career's cast is all men. The only outside offices are the four in `world.contacts`. An office never closes.
- "You aren't told how long a stretch will last, at any level."
- "The same face on two people in your territory at once" is a failure.
- The computer's office keeps today's rules.
- `World.market` already means the outside town, so the new part is `World.outside`.
- New numbers go in one `LIVING` table in `sim/market.ts`, not in the constants package.
- **Limits, on 40 worlds for two years.** If one can't be met, stop and take the numbers to the owner.
  - After week 17 the list has 8 to 14 people in the middle week and is empty in fewer than 1% of weeks.
  - In at least 75% of weeks the best free agent has 375 Star Power or more.
  - Over eight years (20 worlds), the middle week of every year has 8 or more, and the best names are no bigger in year eight than in year two.
  - 200 more Star Power for the whole roster raises the gate by 8% to 14%.
  - The top draw after two years is at least 40 Star Power higher than today's in the same worlds.
  - First-year profit in the middle world is within 15% of today's, and no more promotions go broke in year one.
- Budgets: the page stays under 3 MiB. A save grows by no more than 130 KB. A week takes no more than 10% longer to run. Making the cast adds no more than 0.4 seconds to a new career on the build machine.
- House style for copy: short plain sentences, no em dashes, no AI-sounding words. Pronouns come from `pronouns()`.
- No model IDs anywhere. Stage named files only. `zz-*` files are never committed.

## Review Focus

1. **A signing picked in one week and played in a later one.** If they've signed elsewhere since, the week still runs and the page says who signed them. Check 971.
2. **Releasing someone, then signing them again.** Their contract number carries on, their friendships and grudges come back, and they're on the roster once. Tests in Task 5.
3. **Old results and records that name someone who has since left the business.** The name and the face still show. Check 972.
4. **An empty list and a short roster at the same time.** The computer's office signs nobody, a legal card still runs, and the list says who signed last. Tests in Task 5, check 974.
5. **Reloading in the middle of a week, or rebuilding a save from its decisions.** The same list, faces and stretch. Check 976.

---

### Task 1: Names draw

**Files:**
- Modify: `packages/engine/src/econ/draw.ts`, `econ/attendance-model.ts`, `ai/draw-forecast.ts`, `ai/view.ts` (`BookerView`), `sim/hooks.ts` (`FrozenWeek`), `sim/presence.ts` (`bookingAppeal`), `sim/tick.ts` (freeze it beside `nightRules`), `model/world.ts` (`CareerOpening`)
- Test: `packages/engine/test/draw-names.test.ts`

**Interfaces — Produces:**

```ts
export type DrawRule = 'names-v1';
export const NAMES = { SCALE: 2.7, FLAT: 0.25, REF: 420 } as const;
export function starDraw(a: number, b: number, rule?: DrawRule): number;  // MatchAppealInput gains draw?: DrawRule
// CareerOpening gains: readonly draw?: 'names-v1'; readonly market?: 'living-v1'
// FrozenWeek.draw? and BookerView.draw?: DrawRule
```

`names-v1` is `2.7 × (0.25 + 0.75 × (A + B) / 840)`. Without the rule it's today's `1 + 0.15 × (ln(1 + A) + ln(1 + B))`.

- [ ] **Step 1: Write the failing tests:**

```ts
it('matches today’s pull near 450, gives less below it and more to bigger names', () => {
  expect(starDraw(400, 400)).toBeCloseTo(2.7982, 4);
  expect(starDraw(400, 400, 'names-v1')).toBeCloseTo(2.603572, 4);
  expect(starDraw(430, 430, 'names-v1')).toBeLessThan(starDraw(430, 430));
  expect(starDraw(460, 460, 'names-v1')).toBeGreaterThan(starDraw(460, 460));
  expect(starDraw(700, 700, 'names-v1') / starDraw(700, 700)).toBeCloseTo(1.365589, 3);
  expect(starDraw(200, 200, 'names-v1') / starDraw(200, 200)).toBeCloseTo(0.632687, 3);
});
it('the tickets and the booker\'s forecast rise together', …); // one career with the rule: raise both main eventers by 200 Star Power. attendanceModel's expected draw and cardDrawEstimate rise by the same share, within 1%.
it('a world without the rule sells what it sold', …);         // worldHash after 12 weeks equals the value recorded from this commit's parent
```

- [ ] **Step 2: Run** `pnpm exec vitest run packages/engine/test/draw-names.test.ts`. Expected: FAIL, `starDraw` isn't exported.
- [ ] **Step 3: Implement.** `grep -rn "matchAppeal(" packages/*/src` must show every caller passing the rule: the ticket sale, the booker's forecast and `bookingAppeal`. Add the formula to the draw's registry entry and run `pnpm gen:docs`.
- [ ] **Step 4: Run** the new file and `packages/engine/test`. Expected: PASS. **Commit** as `Let names sell tickets in new careers (I428)`.

### Task 2: A face each

**Files:**
- Create: `packages/engine/src/gen/faces.ts`, `packages/engine/test/faces.test.ts`
- Modify: `model/types.ts` (`WrestlerState.face?`), `gen/draft.ts` (`createDraftWorld`), `index.ts`, `packages/web/src/portraits.ts` (`buildOf` moves to the engine and is re-exported)
- Test: `packages/web/test/portraits.test.ts`

**Interfaces — Produces:**

```ts
export interface FaceRow { readonly key: string; readonly division: Division; readonly build: FaceBuild; readonly age: 'u30' | '30s' | '37p' | 'any'; readonly masked: boolean }
export const FACES: readonly FaceRow[];               // the 78 pool rows of packages/web/art/portraits/manifest.json, in its order
export type FacePerson = { readonly character: Character; readonly ringName: string };
export type Worn = ReadonlyMap<string, 'around' | 'finished'>; // each key used before: by someone still in the business, or only by people who are out of it
export function faceFor(seed: number, p: FacePerson, wearing: ReadonlySet<string>, worn: Worn): string | null;
export function draftFaces(pool: DraftPool): Readonly<Record<string, string | null>>;
```

How `faceFor` chooses:
- The division and the mask must match. A key in `wearing` is never given.
- Then the best of these, in order: the same build; the same age band, then the next one; never worn, then `finished`, then `around`. A seeded draw keyed by the person settles a tie.
- `null` means nothing is free. The page then uses the drawn face.

- [ ] **Step 1: Write the failing tests:**

```ts
it('holds the same faces as the manifest', …);   // key, division, build, age and masked match all 78 rows
it('gives 28 different faces at every draft', …); // seeds 1–100: no key twice, and masked names get masked faces
it('never gives a face somebody present is wearing', () => {
  const wearing = new Set(FACES.filter((f) => f.division === 'men' && !f.masked).map((f) => f.key));
  expect(faceFor(3, man, wearing, new Map())).toBeNull();
});
it('uses a finished wrestler\'s face before one that\'s still around', …);
```

- [ ] **Step 2: Run**, see FAIL, implement, see PASS. `createDraftWorld` sets `face` on all 28 only when the career has `market`.
- [ ] **Step 3: Write the failing page test:** `assignPortraits` gives a wrestler's own `face` when there is one, the drawn face to anyone without one in a living-market career, and exactly today's faces in every other world. The booker and territory 2's named cast keep their own portraits.
- [ ] **Step 4: Implement, run** both files. Expected: PASS. **Commit** as `Keep each wrestler's face with the wrestler (I428)`.

### Task 3: The outside cast

**Files:**
- Create: `packages/engine/src/sim/market.ts`, `packages/engine/test/market-fixtures.ts`, `packages/engine/test/market-cast.test.ts`
- Modify: `model/types.ts`, `model/world.ts` (`World.outside?`), `gen/draft.ts` (`createDraftWorld`), `gen/veteran.ts` (`FastForwardInput.careerMatches?`, default 0), `index.ts`

**Interfaces — Produces:**

```ts
export interface OutsideWrestler {
  readonly id: string; readonly character: Character; readonly wrestler: WrestlerState;
  readonly officeId: string;                 // an OutsideContact's id
  readonly since: number;                    // the week their grades and wear were last brought up to date
  readonly until: number;                    // the week their deal ends
  readonly fading?: true;                    // Star Power fell at the last swing
  readonly listed?: true;                    // they've been on your list
  readonly yours?: { readonly week: number; readonly how: 'released' | 'left'; readonly signed: number }; // they've worked for you: when and how it ended, and their last contract number
}
export type StretchCause = 'hall' | 'television_lost' | 'cuts' | 'television' | 'town' | 'hot';
export interface Stretch { readonly kind: 'ordinary' | 'rich' | 'thin'; readonly from: number; readonly until: number; readonly cause?: StretchCause; readonly officeId?: string }
export interface OutsideMarket { readonly cast: readonly OutsideWrestler[]; readonly stretch: Stretch; readonly last?: { readonly name: string; readonly officeId: string; readonly week: number } }
export const LIVING: { CAST: 56; MOST: 70; FIRST_DEAL: [3, 52]; ELSEWHERE: [8, 25]; AFTER_LIST: [13, 42]; STAY: [3, 10]; BACK_AFTER: 12; SWING: 90; YOUNG: 28; OLD: 37; LEAN_YOUNG: 30; LEAN_OLD: -45; TOP: 900; STRETCH: [8, 16]; ARRIVALS: { school: 0.25; other: 0.15 } };
export function openingCast(pool: DraftPool, contacts: readonly OutsideContact[], seq: number, c: Constants): { market: OutsideMarket; nextSeq: number };
export function timeAway(p: OutsideWrestler, week: number, c: Constants, rng: RngStream): OutsideWrestler | 'retired';
export function topUp(cast: readonly OutsideWrestler[], …): { cast: readonly OutsideWrestler[]; dropped: readonly OutsideWrestler[]; nextSeq: number };
```

What the signatures don't fix:
- `openingCast` makes two draft pools from seeds drawn on the market's stream and takes their 28 men each. Each person gets the next character number. A name already used in the territory or the cast is drawn again, ring name included. The first stretch is ordinary, so week 1 has no headline.
- `openingCast`'s people are whole records. For someone who has worked for you, the record in `world.wrestlers` stays as it was the day they left, and the cast's copy is the one that ages. If they come back to the list, the cast's copy replaces it.
- `timeAway` runs when a deal ends. For each week since `since` it applies `fastForwardVeteran` (starting from their own career matches) and `longevityWeek` with five 15-minute matches. They retire when longevity falls under the line the roster uses. Then Star Power moves by `normal × 90`, plus 30 under age 28 or minus 45 from 37, kept between 0 and 900. The two leans are starting values.
- `topUp` runs every 13 weeks. Under 56, it adds beginners from `generateProspect`, two from the schools for each one from elsewhere, on 8 to 25 week deals. Over 70, the least known drop out.
- Someone who retires or drops out goes to `world.pastProspects` if they were ever on your list without being signed, so old results still have their name and face. Otherwise they're forgotten.

- [ ] **Step 1: Write the failing tests.** `career(seed)` lives in `packages/engine/test/market-fixtures.ts`: the harness's sandbox world with a `promotion-1952-v1` career carrying both flags. Later tasks use it too.

```ts
it('makes 56 men for the four offices, with names nobody shares', () => {
  for (const seed of [1, 2, 3, 4, 5]) { const w = career(seed), cast = w.outside!.cast;
    expect(cast).toHaveLength(56);
    expect(new Set([...Object.values(w.characters), ...cast.map((x) => x.character)].map((x) => x.name)).size).toBe(Object.keys(w.characters).length + 56);
    expect(cast.every((x) => x.until >= 3 && x.until <= 52 && divisionOf(x.character) === 'men' && w.contacts.some((k) => k.id === x.officeId))).toBe(true);
    expect(cast.some((x) => w.wrestlers[x.id] || w.characters[x.id])).toBe(false); }
});
it('leaves the draft alone', …);              // the 28 candidates, the roster's grades and every stream in world.rng match the same career without the flag
it('ages people while they\'re away', …);     // 400 people of 39, two years: Ring falls on average, some retire, and nobody under 30 does
it('leans up when young and down when old', …); // 2,000 swings each at 25 and 40 from 400: the averages are above 415 and below 375
it('keeps the cast near 56', …);              // cut to 40: topUp returns 56. Raised to 75: 70, and the five dropped have the lowest Star Power
```

- [ ] **Step 2: Run** `pnpm exec vitest run packages/engine/test/market-cast.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement**, with the cast cached by pool so a rebuild doesn't make it twice. **Step 4: Run.** Expected: PASS. **Commit** as `Give new careers an outside cast (I428)`.

### Task 4: The week in the market

**Files:**
- Modify: `packages/engine/src/sim/market.ts`, `model/types.ts` (`PoolEntry`)
- Test: `packages/engine/test/market-week.test.ts`

**Interfaces — Produces:**

```ts
export type ListingReason = 'between' | 'fading' | 'school' | 'new' | 'released' | 'back' | 'undrafted'; // back: they left you on their own
export interface Listing { readonly why: ListingReason; readonly until: number; readonly officeId?: string; readonly yours?: OutsideWrestler['yours'] }
// PoolEntry gains: readonly listing?: Listing
export function territoryPull(weeknightGates: readonly Cents[], prestige: number): number;
export function joinChance(starPower: number, pull: number, stretch: Stretch['kind']): number;
export function stayWeeks(starPower: number, stretch: Stretch['kind'], u: number): number;
export interface MarketWeekInput { seed: number; week: number; market: OutsideMarket; pool: readonly PoolEntry[]; listed: ReadonlyMap<string, { character: Character; wrestler: WrestlerState }>; pull: number; wearing: ReadonlySet<string>; worn: Worn; contacts: readonly OutsideContact[]; nextSeq: number; c: Constants }
export interface MarketWeek { market: OutsideMarket; joined: readonly { person: OutsideWrestler; listing: Listing }[]; gone: readonly { id: string; name: string; officeId: string }[]; out: readonly OutsideWrestler[]; started?: Stretch; nextSeq: number }
export function marketWeek(i: MarketWeekInput): MarketWeek;
export function leaveFor(p: { character: Character; wrestler: WrestlerState }, how: 'released' | 'left', week: number, officeId: string, until: number): OutsideWrestler;
```

The rules:
- `territoryPull` is `average weeknight gate in dollars ÷ 2200 × (1 + 0.25 × min(1, Prestige ÷ 2000))`, over the eight weeks the world keeps. Before the first show the average is 2000.
- `joinChance` is `1 ÷ (1 + e^−x)`, where `x = 5 × (ln max(0.05, pull) − ln max(0.05, (Star Power ÷ 450)^1.2)) + 0.7`, less 1.2 in a thin stretch.
- `stayWeeks` is `3 + ⌊8 × u^(1 + Star Power ÷ 450 × k)⌋`, with `k` 1.4 in an ordinary stretch, 0.9 in a rich one and 1.7 in a thin one. It's fixed the day they arrive, so the page's number is always true. *My call:* the trial let people leave early by surprise.
- When a deal ends: `timeAway`, then join the list on `joinChance`, or sign elsewhere for 8 to 25 weeks. Nobody comes back within 12 weeks of leaving you. Someone whose face is being worn in your territory, or who has none and can't be given one, signs elsewhere.
- When a stay ends, they sign with an office for 13 to 42 weeks. The undrafted keep their present leaving weeks, 6 to 16, and then join the cast.
- A stretch lasts 8 to 16 weeks. The next is thin, ordinary, ordinary or rich, with even odds. *My call, so the story is true:*
  - **Rich** (`cuts`, `hall`, `television_lost`): each of the named office's people comes free with an even chance, in a random week of the first eight.
  - **Thin** (`television`, `town`, `hot`): people whose deals or stays end sign with the named office.
- `why`: `released` or `back` for someone who has worked for you, `fading` from 37 with `fading` set, `undrafted` for the draft's leftovers, `school` and `new` for newcomers, otherwise `between`.
- `leaveFor` clears the deal, the pay grievance, the suspension, the weeks unbooked and anything pending. It keeps grades, loyalty, record, face and Star Power.

- [ ] **Step 1: Write the failing tests:**

```ts
it('big names want a bigger territory', () => {
  expect(territoryPull([], 0)).toBeCloseTo(0.909, 3);
  expect([0, 200, 450, 600, 700, 900].map((s) => +joinChance(s, 1, 'ordinary').toFixed(3))).toEqual([1, 0.996, 0.668, 0.264, 0.124, 0.031]);
  expect(joinChance(700, 1.875, 'ordinary')).toBeCloseTo(0.767, 3);
  expect(joinChance(450, 1, 'thin')).toBeCloseTo(0.378, 3);
});
it('names leave sooner', () => {
  expect([0, 450, 700].map((s) => stayWeeks(s, 'ordinary', 0.5))).toEqual([7, 4, 3]);
  expect([stayWeeks(0, 'rich', 0), stayWeeks(0, 'rich', 0.999)]).toEqual([3, 10]);
});
it('gives the same week twice, whoever else is signed', …); // take one person out of the pool: every other person's fate is unchanged
it('a released wrestler stays away 12 weeks', …);           // until ≥ week + 12, for 500 releases
it('nobody joins wearing a face already in the territory', …);
it('a rich stretch frees people from the office it names, and a thin one sends them there', …); // 200 stretches of each
it('a stretch runs 8 to 16 weeks and half are ordinary', …); // 4,000 stretches: 48–52% ordinary
```

- [ ] **Step 2: Run**, see FAIL, implement, see PASS. **Commit** as `Work out who comes free and who signs elsewhere (I428)`.

### Task 5: The market in a real week

**Files:**
- Modify: `packages/engine/src/sim/tick.ts`, `sim/events.ts`, `sim/disclosure.ts`, `info/contacts.ts`, `rel/employment.ts`, `ai/owner.ts`, `play/scenario.ts` (its taken-name sets)
- Test: `packages/engine/test/market-tick.test.ts`

**Interfaces — Produces:**

```ts
// events: 'market_joined' { wrestlerId, name, why, officeId?, until } · 'market_signed' { wrestlerId, name, officeId, office } · 'market_stretch' { kind, cause, officeId, office }
export interface MarketView { readonly stretch: Stretch; readonly joined: readonly string[]; readonly gone: MarketWeek['gone']; readonly last?: OutsideMarket['last']; readonly offices: Readonly<Record<string, string>> }
// OwnerView gains market?: MarketView; OwnerRosterEntry gains listing?: Listing
export function worthALook(view: OwnerView): string | null;
export function tieTo(contacts: readonly OutsideContact[], wrestlerId: string, officeId: string, c: Constants, rng: RngSource): OutsideContact[];
export function restoreRelationships(live: Map<string, Relationship>, archive: readonly Relationship[], id: string, employed: ReadonlySet<string>): readonly Relationship[]; // returns the archive without what it restored
```

How the week changes, all under `career.market`:
1. People who left last week join the cast with `leaveFor`, unless they retired or were a visitor. Someone who jumped goes to the office they named.
2. Newcomers arrive at 0.25 from the schools and 0.15 from elsewhere, still on `talent`, with a face and a stay.
3. `marketWeek` runs in place of the old eight-week expiry, before the owner's view is made. So everyone the page shows can be signed.
4. A release joins the cast at once.
5. A signing clears the listing. Someone who has worked for you before gets their next contract number, and their relationships back from the archive with `program` null, heat's exponent 0 and no story angle. Someone from an office is tied to it, if they have no tie.
6. `EstimateBook.forget` keeps anyone who goes into the cast. The office's read picks up where it stopped.
7. A wrestler who has worked for you stays in `world.wrestlers` when they leave the list again. Anyone else is taken out, as unsigned prospects are now.

`worthALook` scores Star Power plus the office's three estimates. It names the best free agent whose points fit, if they'd beat the middle of the roster. It's advice only and never changes `ownerPolicy`.

- [ ] **Step 1: Write the failing tests:**

```ts
it('runs two years with a list worth reading', …);  // 6 seeds, the computer's office: no throw, the list is never over 20, no two of roster + list share a face or a name
it('everyone in the owner\'s view can be signed that week', …); // 100 weeks, trying each
it('brings back someone you let go', …);            // same id, name, face, loyalty and office estimates; Affinity as they left it; the new deal's key ends /2; on the roster once
it('a jump goes to the office it named', …);
it('a short roster and an empty list still run a legal card', …); // nine active wrestlers, an empty cast and pool
it('says who\'s worth a look in week 1', …);        // not null in at least 8 of 10 seeds, and ownerPolicy still hires nobody
it('a world without the flag is untouched', …);     // worldHash after 30 weeks for a sandbox, a storyline and an old career, recorded from this task's parent
```

- [ ] **Step 2: Run**, see FAIL, implement, see PASS.
- [ ] **Step 3: Run** `pnpm exec vitest run packages/engine packages/cli`. Expected: PASS. **Commit** as `Run the market each week in new careers (I428)`.

### Task 6: Measure and tune

**Files:**
- Create: `packages/cli/src/market-harness.ts`, `packages/cli/test/market-harness.test.ts`, `docs/MARKET-REPORT.md`

**Interfaces — Produces:** `pnpm exec tsx packages/cli/src/market-harness.ts [today|living|lift] [seeds] [years]`, four workers, printing each limit beside its result.

- [ ] **Step 1: Write the failing test:** two seeds, half a year, the same rows twice, and `today` matches a career without the flags.
- [ ] **Step 2: Implement.** `today` and `living` use the same seeds, draft and office. `lift` runs `living` for 26 weeks with and without 200 more Star Power for the whole opening roster.
- [ ] **Step 3: Run** `today` and `living` on seeds 1–40 for two years, `lift` on 1–40, and `living` on 1–20 for eight years. The trial's numbers to expect, roughly: a middle list of 11, a best name near 560, a gate up 11%, a top draw 66 higher.
- [ ] **Step 4: Tune** only `LIVING` and the numbers in Task 4's rules, in this order: `AFTER_LIST` and `ELSEWHERE` for the size of the list, `0.7` for how good it is, the two leans for eight years, then the stretches. Leave the draw formula alone, because the owner approved it. If a limit still fails after that, stop and report.
- [ ] **Step 5: Check** on fresh seeds, 201–240 and 201–220. Expected: every limit met.
- [ ] **Step 6: Write** the report: the limits, how the list differs between rich and thin stretches, how many retired and joined, the size of a save, and the time for a week and for a new career. **Commit** as `Measure the living market (I428)`.

### Task 7: New careers take the rules

**Files:**
- Modify: `packages/engine/src/sim/career.ts` (`careerOpening(earned, openingPay, talent: 'living-v1' | null = null)`, which sets both flags), `packages/web/src/scenarios.ts`, `main.ts` (`rulesOf`'s new career, and the draft's faces from `draftFaces`), `save.ts` (`validCareerRecord`, `world.outside`, `PoolEntry.listing`)
- Test: `packages/web/test/scenarios.test.ts`, `save.test.ts`, `smoke.cjs`

- [ ] **Step 1: Write the failing unit tests:** a new Promotion Mode career has both flags; the sandbox, storylines, Channel 6 and a saved career without them don't; a save with `market: 'living-v2'`, or with one of `career.market` and `world.outside` but not the other, is refused with `RULES_UNKNOWN`; a save from Version 294 loads and plays under today's rules.
- [ ] **Step 2: Run**, see FAIL, implement, see PASS.
- [ ] **Step 3: Write browser checks and watch each fail:**
  - 975: every face at the draft is the same after signing, after a reload and 20 weeks later. Over 60 weeks no two people on the roster and the list share one.
  - 976: save, reload in the middle of a week, export, import, and rebuild from the decisions. The list, the reasons, the leaving weeks and the faces all match.
- [ ] **Step 4: Implement and run** 975 and 976. Expected: PASS.
- [ ] **Step 5: Fill every save slot and backup** with a career in week 104 in Chromium and WebKit. If the browser runs out of room where it doesn't today, stop and report. **Commit** as `Start new careers with the living market (I428)`.

### Task 8: The Free agents page and the paper

**Files:**
- Create: `packages/web/src/free-agents.ts`, `packages/web/test/free-agents.test.ts`
- Modify: the Talent page in `main.ts` (the `free` tab and the side panel), `help-copy.ts` (`talentHelp`), `report.ts` (a clipping, as `premisesOf` makes one), `smoke.cjs`

**Interfaces — Produces:**

```ts
export function reasonLine(l: Listing, o: { age: number; office: string | null; month: string | null; him: string }): string;
export function leavingLine(l: Listing, week: number, level: Difficulty): string | null;
export function stretchLine(s: Stretch, office: string | null): string | null;             // null when ordinary
export function sinceLastWeek(m: MarketView, nameOf: (id: string) => string): string | null;
export function emptyList(m: MarketView): string;
export function stretchClipping(s: Stretch, office: string): { headline: string; body: string };
```

- [ ] **Step 1: Write the failing unit tests**, with the design's own words:

```ts
const high = { age: 30, office: 'High Desert', month: null, him: 'him' }, l = (until: number): Listing => ({ why: 'between', until });
expect(reasonLine({ why: 'between', until: 9, officeId: 'X2' }, high)).toBe('Between territories, from High Desert');
expect(reasonLine({ why: 'fading', until: 9 }, { ...high, age: 41 })).toBe('On the way down, age 41');
expect(reasonLine({ why: 'school', until: 9 }, high)).toBe('New from a wrestling school');
expect(reasonLine({ why: 'new', until: 9 }, high)).toBe('New to the business');
expect(reasonLine({ why: 'undrafted', until: 9 }, high)).toBe('Not drafted');
expect(reasonLine({ why: 'released', until: 9 }, { ...high, month: 'March' })).toBe('You let him go in March');
expect(reasonLine({ why: 'back', until: 9 }, { ...high, month: 'March' })).toBe('Left you in March');
expect([leavingLine(l(9), 6, 'easy'), leavingLine(l(7), 6, 'easy')]).toEqual(['Leaves within 3 weeks', 'Leaves after this week']);
expect([leavingLine(l(9), 6, 'normal'), leavingLine(l(10), 6, 'normal'), leavingLine(l(7), 6, 'hard')]).toEqual(['Leaving soon', null, null]);
expect(stretchLine({ kind: 'rich', cause: 'cuts', officeId: 'X2', from: 4, until: 16 }, 'High Desert')).toBe('Rich stretch: the High Desert office cut its roster.');
```

  Also: six causes give six different lines and headlines, each naming the office. No line, on any level, gives a stretch's length.
- [ ] **Step 2: Run**, see FAIL, implement, see PASS.
- [ ] **Step 3: Write browser checks and watch each fail:**
  - 970: week 1 of a new career on each level: the count, a reason on every row, the right leaving words, the booker's pick, and a signing and a release that both go through.
  - 971: played to a week when somebody signs elsewhere. The line since last week names them and the office. A signing picked for them earlier is dropped, and the page says why.
  - 972: a prepared world where someone you released is back. The row says so, with the same face and grades as their old file. An old result still shows the name and face of someone now out of the business.
  - 973: a rich stretch and a thin one start. The Courier's headline and the line on the list name the same office.
  - 974: an empty list names who signed last and where.
  - 977: the list, its side panel and the Courier's clipping at 320, 390, 768 and 1280 px. Nothing scrolls sideways, and controls are at least 44 px tall on a phone.
- [ ] **Step 4: Implement.** The table, its views and the side panel stay as they are. On a phone the reason and the leaving time go on the row's second line. Update the help card: why people come and go, and that a bigger name sells more tickets.
- [ ] **Step 5: Run** checks 970–977. Expected: PASS. **Commit** as `Show who's free, why, and for how long (I428)`.

### Task 9: Whole suite, docs and review

**Files:** `docs/DECISIONS.md` (I428), `docs/BACKLOG.md` (139), `docs/INTEGRATION-PLAN.md`, the engine's version

- [ ] **Step 1: Play** one new career for a year on Veteran at 390 px. Sign, release, and meet someone again. Write down anything untrue, repeated or unclear, and fix it.
- [ ] **Step 2: Run** `pnpm check`, `pnpm build:web` and the browser suite in five parts. Expected: all pass, and the page is under 3 MiB.
- [ ] **Step 3: Write** I428, naming the two *My call* rules in Task 4 and every number that moved in Task 6. Update the backlog and plan rows. Suggest an Art job for more men's faces if 975 shows the drawn face in use.
- [ ] **Step 4:** One fresh reviewer reads the whole branch against the spec and the Review Focus. Fix what's Critical or Important in one pass, each with a test that failed first. Then ask the owner to ship Version 295.

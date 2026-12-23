# The broadcast offers Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Each broadcast week the player picks what the show is for, sees what it might do and what it did, and a broadcast can flop or catch fire.

**Architecture:**
- One pure module turns a mean, a spread and one roll into a result and a size for every measure. The card's odds and the night's outcome use the same functions, so they can't disagree.
- A second pure module builds the offers from the booker's view alone. Its input type has no true values, so a card can't give away what the office doesn't know.
- The tick settles the broadcast after the week's first road show, moves the week's later crowds, and applies heat, Star Power and popularity at the week's end. What waits for a Saturday is saved on the television deal.
- The page gets its own screen file and a words file. The range bar is separate so other screens can use it later.
- Everything is behind a new world flag, `tvRules: 'offers-v1'`, carried as `nightRules` is.

**Tech Stack:** TypeScript monorepo (pnpm), vitest, `packages/web/test-browser/smoke.cjs` for browser checks, harnesses run with `pnpm sim`.

**Spec:** `docs/superpowers/specs/2026-12-23-broadcast-offers-design.md` (approved 2026-12-23). The sketch is `design/broadcast-offers/broadcast-desk.html`.

**Branch:** `build/broadcast-offers`, from `origin/release-next`. Version 306, I439, browser checks 1080–1099. Ship only after the owner's go-ahead.

**Order:** Tasks 1–6 are the engine and can start now. Task 7 measures and tunes, so it waits until Version 295 (names that draw) is on `release-next` and merged in. Tasks 8–11 are the page and can be built before Task 7, because no page test depends on a tuned number. The Television Bids is the second release and has its own plan.

## Global Constraints

- New careers and Wrestling on Channel 6 only. A world without `tvRules` must give the same `worldHash`, tick for tick, and keeps today's broadcast pick. The Television Bids doesn't get the flag.
- Channel 6 "gets the first four offers and no other new rules". Its goals are "set again so it's as hard as it is now".
- The world's random streams don't move. Television draws only from `seedKeyedStream(seed, 'broadcast', …)`. Don't add to `STREAM_NAMES`.
- "Every number in the result is what the game actually changed." The crowd effect compares "the same night with and without the broadcast, on the same luck."
- "The odds come from what the office knows."
- New numbers go in one `AIR` table in `sim/broadcast.ts`, not in the constants package.
- What stays: recognition by town, TV Presence, the pilot, the letters, the fee, and renewal at an average of 20.5 over the last six. What goes, under the flag: `AFTERGLOW`, `SPEND`, `BUILD` and `SELL`.
- "A challenge, an interview or a face-to-face is television only: it adds no promo to the card and no pay."
- **Limits, over at least 100 territories and two years of broadcasts.** If one can't be met, stop and take the numbers to the owner.
  - No single offer is best in more than 4 worlds in 10, and a mix that reads the week beats every single one on average.
  - Renewed after the first season: 60% to 75% on the booker's picks, 90% or more always going for the audience, 35% or less never going for it.
  - A year's cash with television against none: $3,000 to $8,000 more on the booker's picks, up to about $15,000 more for a player who reads the week well.
  - 10% to 25% of broadcasts flop and 5% to 12% catch fire.
  - No more than one extra breakout star every two years. Match ratings within 2% of today.
  - The range shown holds the real result 8 times in 10, and the chance of a flop is right to within 3 points.
- Budgets: at most 45 KB more page and under 3 MiB in all; everything fits at 320 px wide; a week takes at most 2% longer to work out.
- On screen it's "Star Power", or "Drawing Power" if backlog 134 has shipped by then. The code says `power`.
- House style for copy: short plain sentences, no em dashes, no AI-sounding words. Pronouns come from `pronouns()`.
- No model IDs anywhere. Stage named files only. `zz-*` files are never committed.

## Review Focus

1. **Somebody due on the air can't go on that night**, hurt or walked out. The show flops, nothing else moves, and the results say who was missing. Test in Task 3.
2. **The player changes the cards after choosing an offer.** An offer whose people left the card is dropped and asked again. One that still fits is kept. Tests in Task 3, check 1081.
3. **The promised Saturday match falls apart**, because one is hurt, released or booked elsewhere. The lift is lost, the page says so before the card is approved, and the office doesn't charge for it. Tests in Task 4, check 1084.
4. **The station passes, or the show comes off the air, with a Saturday already sold.** People saw it, so the lift still counts. Test in Task 4.
5. **A week with almost nothing to offer:** a two-match card, no feud, a big-show week that goes out live on Tuesday from Millbrook. "Win the audience" is there, and no offer sells a show that has already run. Tests in Task 2.

---

### Task 1: The four results

**Files:**
- Create: `packages/engine/src/sim/broadcast.ts`, `packages/engine/test/broadcast-results.test.ts`
- Modify: `packages/engine/src/index.ts`

**Interfaces — Produces:**

```ts
export type AirReason = 'audience' | 'feud' | 'star' | 'show' | 'town';
export type AirForm = 'match' | 'interview' | 'challenge' | 'brawl' | 'faceoff';
export type AirResult = 'flop' | 'fair' | 'good' | 'fire';
export type AirMeasure = 'audience' | 'heat' | 'power' | 'want' | 'popularity';
export const AIR: { CUTS; SIZES; SIGNAL; FEWER; SPREAD; MATCH; SHIFT; GIVEAWAY; ALSO };   // values below
export function resultAt(x: number): AirResult;
export function sizeAt(measure: AirMeasure, x: number): number;
export function chancesOf(mean: number, spread: number): Readonly<Record<AirResult, number>>;
export function rangeOf(measure: AirMeasure, mean: number, spread: number): readonly [number, number];
export function signalOf(reach: number): 0 | 0.5 | 0.75 | 1;
export function airRoll(seed: number, week: number): number;                      // one standard normal a week
export function markOf(i: { mean: number; spread: number; roll: number; stars?: number }): number;
```

The result comes from a mark `x`. With mean 0 and spread 1 the cuts give 1 in 6, half, 1 in 4 and 1 in 12. `SIZES` holds each result's lowest and highest, from the spec's table:

| | flop | fair | good | fire |
|---|---|---|---|---|
| `audience` | 16, 19 | 20, 23 | 24, 28 | 29, 34 |
| `heat` (as the page shows it, `heatValue`) | −0.10, −0.05 | 0.05, 0.10 | 0.15, 0.20 | 0.28, 0.32 |
| `power` | −20, −8 | 3, 10 | 12, 25 | 40, 70 |
| `want` | 0 | 0.05 | 0.12 | 0.25 |
| `popularity` | −1 | 0.5 | 1.2 | 2.5 |

The other starting values, which Task 7 may tune:
- `CUTS` −0.9674, 0.4307, 1.3830. `SIGNAL`: reach 0.9 and up is 1, 0.5 and up is 0.75, anything above 0 is 0.5.
- `FEWER` (viewers given up): feud 4, show 5, town 5, star 6, audience 0.
- `SPREAD`: 1; a first time on the air 1.3; bold 1.6; safe 0.45. They multiply.
- `MATCH`: `{ SHARE: 0.85, MID: 3.1, SD: 0.6, SAFE_FROM: 4.75 }`. With `stars`, the mark is `mean + spread × (SHARE × (stars − MID) / SD + sqrt(1 − SHARE²) × roll)`. Stars at or above `SAFE_FROM` can't mark below the first cut.
- `SHIFT` on the mean: talk `1.6 × (talk − 0.55)` for a feud, a show or an interview; Presence `0.01 × (presence − 50)` for a star; a feud's heat `0.5 × (heat − 1.3)`, no more than 0.5 either way, and familiar faces `0.8 × (known − 0.35)`, on the audience only; the same names two weeks running −0.5; the same reason two weeks running −0.35, except `audience`.
- `GIVEAWAY`: a clean win costs heat 0.10 to 0.20 (more the higher the mark), 8% at that week's later road shows and 10% at the next big Saturday within 3 weeks. A dirty win is half of each. No winner costs nothing and marks 0.4 lower for the audience.
- `ALSO`, a share of the same mark's size: a match's winner 0.1 of `power`; a feud offer 0.3 of `want` for a Saturday the two are in; a show offer 0.25 of `heat` when they're rivals. A town that hates it loses half of what the chosen town gained.

`sizeAt` places the mark inside its band by the plain normal curve: `(Φ(x) − Φ(low cut)) / (Φ(high cut) − Φ(low cut))`. `rangeOf` is `sizeAt` at `mean ± 1.2816 × spread`, which holds 8 in 10.

- [ ] **Step 1: Write the failing tests:**

```ts
it('gives the approved chances', () => {
  const c = chancesOf(0, 1);
  expect(c.flop).toBeCloseTo(1 / 6, 3); expect(c.fair).toBeCloseTo(1 / 2, 3); expect(c.good).toBeCloseTo(1 / 4, 3); expect(c.fire).toBeCloseTo(1 / 12, 3);
});
it('bold widens both ends and safe all but closes them', () => {
  const bold = chancesOf(0, 1.6), safe = chancesOf(0, 0.45);
  expect(bold.flop).toBeCloseTo(0.273, 3); expect(bold.fire).toBeCloseTo(0.194, 3);
  expect(safe.flop).toBeLessThan(0.02); expect(safe.fire).toBeLessThan(0.002);
});
it('sizes stay in their bands and never fall as the mark rises', …);   // every measure, x from −4 to 4 by 0.01
it('shows the range that holds eight in ten', () => {
  const [low, high] = rangeOf('audience', 0, 1);
  expect(low).toBeCloseTo(17.8, 2); expect(high).toBeCloseTo(27.73, 2);
});
it('a five-star match can\'t flop', () => {
  for (const roll of [-3, 0, 3]) expect(resultAt(markOf({ mean: -1, spread: 1.6, roll, stars: 5 }))).not.toBe('flop');
});
it('one roll a week, the same each time', …);                          // airRoll(7, 20) twice is equal; 2,000 weeks average within 0.07 of 0
```

- [ ] **Step 2: Run** `pnpm exec vitest run packages/engine/test/broadcast-results.test.ts`. Expected: FAIL, module not found.
- [ ] **Step 3: Implement** the module.
- [ ] **Step 4: Run** the same command, then `pnpm typecheck`. Expected: PASS, clean.
- [ ] **Step 5: Commit** as `Four ways a broadcast can go (I439)`.

### Task 2: The offers

**Files:**
- Create: `packages/engine/src/sim/broadcast-offers.ts`, `packages/engine/test/broadcast-offers.test.ts`
- Modify: `packages/engine/src/model/world.ts` (`World.tvRules?: 'offers-v1'`, beside `nightRules`), `sim/tv.ts` (`Episode.offer`), `sim/presence.ts` (`appearances` counts the offer's people), `ai/view.ts` (`BookerView.presence?: Readonly<Record<string, PresenceRead>>`)

**Interfaces — Consumes:** Task 1. `boutForecast`, `presenceRead`, `boutAxes`, `TASTE_OF`, `weekNights`, `calendarWeek`.

**Produces:**

```ts
export interface AirRead { readonly mean: number; readonly spread: number; readonly chances: Readonly<Record<AirResult, number>>;
  readonly range: readonly [number, number]; readonly audience: readonly [number, number] }
export type AirFact = 'talk' | 'presence' | 'first' | 'forecast' | 'known' | 'heat' | 'taste' | 'sameNames' | 'sameReason';
export interface AirOption { readonly id: string; readonly form: AirForm; readonly names: readonly string[]; readonly matchId: string | null;
  readonly read: AirRead; readonly also: Readonly<Partial<Record<Exclude<AirMeasure, 'audience'>, readonly [number, number]>>>;
  readonly why: readonly { readonly fact: AirFact; readonly up: boolean }[] }
export interface AirShow { readonly week: number; readonly day: string; readonly townId: string; readonly big: boolean }
export interface AirOffer { readonly reason: AirReason; readonly show?: AirShow; readonly townId?: string;
  readonly hates?: readonly string[]; readonly options: readonly AirOption[] }     // the booker's own first, then up to three
export interface AirChoice { readonly reason: AirReason; readonly option: string; readonly moment?: 'bold' | 'safe' }
export interface OfferContext { readonly calendar: CalendarWeek; readonly saturdays?: readonly AddedSaturday[]; readonly view: BookerView;
  readonly card: Card; readonly big?: Card; readonly tv: Television; readonly towns: readonly Town[]; readonly winOver?: string;
  readonly wanted: Readonly<Record<string, number>>; readonly constants: Constants }   // wanted: people who want in, by night `${week}/${day}`
export function airOffers(ctx: OfferContext): readonly AirOffer[];
export function readOption(ctx: OfferContext, reason: AirReason, option: AirOption, answer?: 'bold' | 'safe'): AirRead;
```

`Episode.offer?: EpisodeOffer` is `{ reason, form, names, townId?, show?, result, hoped: [low, high], flopChance, did: Partial<Record<AirMeasure, number>>, tickets?: { count, cents }, missing?: string, lost?: true, moment?: { id, answer } }`.

When each comes up, and with whom, best first:
- `audience`: always. Every match on the road card, by forecast stars plus the heat and familiarity shifts.
- `feud`: running feuds with both on the road card, coolest first among those with a big show in the next five weeks. Two matched against each other brawl; otherwise the better talker calls the other out.
- `star`: on the road card, outside the four biggest names on the roster, and in none of the last three broadcasts. A match if theirs forecasts 3 stars or better, else an interview.
- `show`: first, next week's big Saturday when this week is the week before one. Then this week's Saturday if its forecast leaves 100 seats or more empty. Then the later road night the signal reaches where a good result adds the most tickets. Skip nights with nothing to gain. The two are rivals who meet on the card being sold: for next week's Saturday any two rivals on this week's road card, hottest first.
- `town`: the town the owner named if the signal reaches it, else the reached town whose love the card serves best. It needs a match that serves the love by 0.5 or more on `boutAxes`, or an interview when the love is talk. `hates` lists reached towns whose hate it serves the same way. Never in a world without tastes.

The office's read adds its own doubt: `spread = SPREAD × sqrt(1 + doubt²)`. `doubt` is the shift's half-width from the Talk estimate and the Presence range together, or, for a match, half the forecast's star range × `SHARE / SD`.

- [ ] **Step 1: Write the failing tests** on one career played 20 weeks with a running deal:

```ts
it('always offers the audience, and two to five in all on an ordinary week', …);
it('an offer comes up only when it fits', …);      // no rivals on the card: no feud, no show. Everyone below the top four on in the last three weeks: no star. No tastes: no town
it('sells Saturday a week early, and this week only with 100 seats empty', …);
it('never sells a show that has already run', …);  // big-show week, live Tuesday: no Monday, no Tuesday
it('a two-match card with no feud still has the audience', …);
it('up to four options each, no two alike, all on the card', …);
it('reads only what the office knows', …);         // move a wrestler's true Talk by 30 and leave the view alone: the offers are deeply equal
it('someone new has a wider range than someone on three times', …);
it('names two weeks running mark lower, and so does the reason, but not for the audience', …);
```

- [ ] **Step 2: Run** `pnpm exec vitest run packages/engine/test/broadcast-offers.test.ts`. Expected: FAIL, module not found.
- [ ] **Step 3: Implement.** `OfferContext` must not mention `FrozenWeek` or `World`.
- [ ] **Step 4: Run** it with `presence.test.ts` and `tv.test.ts`. Expected: PASS. **Commit** as `One offer for each reason to be on television (I439)`.

### Task 3: A week with a broadcast

**Files:**
- Modify: `packages/engine/src/sim/hooks.ts`, `sim/tick.ts`, `sim/tv.ts` (`freezeTv`, `makeEpisode`, `nextRecognition`), `econ/attendance-model.ts`, `econ/draw.ts`, `play/session.ts`, `sim/events.ts`, `registry/interactions.ts`
- Create: `packages/engine/test/broadcast-week.test.ts`

**Interfaces — Consumes:** Tasks 1 and 2.

**Produces:**

```ts
// hooks.ts
chooseAir?(input: { constants: Constants; context: OfferContext; offers: readonly AirOffer[]; proposal: AirChoice }): AirChoice | null;
AttendanceContext.airLift?: number;      // demand × (1 + this)
AttendanceResult.bare?: number;          // tonight's crowd on the same draw without airLift
export function attendanceAt(demand: number, capacity: number, z: number): number;   // econ/draw.ts; attendanceFrom draws z and calls it
// session.ts
Decision |= { kind: 'air'; key: 'broadcast'; card: Card; tv: Television; offers: readonly AirOffer[]; proposal: AirChoice; why: AirWhy }
WeekAnswers.air?: AirChoice
// broadcast.ts
export interface AirNight { readonly outcome: MatchOutcome | null; readonly missing: string | null; readonly talk: number; readonly presence: number;
  readonly heat: number; readonly known: number; readonly first: boolean }
export function settleAir(reason: AirReason, option: AirOption, night: AirNight, roll: number, i: { answer?: 'bold' | 'safe'; last: EpisodeOffer | null }): { mark: number; result: AirResult; sizes: Partial<Record<AirMeasure, number>> };
```

`AirWhy` is `{ kind: 'station' | 'saturday' | 'feud' | 'town' | 'star' | 'lead'; average?: number; names: readonly string[]; townId?: string }`. Task 6 fills it. Until then the proposal is the first offer's first option with `kind: 'lead'`.

The parts the signatures don't fix:
- The pick is made where today's is, after refusals. An offer or option that isn't in this week's list throws `DecisionRejected('owner', 'broadcast', …)`, so the page asks again.
- It's settled right after the first road show's last match. A match counts as it was wrestled, with any substitute. If somebody it needs wasn't there, or the match gave no rating, it's a flop with `missing` set, 16 viewers less `FEWER`, and no other change.
- Every later show that week gets `airLift`: the show offer's `want` × signal on its own night, less the giveaway × signal on road nights where the match is on the card.
- At the week's end heat moves after `heatWeek`, never below 1. Star Power moves in its own `tv` part of the summary. Popularity goes in with the town's events. `did` keeps what each really moved by, after any floor or cap.
- Recognition: a match teaches as now. For the others each person on it learns as an interview by their own Talk.
- Under the flag `freezeTv` gives no `aired`.
- Events: `tv_episode` carries `offer`; a `show` with a lift carries `air: { lift, extra }`, where `extra` is attendance − `bare`.
- The two on a challenge, an interview or a face-to-face count as two more looks for the office's estimates (`book.observe`).

- [ ] **Step 1: Write the failing tests:**

```ts
it('a world without the rule plays exactly as before', …);        // worldHash after 20 broadcast weeks, new career and Channel 6, equal to values recorded from this commit's parent
it('puts the lift on later nights only, on the same luck', …);     // with a forced good show offer for Millbrook: Tuesday's extra = attendance − bare > 0, Monday's show has no `air`, and `bare` equals the night's crowd in the same week with a forced flop
it('what the result says is what moved', …);                      // heat, Star Power and popularity against the same week with no broadcast: equal to `did` within 1e-9
it('a floor counts', …);                                          // a flop on a feud at 1.02 reports −0.02
it('a clean win cools the feud, a dirty one half as much, a draw not at all', …);
it('a five-star match can\'t flop in the week', …);
it('nobody there: a flop that changes nothing else and says who', …);
it('an offer whose people left the card is asked again', …);      // stepWeek returns { kind: 'invalid', key: 'broadcast' }
it('adds no promo and no pay', …);                                // the card's segments and the week's pay equal the same week with the audience offer
it('the same choice gives the same week twice', …);
```

- [ ] **Step 2: Run** `pnpm exec vitest run packages/engine/test/broadcast-week.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement**, then add the television entries to the interactions registry and run `pnpm gen:docs`.
- [ ] **Step 4: Run** the whole engine suite. Expected: PASS. **Commit** as `A broadcast moves the week it airs in (I439)`.

### Task 4: Saturday, sold a week ahead

**Files:**
- Modify: `packages/engine/src/sim/tv.ts` (`Television.waiting`), `sim/tick.ts`, `ai/view.ts`, `ai/booker.ts`, `ai/owner.ts` (`nextSaturdayPrice`), `model/types.ts` (`SaturdayHouse.bump?: Cents`), `ai/price-forecast.ts`, `ai/saturday-forecast.ts`
- Create: `packages/engine/test/broadcast-saturday.test.ts`

**Interfaces — Produces:**

```ts
export interface AirWaiting { readonly kind: 'sold' | 'given'; readonly pair: readonly [string, string];
  readonly lift: number; readonly from: number; readonly week: number }   // sold: that Saturday. given: the last week it can count, from + 3
// Television.waiting?: readonly AirWaiting[]
export function saturdayAir(waiting: readonly AirWaiting[] | undefined, week: number, card: readonly MatchBooking[]): { lift: number; sold: 'kept' | 'lost' | null };
export function saturdayBump(lift: number, c: Constants): Cents;           // whole price steps
// BookerView.sold?: readonly [string, string]; OwnerView.sold?: number (the waiting lift for this week's Saturday)
```

The parts the signatures don't fix:
- `sold` counts only if the pair are tonight's last match. `given` counts wherever they meet on a big card.
- A Saturday spends or loses everything waiting for it. The broadcast's own row then gets `tickets`, or `lost: true`.
- The booker puts a sold pair in that Saturday's main event if both can work and the rules allow the match. The owner's own cards are never changed.
- `saturdayBump` is `round(PRICE_REF × ln(1 + lift) / LAMBDA / PRICE_STEP)` steps: 5% is none, 12% is one, 25% is two. The office adds it for that Saturday only. The town's record keeps `bump`, and the next price starts from the price without it. A price the owner set is left alone.
- `waiting` stays after the deal passes or ends.

- [ ] **Step 1: Write the failing tests:**

```ts
it('a sold Saturday draws more when they meet in the main event', …);         // extra > 0 and the broadcast's row has tickets
it('loses it when they don\'t', …);                                           // booked second from the top, one hurt, one released: lost, no extra, no bump kept
it('the booker keeps the promise and the owner may break it', …);
it('the office charges for it once', () => {
  expect([0.05, 0.12, 0.25].map((l) => saturdayBump(l, C) / 25)).toEqual([0, 1, 2]);
});                                                                            // and the next Saturday's price starts from the old one
it('still counts after the station has passed', …);
it('a match given away draws a tenth less at the next big Saturday, up to three weeks', …);
```

- [ ] **Step 2: Run** `pnpm exec vitest run packages/engine/test/broadcast-saturday.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** the engine suite. Expected: PASS. **Commit** as `Sell Saturday on the air the week before (I439)`.

### Task 5: The live moment

**Files:**
- Create: `packages/engine/src/sim/broadcast-moments.ts`, `packages/engine/test/broadcast-moments.test.ts`
- Modify: `packages/engine/src/sim/tick.ts`, `sim/hooks.ts`, `play/session.ts`

**Interfaces — Produces:**

```ts
export const MOMENTS: Readonly<Record<AirReason, readonly string[]>> = {
  audience: ['running-long', 'crowd-cuts-in'], feud: ['lost-the-words', 'wont-stop'], star: ['frozen', 'ad-libs'],
  show: ['off-script', 'swings-first'], town: ['station-wants-a-fight', 'hall-drowns-it'],
};
export function momentFor(seed: number, week: number, reason: AirReason, aired: readonly Episode[]): string | null;
// Decision |= { kind: 'moment'; key: 'moment'; id: string; offer: AirOffer; option: AirOption; lean: 'bold' | 'safe' | null; proposal: 'bold' | 'safe' }
// hooks.answerMoment?(input: { id: string; reason: AirReason; option: AirOption; lean: 'bold' | 'safe' | null; proposal: 'bold' | 'safe' }): 'bold' | 'safe'
```

One week in three has one, by its own keyed draw, never on the first broadcast of a career (my call). A question isn't asked again within six weeks; if both of a reason's have been, there's no moment. `lean` is `bold` when the office's mean for the option is 0.25 or more, `safe` at −0.25 or less, else null. The booker answers with the lean, and `safe` when there's none. The answer sets the spread. It's kept as `WeekAnswers.air.moment` and on the episode. Without an `answerMoment` hook the booker's answer stands, so playing ahead never stops.

- [ ] **Step 1: Write the failing tests:**

```ts
it('about one in three, and never the first', …);              // 3,000 weeks: 30% to 37%
it('at least two questions a reason, none twice in six weeks', …);
it('asks after the pick and before the week runs', …);         // stepWeek: 'air', then 'moment', then done
it('the answer changes the spread, not the roll', …);          // a mark above the mean rises with bold and falls with safe
it('playing ahead never stops for one', …);                    // autoWeek for 26 broadcast weeks
```

- [ ] **Step 2: Run** `pnpm exec vitest run packages/engine/test/broadcast-moments.test.ts`. Expected: FAIL. **Step 3: Implement.**
- [ ] **Step 4: Run** it with Task 3's file. Expected: PASS. **Commit** as `Now and then the show stops and asks (I439)`.

### Task 6: The booker's pick

**Files:**
- Create: `packages/engine/src/ai/broadcast-pick.ts`, `packages/engine/test/broadcast-pick.test.ts`
- Modify: `packages/engine/src/sim/tick.ts` (the proposal)

**Interfaces — Produces:**

```ts
export const PICK = { LEAD: 0.4, WORTH: { heat: 900, power: 6, want: 1, popularity: 250, audience: 40 } } as const;   // dollars; Task 7 measures WORTH
export function airWorth(ctx: OfferContext, offer: AirOffer, option: AirOption): number;    // the office's expected dollars
export function bookerAir(ctx: OfferContext, offers: readonly AirOffer[]): { choice: AirChoice; why: AirWhy };
```

`heat` is dollars for 1.00 of heat, `power` and `popularity` for one point, `audience` for one viewer point in a counted week. `want` multiplies the tickets it would really add: people beyond the seats are worth only what `saturdayBump` lets the office charge.

He goes for the audience in a counted week when the average so far is below `20.5 + LEAD`, or nothing has been counted yet. Otherwise he takes the offer with the highest `airWorth`. `why.kind` is `station` in the first case, else the offer's own reason.

- [ ] **Step 1: Write the failing tests:**

```ts
it('below the station\'s number he goes for the audience and says the number', …);      // average 19.6: reason 'audience', why { kind: 'station', average: 19.6 }
it('with a lead he spends it', …);                                                     // average 23, a cool feud, big show in three weeks: 'feud'
it('doesn\'t sell a full house he can\'t charge more for', …);
it('taking his pick is his broadcast', …);                                             // the episode's pickedBy is 'booker'
```

- [ ] **Step 2: Run** `pnpm exec vitest run packages/engine/test/broadcast-pick.test.ts`. Expected: FAIL. **Step 3: Implement.**
- [ ] **Step 4: Run** the engine suite. Expected: PASS. **Commit** as `The booker says what the show is for (I439)`.

### Task 7: Measure and tune

Start only when Version 295 is on `release-next` and merged into this branch.

**Files:**
- Create: `packages/cli/src/air-harness.ts`, `packages/cli/test/air-harness.test.ts`, `docs/BROADCAST-REPORT.md`
- Modify: `packages/cli/src/sim.ts` (`pnpm sim air`), `packages/cli/src/tv-harness.ts` (its plans under the new rules), `sim/broadcast.ts` (`AIR`), `ai/broadcast-pick.ts` (`PICK`), `play/scenario.ts` (Channel 6's bars)

**Interfaces — Produces:** `pnpm sim air --seeds 1-120 [--shard 1/4] [--out out/air]`. Each seed is one new career that takes the station's first pilot and plays 104 weeks from its first broadcast, under each plan: `none`, `booker`, `audience`, `feud`, `star`, `show`, `town` (each falls back to `audience` when its offer isn't there) and `reader` (the highest `airWorth` every week, with the audience's worth raised as the average nears the bar).

The report gives every limit above with pass or miss, and:
- calibration in ten bins, on broadcasts without a moment, and on those with one against the chances after the answer;
- how often each offer is worth the most, separately for the weeks the station counts and the weeks it doesn't. Only the last six broadcasts of a season count, so watch that "Win the audience" isn't dead in the first seven. If it's worth the most in fewer than 1 week in 10 there, say so to the owner;
- the stars road matches really get on broadcast nights, for `MATCH.MID` and `SD`.

- [ ] **Step 1: Write the failing tests:** each plan picks its own reason whenever it's offered; the same seed gives the same row twice; `none` has no episodes.
- [ ] **Step 2: Implement** the harness. Run one seed and time it, then split into four shards.
- [ ] **Step 3: Measure `WORTH`:** on 60 seeds, give the promotion 0.10 of heat, 10 Star Power or 1 popularity once, and take the next 26 weeks' cash against the same career without it. Put the medians in `PICK.WORTH`.
- [ ] **Step 4: Tune** `AIR` and `PICK.LEAD` on seeds 1–120. Then run seeds 201–320 once. Every limit must hold on the fresh ones too. The four chances and the size table are the owner's approved starting point: move the shifts, `FEWER`, `MATCH` and `LEAD` first.
- [ ] **Step 5: Set Channel 6's goals:** run `pnpm sim tv --seeds 1-120` before and after. Move the cash and September bars until the booker's win rate, and the audience plan's against the old main-event plan, are within 5 points of today's. The 20.5 stays.
- [ ] **Step 6: Check the budgets:** the time a week takes with and without the flag, over 20 careers of 52 weeks.
- [ ] **Step 7: Write the report. If a limit misses, stop here and take the numbers to the owner.** Commit as `Tune the broadcast against its limits (I439)`.

### Task 8: The desk

**Files:**
- Create: `packages/web/src/air-words.ts`, `packages/web/src/range-bar.ts`, `packages/web/src/screens/broadcast-desk.ts`, `packages/web/test/air-words.test.ts`
- Modify: `packages/web/src/main.ts` (`broadcastPanel` hands an `air` decision to the new screen; `STEP_ORDER` is unchanged), `page.html` (styles), `test-browser/smoke.cjs`

**Interfaces — Consumes:** the `air` and `moment` decisions. A context object as in `screens/television-bids.ts`.

**Produces:**

```ts
// range-bar.ts
export interface RangeBar { readonly label: string; readonly note?: string; readonly scale: readonly [number, number]; readonly zero: number;
  readonly range?: readonly [number, number]; readonly got?: number; readonly value: string; readonly main?: boolean }
export function rangeBar(b: RangeBar): HTMLElement;
// air-words.ts
export function offerTitle(o: AirOffer, townName: (id: string) => string): string;       // 'Win the audience', 'Heat up a feud', 'Make a star', 'Sell Saturday', 'Sell Millbrook', 'Win over Fairview'
export function rangeText(m: AirMeasure, r: readonly [number, number], level: Difficulty): string | null;   // null on Champion
export function oddsText(flop: number, reason: AirReason): string;                       // '1 in 6 it falls flat'
export function adviceText(why: AirWhy, nameOf: (id: string) => string, level: Difficulty): string;
export const signed: (x: number, digits?: number) => string;
```

The screen follows the sketch: the television set, the offers, the five measures and the station's average beside it, and one button, **Put it on the air**. The open offer shows why, the "Also" line and **Swap names**. One measure is large on each card. People who want in shows the hall's seats as a mark on the bar. Odds read 1 in 10, 1 in 6, 1 in 5, 1 in 4, 1 in 3, 2 in 5, 1 in 2 or 3 in 5, whichever is nearest.

| Level | Ranges and odds | What moves the chances | The booker |
|---|---|---|---|
| Jobber, Veteran | yes | yes | his pick and his reason |
| Champion | no | only `first`, `sameNames` and `sameReason` | his pick, no reason |

"Win over a town" shows its names but not why, or who will hate it, until `tasteKnown` is true for that town.

- [ ] **Step 1: Write the failing tests** for the words: the six titles; `oddsText(1 / 6, 'feud')` is `1 in 6 it falls flat`; the station line at 19.6 is `We're at 19.6 and they want 20.5. Give them Boyle and Becker.`; Champion gets no reason and no range; no line has an em dash, for every reason, fact and level.
- [ ] **Step 2: Run** `pnpm exec vitest run packages/web/test/air-words.test.ts`. Expected: FAIL. **Step 3: Implement** the words, the bar and the screen.
- [ ] **Step 4: Add the browser checks:**
  - 1080: a new career's first broadcast shows two to five offers, one large measure on each, and one button. Choosing takes two presses.
  - 1081: Swap names changes the names, the range and the set. Going back to change the cards keeps an offer that still fits and asks again for one that doesn't.
  - 1086: Champion shows no range, odds or reason anywhere in the page text, and Veteran shows all three.
  - 1087: at 320, 390 and 1280 px nothing scrolls sideways, and all of it works by keyboard with a visible focus.
- [ ] **Step 5: Run** the four checks and every older check that reads `#broadcast` in a new career or Channel 6 (`grep -n "#broadcast\|bc-" packages/web/test-browser/smoke.cjs`). Move the ones that test today's pick to an old-rules save. Expected: PASS. **Commit** as `The broadcast desk (I439)`.

### Task 9: The live moment and what it did

**Files:**
- Modify: `packages/web/src/screens/broadcast-desk.ts`, `air-words.ts`, `report.ts` (`WeekTv.offer`), `main.ts` (`tvRundown` and the results order), `ahead.ts`, `test-browser/smoke.cjs`
- Test: `packages/web/test/air-words.test.ts`, `report.test.ts`

**Interfaces — Produces:**

```ts
export const MOMENT_WORDS: Readonly<Record<string, { head: string; text: string; bold: readonly [string, string]; safe: readonly [string, string] }>>;
export function leanText(lean: 'bold' | 'safe' | null, option: AirOption, …): string;     // 'His Talk is a B.' or 'The crowd is with them.'
export function lessonLine(e: Episode, learned: { talk?: string; presence?: string }): string;   // the station's one line
```

Each `bold` and `safe` pair is the button and the line under it. The sketch and the spec give the tone; `frozen` uses the spec's words as written.

The result card comes first in the week's results: the offer, the range shown, where it landed, the station's line, then the other measures small. Tickets appear for shows that have run; a sold Saturday says it's still to come. A town's gain is told as its own page tells it: `moreLine` below Champion, a word on Champion. The station's line says what was learned, such as `Now we know. His Talk is a B.`, whenever a read got narrower.

- [ ] **Step 1: Write the failing tests:** every id in `MOMENTS` has words; no two buttons read alike; a result line for all four results, for a missing person, for a lost Saturday and for a sold one still to come.
- [ ] **Step 2: Run** them. Expected: FAIL. **Step 3: Implement.**
- [ ] **Step 4: Add the browser checks:**
  - 1082: a moment asks once, both answers work, and reloading in the middle asks the same question.
  - 1083: the result shows first, and its number matches the saved episode. Millbrook's tickets match the night's crowd.
  - 1088: reloading before the week and choosing the same thing gives the same result.
  - 1089: playing ahead eight broadcast weeks never stops for a moment, and stops for nothing it didn't stop for before.
- [ ] **Step 5: Run** these four and checks 270, 276 and 377. Expected: PASS. **Commit** as `What the broadcast did (I439)`.

### Task 10: What it leaves behind

**Files:**
- Modify: `packages/web/src/main.ts` (`tvBooks`, the Saturday price, the card's approval, the year's review), `courier.ts`, `career-file.ts`, `air-words.ts`, `test-browser/smoke.cjs`
- Test: `packages/web/test/air-words.test.ts`, `courier.test.ts`

**Interfaces — Produces:**

```ts
export interface AirRow { readonly week: number; readonly reason: AirReason; readonly audience: number; readonly hoped: readonly [number, number]; readonly got: number | null }
export function airRows(episodes: readonly Episode[]): readonly AirRow[];
export function seasonTotals(episodes: readonly Episode[]): Readonly<Partial<Record<AirReason, { broadcasts: number; got: number; cents?: number }>>>;
export function soldLine(lift: number, people: number, state: 'waiting' | 'atRisk' | 'lost'): string;
```

- "What television has done" sits in the Books beside the station's deal, newest first, with each reason's season total at the end. On Champion "hoped for" is left out.
- The Saturday price says `About 300 more want in since the broadcast.` Below Champion only the number; on Champion `More want in since the broadcast.`
- Before a Saturday card is approved, a broken promise says `You told them Boyle and Becker would settle it. Without that match, the extra crowd stays home.`
- When somebody catches fire, the Courier has a line that week and the wrestler's page keeps the date and how.

- [ ] **Step 1: Write the failing tests:** totals add up to the rows; a lost Saturday counts as 0; each line above word for word; the Courier line names the person and the station.
- [ ] **Step 2: Run** them. Expected: FAIL. **Step 3: Implement.**
- [ ] **Step 4: Add the browser checks:**
  - 1084: sell Saturday, see the line at the price, break the promise and see the warning, put it back and see it go, then see the tickets.
  - 1085: the Books table matches the saved episodes, and its totals add up.
  - 1092: a broadcast that catches fire is in the Courier and on the wrestler's page.
- [ ] **Step 5: Run** them with the Books and Courier checks. Expected: PASS. **Commit** as `What television has done (I439)`.

### Task 11: Switch it on, and check it all

**Files:**
- Modify: `packages/web/src/scenarios.ts` (`NEW_GAME.tvRules`, Channel 6's start), `packages/engine/src/gen/draft.ts`, `play/scenario.ts` (`startChannelSix` option), `packages/web/src/save.ts` (unknown value refused, `air` and `moment` answers, the new saved fields), `packages/engine/src/version.ts`, `packages/web/src/help-copy.ts`, `docs/DECISIONS.md` (I439), `docs/BACKLOG.md` (133), `docs/INTEGRATION-PLAN.md`
- Test: `packages/web/test/save.test.ts`, `scenarios.test.ts`

- [ ] **Step 1: Write the failing tests:** a new career and Channel 6 have the flag; the Television Bids and the other storylines don't; a save with an unknown value is refused as `nightRules` is; a save made mid-week with an offer and a moment answered loads and plays on to the same `worldHash`; a rebuild from the decision log gives the same broadcasts.
- [ ] **Step 2: Run** them. Expected: FAIL. **Step 3: Implement.** The help card says what the five reasons do, in place of "How TV affects the gate".
- [ ] **Step 4: Add the browser checks:** 1090: Channel 6 shows at most four offers and never a town. 1091: an older career and the Television Bids still show today's pick and play a week.
- [ ] **Step 5: Run everything:** typecheck, lint, the unit suites, `pnpm check:docs`, the build with its size (at most 45 KB more, under 3 MiB), and the whole browser suite. Expected: PASS.
- [ ] **Step 6: Commit** as `Broadcast offers in new careers and Channel 6 (I439)`. Push, wait for all eight checks, then ask for a fresh whole-branch review with the Review Focus list.

---

## Calls I made that you can change

- A career's first broadcast never stops for a live moment, so there's one new thing at a time.
- Someone missing on the night is a flop, with nothing else changed.
- The office's own Saturday price goes up one step for a good broadcast and two for one that catches fire, for that Saturday only.
- The station still counts only the last six broadcasts of a season, as it does today, so the first seven are free to spend. Task 7 measures whether that makes those weeks too easy, and brings it to you if so.

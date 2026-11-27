# Decisions

Every ambiguity resolved during the build, in two sections (brief §9.1).
**Needs designer decision** items change simulation outcomes; each has a provisional
rule behind a named constant or flag (or, where the code doesn't exist yet, the
rule it will get), and is listed at every checkpoint until the designer decides.

---

## Needs designer decision

**Open items: D19–D24** (raised in step 2; provisional rules are in place and tested). Everything earlier was decided by the designer on 2026-11-27.

**Where the rules live:** each designer decision that changes simulation behavior is stated as an implementable rule in [`design/m1a-overrides.md`](../design/m1a-overrides.md) (v1), which takes precedence over the formula spec and build brief. This file keeps the question, the options and the reasoning.

### Open: raised in step 2 (provisional rules in place)

**D19. Card-position weights on cards of fewer than 6 matches** — spec §5.2, §12. *Affects money (payoff split) and, from step 6, the draw.*
- Ambiguity: w_pos is given for six named slots (main, semi, 3rd, 4th, 5th, opener), but cards can have 4–5 matches, or shrink mid-week.
- Options: (a) last = main, next-to-last = semi, first = opener, the rest count down from the top as 3rd, 4th, 5th; (b) count down from the top only, so a 4-match card has no opener (main, semi, 3rd, 4th); (c) count up from the bottom.
- Provisional: (a). A 4-match card is opener, third, semi, main. When a match is dropped mid-week, the remaining card is relabeled the same way. `positionLabel` in `packages/engine/src/sim/card.ts`.

**D20. Who counts as "crew" for travel** — spec §5.6. *Affects money.*
- Ambiguity: travel is "$3 per crew member per show", but crew isn't defined.
- Options: (a) the wrestlers on that night's card plus the booker and announcer; (b) the whole roster plus staff; (c) that night's wrestlers only.
- Provisional: (a): 12 wrestlers + 2 staff = 14 on a 6-match card. Owner excluded. `travel` call in `sim/tick.ts`.

**D21. What runs when a card can't stay at the minimum** — override O4, brief §7a. *Affects money and the shortage metric.*
- Ambiguity: O4 says a card never goes below 4 and a shortfall is "logged as a roster-shortage emergency", but not what runs that night.
- Options: (a) the short card runs, flagged as an emergency card (the harness reports emergency cards separately, brief §7a); (b) the show is cancelled (no gate, no costs?); (c) a match is re-booked using wrestlers already on the card.
- Provisional: (a). A card below the minimum at booking is still rejected; only mid-week losses can produce an emergency card. Logged once per card per week.

**D22. Substitution details** — override O4, brief §3a. *Affects money, appearances and, from step 5, results.*
- Provisional rules:
  - A substitute chosen for a match is kept for the rest of the week while he is available, logged again each night (`continuing: true`).
  - The substitute inherits the booked result: if the injured wrestler was booked to win, the substitute wins.
  - A match dropped for lack of a substitute stays dropped for the rest of the week.
  - Candidates are active, available roster wrestlers not already on that night's card.
  - Until the booker AI exists (step 8), the default choice within a tier is the lowest ID.
- Open question: should a substitute inherit a booked *win*, or should the booker re-decide the finish?

**D23. Retainers in a wrestler's last week and while sidelined** — spec §5.6. *Affects money.*
- The spec excludes only suspended wrestlers from retainers.
- Provisional: a wrestler sidelined by injury is still paid his retainer, and so is one retiring at the start of next week (for his final week); he isn't paid from the week his retirement takes effect.

**D24. Attendance is a whole number** — spec §5.3. *Affects money.*
- The demand formula gives a real number. The tick requires an integer in [0, capacity] from the attendance model; the rounding rule (floor, round, or a draw) will be chosen with the step 6 demand model.

### Decided by the designer (2026-11-27)

Each decision is recorded with the question, the answer, and where it takes effect. Where the answer departs from the formula spec, the spec section is noted.

**D1. What counts as "a 5★ match"** — brief §3.7; spec §4.8, §11.2.
**Decision:** a match whose display rating is 5★, i.e. `starsRaw ≥ 4.875`. Constant `FIVE_STAR_DISPLAY_THRESHOLD = 4.875`. *Takes effect:* steps 5, 13.

**D2. Injury unavailability** — brief §3a; spec §6.4.
**Decision:** a Longevity drop ≥ 8 makes the wrestler miss the rest of that week (brief rule; an addition to the spec). Constant `INJURY_UNAVAILABLE_THRESHOLD = 8`. *Takes effect:* step 2 fixture, step 7.

**D3. Minimum card size** — brief §3a vs spec §7.2.
**Decision:** **4 matches** (spec §7.2), not the brief's 3. If 4 legal matches can't be filled even with same-alignment matches, it is logged as a roster-shortage emergency. Constant `MIN_CARD_MATCHES = 4`. *Takes effect:* steps 2, 8, 10.

**D4. Substitutes and refusal checks** — brief §3a.
**Decision:** substitutes booked mid-week get **no** refusal check; checks happen once, at card lock. *Takes effect:* steps 2, 9.

**D5. Longevity retirement threshold** — spec §1.1, §6.4, §0.
**Decision:** retire exactly when Longevity falls into F−, i.e. `L < 100/15` (6.6667), not the spec's literal 6.67. Implemented as the F− band edge (`BAND_EDGES[1]`), so "F− = done in that role" holds everywhere. *Takes effect:* steps 7, 10.

**D6. Rounding money to cents** — brief §3.8.
**Decision:** round half away from zero (after absorbing float error up to 1e-7 cents). Already implemented in `toCents` (`packages/engine/src/core/money.ts`).

**D7. RNG streams for terms the spec doesn't map** — spec §1.3, brief §3.2.
**Decision:** add named streams so no stream is shared across subsystems. Implemented: `relationship` (relationship creation §3.1, Affinity walk §3.3), `development` (development noise §6.1, Promoter Loyalty noise §6.6), `town` (popularity noise §5.8). Suspension effects and owner threat/payoff resolution (§4.12–4.13) use `refusal`; attendance noise uses `draw`. Total: 10 streams.

**D8. Mapping a 52-week year to months** — spec §5.1, brief §3a.
**Decision:** **4-4-5 quarters.** Each quarter has months of 4, 4 and 5 weeks (12 months/year). The big show is Saturday of week 4 of every month; in a 5-week month, week 5 is an ordinary loop week. December (weeks 48–52) has its big show in week 51, which is the annual tentpole. Flag `CALENDAR_MODE = '4-4-5'`. *Takes effect:* step 2.

**D9. Nights per wrestler in a big-show week** — spec §5.1.
**Decision:** **5 nights.** Saturday's big show replaces Monday's Town A show, so every town sees exactly one show per week; the spec's "+1 on big-show weeks" is treated as an error. *Takes effect:* step 2.

**D10. When double-cross recovery is decided** — spec §0 step 6 vs brief §3a.
**Decision:** **right after the night** of the double-cross (brief §3a); suspension or firing takes effect from the next night. Departs from spec §0's tick order. *Takes effect:* steps 2, 9.

**D11. Star Power timing within a week** — spec §6.5 vs brief §3a.
**Decision:** **accumulate and apply weekly.** Per-match gains and win/loss transfers are computed from frozen start-of-week Star Power and applied once at end of week (brief §3a). Departs from spec §6.5's "per match". *Takes effect:* step 7.

**D12. Payoff percentage in M1a** — spec §5.6, §7.1.
**Decision:** **archetype payoff %**: Old-Schooler 40%, Money Man 30%, Showman and Expansionist 35%. Fixed per owner, with no dial search (that's M1b). Other M1a dials stay at normal. *Takes effect:* steps 6, 8.

**D13. [CAL] constants with no starting value** — spec §4.5, §5.2, §5.3.
**Decision:** derive provisional values from the spec's stated intent and record each derivation in this file for review:
- `PROMO_VALUE`, `QUALITY_SCALE`: a neutral announcer (Promoter Loyalty 50) sells mostly in the opening and calls the finish.
- `PROMO_BASE`: the normal weekly promotion spend ($75).
- `APPEAL_SCALE`: profit-maximizing owners land at 40–80% circuit occupancy.

*Takes effect:* steps 5, 6.

**D14a. Veteran starting Star Power** — spec §2.2.
**Decision:** simulated warm-up.
- `typical_weekly_gain`: the average weekly Star Power gain of a main-event pair, measured in a short warm-up run of the generated world. The warm-up uses its own fixed seed derivation and is discarded.
- `card_rank_percentile`: the veteran's rank among the starting veterans by derived wrestler grades (0 = lowest, 1 = highest).

*Takes effect:* step 3, finalized once steps 5–7 exist.

**D14b. Card position in Promoter Loyalty drift** — spec §6.6.
**Decision:** card position is scaled from −1 (opener) to +1 (main event), evenly spaced by slot on that card, with the middle = 0. It is averaged over the week's appearances, so the term `0.03 × position` drifts at most ±0.03/week. *Takes effect:* step 7.

### Decided by the designer after the external review (2026-11-27)

**D15. When injuries are rolled and charged** — spec §6.4 vs D2 and brief §3a (review finding #1).
- Problem: the spec rolls injuries inside the weekly Longevity update, but D2 needs the injury known on the night so the wrestler can miss later nights. Implemented literally, one injury would be charged twice.
- **Decision:** rolled and charged on the night. A hit drops Longevity immediately and once; the weekly update has no injury term. → override O3. *Takes effect:* step 2 fixture, step 7.

**D16. Inverted bounds at generation** — spec §2.3 (review finding #5).
- Problem: noise on start and ceiling plus `floor = start − 15` can give a floor above the ceiling (e.g. start 55, ceiling 35, floor 40), which `core.dynamic_update` rejects.
- Options: cap floor at ceiling; cap start at ceiling; redraw the noise.
- **Decision:** `floor = min(start − 15, ceiling)`; a start above the ceiling is allowed and gets pulled down. → override O7. *Takes effect:* step 3, with forced fixtures.

**D17. Aging below the floor** — spec §2.3 (review finding #5).
- Problem: the aging Physicality ceiling can fall below the floor.
- Options: floor follows ceiling down; floor declines in parallel; ceiling stops at the floor.
- **Decision:** after each aging step, `floor = min(floor, ceiling)`. → override O8. *Takes effect:* step 3 / 7, with forced fixtures.

**D18. One authoritative rule set** — brief §0 (review finding #1).
- Problem: the brief says the formula spec wins on behavior, while D2, D9, D10 and D11 override it.
- **Decision:** a versioned overrides file, `design/m1a-overrides.md`, ranked above the spec and brief. The spec and brief are not edited; the overrides fold into their next revisions.

**B1. Game title** — design doc §1 (name conflict noted there).
**Decision (2026-11-27):** **Payoff: A Pro Wrestling Promotion Sim** (short form: *Payoff*). Replaces the working title "ProWrestling SIM", which clashes with an existing Steam game.
- Why: "payoff" carries three meanings in the game: 1950s per-night pay, paying off a feud, and the payoff table of the wrestlers' dilemma. The subtitle tells Steam browsers the genre, and "pro wrestling" stays searchable. Leading with "Payoff" keeps the distinctive, ownable word first.
- Checked (web search, not a trademark search): no game is titled "Payoff" or "Pro Wrestling: Payoff". Near names: *Payload* and *Payroll* (unrelated Steam games), WWE's event *Payback*.
- To do before a store page: a USPTO/EUIPO trademark search, plus domain and Steam name availability.
- Applied: the workspace is `payoff` and packages are `@payoff/*` (was `@pws/*`). The design documents in `/design` keep the old working title, since they are versioned source documents.

---

## Implementation decisions

**I1. Toolchain.** TypeScript **6.0.3** is pinned. TypeScript 7.0 (the native port) is the newest release, but it ships no JavaScript API, which typescript-eslint needs (peer range `<6.1`). pnpm 10 workspaces, Vitest 5, fast-check 4, ESLint 10 with typescript-eslint. Node: see I23.

**I2. Packages.** `@payoff/engine`, `@payoff/constants`, `@payoff/cli`, `@payoff/harness`. TypeScript sources are consumed directly through package `exports` (no build step); `tsx` runs scripts.

**I3. Purity is enforced, not just intended.** `engine` and `constants` compile with `types: []` and `lib: ES2023`, so no Node or DOM globals (`process`, `console`, `fs`, `TextEncoder`) type-check there. ESLint additionally bans `Math.random`, `Date`, `performance.now`, `process`, `console`, timers, `fetch` and every Node built-in import in those packages.

**I4. PRNG algorithm.** xoshiro128** (the 32-bit member of the family the brief names, "e.g. xoshiro256**"): fast in JavaScript without BigInt, with 128 bits of state per stream (period 2^128 − 1). Verified against the reference output for state {1, 2, 3, 4}.

**I5. Seeding (revised after review finding #3).** (Stream list: see D7.) A world seed is a non-negative safe integer; stream names must match `[a-z_]+`. Each stream's four state words are the first 16 bytes of SHA-256(`"payoff-rng-v2|seed=<decimal>|stream=<name>"`). The first version mixed the seed down to 32 bits, so different seeds could share an entire stream (seeds 27,475 and 48,253 had identical `talent` streams). The full-hash mapping makes that a 128-bit collision; a regression test covers the pair and checks 20,000 seeds × 10 streams for collisions. Streams stay independent, and adding a stream never perturbs existing ones.

**I6. Draws.** `nextFloat` gives 53-bit doubles from two outputs. `normal()` uses Box–Muller and returns one value per call (the pair's second value is discarded), so the four state words alone define the sequence. A formula draws a fixed number of values whatever its parameters (e.g. `core.dynamic_update` draws even when σ = 0), so a stream's position never depends on parameter values.

**I7. Determinism scope.** Results depend on `Math.log`, `Math.cos`, `Math.exp` and similar, which are deterministic for a given V8 build. The Node major version is therefore part of the "pinned engine build" (brief §3.3).

**I8. Run identity.** `ENGINE_VERSION = 0.2.0` (bumped from 0.1.0 for the new seeding; every run differs from 0.1.0), `RULESET_VERSION = formula-spec-0.3`; identity = (seed, scenario ID, engine version, ruleset version, constants hash).

**I9. World state shell.** In step 1, `World` = {identity, week, rng}. `createWorldShell` copies and freezes the identity, so later edits to the caller's object can't change the world's reported seed (review finding #4). `withRng(world, fn)` opens copies of the streams, runs `fn`, and returns a new world carrying the advanced states. The input world is never mutated. It is meant to be used once per tick, at the tick boundary, so a week opens one set of streams and commits them once.

**I10. Letter bands.** Edges are the doubles k × 100/15. Membership is by comparison, so a value exactly on an edge belongs to the upper band; A+ is closed at 100.

**I11. Non-finite values throw.** A NaN or infinity reaching a grade, standing value, money conversion or core formula throws instead of being clamped (brief §9.7). The test comparator treats non-finite values as equal only if identical (NaN never), so a fixture returning `Infinity` can't pass against a finite expectation (review).

**I12. Constants layout.** `constants.json` holds values only (clean diffs, simple hashing). `packages/constants/src/schema.ts` holds each key's spec section, [CAL] flag, description and valid range. `constants.md` is generated from both. Unknown keys are fatal too (they catch typos). All problems are reported together.

**I13. Which numbers are constants (designer-confirmed 2026-11-27).** `constants.json` holds:
- every constant the spec names (UPPER_CASE) or marks [CAL];
- every weight in the behavioral logits: cooperation (§4.4), announcer call/sell (§4.5), refusal (§4.12), threat compliance (§4.12) and double-cross (§4.12). These are promoted when those formulas are built (steps 5 and 9).

Other inline coefficients (e.g. the 0.6 in σ_up = SIGMA_BASE × (1 − 0.6 s)) stay in code, visible in each entry's `formulaText`. Any of them can be promoted later if calibration shows it needs tuning; the promotion is logged here.

**I14. Constants hash.** SHA-256 of canonical JSON (keys sorted, shortest round-trip number form), implemented in pure TypeScript and verified against `node:crypto`.

**I15. Registry.** Each entry is defined in the module that implements it (formulaText and compute together) and grouped by spec section in `registry/entries.ts`. `compute` uses method syntax so mixed entries share one registry; entry constants are typed as schema keys. Ids and sections are validated, and duplicate ids are rejected. Boundary cases for stochastic entries carry **scripted draws** (`ScriptedRng`) and fail if any scripted draw goes unused.

**I16. Grade and standing scales as entries.** `core.grade_scale` and `core.standing_scale` have spec ids, so they are registry entries with boundary cases alongside `core.dynamic_update` and `core.skewed_noise`.

**I17. Largest-remainder split (revised after review finding #2).** Payout weights are quantized to integers at a fixed scale (`PAYOUT_WEIGHT_SCALE` = 10⁶, i.e. millionths). Quotas and remainders are then computed exactly with BigInt quotient and remainder, so exactly equal remainders are detected as ties. The first version recovered remainders by float subtraction, so `split(2¢, [1, 3, 10])` gave `[0, 0, 2]` instead of `[0, 1, 1]`. Ties go to the lower index, so callers must pass recipients sorted by ID. A positive weight under half a millionth gets nothing. The function rejects negative, non-finite or over-scale weights, and a non-zero pool with no recipients or all-zero weights.

**I18. Cents type.** A branded integer type; −0 is normalized to 0; amounts outside the safe-integer range throw. `addCents` checks every partial sum, not just the result, so it can't silently lose a cent (review).

**I19. Estimates deferred.** The brief's layout lists estimates under `/core`, but step 1's list doesn't include them. `core.belief` (§1.6) will be built in the first step that consumes it (step 3 or 8).

**I20. fast-check time cap.** fast-check can shrink some double-valued counterexamples for minutes without converging (observed: 150,000+ shrinks). Unchecked, a failing property hangs CI. `vitest.setup.ts` caps every property run at 10 s and reports an interrupt as a failure, with the best counterexample found so far.

**I21. Generated docs.** `pnpm gen:docs` writes `docs/REGISTRY.md` and `packages/constants/constants.md`. `pnpm check:docs` (part of `pnpm check`) fails if either is stale.

**I22. CI.** `pnpm check` (`pnpm ci` is reserved by pnpm) = typecheck (each package with its own tsconfig) → lint → tests → docs freshness. `.github/workflows/ci.yml` runs it, on the Node version in `.nvmrc`. No git repository existed in the workspace, so nothing has been committed.

**I23. Node version (revised after review).** `engines` is `^22.13.0 || >=24.0.0`, matching the locked ESLint's own requirement (`^20.19 || ^22.13 || >=24`); the earlier `>=22` allowed unsupported 22.0–22.12. `.nvmrc` pins the tested patch, **22.23.5**, which CI uses. `.npmrc` sets `engine-strict=true`. Because results depend on V8's math functions (I7), the exact Node version will be recorded in every output's metadata from step 12 on, beside the run identity.

**I24. Dependency release age.** `pnpm-workspace.yaml` sets `minimumReleaseAge: 20160` (14 days). Every direct dependency is pinned to its newest release at least 14 days old: @types/node 26.6.6, ESLint 10.14.0, fast-check 4.10.2, typescript-eslint 8.72.2, Vitest 5.1.0; the others were already old enough. The reviewer's pnpm refused the original lockfile because 49 locked packages were under two weeks old. The policy also gives a compromised release time to be pulled before the project picks it up.

### Step 2

**I25. Event log and ledger live outside the world.** `tick` returns that week's events and ledger entries; the runner keeps them (the CLI writes them in step 12). The world holds `nextEventSeq` and `nextLedgerSeq`, so IDs are stable and contiguous across the run. Storing ever-growing logs inside an immutable world would mean copying them every week (quadratic over 30 years).

**I26. `world.week` counts completed weeks.** The next tick simulates week `world.week + 1`; a fixture can start at week 22 so its first tick is the worked week 23.

**I27. Hooks for systems not built yet.** `SimHooks` (`sim/hooks.ts`) has seams for booking, substitution choice, refusal checks, attendance, the match resolver, the injury roll and weekly Longevity drift. Step 2 builds the timing contract and ledger around them; each later step replaces one hook with the real system (the table is in the file). AI hooks get a `BookerView` of public information only; resolvers get the week's frozen inputs. Each hook gets its own named stream.
- Placeholder behavior: no refusals; matches go as booked; no injuries; lowest-ID substitute; no drift.
- A refusal returned by the hook throws until step 9 builds the owner responses.

**I28. Validation inside the tick.** The tick rejects:
- cards that don't match the calendar (missing or unexpected big card, wrong kind);
- illegal cards: a wrestler booked twice, a planned winner who isn't in the match, below the minimum at booking;
- booking a suspended, retired or off-roster wrestler;
- attendance outside [0, capacity] or not an integer;
- a match outcome whose winner isn't in the match.

Every week it also asserts that opening cash + Σ ledger = closing cash.

**I29. Settlement rounding.** Each ledger line is converted to cents once (D6). Gate is exact (attendance × price in cents). The payoff pool is rounded once, then split exactly. Retainers are one line per wrestler.

**I30. Constants schema additions.** Optional `integer` (validated) and `override` (e.g. `O3`, shown in `constants.md`) fields. Real ordering relations: card weights rise toward the main event; payoff, production and promotion dial levels are ordered; MIN ≤ MAX card size; price floor ≥ one price step.

**I31. Boundary-case types.** Expected values may state cents as plain numbers (`Unbrand<O>`).

**I32. Fixture territory.** 5 towns, 14 wrestlers (7 faces, 7 heels), showman owner, fixed $1.50 price. The brief says "~10 wrestlers", but a 6-match card needs 12 plus a spare for the worked week's substitution.

**I33. Benchmark (stand-in hooks, no match model yet).** 1,560 weeks (30 years) in 188 ms: about 70,800 events and 160,700 ledger entries. Single worker, in-memory (no output files), Node 22.23.5, 4-core cloud container. This times the tick skeleton only; the brief's 1–2 s per world target applies once the match model and ratings exist.

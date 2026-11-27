# ProWrestling SIM — M1a Build Brief (v1.1)

*Handoff for an AI coding tool (Claude Code, Codex, or similar). Goal: build **M1a, the headless world** — a deterministic simulation of one 1950s wrestling territory, run for decades with no player and no UI, producing data and a calibration report.*

**v1.1 changes (after review):** document roles and a two-tier ambiguity rule (§0, §9); a weekly timing table with a worked disrupted week (§3a); a precise replay/run-identity definition with RNG state inside the world state (§3); raw vs. display star ratings and integer-cent money (§3); restricted AI views to protect fog of war (§3); registry metadata kept with executable rules plus constants validation (§4); build order with a real smoke test and a full-week ledger fixture early (§6); forced fixtures for every refusal and recovery branch (§6, §8); calibration metric definitions (§7a); summary vs. full-trace output modes and benchmark reporting (§7); revised definition of done with structural assertions vs. target measurements (§10).

---

## 0. The documents and their jobs

| Document | Owns |
|---|---|
| `design/milestone-1-formula-spec.md` (**v0.3**) | **Simulation behavior:** every formula, constant, rule and target |
| `design/m1a-build-brief.md` (this, **v1.1**) | **Implementation:** scope, architecture, build order, deliverables, timing contract |
| `design/prowrestling-sim-design-doc.md` (**v0.9**) | **Intent:** why the game works the way it does; context only, not formulas |

- If the brief and the formula spec disagree on simulation behavior, **the formula spec wins.**
- If the documents disagree on **scope** (what's in M1a), **stop and surface the conflict**; don't pick one.
- Check that the files at those paths are the stated versions before starting.

---

## 1. What M1a is

A command-line program that:
1. Generates a 1950s territory from a seed (one promotion, five towns, a roster, staff, a talent pool).
2. Simulates it week by week on the authentic loop (5 shows/week, monthly big show, December tentpole) for up to 30 years, with every role run by AI.
3. Writes outputs (full traces for selected runs; summaries for harness runs).
4. Runs a **statistical harness** across many seeds and produces a **calibration report** against Formula Spec §11.2, using the metric definitions in §7a.

### In scope (Formula Spec §13, M1a)
Character generation; wrestler and staff grades; relationships (heat, affinity, cooperation memory); the four-phase match dilemma; announcer call/sell; finish types; per-show allocation; star ratings; blown finishes; backstage refusals and recovery; segments; the calendar and loop; appeal, demand, attendance, buzz, town popularity; revenue, costs, cash and folding; development, payoffs, Do Business, Longevity, Star Power (incl. win/loss transfer), Promoter Loyalty, Organization Prestige; simple fog-of-war estimates; M1a AI (owner budget rule, greedy booker, announcer); talent arrivals, retirements, departures; Method B scoring; outputs; harness.

### Out of scope (do not build)
Any UI. A player. TV, titles, rivals, the alliance, affiliations, managers, employees, turns, debt/receivership, the outside world, other eras. **M1b features:** Kalman beliefs, ceiling inference, Monte Carlo booking, owner dial search. A save-game database (in-memory state plus file outputs is enough for M1a).

---

## 2. Stack

- **TypeScript** (strict mode), **Node** (current LTS)
- **pnpm workspaces** monorepo
- **Vitest** for tests; **fast-check** for property tests
- No runtime dependencies beyond small, well-known utilities. **No randomness or time from the environment** (no `Math.random`, no `Date.now` in simulation code).
- Outputs as **CSV** and **JSON**; calibration report as **Markdown**.
- Harness may run worlds in parallel worker processes (each world is independent and deterministic).

### Repository layout
```
/design          # the three source documents, at the paths named in §0
/packages
  /engine        # pure simulation: state, tick pipeline, all formulas (no I/O)
    /src
      /core      # rng, grades, standing, dynamic update, skewed noise, estimates, money
      /registry  # registry framework + entries, grouped by spec section
      /model     # types: World, Character, Relationship, Promotion, Town, Card, Match, Event...
      /gen       # world and character generation
      /sim       # weekly tick, calendar, shows, matches, refusals, recovery
      /ai        # owner, booker, announcer, wrestler policies (M1a), each taking an AIView
      /econ      # appeal, demand, attendance, buzz, popularity, revenue, costs
      /dev       # development, payoffs, DB, longevity, star power, loyalty, prestige
      /score     # Method B
  /constants     # constants.json + constants.md — the ONLY place tunable numbers live
  /cli           # `sim run`, `sim harness`, `sim replay`; all file I/O lives here
  /harness       # multi-seed runs, metric computation, calibration report
/docs
  DECISIONS.md   # every ambiguity resolved, in two sections (see §9)
  REGISTRY.md    # generated: every registry entry with id, spec section, formula text, constants
```

---

## 3. Architecture rules

1. **The engine is pure.** `tick(world, config) → { world', events }`. No file, network or clock access inside `/engine`.
2. **RNG state lives in the world state.** One seeded PRNG per world (e.g., xoshiro256**), split into **named streams** (talent, match, longevity, draw, ai, belief, refusal) per Formula Spec §1.3. Each stream's state is part of `World` and is returned updated by `tick`. Calling `tick` twice on the same input produces the same output. Never share a stream across subsystems. Iterate collections in stable order (sort by ID).
3. **Run identity and replay.** A run is identified by **(seed, scenario ID, engine/ruleset version, constants hash)**, recorded in every output. "Byte-identical" means identical outputs for the same run identity on a pinned engine build. `sim replay --week W` = rebuild the world from week 0 under the same run identity and emit **week W's events and closing state**.
4. **Stable IDs.** Every character, promotion, town, venue, match and event has a stable, unique ID from creation. Characters keep their ID for life.
5. **Append-only event log.** Every meaningful happening (debut, signing, match result, refusal, owner response, double-cross, recovery action, injury, suspension, retirement, release, departure, big gate, feud blowoff, fold) is a typed event with week, night, participants and values. The future news media and inbox are built on this log.
6. **Sparse, lazy relationships.** Relationships exist only after first interaction (Formula Spec §3.1). Store them keyed by the sorted pair of IDs, with per-direction fields where the spec says so.
7. **Three star values, named explicitly:**
   - `M_out` — raw match quality (Formula Spec §4.8)
   - `starsRaw` — the unrounded star rating; **every downstream rule uses this** (heat spend, buzz, Star Power, Prestige, scoring)
   - `starsDisplay` — rounded to the nearest ¼★, for output and display only
   - **For targets and milestones, "a 5★ match" means `starsDisplay = 5` (i.e., `starsRaw ≥ 4.875`).** [provisional — see §9]
8. **Money in integer cents.** All amounts are computed in floating point, then **converted to integer cents at each settlement event** (nightly and weekly). Talent payoff splits use the **largest-remainder method** so the parts sum exactly to the pool. The ledger is in cents and must always balance.
9. **Restricted AI views (fog of war).** AI policies receive an `AIView` containing only their **estimates** (Formula Spec §1.6), public records (results, Do Business, Star Power, finances they'd know) and their own state — never true hidden grades or heat Bases. True values are used only by resolvers (match, draw, development) and debug exports. **Test:** changing a hidden true grade while holding the AIView fixed leaves the AI decision unchanged.
10. **Timing.** Follow §3a exactly. "Previous-tick inputs" in the spec is made precise by the timing table.

---

## 3a. The weekly timing contract

All values listed as **frozen** are read from the start-of-week state for the whole week, so a Friday result never changes Monday's draw.

| When | What happens | Reads | Writes |
|---|---|---|---|
| **Start of week** | Retirements and departures from last week take effect; talent arrivals; unsigned expiries | Start-of-week state | Roster, pool |
| | Owner decisions (dials monthly; hiring/releases weekly) | Owner's AIView | Dials, roster |
| | Booker builds the week's loop card (+ big-show card in big-show weeks) | Booker's AIView | Proposed cards |
| | **Backstage refusal checks** and owner responses (Formula Spec §4.12) | Start-of-week state, owner's AIView | Final cards, costs, flags |
| | **Cards lock** for the week | | Locked cards |
| **Each show night** (Mon–Fri loop; Sat big show in week 4) | Attendance | **Frozen:** heat, buzz, popularity, Star Power, Prestige, promo spend | Attendance |
| | Segments, then matches in card order | **Frozen** grades and relationships; that night's dilemma and call/sell draws | Match results, nightly accumulators (stars, choices, minutes worked, wins/losses) |
| | **Injuries** that occur this night | | Longevity drop; if drop ≥ `INJURY_UNAVAILABLE_THRESHOLD` (8) the wrestler misses the rest of the week [provisional] |
| | **Double-cross recovery** decision (Formula Spec §4.13), right after the night | Owner's AIView | Suspension/firing effective **from the next night**; make-it-right recorded |
| | **Substitutions** for unavailable wrestlers on later nights: legal-card fallback (same-alignment match, or drop the match; card may shrink to a minimum of 3) [provisional]; substitutes do not trigger new refusal checks | | Adjusted cards for remaining nights |
| | **Nightly settlement** (in cents): gate, concessions, payoffs to that night's card, rent, travel, production | Night results | Ledger, cash |
| **End of week** | Heat: one update per pair (buildup from the week's chapter, then spend; if a pair had loop matches and a blowoff the same week, buildup first, then the blowoff spend) | Week's accumulators | E |
| | Star Power (per-match gains and transfers accumulated through the week, applied here), development, payoffs, Affinity, cooperation memory, Do Business, estimates | Week's accumulators | Ratings |
| | Buzz and town popularity (each town once) | Week's results | Buzz, popularity |
| | Organization Prestige | Week totals | Prestige |
| | **Weekly settlement** (in cents): retainers (not for suspended wrestlers), staff, promotion, overhead, refusal payoffs, make-it-right costs | | Ledger, cash |
| | **Fold check:** cash < 0 → promotion folds; write a settlement record and end the run as a valid terminal outcome | Cash | Terminal state |
| | Weekly drift: Longevity, Promoter Loyalty, Affinity reversion, precedent decay, Star Power decay, other decay terms | | Ratings |
| **Week 52** | Year-end scoring snapshots | | Scores |

**Calendar specifics:** the monthly big show is Saturday of week 4 in Town A and replaces that week's Monday Town A show. **December's big show is the annual tentpole (it replaces, not supplements, the December big show).**

### Worked week with a disruption (reference fixture)
Week 23, not a big-show week. The booker's card has six matches; the main event is Dolan (face) vs. Sabre (heel), Sabre booked to lose by DQ.
1. **Start of week:** refusal check on Sabre (main event, DQ loss → stakes 0.3 × 0.3 = 0.09). No refusal. Cards lock.
2. **Mon–Wed (Towns A, B, C):** attendance uses the frozen start-of-week values. Each night: segments, matches, settlement. Sabre and Dolan each accrue 3 appearances.
3. **Wednesday:** a midcard wrestler suffers an injury drop of 11 (≥ 8). He misses Thursday and Friday.
4. **Thu–Fri (Towns D, E):** the booker substitutes using the legal-card fallback; the substitute match runs. Attendance still uses frozen values.
5. **End of week:** Dolan–Sabre heat updates **once**, from the week's average stars and segment; buzz and popularity update once per town; each wrestler's Star Power reflects all their matches; retainers are charged **once** per roster wrestler.
6. **Checks:** five towns each saw one show; Dolan and Sabre each worked 5 nights; the injured wrestler worked 3; every cent of every night reconciles in the ledger.

---

## 4. The formula registry

Every formula becomes one **registry entry**, with its documentation kept alongside its code.

```ts
// packages/engine/src/registry/types.ts
export interface RegistryEntry<I, O> {
  id: string;               // e.g. "rel.heat.weekly_buildup" — matches spec ids where given
  specSection: string;      // e.g. "3.2"
  description: string;      // one plain-English sentence
  formulaText: string;      // human-readable formula, as in the spec; defined in the same file as compute
  constants: string[];      // keys into constants.json
  compute: (input: I, c: Constants, rng?: RngStream) => O;
  boundaryCases: Array<{ input: I; expected: O | ((o: O) => boolean); note: string }>;
}
```

- **Keep `formulaText` and `compute` together** in one file, and give every important entry **boundary cases** that run as tests (e.g., heat reset exactly at 2★ and 5★; refusal stakes for each finish type). If behavior changes, the boundary cases must change with it.
- **Constants:** tunable values live only in `/constants/constants.json`, each documented in `constants.md` (spec section, `[CAL]` or not). **Validate at startup:** missing keys, non-numeric values, out-of-range values, and inverted relationships (e.g., a floor above a ceiling) are fatal errors. Structural arithmetic, IDs and array indexes stay in code.
- Generate `docs/REGISTRY.md` from the registry (id, section, description, formula text, constants with current values).

---

## 5. Data model (minimum)

- **World:** week, RNG stream states, run identity, promotion, towns, characters, relationships, event log.
- **Character:** id, name, birth week, source (school / other / veteran), core traits {start, floor, ceiling}, alignment leans, roles {wrestler?, owner?, booker?, announcer?} with role grades, status (active, injured-this-week, suspended, retired, departed, released), refusal precedent, history references.
- **WrestlerState:** grades (Physicality, Persona, Storytelling, Face, Heel, Longevity, Promoter Loyalty, Do Business) with value/floor/ceiling where applicable; Star Power; alignment; career matches; appearances (rolling and lifetime); pay history.
- **Relationship:** pair key; heat Base B; exponent E; affinity (each direction); cooperation memory (each direction); program state; story-angle timer.
- **Promotion:** id, owner/booker/announcer IDs, roster, cash (cents), Organization Prestige, dials, archetype.
- **Town / Venue:** population, capacity, rent, buzz, popularity, show history.
- **Card / Match / Segment:** per Formula Spec §4.1 and §4.7, including allocation shares, finish type, refusal/bluff flags, `M_out`, `starsRaw`, `starsDisplay`.
- **Estimate:** per (observer, target, attribute): persistent error draw and observation count.
- **AIView:** a read-only projection for each AI role (estimates + public records + own state).
- **Event:** id, week, night, type, participants, payload.

---

## 6. Build order (each step is one reviewable change)

Each step ends with its tests passing. Don't start a step until the previous one's tests pass. **Stop after step 1 for review** (§11).

| # | Step | Done when |
|---|---|---|
| 0 | **Scaffold:** monorepo, TypeScript strict, Vitest, lint, CI script | Toolchain runs |
| 1 | **Core + smoke test:** seeded RNG with named streams (state in world), grade scale and letter bands, standing helpers, `core.dynamic_update`, `core.skewed_noise`, money (cents + largest remainder), registry framework, constants loader **with validation**, REGISTRY.md generator | **Smoke test passes:** loads the pinned constants; executes at least one real registry entry with its boundary cases; proves that drawing from one named stream leaves another stream's sequence unchanged; property tests for ranges, band edges and noise skew |
| 2 | **One complete week (fixture):** a tiny hand-built world (5 towns, ~10 wrestlers, fixed staff, a fixed card with a stub match resolver) run through the calendar, attendance, appearance pay, retainers and the closing ledger, following §3a | The **worked week** in §3a passes: 5 appearances counted per booked wrestler, each town visited once, retainers charged once, the injury/substitution path works, the ledger balances to the cent |
| 3 | **Generation:** characters by source (incl. per-person boom/bust), wrestler and staff grade derivation, veteran fast-forward, a starting world | Same run identity → identical world; distribution tests on generated traits |
| 4 | **Relationships:** creation, heat buildup/spend/staleness/decay, affinity, cooperation memory | Unit tests and boundary cases; property: E ≥ 0, Heat ≥ 1 |
| 5 | **The match:** phases, base quality, dilemma (AI cooperation), announcer call/sell, multipliers, allocation, result and stars, finish types, blown finish, individual performance, segments; replaces the stub resolver | Fixtures run with **structural assertions** (valid ranges, finish rules, no-contest handling); target measurements reported, not required |
| 6 | **Economy:** appeal, demand/attendance, buzz, town popularity, revenue, costs, fold check and settlement record | One simulated month reconciles to the cent; folding produces a valid terminal state |
| 7 | **Ratings over time:** development, payoffs, Do Business, Longevity, Star Power (incl. win/loss transfer), Promoter Loyalty, Organization Prestige | Unit tests; property: grades in [0, 100], standing ≥ 0 |
| 8 | **M1a AI (via AIViews):** owner budget rule, greedy booker, announcer | A 1-year run with legal cards every week; **AIView invariance test** passes |
| 9 | **Refusals & recovery:** trigger, stakes, refusal logit, four owner responses, bluff → double-cross, precedent, five recovery options, archetype policies | **Forced fixture for every branch** (§8) passes; then seeded rate checks run |
| 10 | **Talent flow:** arrivals, unsigned expiry, retirement, off-map departures, releases; roster-shortage handling | When talent is short, the engine takes a legal, documented action (smaller card, same-alignment matches) and logs it |
| 11 | **Scoring:** Method B for owner, booker, announcer, wrestlers | Unit tests incl. 100→200→200 = 100% and 100→100→200 = 50% |
| 12 | **CLI & outputs:** `sim run`, `sim replay`, output modes (§7) | Replay reproduces week W exactly; outputs record run identity |
| 13 | **Harness & calibration report:** metrics per §7a; summary mode; parallel workers | Report generates with every §11.2 measure reported **or marked unavailable with a reason** |

---

## 7. Outputs and performance

**Two output modes:**
- **Full trace** (for selected seeds, regression seeds and replay): `shows.csv`, `matches.csv`, `characters.csv` (weekly snapshots incl. estimates), `relationships.csv`, `refusals.csv`, `ledger.csv` (cents), `events.jsonl`, `summary.json`.
- **Summary** (harness default): per-seed metric rows (`harness.csv`) and `summary.json`; no weekly snapshots of every character and pair.

Every output records the run identity (seed, scenario, engine/ruleset version, constants hash).

**Performance:** volume is roughly 46,800 matches per 30-year world (≈ 4.7 million for 100 seeds). Targets: **summary mode ≈ 1–2 seconds per 30-year world**; the 100-seed harness in a few minutes using parallel workers. **Report every benchmark with the machine, worker count and output mode.** Full-trace exports are benchmarked separately.

---

## 7a. Calibration metric definitions

Every metric in the report states its **unit, numerator, denominator, eligible cohort, observation window and handling of incomplete runs**, and shows **counts alongside rates.** If a seed has no eligible observations, the metric is marked **unavailable** for that seed.

| Metric | Definition |
|---|---|
| Star distribution | Per completed match (excl. no contests), ordinary loop shows; `starsDisplay` |
| 5★ rate (territory-wide) | 5★ matches / completed matches, all shows |
| **Perfect card (tentpole)** | Eligibility fixed **before the show:** promotion in the top decile of Prestige among seeds at that year, year ≥ 5. Rate = eligible tentpoles with ≥ 2 matches at `starsDisplay = 5` / eligible tentpoles; report the count of eligible tentpoles. Kept separate from the territory-wide 5★ rate |
| Concentration | Big shows where the booker concentrated ≥ 80% of focus on the main event, non-elite promotions: share with a 5★ main event, plus undercard average vs. the same promotion's unconcentrated big shows |
| **Backstage refusals** | Refusals / eligible refusal checks (by Do Business band); also refusals per territory-year |
| **Double-crosses** | Double-crosses / called bluffs; plus unannounced double-crosses / completed matches; plus per territory-year |
| Blown finishes | No contests / completed matches |
| **Careers** | Per wrestler, by source; exits split into **retirement, release, off-map departure, fold**; careers active at the horizon are **censored** (survival analysis, e.g., Kaplan–Meier median); report appearances per wrestler-year alongside career length |
| "Other" recruits | Of **signed** recruits: share reaching top-quartile Star Power; unsigned expiries reported separately |
| Occupancy | Attendance / capacity, by town and circuit-wide, at fixed prices and with owner pricing |
| Heat | Pre-blowoff Heat and its effect on match quality and draw; E before vs. after blowoff |
| Feuds | Weeks from program start to blowoff; share ending by staleness |
| Top Star Power | Year ≥ 3, territories with ≥ 10 eligible wrestlers: top-1 / median of top-10; main-event share per wrestler |
| Town popularity | Distribution by town and year; change after double-cross events |
| **Survival** | Folds are valid terminal outcomes with settlement records; survival curve by owner archetype and Business Sense; **roster shortages and emergency cards reported separately** from survival |

**Diagnosis:** for each missed target, list **candidate drivers and supporting evidence** (not "the constants responsible"). Causal claims require a **controlled rerun** (change one constant, same seeds) and should say so.

---

## 8. Testing requirements

- **Unit:** every registry entry, including its boundary cases.
- **Property (fast-check):** dilemma ordering; grades ∈ [0, 100]; standing ≥ 0; E ≥ 0; Heat ≥ 1; popularity ∈ [0, 100]; ledger always balances; payoff splits sum exactly to the pool.
- **Timing:** the §3a worked week.
- **AIView invariance:** hidden-grade changes don't change AI decisions with a fixed view.
- **Forced branch fixtures (refusals & recovery):** for each of the four owner responses and each of the five recovery options, force the branch and assert: proposed card, the wrestler's refusal, the owner response, the **final legal card**, the cost (in cents), and every persistent effect (precedent, Do Business, Promoter Loyalty, popularity, suspension status). Then run seeded rate checks.
- **Fixtures with two kinds of assertions:** average card, perfectly prepared tentpole, concentration, risky heel. **Structural assertions** (must pass on day one: ranges, rules, legal cards, correct branch behavior) vs. **target measurements** (reported; tuning improves them later).
- **Determinism/replay:** same run identity → byte-identical outputs.
- **Regression seeds:** a fixed set (e.g., 10 seeds) run to 30 years in CI; plus the wider harness.

---

## 9. Rules for the AI coder

1. **Two tiers of ambiguity:**
   - **Routine implementation details** (column order, file layout, internal data structures, naming): resolve them yourself and log briefly in `docs/DECISIONS.md` under *Implementation decisions.*
   - **Ambiguities that change simulation outcomes** (anything affecting injuries, careers, money, refusals, recovery, timing, folding, AI behavior, metrics): **do not silently settle them.** Implement a clearly labeled **provisional rule** behind a named constant or flag, log it under *Needs designer decision* in `DECISIONS.md` (what's ambiguous, the options, what you chose provisionally, which spec section), and list it at the next checkpoint.
   - Rules already marked **[provisional]** in this brief belong in *Needs designer decision* from the start.
2. **Don't invent mechanics** beyond the spec.
3. **Don't silently tune.** Constants change only in `constants.json`, with the change noted in `DECISIONS.md` or the calibration report. Initial values come from the spec.
4. **Cite the spec.** Every registry entry carries its spec section.
5. **Keep the engine pure and deterministic** (§3).
6. **Small steps.** One build-order step per change; tests green before moving on.
7. **Surface problems early.** If a formula produces nonsense (out of range, runaway values, NaN), stop and report it with a minimal reproduction rather than patching around it.

---

## 10. Definition of done for M1a

- All build steps complete, tests green.
- A **fixed regression seed set** reaches the requested horizon (30 years) or ends in a **valid fold with a settlement record**; the wider harness likewise.
- `sim replay` reproduces any week exactly for a given run identity.
- **Cash reconciles to the cent** for every run.
- The calibration report covers **every** Formula Spec §11.2 measure, each reported or marked unavailable with a reason, with counts and denominators.
- **Structural assertions pass** for all fixtures; target measurements are reported.
- `docs/REGISTRY.md` lists every formula; `docs/DECISIONS.md` lists every decision, with *Needs designer decision* items clearly separated.

**Meeting the calibration targets is not part of M1a's definition of done.** Tuning is the next phase, done with the designer using the report.

---

## 11. Prompt to start the build

> You're building M1a of a wrestling business simulation: a deterministic, headless TypeScript engine. First confirm that `/design` contains the formula spec v0.3, the design doc v0.9 and this build brief v1.1. Read the build brief fully, then the formula spec (authoritative for every formula and constant), then skim the design doc for intent. Follow the build order in brief §6, one step at a time, keeping all tests green, and follow brief §3a (timing) and §9 (ambiguity rules) strictly. Build **steps 0 and 1 only**, then stop and report: (1) the actual smoke-test output; (2) what you built; (3) every entry in `docs/DECISIONS.md`, with *Needs designer decision* items listed first; (4) anything in the documents that looked inconsistent.

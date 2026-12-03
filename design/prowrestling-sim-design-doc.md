# ProWrestling SIM — Design Doc (v0.9)

*Pre-coding design. Captures decisions from the Q&A sessions (Nov 25–26, 2026). Items marked **[ASSUMPTION]** were proposed defaults Josh didn't explicitly confirm. Open questions are listed at the end. Goal: complete the full spec, gut-check it against real history, and get feedback before building.*

**v0.9 changes (after concept review):** first beta = the owner season, with a revised milestone order (§22); delegation mandates & softer override penalty (§15); backstage refusals & double-cross recovery (§12); per-town popularity (§17); the outside world (§18); player experience: era-specific news media, era-specific inbox, starter scenarios, milestones, difficulty (§23); one local title in the first beta (§14); name conflict noted (§1).
**v0.8 changes (after external review):** authentic weekly loop & pay model (§17); heat Base always above 1 (§12); wins/losses move Star Power; finish types; per-show resource concentration; the perfect card as an annual tentpole (§12); career score Method B (§5); M1a/M1b staging (§22).
**v0.7 changes:** Relationship records & lazy initialization (§4); recursive affiliations (§13); Employees (§11b); loans/trades generalized (§18); buyout premium scaling (§19); champion leaving with your title (§14); leaderboard & sharing (§20); market thesis (§1); technical architecture (§21); build plan & Milestone 1 scope (§22).
**v0.6:** longevity & career ladder, character creation, world setup, manager grades, multi-person matches, alliance title system, rivalry momentum & weapons, balance sheet.
**v0.5:** spine, decision card, random-walk rule, delegation flow, finances & receivership, booth × ring, affiliations, managers, persistence.
**v0.4:** standing ratings, transfer table, Booker & Commentator grades, commentator choices, payoff display, no-contest rule.
**v0.3:** characters & core traits, skill model, metrics, Organization Prestige, talent market, lifespan, owner grades, prisoner's dilemma, Do Business.
**v0.2:** principles, Face/Heel, Championships, alliance title.

---

## 1. Vision & Market Thesis

A business-and-booking simulation of professional wrestling. No match graphics. Core fantasy: **"Can I put on the perfect card — a cluster of five-star matches — with the talent I can hire and develop?"**

**Market thesis (Josh):** wrestling fans will respond to **authenticity**, buoyed by the **depth and rigor of the math**, as long as the game includes the killer features, offers **many older/historical scenarios**, and **isn't tied to a real-life brand.** Precedent: deep fictional-universe wrestling sims (e.g., Total Extreme Wrestling) have a dedicated audience; study that landscape during the feedback phase.

Commercial intent: **Steam**, with expansion packs. The game ships commercially **when it is done**; before that, beta and demo versions. **Name note:** a text-based booking sim called *Pro Wrestling Sim* has been on Steam (Early Access) since March 2021, so "ProWrestling SIM" is a working title; a distinct name is needed before a store page. Long-term dream: a **shared online world** (MMORPG-style); the data model should not preclude it.

**Killer features:**
- Play as *any* individual in a living world
- A recursive role hierarchy: do any job yourself or delegate it
- One central character across many roles, climbing the ladder; D&D-style persistence across saves
- Eras that play as genuinely different games, with evolving history
- Rivalry mode: wars ending in acquisition or buyout
- Going independent from the alliance (even with its champion)
- Championships as legacy assets with unbounded prestige
- Layered pairwise prisoner's dilemmas with explicit, visible payoffs
- A real balance sheet: sell or borrow against your assets
- Transparent, rigorous math
- Country expansion packs (e.g., Japan)

---

## 2. Design Principles

- **Everything is formulas,** defined in a central **formula registry** (§21); formulas feed each other. Aim: close to mathematically rigorous.
- **Dynamic ratings = directional drivers + random walk** (default for all ratings).
- **Lagged cross-formula inputs** **[ASSUMPTION]**.
- **Transparent rules, hidden inputs.**
- **Control everything, delegate the rest** (gameplay, world setup, character creation).
- **Skill model:** `Outcome = f(decisions, true hidden inputs) + noise`. Skill controls **fog** and **noise**; noise is **downward-skewed with an upside tail.**
- **Universal decision card:** You / The work / The organization / Your boss, with fog as uncertainty.
- **Two layers per entity:** bounded **grades** (A+ to F− **[ASSUMPTION]**) and an unbounded, decaying **standing rating.**
- **Nominal values across eras** for standing; scoring is growth-based.
- **Era settings are soft bounds.**

---

## 3. Core Structure

### The spine (always exists; each delegates to the next)
```
Owner  →  Booker  →  Announcer  →  Wrestler  →  "Work it out in the ring"
```
- Plus **Managers** (on-air, optional) and **Employees** (off-air staff, optional, not playable).

### Delegation
- Constraint is **player attention.** Delegates are independent characters with their own ratings and metric.

### Fog of war
- Shrinks with a wrestler's career record.

---

## 4. Characters & Relationships

- Persistent entities; **roles are hats.** **Core traits** + **role grades derived on entry.**
- **Core traits:** Athleticism · Constitution · Charisma · Creativity · Business Sense · Work Ethic · Loyalty · Ego.

### Standing ratings
Title: Prestige · Promotion: Organization Prestige · Owner: Reputation · Booker: (TBD) · Commentator: Legendary · Wrestler/Manager: Star Power · Affiliation: Star Power **[ASSUMPTION]**.

### Role Longevity & the career ladder
- Every role has a **Longevity** grade with role-specific drift (fast for wrestlers, slowest for owners). **F− = done in that role**; you can then **move up the ladder**, carrying standing via the **relevance-weighted transfer table** (draft values in v0.6).
- **At the top:** sell and retire, or retire/die unsold (AI successor **[ASSUMPTION]**); either way the player can take over with a **new character.**

### Character creation
| Method | Potential | Self-fog |
|---|---|---|
| Point-buy (full control) | Lower; can't reach A− or higher | None |
| Archetype | Higher | Yes |
| Rolled (true random) | **Highest** | Yes |

### Relationships
- **Conceptually, every character has a relationship with every other character.** In practice, relationships are **sparse and lazily created**: **no value exists until two characters first interact**; at first contact it's rolled from both characters' traits plus natural chemistry, then evolves by formula.
- **One Relationship record per pair,** with three formula-driven values:

| Value | Meaning | Drives |
|---|---|---|
| **Heat** | Crowd investment in their on-screen conflict | Match quality, draw |
| **Affinity** | Real off-screen bond | Cooperation odds, group cohesion, breakups |
| **Cooperation History** | How they've treated each other in past dilemmas | Grudges, trust, global Do Business |

### Persistence across saves (tentative)
- Characters can be carried into new saves; **standing carries nominally; grades carry raw.**

---

## 5. Scoring & Metrics

| Role | Metric |
|---|---|
| Owner | Profit |
| Booker | Organization Prestige |
| Commentator | Match quality |
| Wrestler | His own performance quality |
| Manager | His own Star Power |

- Score = **Method B: the average, across all years of the career, of how far the metric sits above the starting baseline, relative to that baseline** (`(1/T) Σ (X_y − X_0) / max(|X_0|, floor)`). Rewards building early and sustaining it. Flows (profit, performance) are annual sums; stocks (Prestige) are year-end values.

---

## 6. World & Setup

- Real geography; fictional promotions, people, venues. Region → City → Venue. Base game US **[ASSUMPTION]**; countries as expansions.
- **World setup:** everything editable; presets and procedural generation fill the rest.

---

## 7. Time, History & Eras

- Weekly turns; hybrid history; six eras (1948–present); soft-bound era settings; kayfabe era-only **[ASSUMPTION]**; unlocks via performance.

---

## 8. Wrestlers

- **Grades:** Physicality, Persona, Storytelling, Face, Heel, Longevity, Promoter Loyalty, Do Business. **Standing:** Star Power.
- Development: similar-or-better opponents raise grades. Longevity: downward-drift random walk; F− = retired.

---

## 9. Owner
- Grades: Talent Evaluation · Negotiation · Promotion · Financial Management · Locker Room Leadership. Standing: Reputation. **Alliance Standing** grade.

## 10. Booker & Commentator
- **Booker:** Match Making · Long-Term Planning · Talent Evaluation (creative) · Crowd Reading · Locker Room Management.
- **Commentator:** Framing · Selling the Story · Credibility · Damage Control · Star Making · Promoter Loyalty. Standing: Legendary. Per-phase 2×2: booth dilemma × call vs. sell.

## 11. Managers
- One role with styles (Mouthpiece, Mastermind, Valet, Enforcer, Mentor). Metric: own Star Power. Dilemma with client. Grades: Mic Work · Ringside Presence · Scheming · Client Development · Talent Spotting.

## 11b. Employees
- **Off-air staff, optional, not mandated by the game.** Each has a **cost**, a **skill set**, and provides **boosts, buffs and multipliers.**
- **Full characters** (core traits, relationships, Longevity, history) drawn from the same population (e.g., a retired wrestler becomes a road agent), but **not playable**: no metric, no dilemmas, no career score. **The staff role narrows which attributes and activities are relevant.**
- Examples: Road Agent (cooperation odds, lower blown-finish risk), Scout (clears fog on prospects), TV Producer (ratings, segment effectiveness), Business Manager (financial efficiency), Head Trainer (rookie growth), Referee (blown-finish risk, chaos), Doctor (slows Longevity decline, injury recovery), Publicist (buzz, Org Prestige).

---

## 12. Matches

- Heat = Base ^ Exponent. **Every Base is above 1** (≈1.02 slow builder to ≈1.25 natural rivalry), so building always raises heat; weak chemistry just builds slowly. Feuds go stale through overexposure/over-long runs, not through bad chemistry. Buildup has diminishing returns; heat updates once per loop week; a planned blowoff always spends at least half the heat; strong feuds matter a lot (≈+25% blowoff quality and ≈+45% draw for a well-built six-week feud at typical chemistry).
- **Finish types:** clean, dirty (cheating win), DQ/count-out. Screwy finishes preserve heat (the territory way to extend a feud) but cost crowd goodwill and transfer less fame; clean finishes pay feuds off.
- **Wins and losses move Star Power:** the winner gains and the loser loses, scaled by finish type (clean most; DQ protects the loser) and by the Star Power gap (upsets swing more). Putting someone over is a real transfer of fame.
- **Per-show resource concentration:** announcer focus, production and hype are finite per show and allocated across matches. Concentrating them on the main event can lift a less-than-elite roster to a five-star main event at the cost of the undercard: a perfect main event vs. a perfect card.
- **The perfect card as an annual tentpole:** five-star matches are rare overall but concentrate where preparation is excellent. An elite promotion can produce a card with two or more five-star matches about once a year, at its biggest show, if everything is built right.
- Booker makes the match; wrestlers execute; announcers set alignment.
- Phase quality = wrestler outcome × booth multiplier; match quality = weighted sum, plus grades, heat, alignment (booked orientation), team Affinity, × promotional build.
- **Pairwise dilemma** in four phases (Opening, Heat, Comeback, **Finish**); payoffs shown as letter-grade change vectors; **competed finish → no contest.**
- **Finish refusals are reliability-based and mostly backstage** (replaces the old flat 1-in-10,000 target). Before a significant match, a wrestler booked to lose may **refuse the finish**. It reaches the owner as a decision: **change the finish, pay him off, threaten him, or call his bluff.** If the owner calls the bluff, whether he actually double-crosses in the ring is decided by his **Do Business plus random noise**, pressured by the stakes. Trustworthy wrestlers essentially never refuse; unreliable ones are a live risk in big spots. A normally run territory should see a true in-ring double-cross only every several years.
- **After a double-cross,** the owner chooses among:
  - **Story:** use the no contest as a booking hook: a multiplier on heat and build for everyone involved, but a higher risk it happens again (the offender, and the roster, learn it can pay).
  - **Suspension:** he can't wrestle and isn't paid; his Do Business and Promoter Loyalty shift (either direction) and keep drifting.
  - **Make it right:** optional compensation to the town (discount or free return show); doing it or not moves the promotion's **popularity in that town.**
  - **Damage control:** automatic, from the announcer's Damage Control grade.
  - **Cut your losses:** fire him (always available). **Firing makes "make it right" free**, and the fired wrestler's reputation ratings collapse.
- **Multi-person:** focus choices create engaged pairs; outside wrestlers play the same pairwise dilemma with their partner (help vs. serve yourself).
- Do Business; turns (toward lower-graded alignment; double turns); cards of matches + segments.

---

## 13. Affiliations (recursive)

- Affiliation is **one mechanism at every scale:**
  ```
  Alliance   = an affiliation of companies
    Company  = an affiliation of all its characters
      Faction / tag team = an affiliation of wrestlers (and managers)
  ```
- Consequences: **locker room morale = company Affinity**; **Alliance Standing = a company's Affinity toward the alliance**; a **working agreement = a two-company affiliation**; breakups work the same way at every level.
- **Affinity** (member → group, and pairwise via Relationships). Drivers: natural chemistry, time together, partner dilemma, success, Ego/spotlight imbalance, absence, skill-gap drag.
- Effects: team factor in matches, cooperation odds, shared Star Power, breakups, interference.

---

## 14. Championships

- Unbounded prestige, nominal, grows/decays; starting prestige from Org Prestige; **cannot be sold.**
- Effects: talent attraction, stakes, draw, champion elevation. Era/size-limited count. Title changes scaled by star rating.
- **Champion leaving with your title: Do Business decides.** A professional drops the title first; a low-Do Business champion walks with the belt, triggering an **alliance-breakaway-style chain** (disputed title, prestige split).
- **First beta:** one **local (regional) title** with prestige that grows and decays, title changes scaled by match quality, and a lineage recorded in the news history. Fuller championship systems come in later betas.
- **Alliance world title:** weekly formula (incl. Alliance Standing); triggers switch storylines hosted by the challenger's promotion; refuse-without-breaking → kicked out and stripped; break away with the champion → disputed title, blacklisting, standing penalty, rivalry.

---

## 15. The Owner's Week & Delegation Flow
- Reports → Talent → Business → Cards → Booth → Big decisions → Advance.
- Default: do it yourself (carry-over where logical). Delegate button → proposal → accept/tweak/reject. Booker proposes everything below the owner.
- **Mandates (standing instructions):** the owner can give the booker standing orders for routine work (e.g., "book the undercard," "keep promotion under $100/week," "ask before changing the main event"). The booker handles everything inside the mandate and brings only **exceptions** to the owner: hitting a limit, or an opportunity worth changing the plan. Every proposal shows the recommendation, its expected effect, and **why this booker favors it.**
- **Override penalty (revised):** tweaks within the mandate are ordinary supervision and free. **Repeatedly overruling the subordinate's judgment on consequential decisions** lowers his Promoter Loyalty.
- **Always the owner's:** money, talent, risk calls (e.g., trusting an unreliable wrestler with a big match or the title), and setting the booker's mandate. The main event is personal by default but delegable.

---

## 16. Finances
- **Income statement:** costs (talent, staff, rent, travel, production, TV time, promotion, alliance dues, overhead) and revenues (gate, concessions, merch, TV rights, PPV, streaming, sponsorship, loan fees); directional dials with intensity.
- **Balance sheet:** Cash, Contracts, Brand value, Property, Media library, Market rights − Debt, Contract obligations. **Market value = assets − liabilities.** Sell assets (not titles; not brand alone); **brand value sets borrowing capacity.**
- **Failure:** debt → receivership (profit-threshold veto) → forced sale.

---

## 17. Business
- Two-stage show economics; legible delayed effects; era-dependent contracts; show types; calendar.
- **The authentic loop:** territory promotions run a show in each town of the loop most nights of the week (5–6 shows/week in the 1950s), mostly the same card; booked wrestlers work most nights. Overexposure is measured by what each **town** has seen. A big show (monthly) and an annual tentpole sit on top of the loop.
- **Pay (1950s / M1):** per-appearance payoffs (each night's talent pool split among that night's card by position and Star Power) **plus a small weekly retainer** for every roster wrestler, so roster size is a real cost and releases save money. Star guarantees and contracts arrive in later eras. *Changed by D156/D157 (2026-12-03):* a limited form of negotiated deal comes into the 1950s on purpose: each wrestler's weekly guarantee (in place of the flat retainer) and his share weight in the nightly payoff, renewed yearly with accept, counter or let go (`docs/SALARY-PLAN.md`). Multi-year contracts and stars' "guarantee or percentage" terms still belong to later eras.
- **Pricing:** demand is modeled so there's a real best price below a sellout (no incentive to slash prices to fill every seat).
- **Per-town popularity:** each town has a longer-term **popularity** (goodwill toward the promotion), separate from short-term buzz. It moves with buzz, with how disasters are handled (making it right or not), and slowly reverts; it scales the town's effective fan base.

---

## 18. Talent Market
- Sources: schools, hiring, loans, "other" (boom-or-bust).
- **Loans/trades:** cash for wrestlers, wrestlers for wrestlers, or a mix.
- Outflow: jumps, releases, retirement, loan returns. Requirements (e.g., minimum prestige).
- **The outside world (first beta):** off-map promotions, domestic and overseas, kept abstract rather than fully simulated. They **poach** your stars (offers you can counter, decided by Promoter Loyalty and money) and offer **opportunities** (talent trades and loans, e.g., a Japanese promotion proposing an exchange). A first step toward rivals and country packs.

---

## 19. Competition
- **Rivalry mode:** momentum (head-to-head draw, Org Prestige, Star Power/defections, title prestige, match quality, staying power); tipping point → acquisition.
- **Weapons:** opposition shows, raids, TV slots, price war, peace offers, **buyout** (full market value + a **premium that scales with the target's resistance**: owner traits — Ego, Loyalty, archetype — and current rivalry momentum; target cannot refuse).
- **Alliance:** membership, Alliance Standing, expulsion/independence. **AI archetypes** bound trait ranges.

---

## 20. Progression, Leaderboards & Sharing
- Hybrid unlocks; character persistence; expansion packs.
- **One leaderboard,** with a **from-scratch marker** for careers that began with a fresh (not carried-over) character.
- **Sharing: local only for now** (create and edit freely; no in-game sharing). Shared online world remains a long-term dream.

---

## 21. Technical Architecture

- **Platform:** Steam (desktop), targeted from day one; Steam store page early to collect wishlists.
- **Build approach:** **AI coding tools**, with Josh directing design. Implies modular architecture, heavy automated tests, small well-specified milestones.
- **Stack (proposed default):**
  - **TypeScript** throughout
  - **Headless simulation engine** as a standalone package; **seeded RNG** so any week can be replayed exactly
  - **Formula registry:** every formula and constant defined once in readable structured form; the engine executes it, the UI displays it (in-game rule explanations stay accurate), tuning happens in one place. **Built for testability.**
  - **SQLite** for saves (fits the sparse relationship table)
  - **React** UI; **Tauri** (or Electron) desktop wrapper; runs in a browser during development for easy test builds
- **Testing:** unit tests per formula (inputs → output distributions); statistical tests running thousands of simulated weeks to keep results in sensible ranges; the same harness supports the historical gut-check.
- **Future-proofing:** characters and worlds self-contained and serializable (supports carry-over now, a server-hosted shared world someday).

---

## 22. Build Plan

### Principle
Start at the **smallest possible scale** and add one feature at a time, proving each in the **headless simulation** before putting it in front of a player.

### Milestone 1: the headless world
A **single local promotion in the 1950s running only local shows**, simulated for decades with **no player and no UI**, output as data. Purpose: tune formulas, validate plausibility, run the gut-check.

**In:**
- Characters with core traits, wrestler grades, Longevity, Star Power
- Relationship records (Heat, Affinity, Cooperation History), lazily created
- The spine as AI: owner, booker, announcer, wrestlers
- Matches with the four-phase dilemma, alignment, star ratings
- Weekly cards (matches, maybe promo segments) on a small local loop of towns and venues
- Gate revenue; talent pay, rent, travel; cash
- Talent inflow (local school, "other" recruits); retirement at F−
- Development and fog of war

**Staging (per review):** **M1a** = fixed calendar, legal cards, weekly ledger, simple estimate error, greedy booking, one owner budget rule; **M1b** = full belief updating, Monte Carlo booking, full owner dial search, added only if M1a shows they're needed. Staff are fixed (no aging) in the first calibration runs. See the Milestone 1 Formula Spec (v0.3).

**Out (added later, one at a time):** TV, titles, rival promotions/rivalry mode, the alliance, affiliations/tag teams, managers, employees, balance sheet beyond cash, debt/receivership, eras beyond the 1950s.

### Revised order (after concept review)
**M1a (headless world) → owner prototype → M1b (only where needed) → the full owner's seat → first beta → later betas.**

### Owner prototype
A deliberately small playable slice to prove the fun early, on the **same engine code** as the headless simulation (nothing throwaway). The Appendix-B-style territory and one feud (e.g., Dolan vs. Sabre) building over several weeks to one big show. Decisions: edit the card, sign or pass on a prospect, accept/tweak/reject a booker proposal, handle a backstage refusal. **The first playtest proves one experience: paying off a feud.** Questions to answer: do players finish the program, remember what they risked, and want to keep going?

### First beta: the owner season
One era (the 1950s territory), the owner's seat, a distinctive roster, the annual tentpole, one local title, the outside world (poaching and trades), and the player-experience features in §23. **Data model keeps stable character identities and full histories from day one,** so the career ladder, cross-save characters and other features can be added without a rebuild.

### Later betas
Playable booker, announcer and wrestler; managers and employees; rival promotions and rivalry mode; the alliance; TV; more eras; country packs.

---

## 23. Player Experience (first beta)

- **History through era-specific news media:** the saved event history (debuts, betrayals, big gates, injuries, signature wins, feud endings, title changes) reaches the player through simulated outlets that change with the era: a local newspaper sports page and arena programs in the 1950s; TV and newsletters later; websites and social media in the modern era. Same event record underneath; the medium tells you the decade. Coverage reflects kayfabe (a 1950s paper reports results as real sport).
- **The weekly screen as an era-specific inbox:** a clipboard, desk memos, phone messages and telegrams in the 1950s; email and texts later. Leads with what matters (important changes, decisions awaiting the owner, the next milestone); the player drills into town-by-town results, full cards and scouting detail on demand.
- **Starter scenarios:** optional hand-built starts with distinct pressures, playable as-is or modified (fits "control everything, with prompts"). Planned first three: **paying off a feud** (the prototype), **making a new star** (a boom-or-bust recruit), **keeping a fragile territory alive** (shrinking gates, thin cash).
- **Milestones:** a mathematical accomplishment system: defined thresholds (e.g., first profitable month, a rookie's first 4★ match, a sellout streak, a multi-five-star tentpole) that grant characters **small, non-compounding boosts.** Each milestone and boost is a registry entry. Ambition should mostly come naturally from the player; milestones support it.
- **Difficulty:** affects **resources only** (starting cash and similar economic levers), **never talent, potential or fog.** Scores and leaderboards are **separated by difficulty level.**
- **Season two and beyond:** roster turnover, consequences coming due, the player's own escalating ambitions, and the outside world changing around you (poaching, trade opportunities).

---

## 24. Validation Plan
- After the spec: gut-check grades, formulas and eras against real promoters, wrestlers and eras; then outside feedback (including the competitor landscape) before building.

---

## 25. Open Questions

Tuning (best settled once the headless world runs):
- [ ] Payoff magnitudes per phase; match formula weights
- [ ] Prestige decay rates; role-specific longevity drift; transfer table values
- [ ] Buyout premium formula

Design:
- [ ] Booker standing rating name
- [ ] A distinct game title (working title conflicts with an existing Steam game)
- [ ] Co-promoted supercards and developmental-territory arrangements (beyond loans and working agreements)
- [ ] Employee grades per staff type

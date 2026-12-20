# Payoff world history and save database

**Design for owner review · 20 December 2026 · Version 247 · engine 0.69.0 · source `471fe82`**

## The promise

In 1962, ask why The Sinister Shadow missed four weeks in 1952. Follow the answer back to the
original bill, the refusal, the owner's response, the finish the crowd saw, the private phone call
and the cost of making things right. Then ask what the booker could have known on Saturday night.
The two answers should differ in exactly the ways the simulation intended.

**Owner choices.** Preserve the full chain of every simulated interaction, including modeled motives,
choices, knowledge and consequences. Keep private facts private in play. Cover the entire simulated
world, with permanent identities for people, promotions, teams, venues and titles. Use one portable
SQLite design for full web and desktop careers. Establish browser reliability before promising parity.
Back up each career before an upgrade. Keep settled history intact and apply compatible rules going forward.

**Proposed design.** Give each independent world a local database. Record what the engine decided
and what changed as the week happens. Seal those records together when the week is accepted. Keep a
compact current state for play and rebuildable tables for fast lookups. A new statistic should usually
need a new query over old evidence. A new engine should be able to use those records without rerunning
a single old show.

This is a foundation for future game features. It doesn't add rival promotions, new booking rules, new
screens, a longer game mode, multiplayer, accounts or online sync. Record what actually runs, including
automated, pre-takeover and off-screen action. If an outside territory only makes a call, preserve the
caller and the call. Leave that territory's unsimulated calendar empty and mark its coverage accordingly.
Exclude raw click streams, abandoned previews, every intermediate arithmetic step, unused random draws
and speculative AI search branches. Preserve every actual offer, counter, decision and modeled reason.

## What Payoff generates today

I ran the current engine in memory. Each week accepted the offered proposals through
[`stepWeek` and `takeProposal`](../../../packages/engine/src/play/session.ts) until completion.
These are single-promotion simulations. Human play and future territories will produce different totals.

| Seed | Weeks | Locked cards | Show nights | Match results | Events | Disclosed facts | Cash entries | Total records | Scalar values |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 19688 | 52 | 64 | 259 | 1,315 | 3,219 | 2,678 | 4,686 | 10,583 | 173,914 |
| 7 | 52 | 64 | 259 | 1,369 | 3,279 | 2,721 | 4,805 | 10,805 | 178,590 |
| 1 | 52 | 64 | 259 | 1,374 | 3,301 | 2,739 | 4,821 | 10,861 | 179,290 |
| 19688 | 416 | 512 | 2,079 | 11,819 | 27,493 | 22,796 | 40,582 | 90,871 | 1,511,462 |

The total counts only events, facts and cash entries. Match results are already events. Scalar
values count each non-null leaf, including repeated IDs, the closest comparison to spreadsheet cells.
A single first year already has about **175,000 values** before richer capture. For seed 19688, 326
booked bouts produced 1,315 results. A looping card is booked once and performed on several nights.
That distinction drives the design.

In the eight-year run, weekly JSON for those three streams totaled 28.17 MB. Adding answers and
weekly summaries and compressing each week with gzip yielded 3.88 MB. An opening world and 96
separately compressed month-end worlds added 8.79 MB. **12.67 MB is a comparison sample.** The
proposed database will also have richer evidence, state changes, keys, indexes, page overhead, working
space and backups. Storing a compressed world every week alone took 37.84 MB. Measure real files before
setting retention or platform limits.

Reproduction settings use Node 22.23.5, pinned constants, [Promotion Mode](../../../packages/web/src/scenarios.ts)
with `NEW_GAME`, economy v2, balanced feature style and mixed roster style. Enable premises, presence,
town memory, style fit, settled memory and TV offers. Use no extra earned features. Count from the
opening through week 52 or 416. Sample month ends on the game's 4-4-5 calendar. MB here is decimal.

## Where the evidence lives now

| Source at the reviewed revision | What to keep or change |
|---|---|
| [World](../../../packages/engine/src/model/world.ts) and [model types](../../../packages/engine/src/model/types.ts) | Keep stable character IDs, relationship state, estimates, RNG streams and sequence counters. Books cover eight weeks, inbox retention considers open incidents and pair memory keeps only the last night in each of three meeting weeks. Let characters forget while the archive remembers. |
| [Simulation](../../../packages/engine/src/sim/tick.ts) and [events](../../../packages/engine/src/sim/events.ts) | A tick already returns events, disclosed facts and integer-cent entries separately from the world. Participant IDs are sorted. Capture roles explicitly. `cards_locked` carries IDs only. Capture submitted answers, locked cards from the summary and each night's adapted booking. Link charges to causes at posting time. |
| [Disclosure](../../../packages/engine/src/sim/disclosure.ts) and [channels](../../../packages/engine/src/info/channels.ts) | Keep the existing separation between raw events, filtered claims, recipients and delivery times. Extend it to every modeled observer, including staff who leave. |
| [Web week settlement](../../../packages/web/src/main.ts) and [reports](../../../packages/web/src/year.ts) | `applyWeek` adds decisions, forecasts, plans, bills and pay history. `archiveWeek` drops items, pay letters, forecasts, fatigue notes and most booking IDs after eight weeks. Capture before compaction. |
| [Save](../../../packages/web/src/save.ts), [slots](../../../packages/web/src/slots.ts) and [compression](../../../packages/web/src/packText.ts) | The browser currently rewrites compressed saves in local storage. Keep slots as a catalog. Move the growing history into independently queryable records. |
| [Records](../../../packages/web/src/records.ts) and [record book design](../../RECORDS-PLAN.md) | Preserve existing occurrence links, official ratings, paid crowds, peak measurements, tie rules and coverage limits. Mark pre-takeover action separately so it stays outside the owner's boards. |
| [Full simulation trace](../../../packages/cli/src/run.ts) | The command line already exports shows, matches, weekly characters, relationships, refusals, ledger, events and disclosures. Compare these independent outputs with database reads for identical input weeks. |

This extends [D85, D132, D162 and I200](../../DECISIONS.md), [backlog items 5, 9, 84 and 98](../../BACKLOG.md)
and the [original design, sections 21–23](../../../design/prowrestling-sim-design-doc.md).
The owner's upgrade decision supersedes replay under new rules as a way to establish historical results.

## Approaches

| Approach | Benefits | Costs and decision |
|---|---|---|
| **One portable SQLite format on web and desktop** | Local play, transactions, indexes, transferable careers and one set of rules for the record book | **Owner choice.** Keeps the browser viable as the career grows. Requires a browser worker, durable storage tests and independent backups. |
| Desktop first, limited web demo | Native files and simpler local backup management | Gives up full careers on the web before measuring the need. Keep as a contingency requiring an owner decision. |
| Hosted database | Central backups and device sync | Introduces service operation, accounts, network dependency and custody of private world data. Outside this design. |

Within SQLite, snapshots alone lose the reasons for changes. Replaying decisions alone requires
every old engine and still misses what a player was offered. I propose combining three kinds of records.

1. **Permanent history** answers what happened, why, who knew and what it cost. Append typed records.
2. **Exact state** resumes play. Keep a replaceable current copy, periodic full checkpoints and lossless
   changes between them. This also preserves details that no event exposes yet.
3. **Rebuildable views** answer common questions quickly. Each aggregate links to its supporting records.
   Deleting all these views must leave the first two intact.

The **owner's upgrade rule** is to seal completed history, back up the original and apply compatible
new rules only going forward. The specifics below are design recommendations.

## Identity, time and evidence

**World and continuity.** A new game gets a fresh world ID even with the same seed. A world stores its
starting scenario, opening roster and settings, calendar, seed, constants, engine and rule versions.
One active timeline per file keeps normal reads simple. A normal backup or device move preserves the
world and commit identities. Continuing an older save alongside a newer one creates a separate copy
with a new timeline ID and a parent commit reference. Common history and the identities it created
stay intact. Scope new record IDs to a globally unique creation commit, including those created
offline from the same parent. Use a durable session ID before commit. Never merge divergent careers.
Detect divergence by commit ancestry, including copies played independently on different devices.

**Permanent subjects.** Give each person, promotion, team, faction, town, venue, championship,
outside office, media outlet and other recurring subject a typed registry ID. An engine ID maps to
exactly one subject within its originating namespace. Carry IDs through retirement, departure, sale,
rebranding and return. Keep identity creation separate from time-bounded names, gimmicks, jobs, owners,
memberships, venue capacities, home towns and affiliations. A person can wrestle, book and promote
at once. A team survives a substitution. A title survives a vacancy. Capture the names and terms
actually used on a bill, agreement or published report. Never join on display text.

**Time.** Store absolute simulation week, phase, optional day and within-phase order alongside the
civil date at the engine's actual precision. Keep the game season and accounting period distinct from
the civil year. Give each record a stable sequence to break ties, including simultaneous promotions.
Sequence orders writes. Explicit links express causation. Preserve effective time and recorded time
separately, with publication, receipt and belief changes at their own times. Use start-inclusive,
end-exclusive intervals, derived from immutable opening and closing events. A planned return date
and an actual return are separate facts.

### Logical keys and ownership

| Record | Identity and required links |
|---|---|
| World commit | Unique commit ID, parent, timeline, week or opening, accepted input ID, rule bundle, input and closed-state digests, counts by family, coverage. One settlement per timeline and week. |
| Event | Permanent ID, commit, source sequence, kind and schema version, effective time, recorded order, optional show and incident links. Retain engine IDs such as `E1291` as scoped source keys. |
| Participant | Event, subject, role, side and position where relevant. Allow multiple roles per subject. |
| Cause | From event or decision to affected record, relation and evidence. Allow many causes and many effects, including delayed effects. Distinguish a recorded cause from mere association. |
| Decision | Decision ID, actor, context, stage, ordered options or legal input ranges, prior messages, recommendation, chosen terms, who chose, governing policy and resulting events. |
| Effect | Origin, affected subject or relationship, attribute, units, before and after, modeled reason and applicable rule. Preserve separate changes even if they cancel by week's end. |
| Claim and delivery | Claim ID references the originating event. Each delivery references one claim, sender, recipient and channel. Preserve repeats, corrections and their targets. |
| State transition | Base and final state digests, format version, ordered change set, commit and any checkpoint reference. |

Use a common record ID registry for links spanning several types, with typed detail tables and
enforced foreign keys. Require the correct detail type for each event and a validated, versioned
format for any nested evidence. Queryable IDs, money, roles and times belong in columns. Reserve
compressed blocks for checkpoint data or bulky details such as performance choices. Keep only one
authoritative copy of each fact. Reject a new unrecognized event kind during capture. A future reader
must preserve unsupported records intact and refuse unsafe writes.

## Capture contract

A feature that changes the world owns its history. Define the event, actor roles, changes, visibility,
links and validation at the same boundary that makes the decision or applies the change. This includes
routine outcomes, refusals that resolve peacefully and interactions between two computer-controlled
characters. Record the stakes and the deciding factors the model actually used. Leave a motive
unrecorded if the model never supplied one. A later writer may offer an interpretation with its own
source and date.

| Domain | Smallest durable record and its connections |
|---|---|
| People and organizations | One birth or introduction, then each life or role change. Store attributes at entry, development, moves, alignment, contracts, retirement, territory changes, ownership, employment and team membership. Preserve unsigned prospects and dissolved groups. |
| Calendar and buildings | One scheduled engagement with host and participating promotions, venue, town, date and time slot. Record booking, move, postponement, replacement and cancellation. Multiple shows may share a date or building. Keep capacity, pricing and costs applicable that night. |
| Cards and segments | One card with ordered, immutable revisions for the actual proposal, approval, advertisement and lock where those stages occur. A slot carries its intended sides, talent, stipulation, title, finish, minutes, falls, moves, allocations, promo position, speaker, target and intent. Record changes and their causes. |
| Nightly performance | One show instance referencing its card revision. Give each scheduled or added slot a fresh occurrence ID. Capture that night's substitutions, changed terms, running order, scratch or performance. Link a replacement to what it replaced. Keep separate scheduled, advertised and performed lineups. |
| Matches | One official result per performed bout. Side and member rows support singles, teams and larger matches. Keep actual participants, finish, winner where applicable, falls, minutes, phase choices, booth calls, individual performance, modifiers, raw and official stars, and downstream effects. Store only the detail simulated. |
| Promos and angles | One segment execution with actual placement, subjects, words or structured message as authored, crowd response, effect and relevant program links. Connect each promo to the match or people it promoted even when nobody wrestles that night. |
| Feuds and relationships | A permanent relationship per pair with separate directional trust, affinity and cooperation changes. A fresh program ID for each feud, with participants, sides, territory, premise, declared or organic origin, beats, heat movements, local reactions, interruptions, payoff, lapse and aftermath. Link any number of matches or segments to a program and vice versa. |
| Championships | One title identity across changes of name or owner. Record creation, eligibility, disputed decisions, defenses, vacancies, reign starts and ends, holder sets, prestige changes and official causes. A defense need not change the holder. |
| People doing business | One interaction thread with ordered exchanges, speakers, intended recipients, subjects and terms. Record private intent, request, advice, promises, counters, refusals, deadlines, actions, follow-through and final disposition. Include pay letters, calls, staff decisions, outside offices, hiring, negotiations and departures. |
| Health and discipline | One case per incident, injury or restriction. Record cause, diagnosis as known, availability changes, expected absence, decisions, sanctions, treatment, actual clearance and consequences. A case may span many commits. |
| Towns, audiences and TV | One market observation or change per modeled audience, market and event. Preserve demand, capacity, paid attendance, gate, local memory, recognition, bids, agreements, broadcasts, reach, review and rights payments. Keep estimates distinct from actuals. |
| Money | One signed integer-cent posting, with currency, economic account, promotion, counterparty where known, obligation, service period and explicit originating event or decision. Keep promises and accrued liabilities distinct from cash. Link shared costs to allocations without counting them twice. Corrections use linked reversals. |
| Career and publications | Preserve dated plans, forecasts as issued, advice taken, goals, progress, outcomes, awards, scoring, feature unlocks, succession, folding, issued bills and correspondence. Keep exact published names, authored text or immutable template version plus inputs. Store reusable art separately. |

Use explicit units and full source precision. Store official rounded numbers separately from raw
measurements. Distinguish zero, unknown, inapplicable, never simulated and withheld from this viewer.
A withheld field must disappear from the viewer's data if its existence would itself reveal a secret.

### What counts as one match

In week 7 of seed 19688 the same loop booking, `C7-L-5`, has two very different nights.

| Shared slot | Show | Occurrence | Effect on records |
|---|---|---|---|
| Stan Fenton and Pyotr Zaitsev | Monday in Harbor City | Performed. Fenton was injured. | One result, two appearances and an injury case. |
| Stan Fenton and Pyotr Zaitsev | Tuesday in Millbrook | Dropped because no substitute was legal. | A scheduled slot and a reason for its absence. Zero results or appearances. |

Both occurrences point to the locked slot. The injury and subsequent unavailability explain the
change. A future statistic can count advertised appearances, performed bouts or nights lost, using
different records. A gate belongs to the show. Crediting that gate to two headliners must never
double the promotion's revenue.

## Who knew what, and when

Five separate questions govern every read.

1. **What happened?** The simulation records the underlying event, including private causes. Only
   trusted simulation, recovery and audit code may inspect this layer.
2. **What was said?** One event may produce zero or many claims. A statement can be inaccurate,
   biased or delivered in character. Preserve what the source said and link the source's private
   assessment separately. Later corrections append new claims.
3. **Who could learn it?** Record direct witnesses and scope of public release. Resolve staff roles
   and group memberships at the relevant moment. A new employee gains no retroactive access without
   a modeled handover. Treat crowds as groups unless the engine simulates individuals. Audience
   eligibility alone never establishes knowledge. Record releases to a town or shared record book,
   including effective reach and access times. A rival may cite an ordinary public result only after
   witnessing it, receiving it or consulting an accessible source. With no route, it stays unknown.
4. **Who actually received or believed it?** Record observation, publication, delivery, acknowledgment,
   belief, confidence, revision and forgetting separately when modeled. Delivery makes information
   available. It does not prove that someone read or believed it. Link every modeled belief change
   to evidence, a prior belief or an explicit initial assumption.
5. **What could the actor use when deciding?** Freeze the decision's evidence references, estimates,
   legal choices, offered terms and relevant constraints at that point. Distinguish what was presented,
   what policy consumed and what remained private. Preserve a player's actual options, including
   displayed disabled reasons, without enumerating every theoretical card permutation.

Every gameplay query takes a viewpoint, territory or role scope, simulation cutoff and permitted
purpose. Filter authorized claims and evidence **before** ranking, counting, searching, composing
text or handing data to an AI. Apply later knowledge only from its actual availability onward.
An as-of query must respect both when a fact took effect and when it entered the record. The same
restriction applies to caches, autocomplete, news, exportable reports and error messages. Bind each
cache to its commit, cutoff, viewer, scope, purpose and visibility policy. Label game feedback such
as official ratings separately from in-world testimony. Keep raw events out of player-facing interfaces.
A complete local backup necessarily contains hidden data. This safeguards ordinary play and cannot
prevent an owner from inspecting a save file.

### Acceptance story from the measured run

In seed 19688, Saturday, May 24, 1952, the Harbor City opener is `W21-Sat/C21-B-1`.
These references come from the current engine. The new archive must supply the missing links.

| Moment | Required reconstruction |
|---|---|
| Before the show | The Sinister Shadow (`C0034`) was booked to lose clean to Stan Fenton (`C0015`). The check and refusal are `E1250–E1251`. Owner Emil Burke called the bluff. Retain the proposed response, options offered and selected action. |
| In the ring | Private decision `E1290` precedes one eight-minute no contest, `E1291`. The blown finish `E1292` explains that same result. The crowd gets `E1291.0`. The office gets the planned versus actual finish in `E1291.1`. |
| Afterward | A memo arrives that night. At week's end the owner alone receives the outside account from `X1` in `E1298`. The caller describes Shadow as reliable. The model records an honest account and a grudge. Neither private field accompanies the call. The sports page reaches the owner at the start of week 22. |
| Recovery | In week 22 the decision leads to a four-week suspension and making things right (`E1310–E1311`). The cash outflow is $1,371.54. The suspension ends in week 26, `E1541`. The existing payment and end event lack direct case links. Require them on new writes. |

A historian can follow this across six weeks. An owner before the call cannot use it. The booker
after the call still cannot cite it without a separate disclosure. Neither the payment amount nor
adjacent event numbers are evidence of causation. Link the recovery decision directly to both
outcomes even though the engine emits the suspension before the recovery summary.

## How a week becomes permanent

**Before the tick.** A storage adapter supplies an immutable opening world, relevant historical
summaries and rules. The TypeScript engine stays deterministic and free of database access, clock
reads and additional random draws. Seeded engine IDs remain deterministic. The adapter assigns
storage namespaces without feeding them back into the simulation. The web game, future desktop
game and any durable headless run share the same capture rules. Disposable balancing runs can
validate identical output in memory.

**While deciding.** [The session](../../../packages/engine/src/play/session.ts) can run the same week
many times before acceptance. Save real offers, counteroffers, delivered messages, confirmed answers,
pending deadlines, draft revisions needed to resume and the role that acted in a durable working
session tied to the opening commit and rules. Use an ordered interaction ID and revision for retries.
Deduplicate a repeated prompt, retain a genuine second negotiation turn and identify withdrawn
terms. An edit that invalidates a speculative future discards those predicted outcomes. Preserve
what the player actually saw or answered as superseded session evidence, with no effect on official
results. Keep independently confirmed actions even if the app closes. Ordinary mouse movements,
typing and hover previews have no historical role.

My proposed default is that an explicit confirmation binds only its exact decision context.
Store the base commit, actor, case, participants, proposed terms, relevant evidence, rule version
and legal choices. Reuse a confirmed answer on a retry of that same context. An edit to the
opponent, finish or stakes invalidates a refusal answer even if its current `refusalKey` still
matches. Require fresh confirmation or a new delegated decision. Mark the earlier answer superseded.
A genuine commitment already communicated in the simulated world can only be withdrawn through a
recorded action allowed by the rules. Browsing a suggestion creates no commitment.

**On acceptance.** A completed simulation is still a candidate until the game accepts it. At the
shared settlement boundary around `applyWeek`, collect one coherent package of engine output and
game-owned consequences. Include automated choices from hooks, delegated weeks, scenario lead-ins
and terminal weeks. For Play Ahead, commit each accepted week individually.

1. Acquire the world writer lock. In one SQLite transaction verify the expected parent, working
   revision and unique acceptance ID. A retry with identical input returns the previous receipt.
   A stale parent or conflicting reuse stops the write.
2. Validate every event and causal link. Append the accepted interaction chain, history and state
   transition. Bind the session evidence, update the exact resume state, essential indexes and
   derived totals, record counts and digests, advance the head and close the draft atomically.
3. Publish results to the player and advance in memory only after durable success. If a crash loses
   the reply, look up the receipt. If any write fails, retain the previous head and working session.
   Offer retry, space recovery or export. Never continue silently with an unsaved career.

**State fidelity.** The resume data includes RNG stream positions, ID counters, estimates, open cases,
timers, contracts, career settings and gameplay state outside `World`, including plans, pins and
pending choices. Record a lossless change set from the previous canonical state each week including
deletions, order, absent values and full numeric precision. Capture meaningful intermediate changes
at their source. A final-state difference alone loses a promise made and broken in the same week.
Classify each changed field as a linked domain effect or explicitly registered internal bookkeeping.
Fail completeness checks on unclassified fields. Keep checkpoints at opening, each game month end,
rule transitions and the final week. Verify checkpoint plus changes against the closing digest
independently of the engine. A current copy is disposable once that verification succeeds.

### Reading history without slowing play

Keep a small typed history interface beside the engine. At week opening provide only the deterministic
inputs the rules request, with scope, cutoff, coverage and source references. Fold this week's staged
observations into that view in simulation order. An AI booker uses the same knowledge rules as a
human in that role by default. Preserve existing versioned exceptions. For instance, the legacy
[refusal policy](../../../packages/engine/src/ai/backstage.ts) uses the true Do Business score at
the 50 threshold under [O68 and O89](../../../design/m1a-overrides.md). Log it as a private policy
input. The player still sees the reliability band and permitted evidence. A private rule such as
injury recovery may also need true state. Declare each privilege explicitly. Never give an AI
unrestricted archive access or treat an internal policy input as a character's learned belief.

| Question | Index or derived view |
|---|---|
| When did this town last see this pairing and finish? | Town, canonical pairing, performed date and occurrence, joined to disclosed results. |
| How did the last two programs end? | Participant, program, territory and end time, with links to the deciding beats. |
| Who was unavailable and why? | Person and availability interval, linked case, decision, payment and clearance. |
| What did the office believe before the offer? | Observer, subject, evidence time and revision, restricted to the decision cutoff. |
| Was this the promotion's best official match? | Eligible promotion and season, official measurement, established tie order and unique occurrence. |
| What did a venue earn under its old name? | Venue, show and account with dated names and reconciled postings. |

Page long reads by stable time and ID. Build expensive summaries incrementally with a source commit,
policy and calculation version. On mismatch rebuild from sealed records. Never let an obsolete summary
influence a new decision. Track distinct projection definitions if a later statistic changes meaning.
Keep official results and contemporary scoreboards under the definitions used when awarded.

## Keeping a career safe

**Web.** Propose SQLite compiled to WebAssembly in a dedicated worker on a stable HTTPS origin.
Test the origin private file system (OPFS) first. This refines the IndexedDB suggestion in backlog
5. Consider an IndexedDB-backed SQLite adapter only if it passes the same tests. Probe real durable
write, close and reopen support, check quota and request persistent storage where available. Detect
session-only storage and explain its limits before committing a career. A second tab gets read-only
access or a clear lock notice. Keep a single writer and check the commit head inside the transaction
even with a browser lock. Serve the worker and database runtime as versioned assets. Check their
impact on the existing [web build](../../../packages/web/build.ts) and its separate 6 MiB page budget.
A downloaded standalone HTML file has different storage guarantees and requires its own qualification.

**Desktop.** Use native SQLite in app-managed local files behind the same save and history interface.
Use the same schema, value encoding and integrity checks on both platforms. Pin required SQLite
capabilities and use crash-safe journaling and durable commits supported by each adapter. Allow no
platform-specific table that a transferred career needs in order to resume.

**Recovery.** Keep Continue, named saves and rolling recovery points. Mark the last three successful
weekly heads as quick restores and keep periodic verified backup copies separate from the live file.
A recovery point inside a damaged file cannot rescue it. Make a consistent standalone SQLite export
using a database snapshot with a manifest, rules, head, draft and checksums. Never copy a live file
while required pages sit in a journal. Test reopening the export. On desktop rotate independent files.
On web recommend a downloaded backup at season boundaries and before upgrades. Site clearing or
eviction can erase every copy kept on the same origin. Never silently delete named saves or trim
history to meet quota. Surface insufficient space while a clean export is still possible.

Use a rebuildable slot catalog. A stale catalog can rediscover valid saves. Keep device preferences
and the player's cross-career achievements outside individual worlds. Carry earned in-world feature
state and its provenance with the save. A restore cannot double-grant an achievement. Treat a full
save as private. Shared reports contain only authorized information. No automatic upload of histories
to the existing playtest service.

Preserve [Promotion Mode's launch rules](../../../packages/web/src/wins.ts) and I363. A local backup
restore retains eligibility. A file imported on another device resumes the story but cannot earn a
new cross-career unlock from that imported attempt. Preserve the historical award evidence while
stripping active claim authority on import. Existing player progress transfers separately. Make
this exception clear before export and import.

### Imports and upgrades

- **Existing careers.** Preserve the original bytes. Support the full set that Version 247 can
  directly resume, including compatible saves back to engine 0.29.0. Validate each save rather than
  relying on its version number alone. For old saves that require replay, offer read-only history
  and export unless the original state can be converted faithfully. Import into a new file from the saved world,
  reports, logs, plans, letters, pay books, records and current draft as available. Map old run and
  occurrence keys to permanent IDs with explicit provenance. Retain ambiguous references without
  guessing identities from names. Track coverage by domain, promotion and time range as captured,
  legacy partial, reconstructed or unavailable. Record which values came from which source. Exclude
  gaps from claims like “first ever” and tell a future rule when evidence is incomplete.
- **Reconstruction.** An optional diagnostic replay needs the exact historical configuration,
  constants, engine and inputs and comparison to surviving evidence. Mark any recovered detail as
  reconstructed even when the end state matches. Never substitute fresh policy decisions into history.
  Start complete capture at the first new settlement, with an exact imported baseline.
- **Compatible updates.** Track storage format, state codec, event schema, engine, rules, constants,
  scenario, tuning and record definitions separately. Keep the effective configuration alongside
  its digest. Make and verify an original backup before migration. Migrate a copy, check identity
  links, balances, record counts, state and sample timelines, then switch the active file only on
  success. Register a rule transition with its effective week and explicit state conversion. Never
  regrade old matches. Preserve original decisions and private knowledge.
- **Incompatible updates.** If a draft has binding decisions, finish it under its original rules or
  require a verified equivalent conversion before switching. If safe continuation is unavailable,
  preserve the original, permit supported read-only inspection and export, and explain which version
  is needed. Treat imports as untrusted data. Enforce size limits, validate schema and references
  in isolation, reject unexpected executable database objects and leave existing worlds untouched.
- **Corrections.** Append a dated amendment with source, reason and target. A corrected view can show
  both the original and the amendment. Historical decisions keep the evidence available at the time.
  Any effect on current cash, status or eligibility requires an explicit compensating event.

## What must pass before promising full careers

These are proposed acceptance tests. The simulation measurements above establish volume only.

| Test | Required result |
|---|---|
| Capture completeness | Every engine event, decision hook, posting, disclosure, message and state change has a registered mapping and coverage test. Compare independent source counts, identities and digests at commit. Zero missing, duplicated or orphaned records. |
| Accounting and counts | Opening cash plus postings equals closing cash for each promotion. Reconcile each gate and show settlement. Distinguish canceled show, dropped match, draw and no contest. Each performed match has exactly one result. A closed program ends once. A title has one recognized holder set or an explicit vacancy under current rules. |
| Historical accuracy | Reproduce seed 19688, including the Shadow case, and the week 7 injury followed by the dropped Millbrook bout. Changing one night leaves earlier performances of the same bill intact. Exercise two shows on one date, rebranding, transfers, repeated programs, tag membership changes and vacancies with fixtures where future features are needed. |
| Private information | Test owner, booker, participant, rival and public answers before and after each disclosure. Change only a hidden motive and keep disclosed outputs fixed. Unentitled screens, rankings, counts, search and AI inputs must be identical. |
| Determinism | With the same supported runtime, pinned rules and choices, capture on and off yield the same authoritative engine results and RNG state. A restored checkpoint plus changes equals the saved state. Rebuilt views equal original views. Repeated previews, a retry after a lost reply and a duplicated tab cannot duplicate history. |
| Durability | Terminate the worker or process at every write stage, during export and during migration. Force quota exhaustion, corrupted input and stale writers. Recover the previous or next complete commit with the correct draft, never a mix. Recover from a verified external backup after deleting site data in a test profile. |
| Portability | Transfer web → desktop → web and the reverse at opening, mid-decision, mid-case, season end and final week. Compare the canonical world, evidence, knowledge, permissions and links. Test the import eligibility exception separately. Include a legacy import with real omissions and a rules upgrade. |

**Determinism boundary.** The transferred past and resume state must match exactly across platforms.
Record runtime information with each rule era and at a runtime change. Compare the next played
week bit for bit under identical inputs and a pinned runtime, excluding storage IDs and host metadata.
On another JavaScript runtime, verify equivalent input, legal continuation, normal game invariants
and preservation of history. [I7](../../DECISIONS.md) limits exact future simulation to a pinned
runtime because math functions can differ. Changing simulation arithmetic is outside this design.

### Browser decision

Qualify current desktop Chromium, Firefox and Safari, Android Chrome on a modest phone and iPhone
Safari on physical devices. Record OS, browser, hardware, free space, persistence grant and storage
adapter. Test the production HTTPS origin configuration, restarts, background suspension, offline
reopening where supported, denied persistence, private browsing and a second tab. Verify native
desktop against the same corpus.

Use the measured eight-season career, a busy human-edited career and a synthetic 30-season,
ten-promotion stress dataset with cross-territory moves and dense interaction histories. Label the
last as a capacity test. The current mode runs 416 weeks. Even a straight volume estimate from
90,871 records over eight seasons gives about **3.4 million source records** at that larger scale,
before new capture. Size relationships by actual interactions, avoiding a weekly copy of every
possible pair. Measure file growth by family, indexes, journal, checkpoint, backup, export and
migration high-water space. Record peak memory, main-thread blocking and recovery time.

Proposed budgets for the eight-season career on the reference phone are a cold resume within three
seconds, common history pages within 150 ms and database settlement within 300 ms, each at the
95th percentile over at least 30 trials. Measure simulation separately. Track the same queries at
year one and at stress scale to detect full-history scans. Require zero lost acknowledged writes
under tested crashes, zero privacy or integrity failures and a verified round trip on
every supported platform. External deletion requires restoring a backup. If a browser fails, withhold
parity there and preserve export. Revisit platform scope with the owner before imposing a shorter
career or omitting any records.

## Decisions left to the builder

Choose the SQLite bindings, worker packaging, physical table and index layout, binary encoding,
compression and backup rotation after profiling. Tune checkpoint frequency against measured restore
time and space. Keep the guarantees above independent of those choices. The first proof of success
is the ability to explain a single lost month of Shadow's career years later, from each legitimate
point of view, after transferring the save and updating the game.

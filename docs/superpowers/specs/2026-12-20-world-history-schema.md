# Payoff world history schema

**Owner review · Design only · 20 December 2026 · v247 · engine 0.69.0**

190 logical tables  ·  1,526 columns  ·  667 foreign keys  ·  61 engine events

Companion to the [world history design](2026-12-20-world-history-design.md). The catalog covers the proposed career file on web and desktop. All samples come from the reviewed revision `471fe82`.

## Directory

| Domain | Tables | Columns | First table |
|---|---|---|---|
| [Career and lineage](#domain-1) | 13 | 118 | [worlds](#worlds) |
| [Evidence and causes](#domain-2) | 9 | 74 | [records](#records) |
| [People and places](#domain-3) | 16 | 90 | [subjects](#subjects) |
| [Talent and development](#domain-4) | 10 | 91 | [traits](#traits) |
| [Cards and touring](#domain-5) | 15 | 111 | [cards](#cards) |
| [Performances and angles](#domain-6) | 10 | 93 | [matches](#matches) |
| [Relationships and feuds](#domain-7) | 11 | 92 | [relationships](#relationships) |
| [Titles and reigns](#domain-8) | 6 | 40 | [titles](#titles) |
| [Interactions and decisions](#domain-9) | 13 | 114 | [threads](#threads) |
| [Knowledge and disclosure](#domain-10) | 10 | 69 | [claims](#claims) |
| [Incidents and availability](#domain-11) | 15 | 99 | [cases](#cases) |
| [Contracts and visitors](#domain-12) | 10 | 86 | [contracts](#contracts) |
| [Territories and money](#domain-13) | 12 | 111 | [town_state](#town_state) |
| [Television and markets](#domain-14) | 12 | 102 | [outlets](#outlets) |
| [Plans, publications and careers](#domain-15) | 12 | 118 | [control_spans](#control_spans) |
| [Resume and recovery](#domain-16) | 10 | 73 | [sessions](#sessions) |
| [Rebuildable indexes](#domain-17) | 6 | 45 | [view_runs](#view_runs) |

[Worked examples](#worked-examples) · [Integrity](#integrity) · [Document fields](#document-fields) · [Event coverage](#event-coverage) · [Code lists](#code-lists) · [Index candidates](#index-candidates)

**What this catalog means**

One SQLite save per simulated world with one active path. Every row below is a proposal. Tables include small link tables and shared-key detail records. The six derived tables can be discarded. Only a small subset of the catalog receives a row for a typical bout. No new gameplay, database, migrations or platform choice accompany this document.

**How to read a key**

Every table has an INTEGER primary key named id. PK FK means the row shares its parent’s id, forming a subtype. For example, matches.id is also events.id and records.id. Other references point to the named table’s id. U1 and U2 are separate additional unique keys. All columns with the same U number in a table make one combined key. A nullable key enforces uniqueness only for populated values. All other columns are required unless marked nullable.

**How to follow a link**

Read each foreign key from child to parent. Required means exactly one target, optional means zero or one. The reverse is zero to many unless the reference alone is unique or shares a primary key. Business invariants can further restrict that range. Enforce foreign keys for each connection, restrict deletes from evidence, validate mutually dependent links together at settlement and allow a full purge of derived generations only. No action silently cascades through history.

**What the labels mean**

Engine means that the present code supplies the main data. Some identity or cause links still require instrumentation. Capture adds new observations or structure. Future reserves unsupported game detail. Storage manages the file. Derived means a disposable read model. The current code has no such SQLite career tables. Paths starting with web/ are under packages/web/src. Other engine paths are under packages/engine/src.

**Why separate tables**

The portable SQLite approach keeps full web and desktop careers in scope. A snapshot-only file makes history hard to query. A replay-only file puts old results at risk after a rules change. Typed relations preserve individual facts and foreign keys. Versioned documents retain exact engine state and submitted content. The builder can profile and combine physical structures later while maintaining these keys, constraints and meanings.

**Completeness boundary**

The career file includes all columns, link tables, checkpoints and proposed caches in this catalog. Device preferences, the global slot list, progress grants, account services and static media assets live outside it. Existing story imports retain their historical record and lose cross-career award authority under I363. Historical saves lacking identity or proof retain their original bytes and coverage flags. An unresolved required parent prevents promotion to a full typed row. Keep the partial record and missing_fields until verified.

## Worked examples

Seed 19688, Promotion Mode. Read paths are navigation guides. They may cross a shared primary key or a link table. The field list specifies the exact joins. Event mappings list principal destinations, with conditional rows only when applicable. Each event also has records and events rows. The payload list combines possible top-level fields across variants.

| Step | Reference | Read path | Expected evidence |
|---|---|---|---|
| 01 · Booking | Week 21 • before show | cards → card_versions → slot_versions → booked_matches | C21-B-1. Shadow C0034 was booked to lose clean to Stan Fenton C0015. Keep both sides and any changed terms. |
| 02 · Refusal | E1250, E1251 | refusal_checks → refusals → answers → decisions → options | Keep the check, stakes, actual alternatives, response call_bluff and responding owner Emil Burke. Link to one cases row. The old trace alone cannot prove every option shown. |
| 03 · Decision | E1290 | finish_decisions → refusals → cases | The model recorded a decision to break the finish at probability 0.31191017786423175. This remains private. |
| 04 · Performance | May 24, 1952 • E1291 | shows → occurrences → matches → match_sides → performers | W21-Sat/C21-B-1 in Harbor City. One eight-minute no contest with a null winner and 1.25 official stars. |
| 05 · Incident | E1292 | deviations → matches → events → cases | The blown finish explains E1291. It creates zero further results. Use the same case throughout. |
| 06 · Disclosure | E1291.0, E1291.1 | claims → claim_fields → deliveries → delivery_receipts | Public result only for the crowd. Office memo that night reports intended versus actual. The owner gets the sports page at the opening of week 22. |
| 07 · Private call | E1298 • end of week | investigations → claims → deliveries → observations | X1 called Shadow reliable. Only the owner received it. Honest and grudge stay in private evidence. No belief is assumed. |
| 08 · Recovery | Week 22 • E1310, E1311 | decision_evidence → answers → decision_effects → recoveries → restrictions | Use the delivered evidence at the choice cutoff. A single recovery answer caused both the four-week suspension and restitution. Event sequence alone cannot express this. |
| 09 · Cash | Week 22 | postings → accounts → week_books | One make_it_right posting of −137154 cents. Require a case and a cause on the new entry. In the original trace the attribution lacks a direct key. |
| 10 · Clearance | Week 26 • E1541 | clearances → restrictions → cases | End the restriction by ID. Verify the actual clearance separately from the expected date. The original end event also lacks a direct case key. |
| 11 · Loop test | Week 7 • Mon / Tue | slots → occurrences → injuries → card_changes | C7-L-5. Fenton and Pyotr Zaitsev worked in Harbor City on Monday. Fenton was injured. No legal replacement in Millbrook on Tuesday. Two scheduled occurrences, one match, two performer credits. |

### Exact joins for the Shadow case

| Purpose | First column | Second column | Interpretation |
|---|---|---|---|
| Intended result | booked_matches.id | slot_versions.id | Same slot revision, with the terms approved at that stage. |
| Nightly plan | occurrences.final_terms_id | slot_versions.id | Require the match subtype for a bout. Compare to the earlier advertised version. |
| Played result | matches.performed_slot_id | occurrences.id | This night only. A scratch has no match row. |
| Source event | matches.id | events.id | E1291 identifies the result. |
| Case | events.incident_id | cases.id | Same case for the refusal, deviation and consequent action, wherever assigned. |
| Broken finish | deviations.bout_id | matches.id | E1292 explains E1291. |
| Claims | claims.event_id | events.id | Public result E1291.0 and office deviation E1291.1 share the source event. |
| Call | investigations.id | events.id | E1298. Its private fields never pass through to the outside account. |
| Delivery | deliveries.claim_id | claims.id | Identify the filtered statement. |
| Receipt | delivery_receipts.delivery_id | deliveries.id | Use the receipt’s records.effective_id, not a planned delivery time. |
| Decision input | decision_evidence.evidence_id | records.id | The evidence ID must be an available receipt, observation or other permitted source. |
| Decision | decision_evidence.decision_id | decisions.id | Freeze eligible inputs before the answer. |
| Choice | answers.decision_id | decisions.id | Keep a link to the accepted option and all offered alternatives. |
| Decision result | recoveries.answer_id | answers.id | E1311 describes the resolution of the backstage incident. |
| Suspension | restrictions.imposed_by_id | records.id | For new data, the E1310 suspension event authorizes the restriction. |
| Payment | postings.cause_id | records.id | Link the restitution to the recovery record for E1311. |
| Cost by case | postings.incident_id | cases.id | Aggregate the signed posting once. |
| Clearance | clearances.restriction_id | restrictions.id | The source record is E1541. Test other active restrictions independently. |

## Integrity

**Scope and defaults**

Design proposals below preserve the existing editing and release behavior. These defaults cover role evidence, effects of changes before settlement, missing legacy origins and corrections. Rule codes are typed by the versioned bundle. When an optional column requires a value under a specific subtype, validate that at the same commit. A scoped Reference field must point to the kind named in the table’s purpose.

**World boundary**

Exactly one worlds row and one heads row per file. Same seed never means same world. File-local integer IDs are compact joins. Use world_key, timeline_key and immutable record_key for interchange. Standalone child keys are file-local and may be remapped on copy. Fork from a known seal into a separate file retaining the prefix and parent reference. A fork excludes the alternate future. Do not merge divergent saves.

**Order and chronology**

Use weeks and moments for simulated time, batches for when evidence was recorded. UTC is audit metadata. A sequence determines order, never causation. Start-inclusive and end-exclusive spans end at the next applicable revision, explicit close, departure or clearance. A due date never proves an actual return. A query at a past point respects both effective time and the recorded cutoff. A correction adds a new batch without rewriting the original.

**Records and types**

For each subject or event create a records row and the declared subtype with the same ID. Require family and event_kind to match their permitted child types. A person can hold many positions. An office or station can send a message. Role and organization changes retain their prior state. Changes in dated series use an explicit predecessor where defined, otherwise order by subject, effective moment and recording batch. On every write check that foreign keys belong to the same world and visible prefix.

**Cause and case**

A causal link goes from cause to consequence. Prohibit cycles for causal links. Use links for otherwise unrepresented relationships only. A typed reference such as postings.cause_id remains authoritative. A case can predate the show. Additional issues, such as an injury creating a later restriction, can share a source without becoming the same case. Populate incident_id when applicable, including on suspension_end.

**Card integrity**

A card version and all of its slots must share the same card. A show’s schedule must resolve to that engagement and town. Night-specific edits produce new terms. One occurrence per slot per show, with a distinct occurrence on another stop. Every performed match gets exactly one matches row. Its performed_slot_id equals the occurrence on the parent event. Dropped and canceled slots get none. A segment resolution with ran false is a record of nonperformance.

**Winner integrity**

Winning sides belong to their own bout. Require at least two distinct sides for a contest and at least one actual competitor per side. Each person competes on only one side. Use a null winning side for draw and no_contest. Keep distinct finish codes. Winners for clean, dirty and dq must be specified. The official result is the sole source of wins. A broken finish, broadcast, disputed report or entry on two boards adds no match. An individual fall requires direct evidence.

**Feuds and titles**

Canonicalize each relationship once, then keep separate directional sentiments. Program membership and beat order never use a pair as a feud ID. A repeat feud gets a new program. A closed program has one end. A blowoff points to the match. Title action before and after reigns must share its title. Exactly one recognized holder set, or a vacancy, at any point under current rules. A successful defense preserves that reign.

**Decision boundary**

Retain every genuine offer, counter and committed response with contemporaneous context. Bind a chosen option to that decision. Reject conflicting answers. An edited opponent, finish, stakes, evidence or rule bundle invalidates the old answer. A withdrawn answer is still evidence of the exchange. One selected answer may cause many consequences. Preserve the actual choice space and disabled reasons without enumerating hypothetical cards. No mouse moves or speculative rollouts.

**Working choices**

In the current game, a TV counter or visiting manager’s terms confirmed in the Office are saved working choices until the week settles. Change may supersede them. A preview of a reply is not an exchange in the world. A later engine can explicitly record an externally communicated action as binding at its own durable boundary. Only a subsequent withdrawal allowed by those rules can then reverse it.

**Knowledge boundary**

Default to private. Raw events, state, motives, source honesty and exact grades never enter a player query. A claim carries only allowlisted content. Role eligibility is insufficient. Direct witness, actual receipt or accessible publication plus consultation provides evidence. A scheduled delivery, an observation and a belief are different. Filter by viewer, time, territory and purpose before counting or ranking. Only registered rules may read privileged inputs, including the legacy refusal policy under O89.

**Reports and witnesses**

Record the acting booker’s access to the filtered memo content at authorship, without implying belief or knowledge of hidden causes. When an ordinary result becomes available in the owner’s report, record its release to that role and observation of the accessible result. Opening it is a separate acknowledgment if modeled. No sports page or rival awareness follows automatically. A source repeating a rumor may know only that the report was made.

**Imported conditions**

The import is authority for a current condition only. If an old world shows an active suspension without its origin, create a legacy case and restriction at the baseline, leave imposed_by_id unknown and set baseline_id to the import. Require exactly one of those links. Missing origin, offense and true start date stay unknown. For an active legacy program the opening event can likewise be unknown. New clearances and program ends refer to these stable anchors and are fully captured. No invented event enters the earlier weeks.

**Sealed results**

An amendment may correct transcription, a claim, a report or an index. The single played match and the official result recorded at settlement remain sealed. A corrected publication never replaces a winner or a prior award. Rank on the original result and show later corrections separately. If a future game rule recognizes an overturn, it needs a separately authorized, prospective ruling event with its own effect on standings. That mechanic is outside this version.

**Typed values**

A valueset row has one active value arm or one explicit absence reason, never several. Match it to measures.value_type or the versioned input definition. A change has a before or after value, usually both. Use this mechanism only for varying attribute changes, claims, beliefs and adjustable terms. Repeated domain facts such as finishes and ledger amounts have dedicated columns. Cents are whole signed integers. Percent points and fractions have different units. No non-finite numbers. Preserve zero and distinguish unknown, omitted, deleted and inapplicable.

**Cash proof**

For every week and promotion, opening cash plus signed postings equals closing cash. Every posting names an account, cause and service week. Pair reversals with the original amount and opposite sign. Reconcile weekly guarantees, per-night receipts, rights and make-it-right charges. Allocations are breakdowns, never new receipts. An allowance is a hiring constraint. A visitor can spend one date for several nights that week.

**Durable acceptance**

Persist meaningful working revisions against a base seal with idempotent receipts. Accept exactly one settlement per week across all promotions, including delegated and terminal weeks. Resolve draft outcomes and write records, references, changes, summaries and head in one transaction. Expect the current generation and prior seal. A lost acknowledgment reuses the receipt. Never publish a candidate preview as a real result. A withdrawn draft only contributes evidence of interactions that actually occurred.

**Exact restore**

Use full opening, month-end, upgrade and finale checkpoints plus lossless ordered patches to each seal. A change source names an effect or a registered internal operation, exclusively. Include RNG streams, counters and pending choices. Verify the closing digest without simulating the old week. Use independent backups before upgrades and portable exports outside browser storage. Apply compatible rules prospectively. Identical future simulation is scoped to a pinned runtime.

**Read models**

Scope derived rows by view generation, viewer, policy, commit and cutoff. A missing or stale view is rebuilt from permitted evidence. No authoritative FK may depend on derived data. Require a backing record for every board entry. Reconcile the CLI full trace against identical input weeks. Treat the proposed file size, performance and browser durability as unmeasured until full-career tests pass.

## Document fields

All binary content lives in artifacts.body. The type and version govern its decoder. Documents preserve the exact source and never authorize raw disclosure.

| Contract | Columns | Contents |
|---|---|---|
| Rule source | worlds.opening_config_id, rule_sets.constants_id, rule_sets.options_id | Pinned scenario input, constants and effective tunings. Includes formulas, enabled flags, draft and seed provenance. |
| Source evidence | records.proof_id, imports.original_id, missing_fields.source_id, folds.final_roster_id | Exact source envelope or original bytes. proof_path selects a fragment in a shared document. Event payload keys are listed by emitter. Keep archival evidence private. |
| Session | decisions.context_id, options.offered_terms_id, answers.response_id, exchanges.terms_id | Versioned Decision, owner or booker view, ordered proposals, policy input and typed response. Decode by decision kind and rule bundle. |
| Publications | claims.content_id, deliveries.delivered_copy_id, publications.rendered_id, publications.inputs_id | Immutable filtered document as issued or frozen template plus exact render inputs. Require at least one usable form. Retain the claim’s source fields separately. |
| Week | settlements.answers_id, settlements.summary_id | Exact WeekAnswers and WeekSummary. Linked typed records remain the authority for questions about the week. |
| Resume | checkpoints.world_state_id, heads.current_world_id, rng_states.state_id | Full World and named RNG state. Current copies may be refreshed. Immutable checkpoints supply recovery. |
| Game | checkpoints.game_state_id, heads.current_game_id, session_revisions.draft_id, story_runs.opening_id | Resume-bearing Save fields, scenario state and held choices. Substitute references for accumulated report arrays. Retain ordered report inputs and publications in the history. |
| Changes | transitions.patch_id | Ordered operation list with path, old and new typed values including null versus missing, plus origin path for moves. Verify base and target hashes. |

## Domain 1

**Career and lineage**

One file follows one world and one active path. Only sealed weekly batches count toward official totals.

Source areas include model/run-identity.ts · model/world.ts · web/save.ts.

[worlds](#worlds) · [timelines](#timelines) · [rule_sets](#rule_sets) · [runtimes](#runtimes) · [weeks](#weeks) · [moments](#moments) · [batches](#batches) · [settlements](#settlements) · [batch_counts](#batch_counts) · [artifacts](#artifacts) · [imports](#imports) · [coverage](#coverage) · [upgrades](#upgrades)

### worlds

Storage · The unique root of this file, even for two games with the same seed. Additional unique keys are `world_key`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK | — | File-local row identity · local key > 0 |
| world_key | TEXT | No | U1 | — | World key · portable unique key |
| seed | INTEGER | No | — | — | Original scenario seed. Never an identity. · whole number |
| scenario | TEXT | No | — | — | Scenario · UTF-8 text or code |
| game_mode | TEXT | No | — | — | Game mode · UTF-8 text or code |
| difficulty | TEXT | No | — | — | Difficulty · UTF-8 text or code |
| start_date | TEXT | No | — | — | Civil calendar origin · civil YYYY-MM-DD |
| legacy_run_key | TEXT | Yes | — | — | Legacy run key · UTF-8 text or code |
| opening_config_id | INTEGER | No | FK | [artifacts](#artifacts).id | Original scenario parameters and generated opening choices · local key > 0 |
| created_at | TEXT | No | — | — | Created at · UTC ISO 8601 |

Referenced by [timelines](#timelines).world_id, [heads](#heads).world_id. [Directory](#directory)

### timelines

Storage · One continuation, with its original fork point preserved. Additional unique keys are `timeline_key`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK | — | File-local row identity · local key > 0 |
| timeline_key | TEXT | No | U1 | — | Timeline key · portable unique key |
| world_id | INTEGER | No | FK | [worlds](#worlds).id | World reference · local key > 0 |
| parent_id | INTEGER | Yes | FK | [timelines](#timelines).id | Parent reference · local key > 0 |
| fork_id | INTEGER | Yes | FK | [batches](#batches).id | Fork reference · local key > 0 |
| reason | TEXT | No | — | — | Contemporaneous reason code, with no inferred motive · UTF-8 text or code |

Referenced by [timelines](#timelines).parent_id, [batches](#batches).timeline_id, [source_ids](#source_ids).origin_id, [heads](#heads).timeline_id. [Directory](#directory)

### rule_sets

Storage · Immutable rule bundle used to interpret a batch. Additional unique keys are `bundle_hash`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK | — | File-local row identity · local key > 0 |
| bundle_hash | TEXT | No | U1 | — | Bundle hash · digest + algorithm |
| engine_version | TEXT | No | — | — | Engine version · UTF-8 text or code |
| formula_version | TEXT | No | — | — | Formula version · UTF-8 text or code |
| constants_hash | TEXT | No | — | — | Constants hash · digest + algorithm |
| constants_id | INTEGER | No | FK | [artifacts](#artifacts).id | Constants reference · local key > 0 |
| options_id | INTEGER | No | FK | [artifacts](#artifacts).id | Options reference · local key > 0 |
| record_version | INTEGER | No | — | — | Record version · whole number |
| disclosure_version | INTEGER | No | — | — | Disclosure version · whole number |
| input_version | INTEGER | No | — | — | Input version · whole number |
| calendar_version | INTEGER | No | — | — | Calendar version · whole number |
| build_ref | TEXT | No | — | — | Build ref · UTF-8 text or code |

Referenced by [batches](#batches).rule_set_id, [upgrades](#upgrades).previous_rules_id, [upgrades](#upgrades).next_rules_id, [moves](#moves).rule_set_id, [sessions](#sessions).rule_set_id. [Directory](#directory)

### runtimes

Storage · Runtime provenance for reproducibility under the same math library. Additional unique keys are `fingerprint`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK | — | File-local row identity · local key > 0 |
| fingerprint | TEXT | No | U1 | — | Fingerprint · digest + algorithm |
| host_kind | TEXT | No | — | — | Host kind · UTF-8 text or code |
| runtime_name | TEXT | No | — | — | Runtime name · UTF-8 text or code |
| runtime_version | TEXT | No | — | — | Runtime version · UTF-8 text or code |
| math_build | TEXT | Yes | — | — | Math build · UTF-8 text or code |
| platform | TEXT | No | — | — | Platform · UTF-8 text or code |

Referenced by [batches](#batches).runtime_id. [Directory](#directory)

### weeks

Storage · One absolute simulation week including the opening at zero. Additional unique keys are `week_no`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK | — | File-local row identity · local key > 0 |
| week_no | INTEGER | No | U1 | — | Week no · absolute week ≥ 0 |
| season | INTEGER | No | — | — | Game accounting season, independent of civil year · whole number |
| season_week | INTEGER | No | — | — | Season week · whole number |
| period_no | INTEGER | No | — | — | Period no · whole number |
| period_week | INTEGER | No | — | — | Period week · whole number |
| period_name | TEXT | Yes | — | — | Period name · UTF-8 text or code |
| big_show_week | INTEGER | No | — | — | Big show week · 0 or 1 |
| tentpole | INTEGER | No | — | — | Tentpole · 0 or 1 |
| extra_saturday | INTEGER | No | — | — | Extra saturday · 0 or 1 |
| quiet_monday | INTEGER | No | — | — | Quiet monday · 0 or 1 |
| saturday_town_id | INTEGER | Yes | FK | [towns](#towns).id | Saturday town reference · local key > 0 |
| starts_on | TEXT | No | — | — | Starts on · civil YYYY-MM-DD |
| ends_on | TEXT | No | — | — | Ends on · civil YYYY-MM-DD |

Referenced by [moments](#moments).week_id, [settlements](#settlements).week_id, [visit_dates](#visit_dates).week_id, [week_books](#week_books).week_id, [sessions](#sessions).week_id. [Directory](#directory)

### moments

Storage · One ordered instant at the precision simulated. The ordinal also orders same-night decisions. Additional unique keys are `week_id + ordinal`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK | — | File-local row identity · local key > 0 |
| week_id | INTEGER | No | U1 FK | [weeks](#weeks).id | Week reference · local key > 0 |
| ordinal | INTEGER | No | U1 | — | Tie-breaking order within the simulated week · whole number |
| phase | TEXT | No | — | — | opening, start_of_week, night, end_of_week · UTF-8 text or code |
| day_code | TEXT | Yes | — | — | Mon / Tue / Wed / Thu / Fri / Sat · UTF-8 text or code |
| civil_date | TEXT | Yes | — | — | Original simulated date if the engine supplied day precision · civil YYYY-MM-DD |

Referenced by [batches](#batches).at_id, [records](#records).effective_id, [schedule_changes](#schedule_changes).proposed_for_id, [shows](#shows).start_id, [shows](#shows).close_id, [threads](#threads).deadline_id, [exchanges](#exchanges).expires_id, [obligations](#obligations).due_id, [obligation_actions](#obligation_actions).revised_due_id, [decisions](#decisions).deadline_id, [decision_evidence](#decision_evidence).available_id, [deliveries](#deliveries).scheduled_id, [case_steps](#case_steps).next_due_id, [restrictions](#restrictions).expected_return_id, [postings](#postings).service_from_id, [postings](#postings).service_to_id, [tv_offers](#tv_offers).deadline_id, [plans](#plans).due_id, [forecasts](#forecasts).as_of_id, [view_runs](#view_runs).as_of_id, [history_index](#history_index).at_id. [Directory](#directory)

### batches

Storage · One atomic opening, working revision, settlement, amendment, import or upgrade. A unique receipt makes retries safe. Additional unique keys are `batch_key  /  receipt  /  timeline_id + sequence_no`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK | — | File-local row identity · local key > 0 |
| batch_key | TEXT | No | U1 | — | Batch key · portable unique key |
| timeline_id | INTEGER | No | U3 FK | [timelines](#timelines).id | Timeline reference · local key > 0 |
| sequence_no | INTEGER | No | U3 | — | Stable order within the parent · whole number |
| previous_id | INTEGER | Yes | FK | [batches](#batches).id | Previous reference · local key > 0 |
| prior_seal_id | INTEGER | Yes | FK | [batches](#batches).id | Prior seal reference · local key > 0 |
| kind | TEXT | No | — | — | opening, working, settlement, correction, import, upgrade, maintenance · UTF-8 text or code |
| at_id | INTEGER | No | FK | [moments](#moments).id | Effective simulation instant · local key > 0 |
| rule_set_id | INTEGER | No | FK | [rule_sets](#rule_sets).id | Rule set reference · local key > 0 |
| runtime_id | INTEGER | No | FK | [runtimes](#runtimes).id | Runtime reference · local key > 0 |
| receipt | TEXT | No | U2 | — | Idempotency key, reused for retries of this exact input · portable unique key |
| input_hash | TEXT | No | — | — | Input hash · digest + algorithm |
| written_at | TEXT | No | — | — | Written at · UTC ISO 8601 |

Referenced by [timelines](#timelines).fork_id, [batches](#batches).previous_id, [batches](#batches).prior_seal_id, [settlements](#settlements).id, [batch_counts](#batch_counts).batch_id, [imports](#imports).batch_id, [coverage](#coverage).batch_id, [upgrades](#upgrades).batch_id, [records](#records).batch_id, [sessions](#sessions).base_id, [sessions](#sessions).started_id, [session_revisions](#session_revisions).id, [session_outcomes](#session_outcomes).closed_by_id, [checkpoints](#checkpoints).batch_id, [transitions](#transitions).batch_id, [transitions](#transitions).base_id, [rng_states](#rng_states).batch_id, [heads](#heads).last_batch_id, [heads](#heads).last_seal_id, [restore_points](#restore_points).seal_id, [exports](#exports).seal_id, [view_runs](#view_runs).seal_id. [Directory](#directory)

### settlements

Storage · One completed world week across all promotions. At most one per active path and week. Additional unique keys are `week_id`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [batches](#batches).id | Same identity as batches · local key > 0 |
| week_id | INTEGER | No | U1 FK | [weeks](#weeks).id | Week reference · local key > 0 |
| session_id | INTEGER | Yes | FK | [sessions](#sessions).id | Session reference · local key > 0 |
| answers_id | INTEGER | No | FK | [artifacts](#artifacts).id | Answers reference · local key > 0 |
| summary_id | INTEGER | No | FK | [artifacts](#artifacts).id | Summary reference · local key > 0 |
| closed_hash | TEXT | No | — | — | Closed hash · digest + algorithm |
| terminal | INTEGER | No | — | — | Terminal · 0 or 1 |

[Directory](#directory)

### batch_counts

Storage · One independent completeness check per source family. Counts must agree before publication. Additional unique keys are `batch_id + family`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK | — | File-local row identity · local key > 0 |
| batch_id | INTEGER | No | U1 FK | [batches](#batches).id | Batch reference · local key > 0 |
| family | TEXT | No | U1 | — | Family · UTF-8 text or code |
| source_rows | INTEGER | No | — | — | Source rows · whole number |
| stored_rows | INTEGER | No | — | — | Stored rows · whole number |
| evidence_hash | TEXT | No | — | — | Evidence hash · digest + algorithm |

[Directory](#directory)

### artifacts

Storage · One immutable content-addressed document. Every format has a pinned decoder and root type. Additional unique keys are `digest + format_name + format_version`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK | — | File-local row identity · local key > 0 |
| digest | TEXT | No | U1 | — | Digest · digest + algorithm |
| format_name | TEXT | No | U1 | — | Format name · UTF-8 text or code |
| format_version | TEXT | No | U1 | — | Format version · UTF-8 text or code |
| codec | TEXT | No | — | — | Codec · UTF-8 text or code |
| raw_bytes | INTEGER | No | — | — | Raw bytes · whole number |
| body | BLOB | No | — | — | Body · encoded bytes |

Referenced by [worlds](#worlds).opening_config_id, [rule_sets](#rule_sets).constants_id, [rule_sets](#rule_sets).options_id, [settlements](#settlements).answers_id, [settlements](#settlements).summary_id, [imports](#imports).original_id, [records](#records).proof_id, [missing_fields](#missing_fields).source_id, [exchanges](#exchanges).terms_id, [decisions](#decisions).context_id, [options](#options).offered_terms_id, [answers](#answers).response_id, [claims](#claims).content_id, [deliveries](#deliveries).delivered_copy_id, [folds](#folds).final_roster_id, [publications](#publications).rendered_id, [publications](#publications).inputs_id, [story_runs](#story_runs).opening_id, [session_revisions](#session_revisions).draft_id, [checkpoints](#checkpoints).world_state_id, [checkpoints](#checkpoints).game_state_id, [transitions](#transitions).patch_id, [rng_states](#rng_states).state_id, [heads](#heads).current_world_id, [heads](#heads).current_game_id. [Directory](#directory)

### imports

Storage · One unmodified original save and the result of its validation. Additional unique keys are `batch_id`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK | — | File-local row identity · local key > 0 |
| batch_id | INTEGER | No | U1 FK | [batches](#batches).id | Batch reference · local key > 0 |
| original_id | INTEGER | No | FK | [artifacts](#artifacts).id | Original reference · local key > 0 |
| old_engine | TEXT | Yes | — | — | Old engine · UTF-8 text or code |
| old_format | TEXT | Yes | — | — | Old format · UTF-8 text or code |
| validation | TEXT | No | — | — | Validation · UTF-8 text or code |
| method | TEXT | No | — | — | Method in force at this step · UTF-8 text or code |
| source_head_key | TEXT | Yes | — | — | Source head key · portable unique key |
| imported_at | TEXT | No | — | — | Imported at · UTC ISO 8601 |

Referenced by [coverage](#coverage).import_id, [restrictions](#restrictions).baseline_id. [Directory](#directory)

### coverage

Storage · One known span per source and scope. Never equate missing coverage with no events.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK | — | File-local row identity · local key > 0 |
| batch_id | INTEGER | No | FK | [batches](#batches).id | Batch reference · local key > 0 |
| family | TEXT | No | — | — | Family · UTF-8 text or code |
| promotion_id | INTEGER | Yes | FK | [promotions](#promotions).id | Promotion reference · local key > 0 |
| from_week | INTEGER | No | — | — | From week · absolute week ≥ 0 |
| through_week | INTEGER | No | — | — | Through week · absolute week ≥ 0 |
| quality | TEXT | No | — | — | captured, partial, reconstructed, unavailable · UTF-8 text or code |
| reason | TEXT | Yes | — | — | Contemporaneous reason code, with no inferred motive · UTF-8 text or code |
| import_id | INTEGER | Yes | FK | [imports](#imports).id | Import reference · local key > 0 |

[Directory](#directory)

### upgrades

Storage · One safe conversion. Verify the backup before switching the active file. Additional unique keys are `batch_id`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK | — | File-local row identity · local key > 0 |
| batch_id | INTEGER | No | U1 FK | [batches](#batches).id | Batch reference · local key > 0 |
| previous_rules_id | INTEGER | No | FK | [rule_sets](#rule_sets).id | Previous rules reference · local key > 0 |
| next_rules_id | INTEGER | No | FK | [rule_sets](#rule_sets).id | Next rules reference · local key > 0 |
| prior_schema | INTEGER | No | — | — | Prior schema · whole number |
| next_schema | INTEGER | No | — | — | Next schema · whole number |
| effective_week | INTEGER | No | — | — | First week governed by new rules · absolute week ≥ 0 |
| backup_key | TEXT | No | — | — | Backup key · portable unique key |
| backup_hash | TEXT | No | — | — | Backup hash · digest + algorithm |
| before_hash | TEXT | No | — | — | Before hash · digest + algorithm |
| after_hash | TEXT | No | — | — | After hash · digest + algorithm |
| conversion | TEXT | No | — | — | Conversion · UTF-8 text or code |

[Directory](#directory)

## Domain 2

**Evidence and causes**

Every addressable fact has a record key. Shared primary keys attach typed details to the same fact.

Source areas include sim/events.ts · sim/tick.ts · sim/disclosure.ts.

[records](#records) · [events](#events) · [event_roles](#event_roles) · [links](#links) · [amendments](#amendments) · [effects](#effects) · [measures](#measures) · [valueset](#valueset) · [missing_fields](#missing_fields)

### records

Storage · One addressable record. Inherit its effective moment and recording batch in every shared-key subtype. Additional unique keys are `record_key  /  batch_id + entry_no`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK | — | File-local row identity · local key > 0 |
| record_key | TEXT | No | U1 | — | Immutable global key retained through copies and transfers · portable unique key |
| batch_id | INTEGER | No | U2 FK | [batches](#batches).id | Batch reference · local key > 0 |
| entry_no | INTEGER | No | U2 | — | Storage order within the atomic batch · whole number |
| effective_id | INTEGER | No | FK | [moments](#moments).id | Effective reference · local key > 0 |
| family | TEXT | No | — | — | Family · UTF-8 text or code |
| schema_version | INTEGER | No | — | — | Schema revision for decoding this record · whole number |
| provenance | TEXT | No | — | — | native, legacy, reconstructed, amendment · UTF-8 text or code |
| source_key | TEXT | Yes | — | — | Source key · UTF-8 text or code |
| proof_id | INTEGER | Yes | FK | [artifacts](#artifacts).id | Proof reference · local key > 0 |
| proof_path | TEXT | Yes | — | — | pointer inside proof · UTF-8 text or code |

Referenced by [events](#events).id, [links](#links).source_id, [links](#links).target_id, [links](#links).basis_id, [amendments](#amendments).id, [amendments](#amendments).target_id, [amendments](#amendments).replacement_id, [effects](#effects).id, [effects](#effects).cause_id, [effects](#effects).target_id, [valueset](#valueset).ref_value_id, [missing_fields](#missing_fields).record_id, [subjects](#subjects).id, [names](#names).id, [person_profiles](#person_profiles).id, [promotion_profiles](#promotion_profiles).id, [contact_profiles](#contact_profiles).id, [contact_ties](#contact_ties).id, [venue_terms](#venue_terms).id, [positions](#positions).id, [position_ends](#position_ends).id, [grades](#grades).id, [grades](#grades).driver_id, [talent_state](#talent_state).id, [moves](#moves).id, [move_assignments](#move_assignments).id, [move_progress](#move_progress).id, [move_recognition](#move_recognition).id, [estimates](#estimates).id, [estimates](#estimates).target_id, [estimates](#estimates).basis_id, [cards](#cards).id, [card_versions](#card_versions).id, [slots](#slots).id, [slot_versions](#slot_versions).id, [booked_sides](#booked_sides).id, [engagements](#engagements).id, [schedule_changes](#schedule_changes).id, [shows](#shows).id, [occurrences](#occurrences).id, [card_changes](#card_changes).id, [card_changes](#card_changes).cause_id, [match_sides](#match_sides).id, [performers](#performers).id, [phase_choices](#phase_choices).motive_id, [relationships](#relationships).id, [sentiments](#sentiments).id, [sentiments](#sentiments).cause_id, [programs](#programs).id, [program_members](#program_members).id, [program_departures](#program_departures).id, [program_departures](#program_departures).cause_id, [program_premises](#program_premises).id, [program_beats](#program_beats).id, [program_beats](#program_beats).source_id, [town_beats](#town_beats).id, [pair_settlements](#pair_settlements).id, [title_rules](#title_rules).id, [reigns](#reigns).id, [threads](#threads).id, [threads](#threads).topic_id, [exchanges](#exchanges).id, [obligations](#obligations).id, [obligations](#obligations).origin_id, [obligations](#obligations).subject_id, [obligation_actions](#obligation_actions).id, [obligation_actions](#obligation_actions).cause_id, [decisions](#decisions).id, [decisions](#decisions).subject_id, [options](#options).id, [answers](#answers).id, [decision_evidence](#decision_evidence).evidence_id, [motives](#motives).id, [motives](#motives).action_id, [motives](#motives).subject_id, [motives](#motives).basis_id, [decision_effects](#decision_effects).result_id, [claims](#claims).id, [claims](#claims).origin_id, [releases](#releases).id, [deliveries](#deliveries).id, [delivery_receipts](#delivery_receipts).id, [observations](#observations).id, [beliefs](#beliefs).id, [beliefs](#beliefs).about_id, [belief_inputs](#belief_inputs).basis_id, [cases](#cases).id, [case_context](#case_context).id, [case_steps](#case_steps).id, [case_steps](#case_steps).cause_id, [restrictions](#restrictions).id, [restrictions](#restrictions).imposed_by_id, [clearances](#clearances).id, [clearances](#clearances).source_id, [contracts](#contracts).id, [contract_terms](#contract_terms).id, [visits](#visits).id, [visit_dates](#visit_dates).id, [allowances](#allowances).id, [allowance_entries](#allowance_entries).id, [town_state](#town_state).id, [show_promises](#show_promises).id, [office_settings](#office_settings).id, [postings](#postings).id, [postings](#postings).cause_id, [allocations](#allocations).target_id, [reach](#reach).id, [tv_offers](#tv_offers).id, [tv_terms](#tv_terms).id, [recognition](#recognition).id, [control_spans](#control_spans).id, [plans](#plans).id, [plans](#plans).target_id, [plan_steps](#plan_steps).id, [plan_steps](#plan_steps).target_id, [plan_steps](#plan_steps).evidence_id, [forecasts](#forecasts).id, [forecasts](#forecasts).target_id, [publications](#publications).id, [publication_items](#publication_items).source_id, [talent_weeks](#talent_weeks).id, [season_scores](#season_scores).id, [milestones](#milestones).id, [milestones](#milestones).subject_id, [milestones](#milestones).evidence_id, [story_runs](#story_runs).id, [story_steps](#story_steps).id, [story_steps](#story_steps).evidence_id, [session_outcomes](#session_outcomes).item_id, [session_outcomes](#session_outcomes).replacement_id, [view_runs](#view_runs).scope_id, [record_ranks](#record_ranks).subject_id, [record_ranks](#record_ranks).evidence_id, [history_index](#history_index).item_id, [history_inputs](#history_inputs).target_id, [input_sources](#input_sources).evidence_id. [Directory](#directory)

### events

Engine · One engine event or explicitly marked supplemental fact. Engine sequence is unique on this path when supplied. Additional unique keys are `engine_seq`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [records](#records).id | Same identity as records · local key > 0 |
| event_kind | TEXT | No | — | — | See EventType in the code lists · UTF-8 text or code |
| engine_seq | INTEGER | Yes | U1 | — | Engine seq · whole number |
| engine_key | TEXT | Yes | — | — | Original engine identifier, scoped by origin · UTF-8 text or code |
| promotion_id | INTEGER | Yes | FK | [promotions](#promotions).id | Promotion reference · local key > 0 |
| town_id | INTEGER | Yes | FK | [towns](#towns).id | Town reference · local key > 0 |
| show_id | INTEGER | Yes | FK | [shows](#shows).id | Show reference · local key > 0 |
| occurrence_id | INTEGER | Yes | FK | [occurrences](#occurrences).id | Occurrence reference · local key > 0 |
| incident_id | INTEGER | Yes | FK | [cases](#cases).id | Incident reference · local key > 0 |
| source_system | TEXT | No | — | — | Source system · UTF-8 text or code |

Referenced by [event_roles](#event_roles).event_id, [positions](#positions).start_event_id, [position_ends](#position_ends).event_id, [talent_changes](#talent_changes).id, [move_assignments](#move_assignments).reason_event_id, [move_recognition](#move_recognition).source_event_id, [card_versions](#card_versions).source_event_id, [show_exceptions](#show_exceptions).id, [matches](#matches).id, [segments](#segments).id, [promo_effects](#promo_effects).id, [programs](#programs).opening_id, [heat_readings](#heat_readings).id, [program_ends](#program_ends).id, [titles](#titles).introduced_id, [reigns](#reigns).start_event_id, [title_actions](#title_actions).id, [claims](#claims).event_id, [refusal_checks](#refusal_checks).id, [refusals](#refusals).id, [finish_decisions](#finish_decisions).id, [deviations](#deviations).id, [investigations](#investigations).id, [recoveries](#recoveries).id, [room_reactions](#room_reactions).id, [injuries](#injuries).id, [contract_actions](#contract_actions).id, [visit_requests](#visit_requests).id, [allowance_entries](#allowance_entries).cause_id, [prices](#prices).id, [budgets](#budgets).id, [attendance](#attendance).id, [night_books](#night_books).id, [week_books](#week_books).id, [folds](#folds).id, [tv_actions](#tv_actions).id, [broadcasts](#broadcasts).id, [tv_reviews](#tv_reviews).id, [season_books](#season_books).id. [Directory](#directory)

### event_roles

Engine · One role played by a subject in an event. Sorted source participants also retain source order. Additional unique keys are `event_id + role_code + position`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK | — | File-local row identity · local key > 0 |
| event_id | INTEGER | No | U1 FK | [events](#events).id | Event reference · local key > 0 |
| subject_id | INTEGER | No | FK | [subjects](#subjects).id | Subject reference · local key > 0 |
| role_code | TEXT | No | U1 | — | Role in this specific record, independent of the person’s other jobs · UTF-8 text or code |
| position | INTEGER | No | U1 | — | Ordinal within this list · whole number |
| source_position | INTEGER | Yes | — | — | Source position · whole number |
| side_no | INTEGER | Yes | — | — | Side no · whole number |

[Directory](#directory)

### links

Capture · One evidence-backed relationship across records. Causal edges are acyclic. Associations may point either way. Additional unique keys are `source_id + target_id + relation`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK | — | File-local row identity · local key > 0 |
| source_id | INTEGER | No | U1 FK | [records](#records).id | Source reference · local key > 0 |
| target_id | INTEGER | No | U1 FK | [records](#records).id | Target reference · local key > 0 |
| relation | TEXT | No | U1 | — | caused, enabled, blocked, replaced, fulfilled, associated, responds_to · UTF-8 text or code |
| rule_code | TEXT | Yes | — | — | Versioned rule identifier from the active bundle · UTF-8 text or code |
| basis_id | INTEGER | Yes | FK | [records](#records).id | Basis reference · local key > 0 |

[Directory](#directory)

### amendments

Capture · An authorized correction that leaves its target readable. Additional unique keys are `replacement_id`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [records](#records).id | Same identity as records · local key > 0 |
| target_id | INTEGER | No | FK | [records](#records).id | Target reference · local key > 0 |
| replacement_id | INTEGER | Yes | U1 FK | [records](#records).id | Replacement reference · local key > 0 |
| reason | TEXT | No | — | — | Contemporaneous reason code, with no inferred motive · UTF-8 text or code |
| authority_id | INTEGER | Yes | FK | [subjects](#subjects).id | Authority reference · local key > 0 |
| correction_kind | TEXT | No | — | — | Correction kind · UTF-8 text or code |

[Directory](#directory)

### effects

Capture · One change at the time it happened, including reversals within a week. Additional unique keys are `cause_id + step_no`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [records](#records).id | Same identity as records · local key > 0 |
| cause_id | INTEGER | No | U1 FK | [records](#records).id | Recorded trigger, never inferred from sequence · local key > 0 |
| step_no | INTEGER | No | U1 | — | Step no · whole number |
| target_id | INTEGER | No | FK | [records](#records).id | Target reference · local key > 0 |
| measure_id | INTEGER | No | FK | [measures](#measures).id | Measure reference · local key > 0 |
| before_value_id | INTEGER | Yes | FK | [valueset](#valueset).id | Before value reference · local key > 0 |
| after_value_id | INTEGER | Yes | FK | [valueset](#valueset).id | After value reference · local key > 0 |
| reason | TEXT | No | — | — | Contemporaneous reason code, with no inferred motive · UTF-8 text or code |
| rule_code | TEXT | No | — | — | Versioned rule identifier from the active bundle · UTF-8 text or code |

Referenced by [change_sources](#change_sources).effect_id. [Directory](#directory)

### measures

Capture · One versioned field or metric definition with its scope and unit. Additional unique keys are `metric_key + revision`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK | — | File-local row identity · local key > 0 |
| metric_key | TEXT | No | U1 | — | Metric key · UTF-8 text or code |
| revision | INTEGER | No | U1 | — | Revision · whole number |
| domain | TEXT | No | — | — | Domain · UTF-8 text or code |
| value_type | TEXT | No | — | — | integer, real, text, boolean, reference or absent · UTF-8 text or code |
| unit | TEXT | No | — | — | Unit · UTF-8 text or code |
| precision_note | TEXT | No | — | — | Precision note · UTF-8 text or code |
| visibility | TEXT | No | — | — | Private metric by default. Any release needs a claim. · UTF-8 text or code |
| lower_bound | REAL | Yes | — | — | Lower bound · finite binary64 |
| upper_bound | REAL | Yes | — | — | Upper bound · finite binary64 |
| definition | TEXT | No | — | — | Definition · UTF-8 text or code |

Referenced by [effects](#effects).measure_id, [estimates](#estimates).measure_id, [forecasts](#forecasts).measure_id, [milestones](#milestones).measure_id, [history_inputs](#history_inputs).measure_id. [Directory](#directory)

### valueset

Capture · One immutable typed scalar. Exactly one matching value, or a specified absence reason.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK | — | File-local row identity · local key > 0 |
| value_type | TEXT | No | — | — | integer, real, text, boolean, reference or absent · UTF-8 text or code |
| integer_value | INTEGER | Yes | — | — | Integer value · whole number |
| real_value | REAL | Yes | — | — | Real value · finite binary64 |
| string_value | TEXT | Yes | — | — | String value · UTF-8 text or code |
| boolean_value | INTEGER | Yes | — | — | Boolean value · 0 or 1 |
| ref_value_id | INTEGER | Yes | FK | [records](#records).id | Ref value reference · local key > 0 |
| absence | TEXT | Yes | — | — | unknown, inapplicable, unmodeled, deleted · UTF-8 text or code |

Referenced by [effects](#effects).before_value_id, [effects](#effects).after_value_id, [option_inputs](#option_inputs).allowed_id, [option_inputs](#option_inputs).default_value_id, [answer_inputs](#answer_inputs).response_value_id, [motives](#motives).input_value_id, [claim_fields](#claim_fields).field_value_id, [beliefs](#beliefs).believed_value_id, [plan_steps](#plan_steps).promised_id, [plan_steps](#plan_steps).achieved_id, [milestones](#milestones).result_id, [history_inputs](#history_inputs).result_id. [Directory](#directory)

### missing_fields

Capture · One unresolved required historical field on a partial import. Keep the source fragment instead of inventing a reference. Additional unique keys are `record_id + field_path`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK | — | File-local row identity · local key > 0 |
| record_id | INTEGER | No | U1 FK | [records](#records).id | Record reference · local key > 0 |
| field_path | TEXT | No | U1 | — | Escaped JSON Pointer within the declared root · UTF-8 text or code |
| reason | TEXT | No | — | — | Contemporaneous reason code, with no inferred motive · UTF-8 text or code |
| source_id | INTEGER | Yes | FK | [artifacts](#artifacts).id | Source reference · local key > 0 |
| source_path | TEXT | Yes | — | — | Pointer into the preserved source · UTF-8 text or code |

[Directory](#directory)

## Domain 3

**People and places**

Stable identities outlive employment, branding and roles. Intervals end at a separate recorded action.

Source areas include model/types.ts · gen/identity.ts · info/contacts.ts.

[subjects](#subjects) · [source_ids](#source_ids) · [names](#names) · [people](#people) · [person_profiles](#person_profiles) · [promotions](#promotions) · [promotion_profiles](#promotion_profiles) · [offices](#offices) · [contact_profiles](#contact_profiles) · [contact_ties](#contact_ties) · [towns](#towns) · [venues](#venues) · [venue_terms](#venue_terms) · [teams](#teams) · [positions](#positions) · [position_ends](#position_ends)

### subjects

Capture · One persistent actor, place, group, belt, organization or outlet. Names are never keys.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [records](#records).id | Same identity as records · local key > 0 |
| kind | TEXT | No | — | — | person, promotion, office, team, faction, town, venue, title, market, outlet, audience, system · UTF-8 text or code |

Referenced by [event_roles](#event_roles).subject_id, [amendments](#amendments).authority_id, [source_ids](#source_ids).subject_id, [names](#names).subject_id, [people](#people).id, [promotions](#promotions).id, [offices](#offices).id, [towns](#towns).id, [venues](#venues).id, [venue_terms](#venue_terms).operator_id, [teams](#teams).id, [positions](#positions).member_id, [positions](#positions).organization_id, [position_ends](#position_ends).destination_id, [talent_changes](#talent_changes).destination_id, [estimates](#estimates).observer_id, [booked_segments](#booked_segments).target_id, [show_roles](#show_roles).subject_id, [segments](#segments).target_id, [programs](#programs).initiator_id, [program_members](#program_members).subject_id, [titles](#titles).id, [holders](#holders).subject_id, [title_actions](#title_actions).challenger_id, [threads](#threads).initiator_id, [exchanges](#exchanges).sender_id, [exchange_parties](#exchange_parties).subject_id, [obligations](#obligations).debtor_id, [obligations](#obligations).beneficiary_id, [decisions](#decisions).actor_id, [answers](#answers).chooser_id, [motives](#motives).actor_id, [claims](#claims).source_id, [claim_parties](#claim_parties).subject_id, [claim_parties](#claim_parties).office_id, [releases](#releases).publisher_id, [releases](#releases).audience_id, [deliveries](#deliveries).sender_id, [deliveries](#deliveries).recipient_id, [delivery_names](#delivery_names).subject_id, [observations](#observations).observer_id, [beliefs](#beliefs).observer_id, [case_roles](#case_roles).subject_id, [investigations](#investigations).source_id, [restrictions](#restrictions).scope_id, [contracts](#contracts).agency_id, [prices](#prices).set_by_id, [postings](#postings).counterparty_id, [outlets](#outlets).id, [outlets](#outlets).owner_id, [markets](#markets).id, [plans](#plans).author_id, [forecasts](#forecasts).issuer_id, [publications](#publications).publisher_id, [view_runs](#view_runs).viewer_id, [history_index](#history_index).subject_id. [Directory](#directory)

### source_ids

Capture · An engine identifier crosswalk scoped by origin and source namespace. Additional unique keys are `origin_id + namespace + external_key`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK | — | File-local row identity · local key > 0 |
| origin_id | INTEGER | No | U1 FK | [timelines](#timelines).id | Origin reference · local key > 0 |
| namespace | TEXT | No | U1 | — | Namespace · UTF-8 text or code |
| external_key | TEXT | No | U1 | — | Identifier as received from the source · UTF-8 text or code |
| subject_id | INTEGER | No | FK | [subjects](#subjects).id | Subject reference · local key > 0 |

[Directory](#directory)

### names

Capture · One dated name or alias. Parallel names may have different purposes.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [records](#records).id | Same identity as records · local key > 0 |
| subject_id | INTEGER | No | FK | [subjects](#subjects).id | Subject reference · local key > 0 |
| usage | TEXT | No | — | — | legal, ring, billed, brand, former, short · UTF-8 text or code |
| name_text | TEXT | No | — | — | Name text · UTF-8 text or code |
| replaces_id | INTEGER | Yes | FK | [names](#names).id | Earlier version, retained intact · local key > 0 |
| reason | TEXT | Yes | — | — | Contemporaneous reason code, with no inferred motive · UTF-8 text or code |

Referenced by [names](#names).replaces_id, [person_profiles](#person_profiles).ring_name_id. [Directory](#directory)

### people

Engine · One wrestler, staff member, owner, manager or contact, even when that person changes jobs.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [subjects](#subjects).id | Same identity as subjects · local key > 0 |
| birth_week | INTEGER | Yes | — | — | may precede opening · whole number |
| source | TEXT | Yes | — | — | Source · UTF-8 text or code |
| boom | INTEGER | Yes | — | — | Boom · 0 or 1 |
| face_lean | REAL | Yes | — | — | Face lean · finite binary64 |
| heel_lean | REAL | Yes | — | — | Heel lean · finite binary64 |
| division | TEXT | Yes | — | — | men / women · UTF-8 text or code |
| home_id | INTEGER | Yes | FK | [towns](#towns).id | Home reference · local key > 0 |

Referenced by [person_profiles](#person_profiles).person_id, [contact_profiles](#contact_profiles).promoter_id, [contact_ties](#contact_ties).worker_id, [traits](#traits).person_id, [grades](#grades).person_id, [talent_state](#talent_state).person_id, [talent_changes](#talent_changes).person_id, [move_assignments](#move_assignments).person_id, [card_versions](#card_versions).actor_id, [booked_people](#booked_people).person_id, [booked_segments](#booked_segments).speaker_id, [card_changes](#card_changes).outgoing_id, [card_changes](#card_changes).incoming_id, [performers](#performers).person_id, [match_phases](#match_phases).announcer_id, [segments](#segments).speaker_id, [promo_effects](#promo_effects).speaker_id, [promo_effects](#promo_effects).target_id, [relationships](#relationships).low_person_id, [relationships](#relationships).high_person_id, [sentiments](#sentiments).holder_id, [sentiments](#sentiments).target_id, [program_premises](#program_premises).favored_id, [town_beats](#town_beats).winner_id, [pair_settlements](#pair_settlements).winner_id, [pair_settlements](#pair_settlements).holder_id, [case_dispositions](#case_dispositions).worker_id, [refusal_checks](#refusal_checks).worker_id, [finish_decisions](#finish_decisions).performer_id, [investigations](#investigations).about_id, [room_reactions](#room_reactions).about_id, [injuries](#injuries).person_id, [restrictions](#restrictions).person_id, [contracts](#contracts).worker_id, [visits](#visits).worker_id, [visit_requests](#visit_requests).local_worker_id, [visitor_meetings](#visitor_meetings).local_worker_id, [allowance_entries](#allowance_entries).worker_id, [broadcast_items](#broadcast_items).interviewee_id, [broadcast_faces](#broadcast_faces).person_id, [recognition](#recognition).person_id, [control_spans](#control_spans).actor_id, [talent_weeks](#talent_weeks).person_id, [season_scores](#season_scores).person_id, [appearances](#appearances).person_id. [Directory](#directory)

### person_profiles

Capture · One biographical or gimmick revision. Preserve exactly what was known at the time.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [records](#records).id | Same identity as records · local key > 0 |
| person_id | INTEGER | No | FK | [people](#people).id | Person reference · local key > 0 |
| ring_name_id | INTEGER | Yes | FK | [names](#names).id | Ring name reference · local key > 0 |
| billed_from | TEXT | Yes | — | — | Billed from · UTF-8 text or code |
| height_in | REAL | Yes | — | — | Height in · finite binary64 |
| weight_lb | REAL | Yes | — | — | Weight lb · finite binary64 |
| gimmick | TEXT | Yes | — | — | Gimmick · UTF-8 text or code |
| biography | TEXT | Yes | — | — | Biography · UTF-8 text or code |
| portrait_key | TEXT | Yes | — | — | Portrait key · UTF-8 text or code |
| alignment | TEXT | Yes | — | — | face, heel · UTF-8 text or code |
| previous_id | INTEGER | Yes | FK | [person_profiles](#person_profiles).id | Previous reference · local key > 0 |

Referenced by [person_profiles](#person_profiles).previous_id. [Directory](#directory)

### promotions

Engine · One company, including a company outside player control.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [subjects](#subjects).id | Same identity as subjects · local key > 0 |
| founded_year | INTEGER | Yes | — | — | Founded year · whole number |
| initial_home_id | INTEGER | Yes | FK | [towns](#towns).id | Initial home reference · local key > 0 |

Referenced by [coverage](#coverage).promotion_id, [events](#events).promotion_id, [promotion_profiles](#promotion_profiles).promotion_id, [offices](#offices).promotion_id, [teams](#teams).origin_id, [talent_state](#talent_state).promotion_id, [cards](#cards).host_id, [engagements](#engagements).host_id, [programs](#programs).promotion_id, [titles](#titles).founder_id, [title_rules](#title_rules).owner_id, [cases](#cases).promotion_id, [contracts](#contracts).promotion_id, [visits](#visits).host_id, [allowances](#allowances).promotion_id, [town_state](#town_state).promotion_id, [show_promises](#show_promises).promotion_id, [office_settings](#office_settings).promotion_id, [prices](#prices).promotion_id, [budgets](#budgets).promotion_id, [night_books](#night_books).promotion_id, [week_books](#week_books).promotion_id, [postings](#postings).promotion_id, [tv_offers](#tv_offers).promotion_id, [control_spans](#control_spans).promotion_id, [plans](#plans).promotion_id, [season_books](#season_books).promotion_id, [milestones](#milestones).promotion_id, [appearances](#appearances).promotion_id. [Directory](#directory)

### promotion_profiles

Engine · One version of the company identity or booking philosophy.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [records](#records).id | Same identity as records · local key > 0 |
| promotion_id | INTEGER | No | FK | [promotions](#promotions).id | Promotion reference · local key > 0 |
| home_id | INTEGER | Yes | FK | [towns](#towns).id | Home reference · local key > 0 |
| short_name | TEXT | Yes | — | — | Short name · UTF-8 text or code |
| tagline | TEXT | Yes | — | — | Tagline · UTF-8 text or code |
| brand_code | TEXT | Yes | — | — | Brand code · UTF-8 text or code |
| brand_label | TEXT | Yes | — | — | Brand label · UTF-8 text or code |
| primary_color | TEXT | Yes | — | — | Primary color · UTF-8 text or code |
| secondary_color | TEXT | Yes | — | — | Secondary color · UTF-8 text or code |
| history_text | TEXT | Yes | — | — | History text · UTF-8 text or code |
| identity_text | TEXT | Yes | — | — | Identity text · UTF-8 text or code |
| circuit_name | TEXT | Yes | — | — | Circuit name · UTF-8 text or code |
| tentpole_name | TEXT | Yes | — | — | Tentpole name · UTF-8 text or code |
| feature_style | TEXT | Yes | — | — | Feature style · UTF-8 text or code |
| roster_style | TEXT | Yes | — | — | Roster style · UTF-8 text or code |

[Directory](#directory)

### offices

Engine · One outside business contact office, even if no full promotion is simulated.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [subjects](#subjects).id | Same identity as subjects · local key > 0 |
| promotion_id | INTEGER | Yes | FK | [promotions](#promotions).id | Promotion reference · local key > 0 |
| region | TEXT | Yes | — | — | Region · UTF-8 text or code |

Referenced by [contact_profiles](#contact_profiles).office_id, [talent_state](#talent_state).destination_id. [Directory](#directory)

### contact_profiles

Engine · One outside promoter and hidden honesty grade at an office.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [records](#records).id | Same identity as records · local key > 0 |
| office_id | INTEGER | No | FK | [offices](#offices).id | Office reference · local key > 0 |
| promoter_id | INTEGER | No | FK | [people](#people).id | Promoter reference · local key > 0 |
| honesty | REAL | No | — | — | Honesty · finite binary64 |

Referenced by [contact_ties](#contact_ties).profile_id. [Directory](#directory)

### contact_ties

Engine · One dated source stake toward a specific worker.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [records](#records).id | Same identity as records · local key > 0 |
| profile_id | INTEGER | No | FK | [contact_profiles](#contact_profiles).id | Profile reference · local key > 0 |
| worker_id | INTEGER | No | FK | [people](#people).id | Worker reference · local key > 0 |
| stake | TEXT | No | — | — | friend, neutral, grudge · UTF-8 text or code |

[Directory](#directory)

### towns

Engine · One distinct town in the simulation.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [subjects](#subjects).id | Same identity as subjects · local key > 0 |
| region | TEXT | Yes | — | — | Region · UTF-8 text or code |
| country | TEXT | Yes | — | — | Country · UTF-8 text or code |

Referenced by [weeks](#weeks).saturday_town_id, [events](#events).town_id, [people](#people).home_id, [promotions](#promotions).initial_home_id, [promotion_profiles](#promotion_profiles).home_id, [venues](#venues).town_id, [move_recognition](#move_recognition).town_id, [schedule_changes](#schedule_changes).town_id, [promo_towns](#promo_towns).town_id, [program_beats](#program_beats).town_id, [town_beats](#town_beats).town_id, [releases](#releases).town_id, [visit_markets](#visit_markets).town_id, [town_state](#town_state).town_id, [postings](#postings).town_id, [markets](#markets).home_id, [reach](#reach).town_id, [tv_actions](#tv_actions).town_id, [recognition](#recognition).town_id, [appearances](#appearances).town_id. [Directory](#directory)

### venues

Capture · One building, including separately identified houses in one town.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [subjects](#subjects).id | Same identity as subjects · local key > 0 |
| town_id | INTEGER | No | FK | [towns](#towns).id | Town reference · local key > 0 |
| opened_year | INTEGER | Yes | — | — | Opened year · whole number |

Referenced by [venue_terms](#venue_terms).venue_id, [schedule_changes](#schedule_changes).venue_id. [Directory](#directory)

### venue_terms

Capture · One dated capacity and rental arrangement for a building.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [records](#records).id | Same identity as records · local key > 0 |
| venue_id | INTEGER | No | FK | [venues](#venues).id | Venue reference · local key > 0 |
| capacity | INTEGER | No | — | — | Capacity · whole number |
| fixed_rent | INTEGER | Yes | — | — | Fixed rent · signed cents |
| per_seat | INTEGER | Yes | — | — | Per seat · signed cents |
| gate_share | REAL | Yes | — | — | Gate share · fraction 0–1 |
| operator_id | INTEGER | Yes | FK | [subjects](#subjects).id | Operator reference · local key > 0 |

[Directory](#directory)

### teams

Future · One team or faction regardless of personnel changes.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [subjects](#subjects).id | Same identity as subjects · local key > 0 |
| team_kind | TEXT | No | — | — | tag, stable, faction · UTF-8 text or code |
| origin_id | INTEGER | Yes | FK | [promotions](#promotions).id | Origin reference · local key > 0 |

Referenced by [booked_sides](#booked_sides).team_id, [match_sides](#match_sides).team_id. [Directory](#directory)

### positions

Capture · One appointment, membership, ownership, roster spot or prospect entry. One person may hold several simultaneously.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [records](#records).id | Same identity as records · local key > 0 |
| member_id | INTEGER | No | FK | [subjects](#subjects).id | Member reference · local key > 0 |
| organization_id | INTEGER | No | FK | [subjects](#subjects).id | Organization reference · local key > 0 |
| role_code | TEXT | No | — | — | Role in this specific record, independent of the person’s other jobs · UTF-8 text or code |
| contract_id | INTEGER | Yes | FK | [contracts](#contracts).id | Contract reference · local key > 0 |
| years_in_business | REAL | Yes | — | — | Years in business · finite binary64 |
| archetype | TEXT | Yes | — | — | old_schooler / money_man / showman / expansionist · UTF-8 text or code |
| start_event_id | INTEGER | Yes | FK | [events](#events).id | Start event reference · local key > 0 |

Referenced by [position_ends](#position_ends).position_id, [talent_changes](#talent_changes).position_id. [Directory](#directory)

### position_ends

Capture · One effective exit from an appointment. A return starts another position. Additional unique keys are `position_id`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [records](#records).id | Same identity as records · local key > 0 |
| position_id | INTEGER | No | U1 FK | [positions](#positions).id | Position reference · local key > 0 |
| reason | TEXT | No | — | — | Contemporaneous reason code, with no inferred motive · UTF-8 text or code |
| event_id | INTEGER | Yes | FK | [events](#events).id | Event reference · local key > 0 |
| destination_id | INTEGER | Yes | FK | [subjects](#subjects).id | Destination reference · local key > 0 |

[Directory](#directory)

## Domain 4

**Talent and development**

Store an initial reading and each change. Views can reconstruct a full roster without writing an unchanged person every week.

Source areas include model/types.ts · sim/moves.ts · sim/talent.ts · core/belief.ts.

[traits](#traits) · [grades](#grades) · [talent_state](#talent_state) · [workload](#workload) · [talent_changes](#talent_changes) · [moves](#moves) · [move_assignments](#move_assignments) · [move_progress](#move_progress) · [move_recognition](#move_recognition) · [estimates](#estimates)

### traits

Engine · One original trait per person. All eight generated traits survive retirement. Additional unique keys are `person_id + trait_code`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK | — | File-local row identity · local key > 0 |
| person_id | INTEGER | No | U1 FK | [people](#people).id | Person reference · local key > 0 |
| trait_code | TEXT | No | U1 | — | athleticism, constitution, charisma, creativity, businessSense, workEthic, loyalty, ego · UTF-8 text or code |
| start_value | REAL | No | — | — | Initial trait rating · finite binary64 |
| floor_value | REAL | No | — | — | Minimum modeled rating · finite binary64 |
| ceiling_value | REAL | No | — | — | Maximum modeled rating · finite binary64 |

[Directory](#directory)

### grades

Engine · One dated wrestler or staff grade. Keep separate readings when the same person works two roles.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [records](#records).id | Same identity as records · local key > 0 |
| person_id | INTEGER | No | FK | [people](#people).id | Person reference · local key > 0 |
| role_code | TEXT | No | — | — | Role in this specific record, independent of the person’s other jobs · UTF-8 text or code |
| grade_code | TEXT | No | — | — | Wrestler physicality, persona, storytelling, face, heel or one of the role grades in the source inventory. · UTF-8 text or code |
| grade_value | REAL | No | — | — | Value at this moment under the active grading scale. Never round before storage. · finite binary64 |
| floor_value | REAL | Yes | — | — | Minimum modeled rating · finite binary64 |
| ceiling_value | REAL | Yes | — | — | Maximum modeled rating · finite binary64 |
| driver_id | INTEGER | Yes | FK | [records](#records).id | Driver reference · local key > 0 |

[Directory](#directory)

### talent_state

Engine · One wrestler state at introduction or material change. Scope loyalty and employment to the appropriate promotion.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [records](#records).id | Same identity as records · local key > 0 |
| person_id | INTEGER | No | FK | [people](#people).id | Person reference · local key > 0 |
| promotion_id | INTEGER | Yes | FK | [promotions](#promotions).id | Promotion reference · local key > 0 |
| status | TEXT | No | — | — | prospect / active / suspended / away / retired / released / departed / unsigned · UTF-8 text or code |
| alignment | TEXT | No | — | — | Alignment · UTF-8 text or code |
| turned_week | INTEGER | Yes | — | — | Turned week · absolute week ≥ 0 |
| camera | REAL | Yes | — | — | Hidden camera grade · finite binary64 |
| star_power | REAL | No | — | — | Star power · finite binary64 |
| self_promos | INTEGER | Yes | — | — | Self promos · whole number |
| longevity | REAL | No | — | — | Longevity · finite binary64 |
| initial_longevity | REAL | No | — | — | Initial longevity · finite binary64 |
| loyalty | REAL | No | — | — | Promoter loyalty at this instant · finite binary64 |
| do_business | REAL | No | — | — | Internal willingness rating. Expose the permitted band through a claim. · finite binary64 |
| refusal_precedent | REAL | No | — | — | Refusal precedent · finite binary64 |
| suspension_left | INTEGER | No | — | — | Suspension left · whole number |
| away_left | INTEGER | Yes | — | — | Away left · whole number |
| returned_week | INTEGER | Yes | — | — | Returned week · absolute week ≥ 0 |
| retirement_pending | INTEGER | No | — | — | Retirement pending · 0 or 1 |
| departure_pending | INTEGER | No | — | — | Departure pending · 0 or 1 |
| leaving_reason | TEXT | Yes | — | — | Leaving reason · UTF-8 text or code |
| weeks_short | INTEGER | Yes | — | — | Consecutive weeks of inadequate pay · whole number |
| pay_pull | REAL | Yes | — | — | Pay pressure input for departure · finite binary64 |
| destination_id | INTEGER | Yes | FK | [offices](#offices).id | Destination reference · local key > 0 |
| unbooked_weeks | INTEGER | No | — | — | Unbooked weeks · whole number |
| career_matches | INTEGER | No | — | — | Career matches · whole number |
| lifetime_appearances | INTEGER | No | — | — | Lifetime appearances · whole number |

Referenced by [workload](#workload).state_id. [Directory](#directory)

### workload

Engine · A recent-night input preserved in its actual engine order. Full performed history remains independent. Additional unique keys are `state_id + position`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK | — | File-local row identity · local key > 0 |
| state_id | INTEGER | No | U1 FK | [talent_state](#talent_state).id | State reference · local key > 0 |
| position | INTEGER | No | U1 | — | Original array order, oldest first · whole number |
| nights | INTEGER | No | — | — | Nights · whole number |

[Directory](#directory)

### talent_changes

Engine · One change of status, alignment or roster standing caused by an event.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [events](#events).id | Same identity as events · local key > 0 |
| person_id | INTEGER | No | FK | [people](#people).id | Person reference · local key > 0 |
| action | TEXT | No | — | — | Action · UTF-8 text or code |
| previous_status | TEXT | Yes | — | — | Previous status · UTF-8 text or code |
| new_status | TEXT | Yes | — | — | New status · UTF-8 text or code |
| from_alignment | TEXT | Yes | — | — | From alignment · UTF-8 text or code |
| to_alignment | TEXT | Yes | — | — | To alignment · UTF-8 text or code |
| destination_id | INTEGER | Yes | FK | [subjects](#subjects).id | Destination reference · local key > 0 |
| reason | TEXT | Yes | — | — | Contemporaneous reason code, with no inferred motive · UTF-8 text or code |
| age_years | REAL | Yes | — | — | Age when the event happened · finite binary64 |
| position_id | INTEGER | Yes | FK | [positions](#positions).id | Position reference · local key > 0 |
| source_week | INTEGER | Yes | — | — | Source week · absolute week ≥ 0 |

[Directory](#directory)

### moves

Engine · One defined signature move under a named ruleset. Additional unique keys are `rule_set_id + move_code`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [records](#records).id | Same identity as records · local key > 0 |
| rule_set_id | INTEGER | No | U1 FK | [rule_sets](#rule_sets).id | Rule set reference · local key > 0 |
| move_code | TEXT | No | U1 | — | Move code · UTF-8 text or code |
| label | TEXT | No | — | — | Label · UTF-8 text or code |
| style | TEXT | No | — | — | hold / throw / strike / aerial · UTF-8 text or code |

Referenced by [move_assignments](#move_assignments).chosen_id, [move_assignments](#move_assignments).first_choice_id, [move_assignments](#move_assignments).second_choice_id, [move_attempts](#move_attempts).move_id. [Directory](#directory)

### move_assignments

Engine · One run using a move, including the booker’s two suggestions.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [records](#records).id | Same identity as records · local key > 0 |
| person_id | INTEGER | No | FK | [people](#people).id | Person reference · local key > 0 |
| chosen_id | INTEGER | No | FK | [moves](#moves).id | Chosen reference · local key > 0 |
| first_choice_id | INTEGER | Yes | FK | [moves](#moves).id | First choice reference · local key > 0 |
| second_choice_id | INTEGER | Yes | FK | [moves](#moves).id | Second choice reference · local key > 0 |
| since_week | INTEGER | No | — | — | Since week · absolute week ≥ 0 |
| reason_event_id | INTEGER | Yes | FK | [events](#events).id | Reason event reference · local key > 0 |

Referenced by [move_progress](#move_progress).assignment_id, [move_recognition](#move_recognition).assignment_id. [Directory](#directory)

### move_progress

Engine · A change in skill using a signature move.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [records](#records).id | Same identity as records · local key > 0 |
| assignment_id | INTEGER | No | FK | [move_assignments](#move_assignments).id | Assignment reference · local key > 0 |
| reliability | REAL | No | — | — | Reliability · finite binary64 |
| tries | INTEGER | No | — | — | Tries · whole number |
| hits | INTEGER | No | — | — | Hits · whole number |
| wins | INTEGER | No | — | — | Wins · whole number |

[Directory](#directory)

### move_recognition

Engine · One local change or threshold crossing for a move.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [records](#records).id | Same identity as records · local key > 0 |
| assignment_id | INTEGER | No | FK | [move_assignments](#move_assignments).id | Assignment reference · local key > 0 |
| town_id | INTEGER | No | FK | [towns](#towns).id | Town reference · local key > 0 |
| recognition | REAL | No | — | — | Local recognition measured at this point · finite binary64 |
| threshold | TEXT | Yes | — | — | Threshold code reached in this market · UTF-8 text or code |
| source_event_id | INTEGER | Yes | FK | [events](#events).id | Source event reference · local key > 0 |

[Directory](#directory)

### estimates

Engine · One observer’s estimate of another subject or pairing. The true grade is always separate.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [records](#records).id | Same identity as records · local key > 0 |
| observer_id | INTEGER | No | FK | [subjects](#subjects).id | Observer reference · local key > 0 |
| target_id | INTEGER | No | FK | [records](#records).id | Target reference · local key > 0 |
| measure_id | INTEGER | No | FK | [measures](#measures).id | Measure reference · local key > 0 |
| estimate | REAL | Yes | — | — | Estimate · finite binary64 |
| error_value | REAL | No | — | — | Persistent signed estimation error · finite binary64 |
| observation_count | INTEGER | No | — | — | Observation count · whole number |
| confidence | REAL | Yes | — | — | Confidence · finite binary64 |
| engine_key | TEXT | No | — | — | Original engine identifier, scoped by origin · UTF-8 text or code |
| prior_id | INTEGER | Yes | FK | [estimates](#estimates).id | Prior reference · local key > 0 |
| basis_id | INTEGER | Yes | FK | [records](#records).id | Basis reference · local key > 0 |

Referenced by [estimates](#estimates).prior_id. [Directory](#directory)

## Domain 5

**Cards and touring**

A plan can be revised and toured. One slot can have many independent nightly occurrences.

Source areas include model/types.ts · sim/calendar.ts · sim/card.ts · sim/tick.ts.

[cards](#cards) · [card_versions](#card_versions) · [slots](#slots) · [slot_versions](#slot_versions) · [booked_matches](#booked_matches) · [booked_sides](#booked_sides) · [booked_people](#booked_people) · [booked_segments](#booked_segments) · [engagements](#engagements) · [schedule_changes](#schedule_changes) · [shows](#shows) · [show_roles](#show_roles) · [occurrences](#occurrences) · [card_changes](#card_changes) · [show_exceptions](#show_exceptions)

### cards

Engine · One booking document owned by a promotion. A loop is a single document.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [records](#records).id | Same identity as records · local key > 0 |
| host_id | INTEGER | No | FK | [promotions](#promotions).id | Host reference · local key > 0 |
| kind | TEXT | No | — | — | loop / big / tentpole · UTF-8 text or code |
| source_card_key | TEXT | Yes | — | — | Source card key · UTF-8 text or code |
| label | TEXT | Yes | — | — | Label · UTF-8 text or code |

Referenced by [card_versions](#card_versions).card_id, [slots](#slots).card_id, [schedule_changes](#schedule_changes).card_id. [Directory](#directory)

### card_versions

Capture · A real proposal, approved, advertised, locked or night-specific revision. Earlier versions never change. Additional unique keys are `card_id + revision`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [records](#records).id | Same identity as records · local key > 0 |
| card_id | INTEGER | No | U1 FK | [cards](#cards).id | Card reference · local key > 0 |
| revision | INTEGER | No | U1 | — | Revision · whole number |
| stage | TEXT | No | — | — | Stage · UTF-8 text or code |
| previous_id | INTEGER | Yes | FK | [card_versions](#card_versions).id | Previous reference · local key > 0 |
| actor_id | INTEGER | Yes | FK | [people](#people).id | Actor reference · local key > 0 |
| decision_id | INTEGER | Yes | FK | [decisions](#decisions).id | Decision reference · local key > 0 |
| source_event_id | INTEGER | Yes | FK | [events](#events).id | Source event reference · local key > 0 |
| note | TEXT | Yes | — | — | Note · UTF-8 text or code |
| fault | TEXT | Yes | — | — | Fault · UTF-8 text or code |

Referenced by [card_versions](#card_versions).previous_id, [slot_versions](#slot_versions).version_id, [shows](#shows).advertised_id, [shows](#shows).locked_id, [shows](#shows).night_version_id, [options](#options).proposed_card_id, [publications](#publications).card_version_id. [Directory](#directory)

### slots

Capture · One stable intended bout or segment across revisions. Reordering does not change its identity.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [records](#records).id | Same identity as records · local key > 0 |
| card_id | INTEGER | No | FK | [cards](#cards).id | Card reference · local key > 0 |
| item_kind | TEXT | No | — | — | match, promo, angle · UTF-8 text or code |
| source_slot_key | TEXT | Yes | — | — | Source slot key · UTF-8 text or code |

Referenced by [slot_versions](#slot_versions).slot_id, [booked_segments](#booked_segments).anchor_id, [occurrences](#occurrences).slot_id, [card_changes](#card_changes).slot_id, [promo_effects](#promo_effects).slot_id, [cases](#cases).original_slot_id, [broadcast_items](#broadcast_items).slot_id. [Directory](#directory)

### slot_versions

Capture · The exact contents and order of one slot in a particular bill. Omission in a later version is explicit via an edit. Additional unique keys are `version_id + slot_id  /  version_id + running_order`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [records](#records).id | Same identity as records · local key > 0 |
| version_id | INTEGER | No | U1U2 FK | [card_versions](#card_versions).id | Version reference · local key > 0 |
| slot_id | INTEGER | No | U1 FK | [slots](#slots).id | Slot reference · local key > 0 |
| running_order | INTEGER | No | U2 | — | Running order · whole number |
| position_label | TEXT | Yes | — | — | Opener, feature, main or other ordered role on the bill · UTF-8 text or code |
| focus_share | REAL | Yes | — | — | Focus share · fraction 0–1 |
| production_share | REAL | Yes | — | — | Production share · fraction 0–1 |
| hype_share | REAL | Yes | — | — | Hype share · fraction 0–1 |

Referenced by [booked_matches](#booked_matches).id, [booked_segments](#booked_segments).id, [occurrences](#occurrences).advertised_id, [occurrences](#occurrences).locked_id, [occurrences](#occurrences).final_terms_id, [card_changes](#card_changes).earlier_id, [card_changes](#card_changes).later_id. [Directory](#directory)

### booked_matches

Engine · One planned contest, including a changed finish after a refusal.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [slot_versions](#slot_versions).id | Same identity as slot_versions · local key > 0 |
| winning_side_id | INTEGER | Yes | FK | [booked_sides](#booked_sides).id | Winning side reference · local key > 0 |
| finish | TEXT | No | — | — | clean / dirty / dq / draw · UTF-8 text or code |
| minutes | INTEGER | No | — | — | Minutes · whole number |
| blowoff | INTEGER | No | — | — | Blowoff · 0 or 1 |
| stipulation | TEXT | Yes | — | — | falls / nodq / cage / llt · UTF-8 text or code |
| falls_score | TEXT | Yes | — | — | 2-1 / 2-0 / 1-1 · UTF-8 text or code |
| title_id | INTEGER | Yes | FK | [titles](#titles).id | Title reference · local key > 0 |

Referenced by [booked_sides](#booked_sides).bout_id, [refusal_checks](#refusal_checks).booking_id, [refusals](#refusals).changed_booking_id, [deviations](#deviations).intended_id. [Directory](#directory)

### booked_sides

Capture · One planned side. Side order and winning side are independent. Additional unique keys are `bout_id + side_no`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [records](#records).id | Same identity as records · local key > 0 |
| bout_id | INTEGER | No | U1 FK | [booked_matches](#booked_matches).id | Bout reference · local key > 0 |
| side_no | INTEGER | No | U1 | — | Side no · whole number |
| team_id | INTEGER | Yes | FK | [teams](#teams).id | Team reference · local key > 0 |
| billed_as | TEXT | Yes | — | — | Billed as · UTF-8 text or code |

Referenced by [booked_matches](#booked_matches).winning_side_id, [booked_people](#booked_people).side_id, [match_sides](#match_sides).planned_side_id. [Directory](#directory)

### booked_people

Engine · One person as billed on one planned side. Additional unique keys are `side_id + member_no`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK | — | File-local row identity · local key > 0 |
| side_id | INTEGER | No | U1 FK | [booked_sides](#booked_sides).id | Side reference · local key > 0 |
| member_no | INTEGER | No | U1 | — | Member no · whole number |
| person_id | INTEGER | No | FK | [people](#people).id | Person reference · local key > 0 |
| role_code | TEXT | No | — | — | Role in this specific record, independent of the person’s other jobs · UTF-8 text or code |
| billed_as | TEXT | No | — | — | Billed as · UTF-8 text or code |
| move_call | TEXT | Yes | — | — | try, save · UTF-8 text or code |

[Directory](#directory)

### booked_segments

Engine · One planned promo or other angle and its intended placement.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [slot_versions](#slot_versions).id | Same identity as slot_versions · local key > 0 |
| speaker_id | INTEGER | No | FK | [people](#people).id | Speaker reference · local key > 0 |
| target_id | INTEGER | Yes | FK | [subjects](#subjects).id | Target reference · local key > 0 |
| focus | TEXT | Yes | — | — | self, match · UTF-8 text or code |
| tone | TEXT | Yes | — | — | over, heat · UTF-8 text or code |
| anchor_id | INTEGER | Yes | FK | [slots](#slots).id | Anchor reference · local key > 0 |
| placement | TEXT | Yes | — | — | before, after · UTF-8 text or code |
| script_text | TEXT | Yes | — | — | Script text · UTF-8 text or code |

[Directory](#directory)

### engagements

Capture · One calendar engagement independent of rescheduling.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [records](#records).id | Same identity as records · local key > 0 |
| host_id | INTEGER | No | FK | [promotions](#promotions).id | Host reference · local key > 0 |
| brand_name | TEXT | Yes | — | — | Brand name · UTF-8 text or code |
| kind | TEXT | No | — | — | Kind · UTF-8 text or code |

Referenced by [schedule_changes](#schedule_changes).engagement_id, [schedule_changes](#schedule_changes).replacement_id. [Directory](#directory)

### schedule_changes

Capture · One scheduling, relocation, postponement or cancellation action for an engagement. Additional unique keys are `engagement_id + revision`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [records](#records).id | Same identity as records · local key > 0 |
| engagement_id | INTEGER | No | U1 FK | [engagements](#engagements).id | Engagement reference · local key > 0 |
| revision | INTEGER | No | U1 | — | Revision · whole number |
| action | TEXT | No | — | — | Action · UTF-8 text or code |
| proposed_for_id | INTEGER | Yes | FK | [moments](#moments).id | Proposed for reference · local key > 0 |
| town_id | INTEGER | Yes | FK | [towns](#towns).id | Town reference · local key > 0 |
| venue_id | INTEGER | Yes | FK | [venues](#venues).id | Venue reference · local key > 0 |
| card_id | INTEGER | Yes | FK | [cards](#cards).id | Card reference · local key > 0 |
| reason | TEXT | Yes | — | — | Contemporaneous reason code, with no inferred motive · UTF-8 text or code |
| replacement_id | INTEGER | Yes | FK | [engagements](#engagements).id | Replacement reference · local key > 0 |

Referenced by [shows](#shows).schedule_id, [show_exceptions](#show_exceptions).schedule_id. [Directory](#directory)

### shows

Engine · One actual or canceled show date, including its final bill. Identity does not depend on weekday. Additional unique keys are `schedule_id`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [records](#records).id | Same identity as records · local key > 0 |
| schedule_id | INTEGER | No | U1 FK | [schedule_changes](#schedule_changes).id | Schedule reference · local key > 0 |
| source_show_key | TEXT | Yes | — | — | Source show key · UTF-8 text or code |
| advertised_id | INTEGER | Yes | FK | [card_versions](#card_versions).id | Advertised reference · local key > 0 |
| locked_id | INTEGER | Yes | FK | [card_versions](#card_versions).id | Locked reference · local key > 0 |
| night_version_id | INTEGER | Yes | FK | [card_versions](#card_versions).id | Night version reference · local key > 0 |
| status | TEXT | No | — | — | held, canceled · UTF-8 text or code |
| start_id | INTEGER | Yes | FK | [moments](#moments).id | Start reference · local key > 0 |
| close_id | INTEGER | Yes | FK | [moments](#moments).id | Close reference · local key > 0 |

Referenced by [events](#events).show_id, [show_roles](#show_roles).show_id, [occurrences](#occurrences).show_id, [visit_dates](#visit_dates).paid_show_id, [show_promises](#show_promises).show_id, [attendance](#attendance).held_show_id, [night_books](#night_books).held_show_id, [postings](#postings).show_id, [broadcasts](#broadcasts).source_show_id. [Directory](#directory)

### show_roles

Capture · A host, co-promoter, booker, announcer or other staff member working a show. Additional unique keys are `show_id + subject_id + role_code`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK | — | File-local row identity · local key > 0 |
| show_id | INTEGER | No | U1 FK | [shows](#shows).id | Show reference · local key > 0 |
| subject_id | INTEGER | No | U1 FK | [subjects](#subjects).id | Subject reference · local key > 0 |
| role_code | TEXT | No | U1 | — | Role in this specific record, independent of the person’s other jobs · UTF-8 text or code |
| share | REAL | Yes | — | — | Share · fraction 0–1 |

[Directory](#directory)

### occurrences

Capture · One slot on one show, including a scratch. Added slots still receive an identity. Additional unique keys are `show_id + slot_id  /  show_id + actual_order`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [records](#records).id | Same identity as records · local key > 0 |
| show_id | INTEGER | No | U1U2 FK | [shows](#shows).id | Show reference · local key > 0 |
| slot_id | INTEGER | No | U1 FK | [slots](#slots).id | Slot reference · local key > 0 |
| advertised_id | INTEGER | Yes | FK | [slot_versions](#slot_versions).id | Advertised reference · local key > 0 |
| locked_id | INTEGER | Yes | FK | [slot_versions](#slot_versions).id | Locked reference · local key > 0 |
| final_terms_id | INTEGER | Yes | FK | [slot_versions](#slot_versions).id | Final terms reference · local key > 0 |
| actual_order | INTEGER | Yes | U2 | — | Actual order · whole number |
| position_label | TEXT | Yes | — | — | Opener, feature, main or other ordered role on the bill · UTF-8 text or code |
| status | TEXT | No | — | — | performed, dropped, canceled · UTF-8 text or code |
| replaced_id | INTEGER | Yes | FK | [occurrences](#occurrences).id | Replaced reference · local key > 0 |

Referenced by [events](#events).occurrence_id, [occurrences](#occurrences).replaced_id, [card_changes](#card_changes).occurrence_id, [matches](#matches).performed_slot_id, [segments](#segments).performed_slot_id, [segments](#segments).anchor_id, [cases](#cases).occurrence_id, [appearances](#appearances).occurrence_id. [Directory](#directory)

### card_changes

Engine · One add, substitution, scratch, reorder or terms change, with its trigger.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [records](#records).id | Same identity as records · local key > 0 |
| slot_id | INTEGER | No | FK | [slots](#slots).id | Slot reference · local key > 0 |
| earlier_id | INTEGER | Yes | FK | [slot_versions](#slot_versions).id | Earlier reference · local key > 0 |
| later_id | INTEGER | Yes | FK | [slot_versions](#slot_versions).id | Later reference · local key > 0 |
| occurrence_id | INTEGER | Yes | FK | [occurrences](#occurrences).id | Occurrence reference · local key > 0 |
| change_code | TEXT | No | — | — | Change code · UTF-8 text or code |
| outgoing_id | INTEGER | Yes | FK | [people](#people).id | Outgoing reference · local key > 0 |
| incoming_id | INTEGER | Yes | FK | [people](#people).id | Incoming reference · local key > 0 |
| reason | TEXT | Yes | — | — | Contemporaneous reason code, with no inferred motive · UTF-8 text or code |
| continuing | INTEGER | Yes | — | — | Continuing · 0 or 1 |
| same_alignment | INTEGER | Yes | — | — | Same alignment · 0 or 1 |
| cause_id | INTEGER | No | FK | [records](#records).id | Recorded trigger, never inferred from sequence · local key > 0 |

[Directory](#directory)

### show_exceptions

Engine · One shortage or cancellation even when nobody appeared.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [events](#events).id | Same identity as events · local key > 0 |
| schedule_id | INTEGER | No | FK | [schedule_changes](#schedule_changes).id | Schedule reference · local key > 0 |
| available_bouts | INTEGER | Yes | — | — | Available bouts · whole number |
| minimum_bouts | INTEGER | Yes | — | — | Minimum bouts · whole number |
| prepaid_budget | INTEGER | Yes | — | — | Prepaid budget · signed cents |
| reason | TEXT | Yes | — | — | Contemporaneous reason code, with no inferred motive · UTF-8 text or code |

[Directory](#directory)

## Domain 6

**Performances and angles**

A result represents a single performed bout. Actual sides and performers remain independent of the bill.

Source areas include sim/tick.ts · match/fit.ts · sim/phases.ts · model/types.ts.

[matches](#matches) · [match_sides](#match_sides) · [performers](#performers) · [match_phases](#match_phases) · [phase_choices](#phase_choices) · [falls](#falls) · [move_attempts](#move_attempts) · [segments](#segments) · [promo_effects](#promo_effects) · [promo_towns](#promo_towns)

### matches

Engine · The official result for one occurrence. Its event and occurrence must point to the same contest. Additional unique keys are `performed_slot_id`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [events](#events).id | Same identity as events · local key > 0 |
| performed_slot_id | INTEGER | No | U1 FK | [occurrences](#occurrences).id | Performed slot reference · local key > 0 |
| finish | TEXT | No | — | — | clean, dirty, dq, draw, no_contest · UTF-8 text or code |
| winning_side_id | INTEGER | Yes | FK | [match_sides](#match_sides).id | Winning side reference · local key > 0 |
| minutes | INTEGER | No | — | — | Minutes · whole number |
| stipulation | TEXT | Yes | — | — | falls / nodq / cage / llt · UTF-8 text or code |
| fall_score | TEXT | Yes | — | — | 2-1 / 2-0 / 1-1 · UTF-8 text or code |
| stars_raw | REAL | Yes | — | — | Unrounded simulation rating · finite binary64 |
| stars_display | REAL | Yes | — | — | Official quarter-star rating as originally awarded · finite binary64 |
| critic_stars | REAL | Yes | — | — | Contemporary critic rating as published · finite binary64 |
| reported_first_fall | TEXT | Yes | — | — | Name as reported. Preserve separately from a simulated fall. · UTF-8 text or code |
| upset | INTEGER | Yes | — | — | True only if reported as an upset · 0 or 1 |
| tired_after | INTEGER | Yes | — | — | pair threshold in minutes · whole number |
| quality_raw | REAL | Yes | — | — | mOut · finite binary64 |
| sells | INTEGER | No | — | — | Number of phases sold by the announcer · whole number |
| style_phase | TEXT | Yes | — | — | Style phase · UTF-8 text or code |
| style_factor | REAL | Yes | — | — | Style-fit multiplier · finite binary64 |
| focus_share | REAL | Yes | — | — | Focus share · fraction 0–1 |
| production_share | REAL | Yes | — | — | Production share · fraction 0–1 |
| hype_share | REAL | Yes | — | — | Hype share · fraction 0–1 |
| match_index | INTEGER | No | — | — | Original zero-based bout index · whole number |
| match_count | INTEGER | No | — | — | Number of matches on this night · whole number |

Referenced by [match_sides](#match_sides).bout_id, [match_phases](#match_phases).bout_id, [falls](#falls).bout_id, [town_beats](#town_beats).bout_id, [program_ends](#program_ends).bout_id, [pair_settlements](#pair_settlements).bout_id, [title_stakes](#title_stakes).bout_id, [reigns](#reigns).won_in_id, [title_actions](#title_actions).bout_id, [deviations](#deviations).bout_id, [injuries](#injuries).bout_id, [visitor_meetings](#visitor_meetings).bout_id, [broadcast_items](#broadcast_items).bout_id. [Directory](#directory)

### match_sides

Capture · One actual side in a performed contest. Additional unique keys are `bout_id + side_no`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [records](#records).id | Same identity as records · local key > 0 |
| bout_id | INTEGER | No | U1 FK | [matches](#matches).id | Bout reference · local key > 0 |
| side_no | INTEGER | No | U1 | — | Side no · whole number |
| planned_side_id | INTEGER | Yes | FK | [booked_sides](#booked_sides).id | Planned side reference · local key > 0 |
| team_id | INTEGER | Yes | FK | [teams](#teams).id | Team reference · local key > 0 |
| outcome | TEXT | No | — | — | won, lost, draw, no_contest · UTF-8 text or code |

Referenced by [matches](#matches).winning_side_id, [performers](#performers).side_id, [falls](#falls).winning_side_id. [Directory](#directory)

### performers

Engine · One actual competitor. The same wrestler cannot compete on opposing sides. Additional unique keys are `side_id + person_id  /  side_id + member_no`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [records](#records).id | Same identity as records · local key > 0 |
| side_id | INTEGER | No | U1U2 FK | [match_sides](#match_sides).id | Side reference · local key > 0 |
| person_id | INTEGER | No | U1 FK | [people](#people).id | Person reference · local key > 0 |
| member_no | INTEGER | No | U2 | — | Member no · whole number |
| billed_as | TEXT | No | — | — | Billed as · UTF-8 text or code |
| performance | REAL | Yes | — | — | Performance · finite binary64 |
| offender | INTEGER | No | — | — | Offender · 0 or 1 |

Referenced by [phase_choices](#phase_choices).performer_id, [falls](#falls).scorer_id, [falls](#falls).opponent_id, [move_attempts](#move_attempts).performer_id. [Directory](#directory)

### match_phases

Engine · One simulated phase of a bout. Additional unique keys are `bout_id + phase_no`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK | — | File-local row identity · local key > 0 |
| bout_id | INTEGER | No | U1 FK | [matches](#matches).id | Bout reference · local key > 0 |
| phase_no | INTEGER | No | U1 | — | Phase no · whole number |
| phase_code | TEXT | No | — | — | opening, heat, comeback, finish · UTF-8 text or code |
| booth_call | TEXT | Yes | — | — | call, sell · UTF-8 text or code |
| announcer_id | INTEGER | Yes | FK | [people](#people).id | Announcer reference · local key > 0 |

Referenced by [phase_choices](#phase_choices).phase_id. [Directory](#directory)

### phase_choices

Engine · One competitor’s actual phase choice. Preserve the original boolean when present. Additional unique keys are `phase_id + performer_id`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK | — | File-local row identity · local key > 0 |
| phase_id | INTEGER | No | U1 FK | [match_phases](#match_phases).id | Phase reference · local key > 0 |
| performer_id | INTEGER | No | U1 FK | [performers](#performers).id | Performer reference · local key > 0 |
| choice_flag | INTEGER | Yes | — | — | true means cooperate · 0 or 1 |
| choice_code | TEXT | Yes | — | — | Choice code · UTF-8 text or code |
| motive_id | INTEGER | Yes | FK | [records](#records).id | Motive reference · local key > 0 |

[Directory](#directory)

### falls

Future · One individual fall only when simulated. An aggregate score never implies an invented fall order. Additional unique keys are `bout_id + fall_no`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK | — | File-local row identity · local key > 0 |
| bout_id | INTEGER | No | U1 FK | [matches](#matches).id | Bout reference · local key > 0 |
| fall_no | INTEGER | No | U1 | — | Fall no · whole number |
| winning_side_id | INTEGER | Yes | FK | [match_sides](#match_sides).id | Winning side reference · local key > 0 |
| scorer_id | INTEGER | Yes | FK | [performers](#performers).id | Scorer reference · local key > 0 |
| opponent_id | INTEGER | Yes | FK | [performers](#performers).id | Opponent reference · local key > 0 |
| method | TEXT | No | — | — | Method in force at this step · UTF-8 text or code |
| elapsed_seconds | INTEGER | Yes | — | — | Elapsed seconds · whole number |

[Directory](#directory)

### move_attempts

Engine · Each modeled move call or attempt, including failure.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK | — | File-local row identity · local key > 0 |
| performer_id | INTEGER | No | FK | [performers](#performers).id | Performer reference · local key > 0 |
| move_id | INTEGER | No | FK | [moves](#moves).id | Move reference · local key > 0 |
| call_code | TEXT | Yes | — | — | Call code · UTF-8 text or code |
| tried | INTEGER | No | — | — | Tried · 0 or 1 |
| succeeded | INTEGER | Yes | — | — | Succeeded · 0 or 1 |
| deciding | INTEGER | Yes | — | — | Deciding · 0 or 1 |
| setup | REAL | Yes | — | — | Move setup multiplier · finite binary64 |
| featured | INTEGER | Yes | — | — | Featured · 0 or 1 |

[Directory](#directory)

### segments

Engine · One segment resolution including a segment that could not run. Additional unique keys are `performed_slot_id`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [events](#events).id | Same identity as events · local key > 0 |
| performed_slot_id | INTEGER | No | U1 FK | [occurrences](#occurrences).id | Performed slot reference · local key > 0 |
| speaker_id | INTEGER | No | FK | [people](#people).id | Speaker reference · local key > 0 |
| target_id | INTEGER | Yes | FK | [subjects](#subjects).id | Target reference · local key > 0 |
| focus | TEXT | Yes | — | — | self, match · UTF-8 text or code |
| tone | TEXT | Yes | — | — | over, heat · UTF-8 text or code |
| placement | TEXT | Yes | — | — | Placement · UTF-8 text or code |
| anchor_id | INTEGER | Yes | FK | [occurrences](#occurrences).id | Anchor reference · local key > 0 |
| ran | INTEGER | No | — | — | Whether the segment actually ran · 0 or 1 |
| placed | INTEGER | Yes | — | — | Whether intended placement counted · 0 or 1 |
| reaction | REAL | Yes | — | — | Reaction · finite binary64 |
| delivered_text | TEXT | Yes | — | — | Delivered text · UTF-8 text or code |

[Directory](#directory)

### promo_effects

Engine · One aggregate promo consequence across its actual run. Never multiply it by nights.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [events](#events).id | Same identity as events · local key > 0 |
| slot_id | INTEGER | No | FK | [slots](#slots).id | Slot reference · local key > 0 |
| speaker_id | INTEGER | No | FK | [people](#people).id | Speaker reference · local key > 0 |
| target_id | INTEGER | Yes | FK | [people](#people).id | Target reference · local key > 0 |
| placed | INTEGER | No | — | — | Whether intended placement counted · 0 or 1 |
| ran | INTEGER | No | — | — | Whether the segment actually ran · 0 or 1 |
| nights | INTEGER | No | — | — | Nights · whole number |
| star_change | REAL | Yes | — | — | Star change · finite binary64 |
| target_change | REAL | Yes | — | — | Target change · finite binary64 |
| feud_result | TEXT | No | — | — | built, cooled, none · UTF-8 text or code |
| face_change | REAL | Yes | — | — | Face change · finite binary64 |
| heel_change | REAL | Yes | — | — | Heel change · finite binary64 |
| opener_stars | REAL | Yes | — | — | Mean lift to the opener on affected nights · finite binary64 |
| closer_lift | REAL | Yes | — | — | Next crowd lift as a fraction · finite binary64 |

Referenced by [promo_towns](#promo_towns).effect_id. [Directory](#directory)

### promo_towns

Engine · One town affected by a closing promo. Additional unique keys are `effect_id + town_id`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK | — | File-local row identity · local key > 0 |
| effect_id | INTEGER | No | U1 FK | [promo_effects](#promo_effects).id | Effect reference · local key > 0 |
| town_id | INTEGER | No | U1 FK | [towns](#towns).id | Town reference · local key > 0 |

[Directory](#directory)

## Domain 7

**Relationships and feuds**

A pairing lasts for life. A program is a distinct feud, with any number of participants and linked performances.

Source areas include rel/premise.ts · rel/towns.ts · rel/settled.ts · sim/tick.ts.

[relationships](#relationships) · [sentiments](#sentiments) · [programs](#programs) · [program_members](#program_members) · [program_departures](#program_departures) · [program_premises](#program_premises) · [program_beats](#program_beats) · [heat_readings](#heat_readings) · [town_beats](#town_beats) · [program_ends](#program_ends) · [pair_settlements](#pair_settlements)

### relationships

Engine · One unordered pair of people. The smaller local ID comes first. Additional unique keys are `low_person_id + high_person_id`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [records](#records).id | Same identity as records · local key > 0 |
| low_person_id | INTEGER | No | U1 FK | [people](#people).id | Low person reference · local key > 0 |
| high_person_id | INTEGER | No | U1 FK | [people](#people).id | High person reference · local key > 0 |
| created_week | INTEGER | No | — | — | Created week · absolute week ≥ 0 |

Referenced by [sentiments](#sentiments).pair_id, [heat_readings](#heat_readings).pair_id, [town_beats](#town_beats).pair_id, [pair_settlements](#pair_settlements).pair_id. [Directory](#directory)

### sentiments

Engine · One direction of a relationship after a change. Owner and target must be opposite ends of the pair.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [records](#records).id | Same identity as records · local key > 0 |
| pair_id | INTEGER | No | FK | [relationships](#relationships).id | Pair reference · local key > 0 |
| holder_id | INTEGER | No | FK | [people](#people).id | Holder reference · local key > 0 |
| target_id | INTEGER | No | FK | [people](#people).id | Target reference · local key > 0 |
| affinity | REAL | No | — | — | Affinity · finite binary64 |
| cooperation | REAL | Yes | — | — | Cooperation · finite binary64 |
| trust_value | REAL | Yes | — | — | Trust value · finite binary64 |
| prior_id | INTEGER | Yes | FK | [sentiments](#sentiments).id | Prior reference · local key > 0 |
| cause_id | INTEGER | Yes | FK | [records](#records).id | Recorded trigger, never inferred from sequence · local key > 0 |

Referenced by [sentiments](#sentiments).prior_id. [Directory](#directory)

### programs

Capture · One run of a feud, even when a past pairing regroups. Additional unique keys are `opening_id`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [records](#records).id | Same identity as records · local key > 0 |
| promotion_id | INTEGER | No | FK | [promotions](#promotions).id | Promotion reference · local key > 0 |
| opening_id | INTEGER | Yes | U1 FK | [events](#events).id | Opening reference · local key > 0 |
| origin | TEXT | No | — | — | declared, grown, legacy_unknown · UTF-8 text or code |
| initiator_id | INTEGER | Yes | FK | [subjects](#subjects).id | Initiator reference · local key > 0 |
| previous_run_id | INTEGER | Yes | FK | [programs](#programs).id | Previous run reference · local key > 0 |

Referenced by [programs](#programs).previous_run_id, [program_members](#program_members).program_id, [program_premises](#program_premises).program_id, [program_beats](#program_beats).program_id, [heat_readings](#heat_readings).program_id, [program_ends](#program_ends).program_id, [pair_settlements](#pair_settlements).program_id. [Directory](#directory)

### program_members

Capture · One participant joining one side of a program.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [records](#records).id | Same identity as records · local key > 0 |
| program_id | INTEGER | No | FK | [programs](#programs).id | Program reference · local key > 0 |
| subject_id | INTEGER | No | FK | [subjects](#subjects).id | Subject reference · local key > 0 |
| side_no | INTEGER | No | — | — | Side no · whole number |
| role_code | TEXT | No | — | — | Role in this specific record, independent of the person’s other jobs · UTF-8 text or code |

Referenced by [program_departures](#program_departures).membership_id. [Directory](#directory)

### program_departures

Capture · One participant leaving a program before the finish. Additional unique keys are `membership_id`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [records](#records).id | Same identity as records · local key > 0 |
| membership_id | INTEGER | No | U1 FK | [program_members](#program_members).id | Membership reference · local key > 0 |
| cause_id | INTEGER | No | FK | [records](#records).id | Recorded trigger, never inferred from sequence · local key > 0 |
| reason | TEXT | No | — | — | Contemporaneous reason code, with no inferred motive · UTF-8 text or code |

[Directory](#directory)

### program_premises

Engine · A dated premise and its actual state as the program unfolds.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [records](#records).id | Same identity as records · local key > 0 |
| program_id | INTEGER | No | FK | [programs](#programs).id | Program reference · local key > 0 |
| premise_kind | TEXT | No | — | — | size / lastWord / oldGuard · UTF-8 text or code |
| favored_id | INTEGER | No | FK | [people](#people).id | Favored reference · local key > 0 |
| fit | TEXT | No | — | — | strong, fair, weak · UTF-8 text or code |
| streak | INTEGER | No | — | — | Streak · whole number |
| routes | INTEGER | No | — | — | Routes · whole number |
| stalls | INTEGER | No | — | — | Stalls · whole number |
| choice_id | INTEGER | Yes | FK | [decisions](#decisions).id | Choice reference · local key > 0 |

Referenced by [heat_readings](#heat_readings).premise_id. [Directory](#directory)

### program_beats

Capture · One linked occurrence, action or development in a feud, possibly local to a town. Additional unique keys are `program_id + sequence_no`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [records](#records).id | Same identity as records · local key > 0 |
| program_id | INTEGER | No | U1 FK | [programs](#programs).id | Program reference · local key > 0 |
| sequence_no | INTEGER | No | U1 | — | Stable order within the parent · whole number |
| source_id | INTEGER | No | FK | [records](#records).id | Source reference · local key > 0 |
| beat_code | TEXT | No | — | — | Beat code · UTF-8 text or code |
| town_id | INTEGER | Yes | FK | [towns](#towns).id | Town reference · local key > 0 |
| verdict | TEXT | Yes | — | — | Verdict · UTF-8 text or code |
| payoff | INTEGER | Yes | — | — | Payoff · 0 or 1 |

[Directory](#directory)

### heat_readings

Engine · One pair heat evaluation, including a week with no active program.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [events](#events).id | Same identity as events · local key > 0 |
| pair_id | INTEGER | No | FK | [relationships](#relationships).id | Pair reference · local key > 0 |
| program_id | INTEGER | Yes | FK | [programs](#programs).id | Program reference · local key > 0 |
| base_before | REAL | No | — | — | Base before · finite binary64 |
| base_after | REAL | No | — | — | Base after · finite binary64 |
| exponent_before | REAL | No | — | — | Exponent before · finite binary64 |
| exponent_after | REAL | No | — | — | Exponent after · finite binary64 |
| chapter | REAL | Yes | — | — | Heat contribution from this chapter · finite binary64 |
| reset | REAL | No | — | — | Amount of heat reset · finite binary64 |
| stale | INTEGER | No | — | — | Stale · 0 or 1 |
| rated | INTEGER | No | — | — | Rated · 0 or 1 |
| program_weeks | INTEGER | Yes | — | — | Program weeks · whole number |
| unbooked_weeks | INTEGER | Yes | — | — | Unbooked weeks · whole number |
| angle_left | INTEGER | Yes | — | — | Angle left · whole number |
| town_cost | REAL | Yes | — | — | Combined local repeat penalty · finite binary64 |
| premise_id | INTEGER | Yes | FK | [program_premises](#program_premises).id | Premise reference · local key > 0 |
| verdict | TEXT | Yes | — | — | Verdict · UTF-8 text or code |
| opened | INTEGER | Yes | — | — | Opened · 0 or 1 |
| paid_off | INTEGER | Yes | — | — | Paid off · 0 or 1 |

Referenced by [town_beats](#town_beats).heat_id. [Directory](#directory)

### town_beats

Engine · One local memory update for a pairing. Preserve each visit even when the live world forgets it.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [records](#records).id | Same identity as records · local key > 0 |
| pair_id | INTEGER | No | FK | [relationships](#relationships).id | Pair reference · local key > 0 |
| town_id | INTEGER | No | FK | [towns](#towns).id | Town reference · local key > 0 |
| bout_id | INTEGER | Yes | FK | [matches](#matches).id | Bout reference · local key > 0 |
| winner_id | INTEGER | No | FK | [people](#people).id | Winner reference · local key > 0 |
| beat_kind | TEXT | No | — | — | clean, escape · UTF-8 text or code |
| consecutive | INTEGER | No | — | — | Consecutive · whole number |
| heat_id | INTEGER | Yes | FK | [heat_readings](#heat_readings).id | Heat reference · local key > 0 |
| repeat_cost | REAL | Yes | — | — | Penalty to the heat exponent · finite binary64 |

[Directory](#directory)

### program_ends

Engine · Exactly one closure per completed program. A blowoff links to the actual finish when played. Additional unique keys are `program_id`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [events](#events).id | Same identity as events · local key > 0 |
| program_id | INTEGER | No | U1 FK | [programs](#programs).id | Program reference · local key > 0 |
| reason | TEXT | No | — | — | Contemporaneous reason code, with no inferred motive · UTF-8 text or code |
| duration_weeks | INTEGER | No | — | — | Duration weeks · whole number |
| bout_id | INTEGER | Yes | FK | [matches](#matches).id | Bout reference · local key > 0 |
| exponent_before | REAL | Yes | — | — | Exponent before · finite binary64 |
| exponent_after | REAL | Yes | — | — | Exponent after · finite binary64 |
| reset | REAL | Yes | — | — | Amount of heat reset · finite binary64 |
| paid_off | INTEGER | Yes | — | — | Paid off · 0 or 1 |

[Directory](#directory)

### pair_settlements

Engine · What a finish settled for the pair and whether it was subsequently cleared.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [records](#records).id | Same identity as records · local key > 0 |
| pair_id | INTEGER | No | FK | [relationships](#relationships).id | Pair reference · local key > 0 |
| bout_id | INTEGER | Yes | FK | [matches](#matches).id | Bout reference · local key > 0 |
| program_id | INTEGER | Yes | FK | [programs](#programs).id | Program reference · local key > 0 |
| winner_id | INTEGER | Yes | FK | [people](#people).id | Winner reference · local key > 0 |
| holder_id | INTEGER | Yes | FK | [people](#people).id | Holder reference · local key > 0 |
| action | TEXT | No | — | — | Action · UTF-8 text or code |
| reason | TEXT | Yes | — | — | Contemporaneous reason code, with no inferred motive · UTF-8 text or code |
| lasts_weeks | INTEGER | Yes | — | — | Lasts weeks · whole number |
| rematch_cost | REAL | Yes | — | — | Rematch cost · finite binary64 |

[Directory](#directory)

## Domain 8

**Titles and reigns**

A defense can leave a title vacant. Each holder set belongs to a single reign.

Source areas include sim/title.ts · model/types.ts · sim/tick.ts.

[titles](#titles) · [title_rules](#title_rules) · [title_stakes](#title_stakes) · [reigns](#reigns) · [holders](#holders) · [title_actions](#title_actions)

### titles

Engine · One championship for its entire history, regardless of name or promotion changes.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [subjects](#subjects).id | Same identity as subjects · local key > 0 |
| founder_id | INTEGER | No | FK | [promotions](#promotions).id | Founder reference · local key > 0 |
| introduced_id | INTEGER | Yes | FK | [events](#events).id | Commissioning event when captured · local key > 0 |
| crowning_week | INTEGER | Yes | — | — | Crowning week · absolute week ≥ 0 |

Referenced by [booked_matches](#booked_matches).title_id, [title_rules](#title_rules).title_id, [title_stakes](#title_stakes).title_id, [reigns](#reigns).title_id, [title_actions](#title_actions).title_id. [Directory](#directory)

### title_rules

Capture · One dated set of ownership and eligibility rules.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [records](#records).id | Same identity as records · local key > 0 |
| title_id | INTEGER | No | FK | [titles](#titles).id | Title reference · local key > 0 |
| owner_id | INTEGER | No | FK | [promotions](#promotions).id | Owner reference · local key > 0 |
| division | TEXT | No | — | — | Eligibility category under the applicable rules · UTF-8 text or code |
| team_size | INTEGER | Yes | — | — | Team size · whole number |
| eligibility_rule | TEXT | Yes | — | — | Eligibility rule · UTF-8 text or code |
| prestige | REAL | No | — | — | Prestige · finite binary64 |

[Directory](#directory)

### title_stakes

Capture · A title actually at stake, including cases where an advertised stipulation was removed. Additional unique keys are `bout_id + title_id`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK | — | File-local row identity · local key > 0 |
| bout_id | INTEGER | No | U1 FK | [matches](#matches).id | Bout reference · local key > 0 |
| title_id | INTEGER | No | U1 FK | [titles](#titles).id | Title reference · local key > 0 |
| defending_id | INTEGER | Yes | FK | [reigns](#reigns).id | Defending reference · local key > 0 |
| eligible | INTEGER | No | — | — | Eligible · 0 or 1 |
| reason | TEXT | Yes | — | — | Contemporaneous reason code, with no inferred motive · UTF-8 text or code |

[Directory](#directory)

### reigns

Engine · One uninterrupted recognized reign. The opening holder may predate coverage. Additional unique keys are `title_id + reign_no`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [records](#records).id | Same identity as records · local key > 0 |
| title_id | INTEGER | No | U1 FK | [titles](#titles).id | Title reference · local key > 0 |
| reign_no | INTEGER | No | U1 | — | Reign no · whole number |
| start_event_id | INTEGER | Yes | FK | [events](#events).id | Start event reference · local key > 0 |
| previous_id | INTEGER | Yes | FK | [reigns](#reigns).id | Previous reference · local key > 0 |
| won_in_id | INTEGER | Yes | FK | [matches](#matches).id | Won in reference · local key > 0 |
| acquired_by | TEXT | No | — | — | Acquired by · UTF-8 text or code |

Referenced by [title_stakes](#title_stakes).defending_id, [reigns](#reigns).previous_id, [holders](#holders).reign_id, [title_actions](#title_actions).previous_id, [title_actions](#title_actions).resulting_id. [Directory](#directory)

### holders

Capture · One person or team in a reign’s holder set. Additional unique keys are `reign_id + subject_id`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK | — | File-local row identity · local key > 0 |
| reign_id | INTEGER | No | U1 FK | [reigns](#reigns).id | Reign reference · local key > 0 |
| subject_id | INTEGER | No | U1 FK | [subjects](#subjects).id | Subject reference · local key > 0 |
| billed_as | TEXT | No | — | — | Billed as · UTF-8 text or code |
| position | INTEGER | No | — | — | Ordinal within this list · whole number |

[Directory](#directory)

### title_actions

Engine · One commission, change, defense, vacancy or ruling. Preserve the before and after reigns independently.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [events](#events).id | Same identity as events · local key > 0 |
| title_id | INTEGER | No | FK | [titles](#titles).id | Title reference · local key > 0 |
| action | TEXT | No | — | — | Action · UTF-8 text or code |
| bout_id | INTEGER | Yes | FK | [matches](#matches).id | Bout reference · local key > 0 |
| previous_id | INTEGER | Yes | FK | [reigns](#reigns).id | Previous reference · local key > 0 |
| resulting_id | INTEGER | Yes | FK | [reigns](#reigns).id | Resulting reference · local key > 0 |
| challenger_id | INTEGER | Yes | FK | [subjects](#subjects).id | Challenger reference · local key > 0 |
| reason | TEXT | Yes | — | — | Contemporaneous reason code, with no inferred motive · UTF-8 text or code |
| prestige_before | REAL | Yes | — | — | Prestige before · finite binary64 |
| prestige_after | REAL | Yes | — | — | Prestige after · finite binary64 |
| defense_no | INTEGER | Yes | — | — | Defense no · whole number |

[Directory](#directory)

## Domain 9

**Interactions and decisions**

Preserve what was actually offered, said, seen and decided. A decision is distinct from its consequences.

Source areas include play/session.ts · sim/hooks.ts · ai/backstage.ts · web/main.ts.

[threads](#threads) · [exchanges](#exchanges) · [exchange_parties](#exchange_parties) · [obligations](#obligations) · [obligation_actions](#obligation_actions) · [decisions](#decisions) · [options](#options) · [option_inputs](#option_inputs) · [answers](#answers) · [answer_inputs](#answer_inputs) · [decision_evidence](#decision_evidence) · [motives](#motives) · [decision_effects](#decision_effects)

### threads

Capture · One ongoing negotiation, conversation or inquiry across weeks.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [records](#records).id | Same identity as records · local key > 0 |
| thread_kind | TEXT | No | — | — | Thread kind · UTF-8 text or code |
| initiator_id | INTEGER | Yes | FK | [subjects](#subjects).id | Initiator reference · local key > 0 |
| topic_id | INTEGER | Yes | FK | [records](#records).id | Topic reference · local key > 0 |
| parent_id | INTEGER | Yes | FK | [threads](#threads).id | Parent reference · local key > 0 |
| deadline_id | INTEGER | Yes | FK | [moments](#moments).id | Deadline reference · local key > 0 |

Referenced by [threads](#threads).parent_id, [exchanges](#exchanges).thread_id, [decisions](#decisions).thread_id, [cases](#cases).thread_id, [tv_offers](#tv_offers).thread_id. [Directory](#directory)

### exchanges

Capture · One message, offer, counter, rejection, reminder or withdrawal in a thread. Additional unique keys are `thread_id + turn_no`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [records](#records).id | Same identity as records · local key > 0 |
| thread_id | INTEGER | No | U1 FK | [threads](#threads).id | Thread reference · local key > 0 |
| turn_no | INTEGER | No | U1 | — | Turn no · whole number |
| sender_id | INTEGER | Yes | FK | [subjects](#subjects).id | Sender reference · local key > 0 |
| channel | TEXT | No | — | — | sports_page / office_memo / phone_call / telegram · UTF-8 text or code |
| speech_act | TEXT | No | — | — | Speech act · UTF-8 text or code |
| reply_to_id | INTEGER | Yes | FK | [exchanges](#exchanges).id | Reply to reference · local key > 0 |
| terms_id | INTEGER | Yes | FK | [artifacts](#artifacts).id | Terms reference · local key > 0 |
| words | TEXT | Yes | — | — | Words · UTF-8 text or code |
| expires_id | INTEGER | Yes | FK | [moments](#moments).id | Expires reference · local key > 0 |
| decision_id | INTEGER | Yes | FK | [decisions](#decisions).id | Decision reference · local key > 0 |

Referenced by [exchanges](#exchanges).reply_to_id, [exchange_parties](#exchange_parties).exchange_id. [Directory](#directory)

### exchange_parties

Capture · One subject in a conversation, including intended recipients who may never receive it. Additional unique keys are `exchange_id + subject_id + role_code`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK | — | File-local row identity · local key > 0 |
| exchange_id | INTEGER | No | U1 FK | [exchanges](#exchanges).id | Exchange reference · local key > 0 |
| subject_id | INTEGER | No | U1 FK | [subjects](#subjects).id | Subject reference · local key > 0 |
| role_code | TEXT | No | U1 | — | speaker, recipient, mentioned, observer · UTF-8 text or code |

[Directory](#directory)

### obligations

Capture · One real promise or duty created by a decision, contract or conversation.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [records](#records).id | Same identity as records · local key > 0 |
| origin_id | INTEGER | No | FK | [records](#records).id | Origin reference · local key > 0 |
| debtor_id | INTEGER | No | FK | [subjects](#subjects).id | Debtor reference · local key > 0 |
| beneficiary_id | INTEGER | Yes | FK | [subjects](#subjects).id | Beneficiary reference · local key > 0 |
| obligation_kind | TEXT | No | — | — | Obligation kind · UTF-8 text or code |
| terms_text | TEXT | Yes | — | — | Terms text · UTF-8 text or code |
| amount | INTEGER | Yes | — | — | Amount · signed cents |
| due_id | INTEGER | Yes | FK | [moments](#moments).id | Due reference · local key > 0 |
| subject_id | INTEGER | Yes | FK | [records](#records).id | Subject reference · local key > 0 |

Referenced by [obligation_actions](#obligation_actions).obligation_id, [postings](#postings).obligation_id. [Directory](#directory)

### obligation_actions

Capture · One fulfillment, installment, breach, extension or waiver.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [records](#records).id | Same identity as records · local key > 0 |
| obligation_id | INTEGER | No | FK | [obligations](#obligations).id | Obligation reference · local key > 0 |
| action | TEXT | No | — | — | Action · UTF-8 text or code |
| cause_id | INTEGER | No | FK | [records](#records).id | Recorded trigger, never inferred from sequence · local key > 0 |
| amount | INTEGER | Yes | — | — | Amount · signed cents |
| revised_due_id | INTEGER | Yes | FK | [moments](#moments).id | Revised due reference · local key > 0 |
| reason | TEXT | Yes | — | — | Contemporaneous reason code, with no inferred motive · UTF-8 text or code |

[Directory](#directory)

### decisions

Capture · One actual decision point for a player, policy or character. Reopening the same context reuses its identity. Additional unique keys are `session_id + prompt_no`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [records](#records).id | Same identity as records · local key > 0 |
| session_id | INTEGER | No | U1 FK | [sessions](#sessions).id | Session reference · local key > 0 |
| prompt_no | INTEGER | No | U1 | — | Prompt no · whole number |
| actor_id | INTEGER | No | FK | [subjects](#subjects).id | Actor reference · local key > 0 |
| decision_kind | TEXT | No | — | — | owner, cards, refusal, recovery, renewal, broadcast, or a registered autonomous hook · UTF-8 text or code |
| engine_key | TEXT | Yes | — | — | Original engine identifier, scoped by origin · UTF-8 text or code |
| context_hash | TEXT | No | — | — | Digest of actor, terms, options, subjects, rules and available evidence · digest + algorithm |
| context_id | INTEGER | No | FK | [artifacts](#artifacts).id | Frozen actual inputs under an explicit role. No hypothetical search tree. · local key > 0 |
| thread_id | INTEGER | Yes | FK | [threads](#threads).id | Thread reference · local key > 0 |
| subject_id | INTEGER | Yes | FK | [records](#records).id | Record being decided, such as a booking or contract · local key > 0 |
| incident_id | INTEGER | Yes | FK | [cases](#cases).id | Incident reference · local key > 0 |
| deadline_id | INTEGER | Yes | FK | [moments](#moments).id | Deadline reference · local key > 0 |
| supersedes_id | INTEGER | Yes | FK | [decisions](#decisions).id | Supersedes reference · local key > 0 |

Referenced by [card_versions](#card_versions).decision_id, [program_premises](#program_premises).choice_id, [exchanges](#exchanges).decision_id, [decisions](#decisions).supersedes_id, [options](#options).decision_id, [answers](#answers).decision_id, [decision_evidence](#decision_evidence).decision_id, [motives](#motives).decision_id, [tv_actions](#tv_actions).decision_id, [forecasts](#forecasts).decision_id. [Directory](#directory)

### options

Capture · One ordered choice, including alternatives left unchosen and visible disabled choices. Additional unique keys are `decision_id + position`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [records](#records).id | Same identity as records · local key > 0 |
| decision_id | INTEGER | No | U1 FK | [decisions](#decisions).id | Decision reference · local key > 0 |
| position | INTEGER | No | U1 | — | Ordinal within this list · whole number |
| option_code | TEXT | No | — | — | Option code · UTF-8 text or code |
| label | TEXT | Yes | — | — | Label · UTF-8 text or code |
| enabled | INTEGER | No | — | — | Enabled · 0 or 1 |
| recommended | INTEGER | No | — | — | Recommended · 0 or 1 |
| displayed | INTEGER | No | — | — | Displayed · 0 or 1 |
| disabled_reason | TEXT | Yes | — | — | Disabled reason · UTF-8 text or code |
| offered_terms_id | INTEGER | Yes | FK | [artifacts](#artifacts).id | Offered terms reference · local key > 0 |
| proposed_card_id | INTEGER | Yes | FK | [card_versions](#card_versions).id | Proposed card reference · local key > 0 |

Referenced by [option_inputs](#option_inputs).option_id, [answers](#answers).chosen_id. [Directory](#directory)

### option_inputs

Capture · One valid input constraint for a configurable choice, such as a suspension length. Additional unique keys are `option_id + input_key + position`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK | — | File-local row identity · local key > 0 |
| option_id | INTEGER | No | U1 FK | [options](#options).id | Option reference · local key > 0 |
| input_key | TEXT | No | U1 | — | Input key · UTF-8 text or code |
| position | INTEGER | No | U1 | — | Ordinal within this list · whole number |
| value_type | TEXT | No | — | — | integer, real, text, boolean, reference or absent · UTF-8 text or code |
| required | INTEGER | No | — | — | Required · 0 or 1 |
| minimum | REAL | Yes | — | — | Minimum · finite binary64 |
| maximum | REAL | Yes | — | — | Maximum · finite binary64 |
| step_size | REAL | Yes | — | — | Step size · finite binary64 |
| allowed_id | INTEGER | Yes | FK | [valueset](#valueset).id | Allowed reference · local key > 0 |
| default_value_id | INTEGER | Yes | FK | [valueset](#valueset).id | Default value reference · local key > 0 |
| unit | TEXT | Yes | — | — | Unit · UTF-8 text or code |

[Directory](#directory)

### answers

Capture · One submitted response, including a rejected or withdrawn answer. A retry retains the original identity. Additional unique keys are `decision_id + attempt_no`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [records](#records).id | Same identity as records · local key > 0 |
| decision_id | INTEGER | No | U1 FK | [decisions](#decisions).id | Decision reference · local key > 0 |
| attempt_no | INTEGER | No | U1 | — | Attempt no · whole number |
| chosen_id | INTEGER | Yes | FK | [options](#options).id | Chosen reference · local key > 0 |
| chooser_id | INTEGER | No | FK | [subjects](#subjects).id | Chooser reference · local key > 0 |
| method | TEXT | No | — | — | human, policy, delegated, timeout · UTF-8 text or code |
| accepted | INTEGER | No | — | — | Accepted · 0 or 1 |
| response_code | TEXT | Yes | — | — | Response code · UTF-8 text or code |
| response_id | INTEGER | Yes | FK | [artifacts](#artifacts).id | Response reference · local key > 0 |
| policy_code | TEXT | Yes | — | — | Policy code · UTF-8 text or code |
| rejected_reason | TEXT | Yes | — | — | Rejected reason · UTF-8 text or code |
| supersedes_id | INTEGER | Yes | FK | [answers](#answers).id | Supersedes reference · local key > 0 |

Referenced by [answers](#answers).supersedes_id, [answer_inputs](#answer_inputs).answer_id, [decision_effects](#decision_effects).answer_id, [refusals](#refusals).answer_id, [finish_decisions](#finish_decisions).answer_id, [recoveries](#recoveries).answer_id, [contracts](#contracts).signed_from_id, [contract_actions](#contract_actions).answer_id, [visit_requests](#visit_requests).answer_id, [broadcasts](#broadcasts).selection_id, [plans](#plans).chosen_by_id. [Directory](#directory)

### answer_inputs

Capture · One actual custom value, including ordered multi-select choices. Additional unique keys are `answer_id + input_key + position`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK | — | File-local row identity · local key > 0 |
| answer_id | INTEGER | No | U1 FK | [answers](#answers).id | Answer reference · local key > 0 |
| input_key | TEXT | No | U1 | — | Input key · UTF-8 text or code |
| position | INTEGER | No | U1 | — | Ordinal within this list · whole number |
| response_value_id | INTEGER | No | FK | [valueset](#valueset).id | Response value reference · local key > 0 |

[Directory](#directory)

### decision_evidence

Capture · One cited observation, belief or source as it existed before the decision. Additional unique keys are `decision_id + evidence_id + usage`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK | — | File-local row identity · local key > 0 |
| decision_id | INTEGER | No | U1 FK | [decisions](#decisions).id | Decision reference · local key > 0 |
| evidence_id | INTEGER | No | U1 FK | [records](#records).id | Exact supporting record, not a text search · local key > 0 |
| usage | TEXT | No | U1 | — | presented, considered, privileged · UTF-8 text or code |
| available_id | INTEGER | No | FK | [moments](#moments).id | Available reference · local key > 0 |
| privilege_rule | TEXT | Yes | — | — | Required for private policy inputs. Never shown as learned knowledge. · UTF-8 text or code |
| position | INTEGER | No | — | — | Ordinal within this list · whole number |

[Directory](#directory)

### motives

Capture · One factor the game explicitly modeled. Never infer it from a later outcome.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [records](#records).id | Same identity as records · local key > 0 |
| actor_id | INTEGER | No | FK | [subjects](#subjects).id | Actor reference · local key > 0 |
| decision_id | INTEGER | Yes | FK | [decisions](#decisions).id | Decision reference · local key > 0 |
| action_id | INTEGER | Yes | FK | [records](#records).id | Action reference · local key > 0 |
| factor_code | TEXT | No | — | — | Factor code · UTF-8 text or code |
| rule_code | TEXT | Yes | — | — | Versioned rule identifier from the active bundle · UTF-8 text or code |
| subject_id | INTEGER | Yes | FK | [records](#records).id | Subject reference · local key > 0 |
| input_value_id | INTEGER | Yes | FK | [valueset](#valueset).id | Input value reference · local key > 0 |
| weight | REAL | Yes | — | — | Weight · finite binary64 |
| threshold | REAL | Yes | — | — | Threshold code reached in this market · finite binary64 |
| contribution | REAL | Yes | — | — | Contribution · finite binary64 |
| reason_text | TEXT | Yes | — | — | Reason text · UTF-8 text or code |
| basis_id | INTEGER | Yes | FK | [records](#records).id | Basis reference · local key > 0 |

[Directory](#directory)

### decision_effects

Capture · One decision outcome attached to its actual response. Multiple effects can span weeks. Additional unique keys are `answer_id + result_id + relation`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK | — | File-local row identity · local key > 0 |
| answer_id | INTEGER | No | U1 FK | [answers](#answers).id | Answer reference · local key > 0 |
| result_id | INTEGER | No | U1 FK | [records](#records).id | Result reference · local key > 0 |
| relation | TEXT | No | U1 | — | authorized, triggered, prevented · UTF-8 text or code |

[Directory](#directory)

## Domain 10

**Knowledge and disclosure**

Only filtered claims enter character views. A subject, witness, intended recipient and believer are four different roles.

Source areas include sim/disclosure.ts · info/channels.ts · core/belief.ts.

[claims](#claims) · [claim_fields](#claim_fields) · [claim_parties](#claim_parties) · [releases](#releases) · [deliveries](#deliveries) · [delivery_receipts](#delivery_receipts) · [delivery_names](#delivery_names) · [observations](#observations) · [beliefs](#beliefs) · [belief_inputs](#belief_inputs)

### claims

Engine · One audience-specific statement derived from evidence. A false account can be recorded faithfully.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [records](#records).id | Same identity as records · local key > 0 |
| origin_id | INTEGER | No | FK | [records](#records).id | Origin reference · local key > 0 |
| event_id | INTEGER | Yes | FK | [events](#events).id | Event reference · local key > 0 |
| source_id | INTEGER | Yes | FK | [subjects](#subjects).id | Source reference · local key > 0 |
| claim_kind | TEXT | No | — | — | See FactClaim in the code lists · UTF-8 text or code |
| audience | TEXT | No | — | — | public / office / involved · UTF-8 text or code |
| basis | TEXT | No | — | — | observed / announced / reported / records · UTF-8 text or code |
| crowd | INTEGER | No | — | — | Crowd · 0 or 1 |
| in_character | INTEGER | No | — | — | In character · 0 or 1 |
| corrects_id | INTEGER | Yes | FK | [claims](#claims).id | Corrects reference · local key > 0 |
| content_id | INTEGER | Yes | FK | [artifacts](#artifacts).id | Filtered content only. Never the source event. · local key > 0 |

Referenced by [claims](#claims).corrects_id, [claim_fields](#claim_fields).claim_id, [claim_parties](#claim_parties).claim_id, [releases](#releases).claim_id, [deliveries](#deliveries).claim_id, [observations](#observations).claim_id, [publication_items](#publication_items).claim_id. [Directory](#directory)

### claim_fields

Capture · One allowlisted leaf in a filtered claim. Nested paths retain array positions. Additional unique keys are `claim_id + field_path`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK | — | File-local row identity · local key > 0 |
| claim_id | INTEGER | No | U1 FK | [claims](#claims).id | Claim reference · local key > 0 |
| field_path | TEXT | No | U1 | — | Escaped JSON Pointer within the declared root · UTF-8 text or code |
| field_value_id | INTEGER | No | FK | [valueset](#valueset).id | Field value reference · local key > 0 |

[Directory](#directory)

### claim_parties

Engine · One subject, witness, recipient, group or eligible office role. Role alone grants no receipt.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK | — | File-local row identity · local key > 0 |
| claim_id | INTEGER | No | FK | [claims](#claims).id | Claim reference · local key > 0 |
| party_kind | TEXT | No | — | — | Party kind · UTF-8 text or code |
| subject_id | INTEGER | Yes | FK | [subjects](#subjects).id | Subject reference · local key > 0 |
| role_code | TEXT | Yes | — | — | Role in this specific record, independent of the person’s other jobs · UTF-8 text or code |
| office_id | INTEGER | Yes | FK | [subjects](#subjects).id | Office reference · local key > 0 |
| position | INTEGER | Yes | — | — | Ordinal within this list · whole number |

[Directory](#directory)

### releases

Capture · One publication or announcement to a defined audience at an actual instant.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [records](#records).id | Same identity as records · local key > 0 |
| claim_id | INTEGER | No | FK | [claims](#claims).id | Claim reference · local key > 0 |
| publisher_id | INTEGER | Yes | FK | [subjects](#subjects).id | Publisher reference · local key > 0 |
| channel | TEXT | No | — | — | sports_page / office_memo / phone_call / telegram · UTF-8 text or code |
| audience_id | INTEGER | Yes | FK | [subjects](#subjects).id | Audience reference · local key > 0 |
| town_id | INTEGER | Yes | FK | [towns](#towns).id | Town reference · local key > 0 |
| edition | TEXT | Yes | — | — | Edition · UTF-8 text or code |
| publication_id | INTEGER | Yes | FK | [publications](#publications).id | Publication reference · local key > 0 |

Referenced by [deliveries](#deliveries).release_id, [observations](#observations).release_id. [Directory](#directory)

### deliveries

Engine · One routed copy of one claim for one recipient, including the sender and original scheduled arrival.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [records](#records).id | Same identity as records · local key > 0 |
| claim_id | INTEGER | No | FK | [claims](#claims).id | Claim reference · local key > 0 |
| release_id | INTEGER | Yes | FK | [releases](#releases).id | Release reference · local key > 0 |
| sender_id | INTEGER | No | FK | [subjects](#subjects).id | Sender reference · local key > 0 |
| recipient_id | INTEGER | No | FK | [subjects](#subjects).id | Recipient reference · local key > 0 |
| channel | TEXT | No | — | — | sports_page / office_memo / phone_call / telegram · UTF-8 text or code |
| scheduled_id | INTEGER | Yes | FK | [moments](#moments).id | Scheduled reference · local key > 0 |
| sequence_no | INTEGER | No | — | — | Stable order within the parent · whole number |
| corrects_id | INTEGER | Yes | FK | [deliveries](#deliveries).id | Corrects reference · local key > 0 |
| delivered_copy_id | INTEGER | Yes | FK | [artifacts](#artifacts).id | Delivered copy reference · local key > 0 |
| external_key | TEXT | Yes | — | — | Identifier as received from the source · UTF-8 text or code |

Referenced by [deliveries](#deliveries).corrects_id, [delivery_receipts](#delivery_receipts).delivery_id, [delivery_names](#delivery_names).delivery_id, [observations](#observations).delivery_id. [Directory](#directory)

### delivery_receipts

Capture · One actual arrival or failure for a routed copy. Use the scheduled time only for pending deliveries. Additional unique keys are `delivery_id`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [records](#records).id | Same identity as records · local key > 0 |
| delivery_id | INTEGER | No | U1 FK | [deliveries](#deliveries).id | Delivery reference · local key > 0 |
| status | TEXT | No | — | — | received, failed, withdrawn · UTF-8 text or code |

[Directory](#directory)

### delivery_names

Engine · Each name as printed or spoken to a recipient. Additional unique keys are `delivery_id + subject_id`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK | — | File-local row identity · local key > 0 |
| delivery_id | INTEGER | No | U1 FK | [deliveries](#deliveries).id | Delivery reference · local key > 0 |
| subject_id | INTEGER | No | U1 FK | [subjects](#subjects).id | Subject reference · local key > 0 |
| name_text | TEXT | No | — | — | Name text · UTF-8 text or code |

[Directory](#directory)

### observations

Capture · One witnessed event, received message, lookup or acknowledgment. A receipt does not imply belief.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [records](#records).id | Same identity as records · local key > 0 |
| observer_id | INTEGER | No | FK | [subjects](#subjects).id | Observer reference · local key > 0 |
| claim_id | INTEGER | No | FK | [claims](#claims).id | Claim reference · local key > 0 |
| method | TEXT | No | — | — | Method in force at this step · UTF-8 text or code |
| delivery_id | INTEGER | Yes | FK | [deliveries](#deliveries).id | Delivery reference · local key > 0 |
| release_id | INTEGER | Yes | FK | [releases](#releases).id | Release reference · local key > 0 |
| prior_id | INTEGER | Yes | FK | [observations](#observations).id | Prior reference · local key > 0 |

Referenced by [observations](#observations).prior_id. [Directory](#directory)

### beliefs

Capture · One explicit perception, revision or act of forgetting, recorded only when modeled.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [records](#records).id | Same identity as records · local key > 0 |
| observer_id | INTEGER | No | FK | [subjects](#subjects).id | Observer reference · local key > 0 |
| about_id | INTEGER | No | FK | [records](#records).id | About reference · local key > 0 |
| proposition | TEXT | No | — | — | Proposition · UTF-8 text or code |
| believed_value_id | INTEGER | Yes | FK | [valueset](#valueset).id | Believed value reference · local key > 0 |
| confidence | REAL | Yes | — | — | Confidence · fraction 0–1 |
| status | TEXT | No | — | — | Status · UTF-8 text or code |
| prior_id | INTEGER | Yes | FK | [beliefs](#beliefs).id | Prior reference · local key > 0 |
| source_rule | TEXT | Yes | — | — | Source rule · UTF-8 text or code |

Referenced by [beliefs](#beliefs).prior_id, [belief_inputs](#belief_inputs).belief_id. [Directory](#directory)

### belief_inputs

Capture · One source supporting or challenging a belief, including earlier estimates. Additional unique keys are `belief_id + basis_id`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK | — | File-local row identity · local key > 0 |
| belief_id | INTEGER | No | U1 FK | [beliefs](#beliefs).id | Belief reference · local key > 0 |
| basis_id | INTEGER | No | U1 FK | [records](#records).id | Basis reference · local key > 0 |
| direction | TEXT | No | — | — | Direction · UTF-8 text or code |
| weight | REAL | Yes | — | — | Weight · finite binary64 |

[Directory](#directory)

## Domain 11

**Incidents and availability**

Connect the original booking to actual outcomes and later business decisions, including actions with no immediate payment.

Source areas include sim/refusal.ts · sim/injury.ts · sim/tick.ts · info/contacts.ts.

[cases](#cases) · [case_context](#case_context) · [case_dispositions](#case_dispositions) · [case_roles](#case_roles) · [case_steps](#case_steps) · [refusal_checks](#refusal_checks) · [refusals](#refusals) · [finish_decisions](#finish_decisions) · [deviations](#deviations) · [investigations](#investigations) · [recoveries](#recoveries) · [room_reactions](#room_reactions) · [injuries](#injuries) · [restrictions](#restrictions) · [clearances](#clearances)

### cases

Capture · One enduring incident or investigation. Open at the first material event, even before a show.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [records](#records).id | Same identity as records · local key > 0 |
| kind | TEXT | No | — | — | Kind · UTF-8 text or code |
| promotion_id | INTEGER | Yes | FK | [promotions](#promotions).id | Promotion reference · local key > 0 |
| original_slot_id | INTEGER | Yes | FK | [slots](#slots).id | Original slot reference · local key > 0 |
| occurrence_id | INTEGER | Yes | FK | [occurrences](#occurrences).id | Occurrence reference · local key > 0 |
| thread_id | INTEGER | Yes | FK | [threads](#threads).id | Thread reference · local key > 0 |
| parent_id | INTEGER | Yes | FK | [cases](#cases).id | Parent reference · local key > 0 |
| legacy_key | TEXT | Yes | — | — | Legacy key · UTF-8 text or code |

Referenced by [events](#events).incident_id, [decisions](#decisions).incident_id, [cases](#cases).parent_id, [case_context](#case_context).incident_id, [case_roles](#case_roles).incident_id, [case_steps](#case_steps).incident_id, [restrictions](#restrictions).incident_id, [postings](#postings).incident_id. [Directory](#directory)

### case_context

Engine · One dated incident record for a pending decision. Freeze the crew count used for restitution.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [records](#records).id | Same identity as records · local key > 0 |
| incident_id | INTEGER | No | FK | [cases](#cases).id | Incident reference · local key > 0 |
| crew_count | INTEGER | No | — | — | People used for the restitution calculation · whole number |
| decide_week | INTEGER | No | — | — | Decide week · absolute week ≥ 0 |
| verifying | INTEGER | No | — | — | Verifying · 0 or 1 |

Referenced by [case_dispositions](#case_dispositions).context_id. [Directory](#directory)

### case_dispositions

Engine · One worker’s private inputs as frozen when the incident arose. Additional unique keys are `context_id + worker_id`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK | — | File-local row identity · local key > 0 |
| context_id | INTEGER | No | U1 FK | [case_context](#case_context).id | Context reference · local key > 0 |
| worker_id | INTEGER | No | U1 FK | [people](#people).id | Worker reference · local key > 0 |
| do_business | REAL | No | — | — | Internal willingness rating. Expose the permitted band through a claim. · finite binary64 |
| ego | REAL | No | — | — | Ego · finite binary64 |
| loyalty | REAL | No | — | — | Promoter loyalty at this instant · finite binary64 |
| record_value | REAL | Yes | — | — | Record value · finite binary64 |

[Directory](#directory)

### case_roles

Capture · One participant’s involvement, including victim, offender or investigator. Additional unique keys are `incident_id + subject_id + role_code`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK | — | File-local row identity · local key > 0 |
| incident_id | INTEGER | No | U1 FK | [cases](#cases).id | Incident reference · local key > 0 |
| subject_id | INTEGER | No | U1 FK | [subjects](#subjects).id | Subject reference · local key > 0 |
| role_code | TEXT | No | U1 | — | Role in this specific record, independent of the person’s other jobs · UTF-8 text or code |

[Directory](#directory)

### case_steps

Capture · One stage, deadline, deferral, closing or reopening. Additional unique keys are `incident_id + step_no`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [records](#records).id | Same identity as records · local key > 0 |
| incident_id | INTEGER | No | U1 FK | [cases](#cases).id | Incident reference · local key > 0 |
| step_no | INTEGER | No | U1 | — | Step no · whole number |
| action | TEXT | No | — | — | Action · UTF-8 text or code |
| cause_id | INTEGER | No | FK | [records](#records).id | Recorded trigger, never inferred from sequence · local key > 0 |
| next_due_id | INTEGER | Yes | FK | [moments](#moments).id | Next due reference · local key > 0 |
| reason | TEXT | Yes | — | — | Contemporaneous reason code, with no inferred motive · UTF-8 text or code |

[Directory](#directory)

### refusal_checks

Engine · One test of willingness, including a test that yielded no refusal.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [events](#events).id | Same identity as events · local key > 0 |
| booking_id | INTEGER | No | FK | [booked_matches](#booked_matches).id | Booking reference · local key > 0 |
| worker_id | INTEGER | No | FK | [people](#people).id | Worker reference · local key > 0 |
| stakes | REAL | No | — | — | Stakes · finite binary64 |
| probability | REAL | Yes | — | — | Probability · fraction 0–1 |
| refused | INTEGER | No | — | — | Refused · 0 or 1 |

Referenced by [refusals](#refusals).check_event_id. [Directory](#directory)

### refusals

Engine · One refusal that required an answer. Additional unique keys are `check_event_id`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [events](#events).id | Same identity as events · local key > 0 |
| check_event_id | INTEGER | No | U1 FK | [refusal_checks](#refusal_checks).id | Check event reference · local key > 0 |
| answer_id | INTEGER | No | FK | [answers](#answers).id | Answer reference · local key > 0 |
| response | TEXT | No | — | — | change_finish / pay / threaten / call_bluff · UTF-8 text or code |
| outcome | TEXT | No | — | — | Outcome · UTF-8 text or code |
| cost | INTEGER | No | — | — | Cost · signed cents |
| changed_booking_id | INTEGER | Yes | FK | [booked_matches](#booked_matches).id | Changed booking reference · local key > 0 |

Referenced by [finish_decisions](#finish_decisions).refusal_id. [Directory](#directory)

### finish_decisions

Engine · One decision whether to break a finish. The modeled probability stays private.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [events](#events).id | Same identity as events · local key > 0 |
| refusal_id | INTEGER | Yes | FK | [refusals](#refusals).id | Refusal reference · local key > 0 |
| performer_id | INTEGER | No | FK | [people](#people).id | Performer reference · local key > 0 |
| answer_id | INTEGER | Yes | FK | [answers](#answers).id | Answer reference · local key > 0 |
| probability | REAL | Yes | — | — | Probability · fraction 0–1 |
| broke_finish | INTEGER | No | — | — | Broke finish · 0 or 1 |

[Directory](#directory)

### deviations

Engine · One blown finish explaining the official match, never an extra match. Additional unique keys are `bout_id`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [events](#events).id | Same identity as events · local key > 0 |
| bout_id | INTEGER | No | U1 FK | [matches](#matches).id | Bout reference · local key > 0 |
| intended_id | INTEGER | No | FK | [booked_matches](#booked_matches).id | Intended reference · local key > 0 |

[Directory](#directory)

### investigations

Engine · One call, inquiry or finding and its private reliability attributes.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [events](#events).id | Same identity as events · local key > 0 |
| source_id | INTEGER | No | FK | [subjects](#subjects).id | Source reference · local key > 0 |
| about_id | INTEGER | No | FK | [people](#people).id | About reference · local key > 0 |
| account | TEXT | Yes | — | — | Account · UTF-8 text or code |
| honest | INTEGER | Yes | — | — | Honest · 0 or 1 |
| stake | TEXT | Yes | — | — | Stake · UTF-8 text or code |
| correct | INTEGER | Yes | — | — | Correct · 0 or 1 |
| confidence | REAL | Yes | — | — | Confidence · fraction 0–1 |
| disposition | REAL | Yes | — | — | Frozen hidden trouble score when the engine computes one · finite binary64 |

[Directory](#directory)

### recoveries

Engine · One actual resolution of a backstage incident. Preserve the proposed plan separately.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [events](#events).id | Same identity as events · local key > 0 |
| answer_id | INTEGER | No | FK | [answers](#answers).id | Answer reference · local key > 0 |
| suspend_weeks | INTEGER | No | — | — | Suspend weeks · whole number |
| fire | INTEGER | No | — | — | Fire · 0 or 1 |
| story_angle | INTEGER | No | — | — | Story angle · 0 or 1 |
| make_it_right | INTEGER | No | — | — | Make it right · 0 or 1 |
| popularity_change | REAL | No | — | — | Popularity change · finite binary64 |
| closed_reason | TEXT | Yes | — | — | Closed reason · UTF-8 text or code |

[Directory](#directory)

### room_reactions

Engine · One aggregate dressing-room response to discipline.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [events](#events).id | Same identity as events · local key > 0 |
| about_id | INTEGER | No | FK | [people](#people).id | About reference · local key > 0 |
| unfair_count | INTEGER | No | — | — | Unfair count · whole number |
| roster_count | INTEGER | No | — | — | Roster count · whole number |
| loyalty_delta | REAL | No | — | — | Loyalty delta · finite binary64 |

[Directory](#directory)

### injuries

Engine · One injury including a minor loss of longevity.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [events](#events).id | Same identity as events · local key > 0 |
| person_id | INTEGER | No | FK | [people](#people).id | Person reference · local key > 0 |
| bout_id | INTEGER | Yes | FK | [matches](#matches).id | Bout reference · local key > 0 |
| longevity_drop | REAL | No | — | — | Longevity drop · finite binary64 |
| before_longevity | REAL | No | — | — | Before longevity · finite binary64 |
| after_longevity | REAL | No | — | — | After longevity · finite binary64 |
| out_this_week | INTEGER | No | — | — | Out this week · 0 or 1 |
| retirement_due | INTEGER | No | — | — | Retirement due · 0 or 1 |
| diagnosis | TEXT | Yes | — | — | Diagnosis · UTF-8 text or code |

[Directory](#directory)

### restrictions

Capture · One enforced absence or limit. Multiple active causes may overlap.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [records](#records).id | Same identity as records · local key > 0 |
| person_id | INTEGER | No | FK | [people](#people).id | Person reference · local key > 0 |
| incident_id | INTEGER | No | FK | [cases](#cases).id | Incident reference · local key > 0 |
| imposed_by_id | INTEGER | Yes | FK | [records](#records).id | Imposed by reference · local key > 0 |
| baseline_id | INTEGER | Yes | FK | [imports](#imports).id | Baseline reference · local key > 0 |
| reason | TEXT | No | — | — | Contemporaneous reason code, with no inferred motive · UTF-8 text or code |
| scope_id | INTEGER | Yes | FK | [subjects](#subjects).id | Limit to the specified subject or record · local key > 0 |
| planned_weeks | INTEGER | Yes | — | — | Planned weeks · whole number |
| expected_return_id | INTEGER | Yes | FK | [moments](#moments).id | Expected return reference · local key > 0 |
| loyalty_delta | REAL | Yes | — | — | Loyalty delta · finite binary64 |
| business_delta | REAL | Yes | — | — | Business delta · finite binary64 |

Referenced by [clearances](#clearances).restriction_id. [Directory](#directory)

### clearances

Capture · One actual lifting of a specific restriction, independent of the expected date. Additional unique keys are `restriction_id`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [records](#records).id | Same identity as records · local key > 0 |
| restriction_id | INTEGER | No | U1 FK | [restrictions](#restrictions).id | Restriction reference · local key > 0 |
| source_id | INTEGER | No | FK | [records](#records).id | Source reference · local key > 0 |
| reason | TEXT | No | — | — | Contemporaneous reason code, with no inferred motive · UTF-8 text or code |

[Directory](#directory)

## Domain 12

**Contracts and visitors**

Capture offers, accepted terms and work against them separately. A visitor’s date can cover several nights.

Source areas include sim/attraction.ts · model/types.ts · sim/tick.ts.

[contracts](#contracts) · [contract_terms](#contract_terms) · [contract_actions](#contract_actions) · [visits](#visits) · [visit_markets](#visit_markets) · [visit_dates](#visit_dates) · [visit_requests](#visit_requests) · [visitor_meetings](#visitor_meetings) · [allowances](#allowances) · [allowance_entries](#allowance_entries)

### contracts

Engine · One agreement connecting a worker and promotion, effective through renewals.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [records](#records).id | Same identity as records · local key > 0 |
| promotion_id | INTEGER | No | FK | [promotions](#promotions).id | Promotion reference · local key > 0 |
| worker_id | INTEGER | No | FK | [people](#people).id | Worker reference · local key > 0 |
| contract_kind | TEXT | No | — | — | Contract kind · UTF-8 text or code |
| signed_from_id | INTEGER | Yes | FK | [answers](#answers).id | Signed from reference · local key > 0 |
| agency_id | INTEGER | Yes | FK | [subjects](#subjects).id | Representative or office · local key > 0 |

Referenced by [positions](#positions).contract_id, [contract_terms](#contract_terms).contract_id, [contract_actions](#contract_actions).contract_id, [visits](#visits).contract_id. [Directory](#directory)

### contract_terms

Engine · One original deal, raise, extension or renegotiation. Preserve the historical pay formula. Additional unique keys are `contract_id + revision`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [records](#records).id | Same identity as records · local key > 0 |
| contract_id | INTEGER | No | U1 FK | [contracts](#contracts).id | Contract reference · local key > 0 |
| revision | INTEGER | No | U1 | — | Revision · whole number |
| deal_key | TEXT | Yes | — | — | Deal key · UTF-8 text or code |
| signed_week | INTEGER | No | — | — | Signed week · absolute week ≥ 0 |
| starts_week | INTEGER | No | — | — | Starts week · absolute week ≥ 0 |
| ends_week | INTEGER | Yes | — | — | Ends week · absolute week ≥ 0 |
| guarantee | INTEGER | Yes | — | — | Weekly cash minimum in cents · signed cents |
| points | REAL | Yes | — | — | Contract points under the period’s pay rule · finite binary64 |
| gate_share | REAL | Yes | — | — | Gate share · fraction 0–1 |
| gate_threshold | INTEGER | Yes | — | — | Gate threshold · signed cents |
| fee | INTEGER | Yes | — | — | Fee · signed cents |
| date_limit | INTEGER | Yes | — | — | Date limit · whole number |
| pay_rule | TEXT | No | — | — | Pay rule · UTF-8 text or code |

Referenced by [contract_actions](#contract_actions).previous_id, [contract_actions](#contract_actions).resulting_id, [visit_requests](#visit_requests).terms_id, [postings](#postings).terms_id. [Directory](#directory)

### contract_actions

Engine · One formal signing, expiration, renewal, termination, jump or rejected offer.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [events](#events).id | Same identity as events · local key > 0 |
| contract_id | INTEGER | No | FK | [contracts](#contracts).id | Contract reference · local key > 0 |
| previous_id | INTEGER | Yes | FK | [contract_terms](#contract_terms).id | Previous reference · local key > 0 |
| resulting_id | INTEGER | Yes | FK | [contract_terms](#contract_terms).id | Resulting reference · local key > 0 |
| answer_id | INTEGER | Yes | FK | [answers](#answers).id | Answer reference · local key > 0 |
| action | TEXT | No | — | — | Action · UTF-8 text or code |
| how | TEXT | Yes | — | — | How · UTF-8 text or code |
| trend | TEXT | Yes | — | — | Trend · UTF-8 text or code |
| ask | INTEGER | Yes | — | — | Ask · signed cents |
| ask_points | REAL | Yes | — | — | Requested contract points · finite binary64 |
| offer | INTEGER | Yes | — | — | Offer · signed cents |
| offered_points | REAL | Yes | — | — | Proposed counteroffer in points · finite binary64 |
| held_title | INTEGER | Yes | — | — | Held title · 0 or 1 |
| reason | TEXT | Yes | — | — | Contemporaneous reason code, with no inferred motive · UTF-8 text or code |

[Directory](#directory)

### visits

Engine · One touring window and the business conditions for a visitor.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [records](#records).id | Same identity as records · local key > 0 |
| worker_id | INTEGER | No | FK | [people](#people).id | Worker reference · local key > 0 |
| host_id | INTEGER | No | FK | [promotions](#promotions).id | Host reference · local key > 0 |
| hook | TEXT | No | — | — | Hook · UTF-8 text or code |
| kind | TEXT | Yes | — | — | Kind · UTF-8 text or code |
| contract_id | INTEGER | Yes | FK | [contracts](#contracts).id | Contract reference · local key > 0 |
| from_week | INTEGER | No | — | — | From week · absolute week ≥ 0 |
| through_week | INTEGER | No | — | — | Through week · absolute week ≥ 0 |
| dates | INTEGER | Yes | — | — | Dates · whole number |
| appeal | REAL | Yes | — | — | Appeal · finite binary64 |
| house_bar | REAL | Yes | — | — | House bar · finite binary64 |
| stars_bar | REAL | Yes | — | — | Stars bar · finite binary64 |
| manager_fee | INTEGER | Yes | — | — | Manager fee · signed cents |

Referenced by [visit_markets](#visit_markets).visit_id, [visit_dates](#visit_dates).visit_id, [visit_requests](#visit_requests).visit_id, [visitor_meetings](#visitor_meetings).visit_id. [Directory](#directory)

### visit_markets

Engine · One town where a visitor is eligible to work. Additional unique keys are `visit_id + town_id`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK | — | File-local row identity · local key > 0 |
| visit_id | INTEGER | No | U1 FK | [visits](#visits).id | Visit reference · local key > 0 |
| town_id | INTEGER | No | U1 FK | [towns](#towns).id | Town reference · local key > 0 |

[Directory](#directory)

### visit_dates

Engine · One scheduled or used date in the visitor’s deal, counted by week. Additional unique keys are `visit_id + week_id`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [records](#records).id | Same identity as records · local key > 0 |
| visit_id | INTEGER | No | U1 FK | [visits](#visits).id | Visit reference · local key > 0 |
| week_id | INTEGER | No | U1 FK | [weeks](#weeks).id | Week reference · local key > 0 |
| paid_show_id | INTEGER | Yes | FK | [shows](#shows).id | Paid show reference · local key > 0 |
| worked | INTEGER | No | — | — | Worked · 0 or 1 |

[Directory](#directory)

### visit_requests

Engine · One request to move dates, change terms or authorize a loss.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [events](#events).id | Same identity as events · local key > 0 |
| visit_id | INTEGER | No | FK | [visits](#visits).id | Visit reference · local key > 0 |
| answer_id | INTEGER | Yes | FK | [answers](#answers).id | Approval or rejection from the business exchange · local key > 0 |
| local_worker_id | INTEGER | Yes | FK | [people](#people).id | Local worker reference · local key > 0 |
| agreed | INTEGER | Yes | — | — | Agreed · 0 or 1 |
| fee | INTEGER | Yes | — | — | Fee · signed cents |
| reason | TEXT | Yes | — | — | Contemporaneous reason code, with no inferred motive · UTF-8 text or code |
| terms_id | INTEGER | Yes | FK | [contract_terms](#contract_terms).id | Terms reference · local key > 0 |
| loss_week | INTEGER | Yes | — | — | Loss week · absolute week ≥ 0 |

[Directory](#directory)

### visitor_meetings

Engine · One dated manager reference for the requested return match. Additional unique keys are `visit_id + bout_id`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK | — | File-local row identity · local key > 0 |
| visit_id | INTEGER | No | U1 FK | [visits](#visits).id | Visit reference · local key > 0 |
| bout_id | INTEGER | No | U1 FK | [matches](#matches).id | Bout reference · local key > 0 |
| local_worker_id | INTEGER | No | FK | [people](#people).id | Local worker reference · local key > 0 |
| house | REAL | No | — | — | House · finite binary64 |
| stars | REAL | No | — | — | Rating at this meeting · finite binary64 |

[Directory](#directory)

### allowances

Engine · One hiring budget with the tier cutoffs and charge schedule in force.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [records](#records).id | Same identity as records · local key > 0 |
| promotion_id | INTEGER | No | FK | [promotions](#promotions).id | Promotion reference · local key > 0 |
| until_week | INTEGER | No | — | — | Until week · absolute week ≥ 0 |
| opening_balance | INTEGER | No | — | — | Opening balance · signed cents |
| star_cut | REAL | No | — | — | Star cut · finite binary64 |
| regular_cut | REAL | No | — | — | Regular cut · finite binary64 |
| star_charge | INTEGER | No | — | — | Star charge · signed cents |
| regular_charge | INTEGER | No | — | — | Regular charge · signed cents |
| prospect_charge | INTEGER | No | — | — | Prospect charge · signed cents |

Referenced by [allowance_entries](#allowance_entries).allowance_id. [Directory](#directory)

### allowance_entries

Engine · One hiring charge or refund in the allowance account. This is separate from cash.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [records](#records).id | Same identity as records · local key > 0 |
| allowance_id | INTEGER | No | FK | [allowances](#allowances).id | Allowance reference · local key > 0 |
| worker_id | INTEGER | No | FK | [people](#people).id | Worker reference · local key > 0 |
| cause_id | INTEGER | No | FK | [events](#events).id | Recorded trigger, never inferred from sequence · local key > 0 |
| amount | INTEGER | No | — | — | Amount · signed cents |
| remaining | INTEGER | No | — | — | Remaining · signed cents |
| reason | TEXT | No | — | — | Contemporaneous reason code, with no inferred motive · UTF-8 text or code |

[Directory](#directory)

## Domain 13

**Territories and money**

Post signed integer cents exactly once. A reported total or allocation never creates a second cash movement.

Source areas include sim/events.ts · sim/tick.ts · sim/admission.ts · model/types.ts.

[town_state](#town_state) · [show_promises](#show_promises) · [office_settings](#office_settings) · [prices](#prices) · [budgets](#budgets) · [attendance](#attendance) · [night_books](#night_books) · [week_books](#week_books) · [accounts](#accounts) · [postings](#postings) · [allocations](#allocations) · [folds](#folds)

### town_state

Engine · One local population or promotional standing change.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [records](#records).id | Same identity as records · local key > 0 |
| town_id | INTEGER | No | FK | [towns](#towns).id | Town reference · local key > 0 |
| promotion_id | INTEGER | Yes | FK | [promotions](#promotions).id | Promotion reference · local key > 0 |
| population | INTEGER | No | — | — | Population · whole number |
| buzz | REAL | No | — | — | Buzz · finite binary64 |
| popularity | REAL | No | — | — | Popularity · finite binary64 |
| reputation | REAL | No | — | — | Reputation · finite binary64 |
| smart | REAL | Yes | — | — | Smart · finite binary64 |
| closer_lift | REAL | Yes | — | — | Next crowd lift as a fraction · finite binary64 |

[Directory](#directory)

### show_promises

Engine · One town’s comparison of the promoted draw and the actual delivery, including a cancellation. Additional unique keys are `show_id + promotion_id`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [records](#records).id | Same identity as records · local key > 0 |
| show_id | INTEGER | No | U1 FK | [shows](#shows).id | Show reference · local key > 0 |
| promotion_id | INTEGER | No | U1 FK | [promotions](#promotions).id | Promotion reference · local key > 0 |
| advertised_appeal | REAL | No | — | — | Advertised appeal · finite binary64 |
| delivered | REAL | No | — | — | Delivered · finite binary64 |
| gap | REAL | No | — | — | Gap · finite binary64 |
| canceled | INTEGER | No | — | — | Canceled · 0 or 1 |
| promotion_spend_usd | REAL | No | — | — | Promotion spend in source dollars. Excluded from cash sums. · finite binary64 |

[Directory](#directory)

### office_settings

Engine · One dated operating policy for a promotion.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [records](#records).id | Same identity as records · local key > 0 |
| promotion_id | INTEGER | No | FK | [promotions](#promotions).id | Promotion reference · local key > 0 |
| production_level | TEXT | No | — | — | Production level · UTF-8 text or code |
| promotion_level | TEXT | No | — | — | Promotion level · UTF-8 text or code |
| ticket_price | INTEGER | No | — | — | Ticket price · signed cents |
| saturday_price | INTEGER | Yes | — | — | Saturday price · signed cents |
| saturday_by | TEXT | Yes | — | — | Saturday by · UTF-8 text or code |
| prestige | REAL | No | — | — | Prestige · finite binary64 |
| roster_precedent | REAL | No | — | — | Roster precedent · finite binary64 |

[Directory](#directory)

### prices

Engine · One price change with explicit scope.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [events](#events).id | Same identity as events · local key > 0 |
| promotion_id | INTEGER | No | FK | [promotions](#promotions).id | Promotion reference · local key > 0 |
| scope_kind | TEXT | No | — | — | Scope kind · UTF-8 text or code |
| old_price | INTEGER | Yes | — | — | Old price · signed cents |
| new_price | INTEGER | No | — | — | New price · signed cents |
| set_by_id | INTEGER | Yes | FK | [subjects](#subjects).id | Set by reference · local key > 0 |

[Directory](#directory)

### budgets

Engine · One annual or event budget revision.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [events](#events).id | Same identity as events · local key > 0 |
| promotion_id | INTEGER | No | FK | [promotions](#promotions).id | Promotion reference · local key > 0 |
| season | INTEGER | No | — | — | Game accounting season, independent of civil year · whole number |
| production | INTEGER | No | — | — | Production · signed cents |
| promotion_spend | INTEGER | No | — | — | Promotion spend · signed cents |
| revised | INTEGER | No | — | — | Revised · 0 or 1 |
| production_change | INTEGER | Yes | — | — | Production change · signed cents |
| promotion_change | INTEGER | Yes | — | — | Promotion change · signed cents |
| paid | INTEGER | Yes | — | — | Cash spent on adjustment in cents · signed cents |
| refund | INTEGER | Yes | — | — | Refund · signed cents |

[Directory](#directory)

### attendance

Engine · One held show’s crowd and demand record. Additional unique keys are `held_show_id`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [events](#events).id | Same identity as events · local key > 0 |
| held_show_id | INTEGER | No | U1 FK | [shows](#shows).id | Held show reference · local key > 0 |
| capacity | INTEGER | No | — | — | Capacity · whole number |
| paid | INTEGER | No | — | — | Paid attendance in people · whole number |
| price | INTEGER | No | — | — | Price · signed cents |
| demand | REAL | Yes | — | — | Demand · finite binary64 |
| appeal | REAL | Yes | — | — | Appeal · finite binary64 |
| emergency | INTEGER | No | — | — | Emergency · 0 or 1 |
| match_count | INTEGER | No | — | — | Number of matches on this night · whole number |
| opening_buzz | REAL | No | — | — | Opening buzz · finite binary64 |
| opening_popularity | REAL | No | — | — | Opening popularity · finite binary64 |
| closer_lift | REAL | Yes | — | — | Next crowd lift as a fraction · finite binary64 |

[Directory](#directory)

### night_books

Engine · One show settlement for a promotion, excluding canceled performances. Additional unique keys are `held_show_id + promotion_id`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [events](#events).id | Same identity as events · local key > 0 |
| held_show_id | INTEGER | No | U1 FK | [shows](#shows).id | Held show reference · local key > 0 |
| promotion_id | INTEGER | No | U1 FK | [promotions](#promotions).id | Promotion reference · local key > 0 |
| gate | INTEGER | No | — | — | Gate · signed cents |
| concessions | INTEGER | No | — | — | Concessions · signed cents |
| payoff_pool | INTEGER | No | — | — | Payoff pool · signed cents |
| rent | INTEGER | No | — | — | Rent · signed cents |
| travel | INTEGER | No | — | — | Travel · signed cents |
| production | INTEGER | No | — | — | Production · signed cents |
| attraction_fee | INTEGER | Yes | — | — | Attraction fee · signed cents |
| booth_phases | INTEGER | No | — | — | Booth phases · whole number |
| sells | INTEGER | No | — | — | Number of phases sold by the announcer · whole number |
| net | INTEGER | No | — | — | Net cash in signed cents · signed cents |

[Directory](#directory)

### week_books

Engine · One reconciled week for a promotion, including the terminal week. Additional unique keys are `promotion_id + week_id`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [events](#events).id | Same identity as events · local key > 0 |
| promotion_id | INTEGER | No | U1 FK | [promotions](#promotions).id | Promotion reference · local key > 0 |
| week_id | INTEGER | No | U1 FK | [weeks](#weeks).id | Week reference · local key > 0 |
| prestige_before | REAL | No | — | — | Prestige before · finite binary64 |
| prestige_after | REAL | No | — | — | Prestige after · finite binary64 |
| opening_cash | INTEGER | No | — | — | Opening cash · signed cents |
| closing_cash | INTEGER | No | — | — | Closing cash · signed cents |
| outflow | INTEGER | No | — | — | Outflow · signed cents |
| net | INTEGER | No | — | — | Net cash in signed cents · signed cents |
| one_time_out | INTEGER | Yes | — | — | One time out · signed cents |
| one_time_in | INTEGER | Yes | — | — | One time in · signed cents |
| guarantees | INTEGER | Yes | — | — | Guarantees · signed cents |
| entry_count | INTEGER | No | — | — | Entry count · whole number |

Referenced by [postings](#postings).week_book_id, [folds](#folds).week_book_id, [talent_weeks](#talent_weeks).week_book_id. [Directory](#directory)

### accounts

Engine · One economic category per chart revision. All current LedgerAccount codes are required. Additional unique keys are `chart_version + code`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK | — | File-local row identity · local key > 0 |
| chart_version | INTEGER | No | U1 | — | Version of the account catalog · whole number |
| code | TEXT | No | U1 | — | See LedgerAccount in the code lists · UTF-8 text or code |
| label | TEXT | No | — | — | Label · UTF-8 text or code |
| group_code | TEXT | No | — | — | Group code · UTF-8 text or code |

Referenced by [postings](#postings).account_id. [Directory](#directory)

### postings

Engine · One actual cash movement with its mandatory initiating cause. Additional unique keys are `promotion_id + ledger_seq`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [records](#records).id | Same identity as records · local key > 0 |
| promotion_id | INTEGER | No | U1 FK | [promotions](#promotions).id | Promotion reference · local key > 0 |
| ledger_seq | INTEGER | No | U1 | — | Ledger seq · whole number |
| account_id | INTEGER | No | FK | [accounts](#accounts).id | Account reference · local key > 0 |
| cause_id | INTEGER | No | FK | [records](#records).id | Recorded trigger, never inferred from sequence · local key > 0 |
| counterparty_id | INTEGER | Yes | FK | [subjects](#subjects).id | Counterparty reference · local key > 0 |
| obligation_id | INTEGER | Yes | FK | [obligations](#obligations).id | Obligation reference · local key > 0 |
| incident_id | INTEGER | Yes | FK | [cases](#cases).id | Incident reference · local key > 0 |
| terms_id | INTEGER | Yes | FK | [contract_terms](#contract_terms).id | Terms reference · local key > 0 |
| town_id | INTEGER | Yes | FK | [towns](#towns).id | Town reference · local key > 0 |
| show_id | INTEGER | Yes | FK | [shows](#shows).id | Show reference · local key > 0 |
| week_book_id | INTEGER | No | FK | [week_books](#week_books).id | Week book reference · local key > 0 |
| service_from_id | INTEGER | Yes | FK | [moments](#moments).id | Service from reference · local key > 0 |
| service_to_id | INTEGER | Yes | FK | [moments](#moments).id | Service to reference · local key > 0 |
| amount | INTEGER | No | — | — | Amount · signed cents |
| currency | TEXT | No | — | — | ISO currency code, USD for the opening territory · UTF-8 text or code |
| reverses_id | INTEGER | Yes | FK | [postings](#postings).id | Reverses reference · local key > 0 |

Referenced by [postings](#postings).reverses_id, [allocations](#allocations).posting_id. [Directory](#directory)

### allocations

Capture · One analytical slice of a single posting. Slices within an allocation method must total the posting. Additional unique keys are `posting_id + method + target_id`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK | — | File-local row identity · local key > 0 |
| posting_id | INTEGER | No | U1 FK | [postings](#postings).id | Posting reference · local key > 0 |
| method | TEXT | No | U1 | — | Method in force at this step · UTF-8 text or code |
| target_id | INTEGER | No | U1 FK | [records](#records).id | Target reference · local key > 0 |
| amount | INTEGER | No | — | — | Amount · signed cents |

[Directory](#directory)

### folds

Engine · One closure after the books have settled. Additional unique keys are `week_book_id`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [events](#events).id | Same identity as events · local key > 0 |
| week_book_id | INTEGER | No | U1 FK | [week_books](#week_books).id | Week book reference · local key > 0 |
| reason | TEXT | No | — | — | Contemporaneous reason code, with no inferred motive · UTF-8 text or code |
| final_roster_id | INTEGER | No | FK | [artifacts](#artifacts).id | Final roster reference · local key > 0 |

[Directory](#directory)

## Domain 14

**Television and markets**

Store what was offered, picked and aired. Broadcasts reference original results and never add appearances.

Source areas include sim/tv.ts · sim/bids.ts · sim/presence.ts.

[outlets](#outlets) · [markets](#markets) · [reach](#reach) · [tv_offers](#tv_offers) · [offer_stations](#offer_stations) · [tv_actions](#tv_actions) · [tv_terms](#tv_terms) · [broadcasts](#broadcasts) · [broadcast_items](#broadcast_items) · [broadcast_faces](#broadcast_faces) · [tv_reviews](#tv_reviews) · [recognition](#recognition)

### outlets

Capture · One station, network, paper or other media source.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [subjects](#subjects).id | Same identity as subjects · local key > 0 |
| media_kind | TEXT | No | — | — | Media kind · UTF-8 text or code |
| call_sign | TEXT | Yes | — | — | Call sign · UTF-8 text or code |
| owner_id | INTEGER | Yes | FK | [subjects](#subjects).id | Owner reference · local key > 0 |

Referenced by [reach](#reach).outlet_id, [tv_offers](#tv_offers).outlet_id, [offer_stations](#offer_stations).station_id. [Directory](#directory)

### markets

Capture · One distinct media market.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [subjects](#subjects).id | Same identity as subjects · local key > 0 |
| home_id | INTEGER | Yes | FK | [towns](#towns).id | Home reference · local key > 0 |
| region | TEXT | Yes | — | — | Region · UTF-8 text or code |

Referenced by [reach](#reach).market_id, [tv_actions](#tv_actions).market_id. [Directory](#directory)

### reach

Engine · One dated station footprint for a town.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [records](#records).id | Same identity as records · local key > 0 |
| outlet_id | INTEGER | No | FK | [outlets](#outlets).id | Outlet reference · local key > 0 |
| market_id | INTEGER | Yes | FK | [markets](#markets).id | Market reference · local key > 0 |
| town_id | INTEGER | No | FK | [towns](#towns).id | Town reference · local key > 0 |
| reach_value | REAL | No | — | — | Station signal by town, 0–1 · finite binary64 |

[Directory](#directory)

### tv_offers

Engine · One local or network proposal, including every counter version.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [records](#records).id | Same identity as records · local key > 0 |
| promotion_id | INTEGER | No | FK | [promotions](#promotions).id | Promotion reference · local key > 0 |
| outlet_id | INTEGER | No | FK | [outlets](#outlets).id | Outlet reference · local key > 0 |
| thread_id | INTEGER | Yes | FK | [threads](#threads).id | Thread reference · local key > 0 |
| parent_id | INTEGER | Yes | FK | [tv_offers](#tv_offers).id | Parent reference · local key > 0 |
| offer_code | TEXT | No | — | — | Offer code · UTF-8 text or code |
| counter_term | TEXT | Yes | — | — | station, fee, slot, weeks · UTF-8 text or code |
| slot_label | TEXT | Yes | — | — | Slot label · UTF-8 text or code |
| minutes | INTEGER | Yes | — | — | Minutes · whole number |
| bout_limit | INTEGER | Yes | — | — | Bout limit · whole number |
| teaching | REAL | Yes | — | — | Recognition multiplier · finite binary64 |
| weeks | INTEGER | Yes | — | — | Weeks · whole number |
| offered_week | INTEGER | Yes | — | — | Offered week · absolute week ≥ 0 |
| starts_week | INTEGER | Yes | — | — | Starts week · absolute week ≥ 0 |
| review_week | INTEGER | Yes | — | — | Review week · absolute week ≥ 0 |
| decide_week | INTEGER | Yes | — | — | Decide week · absolute week ≥ 0 |
| until_week | INTEGER | Yes | — | — | Until week · absolute week ≥ 0 |
| production | INTEGER | No | — | — | Production · signed cents |
| trial_fee | INTEGER | Yes | — | — | Trial fee · signed cents |
| rights_fee | INTEGER | No | — | — | Rights fee · signed cents |
| deadline_id | INTEGER | Yes | FK | [moments](#moments).id | Deadline reference · local key > 0 |
| rolling | INTEGER | No | — | — | Rolling · 0 or 1 |

Referenced by [tv_offers](#tv_offers).parent_id, [offer_stations](#offer_stations).offer_id, [tv_actions](#tv_actions).offer_id, [tv_terms](#tv_terms).offer_id. [Directory](#directory)

### offer_stations

Engine · One station included in a specific offer. Additional unique keys are `offer_id + station_id`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK | — | File-local row identity · local key > 0 |
| offer_id | INTEGER | No | U1 FK | [tv_offers](#tv_offers).id | Offer reference · local key > 0 |
| station_id | INTEGER | No | U1 FK | [outlets](#outlets).id | Station reference · local key > 0 |

[Directory](#directory)

### tv_actions

Engine · One bid, counter result, chosen market, renewal answer or cancellation.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [events](#events).id | Same identity as events · local key > 0 |
| offer_id | INTEGER | No | FK | [tv_offers](#tv_offers).id | Offer reference · local key > 0 |
| action | TEXT | No | — | — | Action · UTF-8 text or code |
| decision_id | INTEGER | Yes | FK | [decisions](#decisions).id | Decision reference · local key > 0 |
| answered | INTEGER | Yes | — | — | Answered · 0 or 1 |
| accepted | INTEGER | Yes | — | — | Accepted · 0 or 1 |
| score | REAL | Yes | — | — | Score · finite binary64 |
| bar | REAL | Yes | — | — | Required score · finite binary64 |
| market_id | INTEGER | Yes | FK | [markets](#markets).id | Market reference · local key > 0 |
| town_id | INTEGER | Yes | FK | [towns](#towns).id | Town reference · local key > 0 |
| market_week | INTEGER | Yes | — | — | Market week · absolute week ≥ 0 |
| episodes | INTEGER | Yes | — | — | Episodes · whole number |

[Directory](#directory)

### tv_terms

Engine · One effective broadcast period, including extensions.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [records](#records).id | Same identity as records · local key > 0 |
| offer_id | INTEGER | No | FK | [tv_offers](#tv_offers).id | Offer reference · local key > 0 |
| from_week | INTEGER | No | — | — | From week · absolute week ≥ 0 |
| review_week | INTEGER | Yes | — | — | Review week · absolute week ≥ 0 |
| decision_week | INTEGER | Yes | — | — | Decision week · absolute week ≥ 0 |
| until_week | INTEGER | No | — | — | Until week · absolute week ≥ 0 |
| status | TEXT | No | — | — | Status · UTF-8 text or code |
| previous_id | INTEGER | Yes | FK | [tv_terms](#tv_terms).id | Previous reference · local key > 0 |

Referenced by [tv_terms](#tv_terms).previous_id, [broadcasts](#broadcasts).terms_id, [tv_reviews](#tv_reviews).terms_id. [Directory](#directory)

### broadcasts

Engine · One aired installment with the approved selection and measured audience.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [events](#events).id | Same identity as events · local key > 0 |
| terms_id | INTEGER | No | FK | [tv_terms](#tv_terms).id | Terms reference · local key > 0 |
| source_show_id | INTEGER | Yes | FK | [shows](#shows).id | Source show reference · local key > 0 |
| selection_id | INTEGER | Yes | FK | [answers](#answers).id | Selection reference · local key > 0 |
| picked_by | TEXT | No | — | — | Picked by · UTF-8 text or code |
| audience | REAL | No | — | — | Rating points for the broadcast · finite binary64 |
| production | INTEGER | No | — | — | Production · signed cents |
| rights | INTEGER | No | — | — | Cash rights earned in cents · signed cents |

Referenced by [broadcast_items](#broadcast_items).broadcast_id, [recognition](#recognition).broadcast_id. [Directory](#directory)

### broadcast_items

Engine · One picked or aired match or interview in order, even when the choice fell through. Additional unique keys are `broadcast_id + position`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK | — | File-local row identity · local key > 0 |
| broadcast_id | INTEGER | No | U1 FK | [broadcasts](#broadcasts).id | Broadcast reference · local key > 0 |
| position | INTEGER | No | U1 | — | Ordinal within this list · whole number |
| item_kind | TEXT | No | — | — | Item kind · UTF-8 text or code |
| slot_id | INTEGER | Yes | FK | [slots](#slots).id | Slot reference · local key > 0 |
| bout_id | INTEGER | Yes | FK | [matches](#matches).id | Bout reference · local key > 0 |
| interviewee_id | INTEGER | Yes | FK | [people](#people).id | Interviewee reference · local key > 0 |
| talk | REAL | Yes | — | — | Interview performance, 0–1 · finite binary64 |
| decisive | INTEGER | Yes | — | — | Decisive · 0 or 1 |
| aired | INTEGER | No | — | — | Aired · 0 or 1 |

Referenced by [broadcast_faces](#broadcast_faces).item_id. [Directory](#directory)

### broadcast_faces

Engine · One person’s actual exposure in an item. Additional unique keys are `item_id + person_id`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK | — | File-local row identity · local key > 0 |
| item_id | INTEGER | No | U1 FK | [broadcast_items](#broadcast_items).id | Item reference · local key > 0 |
| person_id | INTEGER | No | U1 FK | [people](#people).id | Person reference · local key > 0 |
| presence | REAL | Yes | — | — | Presence rating as aired, 0–100 · finite binary64 |
| exposure | REAL | Yes | — | — | Exposure · finite binary64 |

[Directory](#directory)

### tv_reviews

Engine · One station review or renewal assessment.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [events](#events).id | Same identity as events · local key > 0 |
| terms_id | INTEGER | No | FK | [tv_terms](#tv_terms).id | Terms reference · local key > 0 |
| review_kind | TEXT | No | — | — | Review kind · UTF-8 text or code |
| episode_count | INTEGER | No | — | — | Episode count · whole number |
| first_week | INTEGER | Yes | — | — | First week · absolute week ≥ 0 |
| by_week | INTEGER | Yes | — | — | By week · absolute week ≥ 0 |
| counted | INTEGER | Yes | — | — | Counted · whole number |
| score | REAL | No | — | — | Score · finite binary64 |
| early | REAL | No | — | — | Score for early broadcasts · finite binary64 |
| late | REAL | No | — | — | Score for later broadcasts · finite binary64 |
| bar | REAL | No | — | — | Required score · finite binary64 |
| passed | INTEGER | No | — | — | Passed · 0 or 1 |
| renewed | INTEGER | Yes | — | — | Renewed · 0 or 1 |
| fee | INTEGER | Yes | — | — | Fee · signed cents |
| until_week | INTEGER | Yes | — | — | Until week · absolute week ≥ 0 |

[Directory](#directory)

### recognition

Capture · One update to a worker’s market recognition.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [records](#records).id | Same identity as records · local key > 0 |
| person_id | INTEGER | No | FK | [people](#people).id | Person reference · local key > 0 |
| town_id | INTEGER | No | FK | [towns](#towns).id | Town reference · local key > 0 |
| broadcast_id | INTEGER | Yes | FK | [broadcasts](#broadcasts).id | Broadcast reference · local key > 0 |
| recognition | REAL | No | — | — | Local recognition measured at this point · finite binary64 |
| exposure | REAL | Yes | — | — | Exposure · finite binary64 |
| reason | TEXT | Yes | — | — | Contemporaneous reason code, with no inferred motive · UTF-8 text or code |

[Directory](#directory)

## Domain 15

**Plans, publications and careers**

Seal what was officially published or awarded. Rebuild provisional rankings and summaries from the underlying evidence.

Source areas include web/main.ts · web/save.ts · web/records.ts · web/year.ts · sim/tick.ts.

[control_spans](#control_spans) · [plans](#plans) · [plan_steps](#plan_steps) · [forecasts](#forecasts) · [publications](#publications) · [publication_items](#publication_items) · [talent_weeks](#talent_weeks) · [season_books](#season_books) · [season_scores](#season_scores) · [milestones](#milestones) · [story_runs](#story_runs) · [story_steps](#story_steps)

### control_spans

Capture · One period of responsibility, distinguishing player tenure from automated lead-in.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [records](#records).id | Same identity as records · local key > 0 |
| promotion_id | INTEGER | No | FK | [promotions](#promotions).id | Promotion reference · local key > 0 |
| actor_id | INTEGER | Yes | FK | [people](#people).id | Actor reference · local key > 0 |
| controller | TEXT | No | — | — | player, delegated, automated · UTF-8 text or code |
| policy | TEXT | Yes | — | — | Policy or controller version · UTF-8 text or code |
| eligible_for_records | INTEGER | No | — | — | Eligible for records · 0 or 1 |
| replaces_id | INTEGER | Yes | FK | [control_spans](#control_spans).id | Earlier version, retained intact · local key > 0 |

Referenced by [control_spans](#control_spans).replaces_id. [Directory](#directory)

### plans

Engine · One dated plan, instruction, script, forecast target or piece of advice.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [records](#records).id | Same identity as records · local key > 0 |
| promotion_id | INTEGER | No | FK | [promotions](#promotions).id | Promotion reference · local key > 0 |
| author_id | INTEGER | Yes | FK | [subjects](#subjects).id | Author reference · local key > 0 |
| kind | TEXT | No | — | — | Kind · UTF-8 text or code |
| text_given | TEXT | Yes | — | — | Text given · UTF-8 text or code |
| target_id | INTEGER | Yes | FK | [records](#records).id | Target reference · local key > 0 |
| due_id | INTEGER | Yes | FK | [moments](#moments).id | Due reference · local key > 0 |
| chosen_by_id | INTEGER | Yes | FK | [answers](#answers).id | Chosen by reference · local key > 0 |
| replaced_id | INTEGER | Yes | FK | [plans](#plans).id | Replaced reference · local key > 0 |

Referenced by [plans](#plans).replaced_id, [plan_steps](#plan_steps).plan_id. [Directory](#directory)

### plan_steps

Engine · One ordered target, update or verdict on a plan. Additional unique keys are `plan_id + step_no`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [records](#records).id | Same identity as records · local key > 0 |
| plan_id | INTEGER | No | U1 FK | [plans](#plans).id | Plan reference · local key > 0 |
| step_no | INTEGER | No | U1 | — | Step no · whole number |
| step_kind | TEXT | No | — | — | Step kind · UTF-8 text or code |
| target_id | INTEGER | Yes | FK | [records](#records).id | Target reference · local key > 0 |
| promised_id | INTEGER | Yes | FK | [valueset](#valueset).id | Promised reference · local key > 0 |
| achieved_id | INTEGER | Yes | FK | [valueset](#valueset).id | Achieved reference · local key > 0 |
| met | INTEGER | Yes | — | — | Met · 0 or 1 |
| reason | TEXT | Yes | — | — | Contemporaneous reason code, with no inferred motive · UTF-8 text or code |
| evidence_id | INTEGER | Yes | FK | [records](#records).id | Exact supporting record, not a text search · local key > 0 |

[Directory](#directory)

### forecasts

Engine · One prediction issued at the time of a real choice. Only comparable scopes may be evaluated.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [records](#records).id | Same identity as records · local key > 0 |
| issuer_id | INTEGER | No | FK | [subjects](#subjects).id | Issuer reference · local key > 0 |
| target_id | INTEGER | No | FK | [records](#records).id | Target reference · local key > 0 |
| measure_id | INTEGER | No | FK | [measures](#measures).id | Measure reference · local key > 0 |
| decision_id | INTEGER | Yes | FK | [decisions](#decisions).id | Decision reference · local key > 0 |
| predicted | REAL | Yes | — | — | Predicted · finite binary64 |
| lower_value | REAL | Yes | — | — | Lower value · finite binary64 |
| upper_value | REAL | Yes | — | — | Upper value · finite binary64 |
| label | TEXT | Yes | — | — | Label · UTF-8 text or code |
| as_of_id | INTEGER | No | FK | [moments](#moments).id | As of reference · local key > 0 |

[Directory](#directory)

### publications

Engine · One exact bill, card, memo, article, pay letter, review or advice item as issued.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [records](#records).id | Same identity as records · local key > 0 |
| kind | TEXT | No | — | — | Kind · UTF-8 text or code |
| publisher_id | INTEGER | Yes | FK | [subjects](#subjects).id | Publisher reference · local key > 0 |
| title_text | TEXT | Yes | — | — | Title text · UTF-8 text or code |
| edition | TEXT | Yes | — | — | Edition · UTF-8 text or code |
| template_key | TEXT | Yes | — | — | Template key · UTF-8 text or code |
| template_version | INTEGER | Yes | — | — | Template version · whole number |
| rendered_id | INTEGER | Yes | FK | [artifacts](#artifacts).id | Rendered reference · local key > 0 |
| inputs_id | INTEGER | Yes | FK | [artifacts](#artifacts).id | Inputs reference · local key > 0 |
| card_version_id | INTEGER | Yes | FK | [card_versions](#card_versions).id | Card version reference · local key > 0 |
| corrects_id | INTEGER | Yes | FK | [publications](#publications).id | Corrects reference · local key > 0 |

Referenced by [releases](#releases).publication_id, [publications](#publications).corrects_id, [publication_items](#publication_items).publication_id, [season_books](#season_books).review_id. [Directory](#directory)

### publication_items

Capture · One item in the publication, preserving sequence, historic names and references. Additional unique keys are `publication_id + position`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK | — | File-local row identity · local key > 0 |
| publication_id | INTEGER | No | U1 FK | [publications](#publications).id | Publication reference · local key > 0 |
| position | INTEGER | No | U1 | — | Ordinal within this list · whole number |
| claim_id | INTEGER | Yes | FK | [claims](#claims).id | Claim reference · local key > 0 |
| source_id | INTEGER | Yes | FK | [records](#records).id | Source reference · local key > 0 |
| printed_name | TEXT | Yes | — | — | Printed name · UTF-8 text or code |
| printed_text | TEXT | Yes | — | — | Printed text · UTF-8 text or code |
| asset_key | TEXT | Yes | — | — | Asset key · UTF-8 text or code |

[Directory](#directory)

### talent_weeks

Engine · One wrestler’s weekly change components, preserved before decay when supplied. Additional unique keys are `person_id + week_book_id`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [records](#records).id | Same identity as records · local key > 0 |
| person_id | INTEGER | No | U1 FK | [people](#people).id | Person reference · local key > 0 |
| week_book_id | INTEGER | No | U1 FK | [week_books](#week_books).id | Week book reference · local key > 0 |
| appearances | INTEGER | No | — | — | Appearances · whole number |
| injury_loss | REAL | No | — | — | Longevity removed by injuries · finite binary64 |
| drift | REAL | No | — | — | Non-injury longevity change · finite binary64 |
| star_before | REAL | Yes | — | — | Star before · finite binary64 |
| gain | REAL | Yes | — | — | Star Power gain component · finite binary64 |
| transfer_value | REAL | Yes | — | — | Star Power transfer component · finite binary64 |
| exposure | REAL | Yes | — | — | Exposure · finite binary64 |
| pre_decay | REAL | Yes | — | — | Star Power before end-of-week decay · finite binary64 |
| paid | INTEGER | Yes | — | — | Paid attendance in people · signed cents |

[Directory](#directory)

### season_books

Engine · The sealed promotion season, including partial years and folds. Additional unique keys are `promotion_id + season`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [events](#events).id | Same identity as events · local key > 0 |
| promotion_id | INTEGER | No | U1 FK | [promotions](#promotions).id | Promotion reference · local key > 0 |
| season | INTEGER | No | U1 | — | Game accounting season, independent of civil year · whole number |
| weeks_played | INTEGER | No | — | — | Weeks played · whole number |
| cash_start | INTEGER | No | — | — | Cash start · signed cents |
| cash_end | INTEGER | No | — | — | Cash end · signed cents |
| profit | INTEGER | No | — | — | Profit · signed cents |
| gate | INTEGER | No | — | — | Gate · signed cents |
| prestige | REAL | No | — | — | Prestige · finite binary64 |
| announcer_total | REAL | No | — | — | Announcer total · finite binary64 |
| folded | INTEGER | No | — | — | Folded · 0 or 1 |
| review_id | INTEGER | Yes | FK | [publications](#publications).id | Review reference · local key > 0 |

Referenced by [season_scores](#season_scores).books_id. [Directory](#directory)

### season_scores

Engine · One person and role evaluated under the period’s scoring rules. Additional unique keys are `books_id + person_id + role_code`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [records](#records).id | Same identity as records · local key > 0 |
| books_id | INTEGER | No | U1 FK | [season_books](#season_books).id | Books reference · local key > 0 |
| person_id | INTEGER | No | U1 FK | [people](#people).id | Person reference · local key > 0 |
| role_code | TEXT | No | U1 | — | Role in this specific record, independent of the person’s other jobs · UTF-8 text or code |
| score | REAL | Yes | — | — | Score · finite binary64 |
| contribution | REAL | Yes | — | — | Contribution · finite binary64 |
| roster_weeks | INTEGER | Yes | — | — | Roster weeks · whole number |
| full_year | INTEGER | Yes | — | — | Full year · 0 or 1 |
| formula | TEXT | No | — | — | Formula · UTF-8 text or code |

[Directory](#directory)

### milestones

Engine · A goal, unlock, peak, first or official record actually awarded.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [records](#records).id | Same identity as records · local key > 0 |
| promotion_id | INTEGER | Yes | FK | [promotions](#promotions).id | Promotion reference · local key > 0 |
| subject_id | INTEGER | No | FK | [records](#records).id | Subject reference · local key > 0 |
| category | TEXT | No | — | — | Category · UTF-8 text or code |
| scope | TEXT | No | — | — | Domain or eligibility scope for this calculation · UTF-8 text or code |
| rule_revision | INTEGER | No | — | — | Rule revision · whole number |
| measure_id | INTEGER | Yes | FK | [measures](#measures).id | Measure reference · local key > 0 |
| result_id | INTEGER | Yes | FK | [valueset](#valueset).id | Result reference · local key > 0 |
| evidence_id | INTEGER | Yes | FK | [records](#records).id | Exact supporting record, not a text search · local key > 0 |
| preceding_id | INTEGER | Yes | FK | [milestones](#milestones).id | Preceding reference · local key > 0 |
| awarded_text | TEXT | Yes | — | — | Awarded text · UTF-8 text or code |

Referenced by [milestones](#milestones).preceding_id. [Directory](#directory)

### story_runs

Engine · One story or promotion run and its original launch provenance.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [records](#records).id | Same identity as records · local key > 0 |
| scenario_key | TEXT | No | — | — | Scenario key · UTF-8 text or code |
| mode | TEXT | No | — | — | Mode · UTF-8 text or code |
| opening_id | INTEGER | No | FK | [artifacts](#artifacts).id | Opening reference · local key > 0 |
| parent_run_key | TEXT | Yes | — | — | Parent run key · portable unique key |
| launch_version | TEXT | Yes | — | — | Launch version · UTF-8 text or code |
| launch_at | TEXT | Yes | — | — | Launch at · UTC ISO 8601 |
| begins_week | INTEGER | No | — | — | Begins week · absolute week ≥ 0 |
| ends_week | INTEGER | Yes | — | — | Ends week · absolute week ≥ 0 |
| feature_code | TEXT | Yes | — | — | Feature code · UTF-8 text or code |

Referenced by [story_steps](#story_steps).run_id. [Directory](#directory)

### story_steps

Engine · One goal, introduction, beat, verdict, award or change of eligibility.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [records](#records).id | Same identity as records · local key > 0 |
| run_id | INTEGER | No | FK | [story_runs](#story_runs).id | Run reference · local key > 0 |
| action | TEXT | No | — | — | Action · UTF-8 text or code |
| feature_code | TEXT | Yes | — | — | Feature code · UTF-8 text or code |
| evidence_id | INTEGER | Yes | FK | [records](#records).id | Exact supporting record, not a text search · local key > 0 |
| due_week | INTEGER | Yes | — | — | Due week · absolute week ≥ 0 |
| verdict | TEXT | Yes | — | — | Verdict · UTF-8 text or code |
| reason | TEXT | Yes | — | — | Contemporaneous reason code, with no inferred motive · UTF-8 text or code |
| authority | TEXT | Yes | — | — | local, imported, revoked · UTF-8 text or code |

[Directory](#directory)

## Domain 16

**Resume and recovery**

One open working session per active head. Opening, month ends, rule changes and finales have full checkpoints. Deltas cover all other seals.

Source areas include model/world.ts · core/rng.ts · play/session.ts · web/save.ts · web/slots.ts.

[sessions](#sessions) · [session_revisions](#session_revisions) · [session_outcomes](#session_outcomes) · [checkpoints](#checkpoints) · [transitions](#transitions) · [change_sources](#change_sources) · [rng_states](#rng_states) · [heads](#heads) · [restore_points](#restore_points) · [exports](#exports)

### sessions

Storage · One durable attempt to complete a specific upcoming week. Superseded sessions remain auditable. Additional unique keys are `session_key`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK | — | File-local row identity · local key > 0 |
| session_key | TEXT | No | U1 | — | Session key · portable unique key |
| base_id | INTEGER | No | FK | [batches](#batches).id | Base reference · local key > 0 |
| week_id | INTEGER | No | FK | [weeks](#weeks).id | Week reference · local key > 0 |
| rule_set_id | INTEGER | No | FK | [rule_sets](#rule_sets).id | Rule set reference · local key > 0 |
| started_id | INTEGER | No | FK | [batches](#batches).id | Started reference · local key > 0 |

Referenced by [settlements](#settlements).session_id, [decisions](#decisions).session_id, [session_revisions](#session_revisions).session_id, [session_outcomes](#session_outcomes).session_id. [Directory](#directory)

### session_revisions

Storage · One durable working revision. Never expose this as a completed show. Additional unique keys are `session_id + revision`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK FK | [batches](#batches).id | Same identity as batches · local key > 0 |
| session_id | INTEGER | No | U1 FK | [sessions](#sessions).id | Session reference · local key > 0 |
| revision | INTEGER | No | U1 | — | Revision · whole number |
| previous_revision_id | INTEGER | Yes | FK | [session_revisions](#session_revisions).id | Previous revision reference · local key > 0 |
| draft_id | INTEGER | No | FK | [artifacts](#artifacts).id | Draft reference · local key > 0 |
| context_hash | TEXT | No | — | — | Digest of actor, terms, options, subjects, rules and available evidence · digest + algorithm |
| status | TEXT | No | — | — | open, withdrawn, ready · UTF-8 text or code |

Referenced by [session_revisions](#session_revisions).previous_revision_id, [heads](#heads).draft_id, [restore_points](#restore_points).draft_id, [exports](#exports).draft_id. [Directory](#directory)

### session_outcomes

Storage · Disposition of every real session record on close or supersession. Only accepted actions have world effects. Additional unique keys are `item_id`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK | — | File-local row identity · local key > 0 |
| session_id | INTEGER | No | FK | [sessions](#sessions).id | Session reference · local key > 0 |
| item_id | INTEGER | No | U1 FK | [records](#records).id | Item reference · local key > 0 |
| disposition | TEXT | No | — | — | accepted, superseded, withdrawn · UTF-8 text or code |
| closed_by_id | INTEGER | No | FK | [batches](#batches).id | Closed by reference · local key > 0 |
| replacement_id | INTEGER | Yes | FK | [records](#records).id | Replacement reference · local key > 0 |

[Directory](#directory)

### checkpoints

Storage · One immutable full world and outside-engine resume state for a sealed boundary. Additional unique keys are `batch_id`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK | — | File-local row identity · local key > 0 |
| batch_id | INTEGER | No | U1 FK | [batches](#batches).id | Batch reference · local key > 0 |
| world_state_id | INTEGER | No | FK | [artifacts](#artifacts).id | Full closed World, including engine counters and named streams · local key > 0 |
| game_state_id | INTEGER | No | FK | [artifacts](#artifacts).id | Resume-only game data and references to sealed history · local key > 0 |
| canonical_hash | TEXT | No | — | — | Canonical hash · digest + algorithm |
| codec_version | INTEGER | No | — | — | Codec version · whole number |
| reason | TEXT | No | — | — | Contemporaneous reason code, with no inferred motive · UTF-8 text or code |

[Directory](#directory)

### transitions

Storage · One ordered lossless state transition per advancing seal, including conversions. Additional unique keys are `batch_id`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK | — | File-local row identity · local key > 0 |
| batch_id | INTEGER | No | U1 FK | [batches](#batches).id | Batch reference · local key > 0 |
| base_id | INTEGER | No | FK | [batches](#batches).id | Base reference · local key > 0 |
| base_hash | TEXT | No | — | — | Base hash · digest + algorithm |
| target_hash | TEXT | No | — | — | Target hash · digest + algorithm |
| codec_version | INTEGER | No | — | — | Codec version · whole number |
| patch_id | INTEGER | No | FK | [artifacts](#artifacts).id | Patch reference · local key > 0 |

Referenced by [change_sources](#change_sources).transition_id. [Directory](#directory)

### change_sources

Storage · One changed path tied to an effect or a registered bookkeeping rule. Additional unique keys are `transition_id + operation_no`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK | — | File-local row identity · local key > 0 |
| transition_id | INTEGER | No | U1 FK | [transitions](#transitions).id | Transition reference · local key > 0 |
| operation_no | INTEGER | No | U1 | — | Operation no · whole number |
| field_path | TEXT | No | — | — | Escaped JSON Pointer within the declared root · UTF-8 text or code |
| operation | TEXT | No | — | — | set, remove, insert, move · UTF-8 text or code |
| from_path | TEXT | Yes | — | — | Prior location for a move · UTF-8 text or code |
| effect_id | INTEGER | Yes | FK | [effects](#effects).id | Effect reference · local key > 0 |
| bookkeeping_rule | TEXT | Yes | — | — | Bookkeeping rule · UTF-8 text or code |

[Directory](#directory)

### rng_states

Storage · One exact named stream state at a settled boundary. No extra draws for storage. Additional unique keys are `batch_id + stream_name`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK | — | File-local row identity · local key > 0 |
| batch_id | INTEGER | No | U1 FK | [batches](#batches).id | Batch reference · local key > 0 |
| stream_name | TEXT | No | U1 | — | Stream name · UTF-8 text or code |
| algorithm | TEXT | No | — | — | Algorithm · UTF-8 text or code |
| state_id | INTEGER | No | FK | [artifacts](#artifacts).id | State reference · local key > 0 |

[Directory](#directory)

### heads

Storage · One replaceable pointer per file. Advance only after checking the expected prior head. Additional unique keys are `world_id`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK | — | File-local row identity · local key > 0 |
| world_id | INTEGER | No | U1 FK | [worlds](#worlds).id | World reference · local key > 0 |
| timeline_id | INTEGER | No | FK | [timelines](#timelines).id | Timeline reference · local key > 0 |
| last_batch_id | INTEGER | No | FK | [batches](#batches).id | Last batch reference · local key > 0 |
| last_seal_id | INTEGER | No | FK | [batches](#batches).id | Last seal reference · local key > 0 |
| draft_id | INTEGER | Yes | FK | [session_revisions](#session_revisions).id | Draft reference · local key > 0 |
| current_world_id | INTEGER | No | FK | [artifacts](#artifacts).id | Current world reference · local key > 0 |
| current_game_id | INTEGER | No | FK | [artifacts](#artifacts).id | Current game reference · local key > 0 |
| state_hash | TEXT | No | — | — | State hash · digest + algorithm |
| schema_version | INTEGER | No | — | — | Schema revision for decoding this record · whole number |
| generation | INTEGER | No | — | — | Compare before advancing the active save · whole number |

[Directory](#directory)

### restore_points

Storage · One named or automatic recovery bookmark. A restored point creates a separate continuation. Additional unique keys are `point_key`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK | — | File-local row identity · local key > 0 |
| point_key | TEXT | No | U1 | — | Point key · portable unique key |
| seal_id | INTEGER | No | FK | [batches](#batches).id | Seal reference · local key > 0 |
| draft_id | INTEGER | Yes | FK | [session_revisions](#session_revisions).id | Draft reference · local key > 0 |
| kind | TEXT | No | — | — | Kind · UTF-8 text or code |
| name_text | TEXT | Yes | — | — | Name text · UTF-8 text or code |
| created_at | TEXT | No | — | — | Created at · UTC ISO 8601 |

[Directory](#directory)

### exports

Storage · One verified snapshot manifest, with an integrity digest computed over the covered content excluding the manifest itself. Additional unique keys are `export_key`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK | — | File-local row identity · local key > 0 |
| export_key | TEXT | No | U1 | — | Export key · portable unique key |
| seal_id | INTEGER | No | FK | [batches](#batches).id | Seal reference · local key > 0 |
| draft_id | INTEGER | Yes | FK | [session_revisions](#session_revisions).id | Draft reference · local key > 0 |
| schema_version | INTEGER | No | — | — | Schema revision for decoding this record · whole number |
| scope | TEXT | No | — | — | Domain or eligibility scope for this calculation · UTF-8 text or code |
| content_hash | TEXT | No | — | — | Fingerprint of the canonical covered data · digest + algorithm |
| created_at | TEXT | No | — | — | Created at · UTC ISO 8601 |
| verified_at | TEXT | Yes | — | — | Verified at · UTC ISO 8601 |

[Directory](#directory)

## Domain 17

**Rebuildable indexes**

Discard on definition or head mismatch. Cache only authorized results for one viewer, purpose, scope, cutoff and rule version.

Source areas include web/records.ts · web/roster-history.ts · web/report.ts.

[view_runs](#view_runs) · [appearances](#appearances) · [record_ranks](#record_ranks) · [history_index](#history_index) · [history_inputs](#history_inputs) · [input_sources](#input_sources)

### view_runs

Derived · One immutable generation of a materialized read model. Only complete generations may be used.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK | — | File-local row identity · local key > 0 |
| seal_id | INTEGER | No | FK | [batches](#batches).id | Seal reference · local key > 0 |
| view_code | TEXT | No | — | — | View code · UTF-8 text or code |
| definition_version | INTEGER | No | — | — | Definition version · whole number |
| viewer_id | INTEGER | No | FK | [subjects](#subjects).id | Viewer reference · local key > 0 |
| scope_id | INTEGER | Yes | FK | [records](#records).id | Limit to the specified subject or record · local key > 0 |
| as_of_id | INTEGER | No | FK | [moments](#moments).id | As of reference · local key > 0 |
| purpose | TEXT | No | — | — | Purpose · UTF-8 text or code |
| policy_version | INTEGER | No | — | — | Policy version · whole number |
| complete | INTEGER | No | — | — | Complete · 0 or 1 |

Referenced by [appearances](#appearances).view_id, [record_ranks](#record_ranks).view_id, [history_index](#history_index).view_id, [history_inputs](#history_inputs).view_id. [Directory](#directory)

### appearances

Derived · One credited person in one match or segment for that view. Additional unique keys are `view_id + occurrence_id + person_id + role_code`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK | — | File-local row identity · local key > 0 |
| view_id | INTEGER | No | U1 FK | [view_runs](#view_runs).id | View reference · local key > 0 |
| occurrence_id | INTEGER | No | U1 FK | [occurrences](#occurrences).id | Occurrence reference · local key > 0 |
| person_id | INTEGER | No | U1 FK | [people](#people).id | Person reference · local key > 0 |
| role_code | TEXT | No | U1 | — | Role in this specific record, independent of the person’s other jobs · UTF-8 text or code |
| town_id | INTEGER | No | FK | [towns](#towns).id | Town reference · local key > 0 |
| promotion_id | INTEGER | No | FK | [promotions](#promotions).id | Promotion reference · local key > 0 |
| season | INTEGER | No | — | — | Game accounting season, independent of civil year · whole number |
| result | TEXT | Yes | — | — | Result · UTF-8 text or code |
| official_stars | REAL | Yes | — | — | Official stars · finite binary64 |

[Directory](#directory)

### record_ranks

Derived · One entry on an eligible records board. Ties share rank and use earliest order. Additional unique keys are `view_id + board + position`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK | — | File-local row identity · local key > 0 |
| view_id | INTEGER | No | U1 FK | [view_runs](#view_runs).id | View reference · local key > 0 |
| board | TEXT | No | U1 | — | Board · UTF-8 text or code |
| position | INTEGER | No | U1 | — | Ordinal within this list · whole number |
| rank_no | INTEGER | No | — | — | Rank including ties, e.g. 1, 1, 3 · whole number |
| subject_id | INTEGER | No | FK | [records](#records).id | Subject reference · local key > 0 |
| evidence_id | INTEGER | No | FK | [records](#records).id | Exact supporting record, not a text search · local key > 0 |
| value | REAL | No | — | — | Value · finite binary64 |
| coverage_start | INTEGER | No | — | — | Coverage start · absolute week ≥ 0 |

[Directory](#directory)

### history_index

Derived · One accessible timeline item for a subject. Additional unique keys are `view_id + subject_id + item_id`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK | — | File-local row identity · local key > 0 |
| view_id | INTEGER | No | U1 FK | [view_runs](#view_runs).id | View reference · local key > 0 |
| subject_id | INTEGER | No | U1 FK | [subjects](#subjects).id | Subject reference · local key > 0 |
| item_id | INTEGER | No | U1 FK | [records](#records).id | Item reference · local key > 0 |
| at_id | INTEGER | No | FK | [moments](#moments).id | Effective simulation instant · local key > 0 |
| display_kind | TEXT | No | — | — | Display kind · UTF-8 text or code |
| authorized_text | TEXT | Yes | — | — | Authorized text · UTF-8 text or code |

[Directory](#directory)

### history_inputs

Derived · One bounded historical input for a policy or read model. Additional unique keys are `view_id + target_id + measure_id`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK | — | File-local row identity · local key > 0 |
| view_id | INTEGER | No | U1 FK | [view_runs](#view_runs).id | View reference · local key > 0 |
| target_id | INTEGER | No | U1 FK | [records](#records).id | Target reference · local key > 0 |
| measure_id | INTEGER | No | U1 FK | [measures](#measures).id | Measure reference · local key > 0 |
| result_id | INTEGER | No | FK | [valueset](#valueset).id | Result reference · local key > 0 |
| coverage | TEXT | No | — | — | Complete, partial, reconstructed or unavailable evidence · UTF-8 text or code |

Referenced by [input_sources](#input_sources).input_id. [Directory](#directory)

### input_sources

Derived · One piece of evidence supporting an aggregate input. Additional unique keys are `input_id + evidence_id`.

| Column | Storage | Nullable | Keys | References | Unit or rule |
|---|---|---|---|---|---|
| id | INTEGER | No | PK | — | File-local row identity · local key > 0 |
| input_id | INTEGER | No | U1 FK | [history_inputs](#history_inputs).id | Input reference · local key > 0 |
| evidence_id | INTEGER | No | U1 FK | [records](#records).id | Exact supporting record, not a text search · local key > 0 |

[Directory](#directory)

## Event coverage

Read paths are navigation guides. They may cross a shared primary key or a link table. The field list specifies the exact joins. Event mappings list principal destinations, with conditional rows only when applicable. Each event also has records and events rows. The payload list combines possible top-level fields across variants.

| Event | Principal tables | Possible payload keys | tick.ts lines |
|---|---|---|---|
| week_start | [weeks](#weeks), [moments](#moments) | calendar | 232 |
| retirement | [talent_changes](#talent_changes), [position_ends](#position_ends) | age, longevity | 257 |
| allowance_refund | [allowance_entries](#allowance_entries) | age, wrestlerId, charge, left, until, why | 248 |
| departure | [talent_changes](#talent_changes), [position_ends](#position_ends) | age, officeId, office, promoter, reason, promoterLoyalty, weeksUnbooked | 268 |
| arrival | [talent_changes](#talent_changes), [people](#people), [positions](#positions) | wrestlerId, name, source, alignment, age | 347, 370 |
| unsigned_expiry | [talent_changes](#talent_changes), [position_ends](#position_ends) | wrestlerId, arrivedWeek | 380 |
| show_cancelled | [shows](#shows), [show_exceptions](#show_exceptions) | prepaidEventBudget, townId, cardId | 1164 |
| price_change | [prices](#prices), [office_settings](#office_settings) | from, to, saturday | 625, 637 |
| event_budget | [budgets](#budgets) | year, production, promotion, change, paid, refund | 734, 753 |
| release | [talent_changes](#talent_changes), [position_ends](#position_ends) | wrestlerId, reason, incident | 504, 652 |
| hire | [talent_changes](#talent_changes), [positions](#positions), [allowance_entries](#allowance_entries) | charge, wrestlerId | 663 |
| turn | [talent_changes](#talent_changes), [person_profiles](#person_profiles) | wrestlerId, from, to | 679 |
| refusal_check | [refusal_checks](#refusal_checks) | matchId, cardId, loser, stakes, refused, p | 943 |
| refusal | [refusals](#refusals), [cases](#cases) | matchId, cardId, wrestlerId, stakes, response, outcome, cost | 982 |
| double_cross_decision | [finish_decisions](#finish_decisions) | matchId, townId, wrestlerId, doubleCross, p | 1313 |
| recovery | [recoveries](#recoveries), [case_steps](#case_steps), [postings](#postings) | closed, fire, suspendWeeks, storyAngle, popularity, makeItRight, incident, matchId, townId, offenders, victim | 535 |
| suspension | [restrictions](#restrictions) | incident, wrestlerId, weeks, returnWeek, doBusiness, promoterLoyalty | 518 |
| suspension_end | [clearances](#clearances) | Envelope only | 278 |
| cards_locked | [card_versions](#card_versions), [slot_versions](#slot_versions) | loop, big | 1010 |
| show | [shows](#shows), [attendance](#attendance) | closerLift, townId, cardId, kind, attendance, capacity, price, appeal, demand, matches, emergency | 1185 |
| match_result | [matches](#matches), [match_sides](#match_sides), [performers](#performers), [match_phases](#match_phases), [phase_choices](#phase_choices), [move_attempts](#move_attempts) | moves, fit, starsRaw, starsDisplay, mOut, sells, perf, offenders, cardId, cardKind, index, matchCount, booked, shares, choices, booth, falls, stip, matchId, townId, position, winnerId, finish, minutes | 1355 |
| injury | [injuries](#injuries), [cases](#cases), [restrictions](#restrictions) | matchId, drop, longevityBefore, longevityAfter, unavailableRestOfWeek, retiresNextWeek | 1433 |
| substitution | [card_changes](#card_changes), [occurrences](#occurrences) | matchId, out, in, continuing, sameAlignment | 2147 |
| match_dropped | [occurrences](#occurrences), [card_changes](#card_changes) | matchId, cardId, reason | 2139 |
| roster_shortage | [show_exceptions](#show_exceptions) | cardId, matches, minimum | 1158 |
| night_settled | [night_books](#night_books), [postings](#postings) | net, attractionFee, townId, gate, concessions, payoffPool, rent, travel, production | 1468 |
| week_settled | [week_books](#week_books), [postings](#postings) | openingCash, closingCash | 1850 |
| year_end | [season_books](#season_books), [season_scores](#season_scores) | year, weeks, folded, profit, prestige, announcer, fullYearWrestlers, scores | 2014 |
| fold | [folds](#folds) | cash, settlement | 1855 |
| program_start | [programs](#programs), [program_members](#program_members), [program_premises](#program_premises) | by, how, premise, favoured, fit, key | 1572 |
| heat | [heat_readings](#heat_readings), [town_beats](#town_beats) | paidOff, opened, premise, verdict, townRepeats, townCost, key, exponentBefore, exponentAfter, chapter, reset, stale, rated, programWeeks | 1573 |
| blowoff | [program_ends](#program_ends), [pair_settlements](#pair_settlements) | key, exponentBefore, exponentAfter, reset | 1574 |
| program_end | [program_ends](#program_ends) | key, reason, weeks | 1526, 1575, 1576 |
| segment | [segments](#segments) | segmentId, townId, wrestlerId, targetId, ran, focus, tone, at, anchorId, placed | 1213, 1246 |
| promo_effect | [promo_effects](#promo_effects), [promo_towns](#promo_towns) | closed, opened, segmentId, cardId, wrestlerId, targetId, focus, tone, at, anchorId, placed, ran, nights, starPower, targetStarPower, feud, face, heel | 1649 |
| blown_finish | [deviations](#deviations), [cases](#cases) | matchId, townId, offenders, booked | 1390 |
| contact_call | [investigations](#investigations), [claims](#claims), [deliveries](#deliveries) | incident, ownerId, contactId, about, account, honest, stake | 1508 |
| recovery_deferred | [case_steps](#case_steps), [case_context](#case_context) | incident, matchId, offenders | 489 |
| booker_finding | [investigations](#investigations), [claims](#claims) | incident, bookerId, about, account, correct | 457 |
| locker_room_reaction | [room_reactions](#room_reactions) | incident, wrestlerId, rawDeal, of, loyalty | 509 |
| case_closed | [case_steps](#case_steps) | incident, matchId, offenders, reason | 1860 |
| title_change | [title_actions](#title_actions), [reigns](#reigns), [holders](#holders) | from, to, matchId, townId, titleId, title, winnerId, finish, starsRaw, prestige | 1385 |
| title_defense | [title_actions](#title_actions), [title_stakes](#title_stakes) | holder, challenger, matchId, townId, titleId, title, winnerId, finish, starsRaw, prestige | 1386, 1387 |
| title_vacated | [title_actions](#title_actions) | age, titleId, title, holder, reason | 761 |
| title_commissioned | [titles](#titles), [title_actions](#title_actions) | titleId, title, crowning | 768 |
| left_town | [restrictions](#restrictions) | matchId, wrestlerId, winnerId, weeks, returnWeek | 1601 |
| returned | [clearances](#clearances) | Envelope only | 285 |
| deal | [contract_actions](#contract_actions), [contract_terms](#contract_terms) | kind, key, wrestlerId, signedWeek, endsWeek, guarantee, points, trend, newKey, ask, askPoints, from, fromPoints, how, offer, holdsTitle | 581, 596, 608, 612, 617, 667, 716 |
| visitor | [visit_requests](#visit_requests), [visit_dates](#visit_dates) | counter, deal, towns, wrestlerId, local, agreed, fee, reason | 782 |
| tv_offer | [tv_offers](#tv_offers), [offer_stations](#offer_stations) | station, callSign, reach, from, review, decide, until, production, pilotFee, fee, offered | 236, 2044 |
| tv_episode | [broadcasts](#broadcasts), [broadcast_items](#broadcast_items), [broadcast_faces](#broadcast_faces) | interview, audience, production, rights, second, station, day, townId, pickedBy, bout | 1788 |
| tv_review | [tv_reviews](#tv_reviews) | week, kind, episodes, first, by, counted, score, early, late, bar, ok, station | 1801 |
| tv_renewal | [tv_reviews](#tv_reviews), [tv_terms](#tv_terms) | renewed, until, fee, week, kind, episodes, first, by, counted, score, early, late, bar, ok, station | 1806, 1818 |
| tv_answer | [tv_actions](#tv_actions), [tv_terms](#tv_terms) | station, accepted, answered, from | 1811 |
| tv_cancelled | [tv_actions](#tv_actions) | station, episodes | 1823 |
| tv_bid_counter | [tv_actions](#tv_actions), [tv_offers](#tv_offers) | offer, term | 795 |
| tv_bid_answer | [tv_actions](#tv_actions) | offer, term, score, bar, agreed | 1837 |
| tv_bid_choice | [tv_actions](#tv_actions), [tv_terms](#tv_terms) | from, offer, answered | 799, 1847 |
| tv_bid_market | [tv_actions](#tv_actions), [schedule_changes](#schedule_changes) | week, townId | 804 |
| move_change | [move_assignments](#move_assignments) | wrestlerId, from, to | 699 |
| move_town | [move_recognition](#move_recognition) | wrestlerId, move, townId, level, recognition | 1370 |

## Code lists

These are existing codes at the reviewed revision. Later rules must version their domains. match_result also permits no_contest.

| Source type | Codes |
|---|---|
| EventType | week_start, retirement, allowance_refund, departure, arrival, unsigned_expiry, show_cancelled, price_change, event_budget, release, hire, turn, refusal_check, refusal, double_cross_decision, recovery, suspension, suspension_end, cards_locked, show, match_result, injury, substitution, match_dropped, roster_shortage, night_settled, week_settled, year_end, fold, program_start, heat, blowoff, program_end, segment, promo_effect, blown_finish, contact_call, recovery_deferred, booker_finding, locker_room_reaction, case_closed, title_change, title_defense, title_vacated, title_commissioned, left_town, returned, deal, visitor, tv_offer, tv_episode, tv_review, tv_renewal, tv_answer, tv_cancelled, tv_bid_counter, tv_bid_answer, tv_bid_choice, tv_bid_market, move_change, move_town |
| LedgerAccount | gate, concessions, payoff, rent, travel, production, retainer, guarantee, attraction_fee, staff_booker, staff_announcer, promotion, event_budget, overhead, refusal_payoff, make_it_right, tv_production, tv_rights |
| Audience | public, office, involved |
| Role | owner, booker, announcer |
| Basis | observed, announced, reported, records |
| FactClaim | retirement, departure, prospect_available, prospect_gone, show_cancelled, price_change, event_budget, release, hire, turn, refusal, recovery, suspension, suspension_end, cards_locked, show, segment, match_result, finish_deviation, injured_in_match, injury_report, substitution, match_dropped, roster_shortage, night_books, week_books, year_books, fold, program_start, blowoff, program_end, outside_account, recovery_deferred, booker_finding, locker_room_reaction, case_closed, title_change, title_defense, title_vacated, title_commissioned, left_town, returned, deal, jumped, visitor, move_change, move_town, allowance_refund |
| ChannelId | sports_page, office_memo, phone_call, telegram |
| PremiseKind | size, lastWord, oldGuard |
| PremiseFit | strong, fair, weak |
| PremiseVerdict | route, stall, neither |
| RefusalResponse | change_finish, pay, threaten, call_bluff |
| MoveKind | hold, throw, strike, aerial |
| Weekday | Mon, Tue, Wed, Thu, Fri, Sat |
| OwnerArchetype | old_schooler, money_man, showman, expansionist |
| Division | men, women |
| WrestlerStatus | prospect, active, suspended, away, retired, released, departed, unsigned |
| FinishType | clean, dirty, dq, draw |
| StipulationKind | falls, nodq, cage, llt |
| FallScore | 2-1, 2-0, 1-1 |
| CardKind | loop, big, tentpole |
| FeudEndReason | blowoff, dropped, lapsed, faded, left |
| Decision | owner, cards, refusal, recovery, renewal, broadcast |

## Index candidates

Reuse existing unique indexes. Include supporting foreign-key indexes where query plans justify them. The proposed access paths are subject to profiling.

| Table | In order | Purpose |
|---|---|---|
| records | effective_id, family, batch_id | Chronological detail and rebuild |
| events | incident_id, id | Incident trail |
| events | show_id, event_kind, id | Show file |
| event_roles | subject_id, event_id | Person or promotion timeline |
| links | target_id, relation, source_id | Backward cause lookup |
| effects | target_id, measure_id, id | Attribute history |
| occurrences | slot_id, show_id | Touring booking history |
| performers | person_id, side_id | Career appearances |
| program_members | subject_id, program_id | Find past feuds |
| program_beats | town_id, program_id, sequence_no | Local history |
| reigns | title_id, reign_no | Lineage, already unique |
| deliveries | recipient_id, claim_id, id | Receipt evidence |
| beliefs | observer_id, about_id, id | Belief history |
| restrictions | person_id, incident_id | Availability |
| postings | week_book_id, account_id, show_id | Cash reconciliation |
| postings | incident_id, cause_id | Incident cost |
| estimates | observer_id, target_id, measure_id | Scouting history |
| session_revisions | session_id, revision | Resume, already unique |
| appearances | view_id, person_id, season | Career totals |

The physical page layout, compression, SQLite adapter and tuning remain open. The schema does not grant permission to build or migrate a save.

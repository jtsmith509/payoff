# 1 · The permanent record

**Review question** — What must Payoff remember before the evidence disappears?

A completed week has one immutable manifest, a list that identifies what was accepted and which prior evidence it used. The manifest includes every participating promotion. A real exchange can exist before a week is accepted. A report, payment, correction or reply can arrive weeks later. Each has its own time and source. No original week needs to be reopened.

## 1.1 What the archive owns

| Source | Durable unit | Writer and timing | What it establishes |
|---|---|---|---|
| Control | A versioned operation, manifest, rule bundle, identity of the world and path, coverage and receipt | Career adapter on opening, working save, acceptance, correction, import, restore or upgrade | Which branch, versions, evidence and state were accepted together |
| Journal | Issued offers, displays, actual responses and dispositions, including real superseded exchanges | Game page and decision hooks at issue, input, withdrawal, acceptance or closure | Exactly what was offered or received, the chooser, method and versions used |
| Trace | One dated source item with its original typed body and evidence links | The producer that knows the fact, captured during the action and made official at acceptance | The simulated fact, its actors, causes, observed effects and reported versions |
| State | An exact checkpoint and verified ordered changes, plus the current working revision | Engine and page at a committed boundary | The inputs to continuing play, including outstanding cross-week obligations |
| Profile | Separate launch authority, device records and award deliveries | Profile store after a qualifying world transaction | Whether this profile can claim the achievement and whether it already did |

**One fact, one owner.** A posting owns the cash movement. An original newspaper owns what it printed, even if inaccurate. The state owns the balance from which play resumes. Acceptance checks that the underlying cash movement reconciles. A table summing postings can be thrown away. A verbatim newspaper cannot. A player answer lives in the journal. Its use in the accepted week is a reference plus evidence of that use. When state must contain a copy of a historical value for simulation, the state has no authority to revise the original.

The distinction is logical. One week can span many physical rows. Do not require a single giant document, duplicate a full raw event in every child, or make the 224 earlier logical types mandatory writes. A source item can be an addressable member of a group. Every durable reference resolves by stable key and a versioned path within its parent. It must survive a change of local row IDs.

### The minimum retained evidence

The following eight source categories define the required contents of the trace. The field guide expands the vocabulary. A value already held in a committed journal item, dated prior fact or exact boundary can be referred to by pinned key and version. If a value can change twice between boundaries, an endpoint alone is insufficient.

| Category | Record when | Indispensable contents, where applicable |
|---|---|---|
| Identity | Generation, introduction and each change | Permanent subject key and kind, source namespace and aliases, profiles, name and role history, employment, affiliation, location, terms, opening incumbencies, date precision and controller. Preserve actual initial values at the opening boundary. |
| Booking | Proposal used, declaration, approval, advertisement, lock, change and nightly use | Stable card and booking keys, ordered versions and editor, terms and sides, bill as advertised, engagements using each lock, intended items, occurrence, searches, substitutions, withdrawals, cancellations and actual order. Earlier issued versions may be journal references. |
| Event | Every accepted emission or separately modeled resolution | Original producer kind, original sequence and alias, scoped time, native field names, values and presence, subjects with roles and original order, complete result and original payload, including private fields. Retain structured phases, choices, moves, angles and other details wherever simulated. |
| Consequence | Action, gate, judgment, change or reversal | Deciding answer or policy, precise targets, case, relevant rule, consciously modeled factors, actual thresholds, probabilities and draws when available, before and after values with units, blocked alternatives actually evaluated, remaining restrictions and explicit reasons. Include changes that cancel before week end. |
| Information | Statement, issue, release, routing, arrival, observation or modeled belief | Source, audience, author, attributed account, exact permitted contents, names at the time, recipient, channel, scheduled and actual moments, evidence considered, corrections, belief and confidence when computed. Preserve the private truth separately from the account. |
| Money | Assessment, waiver, posting or explicit obligation change | Exact cause, promotion, account and period, payee if any, source rule and inputs, actual signed amount, currency, ledger order, charge and case links, reversals and distinct noncash balances. |
| Publication | Forecast, document, plan, award decision, report or season close | Issued values, units, scope, horizon, audience, original rendered content and data needed to read it, template and asset identity, matched actuals, printed metrics, judgments and score components. Archive before existing report compaction. |
| Correction | Authorized discovery, replacement, retraction or legacy admission | Target and source evidence, effective time, recorded time, basis, authorizing actor or rule, replacement or withdrawal, scope and reason. A state-changing correction also needs a prospective compensating action. |

**Trace contract.** Each `evidence_items` member has a stable item key, containing batch, effective moment, source stream and local source token, category, kind, format version, scope, protection policy and an immutable typed body. Its ordered `evidence_links` identify the actor, target, cause, response, prerequisite, disclosure or prior fact. A typed reference in the body is itself that link. An extracted edge is a projection of it. Store an additional edge only for a distinct relationship. Required rules and units belong to the producing version. Unrecognized fields survive in the original restricted body. Unknown native kinds or ambiguous essential fields fail validation before official acceptance.

The retained body is the actual source value with its exact representation. A future decoder can expose more typed fields without rerunning the game. Each body declares its format, version, field meanings, units, optionality, stable member keys, and allowed references through the pinned contract. Preserve old definitions and compatible readers with the product. Include definitions and compatibility requirements in exports. Never load executable decoders from an imported file. Lossless preservation of an unreadable legacy body does not prove that its contents were understood.

### Where the actual fields live

The words “typed body” mean a named, versioned set of fields. For each retained value there are three possible origins. It is present in the original payload, it is a newly recorded field or link, or it is a reference to an existing immutable value. A writer must declare which one. An essential value cannot be left for a future query to infer. A different storage format may reorganize these values without changing their meaning.

| Source kind | Original values or direct additions | Required references |
|---|---|---|
| Booking version | Booking key, positional alias, revision, stage, running order, exact applicable match or segment terms, membership and billing as of issue | Host, card, prior version if edited, responsible actor, source offer or action, engagements covered when locked |
| Nightly resolution | Show key, booking key, applicable version, resolution status, actual order where performed, actual participants and full result if performed | Actual show, lock, occurrence, preceding change or continuing removal if relevant. A continuing omission may instead be derived from an explicit range in the removal item. |
| Consumed decision | Opportunity, final authorized method, controller, rule and validation result, material trusted inputs, mapping of each evidence position to its final source | One issued version, one submission, final prior or candidate evidence, and any privileged rule. Display, answer and policy terms remain at their own journal addresses. |
| Restriction | Individual key, worker, scope, kind, actual start, nominal end or condition, initial combined eligibility, later end or change recorded separately | Imposing action or imported baseline. Any ending identifies exactly which restrictions end and which still block. |
| Ledger line | Source sequence, account, signed cents, currency, party when present, period, day, town and show as applicable | Promotion, calculation or assessment, plus prior posting if reversing. The assessment identifies the case and authorizing action when relevant. |
| Knowledge or disclosure | Claim key, origin, audience, author, channel, available moment, original permitted content, scheduled time and status where applicable | Recipient and actual receipt for arrival, dated observation for a witness, inputs and conclusion for a modeled judgment. These are separate items when they happen at different times. |

For the remaining item kinds the field guide specifies the corresponding value families. Preserve the native source payload losslessly and require a declared source for every supplemental historical field. The later physical design must demonstrate these mappings against all actual producer variants. Until then, event-name coverage alone cannot authorize freezing the schema.

### What never becomes an official result

Discard free-running previews, unshown alternate futures, speculative AI search trees, keystrokes, unused random draws and mechanical intermediate arithmetic. Keep what was actually modeled about an accepted action, including its reasons, and every real interaction even if later withdrawn. Preserve an actual proposed option the player saw even when rejected. A real finding generated inside an abandoned simulation can remain an excerpt of what was presented. It cannot acquire the status of an official world event merely because it was seen.

## 1.2 Identities, scope and sequence

- **One world, one live path per file.** Two fresh games with the same seed have different world keys. A copied prefix retains all original fact keys and ancestors. New keys are disjoint across divergent paths. A branch key qualifies writes and retry requests. One world week has at most one native settlement, with a book per simulated promotion. Part 2 defines forks.
- **Subjects.** People, teams, offices, promotions, towns, venues, titles and outlets have stable world identities. Roles, team membership, titles held, employment, names and offices are dated facts. A rename, move or return never creates another person. Distinguish an outside office that makes a call from an entire simulated promotion. An unsimulated schedule has unmodeled coverage.
- **Time.** Keep effective week, phase, day where known, and an ordinal for causal order even within a day. Keep recording order by batch and item. Keep business dates such as due week separate from actual fulfillment dates. A projected occurrence known ahead of time is a plan. A source alias or storage timestamp never determines causation. Use the calendar version of the fact.
- **References.** Before acceptance an engine token is scoped to one candidate attempt. It can refer to another token there or a verified earlier source. At acceptance bind once to a durable typed key, including local member identity where needed. Keep source sequences such as `E1291` as aliases. Engine counters can repeat on rejected replays. For a new stream or reset declare the scope and epoch. An ambiguous native reference cannot be repaired by matching names or neighboring numbers.
- **Causation.** Require the actual upstream action at every consequential producer. Distinguish caused, enabled, blocked, authorized, answered, reversed and associated. Only causal relations must be acyclic. Give an action its decision time even when a summary event comes later. A calculated result needs the original rule revision and explicit inputs. A story inferred from sequence is never a direct cause.

## 1.3 Decisions that survive replays

`stepWeek` starts again from the same opening World on each answer. A game session covers the world week, even when several controllers participate. An attempt is one execution inside that session. A working session can span many attempts and many durable revisions. The simulation stays pure. The adapter allocates durable keys and writes evidence outside the tick. Recording must consume no extra simulation draws.

| Unit | Identity and lifetime | Authority |
|---|---|---|
| Opportunity | Session, promotion, actor and role tenure, kind, logical subject, business turn and stable key | Revisiting a pending choice keeps it. A new counteroffer is another turn, even with identical wording. |
| Offer version | Opportunity plus a monotonic version, effective moment and rule bundle | Freeze permitted terms, options, constraints, alternatives, recommendation seen, names, evidence and deadline. Preserve the actual version shown. |
| Presentation | Offer version, recipient, revision and ordinal | Issue, display acknowledgment and explicit reply are distinct. A prompt number is presentation order. Never infer that a display was believed. |
| Submission | Stable submission key, version, attempt, chooser, method and response | Preserve each submitted response once, including explicit nulls, unchanged selections, rejections and component-level attribution. |
| Use | Accepted opportunity, offer version, submission and the resolved final supporting references | Exactly one consumed submission for each executed opportunity. Official choices and typed option rows derive from those references. |
| Closure | Session plus the batch settling, withdrawing or replacing it | Close every remaining offer version and response. An unanswered offer may close without a submission. A closed session cannot receive another revision. |

Record policy author, in-world actor, actual controller and input method separately. Distinguish manual selection, explicit acceptance of advice, delegation, unattended policy, real timeout and unknown legacy method. A matching value proves none of these. Play Ahead and autonomous runs use system-controlled sessions, each with its own accepted week. A system decision can issue and settle in the same transaction if it was never pending for a human. No fictional display is required.

**Choosing what to revalidate.** Maintain two scopes. The visible offer fingerprint covers material authorized terms, identities, order where relevant, availability, presented recommendation and evidence, defaults, costs, options and applicable rules. The trusted validation fingerprint also covers hidden rule inputs and policy evidence. Preserve canonical values as well as fingerprints. Exclude unrelated changes, host timestamps, cosmetic formatting and temporary identifiers. Preserve the original rendered copy separately.

1. Recompute both scopes at every use. Compare semantic content, including the difference between absent, null, zero and false. Bind each preliminary excerpt by origin, round, permitted content, scope and available time to exactly one final source. For a human response the comparison concerns what was available to that person.
2. If a legal human choice has unchanged terms, authorized evidence and advice, keep it after a private-only change. Revalidate the private references internally. Never expose the hidden difference via a new prompt, status or counter. Policy decisions are re-evaluated against their authorized inputs. If a required hidden link still cannot resolve, apply the essential-failure rule in Part 2 without exposing the secret.
3. If material visible terms or legal eligibility changed, supersede the old version and request confirmation. Recheck dependent choices in order. Keep independent answers, including answers whose upstream edits left their actual dependencies unchanged. A vanished opportunity closes without effect. A reverted superseded choice gets a fresh version. Never silently replace a stale human answer with the office's preference.
4. Reaching a candidate result does not authorize settlement. Wait for any plan veto, the final consent or valid delegated authority and the checks in Part 2. A pause keeps the working draft only.

**Changed finding test.** A fresh booker finding can be presented before settlement. In the current tick, findings are drawn inside the loop over due cases. Give the first case a firing, which can consume information draws for the dressing room, and a later verifying case a pending finding. Compare with keeping the first worker. Require a fresh answer when the later authorized evidence or terms actually changed. If they did not change, preserve the answer. Keep both issued excerpts with their own versions. This is a proposed adversarial case.

**What survives a discarded attempt.** Keep the exact permitted display, its recipient and its withdrawn status in the restricted session journal. During editing, the original controller can inspect that controller's own prior versions for the current session, clearly marked superseded. On closure exclude those discarded excerpts from all ordinary in-game history, inboxes, successor files, beliefs, advice, search, counts and future policies. Only a trusted diagnostic reader may inspect that audit trail subsequently. A real exchange or private observation established independently in the accepted world has its own source and normal permission rules. Nothing can erase the actual player's memory. This rule governs what the simulation treats as known.

### Six decision formats in the reference game

| Kind | Opportunity and required terms |
|---|---|
| Owner | Agenda and responsible controller. Prior, offered and chosen road admission even if unchanged. Saturday keep, reset or set and attribution. Cash and budget components, ordered hires, releases, turns, raises, move switches, title commission, visitor asks and dates, TV offer, counter, selection and market date. |
| Cards | Weekly set with stable individual bookings. Booker proposal, alternatives actually shown, faults, submitted revisions, lock, billed people by side, winner, finish, title, stipulation, time, resources, moves and segment placement. Preserve the identity of the editor of each changed part where known. |
| Refusal | Booking key and refuser. Both parties, intended winner and finish, stakes, card, title, applicable stipulation, displayed reliability, exact expected gate, payoff cost, enabled responses and advice. Capture actual response separately from resulting compliance or a later broken finish. |
| Recovery | Case and phase. Calls, findings, affected people, legal actions, prior commitments and cost terms. Record deferral for investigation, angle, suspension length, restitution and release. An investigation request imposes no discipline by itself. |
| Renewal | Expiring deal and negotiation round. Worker, terms, ask, prior commitments, title implications, perceived loyalty, permitted counters, guarantee and points, accept, counter or let go, and actual response to that offer. |
| Broadcast | Station terms, date, capacity, eligible people and locked loop card. First and second bout selections, interview and explicit omissions. Keep the actual broadcast separate from the pick. |

An editable choice preserves the actual constraints, ranges and combinations submitted. Do not generate every possible fantasy card. Keep the versioned source material for all issued alternatives. A normalized lookup table for every abandoned edit is optional.

## 1.4 What the producers must supply

**The source changes are substantive.** The game at the reference revision lacks several required identities and causal links. The following are design requirements for future writers. A stored version must declare which requirements it satisfies.

| Lifetime | Producer responsibility | How it survives |
|---|---|---|
| During a tick | Pass refusal → called bluff → finish decision, recovery → assessment → posting, injury → unavailability → search → effect, plus each program departure, title action and allowance movement with its real trigger. | Use local references within the candidate. Seal the accepted links. Discard speculative executions. |
| Between replays | Keep stable booking tokens, submitted versions, displayed alternatives, role, method, evidence, candidate-local excerpt and plan approval. | Bind the durable journal to its opening seal. The next replay can validate every consumed answer. |
| Between weeks | Keep pending case and cause identities, active individual restrictions, contracts, unpaid commitments where modeled, undelivered information and all other future inputs. | Retain keys and outstanding terms in the exact save boundary, reconcile them to history. Purely historical details need no second live copy. |
| Across releases | Keep the effective game and disclosure rules, constants, scenario and tuning, storage and record formats, runtime, source definitions and identity mappings. | Pin them to the operation that used them. State shape changes require explicit versioning and a verified conversion. |

**Stable booking.** Assign a booking key on first creation. Carry it explicitly through reordering, edited terms and a changed opponent within an existing booking. Split the version when terms change. Deletion followed by creation gets a new key, even with the same wrestlers. If a regenerated bill cannot prove continuity, close the former booking and mark a replacement with a fresh key. Do not guess continuity by pair. The existing positional code is still used where the current engine needs it, including signature-move draws. A new archival key must never change a random input by accident. The durable nightly key is (show key, booking key). An incident has its own key and points to that occurrence.

**From a refusal to a sanction.** Carry the actual refusal into the called-bluff gate, including failed payment or threat when that opens the gate. Calling the bluff enables a decision. Only modeled numerical inputs explain a change in probability. Link each relevant decision to the deviation and intended booking. Preserve forecasts, the result, victim, offenders, actual accounts and privately known motives. The recovery answer authorizes the sanction before the recovery summary appears. Give each sanction its own term, nominal expiry, actual end or later amendment, worker and scope. The later return date governs combined unavailability where the current rule says so. One end event can close multiple restrictions. An earlier expiry can leave a worker ineligible. Removal, eligibility and a subsequent appearance are separate facts. A legacy combined counter remains a single explicitly incomplete baseline.

**The complete tour.** Each locked bill states exactly which engagements it covers. For every applicable item and date require a performed result, an explicit absence, a prior removal still in force, a cancellation or a documented superseding version. Preserve which items were advertised. After a search fails, store the worker, trigger, search outcome, removal and effective scope. A later omission refers to that removal. When a substitute continues, cite the originating search, that night's eligibility check and the performer actually used. A changed selection requires a new search. A provisional replacement for one side is discarded if the bout cannot be filled. It earns no credit.

**Economics.** Keep the exact currency and unit. Cash is signed integer cents. Estimates preserve the exact finite engine number in the stated unit, including fractional cents. Preserve the underlying calculation inputs and rules when modeled, and the distinct value as printed. Never round a decision input merely to store it.

| Baseline cash accounts | Required origin |
|---|---|
| `gate`, `concessions`, `payoff`, `rent`, `travel`, `production`, `attraction_fee` | Show, calculation, relevant terms and payee where applicable |
| `retainer`, `guarantee`, `staff_booker`, `staff_announcer` | Scheduled payroll, period, worker or staff identity and applicable rule or deal |
| `promotion`, `overhead` | Scheduled operating calculation, promotion, rule, inputs and period. Do not invent a recipient. |
| `event_budget` | Chosen commitment or adjustment, including distinct payment and refund |
| `refusal_payoff`, `make_it_right` | Specific answer, response or remedy, assessment key and relevant incident through any delayed queue |
| `tv_production`, `tv_rights` | Active terms and producing broadcast or applicable period |

For each posting there is exactly one direct origin. It points to an assessment when one exists, otherwise to the actual action or calculation. A charge carries the originating cause. Any repeated cause, case or account in a query must agree with that path. Never match by date, town, account or amount alone. Reconcile opening cash plus all signed postings to closing cash for each promotion. Reconcile noncash allowances separately. Totals are checks. They cannot cause their own constituent entries.

A paid assessment has one corresponding original posting. A waived one has none. A split bill has distinct assessed items under a common obligation. A legitimate deferral needs a due term and obligation, followed by an explicit payment, waiver, extension or breach when modeled. Do not fabricate unpaid debt for the present game. A reversal appends a compensating posting referencing the original. An unresolved due-now obligation cannot silently disappear.

**Meaningful changes.** Save explicit reasons, measured factors, affected subjects and ordered effects at the moment of change, including short-lived changes that undo one another. A technical state difference can establish an ending value, never a presumed motive. Preserve real beliefs used in judgments and explicitly modeled individual reactions, even where the current report gives only a combined count. A numeric estimate can be read from the boundary if that is exactly the estimate used. Preserve ephemeral intermediate estimates separately. Do not infer the player's beliefs.

## 1.5 Completeness rule

Each producer supplies an ordered inventory of the source keys and exact content it produced, including an explicit empty set for applicable families with no activity. Independent checks reconcile the source with the admitted items and declared transformations, coverage, expected opportunities, locked schedules, cash, restrictions, notices and pending work. A single writer's count of what it happened to output cannot prove it captured everything.

The essential evidence includes all actual modeled actions, identities, causal and decision inputs, results, claims and deliveries, monetary entries, meaningful changes, relevant state and version information listed above. Every applicable field is required unless its source contract gives a condition or explicitly classifies a nonessential annotation. Missing information from a legacy import and a fault in a new producer have different rules. See Part 2. The source index after Part 3 covers all 61 event kinds. Decisions, documents, scheduled costs, belief changes and continuity across nights also require independent checks because many have no corresponding event.

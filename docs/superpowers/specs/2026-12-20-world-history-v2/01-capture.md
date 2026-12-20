# 1. What the engine and game must capture

**Payoff world history · Revision 2 · Design for review · 20 December 2026**

Evidence baseline is Version 247, engine 0.69.0, commit `471fe82`. This proposal changes no game behavior. Part 2 defines the historical record. Part 3 defines acceptance, recovery and performance. The three parts share one world and one atomic boundary.

**The question for this part** — Can the system that knows a fact describe it at the moment it happens? No database can reliably identify which of two identical charges settled a particular case once the engine has discarded the link.

## What crosses the boundary

| Producer | What it knows now | What a new native recording must also supply |
|---|---|---|
| World generation, career opening and handover | People, offices, traits, calendar, rules, scenario and current terms | Permanent identity map, opening balance and incumbencies, basis of prehistory, controller changes and actual coverage per territory. An opening fact can have no previous cause. |
| Simulation in `packages/engine/src/sim/tick.ts` | Events, facts, cash ledger and next World | Ordered local references, action owners, promotion, relevant card and occurrence, direct sources, private rule inputs and meaningful effects. No storage calls, wall time, generated global keys or extra random draws in the engine. |
| Decision hooks in `play/session.ts` and `sim/hooks.ts` | Situation, policy proposal, response and outcome | Stable opportunity token, terms used to validate it, explicit chooser and method, sources considered, and the terms consumed. Instrument the policy path as well as the human path. |
| Disclosure, channels and page | Filtered facts, inbox, rendered cards, choices and reports | Actual audience, wording, names at the time, release and arrival times, evidence shown or used, manual edits, delegation and confirmation. Capture the final report before compaction. |
| Save adapter | Working session, accepted result, launch rights and previous save | Bind local references, reconcile independent counts and state, assign durable keys and return a receipt only after the durable write. |

An attempt starts from one immutable accepted state, rules and control configuration. A result contains the next exact state plus a versioned bundle of typed facts. Within a bundle each fact has a local token, producer, kind and format version, simulated moment, world or promotion scope, subjects with roles, optional source alias, qualified links, payload and visibility classification. A reference is either to a prior durable key in the same ancestry or to a named token in this attempt. Forward references can be resolved at validation. Missing or ambiguous native references block acceptance. Keep the prior good save and explain the failure.

A new producer version must declare each field as required, conditional with a predicate, deliberately unmodeled, or derived by a named versioned rule with explicit inputs. Record actual choices, thresholds, material factors, evaluated probabilities, realized draws where available and resulting deltas for modeled decisions. Do not invent motives or reconstruct a random draw. Changing a recording format needs an identifiable record version. Changes to accepted answers or simulation behavior need an engine version and compatibility review.

## One real decision, many runs of the week

`stepWeek` can recompute the entire week after each answer. Reaching `done` still leaves the plan check and user acceptance. A succession of replays is one working session until it is withdrawn or settled.

1. **Identify the opportunity.** Assign a persistent key within the session anchored to world, base seal, week, promotion, acting role and person, kind, logical subject and business turn. Carry it across replays. A session covers all participating promotions for one world week, with control recorded per decision. Use the owner agenda, card set, original slot and refuser, case and recovery phase, expiring contract, or broadcast date and deal as appropriate. A fresh negotiation turn gets a new key even if the terms repeat. Card edits preserve original slot identity only for a continuing item. A deleted and recreated slot gets a fresh key. The current engine string is an adapter alias. Display position orders appearances only.
2. **Version the offer.** Canonically encode the relevant dependencies with a schema version. Include applicable rules, legal choices, bounds and defaults, items and their order when meaningful, recommendation, material evidence with availability, identities, money, prior accepted inputs read by the rule and all stakes. Distinguish absent, null, false and zero. Exclude temporary IDs, timestamps, unrelated edits and formatting. Preserve exact rendered content separately. Record the canonical input and its digest. Compare content on a digest match. Keep private validation inputs in trusted storage.
3. **Preserve actual contact.** Journal a real offer at issue and its filtered evidence, revisions, answers, validation failures, withdrawals and supersessions. Distinguish issuance, an acknowledged display and an explicit answer. No inference that the player read or believed a display. Save a revision before acknowledging it. A crash between issue and display permits resuming the same pending offer. A speculative tick, unused proposal search or abandoned future produces no official event. The journal can say what the player saw even when the future changed.
4. **Recheck every use.** For each consumed answer recompute the opportunity, context and legal terms at the hook before applying it. A changed material dependency for the chooser supersedes the old version and invalidates dependent answers transitively. An unrelated edit preserves still-valid answers. Reverting terms after supersession issues a fresh version. A missing, illegal, withdrawn or ambiguous answer stops for confirmation or a fresh authorized policy choice. Disappearing opportunities cannot settle. Never quietly apply a fallback to a player's invalidated response.
5. **Resolve evidence.** A candidate finding has an attempt token, a semantic origin such as investigator + case + investigation round, a content digest, a disclosure scope and a moment. Freeze the permitted excerpt with the presentation. At acceptance require exactly one match on origin, permitted excerpt, disclosure scope and availability in the final attempt for each relied-on candidate fact. Bind that token to a durable key. Zero or multiple matches reopen the decision. An abandoned excerpt stays in the journal only. Sequence numbers like `E1291` can identify different people across attempts.
6. **Accept once.** After validation, any `planStops` pause and final consent, publish only the consumed choices, actual alternatives, their resolved sources and the final bundle together under Part 3. The official decision points back to its journal version. A paused week keeps its working revision. Play Ahead settles each accepted week independently. Pre-takeover and autonomous simulation use a system session and a policy trace, with no fabricated human prompt.

**Proposed privacy rule for revalidation.** Keep two distinct fingerprints. `offer_versions.context_hash` describes what this chooser may act on, including visible stakes, options, material terms and disclosed evidence. `validation_hash` covers the trusted rule inputs. Recompute both. A private-only change, such as willingness moving within the same displayed band, triggers trusted re-evaluation. If eligibility, authorized content, terms and recommendation remain identical, a human answer remains valid. Save the final trusted inputs with the accepted decision. Never reveal a hidden-only change by re-prompting, adding a visible version or giving a diagnostic hint. A real change to a disclosed choice requires a fresh offer. Policy choices are re-evaluated with all inputs authorized to that policy. An unexplained difference under identical deterministic inputs is a recording fault and blocks sealing. For provisional human evidence compare the authorized excerpt. Independently validate the underlying causal references in the final bundle.

The input method comes from the action at the time. Record a manual edit, explicit acceptance of a recommendation, delegated control, automatic policy or an actual timeout independently from the in-world decision maker and policy author. Equality with the proposal proves none of these. For mixed owner decisions retain the source of each edited line. If older evidence cannot say, record `unknown`.

## What makes an answer materially different

| Kind | Dependencies and terms that must survive |
|---|---|
| Owner | Pricing authority, previous and chosen road price even when unchanged, Saturday keep/reset/set and attribution, available funds, eligible roster and ordered releases, hires, turns, raises and move changes. Budget commitment and signed adjustments, title name/division/crowning, visitor requests and dates, television choice, counter term, accepted bid and market date. |
| Cards | Original proposal, actual permitted alternatives and constraints, legality or fault, billed participants by side, running order, planned finish, winner, stipulation, title, time, resources, move calls and promo placement. Preserve successive submitted versions and the final lock separately. |
| Refusal | Slot revision, both opponents, intended loser, winner, finish, stakes, title and stipulation, reliability shown, expected gate, cost and the enabled responses `change_finish`, `pay`, `threaten` and `call_bluff`. Record the response separately from the outcome. |
| Recovery | Incident, phase, eligible actions, new calls and findings, previous commitments, cost terms and deadline. Record verify, angle, suspension, restitution and release separately. A verification deferral carries no executed discipline from ignored fields. |
| Renewal | Expiring terms, worker, title status, ask, perceived loyalty, earlier commitments and counter limits. Capture accept, counter with guarantee and points, or let go. Preserve the worker's subsequent decision. |
| Broadcast | Current station terms, capacity and eligibility on the locked loop card, first and optional second bout, interviewee and explicit empty selections. Preserve what actually aired separately. |

Capture the options that were offered, including disabled options and reasons when shown. A range or rule-constrained editor records its legal domain and submitted combinations. Do not enumerate every hypothetical card. Capture booker and policy choices that never prompt the player, including a failed search for a substitute. Keep the response, proposed terms and realized effect separately queryable.

### Regression example from the existing engine

On seed 19688 in Promotion Mode, the first Saturday match of week 21 has Shadow (`C0034`) losing to Stan Fenton (`C0015`). Swapping the two opening winners and changing the opener to a dirty finish gives Jake Zane (`C0031`) the win in the booking. The stakes fall from 1 to 0.6. Both versions are legal.

| Candidate | Existing engine in memory | Required result under this proposal |
|---|---|---|
| Original clean bill, choose pay | Completed with 55,775 cents | Payment belongs only to this accepted version if settled |
| Altered dirty bill, earlier pay answer retained | Completed with the same amount without asking again | Stop and re-offer before spending anything |
| Altered bill, answer cleared | Stopped at the refusal | Stop and re-offer once |
| Re-run without a material edit | Same opportunity | Reuse validated answer. Issue no duplicate historical effect |

The adapter key remains `refusal:C21-B-1:C0034`. The web edit and approval paths were read at `packages/web/src/main.ts` lines 11487, 11685 and 12297. The browser interaction was not exercised. These candidates are separate from the call-the-bluff career in Part 2. Refusals precede the nightly loop (`tick.ts` lines 929 and 1133). A fresh booker finding before a recovery is the real same-week provisional evidence case (`tick.ts` around 454).

## Producer obligations for causal links

| Where to capture | Required evidence and meaning |
|---|---|
| Refusal check, response and finish resolution | Carry the exact booking, check and answer into the response. Carry the refusal token through `calledBluffs` into the finish gate, even after unsuccessful payment or threat. Record the actual occurrence, performer, decision, probability when computed and outcome. The earlier response **enabled** the decision. Only a modeled numerical input can explain a probability change. |
| Blown finish and investigation | Connect intended version, actual result, affected people, deviation, opened case, call, investigation round, claim, answer and disposition. Keep private reliability and grudge distinct from the account given. Capture each case step and reason at its source. |
| Recovery queue and cash | Pass action, case and charge tokens through the delayed cost queue to the ledger. Refusal payoff and restitution are separate accounts. Capture a waiver or zero-cost remedy even when there is no movement of cash. Never pair by date, order, value or town. |
| Every other cash movement | Record the originating sale or show calculation, deal, staff obligation, operating charge, budget change or TV terms and settlement period. Use a distinct assessed charge when no prior event exists. The weekly book reconciles the ledger and is not its own cause. Record a real split only if supplied. |
| Discipline, departures and return | Capture imposing action, worker, restriction identity, duration, individual scheduled expiry and resulting combined availability at each change. Emit the actual ended restriction IDs, any independent remaining blockers and the effective availability change, including returns from travel. |
| Injury, substitution and scratch | Link injury to its bout, resulting unavailability to the injury, search to unavailable worker and scheduled occurrence, and substitution or cancellation to the actual search result. Distinguish no legal replacement from a strategic drop. |
| Other consequential updates | Carry the specific cause of each obligation action, program departure, allowance charge or refund, changed bill, case step, title transfer and meaningful effect. A scheduled process may be its own named initiating action with rule, inputs and period. Avoid invented placeholder events. |

`SimEvent` and `LedgerEntry` in `sim/events.ts` currently lack general cause fields. In `tick.ts` see the return paths around 278–285, discipline and restitution around 514–535 and 1776, the bluff around 977 and 1301, and substitution around 2101–2138. These are **new evidence requirements**. Missing historical links have the import rules of Part 2.

## Source coverage

Each of the following baseline event kinds retains its event identity, source order, roles, effective time and complete typed payload or versioned residual fields in a protected source envelope. The destinations below are conditional on what happened. A downstream payment, delivery or change has its own producer. Additional columns in Part 2 require new capture where the current code is silent. No type count establishes field completeness.

| Engine event | Related historical families |
|---|---|
| `week_start` | `weeks`, `moments` |
| `retirement` | `talent_changes`, `position_ends` |
| `allowance_refund` | `allowance_entries` |
| `departure` | `talent_changes`, `position_ends` |
| `arrival` | `talent_changes`, `people`, `positions` |
| `unsigned_expiry` | `talent_changes`, `position_ends` |
| `show_cancelled` | `shows`, `show_exceptions` |
| `price_change` | `prices` |
| `event_budget` | `budgets` |
| `release` | `talent_changes`, `position_ends` |
| `hire` | `talent_changes`, `positions`, `allowance_entries` |
| `turn` | `talent_changes`, `person_profiles` |
| `refusal_check` | `refusal_checks`, `private_checks` |
| `refusal` | `refusals`, `cases`, `answers` |
| `double_cross_decision` | `finish_decisions`, `private_finishes` |
| `recovery` | `recoveries`, `case_steps`, `postings`, `charges` |
| `suspension` | `restrictions`, `availability_changes` |
| `suspension_end` | `clearances`, `availability_changes` |
| `cards_locked` | `card_versions`, `slot_versions` |
| `show` | `shows`, `attendance` |
| `match_result` | `matches`, `match_sides`, `performers`, `match_phases`, `phase_choices`, `move_attempts` |
| `injury` | `injuries`, `cases`, `restrictions`, `availability_changes` |
| `substitution` | `card_changes`, `occurrences`, `replacement_searches` |
| `match_dropped` | `occurrences`, `card_changes`, `replacement_searches` |
| `roster_shortage` | `show_exceptions` |
| `night_settled` | `night_books`, `postings` |
| `week_settled` | `week_books`, `postings` |
| `year_end` | `season_books`, `season_scores` |
| `fold` | `folds` |
| `program_start` | `programs`, `program_members`, `program_premises` |
| `heat` | `heat_readings`, `town_beats` |
| `blowoff` | `program_ends`, `pair_settlements` |
| `program_end` | `program_ends` |
| `segment` | `segments` |
| `promo_effect` | `promo_effects`, `promo_towns` |
| `blown_finish` | `deviations`, `cases` |
| `contact_call` | `investigations`, `claims`, `deliveries`, `private_investigations` |
| `recovery_deferred` | `case_steps`, `case_context` |
| `booker_finding` | `investigations`, `claims`, `private_investigations` |
| `locker_room_reaction` | `room_reactions` |
| `case_closed` | `case_steps` |
| `title_change` | `title_actions`, `reigns`, `holders` |
| `title_defense` | `title_actions`, `title_stakes` |
| `title_vacated` | `title_actions` |
| `title_commissioned` | `titles`, `title_actions` |
| `left_town` | `restrictions`, `availability_changes` |
| `returned` | `clearances`, `availability_changes` |
| `deal` | `contract_actions`, `contract_terms` |
| `visitor` | `visit_requests`, `visit_dates` |
| `tv_offer` | `tv_offers`, `offer_stations` |
| `tv_episode` | `broadcasts`, `broadcast_items`, `broadcast_faces` |
| `tv_review` | `tv_reviews` |
| `tv_renewal` | `tv_reviews`, `tv_terms` |
| `tv_answer` | `tv_actions`, `tv_terms` |
| `tv_cancelled` | `tv_actions` |
| `tv_bid_counter` | `tv_actions`, `tv_offers` |
| `tv_bid_answer` | `tv_actions` |
| `tv_bid_choice` | `tv_actions`, `tv_terms` |
| `tv_bid_market` | `tv_actions`, `schedule_changes` |
| `move_change` | `move_assignments` |
| `move_town` | `move_recognition` |

**Acceptance for this part.** Every producer supplies an independent list of expected keys per family and a canonical content digest before transformation. Check the final typed values and retained residual against the original bundle, in both directions. Include zero-count families. Account separately for non-event sources such as an unchanged price, inquiry received, delegation action, issued forecast, plan veto, letter, observed belief change or launch right. Fail on an unknown native kind, lost field, duplicate source key, invalid cross-promotion link or a missing required cause. Preserve undecodable older evidence as partial with its original bytes.

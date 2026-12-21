# 3 · Queries, privacy and proof

**Review question** — Can a new game rule use a decade of history safely after the original reporting tables have been discarded?

## 3.1 What a future reader receives

A query states the reader, role and tenure, controller, purpose, world and branch, promotion and subject limits, simulated cutoff, last recording batch allowed, state seal, working revision if appropriate, query definition and disclosure version. Enforce both the reader's current entitlement and the allowed historical perspective. An office lookup today may include a correction filed yesterday. A reconstruction of a decision last year cannot.

Return a permitted value or set of rows, time and scope, units, definition version, coverage and authorized supporting facts. Keep internal evidence identifiers out of ordinary output. Internally distinguish measured zero, partial, unavailable, unmodeled and access denied. Outside the trusted boundary even the difference between hidden and nonexistent can be private. Do not expose a gap count, denial reason or confidence change that reveals a secret. When existence itself is protected, the same ordinary lookup with only a secret match must produce the same visible result as one with no match. Keep wording, counts, pages, links, hints and status identical. Where missing coverage can safely be disclosed, an unavailable statistic must be distinct from a measured zero.

| Reader | Legitimate input | Must remain out of reach |
|---|---|---|
| Public or crowd | Specific releases available in that market at that time | Plans, injury reasons, backstage orders and odds absent a permitted announcement |
| Player as owner | Delivered mail, decisions and displays, permitted books and records of that office | Source honesty, true reliability, undisclosed outcomes, private policy inputs |
| Booker, worker or rival | Their own modeled participation and receipt, plus accessible releases or files | Another party's messages and any belief inferred solely from eligibility |
| Authorized policy | Its permitted view and any specifically authorized role evidence at that time | Another role's private facts, future data and privileged resolver inputs on the player's behalf |
| Resolver and recovery service | Protected facts and exact state needed for simulation or verification | No authority to publish raw inputs to a player, rankings, exports or recommendations |

**Classification.** Every source field, reference, residual, derived value, artifact and visible identifier is governed by a versioned policy. Default to restricted, including a whole new field or unknown payload. A mixed record inherits its most restrictive input. A less restricted release needs a named disclosure rule and a separately addressable permitted copy. Bind policy to the content and each use. Identical bytes with a different audience do not share an access grant. Full career files and independent backups contain secrets. The promise is privacy within the game and its shared reports. A user who inspects a local file directly can read private data.

No player query reads raw artifacts, state, private effects or resolver details. This includes probabilities, hidden character traits, quality components, heat inputs, estimate errors, pre-decay figures, motives, unrounded private forecasts and the relationship graph behind an explanation. Read only permitted output records. Apply access rules **before** joining for search, summarizing, filtering, sorting, ranking, pagination, text generation and advice. Recheck on retrieval. Isolate cached results by reader, role and tenure, controller, purpose, authority, promotion scope, world and branch, effective and recording cutoffs, state and draft, query terms, policy, rule, source and projection versions. Matching visible text alone never proves entitlement. Recheck before serving a hit. Invalidate on correction, supersession, handover or policy change. Keep hit counts, private input keys and invalidation reasons out of ordinary output.

**Filing and handover.** A successor may consult a prior official document only after filing and appointment, with an active permitted role and purpose in the same promotion. A personal phone call stays with its recipient unless another disclosure occurs. A former officeholder loses file access on departure. Preserve genuine past observations. Access never proves that the reader actually read the document. For a message sent before handover, preserve the original routing instruction. A message addressed to a person can reach that same person only when the channel still permits delivery. An office-addressed item resolves to the authorized recipient at arrival under its channel rule. Record a failed delivery rather than silently forwarding private mail. Where filing, knowledge or receipt is unmodeled, do not invent it.

### Named releases for ordinary play

Every release fixes rule version, exact permitted field paths, transformations, audience and eligibility time. Check the original disclosure and current authority before access. These are upper bounds for the first contract. Any added release needs a declared path and its own proof.

| Rule | Permits | Conditions and exclusions |
|---|---|---|
| Public result | Held date, market, publicly named sides, as-seen result, observed duration and actually issued rating, or dated public change notice | Only if observed or released by that moment. A public scratch does not authorize its search, internal trigger or alternatives. A sanction needs its own release. |
| Addressed account | Sender as represented, name at delivery, exact account, channel, attributed text and visible date | Actual receipt by the reader or explicit office filing with valid tenure. No hidden truth, stake, accuracy error or other recipients. The sender can consult their own composed account under participation rules. |
| Office decision | Permitted offer, exact payable price, permitted forecast, share and trust band under section 3.1, evidence and advice issued to that controller, submitted choice, method, permitted action and time | Only for the responsible role and valid session or later authorized file. No implicit access to private policy, excluded options, secret reasons, withdrawn observations or hidden validation hashes. |
| Office books | Actual authorized posted sums, day, payee, account and permitted business reason, and named published budget terms | Only within the office and accounting period authorized. A private assessment may support a visible sum under this explicit rule. Withhold a breakdown or cause when it would expose another protected subject. |
| Role participation | A participant’s actual plan, action or first-hand observation in the capacity and interval recorded | A booker knowing a plan does not prove a memo was delivered. A later appointment confers no retroactive personal knowledge. |
| Authorized measure | Defined measure computed only from records released to this reader and purpose | Fix denominator, units and coverage. A partial or denied item cannot leak through total counts, ranks or differences between filters. |
| Profile owner | Verified entitlements, qualifying routes, own save locator and supported recorded dates | Separate from story-world permissions. A profile lookup cannot answer private incident questions. |

**Routing across handover.** A dispatch includes addressee kind, address, sent moment, immutable claim, policy and schedule. For personal mail, the addressed person must still be eligible. For office mail, resolve the eligible role at actual arrival and record its tenure. Keep each attempt and outcome. Only the successful delivery binds the actual recipient and its permitted copy. Filing is an independent, dated release. A person who sent a letter, an office that received it, a successor who could consult it and an actor who used it produce four different assertions.

### Advice, delegated authority and action

**Player’s office.** The booker, a delegated owner policy and Play Ahead must receive the same permitted facts for the same task and difficulty. Restrict their actual inputs before they recommend, choose, label or pause. Preserve the exact underlying situation in the protected offer context. The game resolver may use private truth to resolve actual consequences. A rival’s independent policy may use additional evidence only through an explicit permission for that rival and purpose. There is no implicit permission to pass it back through advice, forecasts or proposed actions.

**One cost test.** These are versioned release rules in `field_policies` for the office offer, advice, delegated action and plan decisions. Bind them to the active controller, authorized audience, difficulty and actual offer version. Use the same released values for all of those purposes, with no hidden precision supplied to the policy.

| Release | Easy and Normal | Hard |
|---|---|---|
| `office_quote_v2` | Release the exact payable integer cents and currency. Show dollars and cents at authorization. Release a positive available gate forecast only to the nearest dollar. | Same exact payable amount. No forecast. |
| `office_share_v1` | For an available positive forecast, multiply exact nonnegative payoff cents by 100, divide by exact forecast cents and round once to the nearest whole percent. A half rounds up. | No percentage and no cost-to-gate comparison. |
| Cost branch | Compare only that permitted integer with 10. At 10 or below, Pay passes the cost test. When absent, skip the test. | Skip the test entirely, including any badge, spoken reason, default, pause or automated decision based on it. |

Use the pinned numeric semantics of the offer, including the order of operations and half-up rounding of nonnegative values. Zero or negative gate, or a version with no available gate, supplies no comparison. A required forecast missing through capture failure is an integrity issue. A zero share with a positive gate is a real comparison. Preserve percentages above 100. Do not recompute a ratio from rounded dollar labels. The released 10% intentionally includes some unrounded shares above 10%. Preserve the comparison mode, threshold, difficulty, release version, permitted inputs, output and actual explanation in the journal. Missing comparison has one permitted meaning to the policy. Keep any protected reason for absence out of the policy and its words. The permitted terms supply the same semantics for automation even if no screen is issued.

**Price consent.** The legal version at `offer_versions.terms_id` binds one exact amount in integer cents and one currency. Release the same amount to the office under `office_quote_v2`. A $255.70 offer authorizes exactly $255.70. A change to $255.74 supersedes that price even if the percentage and recommendation do not change. Issue new material terms and obtain fresh human consent for the payment or revalidate a still-effective standing delegation against the new offer. Record the new authority and method. Never transfer an old Pay reply. Require the assessment to match the authorized amount and currency and its single original debit to match with the correct sign. Preserve later reversals separately. A failed payoff can still cost the full amount.

If only the protected forecast moves and the released terms, legality, advice and permitted evidence are unchanged, preserve a valid reply and revalidate private evidence internally. A new permitted percentage or displayed forecast is a material change. The actual amount may be consulted to authorize and record the payment. The cost-to-gate test still uses only `office_share_v1`. Do not reveal the hidden forecast by deriving a different comparison. The current calculation uses the prior four weeks’ books, with a retainer fallback, and scheduled nights in `sim/tick.ts` 919–925. Pricing inputs are recorded at issue. A legacy rounded quote remains as issued. Do not reinterpret it as exact consent under this rule.

| Decision maker | Choice among the four legal responses in the reference game |
|---|---|
| Booker giving advice | If the permitted cost test passes, advise Pay. Otherwise advise Change the finish for a non-Reliable tentpole or Trouble, Call the bluff for Reliable, and Threaten for other Doubts. |
| Money Man acting for the player | Pay only when the permitted test passes. Otherwise Call the bluff, including on Hard. |
| Old-Schooler acting for the player | Call the bluff for Reliable. Threaten for Doubts or Trouble. No exact willingness score. |
| Showman or Expansionist | Keep their respective Change the finish and Call the bluff policies. |

If a later legal menu lacks a selected action, apply only an explicit legal fallback on permitted inputs. Without one, withhold the recommendation or pause automated play for a valid choice. A recommendation, a handoff and a manual selection have different evidence even when all three propose the same action.

**Precision check against the reference game.** These controlled function inputs use a regular big show, Doubts and the pinned constants. All four show $256, a $2,557 forecast and 10% under the reference Easy or Normal formatter. V4.2 shows the exact price of each proposal. The first pair has the same $255.70 price. The second pair has distinct $255.66 and $255.74 prices. All four still have the same 10% cost input on Easy and Normal. The columns for current advice and Money Man report the policy results. The page presentation is inferred from source. These are controlled inputs, separate from the Shadow trace.

| Cost in cents | Forecast in cents | Current booker | Current Money Man | V4.2 Easy and Normal, both | V4.2 Hard, booker then Money Man |
|---:|---:|---|---|---|---|
| 25,570 | 255,650 | Threaten | Call the bluff | Pay | Threaten, Call the bluff |
| 25,570 | 255,707.5 | Pay | Pay | Pay | Threaten, Call the bluff |
| 25,566 | 255,700 | Pay | Pay | Pay | Threaten, Call the bluff |
| 25,574 | 255,700 | Threaten | Call the bluff | Pay | Threaten, Call the bluff |

At an exact 10.5%, the issued percentage is 11% on Easy and Normal, so this same example yields Threaten and Call the bluff. A gate of zero yields that pair on every difficulty. Changing only the hidden forecast on Hard cannot alter the permitted response. The relevant source is `ai/advice.ts` 22–35, `ai/backstage.ts` 38–44 and `web/src/main.ts` 332, 904 and 15725–15760.

**Why the receipt matters.** In the existing test territory a controlled refusal by W08 on C23-L-6 reached Ready with the same manual answer in two otherwise identical worlds. The game’s current `ai/backstage.ts` policy uses the true score. `ai/advice.ts` uses the band for reliability. At `471fe82` the page’s `receipt` compares a response with a newly computed proposal. The current receipt label below is inferred from that source, without a browser test. These are test values, independent of Shadow’s actual rating.

| Private willingness | Band | Advice and manual answer | Current policy | Current receipt by source | V4.2 manual attribution | V4.2 delegated response |
|---:|---|---|---|---|---|---|
| 49 | Doubts | Threaten | Threaten | office | Player | Threaten |
| 51 | Doubts | Threaten | Call the bluff | yours | Player | Threaten |

The journal records a manual submission both times. A real delegation instead records the handoff and office action both times. The Ready display reads those records. Capture the exact historical receipt for an old decision, even when its original attribution was misleading. Do not use it to prove who actually acted. Where the source lacks actual authorship, return unknown. A historic misleading receipt stays in restricted evidence and cannot reintroduce the leak into a current summary.

**Adversarial check.** Hold authorized inputs and permitted releases constant, change only protected facts and compare prompts, enabled options, advice, handoff, automatic choices, receipts, badges, validation notices, ordinary exports, text, counts, available pages, order, search and plan pauses. Test cold and warm caches, old and new controllers and both sides of a correction. Require identical observable answers until a genuine permitted event or an explicitly authorized difference occurs. A rival’s hidden filing must not change the number of results. A lawful changed consequence may change a subsequent report. This is an in-game information rule. It does not promise secrecy against direct local file inspection or timing analysis.

### Repeating evidence and changing the game

In a controlled territory fixture using Node 22.23.5, seed 1950, the existing two-incident setup, neutral ties to both offenders and honesty 60, both investigations were requested. From the identical opening of week 25, the first case involved W08. The later inquiry concerned W09 in `W23-Fri/C23-L-5`. Booker accuracy was 0.75.

| Earlier decision | Available roster | Outside report on W09 | Existing later finding | Required under V4.2 |
|---|---:|---|---|---|
| Keep W08 | 14 | Unreliable | Reliable | One stable finding |
| Fire W08 | 13 | Unreliable | Unreliable | Same finding if same commission remains valid |
| Keep again | 14 | Unreliable | Reliable | Same finding |

`tick.ts` 454–458 and 546–564 share an information stream. Firing draws for each remaining wrestler. This is a reproducible change in the account. Repeating the same path gives the same outcome. Hiding superseded versions cannot remove what a player already learned.

**New rule for commissioned findings.** Today `sim/tick.ts` 445–460 uses the booker and grade when the report is due. Deferral at 487–490 schedules the later decision. V4.2 assigns the work at commission. Tell the player the booker taking the assignment will supply the assessment. Staff changes here are a design stress case.

1. Freeze the actual investigator, tenure, relevant locker-room grade, subject evidence, accuracy, rule and protected sample at accepted authorization as specified in Part 1. Keep one stable simulation identity per original incident, subject, investigator and authorized round within the seeded simulation. Construct it from stable simulation identities, independent of branch, device, attempt, render, roster order and later draws. Starting a replay of the same request cannot create a new round.
2. At the due moment check that the case is still actionable and each subject remains eligible. **The investigator leaving the office does not cancel an accepted commission.** Complete it from the frozen evidence, grade, accuracy, original investigator and sample without granting a former employee any new access. A successor, departure or later grade change cannot alter this assessment. If a subject leaves and becomes ineligible, record a canceled subject step. Continue any independently owed town response.
3. Address the report under its original routing instruction. Resolve the entitled recipient at arrival. A successor may forward an office report, with original authorship intact. A personal report cannot silently enter the office file. Preserve the assessor, sender, recipient and any later adviser separately. Cancel only under a recorded rule such as withdrawal or loss of eligibility. Missing essential commission evidence is an integrity failure. For a completed but undeliverable report record failed delivery, with no receipt, belief or use in advice. A new inquiry requires a genuine new authorization under the rules.
4. Preserve the original private sample across retries, reopening, qualifying copies and compatible updates. Do not release the result early. For the W09 example require one identical finding for every valid delivery of this commission. The new rule does not predetermine whether that finding is Reliable or Unreliable.

**Office trust release.** Keep the original grade, exact accuracy, draw, disposition and correctness private to the resolver. Use the following release for each relevant subject. `office_trust_v1` gives the entitled office the investigator’s identity and a trust band. At the time of a proposed assignment use the then-permitted band of the proposed investigator. Freeze the actual band at commission. For a delivered report, use that frozen band and attribute it to the original assessor. The source’s current employer and the messenger’s grade are immaterial. A new adviser’s opinion is distinct evidence.

| Frozen accuracy | Released band | Policy input |
|---|---|---|
| Below 0.70 | Hit and miss | One weight for this band under the applicable policy |
| At least 0.70 and below 0.85 | Right more often than not | One weight for this band under the applicable policy |
| At least 0.85 | Usually right | One weight for this band under the applicable policy |

The thresholds match `ai/advice.ts` 102–104. The active pinned constants must supply one finite, strictly increasing weight per band on the probability scale before that policy can qualify. Exact weights are gameplay tuning. Weights depend only on the band and policy version. Retain the applied weight and input references. Use the same restricted input rule in suggestions to investigate, recovery advice, reasons, delegation, Play Ahead, visible confidence and pauses. Missing permission supplies no evidence. Do not impute the weakest band. A delivered report may be wrong.

**Regression case.** With Doubts, an unfavorable outside account, a favorable finding and a legal story angle, the reference policy yielded a belief of 0.5625 at 75% accuracy and about 0.6316 at 80%. The same trust wording produced a town remedy in one case and a story in the other. Under V4.2, equal released inputs at the same policy version must result in the same advice and action. The resolver may still use exact accuracy to determine whether an original finding is correct. Test both sides of 0.70 and 0.85, including equality. Verify the original sender and source separately in `info/channels.ts` 150 and `sim/disclosure.ts` 170 when qualifying future capture.

**Why loss checks also change.** In a second test with seed 1957, week 4, W08 and W13 at willingness 10 and loyalty 15, the normal refusal rules ran on the fixture’s proposed cards. Changing W08’s finish led W13 to refuse on C4-B-1. Calling W08’s bluff reached Ready without that refusal. The later matchup, willingness, ego, loyalty, stakes, bigger-star flag and precedent agreed. The observed probabilities were approximately 0.3694 and 0.4490. The earlier answer moved the refusal stream. Under `sim/tick.ts` 960–982 a finish change uses no response draw, calling the bluff draws a night, and paying or threatening can consume a further draw for that night after failure. In `sim/refusal.ts` 24–38 even the normal noise precedes the uniform sample. Stable investigation samples alone cannot fix this.

**Stable refusal sequence.** Give each scheduled loss a single underlying random input for each of seven purposes. Keep the exact actual checks attached to each accepted booking. The purpose belongs to the same loss identity independently of how the player reached it. Separate bookings and choices retain their own historical identities.

| Identity component | Meaning |
|---|---|
| Simulation and rule | Original simulation seed and pinned sampling scheme version, with a separate purpose for each variate below. Do not derive a new seed from file or branch identity. |
| Host and time | Stable simulation identity of the host promotion and absolute simulated week. Keep the mapping to the permanent world identity. |
| Bill | Scheduler’s durable identity for the independently scheduled bill. In the reference schedule the loop is one bill across its dates and the big show is another. A tentpole occupying that big-show assignment uses that assignment. A document edit, cancellation followed by reinstatement or a new match ID cannot mint a bill. |
| Subject | Stable simulation identity of the wrestler booked to lose, mapped to the actual person. Today `sim/card.ts` 148–161 permits only one appearance per wrestler per card. Multiple future obligations on the same bill need independent durable obligation identities assigned outside booking edits before such a rule qualifies. |

The protected tuple identifies a loss obligation. Pair that identity with a purpose below. Identical pairs reproduce the same variate across attempts. Different pairs have distinct sampling identities even when their values happen to coincide. Use independent purpose labels. Only record values actually evaluated. Bind the exact values, rule version and outcomes at the source in section 1.6.

| Purpose | Applicable use | Required behavior |
|---|---|---|
| `refusal_noise` | Eligible refusal check | One standard normal variate. The reference formula scales it by 0.5. |
| `refusal_test` | Same check | One uniform sample in [0,1), tested strictly below the probability calculated from the six actual inputs and noise. Preserve negative outcomes. |
| `payment_success` | Pay | One uniform sample strictly below the resolution threshold means success. Record the charge even if the payment fails under the current rule. |
| `threat_compliance` | Threaten | One uniform sample strictly below the applicable probability means compliance. Retain actual leadership, ego and rule inputs. |
| `bluff_night` | Direct bluff, unsuccessful payoff or failed threat | One uniform sample selects a zero-based index by taking the floor of sample times count of scheduled nights in order. Retain the actual list and date. Reject an empty applicable schedule. |
| `finish_noise` | First eligible performance for this bluff | One standard normal variate. The reference formula scales it by 0.8. Preserve actual willingness, ego and stakes. |
| `finish_test` | Same performance | One uniform sample strictly below the double-cross probability determines the decision. The performed result is a separate fact. |

A direct bluff and a failed Pay or Threaten converge on the same night and finish samples for the same loss. Their differing costs and consequences remain. These routes, the selected night, an actual substitute and an action’s ordinal never mint new samples. If the wrestler misses the designated night, use the first later eligible appearance in that match on the same bill. If none occurs, leave the finish check untested. A replacement never inherits the absent person’s check. Legitimate changes to the schedule or actual factors may change dates, probabilities and consequences. Retain both the planned and effective version. Evaluate once per reached purpose in a given resolution. No speculative draw is needed to fill a missing branch.

Use a versioned deterministic sampling rule independent of shared stream position. An original simulation identity survives renames, edited drafts, copied worlds and restored paths, including when the same scheduling decision is recreated. The schedule supplies this identity before a booking exists. Neither a positional match alias, booking UUID, controller, session, branch, opponent, order nor input digest belongs in the random key. Keep the reached rule inputs and immutable booking version separately. Preserve any positional alias actually used by `drawHit` for moves. The guarantee covers this refusal sequence. Suspension reactions, unrelated match mechanics and other random events retain their own rules. A behavior upgrade must declare how remaining shared streams advance. Historical stream states stay sealed.

**Two different tests.**

- **Hidden-only change.** Hold the permitted inputs and authorized releases fixed. Vary a private value. Require identical advice, actions, attribution and other ordinary outputs up to the first permitted consequence. The resolver may produce a genuinely different consequence.
- **Unrelated visible edit.** Hold the scheduled loss, actual willingness, ego, promoter loyalty, stakes, bigger-star flag, precedent, constants and rule fixed. Change the earlier W08 response, reorder matches without changing their setting, delete and recreate W13’s booking, restore an earlier draft or fork it. For each common purpose reached require identical underlying variates. With the same actual inputs for that purpose, require identical thresholds, probabilities and decisions. Check the refusal, payment, threat, night and finish stages separately. This comparison applies even if an earlier action is visible and different.

A new opponent or changed stakes can alter the actual inputs. Reuse each underlying purpose’s sample for the same bill and loser, evaluate the new probability, preserve the actual result and require fresh authority for changed material terms. A new loser, host, week or independently scheduled bill has a distinct chance. A draw, bypassed match or no longer significant slot may have no check at all. Changing a visible condition can still teach the player about its consequences. The goal is to remove the extra roll from an unrelated edit.

**Reference regressions.** In the existing territory fixture, both W08 on `C4-L-6` and W13 on `C4-B-1` refused under the default refusal checker. Both had willingness 10 and promoter loyalty 15. Starting from week 3, change only W08’s response. These selected observations use the fixture constants and pairing booker on Node 22.23.5. They demonstrate a shared-stream effect in the reference game. They do not prescribe which outcome the new rule must choose.

| Seed | W13’s unchanged choice | W08 changes the finish | W08’s bluff is called |
|---:|---|---|---|
| 1964 | Call the bluff | W13 double-crosses, no contest | Cooperates, W06 wins clean |
| 1965 | Threaten | W13 complies, W06 wins clean | Threat fails, W13 double-crosses |
| 2685 | Pay $150.00 | W13 accepts, W06 wins clean | Payoff fails, W13 double-crosses |

Both 2685 paths have a −15,000 cent refusal posting at ledger sequence 104. Payment and cooperation require separate evidence. For V4.2, require identical common samples, with the same outcome at each stage whose inputs remain identical. If the new rules bypass a stage in these seeds, use controlled fixtures that reach it as well. Check an absent wrestler and a five-date loop separately. Verify the original pinned examples without retroactively changing them.

**Runtime boundary.** The sampling definition must specify its key encoding, purpose separation, algorithm and numeric behavior. Qualify the full refusal sequence and commissioned findings with cross-host examples including rounding and threshold boundaries. Require the same samples and decision for the same effective inputs under the same protected rule, including on a host change. Persist exact already-bound inputs and outcomes. A host that cannot reproduce this contract must use a compatible evaluator or decline the affected continuation while preserving the original. A generic matching seed or runtime label is insufficient. Other future simulation results across runtimes remain subject to I7.

**Compatibility.** Treat the office rule, changed samples and the investigator’s commission-time basis as explicit future gameplay changes. Pin their versions and stream consumption explicitly. Completed weeks and observations remain sealed. Keep previously commissioned inquiries and binding open decisions under the original rule or a verified equivalent. If an old rule cannot preserve the new privacy property, identify the legacy limitation, restrict incompatible editing or automatic delegation, preserve the original and offer compatible continuation at a safe boundary. Never silently resample a prior finding or open loss check. A new behavior version needs new expected outcomes for future fixtures, with historical results read under their original rules. A boundary after a verified backup may adopt compatible new rules for future actions.

## 3.2 Reconstructing a useful answer

Every rebuild selects its pinned sources and an explicit transformation definition. Lookup a subject or time interval using indexes over durable keys. Build or refresh only the slices required for normal queries. A new version may create a new view of old facts. It cannot change a recorded decision or what a person saw. Keep authoritative identifiers and lineage independent of whichever projection is currently materialized.

**Allowed inputs.** Read the original Control and Journal records, Trace items and links, retained artifacts, verified State boundaries, original evidence from admitted imports, recorded corrections and pinned rules, units, definitions and release policies. Profile authority is available only to a profile question. Follow exact stable source addresses. A helper view is replaceable only if its own inputs reduce to this list. Never call the simulation, generate replacement draws, infer from proximity or consult mutable present-day names to fill a gap. If an older source cannot answer a new question, qualify the coverage or withhold the answer.

| Read | Bounded access path to measure | Required behavior |
|---|---|---|
| Last appearances | Person → performer credits → match → occurrence → host and town | Page newest first with a stable tie breaker. Count the touring scratch zero times. |
| Why was a worker absent? | Worker and time → restriction changes → authorized case facts and deliveries | Different views for the crowd, owner and booker without leaking the existence of private inputs. |
| How did the owner react to a bad gate? | Promotion and settlement range → prior gate → next accepted owner terms and method | Include unchanged prices. Distinguish a suggestion from an accepted or altered one. |
| What did a feud or title mean here? | Program or title key → dated beats, bouts, towns, reigns and participants | Preserve repeated runs, aliases, vacancies and historical membership. |
| What did a case cost? | Case and action → immediate and delayed signed postings → book reconciliation | Distinguish waived, unpaid, paid and unknown amounts. Never sum a charge and its posting together. |
| What may a future rule use? | Authorized as-of records → versioned measure and evidence | Supply bounded history or an approved aggregate. Exclude future knowledge and unsupported gaps. |

For each projection retain a definition version, dependencies, last processed source boundary and permitted scope. Every projected row is traceable to an item, journal entry, boundary value or an explicit set of such sources. Publish only complete generations. A failed generation can be discarded without losing evidence. A previous generation is usable only if it still matches the requested authority and cutoff. If no verified permitted fallback exists, the query is unavailable. A simulation rule cannot silently substitute zero or stale data. Pause a dependent future action unless its rule already authorizes an applicable fallback. Unaffected actions remain available.

**Future rules.** Each rule declares its unit, time window, minimum coverage, actors, required inputs, purpose and defined response to a gap. Example — to measure a worker's record of honoring agreed losses, take the eligible scheduled losses actually contested by that worker, then separate an authorized finish change from a modeled deviation. Exclude canceled dates, replacement workers' results and dropped dates from the denominator. Limit the evidence to the asking policy's permissions. A public result alone cannot identify a backstage refusal. Where the earlier source never retained the agreement, report the supported period or withhold the statistic.

### Entity and accounting checks

- A plan, its public advertisement and a performed contest have different keys. Every official match has one performed occurrence and one actual set of sides. Count one competitor credit per actual wrestler per bout, even if multiple roles are named. A person cannot oppose themselves. A draw or no contest has no winning side. An unperformed slot cannot create a match credit. A promo that was attempted but did not run can have a recorded resolution without a performed credit.
- A program has a start, membership, ordered beats, premise changes, related bouts and at most one end. Repeat feuds receive new program keys. Pair relationships and directional sentiments can survive a program. Titles retain their identities across renaming, vacancy, transfer and new reigns. Preserve the actual holders at the time even if a team later changes membership. A defense alone never creates another reign. Reassign every local ID and reverse the canonical pair’s position relative to the engine. The original holder must retain each directional value.
- A worker moving between promotions keeps one subject identity. Two hosts may run shows on the same date using the same source label. Validate the host of each bill, engagement, book and posting. Cross-promotion transactions need explicit parties. Retain only the simulated depth of an outside office. A small two-promotion example must establish identity separation before accepting the design.
- Build financial sums from signed postings, enforcing one currency and matching periods. Check each book against its stated scope. Prestige, official scores, named annual awards, actually issued forecasts and recorded judgments are original facts. Cash totals alone cannot reproduce them.
- Preserve the fact that a report was wrong. Show original and corrected readings at the appropriate recording cutoff. An amendment can never make evidence retroactively available to an earlier decision.

## 3.3 Worked proofs

### The Sinister Shadow · weeks 21–26

The IDs below are aliases in the measured candidate that accepted the call-the-bluff proposal. They refer only to this source trace. The values came from the existing engine in memory. A packed legacy report cannot establish this whole sequence.

| Step | Required path in a newly recorded career | Evidence boundary |
|---|---|---|
| Plan and refusal | `C21-B` → `slot_versions` for `C21-B-1` → `booked_matches` → `refusal_checks.booking_id` (E1250) → `refusals.check_event_id` (E1251) → `answers.decision_id` | Shadow was booked to lose to Fenton. Keep the planned winner and the held-up finish distinct. Record how the response was chosen at action time. |
| Gate and performance | `finish_decisions.refusal_id` (E1290) → `deviation_decisions` → `deviations.bout_id` (E1292 about E1291) → `matches.performed_slot_id` → Saturday occurrence | New capture carries the exact refusal through the gate. The probability around 0.3119 stays private. The match was an eight-minute no contest with 1.25 official stars. No second match for the deviation. |
| Case and phone call | `events.incident_id` → `cases` and `case_roles` → E1298 `investigations` → `claims.origin_id` → `deliveries.claim_id` → `delivery_receipts.delivery_id` | Preserve the actual account from X1. Correctness and grudge are hidden. A claim may be wrong. The incident alias is `W21-Sat/C21-B-1`. |
| Week 22 | `decision_evidence` → recovery answer → `recoveries.answer_id` (E1311) and `restrictions.imposed_by_id` for discipline (E1310) | Both actions refer to the preceding answer. E1310 was emitted before E1311. Keep four weeks as the individual sanction. |
| Cash | Recovery action → `charges.cause_id` and `incident_id` → `postings.charge_id`, `ledger_seq` 1972, −137,154 cents in Harbor City | The amount and account are observed. The old line lacks the case ID. Direct attribution requires the new producer. The alternative 55,775-cent payoff below did not occur in this career. |
| Week 26 | E1541 → combined `availability_changes` and supported `availability_reasons`. Link any proven individual `clearances` separately. | Current end payload is empty. The observed return concerns suspension status. A new producer must state the actual scope. Any appearance needs its own match. |

For Saturday's crowd the observed public claim is E1291.0. The booker can know the plan from participation and qualify for E1291.1 without any recorded inbox receipt. The owner has the refusal response and actual office and phone deliveries, then the sports page available the following week. No channel conveys the hidden probability or the caller's true motives. Permission to consult the office archive is separate from having received an item.

**Overlap test.** The controlled eight-week and two-week suspensions in the same week had different incident keys and private effects. Both events reported combined return in week 32. Seven full weeks remained on the counter after the first week. Preserve both terms, including the shorter one which did not extend the absence. Distinguish nominal end, evidenced individual termination and effective eligibility. Derive individual ends only with the proof in Part 1. A single ending can close several named restrictions when proved. `clearances.restriction_id` is unique while `source_id` can repeat. For a second test, import an aggregate restriction still blocking in week 30. A fully evidenced new individual term ends in week 28. With complete evidence for that term and its applicable overrides, record `rule_proved` for the new end only. In week 28 the worker remains blocked. With an unknown applicable override, withhold that individual end too. Neither case establishes an original start or first-ever sanction.

**A different choice on the same bill.** In a separate in-memory comparison Shadow (`C0034`) was still booked to lose. The clean match against Fenton (`C0015`) became a dirty match against Jake Zane (`C0031`). Stakes fell from 1 to 0.6. The key `refusal:C21-B-1:C0034` survived. Retaining an earlier answer to pay let the current engine finish without asking again. Clearing it produced a new prompt. Under V4.2 the same bill and loser retain their purpose-specific samples. A continuing booking keeps its booking key. The new opponent and finish require a revised offer if the worker still refuses. The original reply cannot authorize payment even if the displayed quote matches. If the refuser changes, the former opportunity closes altogether. The web editing path was read in source. The engine comparison did not exercise that browser interaction.

**Precision test.** Shadow's forecast was 255,707.5 cents. The potential payoff was 55,775 cents. Across the earlier eight-season run, seven of eleven refusal offers had fractional-cent gate estimates. Keep both exact inputs. Under the V4.2 Easy and Normal releases, the offered payoff would read $557.75, the forecast $2,557 and the share 22%. A new release cannot establish what an old player actually saw. `refusal_terms.expected_gate` preserves the original finite value in cents. `payoff_cost` and actual cash postings are integers. Compare decoded decision inputs to their original values before trusting a converted record.

### The touring card · week 7

The locked bill `C7-L` applied to five held shows. The stable booking behind `C7-L-5` covered Stan Fenton and Pyotr Zaitsev. The earlier two-night example omitted the rest of the tour.

| Date | Existing evidence | Required historical answer |
|---|---|---|
| Monday in Harbor City | Match result and Fenton injury | One match, two credits, injury → unavailability |
| Tuesday in Millbrook | A single drop with no legal substitute | The search identifies the worker and failed search. Record one removal with its continuing scope. |
| Wednesday | Same locked card, no new event for this slot | Omitted under Tuesday's removal, no new search or match |
| Thursday | Same locked card, no new event for this slot | Omitted under Tuesday's removal, no new search or match |
| Friday | Same locked card, no new event for this slot | Omitted under Tuesday's removal, no new search or match |

Require five planned dates, one result, two credits, one removal and three later omissions. The locked coverage and effective removal can establish those omissions without writing fictional events. Across 416 weeks three loop drops affected seven later dates. A packed legacy report missing its loop slot key cannot prove this history.

**Carried substitute variant.** If Tuesday instead finds a legal substitute, Wednesday retains the choice only if still eligible. Preserve Tuesday's search, Wednesday's check and Wednesday's actual performer. If another search is necessary, it gets a new identity. A replacement's win belongs to that performer.

### An uneventful week also has to work

In week 7 the recorded staff lines identified the booker and announcer, paying 75,000 and 37,500 cents respectively. Promotion spending was 37,500 cents and overhead 53,205 cents, both without a personal payee. Each of the four signed outflows needs its own source calculation. Identical amounts cannot identify the reason. Keep unchanged ticket price selections even without a price-change event. If two restitution charges also occur in one town at equal amounts, their independently carried assessment keys must still distinguish them.

### Recovering history with every Read and Deferred entry removed

This is a paper exercise. Remove the 194 disposable descriptions as stored data. Keep their definitions and the source fields they describe. The following paths identify original items and named members. Rebuilding may use the contract and its decoders but no simulation tick or random draw.

| Question and source path | Required result or rejection |
|---|---|
| Which Shadow terms were used? Start from Control settlement use keys, then accepted Consequence use, submitted version, protected situation, actual presentations, original decision method and booking lock. Follow the response to the gate, actual match, deviation and case. | Retain exact precision and the one actual contest. A displayed potential payoff creates no debit. Reject a use without the submission or a crossed booking version. |
| Which options appeared on an unanswered offer? Follow Journal version → original terms → specific issue, render evidence and advice references → current or closed disposition. | Return the permitted historical copy only under its audience rule. No use, no debit and no regenerated recommendation. An uncertain render proves issuance only. |
| Which investigator supplied a finding? Follow accepted deferral → Consequence commission member → pending State → dated determination or failure → actual delivery and issue. | Use the original investigator, grade and evidence. The office adviser uses only the released trust band. A failed delivery establishes no knowledge. A canceled subject generates no account. |
| Who knew? Follow the Information account, audience, release, dispatch and receipt at the permitted recording and effective cutoffs. Bind any displayed excerpt to that source. | An issued copy, a delivery and a belief all have separate proofs. No transferred role inherits a personal call. |
| Was a match dropped? Follow the Booking lock’s engagement list, the nightly resolution and failed side check, original removal scope and subsequent exceptions. | Count just the one contested match. Neither the earlier check nor a later omission creates an extra search. |
| Why did a carried replacement change? Use the prior selection, later recorded carry test and failure, actual search tiers, valuations, provisional picks, final resolution and actual credits. | Fail if the check or its deciding predicate is lost. An early stop on side one proves side two was skipped. A failed second side releases the first provisional pick for another match. |
| Who paid? Follow the consumed decision to the named action, Money assessment, posting and close. The state delta checks the ending balance. | Reject ambiguous or duplicated links even with a correct total. Preserve zero, waived, deferred, unknown and paid as different answers. |
| What changed later? Follow the exact target path, proof, authorizing rule, recorded ordering and any confirmed compensation to the next State boundary. | An old cutoff still sees the original. The later corrected reading preserves the original debit and every real downstream result. Reject conflicting amendments and unsupported state repair. |

**Shadow at three cutoffs.** Assume no added public discipline notice. The office audience on `sim/disclosure.ts` 128–133 is material. Use only an actual receipt, release or documented participation to populate these answers.

| As of | Saturday public | Office owner | Booker |
|---|---|---|---|
| After the week 21 result and call | Observed no contest, no backstage explanation | Own response, permitted office account and delivered X1 message | Plan and applicable firsthand result. No owner-only call. |
| After week 22 discipline and payment | Prior result and actual public releases only | Authorized decision, imposed term and permitted posted expense | Only the plan, actual participation and any then-authorized office facts. No presumption of delivery. |
| At week 26 clearance | No automatic public return story | Eligibility where established and authorized. No automatic appearance. | Permitted availability for booking, if still authorized. |

The actual Shadow case includes the outside call. The two commissioned findings above belong to a different fixture. Do not invent a booker investigation for Shadow.

**Controlled payment checks.** In two separate in-memory runs of the test territory with seed 1950, the relevant refusals or deviations were forced. The distinct ledger sequences below are observations. The keys in the right column are symbolic proposed links.

| Existing pair | Required evidence for V4.2 |
|---|---|
| Week 4, W08, `refusal_payoff`, −15,000 cents each, sequences 104 and 105 | One assessment for C4-L-6 and another for C4-B-6. Follow each response key to its own posting. Both payoffs succeeded. No recovery case is required. |
| Week 24, town T-E, `make_it_right`, −56,000 cents each, sequences 207 and 208 | One assessment for each Friday incident, W23-Fri/C23-L-5 and W23-Fri/C23-L-6. Link each charge to the accepted remedy and its cash movement. |

The original ledger lacks these identifying links. Do not assign a specific historical sequence to a case from its position in this illustration. With fresh source keys, exchange two posting links while keeping their monetary fields unchanged. The independent queue inventory and the originating action references must expose the mismatch.

**Synthetic continuity checks.** These are fictional review examples of history requirements. They make no claim about the reference game’s feature set.

| Given | Evidence kept and answer after a rebuild |
|---|---|
| A feud between people A and B has two beats, ends, and restarts after B changes ring name | Identity runs F1 and F2 point to the same permanent people. Consequence members and ordered beats link the actual event keys to F1. The original end and later opening prove two runs. Preserve the original billing. The new name changes neither participation nor the count. |
| A team wins title T in bout M, defends it, changes membership, then vacates | The title action references M, the recognized reign R and the holder list frozen at recognition. A defense cites R. Later membership is a different dated fact. The vacancy ends R. One reign, one defense, original holders intact. If only a team was recognized, do not invent individual champions. |
| Two promotions each stage a Saturday labeled W8-Sat, one worker later transfers | Each show has a distinct show key, promotion and era-qualified source alias. One settlement contains both books. The worker has two stints and one identity. A cross-host posting attached to the wrong book fails. |
| A letter to an office is sent under director A and arrives under B | The dispatch names the office and sending rule. The successful receipt resolves B and current tenure. A personal version addressed to A can reach only A if still permitted, otherwise record failed delivery. |
| A direct import proves an active absence and pending case, no opening action | The inherited aggregate counts toward present availability. A new remedy points to that case. No added historical suspension, first ever or personal cause is inferred. A later native sanction has its own action and impact. |
| A payment was recorded against the wrong case and a later investigation proves the link | Preserve the original and separate correction. A cleared wrong obligation requires the state-dependent route in Part 2. Preserve the number of payments. |

## 3.4 Evidence and qualification

Seed 19688, Promotion Mode, accepting the engine's proposals. Counts below are from the existing simulation or stated calculations. **No SQLite database was built or benchmarked.**

| Quantity | 52 weeks | 416 weeks | Meaning |
|---|---:|---:|---|
| Locked cards / show nights | 64 / 259 | 512 / 2,079 | Booked once can mean performed repeatedly |
| Match results | 1,315 | 11,819 | Already included in events |
| Events + disclosed facts + postings | 3,219 + 2,678 + 4,686 | 27,493 + 22,796 + 40,582 | Observed sources |
| Total of those three streams | 10,583 | 90,871 | Observed inputs |
| Non-null scalar values | 173,914 | 1,511,462 | Closest comparison to spreadsheet cells |
| Illustrative subset of draft 1 rows | 56,418 | 496,868 | Projection under earlier registry assumptions |
| Four lists compared by index | 80,575 | 688,443 | Apparent changed scalar positions |
| Same lists matched by stable identity | 41,609 | 377,725 | Diagnostic count, ordering still necessary |

The earlier row projection counted event, disclosure and posting roots and details, participant roles, occurrence and match, registered singles sides and performers, phases and actual phase choices. A typical singles match contributed 27 rows in that subset. The later design changes the shape and adds richer session evidence. The projection cannot estimate its file size. Matching history by week, relationships and estimates by key and inbox by ID removed 310,718 apparent differences across eight seasons. This does not measure actual patch bytes. The earlier 12.67 MB compressed sample combined selected JSON streams, summaries, answers and periodic snapshots. It excludes SQLite overhead and richer capture.

Reproduction context for the simulation counts was Node 22.23.5, pinned constants, Promotion Mode, seed 19688, `NEW_GAME`, economy v2, balanced feature style, mixed roster, premises, presence, town memory, style fit, settled memory and TV offers enabled, with no extra earned features. Each step took the policy proposal. These figures predate V4.2. They cannot establish V4.2 storage cost or browser reliability.

Use one portable logical format, compatibility floor and validation contract. Compare native desktop SQLite with SQLite compiled to WebAssembly in a worker using browser origin-private file storage (OPFS) on a stable HTTPS origin. A fallback adapter must pass the same tests. Probe real write, close, reopen and available quota, request persistence when available and explain limited storage before play. A downloaded standalone HTML build needs its own qualification. Measure worker startup and runtime payload separately from the current page budget. Never silently shorten history on a constrained device.

| Gate | Evidence required before approval |
|---|---|
| Capture | The cases in Part 3 plus changed opponents, repeated prompts, a commissioned finding after an unrelated edit, overlapping sanctions, same-town equal charges, a folded promotion, mixed delegation and a paused plan. No missing or invented required links. |
| Fidelity | Restore each supported boundary from a verified checkpoint and ordered changes. Compare exact data, RNG and subsequent results with identical inputs on the pinned runtime. For corrected stale answers compare against a fresh valid choice. Across different runtimes require identical past and resume values, legal forward play and accounting invariants. Require the special protected comparisons in section 3.1. I7 limits broader future bit equality across runtimes. |
| Privacy | Generate paired examples for every applicable release path and test every role and cutoff before and after releases, including hidden-only changes, old names, policy changes, search, rankings, descriptions, recommendations and cached queries. Apply the four price examples on every difficulty. Compare equally worded trust bands, failed delivery and a change in investigator employment. Run the separate unrelated-edit tests even when visible choices change. Zero unauthorized differences or extra samples for unchanged obligations. |
| Storage | Compare direct relational details with compact child groups and selective citations, and snapshot intervals with keyed transitions. At 52 and 416 weeks and in controlled 10, 25 and 50 simulated year extensions measure actual rows, bytes per family and index, patches, checkpoint sizes, journal and compaction peaks, migration space, peak memory, export size and verified restore time. Measure a busy edited career as well. Treat beyond-mode durations as synthetic workloads. |
| Performance | Proposed eight-season p95 budgets on a documented modest phone, at least 30 trials per case, are 3 s for cold resume including runtime startup, 150 ms per common history page and 300 ms per database settlement. Report simulation and first-download time separately as well. Include long sessions, worst weeks, main-thread stalls and backlog rebuild. |
| Durability | Interrupt the writer before, during and after every boundary and acknowledgment. Include storage full, stalled or second tab, background suspension, corrupted data, denied persistence, profile outage, backup, interrupted upgrade and lost replies. Zero lost acknowledged writes on surviving storage and zero partial outcomes. Site clearing and eviction require a verified independent backup. | Include interrupted first registration, exact repair and a later incomplete alternate with missing authority.
| Transfer | Reopen web → desktop → web and the reverse at opening, a pending decision, a live case, a season boundary and the last week. Include a fork, lost reply, rule change and pending win. Verify identical accepted content, protected inputs, in-world features and draft. Apply section 2.5 at **each hop**. Independent imports and their returns have no earning or copied delivery rights. Separately require eligible verified local recovery to retain rights and settle original pending credit once. |

Use desktop Chromium, Firefox and Safari, physical Android Chrome and iPhone Safari alongside native desktop. Report actual versions, hardware, quotas, persistence status and permission state. Include private and low-space conditions, offline restart where supported, and a downloaded independent backup restored after origin deletion. Preserve space to export and warn before exhaustion. Qualify only hosts with repeatable durable behavior.

As a separate **synthetic capacity** case, model 30 seasons and ten promotions, transfers, same-day shows, dense interactions and multiple title holders. Straight scaling of 90,871 source records gives about 3.4 million across those promotions before richer capture. Its purpose is to test capacity beyond the current mode. Report where costs grow faster than actual interactions.

**Decision rule.** A missing native cause blocks capture approval. A broken join, incorrect count or disclosure blocks history approval. A failed recovery or portability check blocks the affected storage path. Where performance falls short, compare storage layouts and indexes without discarding history. Hold the physical schema and any claim of browser parity until the evidence exists. A failure on one platform leaves that platform unqualified, with safe export and recovery still required.

**Left to a later physical design.** Compare typed source rows with versioned, grouped detail records, snapshot spacing, secondary indexes, compression and worker packaging against the same proofs. Measure file size, recovery costs and the ability to inspect old facts. Do not settle any of these choices by counting logical record types. V4.2 freezes historical meaning and failure behavior. Host qualification is a separate evidence-based decision.

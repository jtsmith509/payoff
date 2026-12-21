# PAYOFF · Reserve future dates and bookings

**Review 17 · Rank 24 · 21 December 2026 · Design for owner review**

In October, pencil in Logan vs. Keller for the main event of the Lamplight Classic on **Saturday, Dec. 20**. Leave the finish open. Move an October meeting one week later. The November interview stays where it was. Come back in December, choose the finish and let Stan fill the rest. If Keller has left, the calendar still says who was meant to headline and asks what to do.

[Owner decisions](#owner-decisions) · [What exists](#what-exists-today) · [Reserving a show](#reserving-a-show) · [Booking the week](#booking-the-week) · [Save contract](#save-contract) · [Desk and card](#desk-and-card) · [Proof](#proof) · [Build order](#build-order)

This proposal covers the first playable part of [Review 17](https://github.com/jtsmith509/payoff/blob/2cf67935e206de30217dd227b0b118000921ef42/docs/BACKLOG.md#review-17-expand-long-term-booking-plans) in the [ranked plan](https://github.com/jtsmith509/payoff/blob/2cf67935e206de30217dd227b0b118000921ef42/docs/BOOKING-REVIEW-PLAN.md#4-expand-booking-and-share-the-history). It depends on Review 36. The calendar is optional and private. A reservation is an instruction to the office. It spends no money, consumes no visitor date, announces nothing and makes no promise. **No engine change.** A player who books week by week gets the same proposals and results.

## Owner decisions

Recommendations below are provisional. Take these calls one at a time before building.

**Owner decisions, 21 December 2026.** The owner approved all five recommendations below as written, one at a time:

1. **How far ahead.** The next 52 playable weeks in a continuing game, across New Year, stopping at the last turn of a career or story.
2. **What Reserve promises.** One level of authority: every field the promoter sets is protected. A date asks for review, an empty position waits for the promoter and a named bout leaves unspecified details to Stan.
3. **Running a reserved week unattended.** Play Ahead pauses before every reserved week, even with the refusal pause off. One-week delegation is allowed after reviewing the protected choices. Automatic passage of clean named bookings waits for playtesting.
4. **A town change.** A changed town or itinerary needs approval, with the original and proposed stops shown together.
5. **How much detail ships.** In stages: dates, positions and pairings first, then a title and planned finish, then an interview, using existing rules. The original and revisions are kept privately. Check storage on a long career before expanding the record.

The build releases below still wait for Version 257, a coordinator window outside P2 capture and the release owner's numbering.

| Owner call | Recommendation | Consequence |
| --- | --- | --- |
| How far ahead? | Offer the next 52 playable weeks in a continuing game, across New Year. Stop at the last turn of a career or story. | A December player can plan January. Play Ahead still stops for the annual review. |
| What does Reserve promise? | Protect every field the promoter sets. Start with this one level of authority. A date asks for review, an empty position waits for the promoter and a named bout leaves unspecified details to Stan. | Locks are unambiguous. Ideas, preferences and adjustable firm bookings need separate controls later. |
| Can Stan run a reserved week unattended? | Pause Play Ahead before **every** reserved week at first. Allow one-week delegation after reviewing the protected choices. | Predictable even with the refusal pause off. A densely planned season needs more stops. Consider automatic passage of clean named bookings only after playtesting. |
| What moves with a town change? | Require approval of a changed town or road itinerary. Show the original and the proposed stops together. | A change to Saturday may need a second decision about the loop. |
| How much detail should ship? | Start with dates, positions and pairings. Follow with a title, a planned finish and an interview using existing rules. Preserve the original and revisions privately. | The December example works in stages. Check storage on a long career before expanding the record. |

## What exists today

Read [main at cb5f5dc](https://github.com/jtsmith509/payoff/tree/cb5f5dc2276a00dcfab0a93939d7f30eb02266ab) under the [integration plan](../../INTEGRATION-PLAN.md) and [working rules](../../../AGENTS.md). The backlog and ranking are from the planning branch. Review 36's pending work is identified separately. Paths below start at `packages/`. In the web rows, `main.ts` means [`web/src/main.ts`](../../../packages/web/src/main.ts).

| Area | Source and behaviour |
| --- | --- |
| Month grid and live route | `web/src/page.html` retains `.cal-month`, `.cal-grid`, `.cal-day` and `.cal-cell`. **Only the grid styles remain.** The separate month view described in I131 was retired under D134. In `main.ts`, `nextShowLink` calls `openFile('calendar')`, which opens the Feuds heading. `feudsBoard`, `classicStrip` and `feudFold` carry the planning information. Restore the month view without breaking the existing jump. |
| Actual shows | [`engine/src/sim/calendar.ts`](../../../packages/engine/src/sim/calendar.ts) · `calendarOf(world, week)`, `calendarWeek` and `weekNights` supply absolute weeks, the 4–4–5 year, the quiet first Monday, added Saturdays and the Classic. `main.ts` wraps `calendarOf` as `calendarWeek`. `engine/src/sim/bids.ts` · `townAtIndex` includes the outside market. `web/src/bill.ts` · `venueOf` names the hall. `media/src/civil.ts` · `nightDate`, `nightLabel`, `saturdayOf` and `weekSpan`, re-exported by `web/src/civil.ts`, date the sheet in UTC. |
| Current draft | [`web/src/save.ts`](../../../packages/web/src/save.ts) · `Save`, `Draft`, `SavedBuild`, `SavedBuildCard`, `SavedHeldCards`, `saveText`, `checkSave`, `draftValueOk`, `checkBuild`, `checkHeldCards`. `answersWeek` binds submitted answers and pending work to `world.week + 1`. `main.ts` · `draftFor` and `setDraft` hold one decision, `save` captures the builds, `resume` and `afterChange` restore the step. `changeOffice` and `restoreHeldCards` use `web/src/held-cards.ts` · `mergeHeld` and `restoreEditedCard` to keep edits through Office changes. `applyWeek` advances the week and clears its draft. |
| Review 36 | On [the recovery candidate at 2708b9d](https://github.com/jtsmith509/payoff/tree/2708b9d36a7821cf62bbd7905fdcfe90951ad96f/packages/web/src), `main.ts` · `bookingText`, `save`, `saveWarning`, `recoveryPreview` use `save-status.ts` · `beginSave`, `finishSave` and `slots.ts` · `readAutoSnapshot`, `writeAuto`, `writeSlot`, `backUp`, `createRecovery`. `recovery.ts` · `recoveryWeek` checks a playable earlier copy of this run. `separateCareer` gives the copy its own identity and removes launch eligibility and a pending claim. Retrying writes the latest snapshot without replaying a decision. |
| December headliner | `main.ts` · `classicWeek`, `decemberOpen`, `headlinerCandidates`, `toClassic`, `headlinerPanel`, `pinHeadliner`, `headlinerPlan`. Choosing one targets a Classic main-event **feud ending**. It can take over an existing feud and add a script, or keep an end plan alone when scripts clash. Reserving two names on top does none of that by itself. |
| Pinned plans | `main.ts` · `planShows`, `planDialog`, `planCtx`, `conflictsNow`, `applyPlanFix`, `planStops`. [`web/src/plans.ts`](../../../packages/web/src/plans.ts) · `activePlans`, `planConflicts`, `settlePlans`. Keep a feud going until a show, end it there, protect a wrestler from losing through it, or get a clean win by it. These test an objective across weeks. They reserve no position. |
| Feud planner | `main.ts` · `plannerView`, `fbPlanShows`, `feudPath`, `feudPlan`, `startFeud`, `takeFeud`, `addScript`, `defaultBeats`, `scriptedProposal`, `bookFeudNow`. A script supplies weekly loop bouts and a final big-show bout, with the headliner first. `engine/src/ai/forecast.ts` · `heatPath` estimates. `engine/src/ai/route.ts` · `pickRoute`, `routeBeats` lay out finishes. `web/src/plans.ts` · `scriptBeats`, `scriptConflicts`, `replanScript`, `settleScripts`. `web/src/feud-table.ts` · `foldLines`, `feudDeskCards`, `blockedStarts`. `web/src/book-feud.ts` · `bookFeudSlot`, `replaceFeudSlot`, `cardSlots` place a bout this week. |
| Stan's schedule | `engine/src/play/session.ts` · `stepWeek` and `playerHooks` request the weekly proposal via `engine/src/sim/hooks.ts` · `DEFAULT_HOOKS.bookCards`. `engine/src/ai/booker.ts` · `greedyBooker`, `runningPrograms`, `weeksToTentpole`, `heldAttractions` and `promoPlan` decide this week's loop and optional big card, including which feuds and visiting dates to save. Stan generates each week's cards when the Office has answered. `main.ts` · `stepScripted` and `withDesk` layer scripts and desk choices onto his proposal. |
| Office plans and dates | `web/src/plan-draft.ts` · `applyPlan`, `withdrawPlan`, `planEdits` distinguish supplied moves from subsequent edits. `main.ts` · `pickPlan`, `keepsPlan`, `satSaturdays`. `web/src/saturdays.ts` · `movableSaturdays`, `visitorAskOf`. `engine/src/sim/attraction.ts` · `applyVisitorAsk` moves future stops. `engine/src/sim/bids.ts` · `withMarketSaturday` adds a show. Keep the player's chosen plan distinct from advice as in I297 and I299. |

## Reserving a show

Open **Booking calendar** from Feuds, or **Reserve a date** beside a pairing on the card or in a feud file. The shortcut carries the two IDs only. Pick a show, see the affected nights, choose how much to hold, then **Reserve**. Nothing in the current draft changes. The button opens an existing matching entry instead of creating it twice.

### How far ahead

Let `now = world.week + 1`. This week opens the live decision or receipt. New entries run from `now + 1` through `now + WEEKS_PER_YEAR`, inclusive, capped at `scenario.endWeek` for stories and `world.career.lastTurn` for careers. Sandbox rolls forward. Leave `web/src/scenarios.ts` · `horizon`, `yearEnd` and the existing pins and Play Ahead limits alone. After a fold or verdict, show remaining intentions as unplayed, read-only. Never offer a night after the last turn.

### Which nights count

Enumerate weeks, then nights. Group by the civil month and year of each `nightDate`, including cross-month loops. Keep an off night blank even when an adjacent week has the same weekday booked. Use the career's names and stable town IDs. Distinguish confirmed dates, answered Office changes still awaiting the weekly commit, and a proposed itinerary in an open Office edit. Preview the latter without making its new nights selectable. Recheck on confirmation, withdrawal and reload. A career starts Tuesday, Jan. 1. A monthly Saturday replaces its town's road stop. A Port Adair Saturday at `MARKET_INDEX` can leave **all five** road stops in place. Use `calendarOf` on a copy with the accepted Saturday changes overlaid until the world catches up. For past nights, read the dated reports.

### What the promoter controls

| What I choose | What stays mine | What Stan may do |
| --- | --- | --- |
| **Hold this date** | One named night and town. I want to see this week before it runs. | Prepare the whole card. Review the date once in the week's approval. There is no empty bout, new show or hall rental. |
| **Reserve a pairing** | Two different wrestlers on one specified card. Leave position open or choose one. | Place the pair once in a free position and complete all unset details. Other weeks remain available. |
| **Hold a position** | Main event, semi-main, third, fourth, fifth or opener where the card supports it. The position can be empty. | Leave an empty position for me. I can name a pair, accept a specific suggestion into the reservation, move it or release it. Never fill it by default. |
| **Add details** | On a reserved bout, optionally name the belt and independently call a result (winner and finish together, or a draw). | Choose minutes and other open details within the normal rules. The actual finish determines who leaves with the belt. |
| **Reserve an interview** | In a game with promo rules, reserve the speaker and optionally a target on that card. | Keep a matching promo. Otherwise open the existing promo editor with those choices and count the row's time. The promoter completes focus, tone and placement before handoff. |

Select from known roster members and visiting dates. Reject self-pairings, cross-division bouts and a title on the road. Show uncertain future eligibility before saving. Reserve as many positions as the card can support, including the whole order. An open position choice never assumes that six bouts will fit.

A date hold can mark just Millbrook. A bout, position or interview on a road night applies to **every** stop sharing that loop. List those dates and halls before confirmation and mark them all with one shared entry. Saturday is its own card, including the Classic. A road booking cannot reserve an independent Thursday finish. The same wrestler can appear on the loop and Saturday where the rules allow.

### Moving or changing an entry

Choose **Move**, **Change** or **Release**. Preview old and new dates, towns, names, position, attached calls, other holds and known conflicts. Cancel changes nothing. Confirm appends one revision. While this week's card is editable, an existing hold can still be revised for that card or moved to a future show. Converting a position to a pairing edits that position's entry. Reject a second claim to the same position, wrestler in another bout, title or promo speaker on that card. Offer the existing entry. Never drop the older claim.

**Undo** restores the preceding instruction as a revision, including after reload, if both dates are still open and it fits. Undoing creation releases it. Revalidate against intervening edits. A calendar change never rewrites an already edited card. If the booking is on it, show **Also on this week's card** and a direct link. Undoing an applied card change is separate and restores the exact pre-apply draft while it is still the last edit.

## Booking the week

Opening a date reads state. It must never initialise a draft, change an Office answer, generate a future proposal or advance play. Read `answers.cards` when approved, otherwise combine `cardsNow()` with the live build and any held edits. Mark the source as **Approved**, **Your draft**, **Held at the Office** or **Stan's proposal**. A future card shows only known instructions and open places. Reuse `openWeekNight` for recorded nights, passing the calendar opener in place of its current return to Books.

If there are no active reservations, bypass all new booking, approval and stop logic. Preserve the booker's usual proposal, the order of RNG draws in `playerHooks` and the original answers passed to `stepWeek`. Even with a hold, the engine receives only ordinary decisions.

### Stan fills the gaps

1. **Start with today's work.** After the Office, use the actual Cards decision. Compare the due instructions with the proposal, the latest draft, partial builds, promos, call and any restored edits. Approved answers stay put until **Change**. Use `ownerSlot`, `noteFilled` and the held proposal to find manual work. Compare all fields. `bookingSig` alone omits title, stipulation, falls and move calls. Treat uncertain ownership as manual. Keep a resized card, typed minutes (even invalid text), unfinished picks, title choice, moves, finish undo, active tab and other card intact.
2. **Make a preview on a copy.** Map positions with `engine/src/sim/card.ts` · `positionLabel` at the actual size. Builder index zero is main. Engine matches run opener first. Place fixed positions first. In reservation ID order, keep an unpositioned pair where already present, else use the highest free position. Match a pair either way round. A free position may contain a replaceable suggestion. Clear only Stan's displaced choices and exclude both wrestlers from other bouts on that card. If no place fits, return the conflict. An empty held position must be resolved before automatic completion. Never send a fake match or a blank lock to the engine.
3. **Combine compatible choices.** A script for the same pair and night can supply the finish and eligible payoff. Show one row. If an explicit call differs, another headliner owns the position, or a manual edit would move, show both instructions and leave both intact. Link to the draft, pin or script. Keep the existing plan checks. Let the existing pin warning ask for a decision. Leave the pin unchanged. Changing the route, rescheduling, resetting Stan's card, fixing a warning or discarding a build cannot release a calendar entry.
4. **Complete only what is open.** Use `engine/src/ai/assist.ts` · `cardSizes`, `buildProblem`, `completeCard`, `boutsToMatches`. Pass both IDs plus any specified fields in a `BoutPlan`. A `locked` slot skips detail generation, so use it only for a complete locked bout. Recheck named positions after compaction. Use `builtCardOf`, then check the requested title by pair with `web/src/title.ts` · `bookingBelt`, `canBeTitleBout`, `setTitleBout`. Preserve manual promos via `web/src/promos.ts` · `remapPromos`, `promoReady`, `segmentsOf`. Flag lost anchors or targets. Never quietly trim one to make time.
5. **Show the difference before applying.** Identify every affected bout or promo, including any change to a declaration or payoff. Use the same rules for `cardsPanel` (including `lock`, `complete` and `finishBuild`), `cardsRules`, `planHandoff`, `completeBuilds` and delegation. Recheck the source draft when the player accepts. On stale input, a failed fit or any change outside the preview, keep the original and show the reason. Otherwise apply once through the normal draft path. Credit reserved pairings to the promoter under `noteMine` even when the proposal happens to match. Stan keeps credit for the bouts he filled. Reopening or refilling cannot add another copy.

### When something changes

Recheck on edit, Office or renewal decisions, a change of card or size, each weekly commit and reload. Show the date, people, specific restriction and next legal action. Distinguish a risk from a present impossibility. Use the player's visible facts, including `planCtx` and `unavailableWhy` for this week. Never run the future to find a warning.

| Event | Behaviour |
| --- | --- |
| Injury, suspension or absence | Keep the names and position. Show any known return date. A possible recovery is uncertain. Check the booking-stage roster again when due. If unavailable, hold the intended line beside the working card. Offer **Move**, **Change pairing** or **Release**. No automatic replacement. |
| Deal ending, departure or retirement | Warn on a renewal due on or before the engagement. Preview affected reservations before a known release or letting a contract go. Flag a confirmed departure immediately and keep the original ID even if a new hire has the same name. A return by the same ID permits rechecking. |
| Visitor, belt or size changes | Check dates left, window, Saturday-only terms, manager agreement, title eligibility, current holder, division, minutes and legal positions. Warn before using the last visit needed later. A different champion cannot inherit a reserved pairing. If the promised position vanishes on a smaller card, ask to resize or move it. Never quietly demote a bout or transfer a title flag. |
| Saturday moves | In Three Saturdays, moving June 28 from Port Quinlan to Millbrook restores Monday in Port Quinlan and removes Tuesday in Millbrook. Show both road changes beside Saturday. Compare stored stops by day and town ID. Affected entries remain on file with **Town changed** or **Date missing** even if the old cell is blank. **Accept new stops** explicitly revises the same card. A missing date needs a new date or release. A rename alone changes only the label. |
| Refusal or proposed substitute before the run | Compare the new booking with the held fields again. Show any different pairing, finish or title and require a choice. Keep the first instruction when the promoter approves a revision. The promoter can approve a different legal booking for this run. An invalid card always returns to the offending row. |
| Injury or substitution during a show | `engine/src/sim/tick.ts` · `tick` and its `effectiveCard` handle substitutions, dropped matches and cancellations. A substitution removes the stipulation and cancels the feud payoff. Leave the advertised pair and future entries alone. Report which nights changed after play. Recheck later reservations as soon as the injury is known. |

### Approval, Delegate and Play Ahead

- Check the normal rules first, including `cardsRules`, `cardManagerProblems`, `stepWeek` and the engine's `validateCards`. Check the pair on the specified card and in the reserved position if one was chosen. A date hold needs explicit review. An empty position needs a decision. A different legal booking needs **Change reservation**, **Move**, **Release** or **Run this card once**. The last choice keeps the original for comparison. It cannot overrule legality.
- Use the same review before any shortcut approves cards, including the quick call, **Approve and run**, and `delegate` via `officeRest` and `withProposal`. For a reserved week, one-week delegation previews the filled card first. If it cannot honour a hold, stop at the editable decision with work intact. Proposals discarded by `scriptedProposal` on a failed fit are never evidence of a reservation being kept.
- Check for a due reservation **before** the finish or discard callbacks in `delegationBox` and `playAheadBox`, again before `prep` in `playAhead`, then at each new week before supplying answers. On return, guard `settleOffice` against automatic acceptance of a conflicting proposal. Stop at the first due reservation even if the target lies later and the refusal checkbox is off. Respect the normal earlier stops and target. Show all reasons together on a tie. Offer **Review this week**. Run that week by hand or by reviewed delegation, then resume from the next week.
- If an earlier automated decision would give up a reserved wrestler, spend a needed visitor date or change a reserved itinerary, return that decision before accepting it. Apply this guard to Delegate too. When a completed week creates a new conflict, pause after it and link the affected date. Keep the week played.
- Check all routes before `applyWeek`, including `commitWeek` and the separate Play Ahead loop. Preserve `planStops` for pins and scripts. Scope consent to this run, week, reservation revisions, itinerary and reviewed choices. Ask again after a change affecting them or a reload. Compare choices the player can still make. Do not expose an unplayed injury roll or eventual winner. `cardsRun` combines versions of a bout across nights and cannot establish which towns got it.

### What actually ran

On the existing weekly commit compare the last intention, `WeekLog.answers.cards` as approved and what ran. Resolve the approved pair or promo to its actual card-local ID, then join each night by absolute week, day, town, card and match or segment ID. Use `match_result`, `substitution`, `match_dropped`, `show_cancelled`, `segment` events with `ran` true and title events. A date alone compares the scheduled stop to the actual show. A pairing on another card does not count. If the approved card already differs, show that change separately from a substitution during play.

In `web/src/report.ts`, `weekReport` and `matchLine` give the actual participants and result. `web/src/bill.ts` · `billOf` and `billChanges` retain Saturday's public billing. A four-night loop with one substitute reads **As booked on three nights · One substitution** with a link to each night. A clean win turning into a disqualification shows both finishes and the recorded belt decision separately. No private plan, unused finish or explanation goes to the poster, Courier or public export.

## Save contract

**One proposed addition to the web save.** Omit it until first use. All fields below are private to that save. No new fields in `World`, `WeekAnswers`, `WeekLog`, reports, career records, wins, backups' metadata or browser keys. No format bump, rules change, constants change or extra random draw.

| Field | Value and rule | Older saves or absence |
| --- | --- | --- |
| `Save.reservations?` | Array of entries. One per instruction, retained after release or play. | Read as `[]`. Leave absent on untouched saves. Never infer holds from pins, scripts or a draft. |
| `id` | Unique positive safe integer within this save. Allocate one above the largest existing ID on confirmed creation. | No entries, first ID is 1. Required on an entry. |
| `revisions` | Nonempty ordered array. First is the original. Last governs. Each edit is a complete replacement instruction or a release. | No history. Required on an entry. |
| `revisions[].at`, `kind` | Absolute decision week and one of `date`, `slot`, `bout`, `interview`, `release`. A release has just these two fields and must follow a live instruction. Array order breaks same-week ties. | Neither is inferred. Both required on every revision. |
| `week`, `card`, `stops` on each instruction | Absolute target week, `loop` or `big`, and ordered nonempty list of `{day, townId}` with engine weekday and stable town ID. One stop for a date, the approved itinerary for a booking. Classic uses `big`. | Absent on release. Otherwise required, including both stop fields. |
| `position?`, `pair?` | Engine `PositionLabel`, required for a slot. A bout requires a tuple of two distinct wrestler IDs, optionally positioned. | No position means any eligible free bout. No pair on a slot means waiting for the player. Neither on other kinds. |
| `titleId?`, `finish?`, `winner?` | Bout only. Existing title ID on a big card. Finish is `clean`, `dirty`, `dq` or `draw`. A decisive or DQ call requires a winner ID from the pair. Draw omits winner. | No title instruction, finish open, no selected winner. Adapt a draw to the existing booking convention only when building the card. |
| `speaker?`, `target?` | Interview only. Required speaker ID, optional different target ID. | No interview on other kinds. Omitted target leaves the choice open. |

### Example saved instruction

The example uses stand-in wrestler IDs. Read the real IDs from the open save.

```json
{
  "reservations": [
    {
      "id": 1,
      "revisions": [
        {
          "at": 40, "kind": "bout", "week": 51, "card": "big",
          "stops": [{"day": "Sat", "townId": "T-A"}],
          "position": "main", "pair": ["logan", "keller"]
        }
      ]
    }
  ]
}
```

### Saving and recovery

Validate independently of `answersWeek`. Check types, positive safe week numbers, chronological edits, legal field combinations, distinct IDs, ordered unique days, and the playable range when made. A changed roster, title or itinerary is a conflict, never evidence of a damaged save. Quarantine malformed entries or ambiguous duplicate IDs as whole entries. Keep the rest and the current draft. Report the affected count before accepting a repaired copy, preserve the original bytes for export and use Review 36's protected replacement path. No silent repair during preview.

Each confirmation, including undo, writes through `bookingText` and `save` with the latest draft. Keep a failed edit in memory with **Save failed** and retry or export. Never mark it saved early or overwrite a newer tab. Autosave, named save, weekly backup and private transfer carry that snapshot. A recovered career inherits only the source copy's entries. A new career starts empty. No independent calendar storage.

A final release closes the entry. Otherwise compare the target week to `world.week + 1`. Later means pending, equal means due and earlier means past. Never roll an unfulfilled entry forward. On reload, discard any unconfirmed calendar form or preview, run consent, filters and card undo. The confirmed reservation, its revisions and the edited draft survive reload.

On a rules rebuild, have `main.ts` · `rebuildSave` replay logged answers, pins and scripts without injecting reservations, then restore the validated list once. Show the comparison from the rebuilt run. `web/src/year.ts` · `archiveWeek` and `packWeek` can lose loop match IDs and promo detail. Where the retained record cannot prove the link, show **Result unavailable**. Never reconstruct a substitution from a name, or mark a missing interview as missed.

### Later work

Once P2 captures play, send private planning changes through the same writer and keep one actual result per bout. Map this field with Review 36 at P3. Historical links wait for P4 read rules and Review 15. When Review 16 is ready, link the pair and target date to its feud assessment without changing eligibility. When Review 09 is ready, compare dates, people and proposed outcomes against active terms on edit and approval. Link to renegotiation there. Keep promises, public announcements and calendar edits independent. Review 18 owns broader alternatives. Quarter and year overviews, filters by feud or belt, broad goals, tentative plans, stipulations, rest, debuts and bulk replanning remain later Review 17 work.

## Desk and card

Follow [Review 40's type and layout proposal](https://github.com/jtsmith509/payoff/blob/231b06ed3ccdd187f3119c3bd90c49a9eeebf06e/docs/superpowers/specs/2026-12-21-design-review-40.md#type-by-job). A 1952 desk calendar carries pencilled lines, a circle **and** a word on reserved dates, and a double rule under the month. Use the promotion's own names. The calendar and private notes use the light or dark desk sheet. Gold is trim. Rust or salmon marks the primary action. A warning gets a symbol and words. Facts lead, Stan's assessment goes under **Why**, routine detail under **Card notes**. Easy may show known estimates, Normal a short recommendation and Hard confirmed facts and restrictions. All three keep the same controls.

| Surface | Wide | Narrow |
| --- | --- | --- |
| Calendar | A Monday–Sunday month table with weekday headers, real day numbers, towns, Saturday or Classic, and a short state or count. Mark this week. Replace the old clipped 40 px cells with growing rows. Select a date to read its week and the running order beside it where space permits. Show **This week**, previous and next month, and **Reserved only**. | Default to the same month as a chronological list grouped by week. One full-width row per show, including the year at a boundary. Show **Road · 4 nights** or **Saturday**, the town and the hold. Selecting a row opens the dated sheet. Switch to this list whenever the grid cannot fit legible names and full targets. |
| This week and Card | Put due entries in the existing Plans area and a short line on the affected bout. Keep the main event first. At lineup widths above 840 px, use a 92 px position, flexible pair and right-aligned finish with 12 px gutters. The entire bout opens its editor. | At 840 px and below stack position and state, names and details, then finish with 4 px gaps. Reset inherited named grid areas on direct children of `.bout-row`. Keep the editor's own grid. Place **Review reservation** beside the warning, outside the bout button. |
| Editing | Keep the running order visible beside the selected entry if both fit. List only the proposed changes, then the unchanged holds by date. | Use the full-width Office sheet up to 92vh. Keep one primary action in the shared bar at 760 px and below, with clearance for the measured dock, keyboard and safe area. Put Release away from Save. |

Limit Card to 1,120 px with 20 px insets, 8 px inside the phone sheet and 16 px outer gutters. Use bundled Big Shoulders Display 800 for the main pair (28/24 px wide/phone, 1.1 leading) and sections (20 px on 24). Use Public Sans 400/600/700 for text, actions and labels, 14–15 px on 20–22, supporting text 13 on 18, short slots 12 on 16. Set dates and time in IBM Plex Mono 400, finishes in 600, 14 on 20 and 13 on 18 for narrow tables. Use relative units, wrap full names and grow rows. Keep costs, minutes, urgent dates and unresolved clashes in view. Add no font or painting bytes.

The phone shows the outstanding choice on its own line.

> Sat. Dec. 20, 1952 · Port Quinlan Memorial Hall<br>
> Lamplight Classic<br>
> Main event · Reserved<br>
> Logan vs. Keller<br>
> Choose the finish

Make each action at least 44 × 44 CSS px. Keep a 2 px focus ring with 2 px clearance. Require 4.5∶1 text and 3∶1 focus and essential marks on the actual surface. Give each actionable day a spoken date, town, card and status. Keyboard, touch and pointer reach the same detail. Close, Escape or Back returns one level to the same month, row, scroll and focus, preserving the underlying booking. An interrupted confirmed edit resumes at the saved booking step.

## Proof

These are proposed tests. Reproduce each failure before implementation. Compare the same build inputs, save, seed, difficulty and actions.

### Unit and integration tests

- **Calendar.** Check the quiet Monday, a five-week month, Saturday replacing a weekday, a moved visitor, an added outside market, the Classic, New Year, local time zones, the last legal target and one week beyond. Check a pending Office move against both the confirmed itinerary and its undo.
- **Instructions.** Round-trip all kinds, release, move and undo. Check reversed pairs, repeated names with different IDs, duplicate clicks, stale previews, slot collisions, two cards in one week, and edits in unrelated months. A settled or released instruction cannot block again.
- **Card.** Cover partial versus complete locks, one name picked, a smaller emergency card, opener and main at different sizes, both cards edited, a compatible script, a competing headliner, a protect pin, title vacancy or change, visitor restrictions, an unplaced promo, and an invalid minute string. Assert deep equality outside the accepted changes. Complete twice with no duplicate. Failed and cancelled previews preserve the exact draft.
- **Save and evidence.** Load absent and damaged data, salvage independent rows, reject a stale tab, retry a denied write, fork a previous copy and rebuild from a log. Compare a refusal, an altered finish, a later-night substitution, a drop and a cancellation against the correct night. Pack and unpack the reports. Missing proof stays unavailable. Two reloads never duplicate an entry, charge, result or award.
- **No-reservation control.** Compare the prior build with the new one for manual play, pin/script only, Stan's fill, Delegate and Play Ahead. Repeat with an omitted list, an empty list and browsing then cancelling. Compare proposals, submitted answers, stop weeks, event order, world including RNG state, money, reports and verdict. For the same approved card, a reservation and its manual equivalent must simulate identically. No new call to the booker or simulator on calendar open.

### Browser checks

| Play through | Evidence to keep |
| --- | --- |
| Road to December with eligible fixture IDs | From a half-edited October card, reserve Logan vs. Keller on Dec. 20. Move the Oct. 13–17 road encounter to Oct. 21–24. Check all affected stops, undo and reapply. Keep the Nov. 22 interview, an unrelated manual finish and the Classic main event through reload. Complete the interview when due. Let Stan fill December around the pair. Approve once and compare private instructions, Saturday bill and actual result. |
| A date, an empty position and competing claims | Stop at a date without a bout. Fill an empty held opener by hand. Try a second main event, changing the feud script, a quick fix, reset, resizing, changing the Office and declining a substitution. Check the return to the exact editor. Verify an intentional legal exception and rejection of an illegal attempt. |
| Three Saturdays and Television Bids | Move June 28, cancel then accept. Check both loop and Saturday holds. Add Port Adair. Try an exhausted visitor, an expiring deal, a departed wrestler, an injury and a new champion. Only affected rows need action. Verify the original entry after each interruption. |
| All ways to run | Use both approval routes, the main-event call, partial handoff, Delegate and Play Ahead with both pause settings, starting on a due week and before it. Include an earlier budget or TV stop and a post-approval substitution. Check no bypass, advance or charge while stopped, no repeated stop after completion and no leaked finish. Repeat without a plan and on all difficulties. |
| Recovery and layout | Interrupt the Office with held cards and an unfinished build. Retry under full storage, export, import, load a named save and recover an earlier weekly backup into a separate career. Compare both careers after further edits. Check a fresh demo and a mature promotion. Verify keyboard focus, rotation, zoom, long custom names, contrast, target size, no overlapping slot or finish and no hidden last action. |

Use both themes, 200% text and Review 35's portrait phones (320 × 568, 360 × 800, 390 × 844, 430 × 932), landscape phones (667 × 375, 844 × 390), tablets (768 × 1024, 1024 × 768) and desktop (1440 × 960). Check either side of the 840 px lineup boundary. Keep actual-size before and after views, build revision, steps and observed results. Repeat interruption and dock checks on devices. When Review 09 lands, repeat the October move with a promise and compare the terms byte for byte.

## Build order

Proposed releases under `packages/web/`. Pure readers and fixtures can start separately. **No integration into `src/main.ts` until after Version 257** and a coordinator window outside P2 capture. Take turns with the save owner for validation and recovery and the screen owner for shared UI and `test-browser/smoke.cjs`. Each playable release adds its browser cases there. New module and test names below are proposals.

| Small release | Files | Exit condition |
| --- | --- | --- |
| Read the calendar | New `src/booking-calendar.ts`, `test/booking-calendar.test.ts`. Then `src/main.ts`, `src/page.html`. | Dates, halls, existing pin and script milestones and the current draft are reachable from Feuds. Close with no booking or save mutation. |
| Hold a date | New `src/reservations.ts`, `test/reservations.test.ts`. Extend `src/save.ts`, `src/main.ts`, `src/booking-calendar.ts`, `src/hub/facts.ts`, `src/hub/calls.ts`, `test/save.test.ts`, `test/recovery.test.ts`, `test/slots-retry.test.ts`, `test/hub-calls.test.ts`. | Save, move, release, undo and recover a date. All approval paths and Play Ahead respect it before exposing the control. |
| Protect a pairing and position | New `src/reserved-bouts.ts`, `test/reserved-bouts.test.ts`. Extend `src/reservations.ts`, `src/booking-calendar.ts`, `src/main.ts`, `src/page.html`, `src/running-order.ts`, `test/held-cards.test.ts`, `test/running-order.test.ts`, `test/reservations.test.ts`. | All fill and handoff routes preserve manual work. A missing position, move of town or unavailable wrestler returns to the promoter. |
| Call the title and finish | Extend `src/reservations.ts`, `src/reserved-bouts.ts`, `src/booking-calendar.ts`, `src/main.ts`, `test/reserved-bouts.test.ts`, `test/title.test.ts`, `test/plans.test.ts`. | A title flag or finish survives fill. Changes to a champion, refusal or pinned plan get a fresh review. |
| Keep an interview | Extend `src/reservations.ts`, `src/reserved-bouts.ts`, `src/booking-calendar.ts`, `src/main.ts`, `test/promos.test.ts`, `test/reserved-bouts.test.ts`, `test/save.test.ts`. | Keep speaker, target, time and the November booking across a move and reload. Hide this choice without promo rules. |
| Compare each night | New `src/reservation-results.ts`, `test/reservation-results.test.ts`. Extend `src/booking-calendar.ts`, `src/main.ts`, `test/report.test.ts`, `test/records.test.ts`. | Private comparison reads the available weekly evidence once. Keep public output clean. Defer deeper history to the agreed writer and read rules. |

For every slice run focused tests and neighbouring browser checks on the agreed base. Before integration run `VITEST_MAX_WORKERS=1 pnpm check`, `pnpm build:web` and `pnpm test:web` sequentially on Node 22 and pnpm 10. Check the 6 MiB page limit, saved size and retry behaviour in a final-year career. The release owner reserves shared files and all numbers, merges and publishes.

# PAYOFF · Advice above the bouts

**Copy for owner review · 21 December 2026**

The [card review](2026-12-21-design-review-40.md#card) settles where the advice goes. The words below await approval. This is the running order on [main at 6e066a5](https://github.com/jtsmith509/payoff/tree/6e066a5182bb532814c2b4f0d77e776cc3bef99f). The [Home and card](2026-12-18-copy-home-card-design.md) and [Office and Courier](2026-12-18-copy-office-courier-design.md) passes set the voice and the limits on what each difficulty reveals.

[Owner choices](#choices-for-the-owner) · [Warnings](#booking-warnings) · [Time and title](#time-promos-and-the-belt) · [Attraction](#special-attraction) · [Forecast](#forecast-and-card-notes) · [Headliner](#decembers-headliner) · [Feud clashes](#your-plans-and-the-feuds-due-this-week) · [Other notices](#other-lines-that-can-appear-above-the-order)

## The opening sheet

From the [current phone example](../../../design/review-40/current/card-phone-light.png), with the proposed words. The underlined actions in the [study](../../../design/review-40/proposed/card-phone-light.png) are **bold** here. All the names and figures in this example belong to that week.

> **Tidewater Circuit** · Sept. 29–Oct. 4, 1952<br>
> **$2.25 admission · December budget $1,395**<br>
> Stan would start The Midnight Condor vs "Flash" Earl Radford next week for the Lamplight Classic.<br>
> **Choose a headliner**
>
> **Monday–Friday** · 100 of 100 min<br>
> Forecast for 5 nights · 5,823–8,010 paid · **Card notes**
>
> ⚠ **Two faces** · The crowd holds back<br>
> **Main event** · **Opener** · **Why**
>
> **+ Add a promo** · 3 min · Would run 3 min over

**Why** opens on this warning alone.

> Same side · ×0.85<br>
> Stan says, “Nobody to boo. I’d usually put a heel across the ring. I’m keeping those feuds on the bill.”

**Card notes** includes the attraction Stan left off the card.

> Special attraction · Professor Kruger is off this card<br>
> Weeks 40–49 · Sept. 29–Dec. 6, 1952 · 3 of 3 dates left<br>
> Stan says, “I’m saving those dates for the big shows.”

## Choices for the owner

| Choice | Recommendation |
| --- | --- |
| How much of the warning to print | Use **Two faces · The crowd holds back** and **Two heels · The crowd holds back**. Let the linked slot names do the locating. Print the factor once inside **Why**. |
| When Stan made the booking himself | Give Stan the last word in **Why** only for a pairing he proposed in a running feud. Keep his reason attached to those bouts even if other bouts draw the same warning. |
| What an extra promo costs | Use **+ Add a promo · {P} min · Would run {extra} min over** when it would tip the show over. The mockup says “costs a match”. Trimming minutes can be enough. |
| What counts as urgent for an attraction | Surface a last date, the final week, a date Stan would save, a short roster, a visiting star’s terms or a barred booking. Put the ordinary tour note in **Card notes**. |
| How to date the headliner | Use **{Stan} would start {pair} next week for {Classic}.** Reserve **Last start** for the real cutoff. Keep **Choose a headliner** in sight. |
| How to describe a missed week | Use **No bout or promo · Feud at risk** under today’s feud rules. Keep **Feud ends** for the older rule that ends it at once. Name both blocking feuds if there are two. |
| How to label the house | Use Home’s **Forecast for {n} nights · {range} paid**. Keep every missing town in sight and the comparison with Stan in **Card notes**. |

**Owner decisions, 21 December 2026.** The owner approved all seven recommendations above as written, one at a time:

1. **The warning.** A short line with links to the affected bouts, e.g. **Two faces · The crowd holds back** · **Main event** · **Opener** · **Why**. The ×0.85 factor and Stan’s advice sit inside **Why**.
2. **Stan’s own feud bookings.** Stan’s line “I’m keeping this feud on the bill” appears only on bouts he proposed in a running feud, even when other bouts draw the same warning.
3. **An extra promo.** **+ Add a promo · {P} min · Would run {extra} min over**, not “costs a match”.
4. **Urgent attraction notes.** A last date, the final week, a date Stan would save, a short roster, a visiting star’s terms or a barred booking show above the bouts. The ordinary tour note goes in **Card notes**.
5. **The headliner’s date.** **{Stan} would start {pair} next week for {Classic}.** **Last start** only at the real cutoff, with **Choose a headliner** in sight.
6. **A missed week.** **No bout or promo · Feud at risk** under today’s lapse rule. **Feud ends** only under the older rule.
7. **The house.** Home’s **Forecast for {n} nights · {range} paid**, with missing towns in view and the comparison with Stan in **Card notes**.

The wording is built in the Design review 40 releases after Version 257, under the release owner’s numbering.

## Reading the deck

- **Today** gives the current wording. Shared openings and endings are shown once. Braces stand for live text. Square brackets mark optional pieces. A slash between alternatives means choose the applicable one. A dash means no line or link there. A heading applies to every row beneath it.
- **†** marks a line with engine or rules figures, including calculations the page makes from them. Keep the named source, its precision, signs, singulars and level checks. Figures printed here are checks against this base. Do not put a second set of values in the copy. Week, night, town, bout, contract and price fields always come from the career.
- In source references, **web** means [packages/web/src](../../../packages/web/src), **engine** means [packages/engine/src](../../../packages/engine/src). Unqualified page functions are in [web/main.ts](../../../packages/web/src/main.ts). The running order is `desk` → `cardsPanel` → `cardEditor`. Helpers nested there are named below.
- `{Stan}` is `bookerShort(bookerName())`, with “the booker” if unnamed. `{pair}` is `{A} vs {B}` in billed order. Use `nameOf`, `classic()` for the full event, `classicShort()` for `{Classic}` (includes “the”), and the actual title, station, town and circuit. `{he}`, `{him}`, `{his}` and `{He}` mean `pro(id)` for the wrestler in question, engine `pronouns(division)` in engine text. Capitalise with `Cap`. Keep the champion’s words and the booker’s words attributed separately.
- Use `spanOf`, `buildWeek`, `nightLabel` and `saturdayWords` for civil dates. Keep the week with its span for a dated week, including a tour window in the notes. Use `price` for tickets, `dollars` for amounts already rounded that way, and **−** for a loss. House counts people, gate counts receipts.

## Booking warnings

[engine/ai/warnings.ts](../../../packages/engine/src/ai/warnings.ts) `bookingWarnings` supplies six kinds. `cardsPanel.cardWarnings` reads the card main event first, `ownedWarning` adds the booker’s exception, [web/running-order.ts](../../../packages/web/src/running-order.ts) `groupWarnings` collects matching reasons, and `warnBox` supplies the links. `refreshForecasts` updates them after an edit.

These warnings stay out of **Card notes**. Keep ⚠, the short line and **every affected bout link** together, followed by **Why**. Use `SLOT_NAMES` with `positionLabel` in display order, e.g. **Main event** · **Opener** · **Why**. Keep each distinct slot once. Keep the row marks and the targets as the order changes. Group by the full reason, never the short line alone. Today the links repeat in parentheses, e.g. “(main event, opener)”.

| Kind and today | In view | Why |
| --- | --- | --- |
| † `same-side` · “Two faces in {the slots}: with nobody to boo, the crowd holds back (×0.85). Put a face against a heel to give them a side.” | **Two faces · The crowd holds back** | Same side · ×0.85. {Stan} says, “Nobody to boo. I’d put a heel across the ring.” |
| † `same-side` · “Two heels in {the slots}: with nobody to cheer, the crowd holds back (×0.85). Put a face against a heel to give them a side.” | **Two heels · The crowd holds back** | Same side · ×0.85. {Stan} says, “Nobody to cheer. I’d put a face across the ring.” |
| `ownedWarning` adds “{booker} books it anyway: it's a running feud, and he keeps feuds on the card.” | Same line and links | Keep the factor and the line about whom to boo or cheer. Use “I’d usually put a {heel/face} across the ring. I’m keeping this feud on the bill.” For several, “I’m keeping those feuds on the bill.” |
| `refusal-risk` · “{loser}'s record says trouble about doing business. Booked to lose {the main event/on a big show}, {he} may refuse; a DQ lowers the stakes, or have {him} win.” | **{loser} may refuse the loss** | {Stan} says, “The record says trouble. A DQ asks less of {loser}. Or put {him} over.” |
| `refusal-risk` with DQ · “{loser}'s record says trouble about doing business. Booked to lose {the main event/on a big show}, {he} may refuse even on a DQ, though it lowers the stakes.” | **{loser} may refuse even a DQ** | {Stan} says, “The record says trouble. A DQ asks less, but I’d put {loser} over to avoid the argument.” |
| † `main-short` · “The main event ({m} min) is short for {A} and {B}: their work suits {lo}–{hi} minutes, and below that the bout loses some of its rating.” | **Short main event · Rating suffers** | Booked · {m} min. {Stan} says, “I’d give {A} and {B} {lo}–{hi} minutes. They need time to get the match over.” |
| † `main-short`, alternate rule only · “The main event ({m} min) runs shorter than the {slot} ({other} min); a main event plays best near {opt} (the slot's ladder, LENGTH_RULE 0).” | **{slot} runs longer than the main event** | Main event · {m} min. {slot} · {other} min. {Stan} says, “I’d give the main event about {opt} minutes.” Link both slots. Today the warning targets only the main event. |
| † `soft-blowoff` · “Ending the feud on a DQ pays off only {pct}% of what a clean one would: the feud still ends.” | **DQ ends the feud · Smaller payoff** | Payoff · {pct}% of a clean finish. {Stan} says, “That’s the end of the feud either way. I’d give them a clean fall.” |
| † `soft-blowoff` · “Ending the feud on a dirty finish pays off only {pct}% of what a clean one would: the feud still ends.” | **Dirty finish ends the feud · Smaller payoff** | Same words with the dirty finish’s own {pct}. |
| † `stale-stip` · “{stip} ran recently: the crowd has seen it, and its lift is down to {pct}%. A fresher stipulation draws more.” | **{stip} again · Smaller lift** | {pct}% of the usual lift remains. {Stan} says, “They’ve seen it lately. I’d give them a different stipulation.” |
| † `llt-headliner` · “Loser leaves town would send {loser} away for {away} weeks, past your December headliner. Have {him} win, or choose another stipulation.” | **Loser leaves town · {loser} would miss {Classic} · {night}** | Away for {away} weeks. {Stan} says, “We need {loser} for the main event. Put {him} over or change the stipulation.” |

**Figure checks**

- [engine/match/quality.ts](../../../packages/engine/src/match/quality.ts) `alignMult` returns **×0.85** for either side. The warning spells it out literally today. It is a match factor, never a percentage of the gate. `lengthRange` supplies Stan’s rounded low and high for the actual pair. [constants.json](../../../packages/constants/constants.json) selects the pair rule today. Only the alternate rule compares the longest other bout and `tOpt('main')` (20 min).
- [engine/rel/relationships.ts](../../../packages/engine/src/rel/relationships.ts) `finishFactor` gives **30% for DQ**, **60% for dirty** against clean. Preserve the warning’s comparison before stipulation adjustments. Never multiply a rating, gate or house by it. No draw blowoff. A possible refusal uses the public “trouble” band only, on the loop main event or any big-show bout. Where the stipulation bars a DQ, use “The record says trouble. I’d put {loser} over.” A draw has no loser. If a stored winner makes a draw trigger a loss warning, flag it for the coordinator.
- [engine/sim/stipulation.ts](../../../packages/engine/src/sim/stipulation.ts) `STIPULATION_RULES` supplies **Two out of three falls**, **No disqualification**, **Steel cage**, **Loser leaves town**. Keep `round(100 × stipFresh[stip])`. Falls on the loop do not fade. `LLT_AWAY_WEEKS` is **12**. `headlinerWarn` uses the planned pair and show week. Warn only if the absence covers that night.

## Time, promos and the belt

`cardEditor` writes the heading and `beltNote`. `timeOf` reads [web/promos.ts](../../../packages/web/src/promos.ts) `timeWithPromos` and `promoMinutes`. `refreshTime` updates the minutes and the bar. Keep the actual day span, **Big show · Saturday** or **{full event} · Saturday**, and both cards’ **{used}/{limit}** tab figures.

| Today | In view | Why | Card notes |
| --- | --- | --- | --- |
| † “{used} of {limit} min” | **{used} of {limit} min** | — | See ring split below |
| † Adds “ · another promo costs a match” above “+ Add a promo” | **+ Add a promo** · **{P} min · Would run {extra} min over** | {Stan} says, “Find me {extra} minute[s] in the bouts and I can fit it in.” | — |
| † “ · Cut {over} minute[s] to approve.” | **Cut {over} min to approve** after the time total | {Stan} says, “Shorten a bout or drop a promo.” Omit the latter option without editable promos. | — |
| † “{ring} minutes in the ring[, {mic} on the microphone]; {over} over/{spare} to spare.” | — | — | **In the ring · {ring} min** [**On the microphone · {mic} min**] · **{spare} min to spare** or **{over} min over** |
| “{champion}, the champion, isn't on this card: no title defense tonight.” | **{champion} off the card · No title defense** | {Stan} says, “Book {champion} and mark Title on that bout.” | — |
| “No title match on this card. Tick Title on the champion's bout to put it on the line.” | **{champion} booked · No title defense** | {Stan} says, “Mark Title on the champion’s bout to put the belt up.” | — |
| “No title match on this card. Tick Title on a bout to put the vacant championship on the line.” | **No title match · {belt} stays vacant** | {Stan} says, “Pick an eligible pair and mark Title. Give them a decisive finish.” | — |
| “The night's focus is split between the main event and the semi-final. Mark the feud to end tonight as the blowoff.” | **Blowoff · Ends the feud tonight** by the eligible choice on the Classic card | {Stan} says, “Mark the feud you mean to end tonight.” | **The main event and the semi-final share the night’s focus.** Only where both exist, per engine/ai/booker.ts `greedyBooker` → `concentrate`. |

**† Time.** `PROMO_MINUTES` is **3**, `SHOW_MINUTES_LOOP` **100**, `SHOW_MINUTES_BIG` **130**. Every draft promo counts, even when unfinished. `extra` is used plus one promo less the limit. When it fits, **+ Add a promo · {P} min** is enough. When already over, show **Cut {over} min to approve** beside the total and leave **{P} min** on the add action. Keep the cost by **Promo before** and **Promo after** as well. No add copy in a game without those controls.

**Title scope.** [web/title.ts](../../../packages/web/src/title.ts) `bookingBelt` and `carriesTitle` apply to the Saturday card after Office changes. No note when a bout already carries the title or there is no bookable belt. Keep “Champion isn't in this bout”, “Only eligible wrestlers compete for the {belt}”, “A DQ leaves the title vacant.” and “A DQ keeps the title with the champion.” beside their choices in `boutRow`. They don’t need a second warning above the card.

## Special attraction

`attractionLine`, `boutAttraction`, `attractionDates`, `attractionPct` and `neededDate` supply the note. These are the pieces used below.

- † `{dates}` today is “weeks {from}–{to}[ · {left} of {total} date[s] left]”. Use the tour’s civil date span with those weeks in **Card notes**. The count is before this week. [engine/sim/attraction.ts](../../../packages/engine/src/sim/attraction.ts) `attractionDatesLeft`, `attractionOpen` and `attractionWorked` count a worked week once, even across both cards. Omit the count when unlimited.
- † `{lift}` today is “{He}'s on the poster: about +{lift}% on the house where there's room.” Hard gives “{He}'s on the poster, so the house should come up where there's room.” In **Card notes** use **On the poster · About +{lift}% on the house where there’s room** or, on Hard, **On the poster · The house should rise where there’s room**. Keep `attractionPct`’s rounded estimate from this attraction’s appeal. It applies where advertised.
- `{ordinary}` today is “Special attraction: {name}, {hook}. {lift} This week spends one of {his} dates ({dates}).” The row’s **Special attraction** mark stays. If no open attraction is found, leave the sheet blank there.

| Today | In view | Why | Card notes |
| --- | --- | --- | --- |
| † “Special attraction {name} isn't on this card ({dates}). The booker saves {his} dates for big shows.” | — | — | **Special attraction · {name} is off this card** · {dates}. {Stan} says, “I’m saving those dates for the big shows.” |
| † {ordinary} | — | — | **Special attraction · {name}, {hook}** · {lift} · {dates}. **This week uses one date.** Omit that sentence without a limit. |
| † {ordinary} + “It isn't a big show: {booker} would save {him} for one.” | **{name} · Uses a date · {Stan} would wait** | {Stan} says, “We’ve fewer dates than weeks left. I’d save {name} for a big show.” | Same billing, lift and dates |
| † {ordinary} + “It isn't a big show, but without {him} the roster can't fill the card, so {booker} spends the date rather than save it.” | **Short roster · {name} needed to fill the card** | {Stan} says, “I’d save the date if I could. Take {name} out and I’m a bout short.” | Same billing, lift and dates |
| † Last date or last week today appears inside {dates} | **{name} · Last date** if booked with one left. **{name} · One date left** if idle. **{name} · Tour ends {date}** in the final week. Keep any booking conflict alongside. | If idle in the final week, {Stan} says, “This is our last chance to book {name}.” Drop the line about saving a date then. | Keep the full window and count once |

Use `neededDate` only for the existing shortage. The “would save” case is the other scarce date outside a big-show week. Read the **current card** when saying “off this card”. A loop omission alone says nothing about Saturday.

### A visiting star with terms

`attractionLine` today joins “In person: {name}, {hook}. {lift} {His} cut: {terms}. {finish} {He} doesn't work for the belt.”, the optional champion’s quote and “This is one of {his} dates ({dates}).” `managerReply` is a separate message above the sheet. Keep one live set of terms and one answer, including one received at this week’s Office.

| Today | In view | Why | Card notes |
| --- | --- | --- | --- |
| † {terms} is “{guarantee} a date plus {share}%[ of each gate] above {threshold}” | **{name} · {terms} · No title match for {name}** | — | **In person · {name}, {hook}** · {lift} · {dates} |
| “{He} wins, or it ends in a disqualification or a draw. A loss needs {his} manager’s word.” | **{name} · Win, draw or DQ only** | {Stan} says, “For a clean or dirty loss we need the manager’s word.” | — |
| † “{His} manager agreed to a loss tonight for an extra {fee}.” Separate reply “{name}'s manager agreed: {local} can beat {him} on {night} for an extra {fee}. Book it in the main event.” | **{night} · {local} can beat {name} · Extra {fee}**. Without the local, **{name} · Loss agreed tonight · Extra {fee}** | {Stan} says, “I’d put that one on top.” | — |
| † “{name}'s manager said no. {reason} {name} has to win, or it ends in a disqualification or a draw.” | **Manager refused · {name} must win, draw or finish by DQ** | {reason} below. {Stan} says, “I’d change the finish.” | — |
| “{champion}: ‘{He} can have the Saturdays. {He} doesn't get near the belt.’” | Belt restriction above | — | Keep the champion’s quote with the champion’s name on Three Saturdays |

**† Terms and answers.** [web/saturdays.ts](../../../packages/web/src/saturdays.ts) `bookingTerms` and `termsText` use the accepted counter if applicable. `answerFor` reads `managerAnswer` in engine/sim/attraction.ts. Use the agreed fee once. `refusalWords` supplies these reasons, with the actual first meeting and the manager’s thresholds. They go only in **Why**.

| Today | Proposed reason |
| --- | --- |
| “The manager was asked once already, and that was the answer.” | The manager already turned it down. |
| “The manager only talks about it on the last date.” | The manager only considers a loss on the last date. |
| “{local} never faced the star.” | {local} never faced {name}. |
| † “{local}'s first match with the star drew {house}; the manager wanted {required}.” | First meeting · {house} paid. The manager wanted {required}. |
| † “{local}'s first match with the star rated {stars}; the manager wanted {required}.” | First meeting · {stars}. The manager wanted {required}. |

## Forecast and Card notes

`cardEditor` currently labels the fold **Forecast details**. Rename that one fold **Card notes**. The loop total stays above it, including any gap. The longer comparison, estimates by bout and supporting reports go inside. No empty **Why** for a figure.

### House on the loop

`expectShort` takes `cardCrowd`’s short text, removes the parenthetical comparison, then appends `roadCover` from `cardCrowdRange`. Use [web/crowd-scope.ts](../../../packages/web/src/crowd-scope.ts) `roadChip` and `forecastGap` for the proposed line. `cardCrowdLine` reads the long text for the fold.

| Today | In view | Why | Card notes |
| --- | --- | --- | --- |
| † “{range} expected · {n} nights” / “{range} expected · 1 night” | **Forecast for {n} nights · {range} paid** / **Forecast · {range} paid** | — | Comparison below |
| † “{range} expected · {n} of {total} towns · No estimate yet for {towns}” | **Forecast for {n} of {total} towns · {range} paid** then **No estimate yet for {towns}** | — | Only the covered towns enter the comparison |
| † “Expected crowd with this card: about {base} on the loop[, the same draw as the booker's card]. Ranges are based on recent weeks' cards.” | Total above | — | **Based on recent weeks’ cards.** Add **Same draw as {Stan}’s card.** only for an edited card that draws alike. |
| † “Expected crowd with this card: about {mine} on the loop, against {base} with the booker's ({diff}). Ranges are based on recent weeks' cards.” | Total above | — | **{Stan}’s card · {base} paid** · **Your card · {diff}**. **Based on recent weeks’ cards.** |
| Hard, edited · “about the same draw as his card” / “a bigger draw than his card” / “a smaller draw than his card”. Long line “The office reads this loop card as about the same draw as the booker's.” or “… as a {bigger/smaller} draw than the booker's.” | **Office forecast · About the same draw as {Stan}’s card** / **Office forecast · A bigger draw than {Stan}’s card** / **Office forecast · A smaller draw than {Stan}’s card** | — | Omit the repeated sentence |
| Unavailable forecast, unchanged card on Hard, or Saturday in the running order | — | — | — |

**† Basis.** `cardForecasts` uses [engine/ai/price-forecast.ts](../../../packages/engine/src/ai/price-forecast.ts) `priceForecast` at the chosen price and [engine/ai/draw-forecast.ts](../../../packages/engine/src/ai/draw-forecast.ts) `drawFactor`. `shownCrowd`, `crowdRange` and `easyBand` choose the range. Preserve Easy’s narrower band, Normal’s Office range, the single figure when ends agree, and the rounded midpoint difference **+{n}%**, **−{n}%** or **about the same**. An unknown town contributes no estimate. Do not divide a loop total by the nights or add Saturday.

### A return after a broadcast

`tvRematchLine` is separate from the loop forecast. It reads [engine/sim/tv.ts](../../../packages/engine/src/sim/tv.ts) `freezeTv`, `AFTERGLOW`, `SPEND`, `SPEND_DIRTY` and `BUILD` with station reach. Give each affected pair its own line. Use `airName` for the network or station.

| Today | In view | Why | Card notes |
| --- | --- | --- | --- |
| † “{pair}: {station} {said}, so this bout draws {signed % in town, …} against what the office's range assumes.” With two broadcasts, “so together they make this bout draw …” | **{pair} · TV rematch draws less** / **{pair} · TV rematch draws more** | **{station} · {said}.** {Stan} says, “They’ve seen it settled. I’d change the match.” For a lift, “They’re still waiting to see it settled.” | **Bout draw against the Office forecast** · {signed % in town, …} |
| Hard · “The booker: "{town} saw {pair} {settle it/leave it unsettled} on {station} {when}."” | **{pair} · {town} saw it settled** / **{pair} · {town} saw it left open** | {Stan} says, “{town} saw {pair} {settle it/leave it unsettled} on {station} {when}.” | — |

`{said}` keeps “settled it clean”, “settled it with a dirty finish” or “left it unsettled”, then “last week” or “two weeks ago”. For two airings keep **both**, each with “({pct}% of it still counts)”. Use the combined signed result for the short line, even when the finishes differ. Keep the current rounding, omit zero towns and respect the Hard branch’s single town and airing. These figures concern the bout’s appeal. They do not revise the printed loop total.

### Inside Card notes

These lines live in the fold already. None needs a new warning or a second **Why**. Keep the current card’s order. Exclude absent pieces, including Hard’s hidden figures.

| Source | Today | Proposed Card notes |
| --- | --- | --- |
| † `cardForecast` | “The booker's forecast: best bout about {best} · average about {avg}” | **{Stan}’s forecast · Best bout about {best} · Average about {avg}**. No line on Hard or without estimates. |
| † `boutMeta`, `boutForecastOf`, `starRangeShort` | “{slot} · {A} vs {B}: [Feud, {weeks} wk · ]est. {range}[ · {heat}][ · {length}]” | **{slot} · {pair} · Feud, {weeks} wk · est. {range} · {heat} · {length}**. Keep the centre in `centreLine` on Easy where it is today. |
| Hard · `bookerWords` replaces the star estimate | “he likes this one a lot” / “he thinks it can work” / “he calls it an ordinary bout” / “he isn't sold on it” | Attribute to {Stan}. **“I like this one a lot.”** / **“It can work.”** / **“An ordinary bout.”** / **“I’m not sold on it.”** |
| † `heatAfter`, `heatLine` | “heat {now} → {after} {▲/▼/–}[ (stale)]” or “heat {now} → {after} · ends the feud” | Keep both forms. Hard keeps **the feud should build**, **the feud may cool**, **ends the feud** or silence. |
| † `boutMeta` and `boutStory` | “long for this pair (he'd book {rec})” / “rushed (he'd book {rec})” | **Long for this pair · {Stan} suggests {rec} min** / **Rushed · {Stan} suggests {rec} min**. Keep the row’s warning by its bout. |
| † `styleCall`, web/styles.ts `styleLabel`, `styleDrawText` | “Why {booker} proposed this[ · {style}]” then “[{card}: ]{proposal}” and “The office reads it as {about the same draw as / {pct}% more or less draw than / a little more or less draw than} his usual card this week.” | **{Stan}’s reasons** [**· {style}**]. Keep the actual proposal under its card. **Against {Stan}’s usual card · {comparison}**. Easy gives the percentage or parity, Normal the words, Hard the proposal alone. |
| † `cardCrowds`, web/styles.ts `crowdLine` | Easy “{town} (Smart {grade}, {smart/mark-leaning}): {finishes} on the {card} card {lowers/lower} demand there by about {cost}%, against {plain}% in an ordinary town.” Then “Effects on each town's demand, before the card's draw, the town's popularity and a sellout: not changes to the final attendance.” | **{town} · Smart {grade} · {taste}**. **{finishes} on the {card} card · Demand down about {cost}% · Ordinary town {plain}%**. Once, **Actual attendance also depends on the card, local popularity and available seats.** |
| `cardCrowds`, web/styles.ts `crowdHeard`, `crowdLine` | Normal “{town} {wants a decisive finish/forgives a screwy finish}: {finishes} on the {card} card will cost {more/less} there than in an ordinary town.” | **{town} · {finishes} on the {card} card cost {more/less} than in an ordinary town.** Match the verb to the count. Keep Normal’s wait until the town is read. Hard has no figures or comparison. |
| † `promosLine` without the promo rules | “On the microphone: {speaker}[ (Talk {grade})] on {target}[; …].” | **On the microphone** then one **{speaker} (Talk {grade}) on {target}** per targeted promo, omitting an unknown grade. |

**† Forecast sources.** [engine/ai/forecast.ts](../../../packages/engine/src/ai/forecast.ts) `boutForecast` and `heatForecast` supply stars, recommended minutes and heat. Use `q4` and `starText` on the best and mean midpoints, `starRangeShort` for bout ranges and `heatLine`’s two decimals and arrows. Town percentages use engine/econ/town.ts `townFinishCost` and web/styles.ts `houseOff` to one decimal. Keep `{proposal}` verbatim from `d.notes` for the proposed cards, including the style choice, premises and finish reasons. It comes from engine/ai/booker.ts `greedyBooker` → `book`, engine/ai/style.ts `styleNote` and engine/ai/finishes.ts `finishLine`. It describes Stan’s original proposal even after edits.

## December’s headliner

`desk` → `showLine` → `officePriorities` → `officePriority`. This is the first eligible Office line, outside the first-week guide, when there’s no live headliner plan. It can give way to a more urgent call. Keep **Choose a headliner** on the sheet in all three cases. No duplicate in **Card notes**.

| Today | In view | Why |
| --- | --- | --- |
| † “Coming up · December's headliner: {pair} should start {this week/in week N} to be ready for {Classic}.” | **{Stan} would start {pair} {this week/next week/in {dated week}} for {Classic}.** If due now at the cutoff, add **Last start · {dated week}**. | {Stan} says, “Work them together every week from then and I reckon they’ll bring the most heat into {Classic}.” **Last start · {dated week}** if later. |
| † “Coming up · {Classic} is {n} week[s] away: choose its headliner.” The formatter also has “this week”. | **{Classic} · {n} week[s] away** | {Stan} says, “The feud’s already running. I’d keep {pair} together for {Classic}.” |
| “Plan December: choose the feud to headline {full event}, and the office will track what it needs each week.” | **{full event} · {night}** | The Office follows the feud week by week. |

**† Timing.** `headlinerCandidates` uses `toClassic` and engine/ai/forecast.ts `heatPath`. Keep the first actual candidate. For a new pair, `start` maximises projected heat going in. `lastStart` is the event week less `BLOWOFF_MIN_WEEKS` (currently **4 completed weeks**). For a running feud the countdown is event week less the week being booked. The priority currently stops before the event week. Use `headlinerTiming`’s real blocker and freshness when relevant. If blocked, keep **{block} · Can’t start {pair}** beside the date. The shortlist still owns the projections. Choosing the bill’s headliner alone never guarantees the blowoff goal.

## Your plans and the feuds due this week

`desk` → `plansStrip` → `planClashes` with `planCtx`. [web/plans.ts](../../../packages/web/src/plans.ts) `planText` names the commitment. `unavailableConflict`, `planConflicts` and `scriptConflicts` supply the lines below. `withScriptConflicts` lets one script warning stand for the plan. These are separate from `bookingWarnings`. Keep the **pair or name, show date, conflict and offered fixes** together, once per plan. No conflict goes in **Card notes**.

| Today · `planText` with `showName` | In view |
| --- | --- |
| “Keep {pair} going until {show}” / “End {pair} at {show}” | **{pair} · Keep going until {show}** / **{pair} · Blowoff at {show}** |
| “Headline {show} with {pair}, ending it there” | **{pair} · Main event and blowoff at {show}** |
| “{name} doesn't lose through {show}” / “Give {name} a clean win by {show}” | **{name} · Protected through {show}** / **{name} · Clean win by {show}** |
| “checked when you finish the card or hand it off” / “· this week [✓]” / “· on track ✓” | **Checked when the card’s finished or handed off** / **This week [✓]** / **On track ✓**. Keep **Unpin**. Add ✓ only once the plan has been checked. |

Today `{show}` is the named Classic or “the week {n} big show”. Use its named show and civil date. The following short lines sit **after** that commitment. Actions in bold are the existing fixes, only when offered. No action link for a missing bout unless the game supplies a way to book it.

| Today | In view | Why |
| --- | --- | --- |
| “{name} {reason}, so {A} and {B} can't be booked together and this plan can't be kept.” Single name ends “so this plan can't be kept.” | **{name} {reason} · Pair unavailable** / **Plan can’t be kept** for a departure | {Stan} says, “I can’t book them together this week.” For a departure, “I’d make another plan.” |
| “{pair} is booked to end tonight, but not as the main event.” | **Blowoff below the main event** · **Make it the main event** | {Stan} says, “You wanted this one on top. Swap the two bouts.” |
| “The card ends {pair} now, before your plan's show.” | **Early blowoff · Feud ends this week** · **Keep it going** | {Stan} says, “I’d keep them going and save the blowoff for {show}.” |
| “{A} and {B} aren't booked together this week, so their feud ends: it keeps only while they have a match or a promo together each week.” | **No bout or promo · Feud at risk**. Under the old rule, **No bout or promo · Feud ends**. | {Stan} says, “Give them a bout or let one cut a promo on the other.” |
| † “{A} and {B} haven't started their feud, and this is the last week it can start: a blowoff needs {min} weeks, so if it doesn't start this week it can't end at {the Classic/its show}[, and the Classic loses its headliner].” | **Last start this week · Blowoff at risk** or **Last start this week · Headliner at risk** · **Book this pairing** | {Stan} says, “I need {min} full weeks before {show}. We can’t miss this one.” |
| † “{pair} can no longer be ready for {the Classic/its show}: started now it would have {left} of {min} weeks. Choose another headliner/Move the blowoff to a later show.” | **Too late · No blowoff by {night}** | **{left} of {min} weeks available.** {Stan} says, “I’d choose another headliner.” Otherwise “I’d move the blowoff to a later show.” |
| “{pair} is booked tonight but not as its blowoff.” | **Booked · Blowoff missing** · **Make it the blowoff** | This sets a clean finish and ends the feud. |
| “{pair} isn't booked to end tonight.” | **Blowoff due tonight · Missing** · **Book it as the main event** if offered | {Stan} says, “Check Feuds first. If they’re ready, put them on Saturday’s card and mark Blowoff.” |
| “{name} is booked to lose to {opponents}[ on both cards].” | **Protected · {name} loses to {opponents}[ on both cards]** · **Put {name} over** | {Stan} says, “You promised {name} wouldn’t lose. I’d change the winner.” |
| Adds “{others} {is/are} protected too, so one of your plans has to give.” | **Both protected · {name} loses to {others}**. Keep **Put {name} over ({others} then lose[s])**. | {Stan} says, “Switch the winner and you break the other plan. I’d change the pairing.” |
| “This is the last show for {name}'s clean win, and {he} isn't booked[ to win clean].” | **Clean win due · {name} off the card** / **No clean win for {name}** · **Give {name} the clean win** when available | {Stan} says, “It has to be clean tonight.” Keep the cost **({opponent}, protected too, then loses)** right on the fix. |
| † “{pair} has run {built} week[s], so it can't be blown off here: a blowoff needs {min}. Move the blowoff to a later show, or run this week without it.” | **{built} of {min} weeks · Blowoff blocked** · **Reschedule the blowoff** | {Stan} says, “We’re short of time. Move it to a later show or run this week without it.” |
| “{A} and {B} aren't booked: this week's script has {beat}.” | **Pair missing · Off script** · **Book this pairing** | **This week’s script · {beat}**. {Stan} says, “Put the pair on the card first.” |
| “The card strays from the script: this week's script has {beat}.” | **Off script · {planned result} due** · **Book it as scripted** [**Re-plan from here**] | {Stan} says, “I can put the planned finish back.” If the alternative exists, “Or keep this result and I’ll lay out the rest again.” |
| Either start warning can add “{block}: end that feud first.” | **{block} · Can’t start {pair}** with the deadline. Suppress **Book this pairing**. | {Stan} says, “End that feud first.” For two, “Both feuds have to end first.” |
| `reschedulePlan` · “That layout is gone.” / “There's no big show left that {pair} would be ready for.” / “{other pair} is laid out in those weeks; remove or move it first.” | **Layout gone · Can’t reschedule** / **No later show in time** / **{other pair} booked · Dates clash** | For the clash, {Stan} says, “Move the other feud or take it off first.” No reschedule action where it can’t work. |

- `unavailableWhy` gives “has retired”, “was released”, “has finished {his} tour of the territory”, “has left the promotion”, “is a special attraction, in the territory from week {from}”, “has worked all {his} dates”, “is leaving the promotion this week”, “is being released this week”, “is suspended”, “is out of town, {return}” or “isn't fit to work this week”. Keep the real reason and return date. A week out needn’t cost the December pairing.
- [web/feud-table.ts](../../../packages/web/src/feud-table.ts) `blockedWords` gives “{A} is still feuding with {C}[, and {B} with {D}]”. `{beat}` is “{winner} beat {loser} clean/by DQ”, “{winner} beat {loser}, dirty” or “{A} and {B} go to a draw”. Use the actual script, including a different winner, with both card names where needed.
- † `planCtx` supplies `BLOWOFF_MIN_WEEKS`. [engine/rel/feuds.ts](../../../packages/engine/src/rel/feuds.ts) `feudWeek` lets a declared feud lapse after `FEUD_LAPSE_WEEKS` (**3** counted idle weeks), with pauses. A grown feud can fade with heat. A drop is definite. Only the earlier `heatWeek` alone ends a feud on one idle week. Keep the warning’s current trigger. The player should never be told a lapse is certain from an omission alone under the newer rules.

### Planned endings

`cardsPanel.weekChoice` puts `plannedEnds` above a finished card. While building, `planHandoff` supplies the preview below the builder. Keep each card and slot with the named pair and **Keep it going** in reach. No **Card notes** copy.

| Today | In view | Why |
| --- | --- | --- |
| “The booker plans to end a feud/{n} feuds this week: {pair} ({card} {slot})” | **{Stan} would end {pair} · {card} {slot}** · **Keep it going** | {Stan} says, “I’ll hold off on the blowoff this week.” |
| “You end: {pairs}.” / “Kept going at your word: {pairs}.” | **You end · {pairs}** / **You kept these feuds going · {pairs}** (one, **You kept this feud going · {pair}**) | — |

## Other lines that can appear above the order

### Admission and the Office priority

`showLine` keeps **one** Office priority, with its existing destination. Where `short` exists, the player sees it today and the full words remain available as a description. Otherwise `officePriority` uses “This week ·”, “Coming up ·” (except for a deal), “Heads up ·” or no prefix. These are alternatives to the headliner line. Keep the priority order. Leave **Why** off a simple date or target. Keep immediate costs, the action and deadlines outside **Card notes**.

| Source and today | In view | Why or Card notes |
| --- | --- | --- |
| † `officeLine`, `admissionOf`, web/saturday.ts `admissionText` · “{price} admission” or “Saturday admission {price} · road {road}” | Keep the exact price link and **December budget {amount}** when set | Neither |
| † `autoOfficeLine` from web/opening.ts `officeLine` · “Ticket {price}, as last week” / “Ticket {was} → {price}, the office's suggestion” [“Saturday {was} → {price}”] | Keep the prices and **Change** | Neither |
| † `officeCalls`, `visitorWords`, `bidsWords` · “sign {names}”, “release {names}”, “turn {names}”, “no December budget”, “budget changed”, “announce the {belt}”, “accept the pilot”, “decline the pilot”, “take the show off the air”, “week {n}'s Saturday in {town}”, “take {name}'s counteroffer”, “ask {name}'s manager to put {local} over”, “counter {offer}: {term}”, “stay with Channel 6”, “take {offer}'s offer”, “a Saturday in {market}, week {n}” | Keep the actual Office calls on the link. Use **accept the trial broadcast** / **decline the trial broadcast** and civil dates for Saturdays. | Neither |
| `officePriorities` · “{Saturday’s/the Classic’s} main event: {pair} is on the bill.” With no main, “{show} this Saturday in {town}: once the office is settled, book its main event.” | **{show} · {pair}** or **{show} · {town} · Main event open**. Keep **Book it** / **Book Saturday’s main event** as offered. | Neither |
| † `officePriorities`, `dealEstimate` · “{name} · Deal ends Week {n}” and “Estimated value · {amount or range}/week” | **{name} · Deal ends {dated week}** · **Open {name}’s file** | **Card notes** keeps the estimate. Easy gives the figure, Normal the range, Hard none. |
| † `officePriorities` · “{towns} {was/were} under a third full[ at {price}] last week.” | **{towns} · Under a third full last week[ at {price}]** · **Compare visits** / **See the gate** | Neither |
| † `officePriorities` · “{name} · Below market rate” and “{n} weeks · Loyalty slipping” | **{name} · Below market rate · Loyalty slipping** | **Why** · Below market for {n} weeks. {Stan} says, “I’d look at a raise.” |
| `officePriorities` · “{pair} is going stale: its heat is draining. End it at a big show.” | **{pair} · Going stale · Heat falling** · **Open Feuds** | **Why** · {Stan} says, “I’d finish it at a big show.” |
| † `championPriorities` · “There's still no championship: announce it at next week's Office.” / “Crowning night: choose who meets for the {belt} in Saturday's main event.” / “Crowning · {date}” / “The {belt} is {vacant again/still vacant}: it can be won at week {n}'s show.” | **No championship · Announce next week** / **{belt} · Choose Saturday’s pair** / **Crowning · {date}** / **{belt} vacant · Next chance {night}** | Neither. Keep **See the candidates** where offered. |
| † `championPriorities` · “The first defense: {champion} puts the {belt} on the line this Saturday.” / “{champion}'s first defense is at week {n}'s show, {next week/in n weeks}: build a challenger.” | **{champion} · First defense due {night}** · **See the challengers** | **Why** for a future defense · {Stan} says, “I’d build a challenger.” |
| † `beltPriorities` · “Vacant title · this Saturday” / “Vacant title · {date}”. Full text adds “the last chance” on the final Saturday. | **Vacant title · {night}** [**Last chance**] | **Why** · The {belt} can be won in Saturday’s main event. |
| † `beltPriorities` · “May's Saturday decides the run: it has to gross {gate}, and the champion needs Star Power {n}. The ticket price is set at the Office.” | **{night} · Gate needs {gate} · Champion needs Star Power {n}** | **Why** · Set admission at the Office. |
| † `satPriorities` · “{visitor} · {date/this Saturday}” / “The Saturday after the tour decides the run: who headlines it, where, and the price.” | **{visitor} · {night}** [**Last date · Ask about a loss** when `lossOpen`] / **Tour over · {night} decides the run** | **Why** · Set the towns and counteroffer at the Office when available. After the tour, “The main event, town and admission count.” |
| † `satPlanCard`, `satBoutText` on Easy · “The Office's plan ({plan}): {pair}, {winner} wins {finish} on top of Saturday's card, the rest of {booker}'s card as he booked it.” | **{plan} · Saturday main event · {pair} · {winner} wins {finish}** · **Book it as the plan does** / **Booked** | **Why** · The plan puts this pair on top and moves the displaced wrestlers down the card. |
| † `tvPriorities` · “You answered {station}'s offer at the Office.” / “{station} carries its first broadcast this week. After the cards you choose what it airs.” / “{station} decides [on another season] at the end of {this week/week N}. {stationLine}” / “September's big show is this Saturday: it needs to gross {gate}.” | **{station} · Offer answered** / **{station} · First broadcast this week · Pick after the cards** / **{station} · Decision {dated week} · {renewal target}** / **{night} · Gate needs {gate}** | **Card notes** keeps `stationLine`’s broadcast count, audience, counted average and judging period as available. Keep the stated target and deadline in sight. |
| † `bidsPriorities` · “The letters · answer {this week/by date}” / “You answered the networks at the Office: {bidsWords}.” / “{market} · this Saturday” / “Every ending needs the Classic to gross {gate} this Saturday.” | **The letters · Answer by {night}** / **Networks · {bidsWords}** / **{market} · {night}** / **{Classic} · Gate needs {gate} this Saturday** | **Why** for the new market · {Stan} says, “I’d put the faces they know on top.” If nobody’s known, “We’ll draw the hall’s minimum whoever goes on top.” |
| † `satPriorities`, `bidsPriorities` and web/plan-status.ts `planStatus` · “{plan} · switch plans/behind/the last call”, otherwise “{plan}[ · on track/out of reach][. {fix}]” or the Office’s specific reason | **{plan} · {status}** and any last booking or date | **Why** keeps the actual `satWhyText` / `planWhyText` and remedy. **Card notes** keeps the available `satCheckText` / `planCheckText` figures. |

### Premises

`premiseDeskBox` reads `premiseReads`. The pair, premise controls and fit stay together. No **Card notes** duplicate.

| Today | In view | Why |
| --- | --- | --- |
| “Premises this week” · “{pair} sold as {premise}” / “no premise” · “{fit} · {the booker's pick/your pick/you cleared the booker's {premise}/no premise}” | **{pair} · {premise/No premise} · {fit} · {Stan}’s pick/Your pick**. If cleared, **You cleared {premise}**. | “A premise is set when a feud opens. To sell another new pairing on one, choose it when you start the feud on the Feuds tab.” becomes **Choose the premise in Feuds when you start the feud.** |
| “Not booked against each other this week: it opens only if they are.” | **Pair not matched · Premise won’t open** | {Stan} says, “Book them against each other to get it started.” |
| † web/premise.ts `openingWords` · “A strong fit opens stronger: its first week builds {pct}% more heat.” Otherwise “… the crowd buys it from the first week.” | **Strong fit · More opening heat** | Easy · First week builds {pct}% more heat. Otherwise {Stan} says, “They’ll buy it from the start.” |
| † Same function · “A weak fit opens weaker: its first week builds {pct}% less heat. It can still be built from there.” Otherwise “… the crowd takes a while to buy it. It can still be built from there.” | **Weak fit · Less opening heat** | Easy · First week builds {pct}% less heat. {Stan} says, “It’ll take time, but we can build it.” |

Use engine/rel/premise.ts `PREMISE_OPEN` through `openingWords`. Fair fit adds nothing. Keep **No premise**, **Back to the booker’s** and **Take it off** as offered.

### Bookings that stop approval

Keep these reasons visible at the affected choice or in the bar, with the current **Go to it** or **Fix the card** destination. **Why** is for extra advice only. No **Card notes** entries. The bar is separate from the grouped warnings.

| Source and today | In view | Why |
| --- | --- | --- |
| `cardsPanel` · “No match available. The shows will be cancelled unless two wrestlers in the same division can work.” | **No match · Shows face cancellation** · **See free agents** | {Stan} says, “I need two who can work in the same division.” |
| `cardsPanel` · “{booker} couldn't book cards the rules allow this week, so his proposal can't run as it stands. Change the cards until they can: build the card yourself, or add a bout. ({fault})” | **{Stan}’s card can’t run · {fault}** | {Stan} says, “Try building the card yourself or adding a bout.” |
| † `planHandoff`, `completeBuilds` · “The {card} card has a length to fix first (whole minutes, 1 to 60). Nothing was handed off.” / “The {card} card runs {over} minutes over its show. Cut it first. Nothing was handed off.” | **{card} · Fix the length · Nothing handed off** / **{card} · Cut {over} min · Nothing handed off** | Keep the actual minimum by the field. |
| web/rejection.ts `handoffAlert` · “{reason}. Nothing was handed off; your cards are as you left them.” | **{reason}. Nothing handed off. Cards unchanged.** | — |
| † `cardsRules.problem` → `cardStatus` · “{n} length[s] to fix” / “{over} min over on the {card} card” | Keep both, including both cards if over. `minutesWords` gives “Whole minutes, 1 to 60.” or “Whole minutes, {floor} to 60: {kind} runs at least {floor}.” at the field. | — |
| `cardsRules.promoBlock`, web/promos.ts `promoReady` · “A promo on the {card} card needs a {speaker/focus/tone/place}.” | **{card} promo · Choose {speaker/focus/tone/place}** | — |
| `cardsRules.managerBlock`, web/saturdays.ts `cardManagerProblems`, engine/sim/attraction.ts `managerProblems` · “{name} works the Saturday only on a Saturday week.” / “{name}'s manager hasn't agreed to a loss: book a win, a DQ or a draw instead, or ask the manager at the Office.” | **{name} · Saturday only · Change the loop** / **Loss barred · Book {name} to win, draw or finish by DQ** | Offer **Ask at the Office** only when the manager will hear it. |
| `cardsPanel` on the other tab · “Call {night} main event first, or delegate it, to run the week.” / “Finish building the {card} card, or let the booker complete it, to approve.” | **Main event open · Call or delegate** / **{card} unfinished · Finish or hand off** | — |

### Guide and first Saturday

Keep the first-week guide and dismissible tips separate. No move to **Card notes**. Instruction stays with its target, longer teaching stays in the guide’s help. `laterTip` takes the following from [web/coaching.ts](../../../packages/web/src/coaching.ts) `later`. Keep **Got it** and Easy’s advice only on Easy.

| Today | In view | Why or existing help |
| --- | --- | --- |
| `cardCoach`, web/guide-copy.ts `guideCard` · “Card ready · {action}” / “{action}” / “{booker} can book the remaining {n} bouts.” | Keep the applicable guide line, including “the remaining bout” for one. | Keep **Who books the rest?** with `basics.card`, the actual locked count or completed order and Easy’s advice on newcomers and visiting dates. |
| “A major show” · “Saturday has its own bill. The road card and Saturday can have different headliners. Approval covers both.” | **A major show · Approval covers both cards** | The loop and Saturday can have different headliners. {Stan} says, “Check both running orders before approval.” |
| “A championship opportunity” · “A title bout can crown a champion. A draw or disqualification leaves the belt where it was, even if vacant.” | **Title bout · Draw or DQ leaves the belt as it stands** | {Stan} says, “Check the title mark and choose a decisive finish to crown someone.” |

## Where the sheet ends

The main-event call and the open bout have their own advice. Keep it at the choice. These are cross-checks against accidentally moving it into the sheet’s **Card notes** or counting it twice.

- `cardsPanel.builderView.callView` uses `warnNodes` on the actual call, including the selected blowoff. `dropStaleCall` and `restoreHeldCards` supply “{pair} is no longer the main event; {booker}'s new pairing is below.” Keep **Main event changed · Call the new pair** on the call. † Its `call-estimate` can include the loop comparison, Saturday’s own house or the Classic’s seats and sellout gate, plus heat and Star Power where shown. Never substitute these for `expectShort`.
- `builderView.warningNodes` puts `whyNot` first. † “Book it in whole minutes, 1 to 60.” / “{stip} needs {min} minutes.” / “A time-limit draw needs {min} minutes.” / “That puts {used} minutes in the ring; the show has {room}[ after the {n} promo(s) already set]. Shorten this bout or an earlier one.” / “The main event changed; call it again.” Keep these blockers and their destinations in reach. Use web/finishes.ts `minutesFloor`, `STIPULATION_RULES` and `DRAW_MIN_MINUTES` at the actual choice. Leave **Choose winner**, **Choose finish**, **Choose length** and the feud call as steps.
- † The builder also has `lengthAdvice` (“Long for this pair” / “Rushed”, the stamina, minutes and star comparison where shown), web/towns.ts `repeatAdvice` (repeated result and heat cost), `settledWords` (clean blowoff and reduced draw), `warningNodes`’s “{weeks} … short of a blowoff” or “aren't in a feud” with the actual Road star goal, and `offScriptLine` (“Week {n} off script”). The picker’s **Two faces**, **Two heels**, **Settled** and **No blowoff** come from web/matchup-warnings.ts `matchupWarning`. Keep these in their current contexts. None is an extra `warnBox` kind.
- `cardCrowds` puts the spoken town note on its bout. `crowdCall` can show it above a builder. Keep web/styles.ts `crowdSay`’s “{town}'ll take a DQ/a dirty finish/a draw.”, “{town} usually gives us some leeway.” and “{town}'s had enough.” in the booker’s voice. `hisIdea` and web/ideas.ts `ideaReason` supply “I'm keeping it anyway: {reason}” where earned. Keep the figures in **Crowd forecast** there. On the finished sheet the figures belong to **Card notes**.
- `boutRow` keeps web/story-goals.ts `VACANT_FINISH` at the finish choice. “A clean or dirty win takes the belt. A DQ, draw or no contest leaves it vacant.” `finishReview` and `omissions` in web/running-order.ts belong to review, including a run of DQs. Neither produces a warning above the bouts.

The proposed words change no rule, forecast, eligibility, difficulty or saved fact. Approval covers wording only.

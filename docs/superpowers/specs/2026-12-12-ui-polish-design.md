# UI polish, first pass: shared controls, three pictures and six marks — design

Status: written 2026-12-12 from the owner's direction and the accepted mockups
(https://claude.ai/artifact/VVDMp2FND917SixaytyNss, v2). It is built only after the
feuds release ships.

## Why

The game asks the owner to make one decision after another, and the page doesn't
always answer the three questions that follow each one: what changed, what can I do
about it, and what happened when I clicked. The causes are visible on any screen:

- Buttons that do different jobs look alike, and one that is pressed looks like one
  that is merely chosen.
- Figures that set something, figures that forecast and figures that report all use
  the same type.
- Dragging a bout or double-clicking a tile selects text.
- Numbers the owner has to compare (a hall's crowd against its size, ratings across
  lengths) come as prose, so the eye has to do the arithmetic.

This pass makes the controls and the type consistent first, then adds three small
pictures and six marks where the comparison is the point. The owner wanted one
reaction from the championship result: a screen that is satisfying to read because
it is clear.

## Goals

1. **Five control kinds, each with a full set of states.** Every button on the page
   is one of these kinds, and its look matches its job.
2. **A type rule the builder can apply without asking** (below).
3. **Selection follows intent.** Dragging or clicking a control never selects text.
   Report text, figures, tables and names can still be selected and copied.
4. **Completion is separate from selection.** A commit finishes something, and the
   page shows that it is finished. A choice made before committing is a draft. A
   disclosure is open or closed.
5. **The Office price rows are recomposed** (the road row below; the Saturday row the same way, with two toggles, section 3a):
   - a price stepper;
   - the forecast at the difficulty's precision;
   - a comparison against a named baseline;
   - one Forecast details disclosure.
6. **Three pictures:**
   - a house-fill strip (Office, Books and the nightly result);
   - a minutes plot on the booking card;
   - a shared-scale Star Power bar in the finish table.
7. **Six status marks**, used the same way everywhere they appear.
8. **Each difficulty keeps exactly its precision.** A picture never shows Hard a
   figure that Hard's text withholds.

## Non-goals (this pass)

These belong to the second pass:

- road-town crowd pictures;
- the ticket for the next show;
- the Inbox empty tray;
- the TV station map;
- the result illustration and the dossier W/L strip.

The net-against-baseline bar in Books was raised in the owner's visuals note but not
settled; it is also left for the second pass. No engine, balance or rules change is
part of this pass, and no copy is rewritten except where a label changes because its
control changed.

## Anti-goals (failure even if it works)

- **A picture that implies more precision than the text.** Examples: a forecast
  bracket on Hard, or a dot drawn where the game gives a range.
- **New fonts in this pass, or Big Shoulders spreading into tables and forecasts.**
- **A colour or face written into a component** instead of read from a token: it would
  block the art direction that follows.
- **A control reachable by mouse but not by keyboard or touch**, or one that is
  smaller than 44px on touch.
- **A horizontal scroll at 390px**, or a figure that splits from its label when it
  wraps.
- **Marks that need a legend to read.** Each mark carries a word where its icon could
  be read two ways.
- **Color alone carrying state.**

## Constraints

- **Fonts stay as they are in this pass:** `--display` (Big Shoulders) and `--body`
  (Public Sans). No new font files. The art direction that follows (Parking lot 76) may
  change the palette and the fonts; this pass reads every colour and face from tokens so
  that change is a token swap, not a rebuild (the owner's order, 2026-12-12).
- **Icons come from the existing set** (art.ts `ICONS`). A mark that needs a new
  glyph draws it in the same stroke style, at the same size, as an inline SVG.
- **Controls extend the existing token set** (page.html ~1606: `--raised`, `--hover`,
  `--pressed`, `--ink-line`, and `button.primary` / `.secondary` / `.ghost` / `.link`
  / `[aria-pressed=true]`). They don't replace it.
- **Light and dark themes both work.**
- **The pictures are SVG drawn in the page code**, like the existing occupancy grid
  (`occupancyGrid`, main.ts ~5497). No chart library is added.
- **Every element the browser suite reads keeps its id**, or the check moves with it
  in the same commit.

## Approaches

- **A. Restyle in place.** Same structure on every screen, with new CSS for the
  controls and type. This is the cheapest option, but it leaves the Office row's
  dropdown, two disclosures and prose comparisons exactly where they confuse.
- **B. Recompose the screens, shared controls first** (the owner's pick). Define the
  control kinds, states, type rule and marks once. Then rebuild the Office row, card
  review, weekly results and Books around them, adding the pictures where a
  comparison is the point. Costs more, but each screen is rebuilt once, against one
  vocabulary.
- **C. A component library first.** Extract a full set of widgets, then migrate every
  screen. This is the most uniform result, but it puts weeks of plumbing ahead of
  anything the owner can see, and it touches screens this pass doesn't need.

B was chosen: it fixes the screens the owner uses every week, and the shared parts
come out of those screens rather than ahead of them.

## What gets built

### 1. Shared controls

**The five kinds:**

| Kind | Job | Look (from the mockup) |
|---|---|---|
| Commit | Finishes something: Run the week, Lock bout, Sign | Filled, the strongest weight on its panel; at most one per panel |
| Secondary | Does something reversible: Open the file, Add a bout | Raised outline |
| Quiet | Filters, sorts and view switches (as in the mockup), and a lesser alternative beside a commit: Skip, Not now | Small outline, no fill until hover |
| Disclosure | Opens or closes a panel in place | Text plus a chevron that turns; `aria-expanded` |
| Record link | Goes to another screen or record: a wrestler's name, a town | Underlined on hover and focus; reads as a link |

Choices that stay chosen (a winner, a length, a filter) are Secondary or Quiet buttons with `aria-pressed`; that is their selected state. The Office's "Review cards" moves to a screen and commits nothing (D180), so it becomes Secondary; the commit look is kept for buttons that finish something *(my call)*.

**The states for every kind:** default, hover, pressed (while the pointer or key is
down), selected/open, focus, and disabled.

- A commit is never "selected". When it has done its job, the thing it finished
  shows that, and the button goes away or disables with a reason.
- A disclosure's selected state is "open".
- Focus is always visible and is the same ring on every kind.
- Disabled controls say why, in a title or the line beside them, wherever the page
  says so today.

**Selection rules:**

- `user-select: none` on controls and drag surfaces:
  - every button kind;
  - the card board, bout slots and the lineup;
  - tabs;
  - the price stepper.
- Text stays selectable in reports, the paper, figures, tables, inputs, and names in
  running text.

**Draft versus done:**

- Picking a winner, a length or a finish in the builder is a draft. The option shows
  `aria-pressed`, and nothing else changes.
- Lock bout is the commit. The running-order row then reads `Locked` with
  the lock mark (who wins is on the line beneath and in its detail; amended by I322), and focus moves to the next bout (as in the mockup).
- Run the week is the commit for the week. The pages already show its result.

### 2. Type

The owner's rule, verbatim:

> Keep the selected ticket price in Big Shoulders. Set forecast outputs and
> comparisons in bold Public Sans with tabular numerals. Use Big Shoulders elsewhere
> when a figure is the main setting or the headline result. Keep shared headers,
> tables, forecasts, and repeated values in Public Sans.

| Surface | Big Shoulders | Public Sans |
|---|---|---|
| Office price row | Price in the stepper | Crowd, gate and change |
| Books | Cash on hand | Net, payroll and town comparisons |
| Booking | Headline result on a finished card | Forecasts, finishes, minutes and budget |
| Show results | One leading result | Supporting figures |
| Header | Payoff wordmark | Cash, date and next show |

- **Outputs** (forecasts and comparisons) are bold Public Sans at 18–20px, with
  `font-variant-numeric: tabular-nums`.
- **Each output is a unit with its label** ("2,140 paid on the loop"), so a wrap
  never splits a figure from its words: `white-space: nowrap` on the unit, with
  wrapping between units.
- **One headline figure per surface.** A screen with two Big Shoulders figures has
  broken the rule.

### 3. The Office price row

The current row (main.ts ~8239) is a minus button, a `<select>`, a plus button,
`roadConsequence` prose, a `priceChange` note and two disclosures. The new row:

- **Stepper:** minus, the price in Big Shoulders, plus. The dropdown goes away. The
  price list and `stepPrice` stay as they are.
  - Keyboard: the minus and plus buttons as today, plus arrow keys on the price
    itself (`role="spinbutton"` with `aria-valuetext` as "$2.25").
  - Touch: 44px targets.
- **Forecast,** at the difficulty's precision. The figures are the ones
  `roadConsequence` gives today, set as outputs. Verify the units against the live
  game; don't trust the mockup's labels.

  | Level | Shows |
  |---|---|
  | Easy | The central crowd, "paid on the loop", and the gate range, "loop gate" |
  | Normal | The crowd range, "paid on the loop", with no gate figure (Normal doesn't give one today) |
  | Hard | Last week's actual crowd at last week's price, labelled as last week, with no comparison |

  Each figure is the week's loop total (engine `price-forecast.ts`), and its label
  says so.
- **Comparison,** shown only when the draft differs from the current price, on Easy
  and Normal:
  - It reads `$2.00 → $2.25 · about N fewer paid than at $2.00` (or "more").
  - The baseline is the forecast at the price in force now (last week's price), never last week's actual crowd.
  - On Normal, it compares the range midpoints and says "about".
  - On Hard, only the price change shows (`$2.00 → $2.25`).
- **One Forecast details disclosure** replaces the two disclosures (`#price-assumptions`
  and the hall rows). It holds:
  - the assumptions text as today;
  - each town's house-fill strip (section 4);
  - the rent table (`#price-halls`, "Paid seats needed to cover rent"), as in the mockup.

  The rent warnings stay outside it and always visible, as they are today: a money
  warning is never hidden behind a disclosure *(my call)*.

  It is closed by default. It opens by itself only where `price-assumptions` opens
  today (a short goal).
- **Kept as they are:** `#price-down`, `#price-up`, `#price-attendance` and
  `#price-change`. `#price` moves to the stepper's value element.

### 3a. The Saturday price row (Three Saturdays, Television Bids and any game under the admission rules)

The owner's pick (2026-12-12): **a stepper with toggles**, matching the road row. The
`#sat-price` dropdown (main.ts ~8264) goes away.

- **Two toggles** (Quiet buttons with `aria-pressed`), side by side above the stepper:
  - **The office's price** (`$X`): the office prices each Saturday on its record there,
    as the dropdown's first option does today.
  - **Same as the road** (`$X`): Saturday follows the road price.
- **The stepper**, the same component as the road row (minus, the price in Big
  Shoulders, plus, `role="spinbutton"`), over the same price list (`satPrices`). Stepping
  makes it the owner's own price and releases both toggles; pressing a toggle sets the
  stepper to that toggle's price.
- At most one toggle is pressed; none is pressed when the owner has set a price of their own.
  The stepper always shows the effective price, so `#sat-eff` ("= $X") is no longer
  needed as a separate figure *(my call)*.
- **The lines under it stay as they are** (`#sat-expected`, `#sat-line`, `#sat-note`,
  `#sat-office`, the Saturday lines and the gate goal), set as outputs by the type rule.
  `#sat-range` and `#sat-why` move into the same single Forecast details disclosure as
  the road row's.
- The ids the browser suite reads (`#sat-price` for the value, `#sat-row`) stay, or
  the checks move with them in the same commit.

### 4. House-fill strip

A horizontal bar for one night or one town: 0% to 100% of the hall's capacity.

- **The fill** is the paid share of the house (actual, where a night has run).
- **The forecast bracket,** on the same scale, is a thin mark spanning the forecast's
  low to high share. If the high end reaches capacity, the bracket runs to the end
  and is drawn open, meaning "could sell out". Easy and Normal only.
- **Which range** *(my call, from goal 8)*:
  - In the Office, Easy uses the narrowed band its details already use (`easyBand`,
    `EASY_NARROW`), and Normal uses the full per-town range from `priceForecast`.
  - In Books, the bracket is the stored range that Books' text already shows for that
    night, so picture and text agree.
- **The label** sits beside the strip, never inside it: "1,620 of 2,000 · 81%". Its
  text carries the figure, so the strip is never color-alone.
- **The color** is the crowd tone already used by `#trend-occupancy`. There's one
  fill color; it doesn't change with good or bad, and the label says which.

| Where | Shows |
|---|---|
| Office → Forecast details | Easy and Normal: forecast bracket only, per town at the draft price (no fill: nothing has happened). Hard: each town's last actual fill, labelled with its week *(my call)* |
| Books → Circuit returns (`books-visits`), each town row | That town's last actual fill, with its forecast bracket when the level shows forecasts |
| Nightly result | The night's actual fill, with no bracket |
| Hard, everywhere | Actual fills only; never a bracket |

### 5. Minutes plot

It sits on the booking card's minutes step (main.ts ~9074), above the minute buttons,
and uses the same lengths the buttons offer (`lengths`, or `drawMinutes` for a draw).

- One column per length, with minutes on the x axis and projected stars on the
  y axis.
- **Easy:** a dot at the projection's centre (Easy's text gives the centre) and a
  vertical range from `starRange(f)`.
- **Normal:** the vertical range only, with no dot, because Normal's text gives only a
  range *(my call, from goal 8)*.
- **Hard:** nothing to plot, because the buttons show no rating. The plot doesn't
  appear; the ideal/tired/rushed words on the buttons carry it.
- **Highlights:** the selected length is filled, and the booker's call is ringed.
  "Ideal" is marked under its column.
- **The time budget:** a light band shows the lengths that would put the card over
  its minutes, using the figures the builder already computes for its time line (`otherMin`, `room` and `hardRoom`, main.ts ~8816 and ~9303). A length goes into the band when `otherMin` plus that length is more than `room`,
  the same test behind the time line's "N over", so the picture and the text agree.
- **Interaction:** clicking a column picks that length, the same as its button. The
  buttons stay as the keyboard path, and the plot is `aria-hidden` because the
  buttons carry the same facts.

### 6. Finish table: the Star Power bar

The words at main.ts ~9038 ("the full swing", "half the swing", "a fifth of the
swing", "none: nobody wins") become a short bar for each finish.

- The bars share one scale, so they compare at a glance *(my call)*:
  - Before a winner is picked, they show each finish's share: Clean 1, Dirty ½,
    DQ ⅕, Draw 0.
  - Once a winner is picked and the cell shows the amount (`spText(swing(...))`),
    they show the amounts.
  - Full length is the largest value in the table, so a 2–0 falls win that moves
    more than Clean still fits.
- Hard has no Star Power column, so it has no bar.
- The words stay beside each bar.
- The Clean, Dirty and DQ names stay written out.

### 7. Six marks

| Mark | Icon | Word or detail | Where it shows |
|---|---|---|---|
| Booked this week | ticket | "Booked" | Roster rows |
| Locked | lock | "Locked" (detail: who wins; I322) | Running order |
| Winner | check | Beside the winner's name | Card review, results |
| Contract attention | memo | The deadline, as "W45" | Roster, Office, the wrestler's file |
| Same side | two alignment marks (new glyph) | "Two faces" / "Two heels" | Card review, on the bout |
| Action due | bell | Count or "Due" | Inbox, tab labels |

- **Contract attention** uses the rule the Office's deal line already uses: a deal that
  runs out within four weeks (main.ts ~7324). The mark reads "W45" (the owner's word);
  its hover and focus detail says "deal runs out in week 45". The Underpaid badge and
  its fold stay as they are, beside the mark *(my call)*.
- **Action due** marks the items the Office's priority list already raises for an
  answer this week (renewals, offers, letters that need a reply). The bell and a count
  go on the tab where each is answered *(my call)*.
- Marks are 16px inline SVG with text beside them.
- Hover and keyboard focus show the same detail (a title and an
  `aria-describedby` line), never hover only.

### 8. Checks and verification

- **Unit tests** for any pure function added, such as the comparison text, the strip's
  shares and bracket ends, and the plot's scale. Each level's wording is tested the
  way price-row.ts is tested today.
- **Browser checks:**
  - the stepper by keyboard and touch;
  - Hard shows no bracket and no plot;
  - Lock moves focus to the next bout;
  - no text is selected after dragging a bout.
- **By eye,** with screenshots:
  1. two consecutive weeks on the Office, card review, weekly results and Books, at
     desktop width;
  2. the same at 390px;
  3. one keyboard-only pass through a week.

## Order of work

1. Controls, states, selection rules and type, applied across the four first-pass
   screens.
2. The Office price row.
3. The house-fill strip, in the Office, then Books, then the nightly result.
4. The minutes plot and the Star Power bar.
5. The six marks.

## Left to the builder

- Exact colors, weights and spacing within the tokens and the type rule.
- The SVG geometry of the strip, plot and bar.
- How a disabled commit gives its reason, where the page doesn't already say.
- Whether a mark's word is visible or visually hidden where space is tight at 390px.
  It is visible wherever it disambiguates.

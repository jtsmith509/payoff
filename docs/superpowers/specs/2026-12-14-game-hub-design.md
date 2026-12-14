# The game hub: a home screen, a frame, and decisions as calls

Designed with the owner on 2026-12-14, one question at a time. Step 1 of four (below). Page only: the engine, its rules,
balance and saves are unchanged.

**Approved (the owner, 2026-12-14).**

**Amended 2026-12-14 after the design review** (owner: "Apply the hub amendments, then resume Task 5"):
- the phone rule is 760 px;
- panels that host a desk are page-wide, and the builder never goes in a panel;
- changing the Office keeps the call (`reopenOffice`);
- the week button has two lines that say what pressing does;
- the Inbox carries no unread count;
- step 1 has no change figures;
- heat is shown through one helper that respects Hard.

The amended passages say so.

**Amended again after the 0.66.0 playtest review** (owner: "Approve A, B and C"): §11, the week model (one obligation
list, rows that point at the thing, one plan check, typed forecasts, keyed notices and one current main event). It
lands after the trust pass and before step 2.

## Intent

The owner, looking at This week: "This still feels very much like a website form, and not a viable AAA game yet." The
reference games: "the prime sports games from EA like Madden and NCAA football, Baseball Manager on PC, SimCity,
Civilization, Democracy, Pandemic on iPad."

Why the page reads as a form today: it is one long scrolling document of headings, paragraphs and controls; decisions
are form controls (radio buttons, steppers, a greyed-out submit button); rules are sentences full of numbers; people are
absent from the screen where decisions are made; and the art lives on other screens.

What the reference games share: a central board you return to, a frame around it with one big end-turn button,
decisions you hold and play like cards, television-style presentation for big moments, and figures in pop-up panels.

The owner chose a **franchise home screen** (the Madden hub) as the central board: "I want B, franchise Home Screen.
The circuit and grids can be pages or [tabs] on it." The rule for everything that follows: **"Let's plan on always going
back to a central hub."**

Success: a player opening a week sees the people, the night, the money and what needs them at a glance; makes each
decision from a card without scrolling a form; presses one button to run the week; watches the night; and lands back on
the hub. Nobody should describe it as a website.

## The four steps

Each step ships on its own and is designed with the owner before it's built. This document designs step 1 in full.

1. **The hub and the frame** (this document). A home screen; a top bar with Run the week; tabs; slide-over panels; the
   fight-poster look on the frame and, through shared tokens, on every page. Pages keep their contents.
2. **Decisions as cards.** Each Office decision is rebuilt as a proper call card and panel (in step 1 the panels host
   today's Office sections unchanged).
3. **The pages, one at a time, in the new look:** Card, Roster, Feuds, Circuit, Books, Inbox, and the Progress page
   (task #319, paused until step 1 sets the style). Each page moves into components as it is redesigned.
4. **Television-style big moments:** Saturday night and the Classic, together with BACKLOG 82 (the television
   show's production screen, the network's notes as scouting, and a noticeable bump for stars who make it on TV).

## Owner decisions (2026-12-14)

- The central board: B, the franchise home screen (over a territory map or a feud web).
- The look: **A, the 1952 fight poster** (over a modern broadcast look). Mockups: `design/hub/` (poster-desk,
  broadcast-desk, phones). My call, stated to the owner: borrow the broadcast look's big bold numbers and its bright Run
  the week button.
- Tapping a call: **A, a panel slides over the home screen** (over going to a page, or opening in place). On a phone, a
  sheet from the bottom.
- After Run the week: **B, the player goes through the night and then comes home** (over the result replacing the
  hub's big panel, or results only in tiles). "Let's plan on always going back to a central hub."
- How it's built: **B built the C way.** A new frame in Preact around today's pages; each page moves into components as
  step 3 redesigns it. The owner asked whether a full rewrite in a framework (C) is the proper thing for scale; the
  answer given: C is the right end state, a one-shot rewrite is the wrong path to it. "Yes, let's do it. Let's take the
  time to get it right. Nobody is expecting this."

## Goals

- One home screen every week shows: the main event as a face-off, this week's calls, and the state of the promotion
  (top star, hottest feud, gate, the big date, the Courier).
- One primary action in the frame at all times: the top bar's button, labelled with the next thing the week needs.
- Every decision reachable from a call card; every panel, page and result leads back to the hub.
- The fight-poster look on the frame, the hub and the panels, and its tokens on every existing page so nothing looks
  like the old site beside it.
- At 360 × 800 on a phone: the hub's night line, face-off and the first call's title above the week button and the
  bottom bar, no sideways scroll.
- The frame is Preact components with pure, unit-tested view models; old pages sit inside it unchanged.

## Non-goals

- Redesigning any page's contents (Card, Roster, Feuds, Books, Inbox): step 3.
- Rebuilding Office decisions as new cards: step 2. Step 1's panels host today's sections.
- Television-style Saturday night: step 4. The run flow keeps today's scenes.
- Any engine, rule, balance or save-format change.
- New information: the hub shows nothing the page doesn't already show at the same difficulty (one exception, the
  promotion's Prestige, is called out below).
- Week-on-week change figures that need history the save doesn't keep (that is the Progress design's weekly record).

## Anti-goals (a failure even if it works)

- A week that runs without the player calling the main event or handing the week over on purpose (the rule of the
  shipped Call the main event design).
- Office business that must be answered (the Channel 6 offer, a renewal) skipped because it's in a list.
- Two primary buttons competing on the hub.
- A place in the game with no way back to the hub, or a back route that loses work in progress (a build, a panel's
  unsaved edit).
- The hub telling more than the page does at the same difficulty.
- Old browser checks deleted to make the suite pass instead of migrated.

## Approaches considered

**How it's built** (owner: "B built the C way").
- A. Restyle the current page: new tokens, a Home tab, the old header, tab strip and bottom bar restyled. Cheapest and
  safest, but the scrolling page and the bottom bar stay, so it repaints the form instead of replacing it.
- B. A new frame around today's pages: top bar, tabs, hub and panels new; pages inside unchanged until step 3.
  *Chosen, built in components (below).*
- C. Rewrite the interface in a framework at once. The right end state, but weeks with nothing to show while ~390
  browser checks are rewritten.

**The look** (owner: "A"): A, the 1952 fight poster; B, a television broadcast look.

**Where a call opens** (owner: "A"): A, a panel over the hub; B, a page; C, in place in the calls column.

**After Run the week** (owner: "B"): A, the result replaces the hub's big panel; B, through the night, then home; C,
results only in the tiles.

## The design

### 1. The frame

The frame is everything around the page's content, on every in-game screen (`screen` is `play` or `end`). The title,
New Game, Load and draft screens keep their own layouts, restyled by the tokens (§7).

**Top bar** (replaces `masthead()`, main.ts:3211). Left to right:
- The crest (opens the promotion card, as `#mast-crest` does today), the promotion's name, the week and dates
  (`#mast-dates`), and the next big show (`#next-show`, `#next-bill`), kept as today's elements and ids.
- Stats, in the display face: cash; the scenario's countdown (`#mast-bids`, `#mast-tv`, `#mast-sat`, `#mast-belt`, the
  champion countdown or "To the Classic", whichever applies today); and the **promotion's Prestige as a number**
  ("Prestige 1,240"). Its week-on-week change waits for the Progress design's weekly record: the engine's week summary
  has `prestigeBefore` and `prestigeAfter`, but the page's saved week report doesn't keep them, and adding them would
  be a save-format change (a non-goal here).
  Prestige is the game's prime metric. It is already an unbounded standing value of 0 or more (Formula Spec §1.2,
  `Promotion.prestige`, engine `dev/ratings.ts` `prestigeWeek`), so it is never shown as a letter or on a 0–100 scale.
  It is public (`o.prestige` in the interaction map), so it reads the same at every difficulty. The page today shows
  only the championship's Prestige (a separate 0–100 value); this is the promotion's. *My call, after the owner's
  question of 2026-12-14 ("shouldn't it be era agnostic and unbounded?"); approved with this doc.*
- A **menu button** (☰) holding Save as… (`#save-as`), Feedback (`#feedback-open`) and Main menu (`#to-menu`), with the
  same ids and behaviour. The difficulty and territory (`#mast-level`) and style (`#mast-style`) move into it as text.
- **The week button** (§4), the frame's one primary action.

The top bar is sticky on wider screens. On phones (760 px and narrower, the approved mock's rule; the old pages keep their own 640 px rules; *amended*) it shrinks to the crest, week, cash and
Prestige; the countdown, menu and week button move to the bottom bar.

**Tabs** (replace `nav.views`, main.ts:3273): Home, Card, Roster, Feuds, Circuit, Books, Inbox, Office.
- **Home** is new (§2). It replaces This week as where the game opens and returns.
- **Card** is today's Cards step (`cardsPanel`): the running order, the builder, Book a Feud. *My call:* the Card tab
  opens the desk at the Cards step whatever the engine's current step is, and says so in one line when an earlier step
  (a renewal, the Office) must be answered first, with a link to that call.
- **Roster, Feuds, Books, Inbox:** today's views, unchanged inside.
- **Circuit:** *my call:* in step 1 it shows the circuit world card's content as a page (the towns), plus a link to the
  calendar, which stays in Feuds until step 3 redesigns Circuit as the territory map.
- **Office:** today's `ownerPanel` as a page: the standing settings (prices, talent, budget adjustments). It's where a
  player goes to change something no call is asking about.
- The week tab's "due" mark moves to Home (the count of open calls). The Inbox carries no count. Mail never needs an answer, and the save holds no unread state *(amended)*.

On phones the tabs become a bottom bar of five: Home, Card, Roster, Feuds, More. More opens a sheet with Circuit,
Books, Inbox, Office, and the menu's items. The week button sits full-width above the bottom bar.

The bottom action bar (`actionBar`, main.ts:690) leaves the frame. Each page's primary action moves either to the week
button or into the page's own content; secondary actions sit in the page (§6).

### 2. The home screen

Three areas, as in the mockup: the **big panel** (the night), **this week's calls**, and **tiles**. Desktop: big panel
and calls side by side, the tiles in one row of five beneath. Phone: big panel, calls, then the tiles two across with
the Courier full width.

**The big panel** shows the week's main event, the one the shipped call is about (the Saturday's on a big week, the
Classic's on its week, the loop's otherwise):
- The night: "Saturday night · Oct. 4 · Harbor City arena · 4,000 seats" (from the card's venue and date as the
  call's heading words them today).
- A face-off: the two portraits (busts), names, side and style, "VS". On a feud's planned end, "Stan ends the feud
  tonight" with Keep it going, as the call shows today.
- Chips: the feud's heat, the ticket price, the card's crowd per night at the player's level (`cardCrowd`).
- Actions, by the week's state:
  - Before the engine reaches the Cards step (a renewal, or the Office owed: week 1's opening price, the December
    budget, Channel 6, a visitor, bids): *my call (builder check)* the big panel shows the night (venue, date, the arena
    painting) and "First: <the owed call's title>" *(amended)*, with no face-off and no crowd figure, since the booker's
    card doesn't exist until the Office is answered. Its one button opens the owed call (styled secondary, §4).
  - Before the call: **Call the finish** (opens the call's panel, §3), **Book every bout myself**
    (the Card tab, empty builder, as `#call-book-all`), link **Different pairing or format** (as `#call-change`), and
    the Delegate… menu. *My call (builder check):* every big-panel button is styled secondary; the week button is the
    hub's only primary, so "Call the main event" there and "Call the finish" here never compete.
  - After the lock: "Your call: Condor over Tully by pinfall", with **Change the card** (the Card tab). The big panel
    also carries what today's Ready screen shows: the receipt (`#receipt`), the `#revise-*` links and Start the week
    over (`#restart-week`), so pressing the week button runs straight from the hub without losing them *(my call,
    builder check)*.
  - A drawn call reads "Your call: Condor and Tully to a draw". The line comes from the call's record (`callRecordOf`),
    the Courier lead's source *(amended)*.
  - A card the player booked bout by bout (no call): "Your card", with **Change the card** *(amended)*.
  - Delegated: "Stan's card", with **Take it back** where today's page allows it.
  - On phones the big panel drops **Call the finish**, which duplicates the week button below it. It folds Book every
    bout, Different pairing and Delegate… into one **Other ways** disclosure *(amended)*.
- The arena painting behind, darkened at the top for the night line.

**This week's calls** lists every decision the week holds, most urgent first, each as a card: a portrait or an icon, a
title, one line, and its buttons. Kinds:
- **Owed** (must be answered before the week can go on): the engine's current step's decision when it needs an explicit
  answer: renewals (`renewalPanel`), the broken-finish step, the Office when `officeOwed` is true (the opening price, the
  December budget week, the Channel 6 offer, the commission, a visitor, a bids ask), the broadcast pick
  (`broadcastPanel`), refusals (`refusalPanel`), recovery (`recoveryPanel`), and the main event's call. Owed cards carry
  a red "Needs an answer" stamp. The main event's own call is stamped "Your call" and isn't counted in Home's badge
  *(amended)*.
- **Waiting** (owed later this week, not answerable yet): an owed decision the engine's step order hasn't reached
  (e.g. the broadcast pick before the card is locked, or the Office while a renewal or the broken finish comes first,
  *amended*). Shown greyed with "after the card" or similar, so the player sees
  the whole week. *My call:* the step order is the engine's and doesn't change.
- **Optional** *(rules: my call, builder check)*: each shows only while its condition holds, so the list empties on
  its own:
  - the underpaid, one card per person, while they are short or sore (`underpaidList`'s condition);
  - the ticket prices, only on a week the office's suggestion differs from last week's price;
  - the December headliner shortlist from week 40 (`headlinerPanel`) until a headliner plan exists;
  - **your plans**, when a plan has a warning or a fix (`plansStrip` and its fixes).

  Optional cards have **Open** only, no quick answers, so nothing needs remembering in the save. Opening one and
  changing an answer the Office already took goes through `reopenOffice()` *(amended)*. At the Cards step that is
  today's `changeOffice()`, which holds the call and the built bouts and restores them; before it, it is
  `changeAnswer('owner')`. The Office becomes owed again and shows as an owed call ("Office changes not confirmed ·
  Confirm them to go on") until the player confirms it. Optional cards
  never block the week unless the player starts such a change.
- Home's badge counts **owed** calls only.
- When nothing is owed or optional: "Nothing needs you this week. The office has it in hand."

The list is one pure function, `callsFor(state) → Call[]`, with a unit test per kind. Each `Call` names its panel, its
stamp, and its order.

**The rest of today's This week** *(placement: my call, builder check)*. Nothing is dropped:
- The week turn (road scene or program page) and the takeover intro: a strip above the big panel, folded to one line
  on phones as today (`foldLine`).
- Last week's line and review, with the guide's results coach: the Courier tile opens them; the guide's coach shows
  on the hub while the guide is at "result".
- Play ahead's recap: a strip above the big panel, like the week turn *(amended)*.
- The Saturday slip box, the office priority, the premise box, the plan card and the manager's reply: in the panel of
  the call they belong to (the call's, the Office's), as they sit in the desk today.
- `weekFeudPanels()` (the scenario goal, the Classic strip, the three questions) and `goalsPanel()`: the big-date
  tile opens them in a panel.
- `weekSteps` (Deals › Office › Cards › …): a thin step strip under the top bar, since it shows where the week stands.
- The storage warning, unsaved, start and test notices: a banner row under the top bar, as today above the tabs.

**Tiles** (each opens its page or card when tapped):
- **Top star:** the roster's highest Star Power, portrait, the figure as the Roster shows it at the player's level.
- **Hottest feud:** the two faces, the names, and a heat bar and figure as the Feuds view shows it. All three surfaces
  (the tile, the big panel's chip and the Feuds view) go through one helper, `heatShown`. On Hard it gives the grade and
  arrow, with the bar snapped to the grade's band. A feud the booker drops this week is left out *(amended)*.
- **The gate:** the weekly gate lately (as the Office's status line words it) and a small column chart of recent weeks
  from `game.reports`.
- **The big date:** the next big show or the Classic: the belt art, the weeks to go, and its state (headliner chosen or
  not, from the headliner plan). A count of feuds that could carry it is the headliner shortlist's visible length,
  counting only feuds that exist on the date and are old enough *(amended)*. In a scenario run the scenario's goal takes this tile (its goal line, as the goals
  panel words it).
- **The Courier:** last week's headline and photo (`frontPage`'s title and `courierPhoto`). Tapping opens last week's
  results.

Step 1 shows no change figures *(amended)*. Change over time waits for the Progress design's weekly record (step 3), so
that all change figures arrive together, from one record.

The hub is one pure view model, `hubModel(state) → HubModel`, built from the same functions the pages use, so no figure
can disagree with its page.

### 3. Panels

A panel slides in from the right over the dimmed hub (desktop, full height), or up from the bottom as a sheet at 760 px and narrower *(amended)*. A panel that hosts a desk (the current
step's, the Office) is as wide as the page's layout, `min(940px, 100vw − 48px)`. Today's sections switch layout on the
viewport, so a 480 px panel on a wide screen overflows them. The call's panel, measured to fit, is 480 px. The builder
never goes in a panel: at the Cards step the desk is the Card tab. The panel slides or up from the bottom as a
sheet (phones, up to 92% of the height). One component, `Panel`, for every call.

- Built on a native `<dialog>` opened with `showModal()`, so focus is trapped and the hub is inert. It is a separate
  element from the shared `#file-dialog`; a wrestler or world card opened from inside a panel stacks above it, as
  native dialogs do.
- Header: the call's title and ✕ (`#panel-close`). Escape closes it. Closing returns focus to the call card that
  opened it.
- **In step 1 the panel hosts today's section renderers unchanged:** the Office panel (`ownerPanel` and its sections,
  with `#confirm-owner`), the call (`callView`, with `#call-lock`), `renewalPanel`, `broadcastPanel`, `refusalPanel`,
  `recoveryPanel`, `headlinerPanel`, `underpaidList`. Their buttons, ids, rules and engine answers are untouched.
- Answering closes the panel and returns to the hub, with the commit line (`commitNote`) shown on the hub and announced
  in `#announcer`.
- **Answering the Office after it was taken as it stands** goes through `reopenOffice()` *(amended)*: at the Cards step
  it is `changeOffice()`, which keeps the call's picks and the built bouts, and before it, `changeAnswer('owner')`.
- **Lifecycle** *(amended)*:
  - A panel whose call is gone closes to Home with the commit line. Examples: the call locked inside it, or the
    December plan made.
  - No id appears twice while a panel is open.
  - A tap within 600 ms of a panel opening is ignored.
- An unconfirmed edit in a panel (a price changed, not confirmed) closes without a prompt and survives in
  `game.draft`, as drafts survive navigation today; the call shows "not confirmed" until it is *(my call, builder
  check)*.
- **Off-step views** *(my call, builder check)*: the Office page, the Card tab and the call's panel, opened when the
  engine is past their step, are read-only views of the answer as taken, with an explicit **Change** button that runs
  `reopenOffice()` for the Office and `changeAnswer('cards')` for the Card *(amended)* and says what it reopens ("Changing the office reopens it; the week waits until you
  confirm"). Opened before their step, they say what comes first, with a link to that call. Visiting never changes an
  answer. The builder extracts the call's view from `cardsPanel` (main.ts:9696) into a function both the panel and the
  Card tab use; its behaviour and ids don't change.

### 4. The week button

One button in the frame, always the primary. Its label and action come from one pure function,
`nextAction(state)`, with a unit test per case, in the engine's step order:

| State | Label | Action |
|---|---|---|
| The engine refused an answer | "Answer: That won't work" / the engine's message | opens the step's panel |
| An owed call at the current step | "Answer: Renewal — Sid Tully" (the call's title) / its line | opens that call's panel |
| More than one owed | "Answer 2 calls" / "First: <title>" | opens the first |
| A plan stop waiting | "Answer: Your plans" | opens the plans panel at `#plan-ask` |
| The card breaks the card rules | "Fix the card" / the reason | the Card tab, at the blocking row |
| The main event not yet called | "Call the main event" | opens the call's panel |
| Called, or the player's own card, with a broadcast pick to follow | "Approve the card ▶" / "then the broadcast pick" | approves the card |
| Called and locked, or delegated, at Run | "Run the week ▶" | runs the week (`commitWeek`) |
| Results open | what comes next, as the results page words it: "On to Week 12 ▶", "Review 1953 ▶", "See the season's verdict ▶", "See how it ended ▶", "Back to this week ▶" | `continueFromResults`, then Home |
| Year review due | "On to the new year ▶" | as today's review panel's continue |
| End of the run | hidden; the finale's own actions stay |

*Amended:* the button has two lines, the label and a smaller line saying what pressing does or where it stops (after
the slash above). A change of label is announced. No state leaves it disabled: a blocked card says why and goes
there.

The double-tap guard (`guardBar`, `strayPress`) moves to the week button. Plan stops (`#plan-ask`) and the Show File's
first opening keep their behaviour.

### 5. The week's flow and the hub rule

- Run the week → plan stops if any → the Show File first after a big show, as today → the **results screen** in the
  frame: today's `resultsScreen()` (scenes, Courier, week in review), tabs hidden, the week button reading what comes next ("On to Week 12 ▶", *amended*). The results screen's own Books and Inbox links stay.
- "On to next week" → `continueFromResults` → **Home**, with the new week's calls and the commit line.
- **Every in-game route leads back to Home:** `afterChange()` sets the view to Home where it set `week` today; Escape on
  any tab returns to Home (where it returned to This week); every panel closes to Home; the Card tab's lock or run
  returns to Home with the commit line.
- A build in progress is never lost by going Home: Home shows "Card in progress · Continue" on the big panel, and the
  Card tab resumes it (the resume rule, check 174).
- Play ahead and delegated weeks run as today and land on Home.

### 6. Pages inside the frame

Today's views render inside the frame unchanged, through one bridge component (`Legacy`) that mounts the DOM node an
existing screen function returns. Their own action bars become an in-page row at the end of the content (same buttons,
same ids, not sticky), except where the week button takes the action over (`#run-week`, `#approve-run`, `#results-continue`
become the week button's actions; their ids move to it).

### 7. The look

The fight poster, from the mockup:
- Paper: cream card stock (the existing `card-stock` scene art, multiplied over the paper colour). Ink: navy. Accents:
  rust red and gold, as in the painted art.
- Type: Big Shoulders Display for headings, figures and buttons; Public Sans for text; Old Standard TT for the Courier's
  headline. Figures big and bold, in tabular numerals.
- The top bar: a navy band, gold rule, red under-rule. The crest: a red roundel with a gold ring.
- Tabs: folder tabs on the paper. Panels and tiles: handbill frames (a 2 px ink border, an inner rule, a hard offset
  shadow). The primary button: rust red, gold edge, hard shadow, stamped capitals. Secondary: ink outline.
- The hub's portraits in a cream border with a slight sepia; "VS" in red with a cream outline.
- Changes: green ▲ for a rise, red ▼ for a fall.
- **Night version** *(my call)*: navy stock with cream ink and the same red and gold, following the system setting as
  dark mode does today. Both versions pass WCAG AA contrast for text, checked by a unit test over the token pairs.
- **Tokens first:** the look is a new token set in `page.html`'s `:root` (light and night), and today's tokens (`--bg`,
  `--surface`, `--ink`, `--accent` and the rest) are remapped onto it, so every old page takes the paper and inks
  without its markup changing. Old pages are allowed to look plain until step 3; they must not look broken.

### 8. How it's built

- **Preact 11.2.0**, pinned exactly (MIT; its licence text joins the page's licence block beside the fonts', and
  `third-party/`). No other runtime dependency. Components in TSX under `packages/web/src/ui/`.
- esbuild: `jsx: 'automatic'`, `jsxImportSource: 'preact'`; tsconfig and ESLint extended to `.tsx`. The output stays one
  file, inside the 6 MiB page budget (`PAGE_BUDGET`).
- **The bridge:** `render()` (main.ts:2486) keeps its job but renders the Preact tree into `#app` instead of
  `replaceChildren`. The frame, hub, calls, panels and tiles are components. Old screens and sections are mounted
  through `Legacy`. Focus restoration (`focusAfter`, `newDecision`), the file dialog, help cards and the stale-tab panel
  keep working, each with a browser check.
- **State in step 1** stays where it is (main.ts module variables). Components receive view models from pure functions
  (`hubModel`, `callsFor`, `nextAction`, `frameModel`), each unit-tested in vitest. *My call:* no state library in step
  1; step 3 revisits it when pages move into components.
- Motion: panels and sheets slide in 180 ms; none when `data-motion="off"` or `prefers-reduced-motion`.

### 9. Accessibility

- Keyboard: every call, tile, tab and button reachable in order; the week button comes first in the tab order after
  the brand, and there's no new shortcut (Ctrl/⌘+Enter keeps its builder meaning) *(my call, builder check)*.
- Panels: focus moves to the panel title on open and back to the opener on close.
- Tap targets at least 44 × 44 px on phones.
- The commit line announced in `#announcer` as today. Stamps and changes never colour alone (text and arrow).

### 10. Old saves and other paths

- No save change. Any save loads onto Home in its current state: an owed step shows as an owed call, an open results
  screen shows the results, a build in progress shows "Card in progress".
- The first-week guide: its steps (the opening price, the call, run the week, how it went) point at the hub's call
  cards and the week button instead of the desk *(my call)*; `reconcileGuide` follows.
- The demo site and pinned builds: unchanged mechanics; they take the new frame like any build.

### 11. The week model *(amended after the 0.66.0 playtest; owner: "Approve A, B and C")*

Two playtests on 0.66.0 found the hub's surfaces disagreeing with each other:
- the week button owed a plan stop that the calls list called optional;
- six underpaid rows each opened the whole Office;
- "Headliner chosen" was shown with a plan that could no longer run;
- one chip called a five-night loop total "a night";
- notices from one career showed in the next;
- the poster kept a pairing after the lock had changed it.

Each surface had worked out its own version of the week. This section gives every surface one model to read. It is
built on top of the trust pass (proposal A, `2026-12-14-playtest-review-design.md`), which fixes those bugs one by one,
and it must land before step 2, which rebuilds the Office decisions as cards on top of it.

Everything here is pure (no DOM) and lives under `packages/web/src/hub/` unless named otherwise. Each part has unit
tests in vitest. main.ts only gathers facts and calls these functions.

#### 11.1 One obligation list

`callsFor(f) → Call[]` is the only place where the week's obligations are worked out. `Call.stamp` becomes:

| Stamp | Meaning | Rank |
|---|---|---|
| `owed` | The week can't go on until it is answered: the current step's decision, the main event's call, a Play ahead stop | 1 |
| `threat` | Answerable now, and ignoring it puts a plan at risk (§11.3), but the week can still run | 2 |
| `waiting` | Owed later this week; the engine's step order hasn't reached it | 3 |
| `optional` | Worth a look and never blocks the week: pay, prices, the shortlist | 4 |

- The list is sorted by rank. Within a rank, the order is the order the week reaches the rows, as today.
- A Play ahead stop (`planAsk`) is an `owed` row of kind `plan`. Its line is "Play ahead stopped: answer your plans".
  The trust pass adds this row; this section makes it the only source.
- `nextAction(f, calls)` takes the first owed row other than the main event's call. If there is none, it takes the
  step's own action: Fix the card, Call the main event, Finish the card, Approve, or Run. The separate `f.planAsk`
  branch in `nextAction` goes.
- **Invariant, tested over the week matrix (§11.8, 7):** when the button reads "Answer…", the row it opens is in the
  list with stamp `owed`. No row the list calls `threat`, `waiting` or `optional` ever puts its title on the button.
- Home's badge counts `owed` rows (except the call, as now). A `threat` row carries an amber "Plan at risk" stamp, in
  text with an icon, never colour alone.

#### 11.2 Rows that point at the thing itself

`Call.panel` becomes `Call.target`:

```ts
type Focus =
  | { kind: 'wrestler'; id: string }
  | { kind: 'offer'; key: string }   // an Office section: 'tv', 'bids', 'visitor', 'budget', 'prices'
  | { kind: 'feud'; pair: string }   // pairKey
  | { kind: 'night'; week: number }
  | { kind: 'plan'; id: string };
interface Target { panel: PanelKey; focus?: Focus }
```

- Opening a row opens its panel. If the row has a focus, the panel then scrolls the focused element into view and
  moves focus to it. Panels mark these elements with `data-focus="<kind>:<id>"`; for example, the Office's underpaid
  row for a wrestler carries `data-focus="wrestler:<id>"`.
- If the element is missing, the panel opens at its top and nothing fails. A browser check covers both cases.
- **Supersession.** A wrestler with an owed renewal and an underpaid concern shows one row, the renewal. The renewal
  panel already shows the pay. The rule is general: `callsFor` drops any `optional` row whose focus matches the focus
  of an `owed` or `threat` row.
- **Grouping.** Rows of the same kind and stamp (today only pay) are grouped. The most pressing one is named: the
  champion first, then the one owed the most. The rest become one row, for example "Three other pay concerns", which
  opens the Office at its underpaid list (`focus: { kind: 'offer', key: 'underpaid' }`). Counts are written in words up
  to ten.

#### 11.3 One plan check

`planStatus(plan, ctx, now) → PlanStatus`, in `packages/web/src/plans.ts` beside `planConflicts`:

```ts
type PlanStatus =
  | { state: 'on-track' }
  | { state: 'at-risk'; reason: string; latestSafeWeek: number }
  | { state: 'cannot-run'; reason: string }
  | { state: 'replaced'; by: string };   // the plan id that took its place
```

The check looks from this week to the plan's show (`plan.until`). It does not look only at this week's cards; that
check stays as `planConflicts`.

- **Facts make a plan `cannot-run`:**
  - a wrestler in the plan has been released, has left, or has retired (`unavailableConflict`'s rule);
  - the feud can't reach `minWeeks` built by the show, even if it is booked every week from now;
  - the show is past.
- **Risks make a plan `at-risk`:**
  - a contract ends before the show; the latest safe week is the contract's renewal week;
  - this week's cards break the plan (`conflictsNow()` has an entry for it); the latest safe week is this week;
  - an `end` plan whose feud isn't running yet, on or after the last week it can start and still reach `minWeeks`; the
    latest safe week is that week.
- **A plan is `replaced`** when a later headliner plan for the same show has taken over its headliner flag.
- **The inputs come from `planCtx()`.** It gains `contractEnds(id) → number | null`, the week the deal ends, and
  `week`. `conflictsNow()` and `plansStrip()` stay as they are and read the same context.
- **Readers.** Every surface that judges a plan reads `planStatus`:
  - the big-date tile, which shows "Headliner: on track", "at risk", "can't run" or "none" in place of "Headliner
    chosen" on plan existence;
  - the calls list: `at-risk` becomes a `threat` row; `cannot-run` becomes a `threat` row with the reason and a link to
    the plans panel; a Play ahead stop is the `owed` row of §11.1;
  - the Goals panel, the feud planner, the call when its pair is a plan's pair, the Courier's advice line;
  - Play ahead, which stops when a plan becomes `cannot-run`, or reaches its latest safe week while still `at-risk`.
- **On Hard**, reasons speak in words. Any heat or Star Power in a reason goes through `heatShown` or the Roster's
  grade, and no figure appears that the Roster wouldn't show at that level.

#### 11.4 Typed forecasts

The trust pass's `crowd-scope.ts` (`RoadCrowd`, `roadChip`, `classicChips`) becomes `forecast.ts`:

```ts
type Scope = 'night' | 'road' | 'saturday' | 'classic';
interface Forecast {
  scope: Scope;
  nights: number;
  towns: readonly string[];
  price: number;                    // cents, per seat
  seats: number | null;             // the venue's, where there is one
  range: readonly [number, number] | null;
  withheld: 'hard' | 'no-card' | null;   // why there's no range
  previous?: Forecast;              // the projection before this week's price change
}
const forecastLabel: (f: Forecast) => string;
```

- `forecastLabel` comes from the scope alone: "Crowd a night", "Road crowd · 5 nights", "Saturday house", "The
  Classic's house". No caller writes its own label.
- One builder in main.ts, `forecastFor(scope)`, makes the object from `cardCrowdFigures`, `saturdayHouse` and
  `loopTowns`. The hub chip, the call editor's estimate, the price screen, the Office line and the Show File all read
  it. A unit test pins each label and each withheld reason. A browser check compares the chip with the price screen on
  the same week.
- When the player has changed a price this week, `previous` holds the earlier projection, and the price screen and the
  chip show "was 6,100–7,200" beside the new range.
- When a figure is withheld, no number is shown. On Hard the chip shows the difficulty's words. With no card yet, it
  shows "after the card". The withheld state never falls back to a stale figure.

#### 11.5 Notices and the current main event

```ts
interface Notice { career: string; week: number; source: 'call' | 'commit' | 'start' | 'plan'; text: string;
                   until: 'step' | 'week' | 'lock' }
const noticesFor: (all: readonly Notice[], career: string, week: number) => Notice[];
```

- `callNote`, `startNotice` and `committed` become notices in one list. `career` is the run's identity: `runIdentity`
  for a sandbox run, the scenario id plus the save's creation time otherwise.
- A notice expires on the first transition named by its `until`: the engine moving to the next step, the week turning,
  or the main event being locked. `noticesFor` drops notices from another career, which makes the trust pass's
  `resetViews` fix structural.
- `currentMain(state) → { a: string; b: string; card: 'loop' | 'big' | 'tentpole'; locked: boolean } | null` is one
  function for the main event as it stands, locked slots included. The big panel's poster, the call, `dropStaleCall`,
  the Courier lead and the date tile read it. Nothing else reads `slot.wrestlers` for the main event.

#### 11.6 What this section does not change

- The engine, the save format, and the engine's step order.
- What any panel lets the player do. The Office's sections still render unchanged inside panels until step 2.
- The week button's labels in §4, except that a plan stop now arrives through the obligation list.
- No new difficulty rule. On Hard, `planStatus` and `forecast` withhold what the Roster and the price screen already
  withhold.

#### 11.7 Left to the builder

- Where `forecastFor` and `currentMain` live in main.ts, and how the existing call sites move to them.
- The words of the threat stamp and each status line, within the house style; no "his" or "her" for wrestlers.
- The order of tasks. The first task must be the obligation list with its invariant test, because the other parts add
  rows to it.
- New browser checks are numbered after whatever the trust pass and match-show use when this is planned. The DECISIONS
  entry and implementation note take the next free numbers at that time.

#### 11.8 The builder check's questions, settled *(my calls)*

1. **Base.** This is planned and built after the trust pass is merged to main, on a branch from that main. The plan
   reads the trust pass's shipped code, not its plan.
2. **Name.** The new function is `planHealth(plan, ctx, now) → PlanHealth`. `plan-status.ts`'s `planStatus` is the
   scenario goal's checkpoint line on Easy ("Money · on track"), which is a different thing, and it stays as it is.
   Where §11.3 says `planStatus` or `PlanStatus`, read `planHealth` and `PlanHealth`.
3. **Contracts.**
   - A plan is at risk when a wrestler's deal ends before the show's week (`deal.endsWeek < plan.until`).
   - The latest safe week is `endsWeek`, the last week the renewal can be answered.
   - `contractEnds(id)` reads the wrestler's personal deal. It returns null when there is no deal or the deal is
     open-ended, and then there's no contract risk.
   - When the renewal is already an owed row, the plan's row is dropped and the renewal's line adds "A plan depends on
     this deal". The supersession rule in §11.2 is general: a row of lower rank that has the same focus as a row of
     higher rank is dropped.
4. **The arithmetic.**
   - A feud's built weeks are its completed weeks (`program.weeks`, counted after each week runs). The show's own card
     needs `built ≥ minWeeks`, as `canBlowoff` checks.
   - An `end` plan's feud that isn't running yet must start by week `until − minWeeks`. On that week it is at risk,
     with that week as the latest safe week. After it, it can't run.
   - A running feud can't run when `built + (until − now) < minWeeks`.
   - Worked example: with `minWeeks` 4 and the show in week 48, the feud must start by week 44. Weeks 44 to 47 make
     four. A unit test pins both rules on this example.
5. **One row per plan.**
   - A plan that can't run is a `threat` row: the week can still run, and the player's answer is to end or replace the
     plan.
   - When Play ahead has stopped on that plan, it is the `owed` plan row instead, and the threat row is dropped by the
     rule in 3.
6. **Rows that are waiting.** A row is a `threat` only when it can be answered now. A plan put at risk by something
   the step order hasn't reached is `waiting`, and its line says "Plan at risk".
7. **Fixtures.** `test/hub/week-matrix.ts` generates `WeekFacts` across step × call × office × planAsk × fault ×
   results × plan health. The invariant test runs over that matrix and over the existing hand-written cases.
8. **Facts.** `WeekFacts` gains `plans: readonly { id: string; text: string; health: PlanHealth }[]`.
   `planWarnings` is replaced by a count of these, worked out in `callsFor`.
9. **Hard.** Reasons name facts only: who, which week, and what happened (a deal ending, a release, weeks needed).
   They never cite heat or Star Power, so no new grade helper is needed.
10. **Career.** The page keeps a counter, `careerSeq`, in memory. New Game, Load, Import and Resume each bump it, and a
    notice's `career` is that number. Notices are never saved, so the save format doesn't change.
11. **Numbers.** Browser checks, the DECISIONS entry and the implementation note take the next free numbers after the
    trust pass and match-show have shipped.

## Constraints

- Page only: `packages/web` (main.ts, page.html, build.ts, new `src/ui/`). No engine, constants or calibration change.
- The page budget (6 MiB) and the scene budget hold.
- House style for words (docs/NAMING.md, the text plan): plain, concrete, the booker by name, neutral pronouns for the
  player.
- Every behaviour change starts with a failing unit or browser test. The browser suite (~390 checks) is migrated, not
  pruned: element ids for the same actions are kept wherever the action survives (`#confirm-owner`, `#call-lock`,
  `#save-as`, `#mast-*`, `#run-week` on the week button), and navigation goes through updated suite helpers
  (`viewText`, `toWeek`, `openOffice`, `takeCall`, `runCards`, `shimResults`). Checks that relied on the bottom bar or
  This week are moved onto the panel or the week button with the same assertions.
- New browser checks are numbered from 189 (183–186 and 188 are reserved by other plans).
- The DECISIONS entry is D215 (the last is D214); the implementation note is I325.
- The plan for management at 360 px (task #312) is independent: it reshapes boards inside pages. Its feud-plan sheet
  should use the `Panel` component if it ships after step 1.

## Left to the builder

- Component structure under `src/ui/` and the bridge's exact form, within §8.
- The view models' exact types, within the behaviour above.
- The words of each card and label, within the house style.
- The token values for both versions, within §7 and the contrast test.
- The suite migration strategy and helper changes, within the constraint above.
- The order of tasks, provided each task ships with its tests green.

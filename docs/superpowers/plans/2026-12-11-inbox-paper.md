# The Inbox on 1952 paper: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Every piece of mail is drawn as its own kind of 1952 paper (letter, memo, phone slip, telegram, clipping), in the words of the time, in an Inbox laid out as a pile; a jump to a named office arrives by wire.

**Architecture:** `@payoff/media` turns each disclosed item into a `Paper` (a plain-data discriminated union) and owns the civil calendar and the made-up stationery details; the page's own letters (stations, networks, premise clippings) build `Paper`s with the same helpers. Reports store the `Paper` beside the flattened text they store now, so old saves still validate and draw. The page draws every paper with one set of components and fonts inlined at build time. The engine step comes last: a `telegram` channel, a little more disclosed content (age, deal start), new call letters, 0.62.0.

**Tech stack:** TypeScript, pnpm workspaces, vitest, the hand-rolled `h()` DOM helper in `packages/web/src/main.ts`, Playwright browser suite (`packages/web/test-browser/smoke.cjs`), Fontsource packages inlined by `packages/web/build.ts`.

**Spec:** `docs/superpowers/specs/2026-12-10-inbox-paper-design.md` (approved 2026-12-11). Mock-up: `$S/inbox-mock/inbox-paper.html` (artifact QoxdHkxtJ6bgMtR9s8kZhx).

## Global Constraints

- The engine stays deterministic, and the engine step alters no outcome: only what a fact discloses, which channel carries a jump, and call letters. Proof: paired harness runs on main and the branch give identical `harness.csv` apart from the version string.
- No new runtime dependencies. Fonts are `@fontsource/*` devDependencies of `packages/web`, inlined as base64 WOFF2 (Latin subset) by `build.ts`; the page makes no network requests. Only SIL OFL 1.1 faces, each credited in `LICENSE`, in the in-game credits line and in the page's `#font-licences` block.
- Faces: Cutive Mono (letters' typed text), Courier Prime 400/700 (memos, wires, slip fields), Jost 400/600 (letterheads), Old Standard TT 400/700 (clipping story and paper name), Oswald 500/700 (clipping headlines, slip pad header), Mrs Saint Delafield (signatures), Reenie Beanie (slip message, initials). Each with a system fallback.
- Handwriting faces only on short text (a signature, an initial, a slip's message) and never below 22px.
- Voice: no `tape`/`taped`/`tapes`, no `pilot fee`, no `audition`, no `loop card` in mail; the booker never says `allowance` (he says "the signing money"); no `year N, week N` anywhere in mail; dates are the 1952 civil calendar.
- A document says nothing the game doesn't know. Made-up display details (station street and telephone exchange, a rival office's home town that is never one of the game's towns, clock times, the wire's routing code, staff names) are generated deterministically from stable ids in `@payoff/media`, never stored in the engine.
- No real station's call letters; no real company's marks (no "Western Union").
- Facts stay in the interface: every decision's terms remain on the Office step and in the week's results.
- Each paper is a light object on the desk in both the light and dark themes; at 390px wide the Inbox shows the list then the open paper, with no horizontal page scroll.
- Saves stay compatible: a report saved before this change shows its mail on its channel's paper; 0.61.0 saves load on 0.62.0 as they are.
- Commit trailer on every commit:
  ```
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01NHnCSYJ5BGtXnXmPib5Zv2
  ```

## Review Focus

1. **An old save's mail** (report items with only masthead/headline/body, channels `sports_page`, `office_memo`, `phone_call`, `tv_letter`, or none): each draws on its channel's paper with all its old text and no "undefined" or empty letterhead. Test: Task 2 `legacyPaper` unit tests per channel; Task 3 browser check on a 0.61.0 fixture.
2. **Thin facts**: a jump with no office, a no-contest result, a deal with no `endsWeek`, a caller whose contact has no office, a wrestler with no name in `names`: every paper is well formed with no `undefined`, `NaN` or `null` in any field. Test: Task 1 sweep over every claim with minimal content.
3. **The phone and the dark theme**: at 390px the pile is list-then-paper with no horizontal scroll; in the dark scheme each paper's background stays light and its ink dark. Test: Task 3 browser check measuring `scrollWidth`, paper background luminance and handwriting font size.
4. **The pile at its edges**: an empty Inbox; one item; `showInboxItem` for an item no longer in the three-week window (the broken-finish evidence can point at it): the Inbox opens without error, on the newest paper. Test: Task 3 browser check.
5. **The same paper every time**: a paper re-rendered after a reload (or rebuilt from the decision log) reads word for word the same, and a made-up name never matches a name in the world. Test: Task 1 determinism and collision unit tests.

---

### Task 1: Papers in `@payoff/media`

**Files:**
- Create: `packages/media/src/paper.ts` (types, `paperText`, `isPaper`, `legacyPaper`, `PAPER_KIND_LABEL`)
- Create: `packages/media/src/stationery.ts` (deterministic made-up details and the letter builder)
- Move: `packages/web/src/civil.ts` → `packages/media/src/civil.ts`; `packages/web/src/civil.ts` becomes `export * from '@payoff/media/civil';` (add `"./civil": "./src/civil.ts"` to media's `exports`), so no web import changes.
- Modify: `packages/media/src/index.ts` (`renderItem` returns `Paper`; `Directory` grows; re-exports `paper`, `stationery`)
- Test: `packages/media/test/paper.test.ts` (new), `packages/media/test/media.test.ts`, `packages/web/test/gender.test.ts` (read words through `paperText`)

**Interfaces:**
- Produces:
  ```ts
  export type PaperKind = 'letter' | 'memo' | 'slip' | 'wire' | 'clipping';
  interface Row { readonly kind: PaperKind; readonly date: string /* "March 14, 1952" */; readonly subject: string; readonly from: string }
  export interface LetterPaper extends Row { kind: 'letter'; letterhead: { name: string; sub: string; address: string }; inside: readonly string[]; salutation: string; paragraphs: readonly string[]; close: string; signature: string; signer: string; title: string; initials: string }
  export interface MemoPaper extends Row { kind: 'memo'; office: string; to: string; fromName: string; re: string; paragraphs: readonly string[]; initial: string }
  export type SlipBox = 'telephoned' | 'please_call' | 'called' | 'will_call';
  export interface SlipPaper extends Row { kind: 'slip'; for: string; time: string; caller: string; of: string; phone: string; boxes: readonly SlipBox[]; message: string; takenBy: string }
  export interface WirePaper extends Row { kind: 'wire'; stamp: string; routing: string; to: string; strips: readonly string[]; signed: string }
  export interface ClippingPaper extends Row { kind: 'clipping'; paper: string; headline: string; deck?: string; story: readonly string[] }
  export type Paper = LetterPaper | MemoPaper | SlipPaper | WirePaper | ClippingPaper;
  export function paperText(p: Paper): { masthead: string; headline: string; body: string };
  export function isPaper(x: unknown): x is Paper;   // kind known, date/subject/from strings, the kind's array fields arrays of strings
  export function legacyPaper(it: { channel?: string; masthead: string; headline: string; body: string }, date: string): Paper;
  export const PAPER_KIND_LABEL: Readonly<Record<PaperKind, string>>; // Letter, Memo, Phone message, Telegram, Clipping
  // stationery.ts
  export function madeUpName(seed: string, taken: ReadonlySet<string>): string;       // drawName over a hash-seeded RngSource
  export function initialsOf(name: string): string;                                     // "Walt Becker" → "WB"
  export function streetAddress(seed: string): string;                                  // "1140 Front Street"
  export function exchange(seed: string): string;                                       // "MAin 4-2210"
  export function clockTime(seed: string, from: number, to: number): string;           // minutes since midnight → "10:40 a.m."
  export function routingCode(seed: string): string;                                    // "NB214 PD"
  export function rivalTown(seed: string, gameTowns: ReadonlySet<string>): string;     // from a fixed invented list, never in gameTowns
  export function letterFrom(o: { seed: string; org: string; sub: string; town: string; signerTitle: string; to: { name: string; building: string; town: string }; date: string; subject: string; paragraphs: readonly string[]; taken: ReadonlySet<string> }): LetterPaper;
  // civil.ts (moved, unchanged) plus:
  export function deliveredDate(it: Pick<InboxItem, 'deliveredWeek' | 'deliveredPhase' | 'deliveredDay'>): string; // dateFull of that night, Monday for start_of_week, Saturday for end_of_week
  // index.ts
  export interface Directory { townName; officeOf; divisionOf?;
    /** The promotion as the inside address and memo header give it. */ readonly office: { readonly name: string; readonly town: string; readonly building: string };
    /** A town's building, for the paper's story. */ readonly buildingOf?: (townId: string) => string;
    /** Every name in the world, so a made-up name never matches one. */ readonly taken: ReadonlySet<string> }
  export function renderItem(it: InboxItem, dir: Directory): Paper;
  ```
- `Rendered` and `deliveredWhen` are removed (grep shows no other users once callers move to `paperText`).

- [ ] **Step 1: Write the failing tests** in `packages/media/test/paper.test.ts`:
  - `match_result → clipping`: `kind === 'clipping'`, `paper === paperName(town)`, `date === 'March 13, 1952'`-style civil date for the item's week and day, `headline` in capitals, `story.join(' ')` contains the winner, the minutes and the building from `dir.buildingOf`.
  - `outside_account → slip`: `kind === 'slip'`, `caller` is the contact's name, `of` is the office, `boxes` contains `'please_call'`, `message` contains the subject's name, `takenBy` is a name not in `dir.taken`, `time` matches `/^\d{1,2}:\d{2} [ap]\.m\.$/`.
  - every memo claim (`finish_deviation`, `recovery_deferred`, `booker_finding`, `locker_room_reaction`, `deal` ×3 kinds, `jumped`, `allowance_refund`, `case_closed`) → `kind === 'memo'`, `fromName` is `it.names[it.sender]`, `to === 'The Boss'`, `office === dir.office.name`, `initial` is the booker's first initial.
  - **voice**: for a fixture of every claim, `JSON.stringify(paper)` matches none of `/\btap(e|ed|es|ing)\b/i`, `/pilot fee/i`, `/audition/i`, `/loop card/i`, `/year \d+, week \d+/i`, and no memo matches `/allowance/i`; `allowance_refund`'s memo says `signing money`.
  - **thin facts** (Review Focus 2): each claim with minimal content (`jumped` without `office`, `match_result` with `finish: 'no_contest'`, `deal` without `endsWeek`, `outside_account` whose `officeOf` returns undefined, a subject missing from `names`) gives a paper where `JSON.stringify(p)` matches none of `/undefined|NaN|null/`.
  - **determinism** (Review Focus 5): `renderItem(it, dir)` deep-equals a second call; `madeUpName('x', taken)` never returns a member of `taken` for 200 seeds with `taken` holding the first 199 results; `rivalTown(seed, towns)` never returns a member of `towns`.
  - `paperText`: a memo gives `masthead` "Memo · from Stan Novak · March 18, 1952", `headline` "Re: …", `body` the paragraphs joined by a blank line; a clipping gives `masthead` "The Millbrook Courier · March 13, 1952".
  - `legacyPaper` per channel: `sports_page` → clipping with `paper` the old masthead's part before " · " and `story` `[body]`; `office_memo` → memo with `fromName` parsed from "Office memo · from X · …" and `re` the headline without "Re: "; `phone_call` → slip with `message` the body; `tv_letter` → letter with `letterhead.name` the masthead, `paragraphs` `[body]`, empty `signature`; no channel → memo. `date` is the argument in every case.
  - `isPaper` accepts each kind built above and rejects `{kind:'note'}`, `null`, and a memo whose `paragraphs` is a string.
- [ ] **Step 2: Run** `pnpm -s vitest run packages/media` — Expected: FAIL (no `paper.ts`).
- [ ] **Step 3: Implement** `paper.ts`, `stationery.ts`, move `civil.ts`, and rewrite `renderItem` per claim to the kinds above. Wording within the spec's voice rules and the mock-up; each memo opens with its point in the booker's plain short sentences; the clipping's story is sports-page prose with the building and the bout's place on the card; the slip's message is in the switchboard operator's shorthand ("Says Sid Sabre is trouble, don't trust him with a finish. Wants you to call back."). `madeUpName` seeds a `RngSource` (`nextFloat` from successive 32-bit string hashes of `seed#n`) into the engine's `drawName`. `rivalTown` picks from a fixed list of invented towns (at least 12, none a game town in any scenario: grep the scenarios' town names when writing it).
- [ ] **Step 4: Update** `media.test.ts` and `packages/web/test/gender.test.ts` to read `paperText(renderItem(...)).body` (or the field the assertion means), keeping each assertion's facts and pronouns; reword expected strings to the new templates.
- [ ] **Step 5: Run** `pnpm -s vitest run packages/media packages/web/test/gender.test.ts` — Expected: PASS. `pnpm -s typecheck` will fail in `report.ts`/`main.ts` until Task 2; that is expected here.
- [ ] **Step 6: Commit** "Papers: the mail as letters, memos, slips, wires and clippings (media)".

### Task 2: The page's letters and saved reports carry Papers

**Files:**
- Modify: `packages/web/src/report.ts` (`directory()` fills `office`, `buildingOf`, `taken`; items get `paper`; `tvOf` letters built with `letterFrom`; premise clips as clippings)
- Modify: `packages/web/src/bidspaper.ts` (`BidsLetter` gains `paper: LetterPaper`; offer/counter/welcome/regret/local letters built with `letterFrom`)
- Modify: `packages/web/src/save.ts:140` (an item's `paper`, when present, must pass `isPaper`)
- Modify: `packages/web/src/main.ts` call sites of `renderItem` (5235, 10792) to the new shape
- Test: `packages/web/test/report.test.ts` (or the existing test file for `tvOf`; grep `tvOf` in `packages/web/test`), `packages/web/test/bidspaper.test.ts`, `packages/web/test/save.test.ts`

**Interfaces:**
- Consumes: Task 1's `Paper`, `paperText`, `isPaper`, `legacyPaper`, `letterFrom`, `Directory`.
- Produces:
  ```ts
  export type MailItem = { id?: string; channel?: string; subjects?: string[]; paper?: Paper; masthead: string; headline: string; body: string };
  // WeekReport.items: MailItem[]  — masthead/headline/body are paperText(paper) for new items, kept so old readers and save validation hold
  export function mailPaper(it: MailItem, reportWeek: number): Paper; // it.paper ?? legacyPaper(it, dateFull(nightDate(reportWeek, 'Mon')))
  export function asMail(id: string | undefined, channel: string, subjects: readonly string[], paper: Paper): MailItem;
  ```
  (both in `report.ts`). `BidsLetter` keeps `masthead/headline/body` (from `paperText`) and adds `paper`.
- The station's signer: a station manager for Channel 6, named by `madeUpName(`station:${callSign}`)`; a network's letters signed by its "Vice President, Programs" named by `madeUpName(`network:${offerId}`)`. The inside address is `directory().office`. The salutation is "Dear Sir:" (the owner has no name in the world); close "Very truly yours,".

- [ ] **Step 1: Write the failing tests:**
  - `tvOf` offer (sandbox payload with `offered`): `letters[0].paper.kind === 'letter'`; its paragraphs contain the production cost "$… a week", the start week as a civil date ("the week of April 14"), the towns; `JSON.stringify` matches none of the Task 1 voice patterns (`tape`, `pilot fee`, `audition`, `loop card`) and says "Monday card" or the first night's day name instead of "loop card"; `signature === signer`; `initials` matches `/^[A-Z]{2,3}:[a-z]{2,3}$/` ("WB:jt" style, typist initials made up from the item id).
  - `tvOf` review, renewal (ok and not), answer (accepted, declined, unanswered), cancelled: each a letter whose subject is not empty and whose paragraphs hold the same figures the old body held (score, bar, fee).
  - `bidspaper`: `offerLetter(...).paper` is a letter from the network, `counterLetter`, `choiceLetters` likewise; the old `headline`/`body` tests now read `paperText(l.paper)`.
  - premise clips: `kind === 'clipping'`.
  - `save.ts`: a report item with `paper: { kind: 'note' }` is rejected ("an inbox item"); one with no `paper` (old save) is accepted; one with a valid memo paper is accepted.
  - `mailPaper` on an old item `{ channel: 'office_memo', masthead: 'Office memo · from Stan · Monday morning, year 1, week 3 (Jan)', headline: 'Re: X', body: 'B' }` gives a memo dated that report week's Monday in 1952.
- [ ] **Step 2: Run** `pnpm -s vitest run packages/web` — Expected: FAIL on the new assertions.
- [ ] **Step 3: Implement.** Station letters in the voice of a 1952 station manager: formal complete sentences, figures as written then ("$600 a week"), live, never tape ("we will carry one bout and one interview live from your Monday card": the game airs the night's own bout), "renewal" for the decision, no "pilot fee" ("we will pay you $X a week while we try the program"). Network letters likewise, signed by the network's officer.
- [ ] **Step 4: Run** `pnpm -s vitest run packages/web packages/media && pnpm -s typecheck && pnpm -s lint` — Expected: PASS and clean.
- [ ] **Step 5: Commit** "Papers: station and network letters, clippings and saved reports carry the paper".

### Task 3: Fonts, paper components and the pile

**Files:**
- Modify: `packages/web/package.json` (devDependencies `@fontsource/cutive-mono`, `courier-prime`, `jost`, `old-standard-tt`, `oswald`, `mrs-saint-delafield`, `reenie-beanie`, all `5.3.1`)
- Modify: `packages/web/build.ts` (`FONTS` gains the seven faces and their weights)
- Modify: `LICENSE` (the typeface list), `packages/web/src/main.ts:2240` (credits line)
- Modify: `packages/web/src/page.html` (CSS for `.paper` and each kind, the pile, the dark theme's paper colours; `--typed`, `--courier`, `--letterhead`, `--press`, `--headline`, `--signature`, `--hand` font variables)
- Modify: `packages/web/src/main.ts`: `paperEl(p: Paper, opts?: { compact?: boolean; id?: string; channel?: string }): HTMLElement`; `inboxFile()` as the pile; `showInboxItem`; the broken-finish evidence (≈10792–10807); the results' "From the papers" (≈11202); `bidsMail()` returns `MailItem`s with `paper`
- Modify: `packages/web/test-browser/smoke.cjs`: existing checks that read Inbox text or `.item.tv_letter` (lines ≈3295, 3887, 3963, 4698, 5034, 6099, 6204, 6344, 6374, 6506, 8040, 9388) to the new words and structure; new checks below
- Test: browser checks (new numbers after the last, 151)

**Interfaces:**
- Consumes: Task 2's `MailItem`, `mailPaper`; Task 1's `Paper`, `PAPER_KIND_LABEL`, `paperText`.
- Produces (DOM contract the checks and later tasks rely on):
  - `#inbox-pile` holds `ul#inbox-rows` (one `li > button.mail-row#inbox-row-<id>` per item, newest first, `aria-controls` the paper, `aria-current="true"` on the open one; text: date · kind label · subject · from) and `#inbox-desk`.
  - `#inbox-desk` holds every item's paper as `article.paper.paper-<kind>.item.<channel>#inbox-<id>` with `aria-label="<Kind label> from <from>"`; all but the open one carry `hidden`. Rows switch the open paper without a full re-render; keyboard: rows are buttons in tab order, Enter/Space opens, and ArrowUp/ArrowDown move between rows.
  - Module state `inboxOpen: string | null`; `showInboxItem(id)` sets it when the item is present (else the newest stays open), opens the Inbox, focuses the open article.
  - Items without an `id` get `inbox-n<k>` by position.
  - Wire's look reuses `.telegram`'s colours.

- [ ] **Step 1: Write the failing browser checks** (a new block in `smoke.cjs`, run on a sandbox game played to the Channel 6 offer, as the existing checks around line 6344 do):
  - one paper per kind the game has delivered by then (letter, memo, clipping at least; slip in the broken-finish block that already produces an outside call; wire comes in Task 4) is an `article.paper-<kind>` with its parts: letter has `.letterhead`, `.inside`, `.salutation`, `.signature` (computed `font-family` includes "Mrs Saint Delafield", `font-size` ≥ 22px), `.initials`; memo has TO/FROM/DATE/RE; clipping has `.paper-name`, the headline, a civil date matching `/\b(January|February|March|April|May|June|July|August|September|October|November|December) \d{1,2}, 19\d\d\b/`; slip has the four boxes and `.hand` text ≥ 22px.
  - the pile: the first row is `aria-current`, its article is the only one without `hidden`; pressing ArrowDown then Enter opens the second; clicking a row opens its paper.
  - no mail text anywhere in `#view-inbox` matches `/year \d+, week \d+|\btape\b|pilot fee|audition|loop card/i`.
  - Review Focus 3: at 390×844, `document.documentElement.scrollWidth <= 390`, `#inbox-rows` sits above `#inbox-desk`; under `colorScheme: 'dark'`, the open paper's computed background has relative luminance > 0.7 and its text colour < 0.2.
  - Review Focus 4: a new game's Inbox before any week shows the empty note and no `#inbox-pile`; `showInboxItem('no-such-id')` (via the evidence link on a finish older than three weeks, or `page.evaluate` on an exposed test hook if the page already exposes one for checks; else drive it from the evidence list) opens the Inbox with the newest paper open and no page error.
  - Review Focus 1: load a 0.61.0 save fixture (create it from the current main build: play two weeks, export, commit as `packages/web/test-browser/fixtures/inbox-0.61.0.json`, matching how other fixtures there are made); every item in its Inbox is an `article.paper` and the old memo text is in its body.
- [ ] **Step 2: Build and run** the new checks on a rebuilt dist (`pnpm -s build:web`, subset run) — Expected: FAIL (no pile).
- [ ] **Step 3: Add the fonts** (`pnpm add -D --filter @payoff/web …`), the `FONTS` entries, LICENSE and credits text; `pnpm -s build:web` succeeds and `dist/payoff.html` grows by under 600 KB (record the size in the ledger).
- [ ] **Step 4: Implement** `paperEl` per kind as in the mock-up (letterhead centred in Jost with a double rule; date right; inside address; salutation; paragraphs in Cutive Mono; close, signature in Mrs Saint Delafield, typed name and title, initials bottom left. Memo header "INTER-OFFICE MEMORANDUM" over the office name, TO/FROM/DATE/RE grid, Courier Prime, booker's initial in Reenie Beanie. Slip: pink pad, "WHILE YOU WERE OUT" in Oswald, fields on rules, boxes with the ticked ones marked, message in Reenie Beanie. Wire: blank with stamp and routing in the corners, strips of capitals in Courier Prime pasted on, STOP between sentences. Clipping: paper name in Old Standard TT bold, date rule, Oswald headline, optional deck, two-column story on wide screens and one on phones, torn bottom edge via `clip-path`). `compact` drops the letterhead to one line and clips the story to three lines (front page). Then the pile, `showInboxItem`, the evidence list (each row's summary is `paperText(p).masthead · headline`, its body the paper) and the front page (`paperEl(mailPaper(it, r.week), { compact: true })`).
- [ ] **Step 5: Update** the existing checks listed above to the new words and to `article.paper` selectors; a count of a headline in the Inbox counts rows (`#inbox-rows button` whose text includes it), not text matches.
- [ ] **Step 6: Run** `pnpm -s typecheck && pnpm -s lint && pnpm -s vitest run packages/web packages/media`, rebuild, then the browser subset of every check this task added or edited — Expected: all ok. Look at screenshots of each paper kind at desktop and 390px, light and dark, before committing.
- [ ] **Step 7: Commit** "The Inbox as a pile of 1952 paper: fonts, paper components, pile, evidence and front page".

### Task 4: The engine step: the wire, richer facts, new call letters (0.62.0)

**Files:**
- Modify: `packages/engine/src/info/channels.ts` (`ChannelId` gains `'telegram'`; its record: `eras: ['1950s']`, `sender: 'outside_office'`, `audience: 'office'`, `claims: ['jumped']`, `delay` immediate, `reliability` exact, no bias, `inCharacter: false`; `office_memo` keeps `jumped` for a jump with no office)
- Modify: the delivery code that picks a channel for a fact (grep `CHANNELS` in `packages/engine/src/info/` and `sim/`): a `jumped` fact with a string `office` goes by `telegram`, sender the office's promoter (`'promoter:' + officeId`, name in `names`), else by `office_memo` as now
- Modify: `packages/engine/src/sim/disclosure.ts`: add `age` (whole years, `Math.floor(ageAt(character, e.week))`) to `jumped`, `retirement`, `title_vacated` and `allowance_refund` content; add `signedWeek` to `deal` content
- Modify: `packages/engine/src/sim/tv.ts:268` and `packages/engine/src/sim/bids.ts:116-117,132-143`: new call letters
- Modify: `packages/engine/src/version.ts` (0.62.0 with its note), `packages/web/src/save.ts` (`COMPATIBLE_ENGINES` gains `'0.61.0'` with a sentence: 0.62.0 changes only what mail discloses and who delivers a jump, and a new game's call letters; a saved run keeps its letters and its past memos)
- Modify: `packages/media/src/index.ts`: `jumped` on `telegram` → `WirePaper` from the promoter (`rivalTown(officeId, gameTowns)` as the office's home town; strips in capitals with STOP; signed with the promoter's name and office); richer content used where present (age for a retirement: "at 41, the Terror has hung up his boots"; how long a man was with the office from `signedWeek`)
- Docs: `docs/DECISIONS.md` (D205 the Inbox on paper, the call-letter table; I304), `docs/BACKLOG.md` (Parking lot 73 → Shipped with D205, I304, date, engine 0.62.0), `pnpm gen:docs` (INTERACTIONS), `docs/CALIBRATION-REPORT.md` line 3 engine version once the paired runs match
- Test: `packages/engine/test/` channel and disclosure tests (grep the existing ones for `office_memo` / `jumped`), `packages/media/test/paper.test.ts`, a browser check

**Interfaces:**
- Consumes: Task 1's `WirePaper`, `rivalTown`, `deliveredDate`; Task 3's `article.paper-wire`.
- Produces: `ChannelId` includes `'telegram'`; `RENDERED_CLAIMS` unchanged.

- [ ] **Step 1: Search the call letters.** For each of WHCT, WRVL, WGRT, KSPN, WNHV, KMLD, WTRB, KCDR, WELM, KWLO, WBRK, WKHC, WMBK, WFVT, WCFL, WMRH, WPAD and each candidate replacement, web-search `"<letters>" radio OR television station` and check 1940s–50s US stations (and today's, to avoid any real mark). Keep a letter set only if no real station used it; record every result (kept / replaced, by what, with the source) in D205's table. Replacements keep W east / K west as the stations' towns suggest.
- [ ] **Step 2: Write the failing tests:** a jump with `office` delivers one item on `telegram` whose sender is the promoter and none on `office_memo`; a jump without `office` delivers on `office_memo` as before; `ageAt` value present on the four facts; `signedWeek` on `deal`; `renderItem` of the telegram item is a wire whose strips are capitals and contain `STOP` and the wrestler's name, signed by the promoter, its town not a game town; a retirement memo uses the age; every new call sign differs from the old list and from a `REAL_CALL_SIGNS` list in the test made of every real sign Step 1 found.
- [ ] **Step 3: Run** `pnpm -s vitest run packages/engine packages/media` — Expected: FAIL.
- [ ] **Step 4: Implement**, bump to 0.62.0, add 0.61.0 to `COMPATIBLE_ENGINES`.
- [ ] **Step 5: Run** `pnpm -s vitest run` (whole repo), `pnpm -s typecheck`, `pnpm -s lint` — Expected: PASS.
- [ ] **Step 6: Paired harness:** `pnpm sim harness --seeds 1-8 --years 6 --workers 4 --out $S/h062` on the branch and `--out $S/h061` in `$S/wt-main`; `diff` the two `harness.csv` after stripping the version column — Expected: no other difference. Then set the calibration header and run `pnpm -s gen:docs && pnpm -s check` — Expected: PASS.
- [ ] **Step 7: Browser check:** a run where a wrestler jumps to a named office (Road to December's jump path in an existing check, or the sandbox with play-ahead until a `jumped` item appears; reuse whatever existing check reaches a jump) shows an `article.paper-wire` with the office's promoter as `from`; the 0.61.0 fixture's old jump memo, if any, stays a memo. Rebuild, run it — Expected: ok.
- [ ] **Step 8: Docs and commit** "The wire: a rival office wires the news of a jump; richer facts; new call letters (engine 0.62.0, D205, I304)".

### Task 5: Every template on one page, the review, and shipping

**Files:** none in the repo beyond fixes; scratch in `$S/inbox-sheet/`.

- [ ] **Step 1: The template sheet.** A scratch Playwright script in `$S/inbox-sheet/` plays the built page (sandbox to the Channel 6 offer and its answer; a Television Bids run to the letters; a run with a broken finish for the slip; a run to a jump for the wire), collects the `outerHTML` of one paper per distinct subject pattern with the page's `<style>` (fonts included), and writes `$S/inbox-sheet/inbox-templates.html`: every template filled from a real game, grouped by kind. Publish it as a new private artifact (`icon: "mail"`) and keep the link for the final message.
- [ ] **Step 2: Final review** per superpowers:executing-plans (review package, fresh reviewer on the most capable model, the Review Focus above verbatim, the ledger's rulings), one fix pass for Critical/Important findings, each RED→GREEN.
- [ ] **Step 3: Full browser suite** (`node smoke.cjs` in the background, about an hour) on the final build — Expected: "all browser checks passed". Do not rebuild while it runs.
- [ ] **Step 4: Ship:** delete the plan's workspace; merge `inbox-paper` `--no-ff` into main in `$S/wt-main`; push; build; publish `packages/web/dist/payoff.html` to https://claude.ai/artifact/KPKjPcxMHdncsVmhiM6Mbw with label "0.62.0: the Inbox on 1952 paper".

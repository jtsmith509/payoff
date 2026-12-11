# The Inbox on 1952 paper (Parking lot 73)

**Status:** design, awaiting the owner's approval. Mock-ups: https://claude.ai/artifact/QoxdHkxtJ6bgMtR9s8kZhx (approved as the look; arrangement A). The mock-ups' wording is the voice to aim for, not the facts: where a mock-up says something the game doesn't know ("his knees are gone", "caught him coming off the ropes"), the shipped paper says it from what the game does know instead.

## Why

The owner opened the sandbox's Channel 6 offer in week 12 and found modern, generated-sounding text on a bare card: no letter, no letterhead, no signature, and wording no 1952 station manager would use ("we will tape" when videotape didn't reach television until 1956; "pilot fee", one run-on paragraph of terms). The game's other mail has the same problem in smaller ways: mastheads dated "year 3, week 1 (Jan)" when the rest of the game uses the 1952 calendar, memos that read as status messages, a phone slip that is only a thin rule. The owner wants every piece of mail to be a document an owner of a 1952 territory would really have received, in the language of the time.

## Goals

- Every piece of mail is drawn as its own kind of period paper, with that paper's real parts:
  - **Letter** (stations, networks): letterhead, date line, inside address, salutation, paragraphs, complimentary close, handwritten signature, typed name and title, typist's initials.
  - **Memo** (the booker): "Inter-office" header with the promotion's name; TO / FROM / DATE / RE; typed paragraphs; the booker's handwritten initial.
  - **Phone slip** (an outside office's call): a pink "While You Were Out" pad with For, Date, Time, M(r.), Of, Phone, the four boxes (Telephoned, Please call, Called to see you, Will call again), the message in handwriting, and Taken by.
  - **Telegram** (new: a rival office that has signed one of your wrestlers): a wire blank with the date-time stamp and routing line, the message on pasted strips in capitals with STOP, signed.
  - **Clipping** (the town papers): paper name and full date, headline, deck line where the item supports one, story; torn edge.
- The words are 1952 business and sporting English. Rules for the voice:
  - Nothing that didn't exist or wasn't said yet: no "tape" for television (film or live), no "pilot fee", no "auditions" for episodes, no "loop card" in a station's mouth (a station says "your Monday card"), no "allowance" in the booker's mouth (he says "the signing money").
  - Each sender talks like himself: the station manager formally and in complete sentences; the booker plainly, in the business's own terms, short sentences; the wire in telegraphese; the paper in sports-page prose. Ages and figures as people wrote them ("$600 a week", "two points", "the week of April 14").
  - Dates are the 1952 civil calendar everywhere in the mail (`packages/web/src/civil.ts`), never "year N, week N".
  - **A document says nothing the game doesn't know** (the owner's ruling, 2026-12-11; the media package's existing rule: no invented crowds, rematches, injuries, promises or interviews). The colour comes from real facts instead. Where a paper would read better with something the world already knows at that moment (a wrestler's age and years in the business, his style, the town and building, the bout's length, finish and place on the card, how long a deal has run, the office a man jumped to and its promoter), the engine adds it to that fact's disclosed content, and the renderer uses it: "after twenty years in the business, the Terror has hung up his boots", "won with a dirty finish after 14 minutes". Nothing is made up to fill a sentence; a paper with little to say is short.
- **Facts stay in the interface.** The plain terms of any decision (dates, dollars, what to choose) remain on the Office step and in the week's results, as now. The mail is the voice; nothing the player needs to decide is found only in a letter.
- **The Inbox is a pile** (arrangement A): one row per piece of mail, newest first, each row showing the date, the kind of paper, a subject and the sender; the row picked lies open on the desk beside the list (on a phone, the list then the paper below it). The newest piece is open when the Inbox opens. The window stays the last three weeks' mail, as now.
- **Jumps arrive by wire.** When a wrestler jumps to a named office, that office's promoter wires the news (the jump fact has `office` and `promoter`). A jump with no named office stays the booker's memo.

## Non-goals

- No new mail: no new events, decisions or facts beyond moving the jump onto the wire. The same items arrive in the same weeks.
- No change to the game's rules, money or outcomes. The engine changes only what is disclosed and by whom (the wire, the facts' added content) and the stations' call letters.
- Not the opening screens (backlog 57) or the paper already drawn elsewhere (Show File, pay envelope, Three Saturdays' intro telegram), though they share the look where it is reused.
- No read/unread state.

## Anti-goals

- A pastiche: fake-old spelling, "Dear Sir or Madam", typewriter noise, or jokes. Period-plain, not costume.
- Burying a decision in a letter. If a player has to read the letter to know what to do, the change failed.
- Imitating any real company's forms or marks (no Western Union, no real station's call letters or logo).
- Paper that breaks on a phone, or text in a script face that can't be read.

## Approaches (the owner chose 3)

1. **Restyle and reword in place.** Keep each item as masthead/headline/body; rewrite the words and dress each channel in CSS. Cheapest, but a letter can't have a date line, address, salutation and signature, nor a slip its fields. Rejected: it only looks half right.
2. **Real documents.** Each renderer returns a structured document of one of the five kinds; the page draws each kind as in the mock-up. The jump stays the booker's memo; the engine is untouched.
3. **Real documents plus the wire** (chosen). As 2, and the engine gains a telegram channel: the office that signed your man wires you. One engine change and a version bump; old saves keep their memo.

## The how, as decided

- **The document model.** A rendered piece of mail becomes a `Paper`: a discriminated union on `kind: 'letter' | 'memo' | 'slip' | 'wire' | 'clipping'`, each with that kind's parts as data (no HTML in it), plus the row's fields (`date`, `subject`, `from`). `@payoff/media`'s `renderItem` returns a `Paper` for engine-disclosed items; the page's own letter sources (`packages/web/src/report.ts` station letters, `packages/web/src/bidspaper.ts` network letters, the premise clippings) return `Paper`s too. Pure functions, unit-tested for their words.
- **Where mail is shown.** The Inbox (`inboxFile` in `packages/web/src/main.ts`), the broken-finish dialog's evidence list, and the results' "From the papers" column all draw the same paper components. "Open the Inbox at one item" (`showInboxItem`) opens the pile with that item lying open.
- **Saves.** Weekly reports store their mail as rendered text today (`report.ts`, `WeekReport.items`). New reports store `Paper`s. A report saved before this change still shows: each old item is drawn on the paper of its channel (letter, memo, slip or clipping) with its old masthead, headline and body in the body area. Saves stay compatible; no rebuild is needed.
- **The telegram channel.** `packages/engine/src/info/channels.ts` gains `telegram`: eras 1950s, sender the outside office's promoter, audience office, claims `jumped`, immediate, reliability exact, no bias, not in character. A `jumped` fact with a named office goes on the wire; without one, on the booker's memo as now. Engine minor version bump; the previous version's saves load (`COMPATIBLE_ENGINES`), and their past jump memos stay memos.
- **Names the documents need.** The station manager's and network executive's names, the switchboard operator's on the slip, the typist's initials and the wire's routing code are generated deterministically from stable ids (the station's, the contact's, the item's) with the existing name generator, so the same letter always reads the same. The booker's name is the world's booker. The inside address is the promotion's name and its home building.
- **The look.** As in the mock-up: each paper is a light object on the desk in both the light and dark themes; faces from Google Fonts loaded by the page (typewriter for letters, Courier for memos and wires, letterpress serif and condensed sans for clippings, a handwriting face for signatures and slips), each with a system fallback. Text in handwriting faces is short (a signature, an initial, a slip's few lines) and at least 22px.
- **Details no item stores** (my call, display only, in media/web, never in the engine or saves): a station's street address and telephone exchange, a rival office's home town (its own name or region, never one of the game's towns), the clock time on a slip or wire, the wire's routing code. Each is generated deterministically from a stable id, so the same paper always reads the same. No logos or marks of real companies.
- **Call letters** (the owner, 2026-12-11: change them). Channel 6's `WHCT` belonged to a real station (Hartford, from 1953), so it changes. Every call sign the game gives a station (`packages/engine/src/sim/tv.ts`, the bids stations in `packages/engine/src/sim/bids.ts`) is checked against real 1940s–50s US television and radio stations, by web search, and any that matches one is replaced with letters that don't. New games get the new letters; a saved game keeps the letters its station already has.
- **Richer facts and the wire are one engine step**: the telegram channel, the facts' added content, the new call letters, one version bump.
- **Order of work** (my call): the papers and the pile first, page and media only; the wire last, as its own engine step with the version bump.
- **Accessibility.** Each row is a button; the open paper is an `article` labelled with its kind and sender; the pile works by keyboard; nothing depends on hover.

## Left to the builder

- The exact wording of every template, within the voice rules above. The mock-up's six pieces are the reference. At the end, publish a page that shows every template filled from a real game, so the owner can read all the words at once.
- The `Paper` types' exact fields and file layout, and whether the page keeps a thin adapter from old saved items.
- Fonts and sizes, within the look above.
- Test cases and browser checks: at least one per paper kind on screen, the pile's open-item behaviour and keyboard use, `showInboxItem`, an old save's mail, the wire for a jump to a named office and the memo for one without.

## Constraints

- Engine stays deterministic; the engine step must not alter any outcome: only what a fact discloses, who delivers the jump, and the call letters.
- The browser suite and unit suites pass; `pnpm -s check` passes (generated docs, the interaction map, the calibration header).
- No new runtime dependencies.

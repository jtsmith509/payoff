# Working on Payoff

Payoff is a 1952 pro wrestling promotion game: a deterministic TypeScript engine and a single-page web game built on it.
These are the rules any agent (Codex, Claude or another) follows in this repository. They come from the owner's standing
instructions; where a spec or plan for a task says something more specific, follow that.

## Where things are

- `packages/engine`: the pure simulation. No I/O, no clock, no randomness outside the seeded RNG (tsconfig and ESLint
  enforce it). `ENGINE_VERSION` in `packages/engine/src/version.ts` carries a one-line changelog; bump it when engine
  behaviour changes.
- `packages/constants/constants.json`: the only place tunable values live.
- `packages/web`: the game page. `src/main.ts` (about 16,000 lines) is the page's state and screens; `src/ui/` holds the
  Preact frame (`Frame.tsx`: top bar, tabs, banners, Home, the legacy screens, the phone bottom bar, the side panel);
  `src/page.html` holds most CSS. The build writes `dist/payoff.html` (one self-contained file) and `dist/site/`.
- `packages/web/test`: unit tests (vitest). `packages/web/test-browser/smoke.cjs`: the browser suite (Playwright),
  numbered checks, each headed `  // N. ` in the file.
- `docs/DECISIONS.md`: every decision, in order. `D###` entries are design decisions, `I###` entries record what a
  release built and which checks cover it. Read the entries for the area you touch before changing it.
- `docs/BACKLOG.md`: every idea not yet built, numbered, each with a **Status** and **Open** line. Work comes from here.
- `docs/superpowers/specs/` and `docs/superpowers/plans/`: the approved design and plan for each recent release. A new
  piece of work of any size gets a spec the owner approves before code is written.
- `docs/*-PLAN.md` and `docs/*-REPORT.md`: older feature plans and harness reports. `docs/TEXT-PLAN.md` and
  `docs/FLOW-PLAN.md` set how the game's words and screens work (below).
- `design/`: the original design documents, in order of precedence: `m1a-overrides.md`, the formula spec, the build
  brief, the design doc.

## What to work on next

In the owner's order (see BACKLOG 99 and 100):

1. The Ringside audit's B list on the October card: B01–B03 and B05–B07, then B04. Keep the October 25 card (three
   straight DQs) as a saved test for B01 and B02.
2. Copy release 2: the copy deck's §3, §4 and §9 (the front door, story introductions, goals and endings). Remove
   "How did that feel?" but keep Send feedback in Settings.
3. Copy release 3: §6, §7 and §8 (letters and TV, the Roster, Feuds and Books, the Courier).

The audits themselves (the Ringside Audit PDF, the Next-Round notes and the copy deck) are not in the repository: ask
the owner for the section you are working from. For copy, the owner chose "lines as written": use the deck's wording
exactly unless it breaks a rule below, and say where it does.

Items marked "design with owner" (game feel, the promo card, the broken finish, progress over time, the hub week model,
the big night) need the owner's choices first. Ask design questions one at a time, with your recommended option first.

## The game's words

These hold in every string the player can see, including tests that assert on copy:

- **No gendered pronouns for wrestlers.** There is a women's division. Never "his", "her", "him" or "himself" for a
  wrestler: use the page's `pro(id)` helper or write the line without a pronoun. Stan, the booker, is a fixed male
  character, so "he" for Stan is fine.
- **It is 1952.** Never "taped", "audition", "pilot fee" or "episode" in page strings. Dates use the game's civil
  calendar ("Thurs. Oct. 16"), not week numbers alone, where the screen shows a date.
- **Minus signs are U+2212 (−)**, not a hyphen, in figures the player reads.
- **Facts in the interface, judgment in voices, mechanics on demand** (D183, TEXT-PLAN): screens state facts tersely;
  opinions belong to Stan, the letters and the Courier; explanations sit behind a fold, a help card or a link, never in
  front of the choice. Don't explain what the player can already see.
- Sentence case for buttons and headings; buttons name what they do ("Read it", "Carry on").
- Never use real wrestlers, promoters, promotions or named arenas. Invented ones are fine; real cities may be used.

## Artwork

Before making, revising or reviewing any Payoff artwork, open the [art direction guide](docs/art/README.md)
and look at all four approved paintings (D237). Use them as visual references, including for animation.
They take precedence over older style examples. Keep the relevant brief's technical requirements.
The full-size pictures in `docs/art/references/` are for comparison and stay out of the game build.

## How the page looks and behaves

- Follow the existing kinds of control (I311 and its spec, `2026-12-12-ui-polish-design.md`): one primary action per
  screen, the shared action bar on phones, the paper and letter components for correspondence.
- Phones matter: check every change at 320, 390 and 430 px. Every control on Home, the card, the Office panel, the
  results and the review answers a 44×44 tap (I366); nothing clips or scrolls sideways at 320 px.
- Focus rings show at every Tab stop; closing a panel or file returns focus to what opened it.
- Dark and light colour schemes both read (contrast 4.5:1 or better for text).

## Building and testing

Node 22 (see `.nvmrc`), pnpm 10.

```bash
pnpm install --frozen-lockfile
pnpm check          # typecheck, lint, all unit tests, generated-docs check
pnpm build:web      # builds packages/web/dist
pnpm test:web       # builds, then runs the whole browser suite
```

To run one browser shard locally, run `pnpm build:web` once, then `node packages/web/test-browser/shard.cjs 2/5`
for the second of CI's five shards. Change the first number (1–5) to run another shard against the same build.

- Write the failing test first (a unit test, or a browser check in `smoke.cjs`), watch it fail, then make it pass.
- A new browser check gets the next free number, a `  // N. ` heading comment, and a `check(cond, message)` whose message
  says what the player gets.
- The full browser suite is long. During work, run the checks you touched (and their neighbours in the same area);
  before merging, run all of it. A change to copy or layout often moves an older check: update that check to the new
  behaviour and say so in the commit, never delete it.
- Do not rebuild `dist` while a browser run is reading it.
- GitHub Actions runs `pnpm check` (job `ci`) and the whole browser suite (job `browser`) on every push. On main's last
  merge before this file (f4c3650) the `browser` job failed one check, "This Week as one sheet: the Office's grid, bar and
  Delegate…", which passed in the local run; treat that as a known open problem, not as a reason to skip the suite.

## Shipping a release

1. Work on a branch, never on `main`. Commit often, with messages that say what the player gets.
2. Before merging: `pnpm check` passes and the full browser suite passes (`pnpm test:web`).
3. Record the release in `docs/DECISIONS.md` (a new `I###` entry: what changed, by audit item, then a *Checks* line
   naming the unit tests and browser checks added or migrated) and update the item's **Status** and **Open** lines in
   `docs/BACKLOG.md`. Page-only releases say so; engine releases bump `ENGINE_VERSION`.
4. Merge into `main` with `--no-ff` and push. **Pushing to `main` is the release**: Cloudflare Workers Builds rebuilds
   and deploys two Workers from that commit, with nothing else to do (`docs/HOSTING.md`):
   - `payoff-demo` (`wrangler.demo.jsonc`, built in demo mode): the public site, `https://payoffwrestling.com` and `www`.
   - `payoff` (`wrangler.jsonc`, with the beta's `/api` Worker and D1): the testers' build at
     `https://beta.payoffwrestling.com`, behind Cloudflare Access.
5. Confirm the deploy. On GitHub the merge commit gets the checks `Workers Builds: payoff` and
   `Workers Builds: payoff-demo`; both must succeed
   (`gh api repos/jtsmith509/payoff/commits/<sha>/check-runs --jq '.check_runs[] | "\(.name): \(.conclusion)"'`).
   Then the live page carries the merge commit's short hash:
   `curl -s https://payoffwrestling.com/ | grep -o '<meta name="payoff-build"[^>]*>'` shows `content="<sha7>"`.
   The beta sits behind Access, so a script sees its sign-in redirect, not the page; its build check is enough.
   If a build fails, read its log on the check, fix it on a branch and ship again. Never deploy by hand with Wrangler.
6. Tell the owner what shipped, the version number, and anything deferred.

Releases are numbered "Version N", one more than the last (the most recent `I###` entry names it). Pushing a branch other
than `main` only uploads a preview version on Cloudflare; it changes neither site.

## Git rules

- Never force push. To bring a branch up to date, merge `main` into it.
- Stage named files only (`git add path/to/file`), never a whole directory such as `packages/web`. Nothing under
  `.superpowers/` is committed, and neither are `zz-*` scratch copies of the browser suite: delete them before
  `pnpm check` or a commit.
- Never commit secrets, `.env` files or `.claude/settings.local.json`.
- Don't delete branches other than your own temporary ones.
- No AI model names or IDs in commits, code, docs or the game.

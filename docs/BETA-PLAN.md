# The invited beta and the public demo (D176)

A small invited beta with a playable demo in front of it. Testers keep one identity across sessions and tests; you set
directed tests from a file, and their reports arrive with what you need to reproduce them.

## Who sees what

| Who | Where | What they get |
|---|---|---|
| Someone trying the demo | the demo address (public, not indexed) | The title screen with **Play Demo**: Road to December on Jobber level, resumed on that browser. No account. **Give feedback** writes an email to the testers' address with the context filled in. |
| An invited tester | the beta address (behind Cloudflare Access) | Signs in once by emailed code. The title screen shows **Continue**, **New Game** and **Playtest assignment**, and any replies to their reports. **Give feedback** files a report in the game. |
| You | the beta address, signed in as the owner | Everything a tester sees, plus an owner page: every report with its context and save, a reply box, and each tester's cohort and assignment progress. |

The demo comes first: someone who clicked to see a 1950s wrestling game gets the splash screen and a wrestling decision
before any account screen.

## Pieces

1. **Prepared test positions (first).** A position is a scenario, seed, difficulty and week, and where to stop: *Channel
   6, seed 2, Veteran level, week 26, at the broadcast desk with the cards approved.* The game builds it on the tester's machine
   by playing the office's own decisions up to that point, the way Play ahead does. The engine is deterministic, so every
   tester on the same build gets the same position with no save file shipped, and a position never goes stale when the
   engine changes. A test runs under its own autosave key: the tester's campaign is untouched, and **Back to my game**
   returns to it.
2. **Build number.** Every build carries a short build stamp (engine version and commit). The menu shows it, and every
   report includes it.
3. **Give feedback.** One action on every screen, with a short text box. It attaches the build, scenario, difficulty,
   seed, week, the screen it was opened from and, if the tester ticks it, a copy of the save. On the beta it posts to the
   Worker; elsewhere (the demo, the claude.ai page) it opens an email with the same context.
4. **The tester API.** The Worker gains a script in front of its static files for `/api/*` only. It checks the Cloudflare
   Access token on each request (signature, audience, expiry) and keys everything to the token's stable user ID; email
   stays in the database, never in the repository. A D1 database holds testers (ID, email, display name, cohort),
   reports (context, text, optional save, reply) and progress (assignment, started, finished). The tables are created on
   first use, so deploying needs no migration step.
5. **Assignments, by cohort.** `beta/assignments.json` in the repository lists each test: its ID, title, cohort(s),
   position, the question to ask before the tester confirms, and whether it's open. Testers are given a cohort letter on
   the owner page; no tester's email appears in the repository. A change to a test is a commit, so every version is kept.
6. **Tester home.** On the beta's title screen: Continue, New Game, the assignments open to their cohort (with *started*
   / *done*), and replies to their reports.
7. **The owner page.** Owner-only (by a Worker secret naming the owner's Access email): reports newest first, filter by
   assignment or build, download the attached save, reply. Set a tester's cohort and display name.
8. **The public demo.** A second Worker, `payoff-demo`, built from the same commit in demo mode: no tester features, Play
   Demo as the main action, the same content policy and `noindex`. Saves belong to each address, so demo saves and beta
   saves never mix.

## Pinning a build for a test

A test should keep its build while testers work through it. For the first tests the build is the current one, stamped
in every report. When a test needs to outlive later pushes, its build is archived (`beta/builds/<stamp>.html`, served
at `/b/<stamp>/`) and the assignment names it. Archive only builds an open test uses.

*Built (I235).* To hold a test on the build it starts on, from a clean checkout of that commit:

1. `pnpm build:web`, then `pnpm beta:pin`. It archives the beta page as `beta/builds/<build>.html` (the seven-character
   commit in every report's stamp) and refuses a build that doesn't match its checkout.
2. Add `"build": "<build>"` to the test's assignment in `beta/assignments.json`, and commit both.

From the next deploy the beta serves it at `/b/<build>/`. On any other build the tester's home shows the test with
*Open on its build*, a link to that page, where it starts as usual. Pin before testers open the test: a game saved by a
newer build may not load on an older one. When the test closes, remove the `build` line and the archived file.

## Order

B1 positions + build stamp + test autosave key → B2 feedback + Worker API + D1 → B3 assignments file, tester home,
owner page → B4 demo Worker. Each lands on `main` after the browser suite.

## Status (December 5, 2026)

B1–B4 are built and tested (D176; I230–I232 in DECISIONS.md). The beta's feedback service answers once the dashboard steps
below are done (`docs/HOSTING.md`, steps 4 and 5); until then the page falls back to email, as before. Not built yet:
the *Later* list. Pinning a build for a long-running test is built too (I235).

## What you do in the dashboard (once)

- Create a D1 database named `payoff-beta` and send me its ID (not a secret), so `wrangler.jsonc` can bind it.
- Send me the Access application's **Audience (AUD) tag** for the `payoff` Worker (not a secret).
- Add a Worker secret `OWNER_EMAIL` with the address you sign in with (a secret, so it stays out of the repository).
- For the demo: create a Worker `payoff-demo` connected to this repository with the deploy command
  `npx wrangler deploy -c wrangler.demo.jsonc`, and leave Access off it.

The step-by-step versions are in `docs/HOSTING.md`, steps 4 (the database, the audience tag, the owner) and 5 (the demo).

## Later

- **Founding Playtesters.** A private thank-you and a credit for testers who opt in. For your own view, the owner page can
  show who finished assignments, explained a confusing decision, reproduced a bug, or came back to check a fix.
- **Cloud saves**, only if testers lose progress or switch devices often enough to hurt a test.
- **A Demo Challenge** (same scenario, seed, difficulty and build for everyone), informal until results can be verified.

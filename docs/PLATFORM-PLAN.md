# PAYOFF · Platform plan: lift the page limit, then desktop and Steam

**Approved by the owner · 21 December 2026** (decisions under [Owner calls](#owner-calls))

[Where we are](#where-we-are) · [Track A · Lift the page limit](#track-a--lift-the-page-limit) · [Track B · Saves](#track-b--saves) · [Track C · Desktop and Steam](#track-c--desktop-and-steam) · [Not doing](#not-doing) · [Owner calls](#owner-calls)

## The short version

The 6 MiB ceiling is our own rule for one file, not a limit of the browser. Moving the portraits and painted scenes out of that file frees more than half of it, and the hosted site already serves finish art, flashes and sounds this way. Do that first. A desktop and Steam version stays written down as a later **packaging** track built from the same code, but it is not scheduled. No engine rewrite.

## Where we are

Measured on the Version 257 build.

| Part of the page (`dist/site/index.html`) | Bytes | Share |
| --- | ---: | ---: |
| Portraits (`#portrait-data`, WebP as data URLs) | 2,300,492 | 37% |
| Program code | about 1,850,000 | 29% |
| Painted scenes (`#scene-data`) | 1,309,603 | 21% |
| Fonts (inlined) | 425,852 | 7% |
| Styles, markup, licences and the rest | about 400,000 | 6% |
| **Whole page** | **6,286,801** | 6 MiB limit: 6,291,456 |

- Since the split, `packages/web/build.ts` limits the page to 3 MiB and checks the folders separately. The portrait limit is 3.5 MiB and the scene limit is 1.5 MiB as of Version 266.
- The hosted site is **already more than one file**: beside `index.html` it serves 364 art and sound files, about 13.5 MB, in `finishes/` (248 files), `flashes/` (80) and `sounds/` (36), each named by content hash with a year-long immutable cache. `finish-load.ts` already treats a missing file as missing and falls back. The content policy already allows `img-src 'self'` and `media-src 'self'`.
- Data URLs inflate pictures by about a third. The same portraits as files are about 1.7 MB.
- Cloudflare Workers static assets allow files up to 25 MiB each and thousands of files per site, far beyond our needs.
- Browser storage, not page size, is the real browser constraint: `localStorage` is small and a browser can clear it. Track B covers it.

## Track A · Lift the page limit

Three releases, numbered by the release owner in the [integration plan](INTEGRATION-PLAN.md). **Work on A1 starts as soon as Version 257 is on `main`.** Classic lettering (258) and draft safety (259) keep the numbers already handed out because their branches are ready or under way; A1 takes the next free number when it passes the gate. Codex 12's page size audit (`docs/page-size-audit`) supplies the measurements and the before/after proofs.

| Release | What moves | Page after | Fallback while a file loads or is missing |
| --- | --- | ---: | --- |
| **A1 · Portraits as files** (shipped in Version 260, I393) | `#portrait-data` → `portraits/<id>.<hash>.webp`, heads and busts, loaded when a face is first shown and kept in memory | about 4.0 MB | Today's flat drawn portrait from `art.ts` |
| **A2 · Scenes as files, except the title** (shipped in Version 264, I397) | `#scene-data` → `scenes/<name>.<hash>.webp`. The title painting stays inline because it draws in the first render. | about 2.9 MB | The scene's flat colour block and type, as on a slow connection today |
| **A3 · Play offline after the first visit** (shipped in Version 267, I400) | A small service worker caches the page and every art file it has fetched; later visits work with no connection. Add `worker-src 'self'` to the content policy. | unchanged | The network |

Rules for all three:

- **Budgets stay, retargeted.** Replace the single 6 MiB cap with a **page budget of 3 MiB** for code, fonts, styles and the title painting, plus a budget per art folder. The build still fails past any of them, so the page can't creep back.
- **Same pictures, same look.** Moving a file must not re-encode it unless the audit's proofs were approved. Browser checks compare that each face and scene still appears, and that the fallback appears when a file is blocked.
- **Saves are untouched.** No save field, no engine change, no rules change.
- **Both sites.** The beta (`payoff`) and the demo (`payoff-demo`) build from the same folder; the Access gate covers the new files on the beta automatically.
- **The downloadable single file.** `dist/payoff.html` today is the whole game with nothing outside it. It stays, as a **lite** offline copy: after A1 and A2 it plays fully from disk with the flat drawn portraits and scenes. It is not held to the art budgets and needs no new size check.

What this unlocks: room for the card advice wording, Review 17's screens and the phone fixes without trimming, and a path for art like Stroud vs. Slade as separate files (Codex 12 prices the options).

## Track B · Saves

Already planned, not new work here.

- The world-history design (V4.2) moves saves to a proper database in stages; P3 makes its exact saves the writer and maps Review 36's recovery paths. Until then today's save file stays protected.
- On the web, ask the browser to keep the site's storage (`navigator.storage.persist()`) once P3 lands, so a browser doesn't clear a long career to free space.
- On desktop (Track C) the same database lives in a file in the player's user folder, which is what desktop players expect and what Steam Cloud can sync.

## Track C · Desktop and Steam

**When:** not scheduled. The owner opens it when they decide to sell the game. The plan's earliest sensible point remains after A3 and V4.2 P3, so that the shell wraps a page that already plays offline with sturdy saves. Nothing in Track C blocks or changes Tracks A and B; it reuses their output.

**How:** wrap the existing web build in a desktop shell.

| Choice | For | Against | Recommendation |
| --- | --- | --- | --- |
| **Electron** | Ships its own Chromium, the same engine our browser suite tests, so Windows and Mac look identical to the web. Playwright can drive it, so the suite can run against the packaged app. | Download around 100 MB; more memory. | **Use this.** Consistency matters more than size for a 2D desk game. |
| Tauri | Small download; uses the system's own web view. | Mac uses WebKit (Safari's engine), which we don't test; fonts and layout would differ. | Revisit only if size becomes a complaint. |
| A native engine (Unity, Godot) | — | Throws away the tested engine, about 400 browser checks and the paper-and-screens design. | No. |

Steps, each its own small release once the track opens:

1. **C1 · Desktop shell.** Electron app that loads the built site from disk, with art files beside it and no network needed. Saves in the user-data folder. Export and Import kept. Build installers for Windows and Mac on GitHub Actions (a macOS runner for the Mac build).
2. **C2 · Test the packaged app.** Run the browser suite against the Electron build in CI, at least on Windows and Mac once per release.
3. **C3 · Steam.** Steamworks: Steam Cloud for the save folder (Auto-Cloud needs no code), achievements for goals the game already judges, a beta branch that mirrors the beta site. Store page, capsule art and trailer (the Stroud vs. Slade animatic is a starting point).
4. **C4 · Release channel.** A Steam build per version from the same commit as the sites, with the build stamp in the About screen as today.

Costs and obligations to accept before opening the track:

- Steam Direct fee, $100 per game (returned after $1,000 in sales).
- Apple Developer Program, $99 a year, for signing and notarizing the Mac build. Valve recommends notarized Mac builds.
- A Windows code-signing certificate is optional on Steam but avoids warnings for players who download outside it.
- A price, store copy, age rating questionnaire and support address.
- Testing time on Windows and Mac for every release, and a slower release rhythm than pushing to `main`.

## Not doing

- Rewriting the game in a native engine.
- Mobile app stores. The same wrapper approach (for example Capacitor) could serve them later; the phone audit work keeps the web version good on phones meanwhile.
- Loading anything from third-party servers. Art stays on our own Workers and, on desktop, on disk.

## Owner calls

Decided by the owner on 21 December 2026, one at a time:

| Question | Decision |
| --- | --- |
| When does Track A start? | **Right after Version 257.** Work on A1 begins once 257 is on `main`; Classic lettering (258) and draft safety (259) keep their numbers and A1 takes the next free one. |
| Keep the downloadable single file `dist/payoff.html`? | **Yes, as a lite copy** with drawn portraits and scenes; the hosted sites are the full game. |
| New page budget? | **3 MiB** for code, fonts, styles and the title painting, plus a budget per art folder. |
| When does Track C start? | **Not planned yet.** It stays written down, unscheduled, until the owner decides to sell the game. |
| Which desktop shell, when it opens? | **Electron.** |

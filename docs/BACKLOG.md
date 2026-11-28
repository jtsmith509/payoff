# Backlog: designer ideas for after M1a

Ideas the designer has raised for later. Not in M1a scope (brief §1); each needs design work before it becomes a step.

## 1. Era attributes as letter grades (raised 2026-11-28)

Each era (and possibly each territory or promotion) carries letter-graded attributes describing its audience, for example:
- **Suspension of Disbelief:** how much the crowd buys the work as real (kayfabe strength).
- **Crowd expectations:** how much the audience values Physicality, Storytelling, Persona, heat and finishes.

These would weight existing formulas (e.g., the phase grade weights in match quality, the appeal terms, buzz from finishes) by era, so the same wrestler draws and rates differently in different eras. They also give the news media and inbox (design doc §23) data to talk about.

## 2. Show time as a limiting resource (raised 2026-11-28)

Every show gets a fixed running time, set by era, promotion size and show type (house show vs TV vs big show). The booker must fit everything into it:
- match lengths (which already drive quality through t_opt and stamina, spec §4.6);
- segments: interviews, announcer segments, backstage segments, promos.

The booker allocates minutes and can't go over. This turns time into a real tradeoff alongside focus, production and hype (spec §4.7), and gives backstage segments a real cost and value.

## 3. A first-class name and place generator (raised 2026-11-28; started in parallel with step 8)

The generator should produce high-quality, varied, never-nonsensical names: people (coherent first and last names, e.g. never "Jose Wong"), ring names, nicknames, arena and venue names, promotion names, show and event names, and match and feud names. Rules:
- Never use real people or real organizations (no real wrestlers, promoters, promotions or named arenas).
- Invented organizations and regions are fine; real cities may be used.
- Not repetitive across a world or across worlds.

Status: being built as a standalone module (`packages/engine/src/gen/naming/`) on branch `feature/naming-generator`, to be reviewed by the designer and then wired into world generation (replacing `gen/names.ts` and the fixed fictional town names, O27).

## 4. Talent recognition as a graded, growing skill (raised 2026-11-28)

A letter-graded "talent scout" / "talent recognition" skill that reduces the fog of war, alone or combined with other skills.

- **What it does:** shrinks estimate error (spec §1.6). It could act on the estimate error σ directly, speed up how fast an observer learns from watching (n_obs), or extend to hidden values estimates don't cover today (ceilings, potential; ceiling inference is M1b).
- **How it develops:** it grows when you push underrated high-potential wrestlers: you trusted your eye over the consensus, and the wrestler's true ceiling proves you right. It falls when you push unknown quantities with low ceilings: you backed someone the evidence didn't support, and he topped out.
- **Hooks in M1a:**
  - the estimate model (`core/belief.ts`): σ0 = 20 × (1.2 − skill);
  - the owner's and booker's Talent Evaluation grades, which are fixed in M1 (spec §2.4);
  - "push", which can be measured from card position, focus share and wins over a window;
  - "underrated", which is the gap between the true grade or ceiling and the public or consensus estimate at the time of the push.
- **Design questions:**
  - who holds it (owner, booker, a new scout role);
  - how "proved right" is judged, and over what horizon (ceilings reveal slowly);
  - whether it can be gamed;
  - how it interacts with Talent Evaluation (replace it, or sit on top of it).

## 5. Platforms: web first, desktop for Steam (raised 2026-11-28; plan agreed 2026-11-28)

Build the game once with web technology and ship it two ways: a browser version for demos and playtests, and the same code wrapped as a desktop executable for the Steam release. The engine is pure TypeScript with no file, network or clock access, so it runs identically in both: a 30-year world takes about 3 s, a single year about 0.1 s, with no server.

**Phase 1: web version (demos and playtests)**
- **Front end (to build):** a page that shows a week's cards and results, the books and the year-end scores. Run the simulation in a web worker so the page stays responsive.
- **Why first:** zero-friction feedback (a link, no install) for testers, early fans, publishers and outside reviewers, and every player always runs the newest build while tuning continues.
- **Hosting (free):** Cloudflare Pages is the first choice (free, deploys from the private GitHub repo `jtsmith509/payoff`, free `*.pages.dev` address, custom domain optional). Netlify and Vercel offer similar free tiers. GitHub Pages is free only for public repos.
- **Quickest share:** a single-page build can also be published as a private claude.ai page and shared by link.

**Phase 2: desktop executable (the Steam release)**
- **Why:** Steam sells executables; a desktop build unlocks Steamworks (achievements, cloud saves, the overlay, workshop mods); players expect offline play and save files they can find, back up and mod (30-year careers make large saves); and an installed game reads as a finished product.
- **Wrapper:** Electron is the default: the most proven route to Steam, mature Steamworks bindings, and the same rendering everywhere, since it ships its own Chromium. Its 100–150 MB install hardly matters for a text- and data-heavy sim. Tauri (about 10 MB, but it uses each OS's own web view, so rendering can differ on macOS and Linux, and its Steam integration is less mature) stays an option to revisit.
- **Costs:** Apple's developer program (about $99 a year) to sign and notarize a macOS build; Windows signing is optional for a Steam-distributed game; the Steam Direct fee per title.

**Design rules for both phases (from the start of the front end)**
- Keep the engine pure: no host APIs in `packages/engine` (already enforced by tsconfig and ESLint).
- Put saving behind one small interface: browser storage (IndexedDB) on the web, real files on desktop. That is the only real platform difference for this game.
- Keep Steam-specific features (achievements, cloud saves) behind an optional platform layer, so the web build runs without them.
- No accounts or backend needed for either phase. Only shared leaderboards or online features would need one (for example Supabase's free tier). A custom domain is optional (about $10–15 a year).

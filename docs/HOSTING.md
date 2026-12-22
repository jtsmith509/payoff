# Hosting the playtest: a Cloudflare Worker behind Cloudflare Access

The game is served by a Cloudflare Worker named `payoff` at `https://payoff.jtsmith509.workers.dev`. Cloudflare now runs static sites as Workers: Pages still works, but new projects default to Workers.
- Workers Builds rebuilds the site from this repository on every push to `main`.
- `wrangler.jsonc` at the repository root tells the Worker to serve `packages/web/dist/site`, and to send only `/api/*` to its script (`packages/web/worker`), which answers the beta's feedback and tester routes (D176).
- Cloudflare Access sits in front. Today only the account owner gets in; once the testers' policy is added (step 3), a tester enters their email address, gets a one-time code by email, and plays. You add or remove testers by email, and you take the gate down from the Worker's Access tab.

The build writes the hosted game to `packages/web/dist/site/` (I147).
- `index.html` contains the game, fonts and art indexes. It loads pictures and sound from the same site.
- `portraits/` holds the painted heads and busts (I393). Each WebP has a content hash in its name and an immutable one-year cache, like the files in `finishes/`, `flashes/` and `sounds/`.
- `scenes/` holds the painted scene bases, variants and layers (I397) with content hashes and the same immutable one-year cache. The folder has a 1.5 MiB limit. The two title paintings stay in `index.html` and count towards the 3 MiB page limit.
- `_headers`: a strict content security policy, `nosniff`, no referrer, and `X-Robots-Tag: noindex` while it's a private playtest.

The browser checks run against this exact folder, headers included.

## 1. Connect the Worker to the repository (about 5 minutes)

The Worker created from the dashboard starter serves "Hello world". Point it at the repository instead:

1. Dashboard → **Workers & Pages** → **payoff** → **Settings → Build** → **Connect** to Git.
2. Choose GitHub and give the Cloudflare app access to **only** `jtsmith509/payoff`. Branch: `main`.
3. Build settings:
   - Build command: leave it empty. Cloudflare installs the dependencies by itself, and the deploy builds the site first: `wrangler.jsonc` runs `pnpm build:web` before every deploy.
   - Deploy command: `npx wrangler deploy` (the default)
   - Root directory: `/` (the default)
   - Preview command (the command for branches other than `main`; before December 2026 it was called "Non-production branch deploy command"). It isn't on the production settings: in **Settings → Build**, switch the toggle from **Production** to **Previews Base**, and it's the **Deploy command** there. Leave the default, `npx wrangler preview`. It makes a Preview of the branch with its own link, from the settings in the `previews` block at the end of `wrangler.jsonc`. That block is deliberately empty, so a Preview's API stays off and never touches testers' reports. The Worker's Access (step 2, all traffic) covers Preview links too. Don't type `npx wrangler versions upload` here: a Worker that has moved to Worker Previews accepts only commands that call `wrangler preview` (see the notes).
4. Save. Then trigger a build, either with **Retry**/**Deploy** on the latest commit or by pushing to `main`.
5. pnpm's version comes from `packageManager` in `package.json` (pnpm 10.28.0), and Node from `.nvmrc`. If the build complains about either, add the build variables `PNPM_VERSION` = `10.28.0` and `NODE_VERSION` = `22`.

When it has deployed, `https://payoff.jtsmith509.workers.dev` shows the title screen instead of "Hello world".

## 2. Put Cloudflare Access in front of it (done 2026-12-01)

As the dashboard showed it in December 2026:

1. Worker **payoff** → **Domains** tab. Under each Worker URL it says "Anyone with this URL can visit." Click **Enable Access →**.
2. The **Manage Worker access** dialog:
   - **Scope: All traffic.** "Previews only" leaves the main address open.
   - **Authentication policy:** this offers only Cloudflare's two ready-made policies until you make your own. Choose **Cloudflare account**, so only members of the Cloudflare account (you) get in. **Never choose "Email domain"**: for a Gmail address that would let in every Gmail user.
   - **Apply Access.**
3. **Check it.** Open the address in a private window: you should get the Cloudflare Access sign-in on the team's address (`billowing-lab-410d.cloudflareaccess.com`), not the game. Checked from the build container on 2026-12-01: the address answers with a redirect to that sign-in, and the game isn't served.

## 3. Let testers in (when the playtest starts)

The "Cloudflare account" policy lets in only you. For testers, make a policy that lists their emails, then add it beside the first:

1. **one.dash.cloudflare.com** → **Access → Policies** (or **Access controls → Policies**) → **Add a policy**:
   - **Name:** `Payoff testers`
   - **Action:** Allow
   - **Include → Emails:** each tester's address, and yours, so you can test the email-code sign-in yourself
   - **Require → Login Methods → One-time PIN**, if it's offered. If it isn't, first add it under **Settings → Authentication → Login methods → Add new → One-time PIN**. Don't put "One-time PIN" under Include: that would let in anyone who can receive an email.
   - **Session duration:** 24 hours to a week, so testers aren't asked for a code every visit.
2. Worker **payoff** → **Access** tab → manage access → **Add policy** → search `Payoff testers` → add it beside "Cloudflare account" → **Apply Access**. A visitor gets in if either policy matches.

Each code works once and expires after 10 minutes. Some workplace email scanners open links and use up the code; if a tester sees "already used", have them request a new code.

If you ever move to a custom domain, check that Access covers it too ("All traffic" should), or the domain is left open.

## 4. Turn on the beta's feedback service (D176; done 2026-12-05)

Until this is done the game works as before, and **Give feedback** writes an email instead. Three settings:

Done on 2026-12-05: the database and the audience tag are in `wrangler.jsonc`, and `OWNER_EMAIL` is a Worker secret. **A name in `wrangler.jsonc` must not also exist as a variable or secret in the dashboard:** the deploy fails on the clash. That happened once with `ACCESS_AUD`, fixed by deleting the dashboard entry.

1. **The database.** Dashboard → **Storage & Databases → D1** → **Create database** → name `payoff-beta` (any location). Copy its **Database ID** (not a secret) and send it to me: it goes in `wrangler.jsonc` as the binding `DB`. It has to live in the file, because each deploy replaces the bindings set in the dashboard. The tables are created by the Worker on first use.
2. **The Access audience tag.** **one.dash.cloudflare.com** → **Access → Applications** → the application for the `payoff` Worker → **Overview** (or Configure → Basic information) → **Application Audience (AUD) Tag**. Copy it (not a secret) and send it to me: it goes in `wrangler.jsonc` as the var `ACCESS_AUD`. The Worker checks every request's Access token against it and the team's public keys, so a request that didn't come through Access is refused.
3. **The owner.** Worker **payoff** → **Settings → Variables and Secrets** → **Add** → type **Secret**, name `OWNER_EMAIL`, value: the address you sign in to Access with. A secret survives deploys and stays out of the repository. Only that address can read reports, reply, and set testers' cohorts.

**Check it.** Signed in, the title screen's footer says **Give feedback** (a button, not an email link) and mentions that a report goes to the developer. Before steps 1 and 2 are pushed, `https://payoff.jtsmith509.workers.dev/api/me` answers `{"error":…}` with status 503; after them, your own tester record.

Saves stay in each tester's browser. A report carries the build, scenario, difficulty, territory, week and screen, and a copy of the game only when the tester ticks the box.

## 5. The public demo (D176 B4)

A second Worker, `payoff-demo`, serves the same game in demo mode at `https://payoff-demo.jtsmith509.workers.dev`: the title leads with **Play Demo** (Road to December on Easy), there are no playtests or tester features, and feedback is an email. It has no script and no Access. Each push to `main` rebuilds both Workers from the same commit.

1. Dashboard → **Workers & Pages** → **Create** → **Import a repository** → GitHub → `jtsmith509/payoff`.
2. Name it `payoff-demo` (it must match `name` in `wrangler.demo.jsonc`).
3. Build settings: build command empty; **Deploy command** `npx wrangler deploy -c wrangler.demo.jsonc`; **Preview command** (under **Previews Base**, see step 1.3) `npx wrangler preview -c wrangler.demo.jsonc`, typed in, because the default reads the beta's `wrangler.jsonc` (see step 1.3); branches get public demo Previews with their own `workers.dev` links; root directory `/`. Add the build variables from step 1.5 if the build complains about pnpm or Node.
4. Deploy. **Leave Access off** this Worker (its **Domains** tab says "Anyone with this URL can visit"), and check in a private window that the title says *Official program · Demo* and leads with **Play Demo**.

The demo keeps `noindex`, so search engines don't list it; share its address where you want players. Saves belong to each address: a demo game doesn't appear on the beta, and testers can move one with Export and Import.

## 6. The game's own domain (I279)

`payoffwrestling.com` is registered with Cloudflare's registrar on this account (December 2026, renewing at cost each year; leave auto-renew on). Its DNS is on Cloudflare, so a Worker can claim a hostname in its Wrangler file and every deploy keeps it:

- **`payoffwrestling.com` and `www.payoffwrestling.com` serve the public demo** (`routes` in `wrangler.demo.jsonc`, `custom_domain: true`). Cloudflare creates the DNS records and the certificates on the first deploy after the change; allow a few minutes. The demo's link preview points at `https://payoffwrestling.com` (`packages/web/build.ts`). `payoff-demo.jtsmith509.workers.dev` is off (error 1042): a Wrangler file with routes turns the workers.dev address off unless it sets `workers_dev`, and the demo doesn't need it.
- **`beta.payoffwrestling.com` serves the testers' build** (`routes` in `wrangler.jsonc`). It was added first as a public hostname of the `payoff` Access application (**Zero Trust → Access → Applications → payoff → Destinations → Add public hostname**), so the address was never open; the application's policy and audience tag are unchanged, so the feedback service needs nothing new. Check it in a private window: it should show the Access sign-in, not the game. Never add a custom domain to `payoff` from the Worker's **Domains** tab without Access covering it first. `payoff.jtsmith509.workers.dev` stays, behind Access as before: `wrangler.jsonc` sets `"workers_dev": true`, because the routes alone turned it off (error 1042 on Dec. 6, 2026), and testers' saves from before the custom domain live there.
- **If a deploy fails on the routes** ("zone not found" or a hostname already in use), check that the domain shows as **Active** under **Domains → Overview**, and that no DNS record already exists for that hostname; delete a leftover record and redeploy.

## Offline play on the beta and demo

After a first online visit, `/sw.js` keeps a copy of the game and only the art and sounds the page has requested. Open the same address in the same browser. The page tries the network first, so Access can still ask you to sign in. Without a connection, the stored game opens and missing art uses its usual drawing. A new build replaces the page and removes obsolete files. The worker leaves saves, tester requests and pinned pages alone. Removing Access cannot erase copies already on a device.

- To clear the offline copy in Chrome, close the other game tabs. In **DevTools → Application → Service Workers**, click **Unregister** for this site. Under **Cache Storage**, delete `payoff-art` and the `payoff-page-…` caches. Leave **Local Storage** alone to keep your saves. The next online visit installs the worker again.
- For an emergency shutdown, deploy [offline-kill.js](../packages/web/scripts/offline-kill.js) in place of the generated `dist/site/sw.js` at the same URL, keeping its `no-cache` header. Leave it there while offline play is disabled. When browsers next check for an update online, it clears only Payoff's caches and unregisters itself. The normal build never ships this file.

## Managing testers

- Testers reach you at **payoffwrestling@gmail.com**: the title screen and the finale both link to it (I148). Once step 4 is done, testers on the beta file reports from the game instead. Use the same address on sign-up posts and forum signatures, never a personal one.

- **Add or remove someone:** Zero Trust → Access → Policies → `Payoff testers` → edit the email list. A removed tester can still play until their current session expires. To cut them off immediately, revoke their session under **My Team → Users**.
- **Pause everyone:** set the policy's action to **Block**, or remove all emails.

## Taking the gate down (going public)

1. Turn Access off: Worker **payoff** → **Access** tab → remove the protection (or, on the **Domains** tab, the access setting under each Worker URL).
2. Allow search engines: remove the `X-Robots-Tag` line from the `_headers` that `packages/web/build.ts` writes, then push to `main`.

## Notes

- **Saves belong to each website.** A game played on the claude.ai page doesn't appear on `payoff.jtsmith509.workers.dev`. Testers can move one with **Load Game → Export**, then **Import**.
- **Export off claude.ai** is a normal file download. It works anywhere.
- **Link previews** (the card chat apps and forums show for a pasted link) need the site to be reachable. Behind Access they show nothing; once the gate is down they show the title card (`og.png`). After moving to a custom domain, set `PAYOFF_SITE_URL` as a build variable so the preview points there.
- **If pushes stop deploying.** Every row on the Worker's Deployments list should carry a commit hash and message. Rows saying "Empty commit message", and no Cloudflare check on the commits in GitHub, mean Cloudflare isn't hearing about pushes. Settings → Builds then shows "This project is disconnected from your Git account", and the **Cloudflare Workers and Pages** app is missing from GitHub's **Installed GitHub Apps** (being listed under Authorized GitHub Apps isn't enough). The usual cause is the app's repository access: it's shared by every Cloudflare project on the account, and in December 2026 it had been narrowed to another site's repository (`remy-web`) only, so `payoff` could be typed into Cloudflare's Connect dialog but not reached. The fix: GitHub → Installed GitHub Apps → Cloudflare Workers and Pages → Configure → add `payoff` beside the other repositories (removing one breaks that site) → Save; then in Cloudflare, Builds → Connect → `jtsmith509/payoff`, branch `main`, and the commands as in step 1. Clear the build command Cloudflare suggests (`npm run build`): the repository has no root `build` script, and `wrangler.jsonc` builds the site itself. This happened between Dec. 1 and Dec. 4, 2026: builds ran only when started by hand until the repository was reconnected.
- **If every branch build fails but `main` deploys.** Open a failed build on the Worker's build history (Settings → Build, or the **Details** link on the commit's Cloudflare check in GitHub) and read the last lines. From about Dec. 15, 2026, every non-`main` push failed on both Workers with ``Your Wrangler configuration is missing a `previews` block``. Both Workers had moved to Cloudflare's Worker Previews, whose Preview command is `npx wrangler preview`, and it refuses to run without that block. Typing `npx wrangler versions upload` in the field didn't take: Worker Previews accepts only commands that call `wrangler preview`, and the move can't be undone. The fix was a `previews` block in both Wrangler files and the demo's own Preview command (steps 1.3 and 5.3). `main` was never affected, because it runs `npx wrangler deploy`. A branch build failing says nothing about whether `main` will deploy, so release checks use the build on `main` after the merge.
- **If `main` builds pass but the site doesn't change.** Compare the title's build number (or `<meta name="payoff-build">` in the page source) with the commit on `main`. On Dec. 20–21, 2026, `payoff-demo`'s production **Deploy command** had been changed to `npx wrangler versions upload -c wrangler.demo.jsonc` while the branch setting was being fixed (check `payoff`'s too if this happens again). A `versions upload` build passes but only uploads a version; it never makes it live, so the site stayed on `5711793` through two green builds. The production Deploy command must stay `npx wrangler deploy` (`payoff`) and `npx wrangler deploy -c wrangler.demo.jsonc` (`payoff-demo`); `wrangler preview` belongs only under **Previews Base**. After fixing the field, start a new production build (push to `main`, or **Retry** the latest one) and check that the build number changes.
- **Caveat.** These steps follow Cloudflare's Workers and Zero Trust docs and community reports as of November 2026; the official pages couldn't be fetched from the build container. The dashboard moves things around now and then. The menu names may differ slightly, but the shape (a Worker built from the repository, with Access on its workers.dev and preview addresses) is the same.

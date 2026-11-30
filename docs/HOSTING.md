# Hosting the playtest: a Cloudflare Worker behind Cloudflare Access

The game is served by a Cloudflare Worker named `payoff` at `https://payoff.jtsmith509.workers.dev`. Cloudflare now runs static sites as Workers: Pages still works, but new projects default to Workers.
- Workers Builds rebuilds the site from this repository on every push to `main`.
- `wrangler.jsonc` at the repository root tells the Worker to serve `packages/web/dist/site` and nothing else.
- Cloudflare Access sits in front: a tester enters their email address, gets a one-time code by email, and plays. You add or remove testers by email, and you take the gate down with one toggle.

What the build produces (I147): `packages/web/dist/site/` holds two files.
- `index.html`: the whole game in one file, with fonts inlined and nothing loaded from elsewhere.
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
   - Non-production branch deploys: leave the default (`npx wrangler versions upload`). Other branches then get preview addresses, which Access protects too (step 2 below).
4. Save. Then trigger a build, either with **Retry**/**Deploy** on the latest commit or by pushing to `main`.
5. pnpm's version comes from `packageManager` in `package.json` (pnpm 10.28.0), and Node from `.nvmrc`. If the build complains about either, add the build variables `PNPM_VERSION` = `10.28.0` and `NODE_VERSION` = `22`.

When it has deployed, `https://payoff.jtsmith509.workers.dev` shows the title screen instead of "Hello world".

## 2. Put Cloudflare Access in front of it (about 5 minutes)

1. Worker **payoff** → **Settings → Domains & Routes** (newer dashboards: the **Domains** tab). For **workers.dev**, click **Enable Cloudflare Access**. Do the same for **Preview URLs**.
   - If Cloudflare Zero Trust isn't set up yet, it asks you to pick a team name and plan first. Choose **Free**; it covers up to 50 users, though it may ask for a card even on the free plan.
2. **Set who's allowed.** Click **Manage Cloudflare Access**, which opens the policy Cloudflare created (named "payoff - Production"). Set it to **Allow**:
   - **Include**: Emails, listing each tester's address, yours first.
   - **Require**: Login Methods, One-time PIN.
   
   Don't put "One-time PIN" under Include. That would let in anyone who can receive an email.
3. **Turn on email codes**, if they aren't already: Zero Trust → **Settings → Authentication → Login methods → Add new → One-time PIN**.
4. **Session length**: 24 hours to a week is reasonable for a playtest, so testers aren't asked for a code every visit.
5. **Check it.** Open the address in a private window. You should get Cloudflare's sign-in page, not the game. Enter your email address, then the code from your inbox; the game loads.

Each code works once and expires after 10 minutes. Some workplace email scanners open links and use up the code; if a tester sees "already used", have them request a new code.

If you ever move to a custom domain, add it to the same Access application (or protect it with its own), or the domain is left open.

## Managing testers

- Testers reach you at **payoffwrestling@gmail.com**: the title screen and the finale both link to it (I148). Use the same address on sign-up posts and forum signatures, never a personal one.

- **Add or remove someone:** Zero Trust → Access → Applications → the app → **Policies** → edit the email list. A removed tester can still play until their current session expires. To cut them off immediately, revoke their session under **My Team → Users**.
- **Pause everyone:** set the policy's action to **Block**, or remove all emails.

## Taking the gate down (going public)

1. Turn Access off: Worker **payoff** → **Settings → Domains & Routes** → workers.dev → **Disable Cloudflare Access**. If it isn't needed elsewhere, delete the application in Zero Trust → Access → Applications.
2. Allow search engines: remove the `X-Robots-Tag` line from the `_headers` that `packages/web/build.ts` writes, then push to `main`.

## Notes

- **Saves belong to each website.** A game played on the claude.ai page doesn't appear on `payoff.jtsmith509.workers.dev`. Testers can move one with **Load Game → Export**, then **Import**.
- **Export off claude.ai** is a normal file download. It works anywhere.
- **Caveat.** These steps follow Cloudflare's Workers and Zero Trust docs and community reports as of November 2026; the official pages couldn't be fetched from the build container. The dashboard moves things around now and then. The menu names may differ slightly, but the shape (a Worker built from the repository, with Access on its workers.dev and preview addresses) is the same.

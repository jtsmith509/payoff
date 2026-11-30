# Hosting the playtest: Cloudflare Pages behind Cloudflare Access

Cloudflare Pages builds the game from this repository on every push to `main`. It serves the single page at `https://<project>.pages.dev`. Cloudflare Access sits in front of it: a tester enters their email address, gets a one-time code by email, and plays. You add or remove testers by email address, and you take the gate down by deleting one Access application.

What the build produces (I147): `packages/web/dist/site/` holds two files.
- `index.html`: the whole game in one file, with fonts inlined and nothing loaded from elsewhere.
- `_headers`: a strict content security policy, `nosniff`, no referrer, and `X-Robots-Tag: noindex` while it's a private playtest.

The browser checks run against this exact folder, headers included.

## 1. Create the Pages project (about 5 minutes)

In the Cloudflare dashboard, go to **Workers & Pages → Create → Pages → Connect to Git**:

1. Connect GitHub. When GitHub asks, give the Cloudflare app access to **only** `jtsmith509/payoff`.
2. Project name: `payoff`. The site will be `payoff.pages.dev`; if that name is taken, Cloudflare adds a suffix.
3. Production branch: `main`.
4. Framework preset: **None**.
5. Build command: `pnpm build:web`.
6. Build output directory: `packages/web/dist/site`.
7. Root directory: leave blank.
8. Environment variables (Production and Preview):
   - `PNPM_VERSION` = `10.28.0`. Pages doesn't read the pnpm version from the lockfile.
   - Node comes from the repository's `.nvmrc` (22.23.5), which Pages reads. If the build complains about Node, also set `NODE_VERSION` = `22`.
9. **Save and Deploy.** The first build takes a few minutes. Pages installs dependencies itself, because it finds `pnpm-lock.yaml`.

From then on, every push to `main` redeploys production. A push to any other branch gets its own preview address (`<branch>.payoff.pages.dev`). If you'd rather not have previews, turn them off under **Settings → Builds → Branch control**.

## 2. Put Cloudflare Access in front of it (about 10 minutes)

Access is part of Cloudflare Zero Trust. Its free plan covers up to 50 users. The onboarding may ask for a payment method even for the free plan.

1. **Turn on Zero Trust.** Dashboard → **Zero Trust**. Pick a team name (it becomes `<team>.cloudflareaccess.com`) and the **Free** plan.
2. **Enable email codes.** Zero Trust → **Settings → Authentication → Login methods → Add new → One-time PIN**. New accounts may not have it on by default.
3. **Protect the previews, then production.** In the Pages project: **Settings → General → Access policy → Enable**. This creates an Access application, but it only covers preview addresses (`*.payoff.pages.dev`), not the production site.
4. **Extend it to production.** Zero Trust → **Access → Applications** → open the application step 3 created (named after the project) → **Edit**.
   - Add a second public hostname for the production address: `payoff.pages.dev`, with no `*.`.
   - Keep both hostnames.
   - If you add a custom domain later, add it here too. Otherwise the login redirect on that domain returns a 404.
5. **Say who's allowed.** In the same application's policy, set the action to **Allow**:
   - **Include**: Emails, listing each tester's address (yours first).
   - **Require**: Login Methods, One-time PIN.
   
   Don't put "One-time PIN" under Include. That would let in anyone who can receive an email.
6. **Session length**: 24 hours to a week is reasonable for a playtest, so testers aren't asked for a code every visit.
7. **Check it.** Open `https://payoff.pages.dev` in a private window. You should get Cloudflare's sign-in page, not the game. Enter your email address, then the code from your inbox; the game loads.

Each code works once and expires after 10 minutes. Some workplace email scanners open links and use up the code; if a tester sees "already used", have them request a new code.

## Managing testers

- Testers reach you at **payoffwrestling@gmail.com**: the title screen and the finale both link to it (I148). Use the same address on sign-up posts and forum signatures, never a personal one.

- **Add or remove someone:** Zero Trust → Access → Applications → the app → **Policies** → edit the email list. A removed tester can still play until their current session expires. To cut them off immediately, revoke their session under **My Team → Users**.
- **Pause everyone:** set the policy's action to **Block**, or remove all emails.

## Taking the gate down (going public)

1. Delete the Access application: Zero Trust → Access → Applications → the app → **Delete**. Also turn off the Pages project's **Access policy** toggle.
2. Allow search engines: remove the `X-Robots-Tag` line from the `_headers` that `packages/web/build.ts` writes, then push to `main`.

## Notes

- **Saves belong to each website.** A game played on the claude.ai page doesn't appear on `payoff.pages.dev`. Testers can move one with **Load Game → Export**, then **Import**.
- **Export off claude.ai** is a normal file download. It works anywhere.
- **Caveat.** These steps follow Cloudflare's Pages and Zero Trust docs and community reports as of November 2026; the official pages couldn't be fetched from the build container. The dashboard moves things around now and then. The menu names may differ slightly, but the shape (a Pages project, plus an Access application covering both the production and preview hostnames) is the same.

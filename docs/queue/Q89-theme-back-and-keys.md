# Q89 · Theme, Back and safe keys

**Lane** Build · **Branch** `queue/q89-theme-back-and-keys` · **Version** 335 · **Decision** I468 · **Browser checks** 1380–1389

## Why

What's left of [backlog 29](../BACKLOG.md) and of the phone fit list in 78. Colors follow the system with no way to say otherwise, the browser's Back button leaves the game when a file is open, and nobody has checked that a shortcut can't approve something by accident.

## What to build

Look at the current game first. If a part is already there, say so in the report with the version that built it, and leave it alone.

1. **A theme choice** in Settings: System, Light, Dark. Kept in this browser beside text size and spacing. It applies before the first paint.
2. **Back closes what's open.** With a wrestler's file, a help card or a sheet open, the browser's Back and a phone's back gesture close it. A second Back does what it does today.
3. **No accidental approval.** Check every shortcut and every Enter and Space path on the Office, the cards, the call, the broadcast desk and Delegate. A key held down, or pressed as the page changes, never confirms, runs a week or spends money. Fix what fails.
4. **Focus comes back** to the control that opened a panel, on every panel.
5. **Room to read at 320 and 390 px.** The small print on the back of a picture card is at least 12 px. [Q110](Q110-repair-the-phone.md) gives every action its 44 px, so leave that to it.

Start from `origin/release-next`.

## Files

`packages/web/src/page.html`, `packages/web/src/ui/`, `packages/web/src/tapguard.ts`, `packages/web/src/main.ts`, `packages/web/src/cards.ts`, their tests, `packages/web/test-browser/smoke.cjs`, `docs/DECISIONS.md`, `docs/BACKLOG.md`.

## You decide

The order of the choices in Settings, and how Back is recorded in the browser's history.

## Ask

Any new shortcut. Any change to a color the pictures depend on.

## Done when

- The report lists each screen checked with the keys tried and what happened.
- Light and dark both pass the existing contrast checks. The page has about 150 KB left under its 3 MiB limit. Keep this under 8 KB and report the figure.
- `pnpm check` and the browser suite pass. I468 is in `docs/DECISIONS.md`, and the backlog item says what's built.

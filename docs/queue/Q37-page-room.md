# Q37 · Make room in the page

**Lane** Build · **Branch** `queue/q37-page-room` · **Version** 301 · **Decision** I434 · **Browser checks** 1030–1039

## Why

The game is one file, and the owner's limit for it is 3 MiB (3,145,728 bytes). With towns with tastes it stands at 3,062,898, so about 83,000 bytes are left. The living market, five painted halls and the television redesign all need some of that. A smaller file also opens sooner on a phone.

## What to do

Free at least 250,000 bytes without the player seeing or losing anything. Look in this order and stop when you're there. `packages/web/scripts/size-report.mjs` prints the breakdown.

1. **The code** (about 1.95 MB). See what the build does today. Try stronger minifying, dropping dead exports, and one copy of anything bundled twice. Error reports must still name the function or line, or say how to read them.
2. **The fonts** (about 450,000 bytes in 20 files). Keep only the characters the game can print, and check every accented name in the name lists. Look for a weight that's used once and has a near twin.
3. **Data stored as text** (`finish-data`, `flash-data`, `scene-data`, the constants). Shorter keys or packing, unpacked once at the start.
4. **The two title paintings** (about 170,000 bytes). Only if the first three fall short, and only at a quality where a side-by-side at full size shows no difference.

## Files

`packages/web/build.ts` and the packing scripts, the font files, and the modules that read packed data. Don't change any copy, drawing or rule.

## You decide

Which of these to do and how, as long as the build stays one command and gives the same file from the same source each time.

## Ask

Removing a font family, or anything a player could see.

## Done when

- The report gives the size before and after for each step, and for the packed copy that's sent over the network.
- Time from opening the file to the title menu, and from Continue to the Office, is no slower at 4× slowdown. Give five readings of each.
- Screenshots of ten busy screens at 390 and 1280 px match the ones from before, by pixel, apart from anything you can explain.
- Saves from the build before load unchanged, and the offline file still opens from disk.
- `pnpm check` and the browser suite pass. I434 is in `docs/DECISIONS.md`.

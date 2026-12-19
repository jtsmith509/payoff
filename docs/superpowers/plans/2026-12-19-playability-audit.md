# Playability audit implementation plan

See the [design](../specs/2026-12-19-playability-audit-design.md). Baseline is Version 242, `1ea13b1`.

- [x] Reproduce each defect in a fresh browser. Check current code, existing decisions and coverage before edits.
- [x] Test the last two weeks from the archived promotion. Make the title and Load Game follow the paper, review and close using read-only metadata. Cover early closure and storylines separately.
- [x] Check keyboard focus after Dismiss and a choice in More. Keep focus on the new page after the menu closes.
- [x] Measure touch areas in the opening screens and game files in both palettes. Add numbered checks first. Adjust local styles and remeasure at 320, 390 and 430 px, including reduced motion.
- [x] Reproduce blocked access and a rejected write over a saved value. Cover defaults, session choices, recovery and normal reloading in unit and browser tests.
- [x] Test the December budget and subsequent changes inside the Office at all three phone widths. Verify the effects read in full and editing survives resizing. Check the desktop grid as well.
- [x] Compare the light and dark Settings link to the panel. Test sound downloads at a muted show, toggle Sound on in play and check the paper after a skip.
- [x] Verify both October 25 variants, run pnpm check and pnpm test:web, inspect screenshots, record outstanding findings and obtain owner approval.

## Verification

- `pnpm check` passed type checks, lint, all 3,315 tests in 227 files and the generated document check.
- `pnpm test:web` passed on the full rerun with 635 passing assertions in Chromium. This includes the Office sheet (120), the last review (306), both October 25 variants (313, 316 and 341) and the added checks 345–349.
- The first run exposed two test assumptions. Check 299 now records a win on the intended local day. It passed in Los Angeles, UTC and Kiritimati. Check 322 follows View the close for a folded promotion. Storylines and the older sandbox still require the final paper action.
- Checked 320, 390, 430 and 1280 px in both palettes with reduced motion. The 200 captured states fit the page width. Measured the Office grid separately, checked keyboard focus and compared muted and audible shows.
- Additional WebKit checks 345–348 passed. In 349 the browser helper treated Play ahead inside the closed Delegate menu as visible. Explicitly opening Delegate in the WebKit run let the same audio check pass. Also opened Play ahead directly at all three phone widths. This was a separate browser probe, outside the Chromium suite.
- A pre-merge run exposed a race in check 188. Chromium fetched eight files in two batches. Delaying each file by two seconds could reach the four-second cutoff before the painted still arrived. Hold the files until Escape in the skip case. Keep the slow-file fallback check and the game's timeout unchanged.
- See the [audit findings](../../PLAYABILITY-AUDIT.md). The owner approved the seven fixes for Version 243 (I376).

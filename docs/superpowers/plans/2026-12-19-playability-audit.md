# Playability audit implementation plan

See the [design](../specs/2026-12-19-playability-audit-design.md). Baseline is Version 242, `1ea13b1`.

- [x] Reproduce each defect in a fresh browser. Check current code, existing decisions and coverage before edits.
- [x] Test the last two weeks from the archived promotion. Make the title and Load Game follow the paper, review and close using read-only metadata. Cover early closure and storylines separately.
- [x] Check keyboard focus after Dismiss and a choice in More. Keep focus on the new page after the menu closes.
- [x] Measure touch areas in the opening screens and game files in both palettes. Add numbered checks first. Adjust local styles and remeasure at 320, 390 and 430 px, including reduced motion.
- [x] Reproduce blocked access and a rejected write over a saved value. Cover defaults, session choices, recovery and normal reloading in unit and browser tests.
- [x] Test the December budget and subsequent changes inside the Office at all three phone widths. Verify the effects read in full and editing survives resizing. Check the desktop grid as well.
- [x] Compare the light and dark Settings link to the panel. Test sound downloads at a muted show, toggle Sound on in play and check the paper after a skip.
- [ ] Verify both October 25 variants, run pnpm check and pnpm test:web, inspect screenshots, record outstanding findings and hold for owner review.

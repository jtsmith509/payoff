# Playability audit implementation plan

See the [design](../specs/2026-12-19-playability-audit-design.md). Baseline is Version 242, `1ea13b1`.

- [ ] Reproduce each defect in a fresh browser. Check current code, existing decisions and coverage before edits.
- [ ] Test the last two weeks from the archived promotion. Make the title and Load Game follow the paper, review and close using read-only metadata. Cover early closure and storylines separately.
- [ ] Check keyboard focus after Dismiss and a choice in More. Keep focus on the new page after the menu closes.
- [ ] Measure touch areas in the opening screens and game files in both palettes. Add numbered checks first. Adjust local styles and remeasure at 320, 390 and 430 px, including reduced motion.
- [ ] Verify both October 25 variants, run pnpm check and pnpm test:web, inspect screenshots, record outstanding findings and hold for owner review.

# From New Game to the card Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal** — Remove the four playtest obstacles in Version 240.

**Architecture** — Keep the existing native dialog, disclosure, draft checkboxes and card rules. Derive the footer from the picks and the warnings from the active booking. Let the page handle positioning and focus.

**Tech Stack** — TypeScript, CSS, Vitest and Playwright.

**Spec** — [Approved design](../specs/2026-12-18-playtest-usability-design.md)

## Global Constraints

Use Node 22 and pnpm 10 at the root. Paths below are relative to packages/web. Follow AGENTS.md. Test the page first in test-browser/smoke.cjs, using the next numbered checks. Keep the October 25 card and both drafts. Check dark and light, 320, 390 and 430 px, focus and 44×44 actions. Leave the engine and saves unchanged. Never rebuild dist during browser tests.

## Review Focus

- Escape with a second surface open should close only the top one.
- A setup redraw must preserve the advanced choices and reveal bad input.
- A sort or a changed warning height must leave a focused draft pick visible.
- A small or over-budget roster must still report both sides and money.
- Typing a length must preserve focus and refresh warnings in a short window.

## Task 1. File header and focus

- [ ] Add check 336 in test-browser/smoke.cjs. Scroll a Talent File to Pay, verify the close target and try both Escape and Close with return to the opener. Check an underlying surface.
- [ ] Run against Version 239. Expect the header to scroll out of view.
- [ ] In src/main.ts and src/page.html keep the shared file header visible, handle cancellation within the active dialog and return focus without recentring a visible opener.
- [ ] Run 89 and 336 on the rebuilt page. Expect both to pass. Commit the file changes.

## Task 2. New Game

- [ ] Add check 337 for the initial disclosure in both modes, retained choices and invalid input. Run it and expect exposed controls.
- [ ] Move styleSetting and guideSetting inside Advanced in src/main.ts. Keep the independent demo path. Update check 124 and helpers that operate the moved controls to open the disclosure explicitly.
- [ ] Run 124 and 337 plus the affected setup and guide checks. Expect the start choices and error recovery to work. Commit the change and explain the migrated checks.

## Task 3. Keyboard and draft totals

- [ ] Add test/draft-controls.test.ts and check 338 for a sorted draft in territory 19688. Exercise both ends, Space twice, Clear, the booker's picks and the warning state. Expect no arrow movement and missing footer totals on the old page.
- [ ] In src/draft-controls.ts derive the next row from the key, index and length and count the selected sides. In src/main.ts reuse those counts for warnings and the footer. Use the sorted table for focus, leave Space to the checkbox and keep the active row clear of the footer in src/page.html.
- [ ] Run the draft unit tests and checks 49, 126 and 338. Verify totals and focus on phone and desktop. Commit the draft changes.

## Task 4. Active bout warnings

- [ ] Add check 339 to choose two faces, change the time, correct the pairing and check the lock state. Expect the warning below the visible area on Version 239.
- [ ] In src/main.ts separate current advice from forecastNodes and refresh both on edits. Prioritise actual blocks. In src/page.html pin the warning area within the editor below the header. Keep the forecast, focus and action bar reachable.
- [ ] Run 339 and affected builder checks with both October drafts (313–318). Run the October unit tests. Expect visibility and clearing with no change to the decisions. Commit the builder changes.

## Release

Review the whole branch. Run pnpm check and pnpm test:web to completion, fixing any failures before merging. Record I373 and update 102–105. Merge with --no-ff, push main and check both Workers Builds and the public payoff-build hash.

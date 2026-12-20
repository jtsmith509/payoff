# Match-show artwork and face blending implementation plan

Use superpowers:executing-plans on ringside-poses-248 from 471fe82. Track tasks with checkboxes.

**Goal** — Show the booked wrestlers looking into the action in the first three painted scenes.

**Architecture** — Use the current flash and finish plans. Match optional painted poses to the actual figures and load the selected files through the existing image cache. Draw changes on the show clock. Keep today's layers available until the new set is ready.

**Tech stack** — Node 22, pnpm 10, TypeScript, Canvas, WebP, Vitest and Playwright.

**Spec** — [Approved design](../specs/2026-12-20-ringside-poses-design.md).

## Global constraints

Follow AGENTS.md and D237. Keep the 720 × 432 canvas and 6 MiB page limit. Keep saves, sound and decisions unchanged. Preserve both October 25 cards. Work on the branch only. Stop for scene approval before shipping.

## Review focus

- A substitute, the reverse pairing and an uncovered build keep the right identity.
- A mask and darker skin read under the ring lights. Check both divisions.
- A failed file or a slow load leaves a complete picture.
- A jump at impact cannot paint on the next bout or ring a second bell.
- The held result, Motion off and a reload agree on the winner.

### Task 1. Bind drawings to the wrestlers

- [x] In packages/web/test/ringside-poses.test.ts test the real flash and finish plans. Require a supported strike, a submission, and a raised hand. Reverse the pair, change a build and change the winner. Check the standard alternatives and coverage for both divisions.
- [x] Add check 371 in packages/web/test-browser/smoke.cjs for an actual Saturday. Check for the old shake and painted burst during the show and test the new drawings in the player. Run against Version 247 first. Expect failures.
- [x] In packages/web/src/ringside-poses.ts select by scene, portrait key, build and role. Return an optional sequence with hashed file and pose order. Keep the fallback plans intact. Prepare layered masters and playback copies under packages/web/art. Copy the latter beside the finishes in packages/web/build.ts.
- [x] Run pnpm exec vitest run packages/web/test/ringside-poses.test.ts. Verify dimensions, identities and file hashes. Commit the named art and planner files.

### Task 2. Play the poses

- [x] Test timed drawings, missing layers, interrupted playback and the still in packages/web/test/show-play.test.ts and the browser. Verify the tests fail against the old player.
- [x] Integrate with packages/web/src/{flash-plan,finish-plan,show-play,main}.ts and src/page.html. Prefetch eligible views once. At the start of a beat choose a complete view. Keep the existing cue, stale timer protection, closing picture and results cache. Remove the old impact overlay and transform.
- [x] Run the focused show, finish, flash and October tests, build and exercise the numbered checks. Commit the renderer and checks.

### Task 3. Verify and present

- [x] Capture the same bouts with the previous and current renderers. Inspect the stills and moving cuts at playing size. Check both palettes, phone widths, reduced motion and failed downloads.
- [x] Record coverage and outstanding work in docs/BACKLOG.md and the pending release in docs/DECISIONS.md. Review the diff and commit named files.
- [x] Run pnpm check and verify the complete browser suite. All 3,384 unit tests passed. The pnpm test:web run stopped after check 101. The remaining checks ran in four groups on the same build. All 749 browser assertions passed across the runs, including both October 25 cards.
- [x] Deliver the three side-by-side comparisons, still and moving.
- [x] The owner approved the three scenes on 2026-12-20.

## Release

Run pnpm test:web from start to finish in one pass before merging. Follow AGENTS.md for the merge, push, both Workers Builds and public hash.

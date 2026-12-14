# Painted finishes: the minors outside main.ts (BACKLOG 90, I328)

Only the bullets of BACKLOG item 90 that live outside `packages/web/src/main.ts`. Each task: a failing test, the fix, a commit.

1. **Pinned pages** (`finish-load.ts`): `finishBase` takes `{ hostname, pathname? }` (main.ts already passes `location`);
   a path starting `/b/` gets `/finishes/` on any host. Test first in `finish-load.test.ts`.
2. **`naturalWidth` 0** (`finish-load.test.ts`): a FakeImage that loads with width 0 rejects ("unreadable"). Guard the
   existing code by watching the test fail with the check removed.
3. **`hex()` shorthand** (`finish-draw.ts`): `#abc` reads as `#aabbcc`. Test through `tintPixels`.
4. **NaN mask band** (`art/derive-finishes.ts`): the mask colour moves into an exported `maskColour(band)`; an empty band
   gives a mid grey, never NaN. Test first in `finish-art.test.ts`.
5. **The 95** (`finish-art.test.ts`): the head count comes from the manifest and the portrait pools, not a literal.
6. **Test servers' parsers** (`scripts/site-server.cjs`, used by `test-browser/smoke.cjs` and `scripts/finish-sheet.cjs`):
   `parseHeaders` skips comments and blank lines and strips CR; `safeDecode` returns null for a malformed `%` escape
   instead of throwing. Unit-tested from `test/site-server.test.ts`.
7. **finish-sheet.cjs default output**: the system temp folder (`os.tmpdir()`), never a path from a past session.
8. **FINISH-BRIEF item 6**: add its "Delivered" line.
9. **Docs**: BACKLOG 90 keeps only the main.ts parts, marked as waiting on the game-hub merge; DECISIONS I328.

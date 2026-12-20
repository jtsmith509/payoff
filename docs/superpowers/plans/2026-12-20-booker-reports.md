# Stan’s reports implementation plan

See the [approved design](../specs/2026-12-20-booker-reports-design.md) for BACKLOG 117 / Review 04. Use the existing TypeScript page, office views, calendar and letter components. The report is private and optional. Keep the simulation and the opening decision intact.

## 1. Write and retain the dated assessment

- [ ] In packages/web/test/booker-reports.test.ts and save.test.ts start with failing cases for a first-week and mid-month takeover, a quiet month, repeat delivery, old and damaged saves, and the three levels. Run pnpm exec vitest run on both files and confirm the failures.
- [ ] In packages/web/src/booker-reports.ts build dated observations from public facts, the next show and campaign-goals.ts. Keep issue dates, text, destinations and a record of active threats. In save.ts validate the optional history independently of the current draft. Test that the same issue is never filed twice.
- [ ] Check a lost headliner, a temporary absence, a replacement and a released recommendation. Verify Hard keeps forecasts out. Repeat the tests and commit the passing changes.

## 2. Bring the letter to the desk

- [ ] Add failing numbered checks in packages/web/test-browser/smoke.cjs for the direct demo call, both guide settings, Home, the Inbox, Play Ahead, focus and reload. Check advice against an edited roster and plan. Preserve the empty tray check on an earlier career.
- [ ] Connect main.ts at the first decision and the common week transition. Keep the optional history on a rebuild. Reuse available advice, plan and financial evidence. Keep ordinary replies first and route only current links to their decisions. Use page.html for the letter and small screens.
- [ ] Verify phone widths and both palettes, quiet and urgent notes, dismissal, an interrupted call, older mail after compaction and the existing Inbox and demo checks. Commit the passing changes.

## 3. Release

- [ ] Run pnpm check and pnpm test:web on the integrated branch. Keep October 25 checks 313, 316 and 341. Check the 6 MiB page limit. Record I389 and update 117 in docs/DECISIONS.md and docs/BACKLOG.md. Recheck main for parallel releases before the no-ff merge. Push main and confirm both Workers builds and the public hash.

## Integration with Version 255

Wrestler biographies shipped first in Version 255 (I388). Keep their 394–397 and give the report checks 398–402. Release the reports as Version 256. Combining both changes put the single-file page over budget. Keep each typeface’s notice with one full copy of each distinct set of license terms. Count the actual UTF-8 bytes. Cover the offline page with font-licences.test.ts and browser check 403.

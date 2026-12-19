# Several raises in one letter implementation plan

Follow the [approved design](../specs/2026-12-19-pay-letter-design.md) from Version 243, `848a6ff`. Use the execution plan and test-first workflow on the release branch.

**Goal** — Keep the player on the letter until one review sends the choices to the Office.
**Architecture** — Use the existing pay decisions and Office draft. Keep tentative choices in the page. Reuse the letter, paper and action bar.
**Tools** — TypeScript, Vitest, Playwright, Node 22 and pnpm 10.

## Constraints and review

Follow AGENTS.md. Page only. Check for a hidden exact cost on Hard, misleading totals on Normal, lost unrelated raises, clearing every pending name and a focused row behind the phone controls. Keep archived letters read-only.

## Costs and selections

- [ ] Extend `packages/web/test/underpay-copy.test.ts`. Check the three offers at +$87, two at +$67, the sum of rounded ranges, Hard without dollars and replacing only the eligible names, including an empty selection.
- [ ] Run `pnpm exec vitest run packages/web/test/underpay-copy.test.ts` and see the missing behaviour fail.
- [ ] In `packages/web/src/underpay-copy.ts` share the cost calculation between one raise and `weeklyRaiseCost(level, deals, dollars)`. Merge with `replaceRaises(existing, eligible, selected)`, returning unique sorted IDs.
- [ ] Run the unit tests again and commit the change.

## Choose, review and apply

- [ ] Add numbered checks starting at 350 in `packages/web/test-browser/smoke.cjs`. Start with a closed Office. Check the playtest names and amounts, focus, Back, an unchanged answer before Apply, the saved draft afterwards and a second visit. Check an open Office, exclusions, the two other difficulties, keyboard, both palettes and all three phone widths.
- [ ] Build with `pnpm build:web` and run the new checks against the old letter. Expect the selection controls to be missing.
- [ ] In `packages/web/src/main.ts` route the grouped slip through the shared eligibility rules. Update rows and totals in place. Review on paper, restore the letter on Back and apply once using the existing Office functions. Keep unrelated choices and dated waiting reasons.
- [ ] Style the rows, totals and review in `packages/web/src/page.html`. Check tap areas, focus and scrolling on a long list.
- [ ] Rebuild and verify the new checks with 254 and 324. Review phone and desktop captures. Commit.

## Release

- [ ] Run `pnpm check` and `pnpm test:web`. Retain both October 25 variants in `october` and checks 313–318 and 341.
- [ ] Record I377 in `docs/DECISIONS.md` and update BACKLOG 114 in `docs/BACKLOG.md`. Merge with `--no-ff` and push main. Verify both Workers Builds checks and the public build hash.

# P2 · Opening promo effects

Private parallel recording experiment based on the story-angle study at `996b1fb` (game Version 247). The game never imports this harness. Only `packages/harness/{src,test}/opener` changes. No production schema, save field, migration, game rule, release number, decision ID or browser check number is introduced. V4.2 stays frozen. Keep the generated worlds, choices, samples and calculations private.

## Run the study

Use the full study checkout, including the earlier history-trial and completeness modules. Tested with Node 22.23.5 and pnpm 10.28.0.

```sh
pnpm install --frozen-lockfile
pnpm exec vitest run packages/harness/test/opener packages/harness/test/creative/b01.test.ts packages/engine/test/promo-ends.test.ts packages/harness/test/angle
node --import tsx packages/harness/src/opener/study.ts
```

Every run writes a new `out/opener-study/run-*` directory. Open `snapshot.sqlite` read-only with SQLite 3.38+ and JSON functions. Run `inspect.sql` to see the effects, dated first matches and target changes. Its last two queries should return no rows. `controls.json` contains the constants, opening worlds and independent ordinary sessions. `summary.json` contains the path definitions, source pins, focused evidence, rejection reasons, resume results and a separate invalid-identity diagnostic. The disposable database uses the existing native trial layout with one detailed operation per accepted week. Keep paths separate. They are alternative simulations and can repeat engine event IDs.

## What changed on the tour

Seed 3, week 11. Brute Burke calls out The Iron Cobra before C11-L-1. The unedited booker compares 0.134 for opening with 0 for going after. Preserve those match-value estimates separately from the gains in stars. The first match receives the ordinary 1.05 heat factor and the 1.08 opener factor. Monday's unrounded rating rises from 1.80800 with heat alone to 1.90855. Without either it is 1.74938. Over the five nights the opening effect E701 averages +0.092788 stars. Only Monday and Thursday change on the quarter-star display.

The paired `single` and `neutral` runs have the same submitted cards, dates, attendance (9,128), match draws and final random stream state. Week 10's closing promo already contributed a 0.02 demand lift at the next visit to each town. The shows record that source independently of the current opening promo. A lift present at the initial boundary has an opening-state reference only.

Seed 34, week 23. Tuesday's injury E1400 removes C0008 from the next shows. Wednesday's E1406 drops C23-L-1. Both speakers still talk five times. The first promo receives two opening credits averaging +0.072983, the second three averaging +0.110149 after C23-L-2 moves up. Retain the original anchor, actual order and date of each change. The Wednesday claim retains the booked target ID, even though that person is absent from its subjects. The database can preserve exactly what the game said without treating the target as present.

## Paths and controls

`scenarios.ts` starts the standard promotion, advances ordinary weeks to the boundary and drives `stepWeek` through proposals and scripted booking choices. Edits can trim trailing bout minutes to fit the card. Only `neutral` and `legacy` modify a starting rule or carry. The experiment never forces a result, refusal, injury, substitution or random draw.

| Paths | Seed and weeks | Question |
| --- | --- | --- |
| `booker` | 3, 10–12 | What did the unedited booker propose, what ran and what carried over? |
| `plain`, `single`, `neutral` | 3, 11 | No promo, one opening promo, or identical promo with opener factor 1.00. |
| `legacy` | 3, 11 | Remove `promoEnds` and incoming closer lifts. Ordinary heat survives. The opening field is absent. This models the older rule shape only. |
| `after`, `second`, `loose` | 3, 11 | Talk after the first bout, before the second, or without an anchor. |
| `duet`, `self` | 3, 11 | Two valid slots share one bonus. A self-promotion cools the feud and changes exposure. |
| `edit` | 3, 11 | Reject an unknown anchor and repeated speaker. Discard a completed alternative. Only the final after-match choice settles. |
| `absent`, `stays`, `target` | 10, 6–7 or 7 | Monday's C0019 injury leads to C0007 substituting. Compare an absent speaker, a remaining speaker and a third speaker whose target disappeared. |
| `drop` | 34, 22–23 | Move the actual first match during the loop. |
| `short` | 14, 25 | Unedited four-date loop and a separate Saturday event. |
| `shadow` | 19688, 20–21 | Revisit The Sinister Shadow. Use the same slot name on two cards. Retain four loop credits and one Saturday credit through the broken finish. |
| `cap` | 20, 20–21 | Concentrate Saturday's focus, production and hype on its opener. The natural broken finish caps both versions at two stars. The opening credit is exactly zero. |

## What is recorded

- `observe.ts` checks source hashes and instruments an in-memory engine bundle. It captures the booker's comparison, effective card, attendance, dated placement, exposure, match inputs, noise, output, star conversion and running credits. The observer leaves the on-disk engine untouched.
- `proof.ts` constructs a separate ordinary session from each scenario definition. It observes default hooks, samples a copy of the match stream and derives placement, heat, opening eligibility, before/after comparisons, exposure and credit from the clean session. All issued choices, answers, attempts, worlds, events, facts, ledger entries and trace families must agree. This detects capture errors. The two paths share the game's rules and cannot establish that the rules themselves are correct.
- `history.ts` connects booking → dated attempt → actual bout → weekly effect. A slot is scoped by path, week, card and segment. Each occurrence keeps the surviving anchor, prior changes, intended and available target, actual public claim, exposure and same-day speaker payoff references. A payoff reference alone does not prove extra pay for a promo. No claim is emitted for a missed speech or a private `promo_effect`. All trial evidence stays protected.
- A placed before-match promo gives heat. When the opening rule is enabled, only the actual first match can also receive the opening factor. Recompute the baseline as `starsFrom(mOut / openerLift, C)` with the same two-star cap if the finish broke. Subtract that baseline from actual raw stars before display rounding. Apply the factor once per bout. Each eligible slot gets the same credited difference. The weekly `opened` mean divides by eligible dates, even if that gives exactly zero. Omit the field when no date qualifies. Keep `nights`, contribution count, sum, star power gains and losses, face and heel changes, feud outcome and next-visit effects separate.
- `archive.ts` records 13 ordered inventories per operation, including empty families. It checks independent requests before commit, reopens after failures, verifies receipts, rejects conflicting retries and rechecks the exported database against the ordinary runs. `choice`, `return`, `injured`, `moved`, `repeat` and `capped` are exact prefixes before their named weeks. Resume from the stored previous world and compare every remaining session. These interruptions test transaction boundaries. They do not simulate a browser crashing mid-match.

## Findings and limits

The 18 paths cover 24 overlapping weeks, 120 shows, 602 bouts and 1,177 private evidence rows. Of 181 attempts, 177 ran, 165 were placed and 52 earned credit. Those credits describe 47 bouts, including five neutral controls and one capped zero. Forty-one bouts gained stars. Of 39 weekly effects, 15 include `opened`. Two independent executions produced byte-identical outputs.

The study rejects 18 intentionally altered source cases, including a contradictory planned winner changed in multiple copies, and 37 damaged requests with rebuilt inventories. Six precommit interruptions preserve their prior heads and all six resume exactly. Keep the existing B01 contradictory-winner regression in the focused command.

**Unresolved identity collision.** The native engine accepts two distinct speakers with the same segment ID on one card. It combines ten speeches into a single effect on a five-date loop. `collision()` demonstrates the ambiguity outside the accepted paths. The study refuses to certify the card. Future capture must preserve unambiguous identity or explicitly flag the gap. A repeated ID on different cards remains valid. No engine policy changed.

This result covers selected Version 247 fixtures. It does not qualify browser storage, production saves, general identity coverage or the whole P2 gate. Follow the approved integration plan before live capture. The release owner merges the documents-only reference branch. Rebuild against the current release, inventory source changes, replace the pins and reserve the game files before any production capture work.

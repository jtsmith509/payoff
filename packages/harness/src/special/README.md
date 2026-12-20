# P2 · Special events, financial obligations and visiting talent

Private parallel recording study for the frozen V4.2 design. Start from the television study at `61ae4ae`. No player save, production database, game branch or public projection uses this code. The existing save writer remains authoritative. Everything in this directory and its test directory is disposable.

## Reproduce

From the study root with the frozen design and previous studies present, use Node 22.23.5 and pnpm 10.28.0.

```sh
pnpm install --frozen-lockfile
pnpm exec vitest run packages/harness/test/special
node --import tsx packages/harness/src/special/study.ts
```

The command creates a new directory under `out/special-study` each time. Keep all results private. `controls.json` contains ordinary engine sessions and constants. `summary.json` contains the comparisons, source counts and tests. `snapshot.sqlite` is the detached evidence. `pending.sqlite` is the prefix after interruption. The working copy is `study.sqlite`. Open the detached snapshot read-only to run `inspect.sql`. Cash is in whole cents. The town promise's spend uses the simulation's native dollars. Scores and probability inputs retain full numeric precision.

## What to reproduce

Each row below describes a fresh world. Counts include repeated setups and alternatives. The weeks before each chosen opening are outside the recorded window.

| Paths | Opening and intervention | What to inspect |
| --- | --- | --- |
| classic, cancel, unfunded | Standard seed 3 after 39 ordinary weeks. Fund in week 40 and revise in weeks 41 and 50, or omit funding. The two cancellation paths use the same Friday injury hook and no substitutes in week 51. | Compare the locked bill with five dropped bouts, zero delivery, advertising promise and town reputation. The office paid $3,800 and received $525. The remaining $2,450 of effect was lost on cancellation. A zero loss has no event field but the trace records the calculation. The held show cleared $3,083.73 on the night. Only the held path runs through the year-end result and week 53. |
| wash, rounding | Same opening. Offset a $425 increase with a $425 refund, or start from zero and round two increases and a one-cent cut. | A net-zero change can have two postings. A cut can have a zero refund and zero postings. Keep both changes. |
| original, counter | Three Saturdays, seed 1, personal deals enabled. Both paths move weeks 27 and 28 to Millbrook and charge $2.25 for the three visit weeks. | A $1,000 minimum and 15% over $7,000 pay $3,600 in total. The counter at $250 and 30% pays $1,950 across the same gates. The last scheduled Saturday survives the visitor's departure. |
| plain, permission, honor | Same native scenario and seed. Keep the standard price. Begin week 27 with identical state. Ask for no loss, obtain permission and leave the card intact, or put Del Oakes over Elmer Brandt. | The game pays $250, $750 and $750. The manager used Oakes’s first match. The fee attaches to working in the week of agreement, independent of the actual result. Keep the answer and match evidence separately. No inferred breach or change to that rule. |
| return, repeat, unknown, weak, small | Seed 3 for another return match, seed 4 for the low score, otherwise seed 1. Change the requested worker, timing or first house. | First meeting, full stars, attendance, dates remaining, prior request and qualifying levels. Observe all five reasons for refusal. An invalid attempted finish stays separate. |
| road | Standard seed 5 with an explicit one-week attraction deal on an opening wrestler. | Five distinct performances with one opponent. One worked date, Monday payment of $1,400 and four subsequent checks with no new payment. |
| replace, release, jump, depart, decline, tour, expiry | Booker draft, seed 2. Apply explicit pending flags for retirement or exit, use an owner release, or shorten allowance to one week. | Use the original draft charge as an opening fact. Retirement, jumping and involuntary departure restore hiring authority. Voluntary release, nonrenewal and a tour ending do not. The replacement uses the $5,000 credit immediately. Expiration removes the balance after the final decision. |

## Evidence and limits

1. `scenarios.ts` runs the public session API and retains every issued decision, proposal, scripted answer, invalid attempt and complete tick. `observe.ts` instruments a hash-checked, memory-only build. It attaches on individual session calls and retains the settlement trace only for a completed week. A separate unmodified run must match the entire session, including all RNG state and results. Explicit inputs and hooks are identical between the pair. No hidden research evidence flows to a player.
2. `books.ts` checks ordered postings against cash, annual revisions against effective balances and gross entries, hiring against tier charges and the pre-decision view, and roster obligations against status and terms. Staff and office costs use the pinned engine formulas. `visits.ts` links dates, schedule revisions, requests, first meetings and posted fees, including negative payment checks. `history.ts` connects the nightly ledger and the weekly obligations. In these selected worlds at most one visiting deal is active. Closed-world checks reject an unexpected source.
3. `archive.ts` uses the existing native study protocol. One operation per week stores 15 ordered evidence families including empty groups. IDs are scoped to the path. The source tick contains raw events, facts, ledger, year-end data and World. Embedded event references resolve within that path. A posting points to a budget event, a held show's settlement or a duty. The 2,031 recurring payments and 31 appearance fees each have one fulfillment and one posting. These paid duties are study projections of observed terms and calculations. Unpaid balances, waivers, installments and deliberate breaches are outside the exercise.
4. Six live observer losses test detection despite unchanged game results. `challenges.ts` alters 38 submissions that the study compares with independent clean requests inside real SQLite transactions. All must roll back at the exact damaged address. A further interruption at precommit of `cancel/51` leaves 25 operations through `cancel/50`. Reopen, retry, reject changed retries and compare the complete detached archive against every control. The test is a controlled interruption on one host. It establishes no general power-loss, concurrency or browser guarantee.
5. `prior.json` carries the previous cumulative counts and SHA-256 of the television snapshot. `report.ts` counts native occurrences only. This comparison adds `retirement`, `allowance_refund`, `show_cancelled`, `visitor`, `year_end` and `attraction_fee`. Prior plus current coverage is 55 of 61 event kinds and 18 of 18 accounts. Unseen kinds remain `turn`, `fold`, `recovery_deferred`, `case_closed`, `title_commissioned` and `move_change`.

P2 stays open. Observing a kind once says little about all its variants. The 123 weeks are overlapping comparisons. Results do not estimate production file size, real-world frequencies, uninterrupted career reliability or platform parity. The trial uses redundant evidence for review and leaves V4.2 unchanged.

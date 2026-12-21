# Payoff world history · P2 / The Sinister Shadow

This is a disposable experiment against the V4.2 worked proof in Part 3, `3.3 and the WH03 question in the roadmap. It has no dependency from the game, no browser entry point and no connection to an existing save. The regular game and its save system remain authoritative. Keep all study output private. It contains simulated hidden evidence.

## Reproduce from the repository root

Use Node 22.23.5 and pnpm 10.28.0 with the P0/P1 dependencies installed. The engine, web and constants reference is `bc902dd6454fd76b47c91e4cca91b49788c3afff`. The study builds on `c232cbdf6f7011756a6ab0395cecd1d5684a9677`.

```sh
pnpm install --frozen-lockfile
pnpm exec vitest run packages/harness/test/shadow
node --import tsx packages/harness/src/shadow/study.ts
pnpm check
```

The study writes a new `out/shadow-study/run-*` directory. Use only the files of a successful run with `summary.json` present. A failed study has no authority. Discard its output and investigate the failed comparison before repeating.

- `study.sqlite` and `snapshot.sqlite` hold all audited trial evidence and private world state. Either file can be inspected with a SQLite 3.38+ reader. The isolated adapter reopens only its own files. Never point it at untrusted files.
- `inspect.sql` has four read-only queries for a developer. Its first query follows booking, hold, bout, incident, action and charge to the exact posting. Its second uses the recovery input to order the actual deliveries. The last two check appearances and distinguish policy calculations from reports.
- `summary.json` gives the pinned identity and settings, counts, return events, receipts check outcome and storage inventory. `weeks.json` contains control totals and private roster measurements.
- `private-incident.json` contains the original two offers and responses, private observations, events, claims, deliveries and posting. It must never be sent to a player client.
- `views/` has one JSON file per audience and seven cumulative cutoffs. These are whitelisted study projections. An eligible claim is available under the engine's disclosure policy. A routed delivery is included from its delivery phase. Participation records an action. None of these proves a person saw, read or believed something. The same factual claim can appear before its delivery. Only the owner has case deliveries here.

## How it works

1. `capture.ts` finishes a new Promotion Mode career from seed 19688 through week 26 without probes. It runs a second career from scratch with probes attached. The study controller calls `takeProposal` whenever the session asks. The two runs must agree on each issue and submitted answer, pair order, the weekly results, event and fact arrays, postings, summary, closing cash, full world and all 12 random streams. The independent control is the unaltered game. The private calculations are checked against pinned expectations and re-evaluations using game functions.
2. `producer.ts` compiles a second session in memory with esbuild. Five modules carry observation sites. Source anchors must match exactly once. Some expressions are split to retain values the engine would otherwise throw away. These edits are specific to this revision. Each attempt has separate scratch data and candidate identity bindings. The final accepted replay supplies the event-side observations. The issued offer, actual method and the relevant private policy calculation survive the pause. A second issuance under the same key is unsupported and stops this run.
3. Objects receive local tokens. For example, the held bluff reaches the actual night, the pending case survives the week boundary and the actual queued charge reaches the posting loop. One Saturday bill is qualified. Identity across restarts, edits, multiple hosts or substitutions remains unqualified. Source selectors use this known week and native aliases. They are unsuitable as future global IDs.
4. `evidence.ts` checks ordered observations, choices, probabilities, directed effects, clocks, money and scope. Its private validator is separate from the audience projections. The two possible booker findings are evaluations by the owner's rule. A skipped inquiry produces no actual finding. E1541 ends combined suspension status. The five later match results independently establish appearances.
5. `archive.ts` writes the accepted weeks after simulation to the P1 detail store, once per week. It serializes the booker's pair map as ordered entries and checks that every other value round-trips. It verifies the live copy and a standalone export against the in-memory run. Rebuilds use only decoded rows. The comparison run supplies no missing values. `report.ts` and `study.ts` compare reconstructed views before publishing any review files.

## Storage and evidence boundaries

The P1 tables are `format`, `ops`, `points` and `evidence`. The trial uses manifest checks, state changes and full checkpoints at 1, 13 and 26. `evidence.address` is unique within this one file. `kind` distinguishes opening state, weekly metadata, decision, producer observation, event, claim, delivery and posting. `type` refines those categories. The ordered positions preserve each stream. Use event sequence, source order, action attempts and delivery clocks for chronology. Cross-stream row order has no simulation meaning. Audience views are built from the evidence and never persisted in those tables.

This is a native capture proof. It does not implement the V4.2 physical schema, migrate saves, measure browser reliability or certify the full P2 exit. No UI was rendered. Manual edits, changed offers, delegation, AI handoff, Play Ahead, terminal stops, alternate sanctions, amendments, careers with overlapping restrictions and other worlds require separate studies. The recording is intentionally rich in duplicate context. Do not extrapolate the file size to a production career.

## Reference result for this slice

The unmodified and instrumented careers agreed across 83 session calls, including 57 decision pauses. Both copies restored 1,612 events, 1,340 facts, 2,341 postings, 11 routing rows, 57 actions and 27 case observations. The opening and 26 weekly records bring the evidence count to 5,415. All 1,376 ordered booker pair entries survived. Views are rebuilt from scratch at all seven cutoffs for each of six audiences.

| Source | What this run proved |
| --- | --- |
| E650, E940, E941 | C0034 entered the world in week 11 and signed deal C0034/1 in week 16. |
| E1250, E1251 | The owner called the bluff. The 255,707.5-cent forecast and the unpaid 55,775-cent offer remain separate. |
| E1290 through E1292 | A forced finish overrode Shadow’s ordinary cooperative choice. One match and one deviation refer to the same bout. |
| E1298 | An outside office reported Shadow reliable. The owner’s two hypothetical findings never became actual reports. |
| E1310, E1311, L1972 | One accepted plan caused the four-week term and recovery. The same queued charge reached the single −137,154-cent debit. |
| E1541, E1551 | The zero counter in week 25 still accompanied suspended status. Clearance and the first real appearance are distinct records in week 26. |

The next candidate is the separate WH04 five-date tour with a failed substitution. It would challenge identity across a partial cancellation, two credits for a single result and omissions on later dates. No such case qualifies on the strength of this run.

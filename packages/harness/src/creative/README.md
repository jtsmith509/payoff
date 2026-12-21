# P2 · Wrestler turns, move changes and championship commissioning

Private parallel recording study on the recovery experiments at `fef1789`. The existing save system remains the only player-facing writer. No web or engine source imports this experiment. Keep the files private. They contain original answers, provisional decisions, hidden evaluations, random draws and complete world snapshots. The study’s local SQLite layout is disposable.

## Reproduce

Use the full study tree with previous harness modules and the frozen V4.2 source catalog. From the repository root with Node 22.23.5 and pnpm 10.28.0, run

```sh
pnpm install --frozen-lockfile
pnpm exec vitest run packages/harness/test/creative
node --import tsx packages/harness/src/creative/study.ts
```

Each run creates a new folder under `out/creative-study`. Inspect `snapshot.sqlite` read-only with `inspect.sql`. The prefix is `pending.sqlite`. The working file is `study.sqlite`. See `controls.json` for the unmodified engine sessions and constants, and `summary.json` for the comparisons, challenges, counts and source versions. All amounts are in cents. Fractions retain simulation precision.

## Scenarios and interventions

All 21 paths use seed 2, pinned constants, the ordinary weekly session API and default simulation hooks. Scripted replies select and revise the owner's decisions and edit proposed cards. No hook forces a result. The 82 weekly comparisons overlap. Each path has an independent opening. Weeks played to reach an opening remain outside its recorded window.

| Paths | Setup | What the record should explain |
| --- | --- | --- |
| crown | The First Champion with signature moves enabled. Begin week 17. Commission the Heavyweight Championship for week 21. Attempt premature, duplicate and unknown title bookings and a second commission. | Sam Calder wins in week 21. The Weasel takes the belt in week 25. Preserve one belt and two reigns, including the loss that ended the first. |
| vacant, skip, retain, release | Start at week 21 after warming through the identical accepted commission. Book the first contest by DQ, remove its title stake, book the week 25 contest by DQ, or release Calder in week 22. | The first DQ produces `title_defense` with no holder, no defense credited and a change in prestige. The later DQ credits a defense despite the challenger winning. A withdrawn stake has no verdict. Release closes a reign before the next champion wins from vacancy. |
| locked, earned | Promotion Mode using the reference settings with moves, without or with the championship feature. Request a week 4 contest in week 1. The earned path then chooses week 8. | The first rejection concerns permission. The second concerns the earliest date. The earned belt is won at the second big show. |
| men, open | Mixed draft recipe 3 with the booker's picks and no existing title. Commission the same padded name for week 4 under different division rules. Try moving the stake to Carol Boyle against Betty Barlow. | Identical announcements mask different eligibility. The men’s title permits ten contenders and rejects the edit. The open title permits fourteen and Boyle wins. Keep the exact entered name, trimmed announcement, eligible list, proposed bout and accepted bout. |
| turn, still | Promotion Mode with moves and championship eligibility. Play the week 8 payoff. In week 9 turn The Phantom Terror or leave the side unchanged. Try reversing the turn in weeks 10 and 21, then turn back in week 22. | The previously settled pair with Bob Tully receives a rematch discount of zero or 50%. The actual opponent in both runs is The Iron Stranger. The new side starts at 70%, reaches full effectiveness by week 13 and has a separate 13-week wait for another turn. |
| routine, feud, combined, revise | The First Champion, week 17. Keep the proposals, turn The Weasel, submit two turns and two switches in opposite orders plus a title, or issue that combined preview and withdraw it. | Follow the same rivalry against Calder across five dates. Keep order within the reply. The revised path includes 13 invalid submissions and one superseded offer before settling the ordinary result. The private journal records what the script received. It proves no human saw it. |
| try, save | Same opening. Keep the knee drop. Use explicit instructions on the loop and compare with routine. | Four owner saves and four routine saves look alike in match facts. Asking for the move produces three hits and a miss. Nondecisive hits of the known finish reduce recognition in those towns. |
| switch, back | Switch The Weasel to the airplane spin in week 17. Keep it through week 25 or switch back the following week. | The spin gets 41 tries, 26 hits, eight recognition milestones and one deciding fall in 45 appearances. Returning to the knee drop starts a new stint with no town recognition. |
| seed, off | Switch during the first week with moves enabled, or attempt the same action without move rules. | Capture the initial automatic selection even if replaced before first use. An unavailable rule produces a rejection with zero move calculations. |

## Evidence and checks

1. `scenarios.ts` runs each ordinary control. `observe.ts` builds a second, source-hash-checked copy in memory. The observer takes a separate trace for each call at the actual calculation sites. It records the existing keyed draw once and introduces no new simulation draws. Compare all decisions and replies, every full result and world including RNG positions, cash, postings and facts.
2. `history.ts` checks action order and attribution, effective sides and booker assessments, title eligibility, public facts, held title bouts, resolver output, vacancies and reign continuity. `moves.ts` checks every actual date against its match fact, recomputes keyed hits and move progression and compares all closing moves. The original tick and complete private traces survive even for decisions that emit no event. Public eligibility is a rule check. It establishes neither individual delivery nor awareness.
3. Keys are path-scoped. A move stint starts with an opening observation, seed or committed switch. A held match uses the path, show occurrence and native bout alias. A title uses the path, promotion and native belt ID. A reign is its own numbered period within that title. This experiment uses the existing single-title engine and does not qualify general booking identity under reordering, arbitrary substitutions or a future multi-title system.
4. `archive.ts` uses the previous native study protocol with 19 ordered family inventories per week, including empty groups. Private claims are never released. Eleven suppressed observations must fail reconciliation. `challenges.ts` changes 47 submissions. The precommit comparison against a clean request must catch the exact damaged row and roll back. This is an experiment with a reference copy and deliberately redundant evidence.
5. Interrupt the week 21 write after staging the first title result. Reopen through `crown/20` and detach that file. Retry, confirm a duplicate receipt and reject a conflicting request. Replay all five continuations through week 25 from the detached world and compare with the uninterrupted ordinary sessions. Read and check every committed row after reopening.
6. `prior.json` records the SHA-256 and cumulative counts from the recovery study. `report.ts` counts only events and postings from settled ticks. Five turns, six switches and five commissions bring cumulative observed coverage to 61 of 61 cataloged event kinds and 18 of 18 ledger accounts. Older studies still supply the earlier counts.

P2 remains open. An exit review should trace variants, silent producers, identity continuity, native interactions and audience boundaries against WH01–WH06 and WH14. Seeing each event kind once cannot establish these properties. The study leaves V4.2 unchanged and provides no browser save guarantee, power-loss qualification, storage sizing or production migration.

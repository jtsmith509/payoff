# P2 · Retirement of a reigning champion

Private parallel recording experiment on the contracts study at `4ccf036`. The V4.2 design remains frozen. Changes stay under the harness. The regular game has no new code, dependency, storage path or observer. The files contain private career state, decision views and original random samples. Never install a study file as a career.

## Run

Use the complete study tree, including the earlier contracts, television and history harnesses. Tested with Node 22.23.5 and pnpm 10.28.0.

```sh
pnpm install --frozen-lockfile
pnpm exec vitest run packages/harness/test/retirement packages/harness/test/creative/b01.test.ts
node --import tsx packages/harness/src/retirement/study.ts
```

Each run creates a new folder under `out/retirement-study`. Open `snapshot.sqlite` read-only and run `inspect.sql` with SQLite 3.38+ and JSON support. Three prefixes preserve the last accepted boundary before an interrupted operation. The last result in each is the world to resume. Earlier paths in those files are separate histories. `controls.json` contains the ordinary sessions and independent expectations. `summary.json` contains the focus records, interventions, source hashes, test outcomes and counts. `study.sqlite` is disposable working storage.

## Paths and interventions

The primary stories use untouched draft worlds from the standard first scenario, recipe 3, booker draft, personal deals v2 and the earlier reference settings. Automatic play supplies weeks 1–37, then the ordinary interactive session takes proposals. No champion, injury, pending flag, vacancy, successor, date, message or draw is imposed. The first two stories occur in separate careers. All counts include overlapping comparisons.

| Paths | Window | Setup and test |
| --- | --- | --- |
| wear | 38–43 | Seed 16. Bull Becker wins in week 38. Weekly longevity falls below the edge at the close of week 40. A different wrestler is injured that week. Becker retires in week 41. Doc Dolan wins in week 43. |
| injury | 38–43 | Seed 8. “Lefty” Barney Vance defends in week 38. The Tuesday injury in week 40 ends the tour. Wednesday has no legal replacement. The remaining dates omit that bout. Another wrestler departs the week Vance retires. The Thunderbolt wins the vacant title in week 43. |
| equal, below | 40–42, 40–41 | Reuse the wear opening. Set only Becker’s starting longevity to 6.742220133839202 or 6.742220133839201. The first closes exactly on 100/15. Only the second triggers in week 40. The first crosses a week later. |
| rebound, floor, return | 40–41 | Reuse the injury opening. Start Vance at 14.68, 8.02 or 30. Separate an injury crossing followed by a recovery above the edge, a loss clamped at zero and an injury with a return to work. |
| minor, working | 11–12 | Seed 6. Use automatic play through week 10. Red Graves takes the same minor Tuesday injury in both. Retain the natural opening in minor. Set only longevity to 12 in working. Graves completes five dates in both. In working, retirement, vacancy and a new reign all occur in week 12. |
| expiry, both | 36–38 | Reuse The Bison’s week 35 close and let the expiring deal lapse in both. The ordinary expiry matches the earlier contracts results. Starting at 6.7 in both also triggers retirement. The two flags resolve to one retirement. The retained leaving marker is historical evidence, never a second exit. |

Seven controlled openings change only the named wrestler’s longevity. The prelude supplies the opening world. Choices in the recorded window are scripted. The controls test boundaries, not real-world frequencies.

## What each check establishes

1. `observe.ts` verifies the source hashes before building a second in-memory engine. It records each settled night, failed search, both injury samples on every side, drift components, the departure draw or explicit skip, pending reasons, the live vacancy and relevant newly routed items. Capture uses the existing draws. Each settlement and all issued choices must agree with a separate ordinary run. Provisional calls do not add a second set of settled effects.
2. `proof.ts` takes the scenario name alone. It independently plays from the clean prelude, reconstructs the original card and affected dates, consumes both injury samples in match order, rebuilds physical wear, tests the strict threshold and replays the talent stream suffix. Every conditional observation is compared before storage. The expected data shares game rules with ordinary play. It tests the recorder’s fidelity. It cannot independently validate those rules. These paths have no successful substitutions and no terminal weeks. The witness rejects either.
3. `history.ts` keeps paths distinct. One recurring bout alias can represent five actual dates. The triggering event uses the match occurrence, participant and side. Preserve raw and applied loss separately. Keep the first retirement trigger even when the weekly rating recovers. Separate a triggered retirement from a missed date and the effective end of employment. Record champion pay with posting and work references, preserved identity, former estimates, program closures, the reason for the ended reign, immediate prestige change and the next title match. Each fact keeps its audience and any corresponding document. A queued delivery date proves neither reading nor private belief. No retirement letter or medical diagnosis is invented.
4. `archive.ts` uses the disposable native detail layout with 14 ordered families including empty inventories. Expected packets are derived from clean sessions, using the same projection code. Verify the original sessions, every staged record and the reopened archive. Twelve changes before encoding and 27 re-inventoried changes at precommit must fail. They include a changed planned winner in both representations and a vacancy linked to the wrong exit. The existing B01 regression remains mandatory.
5. Interrupt after staging the retirement in injury week 41, the next week with the title vacant and The Bison’s competing exits in week 37. Check for residual rows after reopening. Verify clean retries, duplicate receipts, conflicting retry rejection and exact replay through the last recorded week. Hook interruptions test SQLite transaction behavior. They do not simulate loss of power or browser storage eviction.

## Scope against V4.2

This adds the retirement vacancy variant to B05 and links it to talent changes, position ends, injury evidence, weekly state, championship actions and historical disclosure. It also tests a natural hit, a failed replacement search, continuing omissions and actual return in selected paths. B05 still needs opening promos and story-angle recovery. General substitution, knowledge, finance and cross-domain completeness remain open. No claim is made about full schema coverage, save migration, career sizing or platform parity. P2 remains open.

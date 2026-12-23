| Release limit | Seeds 1–40 (1–20 over eight years) | Fresh seeds 201–240 (201–220 over eight years) |
|---|---|---|
| Median list after week 17, 8–14 | 13 | 13 |
| Empty after week 17, under 1% | 0.00% | 0.00% |
| Best ≥375 in ≥75% of weeks, all / after week 17 | 87.00% / 89.45% | 87.76% / 89.63% |
| Median list ≥8 in each of eight years | 13, 14, 13, 13, 12, 12, 12, 11 | 13, 13, 13, 12, 12, 11, 11, 11 |
| Median best in year 8 ≤ year 2, shown 2 → 8 | 574.89 → 573.22 | 617.46 → 527.40 |
| Gate from +200 Star Power, +8% to +14% | **+5.27% (miss)** | **+5.28% (miss)** |
| Top draw after two years, gain ≥40 | 594.1 → 656.7 (+62.6) | 613.9 → 656.4 (+42.5) |
| If measured by the median gain per pair, ≥40 | +74.3 | **+29.9 (miss)** |
| Median first-year profit within 15% | $20,061 → $20,616 (+2.77%) | $19,043 → $17,576 (-7.70%) |
| First-year closures, no increase | 0 → 0 | 0 → 0 |
| Week, at most 10% longer | **19.25 → 22.46 ms (+16.72%) (miss)** | **8.65 → 9.73 ms (+12.45%) (miss)** |
| New career, at most 400 ms extra | 169.2 → 410.8 ms (+241.6) | 83.6 → 193.4 ms (+109.9) |
| Week 52 save, growth ≤130,000 bytes | **408,778 → 556,810, max +193,274 B (miss)** | **411,322 → 561,740, max +185,214 B (miss)** |
| Week 104 save, growth ≤130,000 bytes | **612,595 → 762,800, max +275,548 B (miss)** | **609,880 → 782,207, max +274,084 B (miss)** |
| Page under 3 MiB | 3,039,763 bytes | 3,039,763 bytes |

## Hold the living market for review

Free agents stayed available throughout both trials. Bigger names move the gate less than the approved trial predicted. The engine stores complete people and retains their scouting records. These saves exceed the growth allowance. Leave both flags off for players.

The arrows compare the current career with the living market, except for the row comparing years. Each two-year run used the same draft, office picks, trade terms, economy 2, latest night and rotation rules and default office decisions. A list is the one the owner could sign from, before this week's decisions. Count an empty list as zero Star Power. A folded world contributes only the weeks it played.

## What the office saw

| Sample after week 17 | Weeks | Median list | Median best | Weeks with 375 or better |
|---|---:|---:|---:|---:|
| 1–40, today | 3,480 | 3 | 0.0 | 0.00% |
| 1–40, rich | 848 | 14 | 575.7 | 93.63% |
| 1–40, ordinary | 1,866 | 13 | 572.9 | 89.66% |
| 1–40, thin | 766 | 12 | 511.0 | 84.33% |
| 201–240, today | 3,480 | 3 | 0.0 | 0.00% |
| 201–240, rich | 1,047 | 15 | 566.4 | 91.98% |
| 201–240, ordinary | 1,739 | 13 | 563.4 | 90.63% |
| 201–240, thin | 694 | 12 | 517.3 | 83.57% |

| Sample | Local debuts | First deals outside | Retired outside | Dropped at quarterly trim | Weeks played |
|---|---:|---:|---:|---:|---:|
| 1–40, 2 years | 1,648 | 1 | 5 | 1,245 | 4,160 |
| 1–20, 8 years | 3,307 | 3 | 21 | 3,043 | 8,320 |
| 201–240, 2 years | 1,649 | 7 | 6 | 1,233 | 4,160 |
| 201–220, 8 years | 3,329 | 6 | 22 | 3,070 | 8,320 |

## Tuning on the first sample

| Outside deal after listing / other, weeks | Median list | Weeks ≥375 after week 17 | Gate lift | Median extra world bytes at week 104 |
|---|---:|---:|---:|---:|
| 13–42 / 8–25, starting leans | 13 | 90.83% | 5.44% | 167,946 |
| 23–49 / 14–30 | 11 | 86.87% | 5.23% | 169,916 |
| 10–32 / 6–21 | 16 | 94.71% | 5.08% | 167,641 |

Kept 13–42 and 8–25. The longer deals reduced choice without saving space. Shorter deals broke the list limit. The quality target passed with the 0.7 intercept. With the original leans the median best grew from 594.98 in year two to 595.67 in year eight. Changed +30 to +20 under 28 and −45 to −75 at 37 or older. Kept the stretch odds and the approved draw formula. No fresh seed informed tuning.

The gate comparison adds 200 once to each opening roster member, then lets both offices play 26 weeks. It compares total gate revenue across the same seeds. Pay, releases and card choices can diverge. Two territories in the first group and five in the second earned less. The top draw is the highest roster Star Power at the close of week 104. The first top draw row compares the two medians. The second takes the difference within each seed first. On the fresh sample the two readings disagree about passing. Use the stricter result until review.

In a check of the first 40 pairs the largest hall already sold out 965 of 1,000 times. With the boost it sold out 990 times. Across all halls, 1,704 of 5,160 shows sold out before the boost and 2,034 after. Mean roster Star Power at the start of week 1 was 385.7 against 585.7. By week 26 it was 479.4 against 594.6. Both limited capacity and changes to the roster matter when comparing this with the original trial.

## Timing and storage

Node 22.23.5 on the arm64 build Mac. Timed alternating current and living careers in a single process on a shared machine. Median opening wall time includes generating the draft. The weekly figure is the median of each world's mean time for 104 ticks. Report generation and serialization are outside that clock. Host contention affects timing. The table gives the second run after review. The first run, before fixing firing penalties and same-week cut counts, gave +13.25% and +10.82% per week and +223.2 and +106.5 ms at startup. Repeating both samples after those fixes kept the same two-year hashes and gate totals. The eight-year figures include the fixes. The CLI also prints its four-worker timings.

Save sizes are median UTF-8 bytes. The maximum growth compares each seed with itself. A separate measurement ran the page's weekReport in rebuild mode, compactReports, recordWeek, closeYear and saveText on the same worlds, with the scenario and draft record. It excludes optional desk state and a player decision log. The week 104 worlds matched the harness by hash. Q25 owns the browser slot and backup tests.

| Sample | Week | Median extra bytes per pair | Pairs over 130 KB | Median world bytes today → living |
|---|---:|---:|---:|---:|
| 1–40 | 52 | 150,310 | 35/40 | 196,712 → 345,490 |
| 1–40 | 104 | 159,090 | 36/40 | 268,239 → 433,125 |
| 201–240 | 52 | 150,342 | 34/40 | 201,956 → 348,984 |
| 201–240 | 104 | 172,056 | 37/40 | 265,186 → 446,620 |

The largest week 104 save increases were in territories 15 and 230. The outside cast alone occupied 138,007 and 131,663 bytes of JSON. Past relationships added 45,154 and 65,418, and estimates added 41,460 and 49,400. A smaller cast record alone may leave the largest saves over budget.

## Reproduce the engine trials

Run at the repository root. For the fresh sample substitute 201–240 and 201–220, with ordinary hyphens in the commands. The CLI measures the world portion of each save.

```sh
pnpm exec tsx packages/cli/src/market-harness.ts today 1-40 2 > /tmp/payoff-market-today.json
pnpm exec tsx packages/cli/src/market-harness.ts living 1-40 2 /tmp/payoff-market-today.json
pnpm exec tsx packages/cli/src/market-harness.ts lift 1-40
pnpm exec tsx packages/cli/src/market-harness.ts living 1-20 8
```

<details>
<summary>Reproduce one pair of page saves</summary>

Run at the repository root. Substitute the two sets of 40 seed numbers for the single seed to time the full sample.

```sh
node --import tsx --input-type=module <<'JS'
import { opening } from './packages/cli/src/market-harness.ts';
import { constantsHash, loadPinnedConstants } from './packages/constants/src/index.ts';
import { DEFAULT_HOOKS, ENGINE_VERSION, generateDraftPool, tick } from './packages/engine/src/index.ts';
import { weekReport } from './packages/web/src/report.ts';
import { closeYear, compactReports, recordWeek } from './packages/web/src/year.ts';
import { saveText } from './packages/web/src/save.ts';

const c = loadPinnedConstants();
for (const seed of [1]) {
  for (const living of seed % 2 ? [false, true] : [true, false]) {
    const start = performance.now();
    let world = opening(seed, living, c);
    const creation = performance.now() - start;
    const pool = generateDraftPool({ ...world.identity, constantsHash: constantsHash(c) }, c);
    const drafted = { picks: world.promotion.roster, poolVersion: pool.version, fingerprint: pool.fingerprint, careerRecord: world.career };
    const scenario = { id: 'promotion-1952', seed, startWeek: 1, endWeek: 416, startCash: world.promotion.cash };
    const reviews = [];
    let reports = [], year, ms = 0;
    for (let i = 1; i <= 104 && world.status === 'running'; i++) {
      const t = performance.now();
      const result = tick(world, { constants: c, hooks: DEFAULT_HOOKS });
      ms += performance.now() - t;
      const rep = weekReport(world, result, 'rebuild');
      reports = compactReports([...reports, rep]);
      year = recordWeek(year, rep);
      world = result.world;
      if (i % 52) continue;
      reviews.push(closeYear(year, world));
      year = undefined;
      const text = saveText({ v: 2, engine: ENGINE_VERSION, world, scenario, answers: {}, answersWeek: i + 1,
        reports, verdict: null, draft: null, drafted, reviews });
      console.log(seed, living, i, Buffer.byteLength(text), creation, ms / i);
    }
  }
}
JS
```

</details>

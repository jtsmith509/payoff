| Release limit | Seeds 1–40 (1–20 over eight years) | Fresh seeds 201–240 (201–220 over eight years) |
|---|---|---|
| Median list after week 17, 8–14 | 13 | 13 |
| Empty after week 17, under 1% | 0.00% | 0.00% |
| Best ≥375 in ≥75% of weeks, all / after week 17 | 88.08% / 90.63% | 89.04% / 90.95% |
| Median list ≥8 in each of eight years | 13, 14, 13, 13, 12, 12, 11, 11 | 13, 14, 13, 12, 12, 12, 11, 10 |
| Median best in year 8 ≤ year 2, shown 2 → 8 | 602.59 → 549.22 | 602.62 → 541.52 |
| Gate from +200 Star Power, +8% to +14% | +9.02% | +8.80% |
| Median paired top draw gain at week 104, ≥40 | +83.3 | **+18.8 (miss)** |
| Median first-year profit within 15% | **$20,061 → $26,122 (+30.21%) (miss)** | **$19,043 → $25,731 (+35.12%) (miss)** |
| First-year closures, no increase | 0 → 0 | 0 → 0 |
| Week, ≤10% longer or ≤15% under 30 ms | **18.92 → 22.50 ms (+18.96%) (miss)** | **21.39 → 24.77 ms (+15.82%) (miss)** |
| New career, at most 400 ms extra | 235.9 → 480.2 ms (+244.4) | 227.7 → 505.2 ms (+277.5) |
| Week 52 save, growth ≤130,000 bytes | 408,778 → 384,216, max +17,185 B | 411,322 → 388,462, max +438 B |
| Week 104 save, growth ≤130,000 bytes | 612,595 → 556,914, max +52,073 B | 609,880 → 564,825, max +27,163 B |
| Page under 3 MiB | 3,040,752 bytes | 3,040,752 bytes |

## Hold the living market for review

The new draw gets the gate into range. The free agent list never emptied after week 17, and all measured saves fit. First-year profit rose over 30% in both samples. The fresh sample gained 18.8 Star Power against the 40-point minimum. The median weekly slowdown exceeded 15% in both samples. Keep the rules off until the release owner has reviewed these results.

The arrows compare the current career with the living market, except for the row comparing years. Each two-year run used the same draft, office picks, trade terms, economy 2, latest night and rotation rules and default office decisions. A list is the one the owner could sign from, before this week's decisions. Count an empty list as zero Star Power. A folded world contributes only the weeks it played.

## What the office saw

| Sample after week 17 | Weeks | Median list | Median best | Weeks with 375 or better |
|---|---:|---:|---:|---:|
| 1–40, today | 3,480 | 3 | 0.0 | 0.00% |
| 1–40, rich | 848 | 14 | 600.4 | 93.28% |
| 1–40, ordinary | 1,866 | 13 | 590.4 | 91.16% |
| 1–40, thin | 766 | 12 | 519.8 | 86.42% |
| 201–240, today | 3,480 | 3 | 0.0 | 0.00% |
| 201–240, rich | 1,047 | 15 | 572.2 | 93.03% |
| 201–240, ordinary | 1,739 | 13 | 561.8 | 91.49% |
| 201–240, thin | 694 | 12 | 519.5 | 86.46% |

| Sample | Local debuts | First deals outside | Retired outside | Dropped at quarterly trim | Weeks played |
|---|---:|---:|---:|---:|---:|
| 1–40, 2 years | 1,626 | 4 | 5 | 1,231 | 4,160 |
| 1–20, 8 years | 3,323 | 6 | 33 | 3,073 | 8,320 |
| 201–240, 2 years | 1,712 | 6 | 6 | 1,286 | 4,160 |
| 201–220, 8 years | 3,439 | 3 | 32 | 3,176 | 8,320 |

## Earlier tuning on the first sample with a 0.5 flat term

| Outside deal after listing / other, weeks | Median list | Weeks ≥375 after week 17 | Gate lift | Median extra world bytes at week 104 |
|---|---:|---:|---:|---:|
| 13–42 / 8–25, starting leans | 13 | 90.83% | 5.44% | 167,946 |
| 23–49 / 14–30 | 11 | 86.87% | 5.23% | 169,916 |
| 10–32 / 6–21 | 16 | 94.71% | 5.08% | 167,641 |

Kept 13–42 and 8–25. The longer deals reduced choice without saving space. Shorter deals broke the list limit. The quality target passed with the 0.7 intercept. With the original leans the median best grew from 594.98 in year two to 595.67 in year eight. Changed +30 to +20 under 28 and −45 to −75 at 37 or older. Kept the stretch odds. These earlier trials used the original formula and full records.

## Revised draw and matched pairs

The release owner approved a flat term of 0.2. In the two-year trials that raised median first-year profit from $20,061 to $25,699 (+28.1%) and from $19,043 to $26,042 (+36.8%). Neither sample lost a promotion in year one. Both crossed the 15% line. As directed, the last setting tried was 0.25. The table above gives that result with SCALE 2.865 and REF 420 unchanged.

Add 200 once to each opening roster member. Compare total ticket revenue over 26 weeks against the same seeds without that boost. Rosters, pay and booking can diverge. For each pair take the difference between the highest roster Star Power at week 104 under the two rules, then take the median of those differences. Do not subtract the two samples' medians. The fresh sample did not reach 40. No further market changes were made to improve that number.

## Timing and storage

Node 22.23.5 on the arm64 build Mac. A profile of 1,040 ticks covered scouting updates and ageing. The calendar now supplies due dates, names and reserved faces from immutable records. A deal ending, a rich stretch at its office, the quarterly trim or a scouting deadline can require opening a file. A renewal does not restart the 104 weeks since the last listing. A former employee keeps all scouting and relationship records.

Each pass ran in one process, alternating which version started and interleaving both samples. The second pass reversed their order. Only opening and tick calls were timed, excluding reports, hashing and serialization. Each row compares median opening times and the median of each world's mean time per tick. Use the middle of the three relative weekly changes and the middle of the three absolute startup changes. All 480 final worlds matched their trial hashes. This job’s checks and other workers finished before timing. Other jobs continued to use the Mac, so an idle-machine measurement is outstanding.

| Sample | Run | Week today → living | Change | New career today → living | Extra |
|---|---:|---:|---:|---:|---:|
| 1–40 | 1 | 18.916 → 22.503 ms | +18.96% | 198.7 → 438.9 ms | +240.2 ms |
| 1–40 | 2 | 22.061 → 25.658 ms | +16.31% | 235.9 → 480.2 ms | +244.4 ms |
| 1–40 | 3 | 20.226 → 24.468 ms | +20.98% | 226.3 → 480.3 ms | +253.9 ms |
| 201–240 | 1 | 17.945 → 22.553 ms | +25.68% | 205.9 → 411.7 ms | +205.8 ms |
| 201–240 | 2 | 24.052 → 26.240 ms | +9.10% | 233.7 → 532.0 ms | +298.2 ms |
| 201–240 | 3 | 21.385 → 24.768 ms | +15.82% | 227.7 → 505.2 ms | +277.5 ms |

The engine writes differences from draft recipe 4 and its two outside pools. It stores later arrivals in full and writes repeated record keys once. The loader restores fields in their original order and checks the world hash. A changed recipe or a different runtime that produces different numbers will refuse the packed world. Q25 needs to call both engine functions, handle a refusal and run the browser tests before enabling either rule.

Save sizes are median UTF-8 bytes. The maximum growth compares each seed with itself. A separate measurement ran the page's weekReport in rebuild mode, compactReports, recordWeek, closeYear and saveText on the same worlds, with the scenario and draft record. It excludes optional desk state and a player decision log. All week 52 and 104 saves were expanded and compared with the original world by hash. The week 104 worlds also matched the four-worker trials. Q25 owns the browser slot and backup tests.

A save rebuilds the opening cast from the seed. Browsers can differ in the last digits of `Math.log` and `Math.exp`, so a check on the exact numbers would refuse a save moved from one browser to another, or opened after a browser update. The save instead keeps a hash of its own text, which catches damage, and a brief of the rebuilt cast: a hash of its words and the total of its numbers, compared within 0.01. A test loads a save with `Math.log` and `Math.exp` changed in the last digit.

| Sample | Week | Median extra bytes per pair | Pairs over 130 KB | Median world bytes today → living |
|---|---:|---:|---:|---:|
| 1–40 | 52 | -24,398 | 0/40 | 196,712 → 173,762 |
| 1–40 | 104 | -38,746 | 0/40 | 268,239 → 220,924 |
| 201–240 | 52 | -23,802 | 0/40 | 201,956 → 175,748 |
| 201–240 | 104 | -40,948 | 0/40 | 265,186 → 223,892 |

The largest paired increases at week 104 occurred in territories 15 and 230. No pair in either sample grew by more than 130,000 bytes at either checkpoint.

## Reproduce the engine trials

Run at the repository root. For the fresh sample substitute 201–240 and 201–220, with ordinary hyphens in the commands. The CLI measures the world portion of each save.

```sh
pnpm exec tsx packages/cli/src/market-harness.ts today 1-40 2 > /tmp/payoff-market-today.json
pnpm exec tsx packages/cli/src/market-harness.ts living 1-40 2 /tmp/payoff-market-today.json
pnpm exec tsx packages/cli/src/market-harness.ts lift 1-40
pnpm exec tsx packages/cli/src/market-harness.ts living 1-20 8
```

<details>
<summary>Reproduce the three timing passes</summary>

Start a fresh process per pass after the other trials. Each line gives the seed, version, opening time in ms, mean week in ms and final world hash.

```sh
for pass in 1 2 3
do
  node --import tsx --input-type=module - "$pass" <<'JS'
import { measureMarket } from './packages/cli/src/market-harness.ts';
import { loadPinnedConstants } from './packages/constants/src/index.ts';
const c = loadPinnedConstants(), pass = Number(process.argv[2]);
for (const mode of ['today', 'living']) measureMarket(77, mode, 0.5, c);
for (let j = 0; j < 40; j++) {
  for (const seed of pass % 2 ? [1+j, 201+j] : [240-j, 40-j]) {
    for (const mode of (seed+pass) % 2 ? ['living', 'today'] : ['today', 'living']) {
      const timing = { start: 0, week: 0 };
      const row = measureMarket(seed, mode, 2, c, timing);
      console.log(seed, mode, timing.start, timing.week, row.hash);
    }
  }
}
JS
done
```

</details>

<details>
<summary>Reproduce one pair of page saves</summary>

Run at the repository root. Substitute the two sets of 40 seed numbers for the single seed to time the full sample.

```sh
node --import tsx --input-type=module <<'JS'
import { opening } from './packages/cli/src/market-harness.ts';
import { constantsHash, loadPinnedConstants } from './packages/constants/src/index.ts';
import { DEFAULT_HOOKS, ENGINE_VERSION, generateDraftPool, tick, writeMarketSave, readMarketSave, worldHash } from './packages/engine/src/index.ts';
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
      const packed = writeMarketSave(world, c);
      const restored = readMarketSave(JSON.parse(JSON.stringify(packed)), c);
      if (worldHash(restored) !== worldHash(world)) throw Error('World changed during save');
      const text = saveText({ v: 2, engine: ENGINE_VERSION, world: packed, scenario, answers: {}, answersWeek: i + 1,
        reports, verdict: null, draft: null, drafted, reviews });
      console.log(seed, living, i, Buffer.byteLength(text), creation, ms / i);
    }
  }
}
JS
```

</details>

**Q71 · Both samples miss the 15% limit.** Seeds 1–40 added 15.88% (0.88 percentage points over) and 201–240 added 17.88% (2.88 points over).

## After the faster weeks in Version 321

| Seeds | Original ms per week | Original change | Repeat ms per week | Repeat change | Repeat range | Extra opening time, original → repeat |
|---|---:|---:|---:|---:|---:|---:|
| 1–40 | 18.916 → 22.503 | +18.96% | 2.4169 → 2.8005 | +15.88% | +15.25% to +18.94% | 244.4 → 46.6 ms |
| 201–240 | 21.385 → 24.768 | +15.82% | 2.4364 → 2.8719 | +17.88% | +14.79% to +19.14% | 277.5 → 46.5 ms |

Each arrow for a week goes from the earlier market to the living market in the same build. Each week pair comes from the pass with the middle percentage. Both markets were under 30 ms in every repeat, so the 15% allowance applies. Holding the older market fixed, the living week would need to lose about 0.021 ms and 0.070 ms respectively on those passes. Opening time stays inside the extra 400 ms allowed.

I ran the three timing passes printed below unchanged on `release-next` at `ae9d78f0` with Node 22.23.5 on the shared arm64 Mac. Both modes warmed on 77, then alternated within each seed over 104 weeks. Each pass had its own process. The original timing used a gate scale of 2.865 and the current one uses 2.7. Load on the Mac also varies. Compare the percentages within each trial. The difference in absolute times across trials cannot tell us how much Q62 saved.

| Pass | 1–40 ms | Change | Extra opening | 201–240 ms | Change | Extra opening |
|---|---:|---:|---:|---:|---:|---:|
| 1 | 2.2220 → 2.6428 | +18.94% | 45.36 ms | 2.2384 → 2.6669 | +19.14% | 46.47 ms |
| 2, reversed | 2.4169 → 2.8005 | +15.88% | 46.56 ms | 2.4364 → 2.8719 | +17.88% | 46.48 ms |
| 3 | 2.4564 → 2.8311 | +15.25% | 48.49 ms | 2.5324 → 2.9069 | +14.79% | 48.92 ms |
| 4, reversed, extra | 2.4614 → 2.8587 | +16.14% | 47.93 ms | 2.4356 → 2.9139 | +19.64% | 49.65 ms |
| 5, extra | 2.3521 → 2.8268 | +20.18% | 48.21 ms | 2.3819 → 2.7931 | +17.26% | 48.18 ms |

The first three passes span 3.68 and 4.35 percentage points. Only one of those six results passed, by 0.21 points. I repeated the loop with pass numbers 4 and 5 to check the borderline result. Both extra passes missed on both samples. Across all five the middle changes were +16.14% and +17.88%. Each of the 160 seed and mode pairs produced the same final world hash five times.

At 4× slowdown [eight weeks in the browser](WEEK-TIME-REPORT.md#q71--two-shipped-markets-in-the-browser) took 46 ms less than when the market shipped. One ordinary week took about 9 ms longer. The engine took less time on both actions.

### What to try next

I sampled the stacks inside `tick` with the Node inspector at a requested 100 μs interval. After 26 warm weeks per mode on seed 77, I alternated the modes for seeds 1–10 and 201–210, 104 uninterrupted ticks each from the same harness openings. This separate run had 40,122 older-market and 47,807 living-market samples under `tick`. To put shares in milliseconds I used the first sample’s 2.4169 and 2.8005 ms times. Two large pieces of extra work can change without changing what the player gets.

1. **Catching up people working elsewhere.** Of 2,607 living samples in `marketWeek`, 1,843 were inside `timeAway` and 1,461 of those were in `fastForwardVeteran`. The older market has no such calls. About 0.108 ms per week goes on catch-up. Every missed week creates the same list of opponents and sets up a one-week grade calculation again. Reuse the fixed inputs and carry the grades through the loop. Keep every age, grade change, draw and retirement check in order. Trimming a quarter of the catch-up cost would save **about 0.027 ms per week**.
2. **Going through old scouting records.** Direct calls from `tick` to the estimate book constructor, `observe` and `snapshot` rose from 1,175 to 2,719 inclusive samples, about 0.071 to 0.159 ms. Keep the records of people who can return. Index by target so an appearance only touches the affected entries, and reuse unchanged frozen entries in sorted order. Removing a third of the extra work would save **about 0.030 ms per week**. Just combining two snapshot passes was inconclusive in Q56.

Those are estimates to test. Samples in the body of `tick` mix many jobs and the two markets produce different cards. Neither proposal was built. Check every weekly world and a reload before trusting any speedup. Even both estimates together would fall short on the fresh sample.

## Original release checks

| Release limit | Seeds 1–40 (1–20 over eight years) | Fresh seeds 201–240 (201–220 over eight years) |
|---|---|---|
| Median list after week 17, 8–14 | 13 | 13 |
| Empty after week 17, under 1% | 0.00% | 0.06% |
| Best ≥375 in ≥75% of weeks, all / after week 17 | 87.07% / 89.57% | 87.04% / 88.94% |
| Median list ≥8 in each of eight years | 13, 13, 13, 12, 12, 11, 11, 11 | 13, 14, 13, 12, 12, 11, 11, 10 |
| Median best in year 8 ≤ year 2, shown 2 → 8 | 584.7 → 541.2 | 620.4 → 514.1 |
| Gate from +200 Star Power, +8% to +14% | +8.36% | +8.48% |
| Median paired top draw gain at week 104, ≥40 | +40.7 | +65.2 |
| Median first-year profit within 15% | $20,061 → $19,757 (−1.52%) | $19,043 → $17,307 (−9.11%) |
| First-year closures, no increase | 0 → 0 | 0 → 0 |
| Week, ≤10% longer or ≤15% under 30 ms | **18.92 → 22.50 ms (+18.96%) (miss)** | **21.39 → 24.77 ms (+15.82%) (miss)** |
| New career, at most 400 ms extra | 235.9 → 480.2 ms (+244.4) | 227.7 → 505.2 ms (+277.5) |
| Week 52 save, growth ≤130,000 bytes | 408,778 → 384,216, max +17,185 B | 411,322 → 388,462, max +438 B |
| Week 104 save, growth ≤130,000 bytes | 612,595 → 556,914, max +52,073 B | 609,880 → 564,825, max +27,163 B |
| Page under 3 MiB | 3,040,752 bytes | 3,040,752 bytes |

### Original recommendation before shipment

The release owner set `SCALE` to 2.7 and reran every limit except timing at that setting. The list, the gate lift, the top draw, first-year profit and closures now pass in both samples. The weekly slowdown is the one miss, 3.4 to 3.6 thousandths of a second a week. Keep the rules off until the game's owner has seen these results.

The original timing, page and full-save rows above were measured at 2.865 on the build Mac. The setting changes how many tickets a match sells, not how much work a week takes or what a save holds. At 2.7 the largest growth in the world part of any save was 19,808 bytes.

The arrows compare the current career with the living market, except for the row comparing years. Each two-year run used the same draft, office picks, trade terms, economy 2, latest night and rotation rules and default office decisions. A list is the one the owner could sign from, before this week's decisions. Count an empty list as zero Star Power. A folded world contributes only the weeks it played.

## What the office saw

| Sample after week 17 | Weeks | Median list | Median best | Weeks with 375 or better |
|---|---:|---:|---:|---:|
| 1–40, today | 3,480 | 3 | 0.0 | 0.00% |
| 1–40, rich | 848 | 14 | 582.1 | 94.22% |
| 1–40, ordinary | 1,866 | 13 | 578.0 | 89.39% |
| 1–40, thin | 766 | 12 | 511.3 | 84.86% |
| 201–240, today | 3,480 | 3 | 0.0 | 0.00% |
| 201–240, rich | 1,047 | 15 | 584.4 | 93.60% |
| 201–240, ordinary | 1,739 | 13 | 558.1 | 89.02% |
| 201–240, thin | 694 | 12 | 496.5 | 81.70% |

| Sample | Local debuts | First deals outside | Retired outside | Dropped at quarterly trim | Weeks played |
|---|---:|---:|---:|---:|---:|
| 1–40, 2 years | 1,634 | 2 | 5 | 1,245 | 4,160 |
| 1–20, 8 years | 3,246 | 2 | 39 | 2,982 | 8,320 |
| 201–240, 2 years | 1,654 | 6 | 10 | 1,208 | 4,160 |
| 201–220, 8 years | 3,280 | 4 | 30 | 3,034 | 8,320 |

## Earlier tuning on the first sample with a 0.5 flat term

| Outside deal after listing / other, weeks | Median list | Weeks ≥375 after week 17 | Gate lift | Median extra world bytes at week 104 |
|---|---:|---:|---:|---:|
| 13–42 / 8–25, starting leans | 13 | 90.83% | 5.44% | 167,946 |
| 23–49 / 14–30 | 11 | 86.87% | 5.23% | 169,916 |
| 10–32 / 6–21 | 16 | 94.71% | 5.08% | 167,641 |

Kept 13–42 and 8–25. The longer deals reduced choice without saving space. Shorter deals broke the list limit. The quality target passed with the 0.7 intercept. With the original leans the median best grew from 594.98 in year two to 595.67 in year eight. Changed +30 to +20 under 28 and −45 to −75 at 37 or older. Kept the stretch odds. These earlier trials used the original formula and full records.

## Revised draw and matched pairs

The release owner approved a flat term of 0.2. In the two-year trials that raised median first-year profit from $20,061 to $25,699 (+28.1%) and from $19,043 to $26,042 (+36.8%). Neither sample lost a promotion in year one. Both crossed the 15% line. As directed, the last setting tried was 0.25. With `SCALE` 2.865 it gave $26,122 (+30.21%) and $25,731 (+35.12%), a gate lift of +9.02% and +8.80%, and a top draw gain of +83.3 and +18.8.

Profit was too high because 2.865 sold more tickets than today for an ordinary match, not only for a big one. So the last change was to `SCALE`, on 80 other worlds (seeds 41–120, one year):

| `SCALE` | Median first-year profit | Top draw at week 52 |
|---:|---:|---:|
| 2.67 | +1.3% | +28.4 |
| 2.70 | −2.8% | +30.7 |
| 2.735 | +16.1% | +24.7 |
| 2.80 | +31.1% | +27.8 |
| 2.865 | +60.4% | +30.2 |

Kept 2.70, then ran the two samples above once. A match between two 450s sells what it does today, two 400s about 7% less, and bigger names more. The mean profit rose in both samples, from $21,072 to $23,152 and from $17,782 to $21,679, so good years are better than today's and the middle one is a little leaner.

Add 200 once to each opening roster member. Compare total ticket revenue over 26 weeks against the same seeds without that boost. Rosters, pay and booking can diverge. For each pair take the difference between the highest roster Star Power at week 104 under the two rules, then take the median of those differences. Do not subtract the two samples' medians. At 2.70 the top draw ended higher in 29 of 40 worlds in the first sample and 31 of 40 in the fresh one. The middle half of the gains ran from −7 to +171 and from +6 to +138.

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

These timings and save sizes were measured at `SCALE` 2.865. Save sizes are median UTF-8 bytes. The maximum growth compares each seed with itself. A separate measurement ran the page's weekReport in rebuild mode, compactReports, recordWeek, closeYear and saveText on the same worlds, with the scenario and draft record. It excludes optional desk state and a player decision log. All week 52 and 104 saves were expanded and compared with the original world by hash. The week 104 worlds also matched the four-worker trials. Q25 owns the browser slot and backup tests.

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

## Quicker weeks in Version 329

**Both samples met 15% in the three prescribed passes.** Seeds 1–40 added **12.15%** (2.85 percentage points under) and 201–240 added **14.92%** (0.08 under). Q71 measured 15.88% and 17.88% on the starting build. The second sample has little room to spare.

| Pass | 1–40, ms per week | Change | Extra opening | 201–240, ms per week | Change | Extra opening |
|---|---:|---:|---:|---:|---:|---:|
| 1 | 13.8463 → 17.4826 | +26.26% | 210.71 ms | 13.9940 → 16.0816 | +14.92% | 232.28 ms |
| 2, reversed | 12.7963 → 14.0837 | +10.06% | 163.12 ms | 13.3793 → 14.3074 | +6.94% | 151.43 ms |
| 3 | 7.6002 → 8.5235 | +12.15% | 97.51 ms | 7.0203 → 8.3313 | +18.68% | 118.49 ms |

Each arrow compares the older market with the living market on the same build. I repeated the three timing passes printed above without changing the loop, using Node 22.23.5 on the shared arm64 Mac. Each pass gets a fresh process, warms on 77, alternates the two modes and interleaves the samples. Each cell gives the median across 40 careers of the mean tick time over 104 weeks. Take the middle of the three relative changes. The extra opening time is the difference between median openings. Its middle value was 163.12 and 151.43 ms, inside 400 ms.

The weekly percentages spanned 16.20 and 11.74 points. This job’s other tests had finished, but the machine’s one-minute load average went from 338 to 82 during the three passes. Both markets took less than 30 ms in all six comparisons. The time in milliseconds across runs is a poor guide to the gain.

### A second look on the quieter Mac

Following Q71, I tried two more passes separately. The fourth passed twice and the fifth missed twice. The five-pass medians were still +12.15% and +14.92%. The fifth ran under much lighter load, so I then repeated the whole three-pass loop, beginning with pass 1 again. The one-minute load average fell from 13 to 4 during this last set.

| Pass | 1–40, ms per week | Change | Extra opening | 201–240, ms per week | Change | Extra opening |
|---|---:|---:|---:|---:|---:|---:|
| 4, reversed, extra | 12.9183 → 14.3952 | +11.43% | 173.18 ms | 12.8739 → 14.7422 | +14.51% | 177.86 ms |
| 5, extra | 2.9791 → 3.5649 | +19.66% | 49.37 ms | 2.8975 → 3.5268 | +21.72% | 49.55 ms |
| Repeat 1 | 2.6653 → 3.0642 | +14.97% | 47.80 ms | 2.7011 → 3.0815 | +14.08% | 49.04 ms |
| Repeat 2, reversed | 2.6637 → 2.9276 | +9.90% | 46.53 ms | 2.6308 → 2.9992 | +14.00% | 45.58 ms |
| Repeat 3 | 2.6574 → 3.2353 | +21.75% | 46.04 ms | 2.7973 → 3.1298 | +11.89% | 46.11 ms |

The repeat gave **+14.97% and +14.00%**, inside by 0.03 and 1.00 percentage points. The spans were 11.85 and 2.19 points. Across all eight passes each of the 160 seed and mode pairs kept its final hash. Both three-pass sets meet the rule, with one sample very close each time. Keep checking after changes to the weekly simulation.

### Same careers after a save

In separate trees at `ae9d78f0` and `fadb7b85` I started `opening(seed, living, c)` from the market harness on seeds 1–40 in each mode. Run `tick` with the pinned constants and default hooks for 104 weeks. Compare SHA-256 of `JSON.stringify(world)` every week, retaining field order. At week 52 also write `writeMarketSave` for seeds 1–10 in each mode. Pass it through JSON text, parse it and resume with `readMarketSave` in parallel with the original. Check `worldHash` against uninterrupted play after every step.

All 8,320 regular weeks matched across builds. All 20 saved texts and 1,040 further weeks matched too, including every comparison with uninterrupted play. No rule, version or stored field changed.

### What changed inside a week

Two independent changes on `ae9d78f0`, with the same engine version and save format.

- **Outside contracts (`32ade3fb`).** Share the five opponents and prepare the alignment driver once per absence. Carry the grades through the weeks. Age Physicality first, draw four grade changes and one longevity change, and check for retirement before going on. In six paired batches of 3,360 absences of 32 weeks (seed 4’s outside cast, repeated 60 times), the middle times were 275.1 and 184.5 ms. The 56 wrestlers at gaps of 0, 1, 52, 105 and 420 weeks gave the same 280 results and next draws.
- **Scouting (`fadb7b85`).** Index the sorted records by key and by target. A match updates only its wrestlers’ records. Keep pair records separate, discard them if either side is forgotten and draw new errors in the ordinary book. Reuse the positions until a key comes or goes. A loaded world rebuilds them. In seed 4’s living career 41,988 of 55,748 entries stayed the same across weeks. The old book copied every one. The new book reused all 41,988.

In a separate exercise I replayed additions, counts and removals derived from seed 4’s 104 snapshots, including the cost of taking the next snapshot. Each of six alternating pairs repeated that workload 14 times. Median thread time in microseconds per week fell from 129.8 to 59.3 with the older market and 289.5 to 127.4 with the living market. These isolate the parts that changed. The full-week trial above decides the limit.

### What a player waits for on Delegate

In a temporary build of `fadb7b85`, a click to the frame after the results appeared took **367.8 ms** (346.7–804.3). The shared Mac was much busier than in Q71. Compare the parts within this run. The difference from Q71’s 206 ms cannot measure the effect of the engine changes.

| Work | Median ms | Where the time went |
|---|---:|---|
| Four engine calls | 78.6 | Two for this week’s decisions and two to prepare the next week |
| Save | 48.7 | 15.0 packing the living world and 28.7 writing the autosave, including compression |
| Draw | 138.9 | 38.4 building the page, 12.6 preparing the frame, 7.2 mounting it and 80.5 for the first layout read |
| Other | 104.9 | 24.2 applying the week, 4.0 preparing the next decisions outside the engine, 8.9 before the first frame outside the click handler and 63.2 between the two frame callbacks |

The obvious suspect was the header measurement in `renderScreen`. The height matters only when returning to a bout editor. I tried skipping it when no editor was open. The cost moved to giving the results heading focus, from 0.9 to 87.1 ms. The browser still needs to lay out the new page. The trial took 363.4 ms (350.0–720.2), quicker in four pairs and slower in four. I dropped it. The rest is spread across building the results, saving and waiting for paint. No single avoidable cost stood out.

I used the [week-time procedure](WEEK-TIME-REPORT.md#how-to-repeat-it) in Chromium 153.0.8010.12, 1280 × 900, 4× slowdown, Promotion Mode, seed 2, default picks. Guide, motion and match show were off. After eight exploratory clicks I ran eight pairs in fresh contexts, alternating which version went first. Each had four calls to `tick`. I timed the nested calls in the table with the same start and end marks, and marked the header read, focus and both animation frame callbacks. Each row has its own median. The timers stayed in the temporary build.

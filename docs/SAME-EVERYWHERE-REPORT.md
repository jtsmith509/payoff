# Does a territory play the same on every machine?

No Mac runtime reproduced even one of the 40 Linux world records exactly.<br>
Every winner, paid house, displayed rating and closing balance agreed through all 52 weeks.<br>
The first split comes before the opening bell, in `RngStream.normal` at [rng.ts line 97](../packages/engine/src/core/rng.ts#L97).<br>
For identical inputs, Node on this Mac and Linux return adjacent numbers from `Math.cos`.<br>
Players can still lose a rebuild. The older seed 2 draft fails its pool check on this Mac.

| Runtime | Exact at draft / 40 | Exact at close / 40 | Different winner / house / bank / displayed stars at any week | Different last week | Trial ms per season, native → portable |
|---|---:|---:|---|---:|---:|
| Linux x64 Node 22.23.5, reference | 40 | 40 | 0 / 0 / 0 / 0 | 0 | — |
| Mac arm64 Node 22.23.5 | 0 | 0 | 0 / 0 / 0 / 0 | 0 | 1577.1 → 1529.9 (-3.0%) |
| Mac arm64 Chromium 153.0.8010.12 | 0 | 0 | 0 / 0 / 0 / 0 | 0 | 287.1 → 303.9 (+5.9%) |
| Mac arm64 WebKit 26.6 | 0 | 0 | 0 / 0 / 0 / 0 | 0 | 459.1 → 447.4 (-2.5%) |
| Mac arm64 Firefox 155.0 | 1 | 0 | 0 / 0 / 0 / 0 | 0 | 869.5 → 861.6 (-0.9%) |

## Two ways to see it

The control is the actual [Linux job](https://github.com/jtsmith509/payoff/actions/runs/51270082919/job/158372516642) at 441a064. The old test has just one checkpoint, at ten weeks. I recorded the opening and each intervening week in CI, keeping its older-world projection. Week ten matches the existing `e18ef020…` assertion. The Mac produces `a2887657…`. All eleven checks differ. The [control](../design/same-everywhere/linux.json) contains the full first two worlds, math inputs and outputs, checkpoints and week records. The [Mac results](../design/same-everywhere/mac.json) give all the corresponding checks and first differences.

- **First different operation.** The first 683 traced calls agree, starting in pool generation. Call 684 is `Math.cos(5.138513664337206)`. Linux gives 0.4133451513953517 and the Mac 0.41334515139535166. The same radius, 1.9539418259378225, multiplies it in the Box–Muller draw. This is a veteran's entry calculation in [derive.ts](../packages/engine/src/gen/derive.ts#L44). Replacing just this return leaves the draft hash unchanged. A last digit can disappear in the next addition. Chromium first separates at a logarithm (call 37), WebKit and Firefox at cosines (12 and 120).
- **First different saved field in JSON order.** C0030's Physicality starts at 52.187490182169945 on Linux and 52.18749018216995 here. Fast-forwarding a veteran [updates Physicality](../packages/engine/src/gen/veteran.ts#L40) with [a normal draw](../packages/engine/src/core/dynamic-update.ts#L35). Substitute Firefox's cosine of 5.254579052684661 (0.5160132011712495 instead of 0.5160132011712496) on that draw alone. The Mac now gives the Linux grade. By week one the native readings are 52.73808851312954 and 52.73808851312955 respectively.
- **Other differences.** The two remaining opening differences are the booker's [estimate errors](../packages/engine/src/core/belief.ts#L74) for C0007 with C0025 and C0023 with C0024. In Linux/Mac order these are 1.451102514438104 / 1.4511025144381038 and −0.750856064873104 / −0.7508560648731041. There are four different numbers after week one. The generator's integer stream states agree at the opening. Replacing native sorting with stable insertion sort and trapping Date, Intl and localeCompare preserves every Mac checkpoint. No claim here about which CPU instruction or library produced the difference.

## The player's risk

The [version 4 recipe](../packages/engine/src/gen/draft.ts#L190) rounds many values but embeds the older candidate fingerprint. That string already includes unrounded grade values. In `opening-roster.test.ts` the stored version 4 seed 2 print is `253d83b0a00d00fd`. Mac Node gives `2094256a0b7ca39e`. Firefox here reproduces the recorded print, but Chromium gives `86a2e6defe9775ad` and WebKit `f2242c532376e69f`. The [draft check](../packages/web/src/scenarios.ts#L398) returns “this version drafts from a different pool of wrestlers”. That can prevent rebuilding from the picks. It does not establish that a complete saved world cannot be continued.

I would fix the draft check first. Version the recipe, quantize the component grades before hashing them and test cross-browser redrafts. Keep verifying the picks, rules and pool membership. A tolerance applied after hashing cannot help. Rounding alone still has boundaries and cannot guarantee identical worlds. If exact comparison is a requirement, use one tested portable maths implementation at generation and simulation time, version it and keep earlier saves on their recorded rules where supported.

## Reproduce

With the frozen install and Playwright's Chromium, WebKit and Firefox installed, run `pnpm exec tsx packages/cli/src/same-everywhere-run.ts` at the root. Use `--node` for a machine without browsers. The Linux control is pinned, so a later engine needs a fresh control. The locked versions are the ones in this checkout. The full four-runtime measurement took 4 minutes 49 seconds on a busy Mac. Other tests competed for time, especially during Node.

Seeds 1–40 use the current sandbox, the office draft, balanced style, mixed roster philosophy and default hooks. All reached week 52. The exact comparison uses the whole closing world. Each week separately compares the ordered town, participants and winner list, quarter-star display list, every night's paid count in order and the bank in cents. The two long lists use 96-bit prefixes of SHA-256. A changed public result would be counted once per territory and field at its first week, even if it later converged. This checks default play for one year. It cannot exclude divergence after more time, other choices or a close threshold.

The trial loads a second copy of the same bundle with series approximations for cos, log, exp, log1p, expm1, tanh and pow, including exponentiation syntax. It leaves square root and the seeded streams alone. All four Mac runtimes then agree with one another on all 40 closing worlds. No tracked public result changes. This is a timing experiment on these inputs, without a general accuracy guarantee or a portable Linux run. A warm-up precedes 40 paired seasons, alternating order. Times include startup of each territory, comparison records and final serialization. Treat small differences as timing noise. No engine, saved game, fixture or recorded expectation changed.

The script and its test stay on the branch `queue/q18-same-everywhere`. They aren't on `main`.

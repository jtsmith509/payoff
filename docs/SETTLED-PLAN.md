# A payoff settles something (plan, D187)

**Status (2026-12-06): step 1 built behind the settled rules, off in every game (I260); measured with `sim settled`. Step 2 waits on the designer: the crowd's side (below).**

**The finding (D185, a year from scratch on 0.45.0).** By autumn the booking keeps restarting. One pair held all five reigns of 1952; a pair blown off in February and August still headlined December as "finally catches". Any one return is fine. Together they make a settled story mean nothing.

## What the game does today (measured)

`pnpm sim settled --seeds 1-25`: a year from scratch as a new game starts it (the booker's draft, a vacant championship, personal deals, Balanced, the premise, town and style-fit rules), 52 weeks, the AI owner and booker.

| | Today |
|---|---:|
| Blowoffs (25 years) | 575 |
| Pairs blown off twice or more | 136 |
| Blowoffs whose pair is back in a main event or semi-main within 26 weeks | 420 (73%), 4.1 weeks later on average |
| Featured bouts between a pair blown off earlier in the year | 71% |
| Champions in a year | 2.8 (6.3 reigns) |
| The two commonest holders' share of reigns | 0.87 |
| The commonest pair's share of title bouts | 0.81 |

Why: the booker values a pair by its quality, the alignment fit and its heat (`matchValue`). A blowoff spends half the heat or more, but the year's two best wrestlers are still the best pair on the roster a few weeks later. Nothing the booker or the crowd reads remembers that the story ended: the town rules clear a pair's memory at a blowoff (`rel/towns.ts`).

## Step 1: the booker remembers (built, I260)

Under the settled rules (`World.settledMemory`, `withSettledMemory`, `rel/settled.ts`):

- **Settled:** a planned blowoff with a clean winner keeps a settlement on the pair: the week, the winner, the champion that night. A dirty win, a DQ, a draw or a no contest is disputed: it settles nothing and clears an earlier settlement.
- **The cost:** for SETTLED_WEEKS (26) weeks the booker takes a share of the pair's value off, SETTLED_COST the week after the blowoff and fading evenly to nothing. It reaches every place he uses that value: the programs he starts, the card he fills, the running order, and so the champion's challenger. It comes after the forecast draws, so it never moves them.
- **Reopened** (no cost): either of them has turned since, or one of them holds the championship now and it has changed hands since that night.

### Measured (25 seeds; cash is the paired difference from today, ± one standard error)

| Arm | Returns within 26 weeks | Weeks to a return | Featured bouts between a settled pair | Champions | Two commonest holders' share | Commonest pair's share of title bouts | Cash |
|---|---:|---:|---:|---:|---:|---:|---:|
| today | 73% | 4.1 | 71% | 2.8 | 0.87 | 0.81 | — |
| 0.1 over 26 | 61% | 5.1 | 57% | 3.4 | 0.74 | 0.58 | −$6,274 ± 1,969 (18 of 25 worse) |
| 0.15 over 26 | 47% | 6.7 | 48% | 3.4 | 0.76 | 0.52 | −$12,934 ± 2,492 (24 of 25) |
| 0.2 over 26 | 39% | 9.2 | 39% | 4.0 | 0.64 | 0.41 | −$17,541 ± 3,018 (25 of 25) |
| 0.3 over 26 | 25% | 10.3 | 30% | 4.3 | 0.62 | 0.36 | −$21,574 ± 3,053 (25 of 25) |
| 0.5 over 26 | 14% | 14.0 | 19% | 4.7 | 0.56 | 0.27 | −$23,995 ± 2,954 (24 of 25) |
| 0.5 over 13 | 28% | 13.6 | 30% | 4.4 | 0.60 | 0.32 | −$18,938 ± 2,152 (24 of 25) |

No arm folds a promotion (median cash today $141,776).

**What it shows.** The rule does what the playtest asked: at 0.5, three blowoffs in four stop coming back within half a year, and the belt goes around (4.7 champions, and no pair owns the title bouts). But every arm costs money, in nearly every seed. The crowd doesn't remember a settled story either: a rematch of the year's best pair draws as well as ever, so a booker who avoids it leaves money in the box office, and a player who ignores him and books the rematch earns more. As built, the rule makes Stan book worse.

## Step 2: the crowd remembers (designer's decision)

The choices:

1. **The crowd's side (recommended).** A settled rematch draws less until something reopens it: the crowd has seen how it ends. Then avoiding it pays, Stan's cost is a forecast of real money, and the player who rebooks it pays for it. Cost: a change to the economy and its calibration (the draw, the forecast the page shows, `sim calibrate`), so its own measurement first, and a version bump.
2. **The booker's side alone, light.** 0.1 over 26: returns 73% → 61%, holders' share 0.87 → 0.74, about $6,000 a year. A small change in what the playtest saw.
3. **Leave it off** until the payoff spread (backlog 59 item 2) lands, and measure the two together.

## Step 3: the page (after step 2)

- The booker's line when he passes over a settled pair ("They settled it in February. Nothing's changed.") and when he brings one back for a reason ("Radford took the belt from someone else since: that's a new story").
- The Courier's headline for a reopened pair names the development (the title, the turn), not "finally catches".
- New games turn the rules on with the others (`createDraftWorld`'s `settledMemory`, each scenario's start, the page's STYLE_ON).

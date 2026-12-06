# A payoff settles something (plan, D187)

**Status (2026-12-06): step 1 built (I260); step 2, the crowd's side, built and on in new sandbox runs (D188, I261, engine 0.46.0). The authored scenarios stay off until their goals are measured with it. Step 3 (the booker's lines, the Courier's headline) next.**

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

## Step 2: the crowd remembers (built, D188, I261)

The designer chose the crowd's side. Under the settled rules a settled rematch's appeal loses the same fading share (SETTLED_COST 0.5 the week after, to nothing over 26 weeks), on every card, the owner's as well as the booker's, until a turn or a new champion reopens it. The booker's forecast of the bout's draw reads the same share, and so does his value of the pair. `sim settled` now compares the crowd alone (the booker books as if it didn't remember) with the crowd and the booker, so the booker's memory is judged by the money it makes.

| Arm | Returns within 26 weeks | Champions | Two commonest holders' share | Commonest pair's share of title bouts | Cash vs today | Crowd and booker vs crowd alone |
|---|---:|---:|---:|---:|---:|---:|
| today | 73% | 2.8 | 0.87 | 0.81 | — | — |
| crowd 0.1 | 73% | 2.8 | 0.87 | 0.76 | −$8,124 ± 981 | |
| crowd and booker 0.1 | 59% | 3.3 | 0.74 | 0.60 | −$11,215 ± 1,476 | −$3,092 ± 1,540 (better in 11 of 25) |
| crowd 0.2 | 74% | 2.8 | 0.87 | 0.78 | −$16,547 ± 1,389 | |
| crowd and booker 0.2 | 39% | 4.2 | 0.61 | 0.39 | −$23,858 ± 2,673 | −$7,311 ± 2,357 (6 of 25) |
| crowd 0.3 | 74% | 2.8 | 0.85 | 0.78 | −$26,496 ± 1,867 | |
| crowd and booker 0.3 | 25% | 4.4 | 0.61 | 0.36 | −$25,550 ± 2,868 | +$945 ± 2,447 (14 of 25) |
| crowd 0.4 | 74% | 2.9 | 0.84 | 0.75 | −$36,740 ± 2,451 | |
| crowd and booker 0.4 | 16% | 4.7 | 0.57 | 0.28 | −$26,467 ± 2,876 | +$10,273 ± 2,782 (20 of 25) |
| crowd 0.5 | 72% | 2.9 | 0.84 | 0.74 | −$49,279 ± 2,676 | |
| **crowd and booker 0.5 (built)** | **14%** | **4.8** | **0.55** | **0.27** | **−$26,285 ± 2,848** | **+$22,994 ± 2,303 (25 of 25)** |
| crowd 0.6 | 73% | 3.0 | 0.83 | 0.75 | −$62,925 ± 2,937 | |
| crowd and booker 0.6 | 14% | 4.7 | 0.55 | 0.27 | −$26,151 ± 2,575 | +$36,774 ± 2,614 (25 of 25) |

(0.4 and 0.6 from a second run on the same seeds.)

**What it shows.**
- Below about 0.3 a discounted rematch still out-draws the next pairing, so the booker's memory costs money: the crowd's share has to be big enough that avoiding the rematch pays. At 0.5 it pays in every seed.
- With the booker remembering, a year's cash lands about $26,000 below today's (−19% of the median) whatever the share from 0.3 up: that's what variety costs over one year, the year's best pair kept apart. The share decides what a player loses by booking the rematch anyway: at 0.5 a booker who ignores it gives up another $23,000.
- No arm folds a promotion. The playtest's Normal year doubled its cash, so the economy has room; D185's balance item (several starts before tuning) still stands.

**The authored scenarios** (25 seeds each, played by the AI to their end with every rule a new game starts them with, without and with the settled rules):

| Scenario | Goals met without → with | Won without → with | Cash with − without |
|---|---|---:|---:|
| Road to December | 4★ blowoff 14 → 7 · house 24 → 22 · cash 23 → 23 | 13 → 5 | −$3,764 ± 810 |
| The First Champion | (the AI never commissions a belt) | — | −$4,709 ± 640 |
| Wrestling on Channel 6 | renewed 17 → 5 · cash 20 → 15 · house 15 → 8 | 11 → 1 | −$20,862 ± 2,309 |
| The Vacant Belt | crowned 25 → 25 · gate 0 → 0 · 500 Star Power 12 → 10 | 0 → 0 | −$717 ± 134 |

Their goals were set by harnesses run without the rule, and Road's December blowoff and Channel 6's renewal both lean on the territory's best pair. So the scenarios start without the settled rules for now; each gets them when its goals are measured again with them (backlog 59).

## Step 3: the page (after step 2)

- The booker's line when he passes over a settled pair ("They settled it in February. Nothing's changed.") and when he brings one back for a reason ("Radford took the belt from someone else since: that's a new story").
- The Courier's headline for a reopened pair names the development (the title, the turn), not "finally catches".
- Built with step 2: the bout editor's line on a settled pair (who won it clean and when, what the crowd holds back, what reopens it), and Book a Feud's limit for it.
- The authored scenarios, each once its goals are measured with the rules.

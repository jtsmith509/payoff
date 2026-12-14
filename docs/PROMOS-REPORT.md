# sim promos: the promo rules measured (D211)

Seeds 1–100; engine 0.64.0 with the promo rules. Each seed is a new sandbox year: a new game's rules (Harbor City's style, the premise, town, style-fit and settled rules, the hall, admission, finishes and feud rules), the office's draft, the booker booking every card. Each year is played under one owner policy, a wrapper over the booker's cards:

- **off**: no promo rules (today's promo, the 0.3 `[segment]` term);
- **booker**: his promos as booked (a feud's promo sells the match on its side's tone, placed after the pair's bout; at most one self push);
- **match**: every promo switched to selling the match;
- **self**: every promo switched to a self push;
- **develop**: one wrestler with no feud (the median Star Power of those, picked in week 1) gets an off-side self promo every loop week for 8 weeks, then turns. His new side's grade over the 8 weeks after the turn is read against the same seed turned cold.

`pnpm sim promos --seeds 1-100` (packages/cli/src/promos-harness.ts).

**The constants** (packages/engine/src/rel/promos.ts): a self push's exposure `PROMO_SELF_EXPOSURE` = 5 (2.5 before the sweep), a match push's `PROMO_MATCH_EXPOSURE` 0.4, the repeat fade `PROMO_REPEAT_FADE` 0.6, the tone driver `PROMO_TONE_DRIVER` = 0.3 (0.05 before) and the off-side cost `PROMO_OFFSIDE_COST` = 0.12 (0.02 before), both × Charisma/100; the show-up costs (`PROMO_SHOWUP_COOL` 0.04, `PROMO_SHOWUP_SP` 0.5), the placement lifts (`PROMO_BEFORE_LIFT` 1.05, `PROMO_AFTER_WIN` 1.5, `PROMO_AFTER_LOSS_TERM` 0.5) and the booker's self-push gap (`BOOKER_SELF_PUSH_GAP` 10) as first set.

## The year under each policy

| Policy | Season money | Feud money | Speakers' Star Power | Promos | Self pushes | Tentpoles with a 5★ match |
|---|---|---|---|---|---|---|
| off | $24,686 | $75,046 | 442.3 | 0 | 0 | 0% (0/97) |
| booker | $26,156 | $75,057 | 432.6 | 118 | 3 | 0% (0/97) |
| match | $26,021 | $74,773 | 433.0 | 118 | 0 | 0% (0/97) |
| self | $12,098 | $70,682 | 451.3 | 116 | 116 | 0% (0/94) |
| develop | $23,787 | $75,533 | 431.5 | 124 | 10 | 0% (0/98) |

Season money is the promotion's cash at the year's end less its start; feud money the big shows' gates in a week with a blowoff; the speakers' Star Power the year-end mean of everyone who gave a promo. Paired differences below are by seed, ± two standard errors.

## The targets

| Target (spec, Calibration) | Measure | Verdict |
|---|---|---|
| Neither always-match nor always-self beats the booker's mix on season money | match −$135 (±$363), self −$14,059 (±$2,142) against the booker | holds |
| Always-self wins the speaker's Star Power and loses feud money | against always-match: Star Power +18.3 (±7.1); feud money −$4,091 (±$2,335) | holds |
| An off-side build of about 6–8 weeks turns a wrestler with clearly less discount than a cold turn | the new side's grade over the 8 weeks after the turn: 26.4 against 22.7, +3.7 (±0.5), 70 runs of 8 promos each | holds |
| The booker's default promos stay close to today's | season money +$1,471 (±$1,207) against no rules, inside a tenth of one season's spread ($4,550) | holds |
| Today's calibration measures still meet | the 30-year calibration, below | see below |

**Reading it.** The dilemma is real both ways. Selling himself every week makes the speakers bigger (+18 Star Power by December) and costs the feuds (−$4,091 at the blowoff gates) and the season much more (−$14,059): the heat a feud's promos build is what fills the big shows. Selling the match every week is the booker's own mix within $135. He adds a self push only three times in 100 years: a top-two-slot wrestler with no feud is rare once the feud rules keep two programs at the top of the card. Developing a wrestler off-side for 8 weeks before his turn starts him on his new side 3.7 grade points ahead of a cold turn (16% of the cold turn's grade). The turn's discount ramp (`turnShare`) is unchanged, so the gain reaches the gate as draw on the new side.

The tentpole column reads 0% on every arm: a first year's tentpoles are not elite. The 10–25% target is the 30-year calibration's.

## The sweeps

Seeds 1–40, before the fix below (the booker's promos then came without their focus, tone and place, so `booker` and `match` read alike).

**The self push's size.** At 2.5 a self push lost the speakers Star Power against always-match (429.7 against 434.6): it gives the feud nothing, and a cooler feud's matches pay its wrestlers less Star Power than the self push gave. The fade barely moves it: a self-pusher who works the main event or semi-main clears his count most weeks.

| `PROMO_SELF_EXPOSURE` | Fade | Self: speakers' Star Power | Match: speakers' Star Power |
|---|---|---|---|
| 2.5 | 0.6 | 429.7 | 434.6 |
| 2.5 | 0.8 | 429.9 | 434.6 |
| 5 | 0.6 | 443.7 | 434.6 |
| 5 | 0.8 | 444.5 | 434.6 |
| 8 | 0.6 | 461.9 | 434.6 |

5 is the smallest step that wins, and a self push still pays 12.5 times a match push.

**The tone driver** (`PROMO_OFFSIDE_COST` kept at 0.4 of it). A match week drives its side's grade 0.06 × Charisma/100 per match.

| `PROMO_TONE_DRIVER` | Develop: new side's grade | Cold turn | Booker's season money |
|---|---|---|---|
| 0.05 | 20.6 | 20.0 | $25,953 |
| 0.15 | 22.6 | 20.7 | $25,629 |
| 0.3 | 24.7 | 21.1 | $26,120 |

At 0.05 eight promos of build were worth 0.6 of a grade point: no reason to plan a turn. At 0.3 they're worth 3.6. The booker's money doesn't move: on-side promos build a grade that is mostly at its ceiling.

## Found on the way

**The booker's promos in the week.** The first sweep showed the booker making no self pushes in 40 years, even with the gap condition removed. The week builds its own booker view, not `bookerViewOf`, and it lacked the promo rules and the self-push count. So in play his promos fell back to the old rule's defaults (match focus, his side's tone, no place): `promoPlan` never ran. Fixed with a test (`packages/engine/test/promos-tick.test.ts`, "the booker's view in the week"). The numbers above are after the fix.

## The 30-year calibration under the rules

`pnpm sim harness --seeds 1-100 --promos on --workers 3` against the same command without `--promos` (the command in `docs/CALIBRATION-REPORT.md`'s header), engine 0.64.0 with this branch's rules. The stock world's booker books every card's promos under the rules, so their focus, tone and place reach the whole world, not only the owner's promotion.

| Measure | Target | Seeds 1–100, off | on |
|---|---|---:|---:|
| Measures meeting / missing | | 21 / 2 | 20 / 3 |
| A 5★ match at an elite tentpole | 10–25% | 20.0% ✅ | 24.0% ✅ |
| ≥ 4★ share, ordinary cards | 2–5% | 2.21% ✅ | 2.46% ✅ |
| Star median, ordinary cards | 1.5–2.5★ | 2.00★ | 2.00★ |
| Trustworthy wrestlers' refusals a wrestler-decade | < 1 | 0.986 ✅ | 1.000 ❌ |
| In-ring double-crosses a territory-year | 0.10–0.20 | 0.203 ❌ | 0.212 ❌ |
| Occupancy at launch, owner pricing | 40–80% | 80.2% ❌ | 80.6% ❌ |
| Weak owners folding in years 3–15 | 20–50% | 23.1% ✅ | 25.6% ✅ |
| Base runs folded | reported | 16/100 | 16/100 |
| Territory-years | reported | 2,699 | 2,679 |

The two misses are the baseline's own. The third is the trustworthy-refusal band, which the baseline met at its edge: 3,024 refusals in 30,231 wrestler-years against 3,004 in 30,467, a difference of about 20 refusals where one standard error is about 55. Folds are unchanged. Reported, not tuned.

## The storylines under the rules (Task 5)

A new game starts under the promo rules from 0.65.0. Each storyline's harness ran `--promos off` and `--promos on` (a new game's other rules either way) on the seeds and the strategy its last retune used (docs/FEUDS-REPORT.md). A goal whose win rate moved more than a seed or two would take a `withPromos` bar (`barsOf`, packages/engine/src/play/scenario.ts). None did, so no storyline has one.

| Storyline | Seeds | Anchor | Off | On, today's bars |
|---|---|---|---:|---:|
| Road to December | 1–100 | the office, 3.25★ blowoff and a sellout | 35 | 36 |
| The First Champion | 1–40 | `main`, the defense at 3★ | 19 | 21 |
| Wrestling on Channel 6 | 1–40 | the booker, $9,500 | 9 | 10 |
| The Vacant Belt | 1–40 | `veteran` at $1.75 | 21 | 21 |
| Three Saturdays | 1–25 | `town2`, Millbrook 2,400 | 14 | 14 |
| Television Bids | 1–40 | Easy's `advice` | 34 | 33 |

The booker gives promos on the loop card only, so the big nights these goals are judged on change little. Channel 6's booker renews a little more often (35% to 43% of seeds).

**A harness fix the rules needed.** The belt harness books its veteran on top by swapping wrestlers between the booker's bouts, and left his promos anchored to bouts their speakers no longer worked. Under the rules that card is refused, so its first `--promos on` run fell back to the office's card in 129 weeks against 2, and won 24. The harnesses' card edit (`withMatches`, now one helper in packages/cli/src/card-edit.ts, with a test) clears a place that no longer holds, so the promo runs at the old default, before the first match. The row above is from the rerun.

## The promo ends (D218)

`pnpm sim promos --seeds 1-100 --policy booker,ends` (engine 0.65.0 with this branch's rules, before the 0.66.0 stamp). The `ends` arm is the `booker` arm with the promo ends on top: a promo before the night's first bout multiplies that bout's rating by `PROMO_OPENER_LIFT`; one after the main event lifts its town's next show's demand by `PROMO_CLOSER_LIFT`, spent at that show (packages/engine/src/rel/promos.ts). The booker opens the show with a feud's promo when its pair works the opener and the spot reads worth more than after the bout (`openingWorth`); a main-event feud's promo, after its bout as before, is in the closing spot.

**The yardstick** (the spec: a lift a player notices, smaller than one step of a feud's heat on the same bout). One step is a running feud's heat over a loop week it rose, a ratio of 1.088 on the heat on average: ×1.035 on a bout's rating (`HEAT_MULT_EXP` 0.41), and, on a show's main event, +2.6% on the show's demand (its appeal ^`HEAT_APPEAL_EXP` 0.69 among the show's top three, ^0.8). Each lift is read on the bouts and shows it actually lifted.

| `PROMO_OPENER_LIFT` | `PROMO_CLOSER_LIFT` | Seeds | Opener: stars a lifted bout | Step on the same bouts | Closer: crowd a lifted show | Step on the same shows' demand | Season money against `booker` |
|---|---|---|---|---|---|---|---|
| 1.04 | 0.03 | 1–40 | +0.028★ | +0.023★ (×1.035) | +1.7% (25) | +2.6% | +$5,115 (±$2,254) |
| 1.03 | 0.03 | 1–40 | +0.021★ | +0.023★ | +1.7% (25) | +2.6% | +$5,113 (±$2,254) |
| 1.02 | 0.02 | 1–40 | +0.012★ | +0.020★ | +1.1% (17) | +2.6% | +$3,598 (±$1,864) |
| **1.03** | **0.02** | 1–40 | +0.018★ | +0.020★ | +1.1% (17) | +2.6% | +$3,599 (±$1,865) |
| **1.03** | **0.02** | **1–100** | **+0.022★** | **+0.026★ (×1.035)** | **+1.1% (17)** | **+2.6%** | **+$4,056 (±$984)** |

The first sizes were the largest round ones under one step: ×1.04 on the opener passes the step (×1.035), and a 3% closer passes it on demand. The closer is a share of demand; a full house can't grow, so the crowd it brings is about half its size (+1.1% at 2%). The closer stays at 2%.

**The opener resized (the owner's ruling, 2026-12-14).** At ×1.03 the opener added +0.02★ to a lifted bout: invisible in a rating shown to the ¼★, and "+0.01★" or "+0.00★" in the editor on a weak opener. On an opener the spec's two halves can't both hold, since one step of a feud's heat there is itself only +0.02–0.03★. Told so, the owner ruled: "Make it noticeable". The plan's own target is +0.05★ or more a lifted first bout. The sweep now also reads typical openers: every night's first bout of the year, read without any lift, and what the lift would add there (`firstStars`, `firstClear` in `sim promos`). `pnpm sim promos --seeds 1-40 --policy ends --closer 0.02 --opener X`:

| `PROMO_OPENER_LIFT` | Typical openers (10,400 first bouts): mean added | Of them, +0.05★ or more | The booker's lifted first bouts: mean added | Of them, +0.05★ or more | Step on those bouts |
|---|---|---|---|---|---|
| 1.05 | +0.042★ | 30% | +0.030★ | 14% | +0.020★ |
| 1.06 | +0.050★ | 49% | +0.036★ | 19% | +0.020★ |
| 1.07 | +0.059★ | 62% | +0.042★ | 31% | +0.020★ |
| **1.08** | **+0.067★** | **72%** | **+0.048★** | **46%** | **+0.020★** |
| 1.10 | +0.084★ | 84% | +0.060★ | 61% | +0.020★ |

The median first bout reads about 1.5★: at ×1.06, a lift that adds +0.050★ at 1.5★, 49% of first bouts clear +0.05★. ×1.06 only just reaches +0.05★ on the median opener, and ×1.07 clears it on fewer than two in three. ×1.08 is the smallest round size that clears it reliably: +0.067★ on the median opener and on average, nearly three openers in four, and about +0.05★ on the booker's own (weaker) lifted openers. It is more than one step of a feud's heat on an opener (×1.035), which is the half of the spec that gave way. Seeds 1–100 at ×1.08 and 2% (`pnpm sim promos --seeds 1-100 --policy booker,ends`): typical openers +0.070★ (77% of 25,965 clear +0.05★); the booker's 358 lifted first bouts +0.060★ (56% clear); one step on those bouts +0.026★.

**The year under the ends** (seeds 1–100, ×1.08 and 2%, against `booker` paired by seed): 0.8 promos a year opened the show and 44.2 closed it; 3.6 first bouts a year were lifted and 211 shows spent a closer's lift. Season money $30,220 against $26,156 (+$4,064 ±$984), feud money $76,779 against $75,057 (+$1,722 ±$1,453). At ×1.03 these were 0.7 opened, 3.5 lifted, +$4,056 and +$1,721: the bigger opener barely changes how often the booker opens the show, or what he earns.

**Reading it.** The closer is the one that pays: the booker's feuds are at the top of the card, so most weeks his main event's feud promo closes the show and every loop town's next show draws a little more. Seventeen more a show over 211 shows is about 3,600 tickets, which is the season's +$4,056: the season money moves by about a sixth, and every storyline was rerun for it (below). The opener is rare for the booker (his feuds seldom work the opener). At ×1.08 it is the owner's to use, and he can see it: +0.07★ on a typical first bout, more than a feud's heat step there. Neither lift reaches the tentpole: the booker gives no promos on a big card, and the Classic's 5★ column reads 0% on both arms (a first year's tentpoles are not elite).

### The storylines under the ends (D218)

A new game takes the promo ends from 0.66.0. Each storyline's harness ran `--promo-ends off` and `--promo-ends on` (a new game's other rules either way, the promo rules included) on the seeds and anchors of the table above. A goal whose win rate moved more than 2 points takes a `withPromoEnds` bar (`barsOf`, packages/engine/src/play/scenario.ts) back to its old rate, where a bar can reach it.

| Storyline | Seeds | Anchor | Off | On, 0.65.0's bars | On, retuned |
|---|---|---|---:|---:|---:|
| Road to December | 1–100 | the office, 3.25★ blowoff and a sellout | 36 | 36 | — |
| The First Champion | 1–40 | `main`, the defense at 3★ | 21 | 22 | 22 (kept) |
| The First Champion | 1–100 | `main`, the defense at 3★ | 37 | 39 | 39 (kept) |
| Wrestling on Channel 6 | 1–40 | the booker, $9,500 | 10 | 10 | — |
| The Vacant Belt | 1–40 | `veteran` at $1.75 | 21 | 21 | — |
| Three Saturdays | 1–25 | `town2`, Millbrook 2,400 | 14 | 14 | — |
| Television Bids | 1–40 | Easy's `advice` | 33 | 34 | 33 (money $26,500) |

- **Television Bids** moved one seed (seed 21: the closer's crowds took the office's net from $25,486 to $26,338, over the $26,000 money bar). `withPromoEnds: { money: $26,500 }` puts `advice` back at 33 of 40 (82.5%); the pass bar's first test still holds (82.5% against late-slot 75.0%).
- **The First Champion** moved one seed on 1–40 (seed 18: the title match rated 3★ either way; the closer's crowds put the run's cash above the takeover's) and two on 1–100 (37 to 39, exactly 2 points). Its only star bar can't bring it back: at 3.25★ `main` wins 16 of 40 against today's 22, further from the old 21 than 3★ is. The bar stays at 3★.
- Neither lift reaches the goals' big nights: the booker gives no promos on a big card, so the moves come from the loop's crowds, through cash.
- **Rerun at ×1.08** (the opener resized, above), every storyline `--promo-ends on` on the same seeds with today's bars: every goal's win count is unchanged. Road 36, First Champion 22 of 40 and 39 of 100, Channel 6's booker 10 of 40 (all three at $9,500; its bars table reads the same to the seed), Vacant Belt 21, Three Saturdays 14, and Television Bids' `advice` 33 of 40 (82.5%) at $26,500. Only a few dollars move (the booker opens a show slightly more often), so no goal moves past 2 points from its pre-ends rate, and nothing is retuned.

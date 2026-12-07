# Saturday's own price (engine 0.54.0)

From the 0.53.0 review (I288, backlog 67): "Keep hall rent. Fix how the game reports the risk, then split Saturday admission from road admission." The first half shipped as I288. This plan is the second half, with the two engine fixes Codex tied to it: Port Adair's demand answering to price, and the AI owner comparing the same towns when it judges a price change.

## Why

- One ticket price covers the week. A Saturday priced for Harbor City's 4,000 seats prices the road's small halls out (backlog 60: Lone Pine 189 of 600 at $2). Under the hall rules the small halls already lose money on the night at any rent (docs/RENT-REPORT.md, I288), and raising the week's price to make Saturday pay makes that worse.
- The written scenarios lean on the one price: Channel 6 judges September's gross ($7,000), Three Saturdays prices his three dates through the week's price (so the road pays for a raised Saturday), and the Television Bids judges the Classic against a full house at the letters' price.
- Port Adair draws on what its viewers know and nothing else (`marketHouse`, `sim/bids.ts`): 2,129 at $1.75 and at $2.75. Its price is a free lever.
- The AI owner's hill-climb (`nextPrice`, `ai/owner.ts`) compares contribution per loop show across two runs of weeks. A big-show week's loop skips Saturday's town, so the two runs can hold different towns, and a run's mix of towns moves the result as much as the price does.

## What it is

1. **The rule.** `World.admission?: { version: 1 }` (the admission rules; "the Saturday rules" in the designer's answers), carried like the hall rules: a New Game starts under them; a save without them keeps one price. Every path checks the version (`rulesProblem`, I288).
2. **The price.** `Promotion.saturdayPrice?: Cents`. Absent, Saturday charges the road's price; it stays absent until the owner sets one. The owner's decisions take `saturdayPrice?: Cents | null` (null: follow the road again). It's priced on the same $0.25 steps with the same floor.
3. **Which nights.** Every Saturday show: the monthly big show, the Classic, an added Saturday (Three Saturdays) and Port Adair's Saturday. The loop, Monday to Friday, keeps the road's price.
4. **Settlement and records.** A show already records the price it charged (`ShowRecord.price`, `night_settled`), so the books, the night's result (I288), the rent's break-even line and replay read the price each night actually charged. `price_change` gains which price moved.
5. **The forecast.** `priceForecast` stays the road's (loop shows only). A Saturday forecast reads the last big shows in that town, the same way, at the Saturday price. The page's Saturday ceiling and target ladder (I259, I274) move beside the Saturday price.
6. **The hand-off and Play ahead.** The office proposes both prices; Delegate and Play ahead submit them as proposed.
7. **Port Adair.** Its viewers' interest sets demand at the reference price ($1.50), price moves it by the same curve as every other town (`exp(−λ(p/1.50 − 1))`), then the hall caps it. At $1.50 it draws what it draws today.
8. **The AI owner.** The road price climbs on contribution per show in the towns that played at both prices (each town against itself, then averaged). The Saturday price moves on the last two big shows in the town this Saturday plays: a step up after two sellouts, a step down under 85% full, otherwise held; repriced in the big show's week. A town without two Saturdays on the books goes at the road's price. *(Built town-aware: read across towns, the rule carried Harbor City's raises to Millbrook and Three Saturdays' town ending fell from 52% to 0%.)*
9. **The hall defaults.** `HALL_PER_SEAT`, `HALL_GATE_SHARE` and `HALL_OPENING_CASH` become a versioned table in the engine (`HALL_RATES[1]`), named by `World.halls.version`, and `pnpm check` runs a short `sim rent` check against RENT-REPORT's bands. They stay out of `constants.json`: any change there changes every save's rules hash (`constantsHash`), and Continue then refuses every save as "made with different rules".

## What it changes

- **Written scenarios:** Channel 6 (September's gross at a Saturday price), Three Saturdays (his dates at the Saturday price; the road no longer pays for them), Television Bids (Port Adair and the Classic's floor) and Road to December (the Classic). Each harness reruns under the Saturday rules, and each bar is set back to its old win rate, as I276 and I285 did.
- **A year from scratch:** `sim rent` reruns; the AI owner's two prices change the year's cash and folds.
- **The stock calibration:** the same-town comparison changes the AI owner in every world, the stock one too, unless it's gated on the Saturday rules. Gated, the calibration report doesn't move.

## Steps

1. Engine: the rule, the two prices, settlement, Port Adair, the AI owner's two climbs, the hall table; tests (a save without the rules plays as before; the price each night charged; Port Adair at three prices; the same-town comparison on a week with a big show).
2. Harnesses: `sim rent`, each scenario's `--admission on|off`, bars retuned; reports.
3. Page: the Saturday price on the Office, the forecast and ceiling beside it, the week's report and the Show File; Easy and Hard as for the road price.
4. Acceptance: a browser check that sets a Saturday price, sees the road keep its own, and replays it.

## The designer's answers (D199, 2026-12-06)

1. **The AI owner's same-town comparison:** only under the Saturday rules. The stock calibration and every older save play as before.
2. **Which nights:** one Saturday price for every Saturday show, the Classic included.
3. **The written scenarios:** each one's bars are retuned to its old win rate under the new rules.
4. **The hall defaults:** a versioned table in the engine (`HALL_RATES[1]`), not `constants.json`; saves load as they are.

## Built (I289, engine 0.54.0)

- **Engine:** `World.admission`, `Promotion.saturdayPrice`, `nightPrice` on every night, Port Adair at the reference price then moved by price, `nextRoadPrice` and `nextSaturdayPrice` under the rules only, `HALL_RATES[1]`. A world without the rules hashes and plays as before.
- **Bars** (`barsOf`'s `withAdmission`, each against the hall rules' runs): Channel 6's September gross $9,000 (was $7,000), Three Saturdays' Millbrook house 2,000 (was 2,200), the Television Bids' new market 1,300 (was 1,800). First Champion, the Vacant Belt and Road to December hold.
- **Page:** the Office's Saturday price beside the road's ("Same as the road" until set), Saturday's line, the ceiling and the target's prices beside it, the commit line, the bill; saves check the price and the rules (`rulesProblem`).
- **Acceptance:** browser check 135.

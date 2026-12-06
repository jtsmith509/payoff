# Hall rent: money that the player feels (plan, D198)

**Status (2026-12-06): steps 1 and 2 built (I284); the designer chose $50,000 to open a year from scratch at $0.27 a seat, every New Game takes the rules and the written scenarios' goals are retuned (I285, engine 0.53.0); the page and its acceptance check are built (I286). Built.**

**The idea.** Money is too easy. Every New Game starts with $100,000, and the costs that don't depend on the card are small: $500 a week of office overhead, and $250 of rent a show whatever the hall. A thin house costs almost nothing, so a bad price or a weak card barely shows in the books. The hall should cost what a hall costs: a big room is expensive to open, and a thin house in it loses money on the night.

**Ready when:**
- a year from scratch played by the booker (his draft, his prices, his cards) ends near its starting cash;
- a thin house in a big hall loses money on the night, and the gate tally says so;
- the player can see, at the price, how many people each town needs to cover its hall;
- every authored scenario's goals are won about as often as before.

## The designer's answers (2026-12-06)

1. **The squeeze is fixed costs**, not starting cash or debt: it lasts all year.
2. **Hall rent carries it.** The rent per show is set by the hall's size.
3. **Every game.** The rent is the game's economy at every level; Easy, Normal and Hard still change only what the player is shown. Each authored scenario's goals are retuned to their old win rates, as the move rules were (I276).
4. **About even.** The booker's year from scratch ends near its starting cash, so the player's calls decide profit or loss.
5. **Shown in both places.** Each town's break-even house beside the ticket price, the rent on the gate tally, and a territory sketch (towns, seats, rent) in the promotion file for reference.
6. **No new player levers yet.** The price and the card stay the levers; a smaller hall or a skipped night waits until rent has been played.

## What's in the game today

- **Rent** (`econ/settlement.ts`, spec §5.6): `RENT_PER_SHOW` ($250) plus `RENT_GATE_SHARE` (10%) of the gate, the same in every town.
- **Other costs:** overhead $500 a week, production $100 a show, travel $15 a crew member a show (the last two before their dials and the owner's Financial Mgmt), and payroll (personal deals, D175): about $1,140 a week for a drafted roster of 14.
- **Halls** (`gen/towns.ts`): Harbor City 4,000 seats, Millbrook 2,500, Fairview 1,800, Cedar Falls 1,200, Lone Pine 600. Scenarios can add a sixth town (Port Adair, 3,000, D197).
- **The price forecast** (`ai/price-forecast.ts`) nets the rent out of each price's gate, so the office's and booker's prices respond to whatever rent is.
- **Versioned rules:** the pay rules (`World.economy`, D156) and the style and move rules are versions on the world, absent in older worlds so their hashes and replays hold.

## The steps

1. **The engine.** A hall-rules version on the world (`World.halls: { version: 1 }`), set on every New Game and absent in older saves. Under it a show's rent is `perSeat × the hall's seats + gateShare × gate` (`econ/halls.ts`: $0.27 a seat and no share of the gate, from `sim rent` over 100 seeds); without it, today's flat rent. The price forecast uses the same rent. Tests for both versions; old saves replay unchanged.
2. **The harness** (`sim rent`). The booker's year from scratch over 50 seeds: closing cash against the start, the lowest cash, folds, and each town's average night net. The rate is set so the median closing cash is within 5% of the start. Then every authored scenario's goals, old rent against new, over the seeds its own harness uses; goals that move are retuned to their old win rates.
3. **The page.** Beside the price, each town's break-even house at that price ("Millbrook needs 420 to cover its hall"); the rent on the gate tally; the territory sketch in the promotion file.
4. **Acceptance.** A browser check: a thin house in Harbor City loses money on the night and the tally says so; the break-even line moves with the price; an old save keeps its old rent.

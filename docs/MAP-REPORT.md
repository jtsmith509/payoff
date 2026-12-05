# sim map: how large a change decides the booker's card (D182, the interaction map)

Seeds 1–25 (25); engine 0.45.0. The measured half of docs/INTERACTIONS.md.

`pnpm sim map --seeds 1-25` (packages/cli/src/map-harness.ts). Every week the booker books again on a copy of his view with one thing changed, from the same random draws, so any difference is the change's. A size is a share of that week's spread across the roster (one standard deviation; for a pair's heat, across the pairs with a program running). *Lowered* is for each wrestler in the headline card's main event (or its pair); *raised* is for the best-known wrestler not in it (or the hottest other pair). Under the rules a New Game starts with.

- **Main event:** a different pairing headlines the headline card (often the same bouts in a different order: the booker ranks them).
- **Its details:** the same pairing headlines, with a different winner, finish or length.
- **Any bout:** the week's cards hold a different set of pairings.

## When it decides the main event

The smallest change that gives the headline card a different main event in at least half the weeks (either way: a main eventer lowered, or someone else raised), and the most it does at twice the spread.

| Change | Road to December | The stock world |
|---|---|---|
| His estimated Physicality | not by 2× (at most 15%) | not by 2× (at most 19%) |
| His estimated Storytelling (Talk) | not by 2× (at most 37%) | not by 2× (at most 27%) |
| His estimated Persona (Look) | not by 2× (at most 18%) | not by 2× (at most 17%) |
| His estimated Face skill | not by 2× (at most 16%) | not by 2× (at most 16%) |
| His estimated Heel skill | not by 2× (at most 14%) | not by 2× (at most 17%) |
| Star Power | not by 2× (at most 0%) | not by 2× (at most 0%) |
| Do Business | not by 2× (at most 0%) | not by 2× (at most 0%) |
| Career matches | not by 2× (at most 0%) | not by 2× (at most 0%) |
| The pair's heat exponent | 1× its spread | 1× its spread |
| The pair's heat Base (his estimate) | 1× its spread | 1× its spread |
| A turn | a main eventer: 31%; another: 0% | a main eventer: 36%; another: 0% |

## Road to December (the takeover to the Classic)

| Change | Who | Size | Weeks | Main event | Its details | Any bout |
|---|---|---:|---:|---:|---:|---:|
| His estimated Physicality | a main eventer, lowered | 0.25× | 600 | 3% | 4% | 0% |
| His estimated Physicality | a main eventer, lowered | 0.5× | 600 | 4% | 7% | 0% |
| His estimated Physicality | a main eventer, lowered | 1× | 600 | 8% | 11% | 0% |
| His estimated Physicality | a main eventer, lowered | 2× | 600 | 15% | 26% | 0% |
| His estimated Physicality | the best-known other, raised | 0.25× | 300 | 1% | 0% | 0% |
| His estimated Physicality | the best-known other, raised | 0.5× | 300 | 2% | 0% | 0% |
| His estimated Physicality | the best-known other, raised | 1× | 300 | 3% | 0% | 1% |
| His estimated Physicality | the best-known other, raised | 2× | 300 | 5% | 0% | 2% |
| His estimated Storytelling (Talk) | a main eventer, lowered | 0.25× | 600 | 5% | 25% | 0% |
| His estimated Storytelling (Talk) | a main eventer, lowered | 0.5× | 600 | 9% | 54% | 0% |
| His estimated Storytelling (Talk) | a main eventer, lowered | 1× | 600 | 16% | 77% | 0% |
| His estimated Storytelling (Talk) | a main eventer, lowered | 2× | 600 | 37% | 60% | 1% |
| His estimated Storytelling (Talk) | the best-known other, raised | 0.25× | 300 | 1% | 0% | 1% |
| His estimated Storytelling (Talk) | the best-known other, raised | 0.5× | 300 | 3% | 0% | 1% |
| His estimated Storytelling (Talk) | the best-known other, raised | 1× | 300 | 5% | 0% | 3% |
| His estimated Storytelling (Talk) | the best-known other, raised | 2× | 300 | 8% | 0% | 5% |
| His estimated Persona (Look) | a main eventer, lowered | 0.25× | 600 | 2% | 3% | 0% |
| His estimated Persona (Look) | a main eventer, lowered | 0.5× | 600 | 5% | 7% | 0% |
| His estimated Persona (Look) | a main eventer, lowered | 1× | 600 | 11% | 10% | 0% |
| His estimated Persona (Look) | a main eventer, lowered | 2× | 600 | 18% | 13% | 0% |
| His estimated Persona (Look) | the best-known other, raised | 0.25× | 300 | 1% | 0% | 0% |
| His estimated Persona (Look) | the best-known other, raised | 0.5× | 300 | 2% | 0% | 1% |
| His estimated Persona (Look) | the best-known other, raised | 1× | 300 | 3% | 0% | 1% |
| His estimated Persona (Look) | the best-known other, raised | 2× | 300 | 4% | 0% | 3% |
| His estimated Face skill | a main eventer, lowered | 0.25× | 600 | 2% | 0% | 0% |
| His estimated Face skill | a main eventer, lowered | 0.5× | 600 | 3% | 0% | 0% |
| His estimated Face skill | a main eventer, lowered | 1× | 600 | 7% | 0% | 0% |
| His estimated Face skill | a main eventer, lowered | 2× | 600 | 16% | 0% | 0% |
| His estimated Face skill | the best-known other, raised | 0.25× | 300 | 0% | 0% | 0% |
| His estimated Face skill | the best-known other, raised | 0.5× | 300 | 1% | 0% | 1% |
| His estimated Face skill | the best-known other, raised | 1× | 300 | 1% | 0% | 1% |
| His estimated Face skill | the best-known other, raised | 2× | 300 | 3% | 0% | 2% |
| His estimated Heel skill | a main eventer, lowered | 0.25× | 600 | 2% | 0% | 0% |
| His estimated Heel skill | a main eventer, lowered | 0.5× | 600 | 4% | 0% | 0% |
| His estimated Heel skill | a main eventer, lowered | 1× | 600 | 7% | 0% | 0% |
| His estimated Heel skill | a main eventer, lowered | 2× | 600 | 14% | 0% | 0% |
| His estimated Heel skill | the best-known other, raised | 0.25× | 300 | 1% | 0% | 0% |
| His estimated Heel skill | the best-known other, raised | 0.5× | 300 | 1% | 0% | 0% |
| His estimated Heel skill | the best-known other, raised | 1× | 300 | 3% | 0% | 0% |
| His estimated Heel skill | the best-known other, raised | 2× | 300 | 3% | 0% | 1% |
| Star Power | a main eventer, lowered | 0.25× | 600 | 0% | 0% | 0% |
| Star Power | a main eventer, lowered | 0.5× | 600 | 0% | 0% | 0% |
| Star Power | a main eventer, lowered | 1× | 600 | 0% | 0% | 0% |
| Star Power | a main eventer, lowered | 2× | 600 | 0% | 1% | 0% |
| Star Power | the best-known other, raised | 0.25× | 300 | 0% | 0% | 0% |
| Star Power | the best-known other, raised | 0.5× | 300 | 0% | 0% | 0% |
| Star Power | the best-known other, raised | 1× | 300 | 0% | 0% | 0% |
| Star Power | the best-known other, raised | 2× | 300 | 0% | 0% | 0% |
| Do Business | a main eventer, lowered | 0.25× | 600 | 0% | 0% | 0% |
| Do Business | a main eventer, lowered | 0.5× | 600 | 0% | 0% | 0% |
| Do Business | a main eventer, lowered | 1× | 600 | 0% | 1% | 0% |
| Do Business | a main eventer, lowered | 2× | 600 | 0% | 2% | 0% |
| Do Business | the best-known other, raised | 0.25× | 300 | 0% | 0% | 0% |
| Do Business | the best-known other, raised | 0.5× | 300 | 0% | 0% | 0% |
| Do Business | the best-known other, raised | 1× | 300 | 0% | 0% | 0% |
| Do Business | the best-known other, raised | 2× | 300 | 0% | 0% | 0% |
| Career matches | a main eventer, lowered | 0.25× | 600 | 0% | 0% | 0% |
| Career matches | a main eventer, lowered | 0.5× | 600 | 0% | 0% | 0% |
| Career matches | a main eventer, lowered | 1× | 600 | 0% | 0% | 0% |
| Career matches | a main eventer, lowered | 2× | 600 | 0% | 0% | 0% |
| Career matches | the best-known other, raised | 0.25× | 300 | 0% | 0% | 0% |
| Career matches | the best-known other, raised | 0.5× | 300 | 0% | 0% | 0% |
| Career matches | the best-known other, raised | 1× | 300 | 0% | 0% | 0% |
| Career matches | the best-known other, raised | 2× | 300 | 0% | 0% | 0% |
| The pair's heat exponent | the main event's pair, lowered | 0.25× | 300 | 17% | 1% | 0% |
| The pair's heat exponent | the main event's pair, lowered | 0.5× | 300 | 28% | 1% | 2% |
| The pair's heat exponent | the main event's pair, lowered | 1× | 300 | 56% | 1% | 6% |
| The pair's heat exponent | the main event's pair, lowered | 2× | 300 | 82% | 0% | 22% |
| The pair's heat exponent | the hottest other pair, raised | 0.25× | 300 | 9% | 0% | 0% |
| The pair's heat exponent | the hottest other pair, raised | 0.5× | 300 | 14% | 0% | 0% |
| The pair's heat exponent | the hottest other pair, raised | 1× | 300 | 34% | 0% | 1% |
| The pair's heat exponent | the hottest other pair, raised | 2× | 300 | 61% | 0% | 1% |
| The pair's heat Base (his estimate) | the main event's pair, lowered | 0.25× | 300 | 14% | 1% | 1% |
| The pair's heat Base (his estimate) | the main event's pair, lowered | 0.5× | 300 | 29% | 1% | 3% |
| The pair's heat Base (his estimate) | the main event's pair, lowered | 1× | 300 | 54% | 1% | 6% |
| The pair's heat Base (his estimate) | the main event's pair, lowered | 2× | 300 | 82% | 0% | 17% |
| The pair's heat Base (his estimate) | the hottest other pair, raised | 0.25× | 300 | 8% | 0% | 0% |
| The pair's heat Base (his estimate) | the hottest other pair, raised | 0.5× | 300 | 18% | 0% | 0% |
| The pair's heat Base (his estimate) | the hottest other pair, raised | 1× | 300 | 36% | 0% | 0% |
| The pair's heat Base (his estimate) | the hottest other pair, raised | 2× | 300 | 67% | 0% | 1% |
| A turn | a main eventer, turned | — | 600 | 31% | 0% | 1% |
| A turn | the best-known other, turned | — | 300 | 0% | 0% | 49% |

## The stock world, one year

| Change | Who | Size | Weeks | Main event | Its details | Any bout |
|---|---|---:|---:|---:|---:|---:|
| His estimated Physicality | a main eventer, lowered | 0.25× | 2600 | 2% | 3% | 0% |
| His estimated Physicality | a main eventer, lowered | 0.5× | 2600 | 4% | 7% | 0% |
| His estimated Physicality | a main eventer, lowered | 1× | 2600 | 9% | 11% | 0% |
| His estimated Physicality | a main eventer, lowered | 2× | 2600 | 19% | 26% | 1% |
| His estimated Physicality | the best-known other, raised | 0.25× | 1300 | 1% | 0% | 1% |
| His estimated Physicality | the best-known other, raised | 0.5× | 1300 | 2% | 0% | 2% |
| His estimated Physicality | the best-known other, raised | 1× | 1300 | 4% | 0% | 3% |
| His estimated Physicality | the best-known other, raised | 2× | 1300 | 6% | 0% | 5% |
| His estimated Storytelling (Talk) | a main eventer, lowered | 0.25× | 2600 | 3% | 20% | 0% |
| His estimated Storytelling (Talk) | a main eventer, lowered | 0.5× | 2600 | 6% | 44% | 0% |
| His estimated Storytelling (Talk) | a main eventer, lowered | 1× | 2600 | 14% | 71% | 1% |
| His estimated Storytelling (Talk) | a main eventer, lowered | 2× | 2600 | 27% | 69% | 1% |
| His estimated Storytelling (Talk) | the best-known other, raised | 0.25× | 1300 | 1% | 0% | 1% |
| His estimated Storytelling (Talk) | the best-known other, raised | 0.5× | 1300 | 2% | 0% | 2% |
| His estimated Storytelling (Talk) | the best-known other, raised | 1× | 1300 | 5% | 0% | 4% |
| His estimated Storytelling (Talk) | the best-known other, raised | 2× | 1300 | 9% | 0% | 6% |
| His estimated Persona (Look) | a main eventer, lowered | 0.25× | 2600 | 2% | 4% | 0% |
| His estimated Persona (Look) | a main eventer, lowered | 0.5× | 2600 | 4% | 8% | 0% |
| His estimated Persona (Look) | a main eventer, lowered | 1× | 2600 | 9% | 14% | 0% |
| His estimated Persona (Look) | a main eventer, lowered | 2× | 2600 | 17% | 18% | 1% |
| His estimated Persona (Look) | the best-known other, raised | 0.25× | 1300 | 1% | 0% | 1% |
| His estimated Persona (Look) | the best-known other, raised | 0.5× | 1300 | 2% | 0% | 1% |
| His estimated Persona (Look) | the best-known other, raised | 1× | 1300 | 3% | 0% | 3% |
| His estimated Persona (Look) | the best-known other, raised | 2× | 1300 | 6% | 0% | 4% |
| His estimated Face skill | a main eventer, lowered | 0.25× | 2600 | 2% | 0% | 0% |
| His estimated Face skill | a main eventer, lowered | 0.5× | 2600 | 3% | 0% | 0% |
| His estimated Face skill | a main eventer, lowered | 1× | 2600 | 7% | 0% | 0% |
| His estimated Face skill | a main eventer, lowered | 2× | 2600 | 16% | 0% | 1% |
| His estimated Face skill | the best-known other, raised | 0.25× | 1300 | 1% | 0% | 0% |
| His estimated Face skill | the best-known other, raised | 0.5× | 1300 | 1% | 0% | 1% |
| His estimated Face skill | the best-known other, raised | 1× | 1300 | 2% | 0% | 2% |
| His estimated Face skill | the best-known other, raised | 2× | 1300 | 4% | 0% | 3% |
| His estimated Heel skill | a main eventer, lowered | 0.25× | 2600 | 2% | 0% | 0% |
| His estimated Heel skill | a main eventer, lowered | 0.5× | 2600 | 3% | 0% | 0% |
| His estimated Heel skill | a main eventer, lowered | 1× | 2600 | 8% | 0% | 0% |
| His estimated Heel skill | a main eventer, lowered | 2× | 2600 | 17% | 0% | 1% |
| His estimated Heel skill | the best-known other, raised | 0.25× | 1300 | 1% | 0% | 1% |
| His estimated Heel skill | the best-known other, raised | 0.5× | 1300 | 1% | 0% | 1% |
| His estimated Heel skill | the best-known other, raised | 1× | 1300 | 3% | 0% | 2% |
| His estimated Heel skill | the best-known other, raised | 2× | 1300 | 5% | 0% | 3% |
| Star Power | a main eventer, lowered | 0.25× | 2600 | 0% | 0% | 0% |
| Star Power | a main eventer, lowered | 0.5× | 2600 | 0% | 0% | 0% |
| Star Power | a main eventer, lowered | 1× | 2600 | 0% | 1% | 0% |
| Star Power | a main eventer, lowered | 2× | 2600 | 0% | 1% | 0% |
| Star Power | the best-known other, raised | 0.25× | 1300 | 0% | 0% | 0% |
| Star Power | the best-known other, raised | 0.5× | 1300 | 0% | 0% | 0% |
| Star Power | the best-known other, raised | 1× | 1300 | 0% | 0% | 0% |
| Star Power | the best-known other, raised | 2× | 1300 | 0% | 0% | 0% |
| Do Business | a main eventer, lowered | 0.25× | 2600 | 0% | 0% | 0% |
| Do Business | a main eventer, lowered | 0.5× | 2600 | 0% | 0% | 0% |
| Do Business | a main eventer, lowered | 1× | 2600 | 0% | 0% | 0% |
| Do Business | a main eventer, lowered | 2× | 2600 | 0% | 1% | 0% |
| Do Business | the best-known other, raised | 0.25× | 1300 | 0% | 0% | 0% |
| Do Business | the best-known other, raised | 0.5× | 1300 | 0% | 0% | 0% |
| Do Business | the best-known other, raised | 1× | 1300 | 0% | 0% | 0% |
| Do Business | the best-known other, raised | 2× | 1300 | 0% | 0% | 0% |
| Career matches | a main eventer, lowered | 0.25× | 2600 | 0% | 0% | 0% |
| Career matches | a main eventer, lowered | 0.5× | 2600 | 0% | 0% | 0% |
| Career matches | a main eventer, lowered | 1× | 2600 | 0% | 0% | 0% |
| Career matches | a main eventer, lowered | 2× | 2600 | 0% | 0% | 0% |
| Career matches | the best-known other, raised | 0.25× | 1300 | 0% | 0% | 0% |
| Career matches | the best-known other, raised | 0.5× | 1300 | 0% | 0% | 0% |
| Career matches | the best-known other, raised | 1× | 1300 | 0% | 0% | 0% |
| Career matches | the best-known other, raised | 2× | 1300 | 0% | 0% | 0% |
| The pair's heat exponent | the main event's pair, lowered | 0.25× | 1275 | 15% | 0% | 0% |
| The pair's heat exponent | the main event's pair, lowered | 0.5× | 1275 | 29% | 0% | 1% |
| The pair's heat exponent | the main event's pair, lowered | 1× | 1275 | 52% | 0% | 3% |
| The pair's heat exponent | the main event's pair, lowered | 2× | 1275 | 76% | 0% | 11% |
| The pair's heat exponent | the hottest other pair, raised | 0.25× | 1275 | 11% | 0% | 0% |
| The pair's heat exponent | the hottest other pair, raised | 0.5× | 1275 | 20% | 0% | 0% |
| The pair's heat exponent | the hottest other pair, raised | 1× | 1275 | 38% | 0% | 1% |
| The pair's heat exponent | the hottest other pair, raised | 2× | 1275 | 60% | 0% | 1% |
| The pair's heat Base (his estimate) | the main event's pair, lowered | 0.25× | 1275 | 15% | 0% | 0% |
| The pair's heat Base (his estimate) | the main event's pair, lowered | 0.5× | 1275 | 30% | 0% | 1% |
| The pair's heat Base (his estimate) | the main event's pair, lowered | 1× | 1275 | 54% | 0% | 2% |
| The pair's heat Base (his estimate) | the main event's pair, lowered | 2× | 1275 | 82% | 0% | 11% |
| The pair's heat Base (his estimate) | the hottest other pair, raised | 0.25× | 1275 | 11% | 0% | 0% |
| The pair's heat Base (his estimate) | the hottest other pair, raised | 0.5× | 1275 | 22% | 0% | 0% |
| The pair's heat Base (his estimate) | the hottest other pair, raised | 1× | 1275 | 42% | 0% | 1% |
| The pair's heat Base (his estimate) | the hottest other pair, raised | 2× | 1275 | 66% | 0% | 1% |
| A turn | a main eventer, turned | — | 2600 | 36% | 0% | 3% |
| A turn | the best-known other, turned | — | 1300 | 0% | 0% | 43% |

The variables: `w.estimates` (The booker's estimates of his grades), `w.starPower` (Star Power), `w.doBusiness` (Do Business), `w.careerMatches` (Career matches), `p.exponent` (Heat exponent), `p.heatBase` (Heat Base), `w.alignment` (Face or heel).

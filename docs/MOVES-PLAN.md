# Signature moves: the one move a crowd learns to look for (plan, D196)

**Parked (2026-12-10, D203, I302, engine 0.60.0):** new games play without the move rules; each wrestler's file names his move as information only. How to bring them back: Parking lot entry 64 (`docs/BACKLOG.md`).

**Status (2026-12-06): steps 1 (the engine, I271, engine 0.49.0), 2 (`sim moves`, I272, docs/MOVES-REPORT.md), 3 (the page, I273; the rules on in new sandbox runs), 4 (the paper, I274) and 5 (acceptance, I275, browser check 131) built: the plan is done. Since I276 (engine 0.50.0) every authored scenario starts a new game under the rules too, with Road's and the First Champion's bars raised to their old win rates.** The designer proposed it after Three Saturdays' page. This plan sets the model, the first release and the steps.

**The idea.** Every wrestler has one move the crowd learns to look for. Veterans arrive with a hold or a throw they're known for. With a prospect, part of the fun is finding the move that gets people out of their seats, and then deciding when to let it win a big match.

**Period basis.** A 1950 *Medford Mail Tribune* report describes Frank Stojack's "famed airplane spin" and records falls won with a piledriver, a Boston crab, and a body slam and press ([Medford Mail Tribune, 31 March 1950](https://oregonnews.uoregon.edu/lccn/sn97071090/1950-03-31/ed-1/seq-8/ocr/)). In 1952 the AP reported that Verne Gagne took the only fall against Pat O'Connor with a flying head scissors ([Milwaukee Journal, 1952](https://classicwrestlingarticles.wordpress.com/2013/08/16/gagne-wins-a-fall-and-beats-oconnor/)). Both are models for how Payoff writes its results: who won, and with what.

**Ready when:** a player books a feud's blowoff so that a prospect wins with the move he spent the spring teaching the towns, and the Courier and the next picture card say so.

## How it could play (the designer's examples)

| Wrestler | Signature | What it gives the booker |
|---|---|---|
| Captain Cliff Calder | Airplane spin | A prospect with an A for Look and an F for Talk gets something the crowd recognizes without a long interview. Try it on the loop and see where it catches on. |
| Otto Rourke | Boston crab | A technical veteran threatens the hold early, a rival escapes it, and he finally wins with it when the feud is ready to end. |
| "Flash" Earl Radford | Dropkick | A recognizable comeback that gets a reaction even in a bout he's booked to lose. |
| The Phantom Terror | Piledriver | A finish worth protecting. The first man to survive it in a major match gives you a story for the return. |

## The model

- **One move per wrestler,** from a period list, each with a kind (hold, throw, strike or high-flying) that fits some ring styles (D182 release 3) better than others.
- **Two numbers the engine keeps, which grow at different rates:**
  - *Reliability:* how surely he hits it. Grows with dates where he tries it, faster with a reliable opponent and in a bout long enough to set it up; a short bout or a green opponent can spoil it.
  - *Recognition, town by town:* how well each crowd knows it. Grows only where he's seen to hit it. A move can be reliable in the ring and mean little to a town seeing it for the first time.
- **What it does:** in a town that knows it, hitting the move lifts that bout's crowd reaction and the heat it leaves; winning with it in a blowoff lifts the payoff. The size scales with reliability, recognition and the opponent. It is never a flat star bonus. A miss costs a little.
- **What it doesn't do (first release):** no new field on every row of the card, no move-by-move match simulation, no second signature.

## Development, in the talent file

- **Veterans** arrive with their move known in the towns they've worked.
- **Prospects:** Stan suggests two plausible moves for the wrestler's style and experience. The player picks one to try and gives him a few dates with a reliable opponent.
- **Feedback in one line from the road:** "Millbrook started hollering when Calder went for the spin. Try it again Saturday." If it never gets much response, try the other.
- **Display (D195):** reliability and each town's recognition are judgments, so they show as grades (Easy "Spin B", Hard "B− to B+"); the dates he's tried it and the wins with it are numbers.

## Booking around it

- **Routine weeks:** Stan handles moves; he tries a prospect's move where it's catching on and saves a known finish for a bout that matters.
- **Feature bouts, one optional call:** try it, save it for the return, or win with it tonight.
- **The story it makes:** Easton slips away from Calder's spin on the road. In May, Calder finally wins with it in Harbor City.

## Paper

- **The Courier says how he won:** "Calder took the deciding fall with his airplane spin at 14:20." The result lines follow the 1950–52 reports.
- **The picture card (D194):** the next printing bills him "Master of the Airplane Spin". Cards stay as issued, so his first card still shows him before the move.
- **The program** can name the move in the wrestler's two-sentence pitch once a town knows it.

## Steps

1. **Engine:** the move, the two numbers and their growth, the effect on reaction, heat and the blowoff, the booker's routine use, the Courier fact. Constants behind names; save upgrade with veterans' moves seeded.
2. **Harness (`sim moves`):** set the growth rates and the effect sizes so that a developed move matters about as much as a good finish choice, and check that no single move dominates a season.
3. **Page:** the talent file's pick between Stan's two, the road line, the feature-bout call, the grades.
4. **Paper:** the Courier's how-he-won line, the card's billing line, the program's mention.
5. **Acceptance:** a browser check that develops Calder's spin over the spring and wins a blowoff with it.

## Open

- *(Answered, I272)* How many dates make a move reliable, and how fast a town learns it: a working prospect's move is reliable in about two months, and his first town knows it in a spring.
- Whether a rival can learn to counter a known move (the Phantom Terror's survivor) in the first release or later.
- Whether a turn or a new billing keeps the move (likely yes; a new ring name keeps the man).

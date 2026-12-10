# Park signature moves: the name stays, the rules come off

*Design, 2026-12-10. Backlog 64 (D196) goes to a new Parking lot. The owner's words: "the signature move is too much for now… put it in a parking lot, and come back to it later"; "We can reference a signature move in each wrestler's file, but its information only, no effect on the game"; "retune the goals back"; and, asked whether a goal may rise where moves had made a scenario harder: "the goal should go up".*

## Intent

Signature moves (D196, I271–I276) add a system the owner doesn't want players to carry right now: reliability, each town's recognition, Stan's two suggestions and the switch, the feature bout's fourth step, the road lines, and the paper's how-he-won, "Famed here for…" and "Master of the…". The owner wants the game simpler now and the work kept for later.

## Goals

1. **A new game has no move rules.** That covers every written scenario and the year from scratch (the sandbox draft). No move affects a bout, a draw, Star Power, the booker or anything else.
2. **The wrestler's file names his move, as information only.** One line, "Signature move: airplane spin", for every wrestler on the roster, in every run.
3. **Every other move surface is gone from the page and the paper.**
4. **Each scenario's goals are retuned to the win rates they had** before the rules came off. Every goal's text on New Game, the opening, the goals panel and the finale follows the new bars, because they all read `barsOf`.
5. **The backlog has a Parking lot.** Item 64 moves there with what's built, what's switched off, and what bringing it back would take.

## Non-goals

- Deleting the engine's move code, its unit tests, `sim moves` or `docs/MOVES-PLAN.md` / `MOVES-REPORT.md`.
- Changing any other rule (halls, admission, style, premises, Presence, settled memory).
- The openings slice (backlog 57, slice 2). It's paused, and resumes after this.

## Anti-goals

- **A hidden effect.** A world without `moves` must play byte for byte as one that never had them. The name in the file is computed without a draw from any stream a run uses.
- **A saved run that replays differently.** A run that started under the move rules keeps them and its bars (`barsOf` on its own world), so it loads, replays and is judged as it was played.
- **A scenario left harder or easier than tuned.** Each bar moves whichever way the measurement says (the owner's answer, 2026-12-10): down where the moves had made a goal easier, up where they had made it harder (Wrestling on Channel 6 likely goes up a step from $9,500). If one can't be brought back within the tolerance below, the owner is told.

## Constraints

- **The engine version goes up (0.60.0),** because the new-game bars change and the run identity carries the ruleset. 0.59.0 saves load. `COMPATIBLE_ENGINES` gets the new version.
- **`barsOf` keeps every existing layer** for the worlds that have it (`withMoves`, then `withHalls`, then `withAdmission`, all needing `moves`), so saved runs keep their bars.
- **New bars for the new game's rules** (halls and admission on, moves off) go in a new layer that applies only to a world with halls and admission and no moves. The builder names it. The base bars stay for worlds with none of these rules (pre-0.49 saves).
- **The new layer starts from today's effective bars.** `barsOf` applies `withHalls` and `withAdmission` only to a world with moves. Without the new layer, a world with halls and admission and no moves would quietly fall back to the base bars (Bids' market house 1,800 instead of 1,300; Channel 6's gate $7,000). So every scenario's new layer starts as its current effective bars, and the sweeps move it from there.
- **Not every goal reads `barsOf`.** The Vacant Belt's `houseGate` and `starPower`, the Bids' money and face bars, and Three Saturdays' `starGain` and `starHouse` are read straight off the scenario on the page and in the judge. A goal among them that has to change is first routed through `barsOf`, so saved runs keep their old bars. *(Builder check.)*
- **The page reads a saved run's rules from the save** (`main.ts` ~1228), and `inherit` carries a run's rules forward (~1474). New games set `moves` off; carried-forward runs keep what they had.

## Approaches

1. **Switch the rules off for new games, park the code, keep the name as information (picked).** Engine code and tests stay. The page and paper stop showing moves. Bars are retuned for the new game's rules. It's reversible by switching back on and re-measuring.
2. **Keep the rules on with no lift.** Rejected: the booker's routine, the blowoff's Star Power and the moves' draws would still act out of sight, and the bars would still need retuning.
3. **Delete the code.** Rejected: "come back to it later" means keeping it.

## The design

### Engine (0.60.0)

- **New games start without moves:** the scenario starts and the draft take no `moves` from the page.
- **The name works without the rules.** A function from a wrestler to his move's id needs no `world.moves`. It is the first of Stan's two choices from `moveChoicesOf` (its stream is keyed by his id, so it moves no other draw). For a world with the rules, use the move he actually has (`world.wrestlers[id].move`).
- **`barsOf` gets the new layer (above).** Unit tests pin it:
  - a world with all three rules takes the old layers;
  - one with halls and admission but no moves takes the new layer;
  - one with none takes the base.
- **Every scenario's starts keep their `moves` option** for the harness and for `--moves on`.

### Harnesses and the retune

- **`packages/cli/src/rules.ts`:** `--halls` no longer brings the move rules on by default. The page's rules (`pageRules`) are halls and admission on, moves off.
- **The target for each scenario** is the win rate it had on 0.59.0 under the page's rules, measured on the same seeds and policies its last retune used. The sources are I276, the hall-rent retune, I293, D201/I295 and D202, and the I-entries record the seeds and commands.
  - The procedure is to run the harness with moves on (today's game) and with moves off. Where a policy's win rate moved, sweep the goal it moved on until it's back (each scenario's bars move in the steps its last retune used).
  - **Which policy counts (my call):** each scenario anchors on the policy its last retune anchored on (the booker's verdict where I293 did), within a seed or two, as I276 allowed. The other policies are recorded beside it, and a policy that moves further than that is named in DECISIONS.
  - Record each scenario's before and after in DECISIONS.
- **Scenarios:**
  - Road to December (`sim road`);
  - The First Champion (`sim champion`);
  - Wrestling on Channel 6 (`sim tv`);
  - The Vacant Belt (`sim belt`);
  - Three Saturdays (`sim saturdays`);
  - Television Bids (`sim bids`).
- **Easy's advice benchmarks:** `sim bids --seeds 101-160` and `sim saturdays --seeds 401-500` are re-run without moves, and the advice rows and pass bars are recorded. If an advice policy no longer passes its bar, stop and bring it to the owner.

### Page and paper

**Keep:** the talent file's "Signature move" section becomes one line, "Signature move: {name}", from the engine's name function, for every rostered wrestler in every run.

**Remove** (in every run, including saved runs under the rules, whose moves keep playing as the booker's routine):
- the talent file's grades, record, towns line, Stan's other suggestion and the switch;
- the Office's switch line;
- the feature bout's fourth step (`#step-moves`), with the remaining steps renumbered;
- the week's road lines on moves (`move-lines`) and the results' switch lines;
- the Courier's how-he-won line (`sf-clip-fall`);
- the program's "Famed here for…" (`sf-p-move`);
- the "Master of the…" printing: no new ones are issued.

**Stays:** a master's card already printed in a saved run stays in its Show File, as a record of what happened.

**Easy:** nothing move-specific remains.

### Backlog and decisions

- A **Parking lot** section at the top of `docs/BACKLOG.md`: what parking means (built, switched off for new games, kept and tested) and item 64 there. To bring it back:
  - switch `moves` on for new games;
  - restore the page and paper surfaces (git history: I273, I274);
  - re-measure every scenario's bars with moves on;
  - revive browser check 131.
- **A DECISIONS entry** (D-number for the owner's call, I-number for the build) with the measured retune.

### Checks

- **Browser check 131** (the move story) is retired with a note pointing to the Parking lot.
- **Any other check that reads move surfaces** (grep `step-moves`, `card-move`, `move-lines`, `sf-clip-fall`, `sf-p-move`, `master`) is updated to the new page, not loosened.
- **A new or extended check:**
  - a New Game's talent file shows "Signature move: …" and no move grades;
  - a feature bout has no moves step;
  - the saved world has no `moves`.
- **Unit tests:** the name function (stable for a wrestler, and equal to his move under the rules), and the `barsOf` layer.

## Left to the builder

- The new layer's name, and the name function's name and module.
- Whether a `move` field on saved reports is still parsed (it must stay tolerated on load).
- The exact sweep steps per goal.
- The browser check's number.
- Copy for the Parking lot entry, in the house style.

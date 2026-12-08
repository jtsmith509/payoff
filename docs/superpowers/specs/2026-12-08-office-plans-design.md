# The Office's plans, said once (rollout slice 1)

Short design. Approved approach: 1 (fix the repeats where they sit). Follows docs/TEXT-PLAN.md and I300; backlog 57.

## Why

The text pilot's rule is *keep the information; change who says it, when it appears and how much shows by default.* Its play found three facts said twice, all in Easy's plan advice (I300), and its one missed measure was Easy's plan block on the broadcast desk (~130 words before the first choice against a target of 60). This slice gives each of those facts one home.

## Goals

1. **The Office's top line on Easy is a status (designer's choice A).** Both scenarios (`satPriorities`, `bidsPriorities`): the plan's name and its state, nothing else, e.g. "Money · on track". The checkpoint's figures leave the line; they stay in the plan's card. States, from the checkpoint: `ahead` or `on` → "on track"; `behind` → "behind"; `lost` → "out of reach"; no checkpoint → the name alone.
   - When the plan is **behind**, the line adds its fix ("Money · behind. Charge $3.50 on his dates.").
   - When the Office **switches** or **loses** the plan, the line keeps the one sentence of why, as today (that is the news).
   - At the Bids' last call the line keeps its booking ("Book Port Adair's Saturday …") and its button.
   - Tier and "See the plans" stay as they are.
2. **The plans box is the home of the figures and the why.** Unchanged, except:
   - *Bids, the last episodes' average:* said once, in the box's opening line, not in each plan's checkpoint (the counter's target stays in the checkpoint).
   - *Bids, a plan's answer:* the note beside the button ("Take X's offer this week.", "Counter X for …") goes; the plan's **Deal** line already says it. The last call's market booking keeps its note, since no line above says it.
3. **The broadcast desk's plan block is one line.** "{Plan}: {why}" and its button. The restated pick (bout · slot · winner · speaker) goes: the option the plan airs already carries the "Plan's pick" badge, and the speaker the plan wants gets the same badge in "Who talks", so the pick is still visible without the restatement. In an hour, the plan's second bout gets the badge in its list too.
4. **Two minors on the Office:**
   - The road price row's "Opening price" wording only before the run's first played week, not after a week whose loop shows were all cancelled (`roadConsequence` gates on history, not last week).
   - In the visiting star's last-date week the slip's button focuses the loss ask (`visitor-loss-*`), not the first town select.

## Non-goals

- The shared "one home per fact" system (approach 2): three facts in one system aren't enough to design it for Cards, Feuds or the Books.
- Normal and Hard: Normal shows no recommendation and has no top-line plan; Hard has no plans. Their screens don't change.
- The booker's quote on the desk (his voice, judgment in voices).
- No engine, save or balance change.

## Anti-goals

- An Easy player who can't tell, from the Office's first screen, which plan they're on and whether it's on track.
- A plan's pick on the desk that can only be found by pressing "Use the plan's pick".

## Approaches

1. **Fix the repeats where they sit** *(chosen)*: the top line, the plans box and the desk block, each edited in place. About a day; the existing checks cover it.
2. **A shared "one home per fact" system first**: each fact declared once with its home and a standard reminder that links there; the screens rebuilt on it. Several times the work for the same result here, and designed on three facts. Kept for later in the rollout if the reminder-and-link pattern recurs.
3. *(Dropped)* Fold the whole plans box on Easy: Easy players are the ones who use it.

## How it's checked

- `measure.cjs` before and after: Three Saturdays Office (Easy), Bids Office (Easy, letters week and after), Bids broadcast desk (Easy). Targets, guidance not gates: the desk under 60 words before the first choice; the Office's Easy prose down.
- Browser checks: the top line on Easy holds no checkpoint figure and reads `{Plan} · {state}` (and the fix when behind); the last episodes' average appears once on the Bids Office; no plan note repeats the Deal line; the desk's plan block has no bout line, and the plan's bout and speaker carry the badge. Checks that read the old wording read the new wording.
- Unit tests for the status words (a pure helper) and the price row's opening gate.
- The two minors each get a check that fails first.
- `pnpm check`, then the full browser suite. Merge and publish when it passes.

## Left to the builder

- Where the status helper lives (a pure function beside `satCheckText`/`planCheckText` or in its own module).
- The exact wording of the Bids box's opening line once it carries the average.
- Which existing check each new assertion joins.

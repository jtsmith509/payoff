# A week on the road told as one town's night (BACKLOG 127)

**Status:** approved by the owner, 2026-12-22. Version 274, I407, browser checks 700 onward.

## Why

The owner: the Courier and the results say "five nights running", "won dirty five times" and "on all five nights". Each town did see the same booked result, but the paper reads as if the five nights were identical. Tell it more subtly, within the story.

The engine holds the booked winner and finish all week; the crowd, the gate and the critic's stars differ by town, and the report already keeps them (`NightLine`, `MatchLine` in `packages/web/src/report.ts`). The paper counts repeats instead of using those differences.

## Goals

- The Courier's loop headline and lead tell one town's night and mention the rest of the week in passing, with no count of nights.
- The bout lines under On the road and Your Calls say "all week" instead of a count, and name the best night's town.
- The same save always reads the same (no randomness; wording chosen from the week's own facts).

## Non-goals

- No engine change. The nights still share the booked result.
- No change to weeks whose nights ran differently (a substitute, a refusal, a broken finish): each result is still named, as today.
- No change to counts across weeks: the booker's "that's three times he's slipped away" (`ideas.ts`) and the towns' "has seen that finish twice" (`towns.ts`).
- The bout file keeps its night-by-night table.

## Anti-goals

- A headline that says "again" or "another" about the first night of the week.
- A town or figure the reader could not have known that week, or an estimate on Hard.
- The same sentence every loop week.

## Approaches considered

- **A. One town's night (chosen).** Reads like a 1952 paper, uses only kept facts, short.
- B. Road diary: one line per town. Complete but long; five lines repeat as much as the counts.
- C. Light touch: swap counts for "all week" and vary the headline. Cheapest; fixes the tone but tells no story.

The owner chose words first over making the nights differ in the engine, then A.

## The design

**The story's night.** From the loop nights in the series (`seriesOf` already requires the same main-event result every night), pick:
1. a sold-out house (`attendance === capacity`, capacity > 0), the largest if several;
2. else the night whose main event's critic rating is at least 0.5★ above the series average;
3. else the largest crowd.
Ties go to the earlier night.

**Headline.** Two or three wordings per result, chosen by a key of the week number and the night's day, so a reload reads the same. "Again"/"another" only when the story's night is not the series' first night. Examples (short names as today):
- DQ: "Jansen thrown out again in Cedar Falls" · "Cedar Falls sees Jansen disqualified" (first night: "Jansen thrown out in Cedar Falls")
- Dirty or count-out win: "Cassidy steals another in Cedar Falls" · "Cassidy gets away with it in Cedar Falls"
- Clean: "Cassidy too much for Jansen in Cedar Falls" · "Cassidy beats Jansen in Cedar Falls"
- Draw: "No winner again in Cedar Falls" · "Cassidy and Jansen still level in Cedar Falls"

**Lead.** One sentence on the night: the crowd against the hall ("2,100 filled the Grange on Thursday, the best house of the week," or "the night's main event was the week's best"), and the result. Then one clause on the week: "It ended the same way at every stop on the loop." The existing contrast of a full house and a thin one stays, attached to that clause: "…; only 240 came out in Fairview."

**On the road.** When every night of a bout gave the same result: "Tully won dirty all week" (two nights: "both nights"). Critic: "Critic · 1¾★ average, best 2¼★ in Fairview" when ratings differ; "Critic · 2★ every night" when they don't. Mixed results keep today's per-result listing.

**Your Calls and the bout file summary.** " on all five nights" becomes " all week" (" both nights" for two). The estimate note "for the five-night average" becomes "for the week's average".

**Hard.** Same facts and words; no estimates (as today).

## Left to the builder

The exact sentence for each wording beyond the examples above, the venue word ("the Grange") where a venue name is kept or the town alone where not, and where the story-night picker lives (beside `seriesOf` in `courier.ts` is the natural place).

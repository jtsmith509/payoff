# The Courier with its own stories (Version 388)

**The front page has nearly stopped repeating itself.** Before, 109 of 2,080 lead headlines used a wording from the last eight weeks. Now 4 do: three are two different stories that share a headline, and one is the plain line about an injury.

The same 40 promotions of one year, before and after, counting a line whose wording had already appeared in that career:

| Line | In the last eight weeks | In the last year | Different wordings |
|---|---:|---:|---:|
| Lead headline | 109 → 4 | 255 → 27 | 110 → 287 |
| First sentence | 44 → 3 | 90 → 5 | 426 → 736 |
| The story | 2 → 0 | 3 → 0 | 237 → 661 |

- **Nothing told twice.** Over 40 promotions of two years and 20 Roads to December, a story led 3,993 of 4,400 papers, and no story ran twice within a year. In the rest the paper gave a plain account, or led with news that has none: a canceled night, a changed main event, a second injury in a year.
- **Nothing told wrong.** [`recount.py`](../../design/stories/recount.py) works from the saved results and shares no code with the game. It recounted every story that could have run in those careers, 37,872 of them, and found no wrong name, date, score or crowd. One story (165, about the station) never came up.
- **Still repeating.** The clippings when a feud ends (108 of 833 within eight weeks) and the lines At ringside (1,461 of 2,731) are the same as before. They are the next writing to do.

# The Courier after Version 320

**The difference a player will notice is in the booker's voice.** On the main call, a reason repeated word for word in 243 of 2,080 weeks before the change and never within eight weeks afterward, while someone opening every bout still sees the same short booking decisions in 2,027 weeks.

## Eight weeks in the same career

Each pair runs from Version 318 to the Version 320 writers on release-next. The first two columns count lines with matching wording after removing the changing facts, as in Q67. The other columns count **weeks** with at least one exact return, keeping names, figures and punctuation. A week can count once in each reading path. Percentages use all 2,080 weeks, including quiet ones. The fractions make small changes visible.

| Line | Wording before | Wording after | First screen, exact weeks | Further reading, exact weeks |
|---|---:|---:|---:|---:|
| Lead | 103/2,080 (5.0%) | 103/2,080 (5.0%) | 3 (0.1%) → 3 (0.1%) | — |
| Second | 16/2,080 (0.8%) | 14/2,080 (0.7%) | 4 (0.2%) → 4 (0.2%) | — |
| Road | 0/1,552 (0.0%) | 0/1,552 (0.0%) | 0 (0.0%) → 0 (0.0%) | — |
| Clipping | 300/869 (34.5%) | 300/869 (34.5%) | — | 42 (2.0%) → 42 (2.0%) |
| Ringside | 1,870/3,202 (58.4%) | 1,547/2,911 (53.1%) | 90 (4.3%) → 91 (4.4%) | — |
| Town | 3,751/3,938 (95.3%) | 0/3,112 (0.0%) | 1,394 (67.0%) → 0 (0.0%) | 358 (17.2%) → 0 (0.0%) |
| Idea | 25,637/26,394 (97.1%) | 25,637/26,394 (97.1%) | — | 2,027 (97.5%) → 2,027 (97.5%) |
| Reason | 16,794/18,585 (90.4%) | 0/18,585 (0.0%) | 243 (11.7%) → 0 (0.0%) | 2,019 (97.1%) → 0 (0.0%) |

**Where a line counts.** The first screen is the opening section of the weekly paper through At ringside, and the normal main-event call before opening the full builder. Further reading covers From the papers below the results, the road card on a Saturday week and both alternatives in the full bout editor. A dash means that path has no such line. Reading every optional item is an upper bound. This measures opportunities to read, not clicks or a particular phone's fold.

- The main call uses the marked recommendation and its actual reason, including draws, conflicting premises and calls outside the two pitches. The two optional decisions and reasons keep Q67's approved pairs, suggested minutes before manual adjustments, and reason filter. The main call does not inflate the older line counts. The extra on-button hints for Champion are outside this Veteran sample.
- Like town judgments are grouped per card before counting. Check each contributing town against its two most recent visits first. A town note means the judgment itself, excluding a separate defense of the finish. The sale of the last seat takes priority over a drop.
- The banner and the result share a name history, as do a pairing and its reaction, or a proposal and its reason. Same surnames retain full billing. Count the first four sports clippings and only the reactions that print. Road stories overlap the first two rows. Seeded selection reached 79 of 80 authored stories with zero returns.
- Repeats use earlier weeks only, including a gap of eight, within the same category and reading path. The JSON also gives weeks exposed and weeks with a normalized return. Ringside's wording improved, but exact returns moved from 90 to 91. Shorter names can make two lines identical.
- Reproduction used 40 fresh promotion careers, seeds 1–40, 52 weeks, earliest title and first TV trial, as below. I ran the reader counter against the writers on e5ec1cae with the old names, town lines and reactions intact. All eight old printed and eight-week totals matched Q67. Run `pnpm exec tsx packages/cli/src/proof.ts` for the new writers on ae9d78f0. The four workers took 6.8 seconds. The same wording can return beyond eight weeks because the rotation has nine positions.

### Faults checked

No wrong prior winner, loser or escape history remained. I checked the recorded meetings against the roles in historical reasons and checked all 79 revised pitches against the replacement winner and finish. A business change now explains the refusal without repeating the first proposal's claim. None of the 3,938 individual town judgments contradicted a sellout or said “had enough” without a smaller crowd. There are no remaining seed/week exceptions to list. These checks cover the stated facts, not every interpretation of the prose.

### Five most repeated wordings still printed

Ranked by eight-week returns across both paths in the original line inventory. Examples are distinct career-weeks. The first four are labels for actions, so I would start with the ringside sentence if the goal is more varied prose.

**1. Idea · 14,614 returns** · [`packages/web/src/ideas.ts`](../../packages/web/src/ideas.ts)

- Seed 1, week 1 · “Red Sutter wins clean · 12 min”
- Seed 1, week 2 · “Red Sutter wins clean · 10 min”
- Seed 1, week 3 · “Red Sutter wins clean · 12 min”

**2. Idea · 5,049 returns** · [`packages/web/src/ideas.ts`](../../packages/web/src/ideas.ts)

- Seed 1, week 1 · “The Crimson Defender wins dirty · 17 min”
- Seed 1, week 2 · “The Crimson Defender wins dirty · 17 min”
- Seed 1, week 3 · “The Crimson Defender wins dirty · 17 min”

**3. Idea · 4,573 returns** · [`packages/web/src/ideas.ts`](../../packages/web/src/ideas.ts)

- Seed 1, week 1 · “Earl Kruger by DQ · 17 min”
- Seed 1, week 2 · “Boris Belov by DQ · 17 min”
- Seed 1, week 3 · “Earl Kruger by DQ · 17 min”

**4. Idea · 1,400 returns** · [`packages/web/src/ideas.ts`](../../packages/web/src/ideas.ts)

- Seed 1, week 8 · “Red Sutter ends it clean · 15 min”
- Seed 1, week 17 · “Hangman Cassidy ends it clean · 16 min”
- Seed 1, week 21 · “Red Sutter ends it clean · 14 min”

**5. Ringside · 636 returns** · [`packages/engine/src/sim/crowd.ts`](../../packages/engine/src/sim/crowd.ts)

- Seed 1, week 4 · “Millbrook cheered Morozov after the bout with Colter beat the booker’s forecast.”
- Seed 1, week 10 · “Port Quinlan cheered Logan after the bout with Morozov beat the booker’s forecast.”
- Seed 1, week 12 · “Fairview cheered The Bison after the bout with Colter beat the booker’s forecast.”

---

# The Courier before the rewrite

**No road column repeated in a season. The booker repeated 90.4% of his reasons within eight weeks.** When the booker changes a proposed finish because a wrestler would refuse it, the new pitch can give the last win to the wrong person.

Run `pnpm exec tsx packages/cli/src/proof.ts` from the repository root. For each category the JSON includes up to ten of the most repeated wordings, their frequencies, actual examples, checks, every flagged seed and week, and the schedule of possible leads. This run used main 7a48d802, Version 318, seeds 1–40, 52 weeks each. The 4 workers took 38.8 seconds including collection and comparison. No career folded.

## 1. Repeats

A return is a printed line with the same wording in an earlier week of **that career**. Eight includes a gap of exactly eight. The year column covers all earlier weeks. A second appearance within one week cannot make either a return by itself. The comparison replaces billing, surnames, venues, towns, weekday and month names and figures, folds case and normalizes white space. A common surname can mask an ordinary word.

| Line | Printed | Back within 8 | Share | Back within 52 | Share |
|---|---:|---:|---:|---:|---:|
| Lead | 2,080 | 103 | 5.0% | 256 | 12.3% |
| Second | 2,080 | 16 | 0.8% | 63 | 3.0% |
| Road | 1,552 | 0 | 0.0% | 0 | 0.0% |
| Clipping | 869 | 300 | 34.5% | 511 | 58.8% |
| Ringside | 3,202 | 1,870 | 58.4% | 2,482 | 77.5% |
| Town | 3,938 | 3,751 | 95.3% | 3,789 | 96.2% |
| Idea | 26,394 | 25,637 | 97.1% | 25,698 | 97.4% |
| Reason | 18,585 | 16,794 | 90.4% | 17,408 | 93.7% |

Lead is the front-page banner. Second is the story below it, including Saturday’s official result. Road pairs the banner with its road column, so those rows overlap. Clipping covers the sports-page items in From the papers. Ringside counts the printed reactions after the page combines towns. Town counts the booker’s spoken notes. Idea and Reason cover the two choices on each booked pairing, including alternatives, with the same reason filter as the card. The suggested time precedes any manual change to the card. These are opportunities to read a line. They do not measure which panels players open.

### Three appearances of the worst repeat

- Seed 1, week 1 · “Red Sutter wins clean · 12 min”
- Seed 1, week 2 · “Red Sutter wins clean · 10 min”
- Seed 1, week 3 · “Red Sutter wins clean · 12 min”

The explanation for all three also repeats word for word. “Red Sutter is the better prospect, worth building with a decisive win.” Across all 40 careers that sentence with different names returned 4,884 times within eight weeks.

### Ten most frequent returns across the year

| Kind | Wording | Printed | 8 weeks | Year |
|---|---|---:|---:|---:|
| Idea | {name} wins clean · # min | 14,950 | 14,614 | 14,614 |
| Idea | {name} wins dirty · # min | 5,089 | 5,049 | 5,049 |
| Reason | {name} is the better prospect, worth building with a decisive win. | 5,028 | 4,884 | 4,884 |
| Idea | {name} by dq · # min | 4,677 | 4,573 | 4,573 |
| Reason | the other way: {name} wins clean. | 4,009 | 3,891 | 3,891 |
| Reason | the other way: {name} wins by dq. | 2,399 | 2,336 | 2,342 |
| Town | {town}'s had enough. | 2,052 | 2,017 | 2,017 |
| Town | {town} usually gives us some leeway. | 1,731 | 1,693 | 1,693 |
| Idea | {name} ends it clean · # min | 1,656 | 1,400 | 1,458 |
| Reason | {name} won clean last time; {name} steals # back with a dirty finish. | 1,323 | 1,251 | 1,259 |

## 2. Reach

The middle column counts distinct normalized wordings in the sample. The last column averages the size of the intersection over all 780 pairs of careers. Each wording gets one vote per career, even if it appeared every week.

| Kind | Seen at least once | Shared by two careers |
|---|---:|---:|
| Lead | 96 | 34.14 |
| Second | 263 | 19.62 |
| Road | 135 | 16.88 |
| Clipping | 40 | 4.86 |
| Ringside | 35 | 14.00 |
| Town | 5 | 1.60 |
| Idea | 7 | 4.08 |
| Reason | 39 | 16.11 |

The road desk used **74 of 80** signed-off stories in 1,543 appearances. No career drew the same story twice. The rest of the desk combines phrases, so distinct wordings and authored pieces have different counts. The writers reached 5 of five Saturday headline categories, 8 of nine crowd causes and 12 of the twelve bout-idea reason codes. A code can yield several lines. The desk normally suppresses the reason for a protected finish.

## 3. Truth

Each night is checked against the show and match events by day, match ID, billing, winner, finish, duration, attendance, capacity and location. The page writers get those same saved results. For a road column, I checked its stated fact independently against the other halls, judges and prior week. For a Saturday I checked the announced outcome, house and feud history. I checked attributed ringside reactions against the actual participants, reactions and win or loss run. For the booker I checked the two proposed outcomes against their pair and checked historical reasons against previous results. A suggestion to have somebody win is a proposal. It makes no claim about who eventually won.

The tests cover structured claims and selected words in the rendered text. They cannot judge every implication of the prose. No explicit numbered feud week appeared in these writers. The town test applies the previous-house rule in [Q61](../queue/Q61-stop-the-repeats.md). I keep it separate from factual errors.

| Writer or ledger | Checks | Flagged |
|---|---:|---:|
| ideas | 32,405 | 20 |
| report | 63,753 | 0 |
| courier | 1,729 | 0 |
| road-stories | 1,543 | 0 |
| crowd | 3,202 | 0 |
| media/index | 480 | 0 |
| official | 480 | 0 |
| styles | 2,052 | 1,406 |
| premise | 595 | 0 |

**Seven reasons name the wrong wrestler.** Two reverse last week’s loser, three reverse the last clean winner and two name the wrong man as the one who kept escaping. In seed 20, week 17, the booker says Sir Hal Rourke lost last week. Rourke won clean. The note beside it says the booking changed because Len Nolan would refuse the loss.

**Thirteen more need a reader’s judgment.** The “he” in “he’s slipped away” is ambiguous. The wrestler who won the dirty finishes or DQs is now the one proposed to get revenge. The number is right for the proposed winner, although the reason reads as if his opponent escaped. All 20 lines carry the changed-booking note. The table below gives each line and its evidence.

The booker said a town had had enough 1,406 times without a drop in the last house or after selling out. That includes 688 sellouts. Attendance is evidence about demand. A spectator’s mood remains a judgment.

## 4. The belt and television

We started a new living promotion with championships earned, commissioned the Territory Championship in week 1 for the earliest legal date, and accepted station offers. These owner choices let the booker crown a champion, set defenses and choose broadcasts. All other calls use the normal hooks. The earlier survey left these features idle. Compare rates with that difference in mind.

| Pitch | Weeks | Share | Leads a year | Most in one year |
|---|---:|---:|---:|---:|
| Belt won | 173 | 8.3% | 1.9 | 4 |
| Champion beaten for the belt | 129 | 6.2% | 2.5 | 4 |
| Belt kept | 261 | 12.5% | 3.3 | 5 |
| Belt vacated | 4 | 0.2% | 0.1 | 1 |
| Title rematch | 176 | 8.5% | 2.4 | 4 |
| First broadcast | 40 | 1.9% | 1.0 | 1 |
| Renewed | 56 | 2.7% | 1.4 | 3 |
| Refused | 26 | 1.2% | 0.7 | 1 |
| Audience at or above bar | 621 | 29.9% | 2.5 | 5 |
| Audience below bar | 445 | 21.4% | 1.9 | 4 |

A change from one holder to another makes both a win and a loss. A vacancy requires a vacating event. A rematch brings the same pair back in another title bout. A refusal is the station’s decision against renewal. An interim review does not count. A good broadcast reaches the station’s 20.50 bar on its own, including pilot weeks.

The ten additions compete with each other for one lead each week. The rarest eligible pitch goes first, with ties in table order. Rest its kind for six weeks and its named subject or broadcast town for three. This gives a separate estimate of writing demand. Do not add its leads to the original survey. The [situation table](SITUATIONS.md) keeps both samples.

## Flagged weeks

### The booker’s evidence

The final column gives the actual winner and finish from the pair’s previous meetings, in order, taking the last meeting in each week. The count of escapes refers to protected wins in successive meetings. These are statements in the choices the player could read, including the alternative.

| Seed | Week | What the player read | Record |
|---:|---:|---|---|
| 6 | 47 | That's twice he's slipped away; Frenchy Landry wins by DQ, so it turns without settling before the Classic. ("Mean" Dan Hadley won't agree to lose here, so the booking changed.) | Frenchy Landry (dirty), Frenchy Landry (dirty) |
| 20 | 17 | Sir Hal Rourke lost last week: he gets it back. (Len Nolan won't agree to lose here, so the booking changed.) | Sir Hal Rourke (clean) |
| 24 | 21 | Captain Sonny Decker keeps slipping away; Hangman Tolliver finally gets him, clean, to end it. (Captain Sonny Decker won't agree to lose here, so the booking changed.) | Hangman Tolliver (dirty) |
| 24 | 25 | That's twice he's slipped away; a clean win makes Hangman Tolliver a credible challenger. (Art Barlow won't agree to lose here, so the booking changed.) | Hangman Tolliver (dirty), Hangman Tolliver (dirty) |
| 24 | 27 | Art Barlow won clean last time; Hangman Tolliver steals one back with a dirty finish. (Art Barlow won't agree to lose here, so the booking changed.) | Hangman Tolliver (clean) |
| 24 | 52 | Art Barlow won clean last time; The Vulture steals one back with a dirty finish. (Art Barlow won't agree to lose here, so the booking changed.) | The Vulture (clean) |
| 30 | 8 | Sailor Ken Zane won clean last time; Bull Becker steals one back with a dirty finish. (Sailor Ken Zane won't agree to lose here, so the booking changed.) | Bull Becker (clean) |
| 30 | 10 | That's twice he's slipped away; Bull Becker finally wins, with a dirty finish, and the feud turns. (Sailor Ken Zane won't agree to lose here, so the booking changed.) | Bull Becker (dirty), Bull Becker (dq) |
| 30 | 11 | That's three times he's slipped away; Bull Becker finally wins, with a dirty finish, and the feud turns. (Sailor Ken Zane won't agree to lose here, so the booking changed.) | Bull Becker (dirty), Bull Becker (dq), Bull Becker (dirty) |
| 30 | 12 | That's three times he's slipped away; Bull Becker finally wins, with a dirty finish, and the feud turns. (Sailor Ken Zane won't agree to lose here, so the booking changed.) | Bull Becker (dq), Bull Becker (dirty), Bull Becker (dirty) |
| 30 | 12 | That's three times he's slipped away; Bull Becker finally gets him, clean, to end it. (Sailor Ken Zane won't agree to lose here, so the booking changed.) | Bull Becker (dq), Bull Becker (dirty), Bull Becker (dirty) |
| 30 | 21 | Pat Dawes keeps slipping away; Bull Becker finally gets him, clean, to end it. (Pat Dawes won't agree to lose here, so the booking changed.) | Bull Becker (dirty) |
| 31 | 38 | The Jackal lost last week: he gets it back. (The Gladiator won't agree to lose here, so the booking changed.) | The Jackal (clean) |
| 36 | 11 | That's twice he's slipped away; Bill Crane finally wins, with a dirty finish, and the feud turns. (Lee Hadley won't agree to lose here, so the booking changed.) | Bill Crane (dirty), Bill Crane (dq) |
| 36 | 12 | That's three times he's slipped away; Bill Crane finally wins, with a dirty finish, and the feud turns. (Lee Hadley won't agree to lose here, so the booking changed.) | Bill Crane (dirty), Bill Crane (dq), Bill Crane (dirty) |
| 36 | 12 | That's three times he's slipped away; Bill Crane finally gets him, clean, to end it. (Lee Hadley won't agree to lose here, so the booking changed.) | Bill Crane (dirty), Bill Crane (dq), Bill Crane (dirty) |
| 38 | 36 | That's twice he's slipped away; Ed Colter finally wins, with a dirty finish, and the feud turns. (Bert Landry won't agree to lose here, so the booking changed.) | Ed Colter (dirty), Ed Colter (dq) |
| 38 | 37 | That's three times he's slipped away; Ed Colter finally wins, with a dirty finish, and the feud turns. (Bert Landry won't agree to lose here, so the booking changed.) | Ed Colter (dirty), Ed Colter (dq), Ed Colter (dirty) |
| 38 | 38 | That's three times he's slipped away; Ed Colter finally wins, with a dirty finish, and the feud turns. (Bert Landry won't agree to lose here, so the booking changed.) | Ed Colter (dq), Ed Colter (dirty), Ed Colter (dirty) |
| 38 | 38 | That's three times he's slipped away; Ed Colter finally gets him, clean, to end it. (Bert Landry won't agree to lose here, so the booking changed.) | Ed Colter (dq), Ed Colter (dirty), Ed Colter (dirty) |

### The booker’s town notes

One row per seed. Each number is a week in which the note failed the previous-house test. Repeated weeks mean separate towns. The JSON includes each town’s name and the attendance behind each flag.

| Seed | Last house sold out | Last house held or grew without selling out |
|---:|---|---|
| 1 | 7, 8, 9, 11, 12, 13, 14, 15, 17, 18, 22, 24, 26, 31, 46, 48, 49, 50, 51, 52 | 5, 6, 6, 8, 9, 11, 13, 17, 20, 20, 21, 23, 24, 25, 28, 29, 29, 30, 34, 34, 35, 35, 37, 37, 38, 39, 41, 41, 42, 43, 43, 44, 45, 46, 48, 50, 52 |
| 2 | 6, 7, 8, 9, 14, 15, 16, 17, 18, 23, 24, 25, 26, 29, 30, 31, 36, 38, 39, 52 | 5, 5, 6, 7, 9, 12, 12, 13, 14, 16, 18, 20, 21, 21, 24, 25, 28, 30, 33, 34, 34, 36, 37, 39, 41, 42, 43, 44, 46, 46, 47, 48, 50, 50, 51, 51, 52 |
| 3 | — | — |
| 4 | 6, 7, 8, 9, 10, 11, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 44, 47, 48, 49, 50, 51, 52 | 5, 7, 8, 9, 12, 13, 16, 18, 20, 22, 24, 25, 29, 31, 32, 33, 35, 38, 39, 40, 43, 46, 46, 47, 48, 49, 50, 51, 52 |
| 5 | 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52 | — |
| 6 | 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 20, 21, 22, 24, 25, 29, 30, 31, 35 | 34, 38, 41, 42, 45, 46, 48, 50 |
| 7 | — | — |
| 8 | 7, 9, 10, 11, 12, 13, 14, 16, 18 | 5, 6, 20, 21, 24, 25, 28, 30, 33, 34, 35, 36, 38, 42, 43, 44, 46, 47, 50, 51, 52 |
| 9 | 6, 7, 8, 9, 10, 11, 12, 13, 14, 16, 18, 20, 21, 22, 25, 26, 31 | 5, 35, 37, 39, 41, 42, 43, 44, 46, 47, 48, 50, 51 |
| 10 | 6, 7, 7, 9, 9, 10, 10, 11, 12, 12, 13, 14, 14, 15, 15, 16, 16, 17, 18, 18, 19, 20, 21, 23, 24, 25, 27, 28, 29, 31, 32, 33, 34, 35, 36, 37, 38, 40, 41, 42, 44, 44, 45, 46, 47, 48, 49, 49, 50, 51, 51, 52, 52 | 5, 6, 6, 6, 7, 7, 9, 10, 11, 12, 12, 13, 13, 14, 14, 16, 16, 18, 20, 20, 21, 21, 21, 22, 22, 23, 23, 23, 24, 24, 25, 25, 26, 26, 27, 30, 30, 30, 31, 33, 33, 34, 34, 35, 35, 37, 37, 38, 39, 39, 40, 40, 41, 41, 41, 42, 42, 42, 43, 43, 44, 45, 46, 47, 47, 48, 48, 49, 49, 50, 51, 51, 52 |
| 11 | — | 5, 6, 7, 8, 9, 11, 12, 13, 16, 18, 22, 24, 26, 30, 32, 33, 34, 35, 38, 39, 41, 42, 47, 49, 50, 52 |
| 12 | 9 | 5, 6, 8, 11, 13, 16, 20, 22, 23, 24, 26, 29, 30, 31, 32, 34, 38, 39, 41, 42, 43, 44, 46, 48, 50, 51, 52 |
| 13 | — | — |
| 14 | 14, 37 | 5, 5, 6, 6, 7, 7, 8, 9, 11, 11, 12, 13, 13, 15, 16, 17, 18, 18, 20, 21, 22, 23, 23, 25, 25, 26, 28, 29, 29, 30, 30, 31, 33, 33, 34, 34, 36, 36, 38, 39, 41, 41, 42, 43, 43, 44, 46, 46, 47, 48, 49, 51, 51, 52 |
| 15 | — | — |
| 16 | — | — |
| 17 | 12, 14, 15, 16, 17, 18, 31 | 5, 6, 7, 8, 9, 11, 21, 23, 26, 28, 29, 34, 35, 38, 40, 41, 42, 43, 46, 48, 50, 51 |
| 18 | — | 6, 7, 9, 11, 12, 13, 15, 16, 17, 18, 22, 23, 25, 26, 28, 30, 31, 33, 34, 37, 39, 42, 44, 46, 47, 48, 49, 51 |
| 19 | 14, 15, 16, 17, 18, 26, 30, 31, 35 | 5, 6, 7, 10, 11, 13, 20, 22, 23, 24, 25, 28, 29, 33, 34, 37, 38, 39, 42, 43, 46, 47, 49, 52 |
| 20 | — | — |
| 21 | — | — |
| 22 | 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 21, 23, 24, 26, 28, 29, 30, 31, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51 | 5, 6, 8, 9, 11, 13, 14, 17, 18, 24, 31, 33, 33, 34, 35, 36, 37, 39, 41, 42, 43, 46, 47, 48, 50, 51, 52 |
| 23 | 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 18, 20, 22, 23, 24, 25, 26, 27, 28, 29, 31, 31, 32, 33, 34, 35, 36, 37, 38, 39, 41, 42, 43, 44, 45, 46, 47, 52 | 5, 6, 7, 8, 9, 11, 13, 14, 18, 20, 21, 23, 24, 25, 27, 28, 29, 33, 35, 37, 38, 39, 43, 44, 46, 47, 49, 51, 51 |
| 24 | 8, 9, 12, 15, 16, 17, 18, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 42, 43, 44, 45 | 5, 6, 7, 11, 21, 22, 48, 51 |
| 25 | — | — |
| 26 | — | — |
| 27 | 6, 7, 9, 10, 11, 12, 13, 14, 15, 16, 18, 19, 20, 21, 22, 23, 24, 26, 27, 28, 29, 30, 31, 32, 33, 35, 37, 39, 40, 41, 42, 43, 45, 46, 47, 48, 49, 50, 51, 52 | 5, 6, 7, 9, 11, 12, 14, 15, 17, 18, 21, 24, 25, 26, 30, 31, 33, 35, 37, 38, 41, 43, 44, 46, 47, 49, 50, 51 |
| 28 | — | — |
| 29 | 18 | 5, 6, 8, 11, 12, 13, 15, 16, 20, 22, 24, 26, 29, 30, 33, 35, 38, 39, 41, 42, 44, 46, 47, 48, 50, 51 |
| 30 | 8, 9, 10, 11, 12, 13, 14, 16, 17, 18, 20, 21, 22 | 6, 24, 26, 28, 30, 31, 33, 34, 36, 37, 39, 41, 44, 47, 49, 50, 51 |
| 31 | — | — |
| 32 | 6, 7, 8, 8, 9, 10, 11, 12, 13, 13, 14, 15, 16, 17, 18, 18, 19, 20, 21, 22, 23, 24, 25, 26, 26, 27, 28, 29, 31, 32, 33, 34, 35, 36, 37, 39, 40, 41, 42, 43, 44, 47, 49, 50, 52 | 5, 6, 7, 11, 12, 15, 22, 24, 25, 28, 29, 30, 33, 34, 37, 39, 42, 43, 44, 46, 48, 49, 50, 52 |
| 33 | — | — |
| 34 | 5, 6, 7, 8, 9, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 32, 33, 34, 35, 36, 37, 38, 39, 41, 42, 43, 44, 48, 49, 50, 51, 52 | 5, 7, 8, 11, 12, 13, 15, 16, 17, 18, 20, 22, 25, 26, 28, 29, 30, 30, 31, 31, 32, 33, 35, 37, 39, 42, 44, 46, 46, 47, 48, 50, 52 |
| 35 | 6, 6, 7, 8, 9, 10, 11, 12, 13, 13, 14, 14, 15, 15, 15, 16, 17, 17, 18, 18, 19, 20, 21, 22, 23, 24, 24, 25, 26, 26, 26, 27, 28, 28, 29, 30, 30, 31, 31, 32, 33, 34, 35, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52 | 5, 6, 8, 11, 12, 12, 14, 17, 18, 20, 20, 21, 21, 22, 23, 24, 28, 29, 30, 31, 33, 34, 34, 35, 37, 37, 38, 39, 39, 41, 41, 43, 43, 44, 46, 47, 48, 49, 50, 51, 52 |
| 36 | 6, 7, 9, 10, 11, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 24, 25, 26, 28, 29, 31, 32, 33, 34, 35, 36, 38, 47, 50, 51 | 6, 7, 9, 10, 11, 12, 13, 14, 17, 22, 24, 26, 28, 29, 30, 33, 34, 37, 39, 41, 42, 42, 44, 44, 45, 45, 46, 47, 48, 51 |
| 37 | 7, 7, 8, 9, 12, 13, 13, 14, 16, 17, 18, 43 | 5, 5, 6, 6, 9, 12, 16, 17, 20, 21, 21, 22, 22, 24, 25, 25, 26, 27, 28, 29, 29, 33, 33, 34, 35, 35, 36, 37, 37, 39, 41, 41, 43, 44, 46, 48, 48, 50, 51, 52, 52 |
| 38 | 7, 8, 9, 11, 12, 13, 14, 15, 16, 17, 18, 22, 23, 24, 25, 26, 29, 30, 31, 33, 34, 35, 38, 39, 41, 42, 44, 47, 48 | 5, 6, 20, 37, 46, 50, 51, 52 |
| 39 | 6, 6, 7, 7, 8, 9, 9, 10, 11, 12, 13, 13, 14, 14, 15, 15, 16, 16, 17, 18, 18, 19, 20, 21, 22, 23, 23, 24, 24, 25, 25, 26, 26, 27, 27, 28, 29, 29, 30, 31, 31, 32, 32, 33, 34, 34, 35, 36, 37, 38, 40, 41, 42, 43, 43, 45, 46, 47, 47, 48, 48, 49, 49, 50, 51, 52, 52 | 11, 12, 22, 37, 38, 40, 42 |
| 40 | — | — |

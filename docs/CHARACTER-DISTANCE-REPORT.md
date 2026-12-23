# How different are two wrestlers? · Version 278

An eight-season mixed office saw 188 men and 75 women on average, including unsigned talent.<br>
Within a career, 6.78% of the men and 16.41% of the women had a near-twin.<br>
Look back three careers and those figures rise to 20.89% and 42.22%.<br>
Write 20 more jobs first. The estimate roughly halves both rates. The score agreed with 28 of 40 file judgments.<br>
For the next generator, aim below 4% and 10% within a career and below 12% and 25% across three, men and women respectively.

## How often a file feels familiar

| Eight-season sample | Men | Women |
|---|---:|---:|
| Wrestlers available in 200 offices | 37,665 | 15,000 |
| Per career, mean (range) | 188.33 (153–228) | 75 (75–75) |
| With a near-twin in the same career | 2,554 · 6.78% | 2,461 · 16.41% |
| With a near-twin in the previous three careers | 7,744 of 37,064 · 20.89% | 6,238 of 14,775 · 42.22% |
| Mean affected per office, same / previous | 12.77 / 39.31 | 12.31 / 31.66 |

Every career had at least one local pair in each division. The smaller division has nearly as many affected people in absolute numbers. A recurring role is particularly easy to recognize there. Only eight of the ten shared women's paintings were used. Two require a mask, which the women's billing templates do not generate. The same picture recurred by the eighth woman at the median, against the 45th man.

**What repeats first?** In creation order the median second man repeated a side and build. The second woman repeated the veteran background by construction. Side, build and style repeated by the third woman. For details a writer can change, the childhood opening repeated at file four in both divisions, the previous job at five for men and four for women. A complete biography repeated in 153 men's pools and 63 women's pools. No billing repeated within a career. The game already protects those names.

| Seen across all 200 offices | Distinct men’s values | Distinct women’s values | Median file with first repeat, men / women |
|---|---:|---:|---:|
| Legal name | 6,856 | 4,919 | None / none |
| Billing | 15,544 | 9,375 | None / none |
| Side | 2 | 2 | 2 / 3 |
| Source | 3 | 2 | 2 / 2 |
| Build | 3 | 2 | 2 / 3 |
| Age in years | 23 | 23 | 6 / 6 |
| Hometown | 427 | 426 | 10 / 11 |
| Style | 5 | 5 | 3 / 3 |
| Ring, Talk, Look triple | 1,494 | 1,080 | 30 / 26 |
| Painting, including named cast | 82 | 8 | 45 / 8 |
| Trade hook, including cast | 24 | 10 | 5 / 4 |
| Childhood opening, including cast | 22 | 8 | 4 / 4 |
| Complete biography | 15,434 | 6,329 | 135.5 / fewer than half repeated |
| Two program lines together | 760 | 640 | 33 / 28 |

## What a player sees

The [draft](../packages/web/src/main.ts) leads with billing, side, the women's division badge, grades (numbers on Easy, bands otherwise), Star Power and potential. A wider table also shows age and Look. Opening a file adds the portrait, size, work, home and life story. A trade comes back in the introduction to the first booking. The comparison uses the first Office estimates of Ring, Talk and Look for everyone. The draft uses the territory's grades, so these can differ. Star Power, rank and potential can change with the booking office. I left them out of identity.

| Trait | How it is made | Available variety and where it registers |
|---|---|---|
| Legal name | [Names](../packages/engine/src/gen/names.ts), drawn without replacement within the territory | 86 men's or 65 women's first names × 80 surnames. 6,880 or 5,200 combinations before exclusions. Office detail unless billed under it. |
| Ring name | [Men](../packages/engine/src/gen/ring.ts), [word lists](../packages/engine/src/gen/naming/ring-names.ts) and [women](../packages/engine/src/gen/women-ring.ts) | Seven men's forms, including 59 nickname or moniker entries, 12 titles, 31 nouns and masked or regional identities. Four women's forms with 23 nicknames, four titles and ten monikers. Eligibility and blocked combinations limit the products. First on every bill. |
| Side and division | [Draft](../packages/engine/src/gen/draft.ts) and [arrivals](../packages/engine/src/sim/tick.ts) | Two sides, face and heel, using estimated fit and roster balance. Two divisions. The mixed pool has 22 men and six women. The regular new sandbox uses the men's recipe. |
| Build | [Profile](../packages/engine/src/gen/profile.ts) from stable draws, constitution and athleticism | Ordinary men 66–81 inches, 170–400 lb, three size bands. Women 61–72 inches, 115–190 lb, two portrait builds divided at 140 lb. The file shows measurements. Special attractions can exceed these limits. |
| Age and source | [Character](../packages/engine/src/gen/character.ts) and [veteran development](../packages/engine/src/gen/veteran.ts) | Three wrestler sources. Veterans start at 25–40, graduates 18–24 and other recruits 20–30 before rounding. Women in this recipe start as veterans or arrive from school. |
| Hometown | [Cities](../packages/engine/src/gen/naming/cities.ts) and profile | 426 cities, with a 60% regional draw and a national draw otherwise. The mask substitutes Parts Unknown. Printed beside the measurements. |
| Ring style | Profile from starting traits, weight and seeded noise | Five styles, technical, brawler, power, aerial and all-rounder. File, booking introduction and program. |
| Grades | [Derivation](../packages/engine/src/gen/derive.ts) then [letter bands](../packages/engine/src/core/grades.ts) | A continuous 0–100 scale. The three prominent scouting grades have 15 bands each, up to 3,375 triples. Face and heel ability also shape the side. |
| Background and biography | [Biography](../packages/web/src/biography.ts) and [cast](../packages/web/src/cast-biographies.ts) | 17 written lives. Otherwise eight childhoods × ten jobs × three school or four other lessons × five motives. That is 1,200 or 1,600 combinations per style before masks. Five style endings, one fixed veteran sentence, three mask origins. The job supplies both the short hook and a sentence. |
| Portrait | [Assignment](../packages/web/src/portraits.ts) and [image index](../packages/web/art/portraits/derived/index.json) | 68 men's and ten women's shared portraits, 17 named wrestlers, one named booker and four staff stand-ins. Match division, mask, build and age, then favor less-used pictures. The same painting in two sizes counts once. |

## A distance for a booking decision

Compare within a division. Charge 24 points for another portrait, 18 for another billing (nine if the last word matches), 14 for style, 12 for the old job, nine for side, eight for build, four each for age, town and grades, and three for the childhood sentence. Divide by 100. Use zero for equal features. Half the build points compare body class, two compare height across eight inches and two compare weight across 80 lb for men or 40 lb for women. Scale age across 12 years and average the three absolute grade differences across six bands. Cap each difference at its full weight. The name and face are how a player finds a file again. Style and the job follow a wrestler onto a card. Count a repeated job once even though its sentence appears again. A distance through 0.36 flags a near-twin, through 0.65 means similar and above that means different. Cross-division comparisons are excluded.

**Worked example.** Otis Colter and “Lucky” Hal Sawyer share a portrait, side, all-round style, heavy build and bowling scorebook. Different billings cost 18. Different towns and childhoods add seven. Six years add two. Four inches and 50 lb add 2.25. Grade gaps of one, five and four bands add 2.22. The total is 31.47 points, or 0.315. The files felt like the same person despite the new billing.

## Check against reading the files

I chose 20 pairs per division by shared billing, portrait, style, trade, age or hometown, plus contrasts. I read the billing and physical details, portrait identity, grades, program lines and story elements, then recorded [the judgments](../design/character-distance/judgment.json) before coding the score. [All 80 files and scores](../design/character-distance/pairs.json) include the reasons. The labels describe resemblance, not an assertion about who a wrestler really is. This is one reader's deliberately difficult sample, not a player survey or a prevalence estimate.

| File judgment | Score says same | Similar | Different |
|---|---:|---:|---:|
| Same person | 6 | 3 | 0 |
| Similar | 4 | 13 | 2 |
| Different | 0 | 3 | 9 |

Agreement was 28/40, 14/20 in each division. Six of ten flagged pairs looked like the same person. Three of nine such judgments fell outside the cut. No miss crossed both boundaries.

- **Lorraine Carver twice, 0.611.** The name, technical style and opening line matched. The new picture, build and side pushed the score well beyond the near-twin line. A distinctive repeated introduction deserves attention.
- **Dmitri Volkov and The Masked Panther, 0.479.** Similar on paper, different on the bill. A mask and Parts Unknown change how the act reads even when the work and trade agree.
- **The Crimson Defender and Mr. Mystery, 0.765.** Opposite sides and different styles outweighed a shared mask routine, hometown and laundry story. I read those repeated details as similar.

## Writing that would help most

| New material | Men, local / previous | Women, local / previous |
|---|---:|---:|
| None | 6.78% / 20.89% | 16.41% / 42.22% |
| 20 additional jobs | 3.20% / 10.27% | 8.81% / 22.56% |
| 16 additional childhoods | 6.20% / 19.22% | 14.85% / 38.85% |
| Both sets | 2.72% / 8.77% | 7.30% / 18.99% |

Give each of the ten jobs two distinct alternatives. Each needs a two-to-five-word introduction and one sentence of about 15–20 words. Allow roughly 400–500 words. Pick occupations that produce a different memory, such as a ferry ticket collector and a piano mover. A second pass could add two alternatives for each of the eight childhoods, about 250–320 words.

This estimate splits each existing choice into three equally likely, independently seeded variants in the comparison only. It assumes the new details are as different as the old ones. The score gives a trade four times the weight of an opening sentence because the trade also appears at first booking. That choice favors jobs. Use a fresh unscored set of files to see whether readers notice the gain. The exercise does not measure enjoyment or solve the small portrait pool.

## Reproduce

Run `pnpm exec tsx packages/cli/src/character-distance.ts` at the repository root after the frozen install. The run took 5 minutes 8 seconds on Node 22.23.5. The [men's data](../design/character-distance/men.json) and [women's data](../design/character-distance/women.json) contain per-career counts, first repeats, writing trials and the seeds that ended early. The command reads the pre-recorded labels and regenerates the evidence without changing the game.

Use mixed development recipe 3 so both divisions share an office. Start at seed 1 with the office draft, default economy, balanced booking, mixed roster style and Version 278 match rules. Let the default staff run the office. Keep the first 200 careers that reach week 416. Of seeds 1–275, 75 ended early. These estimates describe careers that last eight seasons. The ordinary recipe 4 sandbox has a different pool.

An encounter is a file available for inspection. Include all 28 draft candidates and every new name in the Office pool or roster, once per ID per seed. Do not count staff. Order by arrival week then creation ID, using week zero for the draft. This measures exposure if the player checks every candidate. Use the first Office grades and the original billing. Assign paintings in the game's creation order including expired prospects. The shared face is identified by the painting key, with no visual credit for two different paintings that happen to look alike.

Mark both people in a qualifying local pair once, even with several matches. For prior careers mark only the current person if any of the previous three complete offices had a match. The first three offices have no full comparison window and are excluded from that denominator. The label sample is separate from the prevalence count.

## Questions for the owner

1. **What should count as meeting a wrestler?** Keep the full pool as the stress test and add a signed-roster measure for everyday play.
2. **Should the same name survive a new face and history?** Treat an exact name plus the same opening line as a repeat worth reviewing, even if the score passes.
3. **Where should the first writing go?** Commission the 20 jobs first, then test them with readers using unseen files.
4. **How should the smaller division gain variety?** Add unmasked portraits in both builds before producing more masked ones. The current women's names never select the masked paintings.
5. **What should block a generator release?** Require the four targets above and a second blind set of at least 40 pairs, with at least 80% agreement in each division before relying on the score alone.

The script, `packages/cli/src/character-distance.ts`, and its test are on the branch `queue/q7-character-distance`. Only this report and its evidence are on `main`.

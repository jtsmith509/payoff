# Q9 · Stop the writing repeating itself

**Lane** Build · **Branch** `queue/q9-no-repeats` · **Version** 283 · **Decision** I416 · **Browser checks** 830–839

## Why

The owner's playtest: "Our stories are repetitive, and some are bland, and some are weird." The same goes for wrestler bios. Part of that is writing, which is being handled separately. The rest is how the page picks its lines.

Measured at Version 278, on 60 new promotions of 28 wrestlers and 20 booker-run years:

| | Today |
|---|---|
| Wrestlers whose background holds "Years on the road have done little to change that early enthusiasm." | usually all 28 |
| Habit lines for each ring style | 1, so every brawler has the same one |
| Backgrounds that share three or more sentences with others on the roster | all |
| Wrestlers who share a program line with someone on the roster | 87% |
| Road weeks led by one of the same four headlines | 80% |
| Road weeks whose story is set in Port Quinlan | 71% |
| Road stories with "It ended the same way" | all |

## Read first

- `packages/web/src/biography.ts` and `cast-biographies.ts`
- `packages/engine/src/gen/profile.ts`, from `STYLE_LINES` to `wrestlerProfile`
- `packages/web/src/courier.ts`: `storyNight` and `loopLead`, with I407 in `docs/DECISIONS.md` and backlog 127
- In `main.ts`: `profileOf`, `backgroundOf`, `draftWrestlerFile`, `weekHeadline`, `frontHeadline`

## What to build

**Bios and program lines**

1. **Deal the lines out.** Within one promotion, no two wrestlers share a line while its list still has an unused one. After that, spread the repeats as evenly as the list allows. This covers the program's style, manner, mask, role and giant lines, and each part of the background.
2. **Leave a line out sooner than print it on everyone.** Remove the "Years on the road" sentence. Give each style's single habit line to one wrestler in the promotion and nobody else.
3. **A person's text belongs to them for good.** It stays the same when others join, leave or retire, and after a save and reload. The draft file and the roster file agree. A turn may still change the manner line, as today, even if that makes a match with someone else's.

**The Courier's road story**

4. **A different headline.** Never the same wording two road weeks running. Among the wordings that are true this week, use the one that has waited longest.
5. **A different town.** Prefer a town that didn't lead either of the last two road stories. Keep today's order (sold out, best main event, biggest crowd) among those. Whatever the opening sentence claims must be true of that night, so it needs one more opening, for a night that was none of the three.
6. **"It ended the same way…"** appears in at most one road story in three, never two running. The results below it already say "all week".
7. **An old paper stays as printed.** Reopening a past week shows the headline and story it had that day, also after a reload and after its week is archived.

## Decided already

- Bios and program lines in saved careers change once, with this version. Hometown, height, weight, style and every result stay the same for every seed.
- The 17 established wrestlers keep their written biographies.
- With lists this short, backgrounds will still repeat some sentences. New writing comes in a later job, so leave the lists as plain data that's easy to add to.

## Not in this job

New bios, new headlines or a new voice for the paper. How often the booker ends a road main event with a steal or a disqualification.

## Files

`biography.ts`, `courier.ts`, their call sites in `main.ts`, `packages/engine/src/gen/profile.ts` (the lines only), their tests, `smoke.cjs`, and the docs below. Backgrounds lose about 30 words, so lower the length limit in `biography.test.ts` to match.

## You decide

How the lines are dealt, where the past stories are read from, and the wording of the one new opening.

## Ask

Anything that changes a result, a number on a wrestler's file, or a saved field that already exists. Adding an optional saved field is fine.

## Done when

- Each numbered item has a unit test or browser check that failed before the change.
- The same measurements are in the report, before and after, and meet these:
  - no program style line is shared while that style has eight wrestlers or fewer;
  - no background sentence appears on more wrestlers than an even deal would give it;
  - no road headline wording runs twice in a row;
  - no town leads more than 40% of a year's road stories, or three in a row.
- A career saved at Version 278 loads and plays on, and its old weeks open.
- `pnpm check` and the whole browser suite pass.
- I416 is in `docs/DECISIONS.md`, and backlog 127 and 129 are current.

# Backlog: designer ideas for after M1a

Ideas the designer has raised for later. Not in M1a scope (brief §1); each needs design work before it becomes a step.

## 1. Era attributes as letter grades (raised 2026-11-28)

Each era (and possibly each territory or promotion) carries letter-graded attributes describing its audience, for example:
- **Suspension of Disbelief:** how much the crowd buys the work as real (kayfabe strength).
- **Crowd expectations:** how much the audience values Physicality, Storytelling, Persona, heat and finishes.

These would weight existing formulas (e.g., the phase grade weights in match quality, the appeal terms, buzz from finishes) by era, so the same wrestler draws and rates differently in different eras. They also give the news media and inbox (design doc §23) data to talk about.

## 2. Show time as a limiting resource (raised 2026-11-28)

Every show gets a fixed running time, set by era, promotion size and show type (house show vs TV vs big show). The booker must fit everything into it:
- match lengths (which already drive quality through t_opt and stamina, spec §4.6);
- segments: interviews, announcer segments, backstage segments, promos.

The booker allocates minutes and can't go over. This turns time into a real tradeoff alongside focus, production and hype (spec §4.7), and gives backstage segments a real cost and value.

## 3. A first-class name and place generator (raised 2026-11-28; started in parallel with step 8)

The generator should produce high-quality, varied, never-nonsensical names: people (coherent first and last names, e.g. never "Jose Wong"), ring names, nicknames, arena and venue names, promotion names, show and event names, and match and feud names. Rules:
- Never use real people or real organizations (no real wrestlers, promoters, promotions or named arenas).
- Invented organizations and regions are fine; real cities may be used.
- Not repetitive across a world or across worlds.

Status: being built as a standalone module (`packages/engine/src/gen/naming/`) on branch `feature/naming-generator`, to be reviewed by the designer and then wired into world generation (replacing `gen/names.ts` and the fixed fictional town names, O27).

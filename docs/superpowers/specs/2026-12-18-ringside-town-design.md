# What the town thought (B08)

The owner approved this design and the difficulty ruling for Version 238. Sources are BACKLOG 100, the Ringside Audit p. 7, the Next-Round notes B08, T07 and T11, D158, D183, I239, I245, I367, I368 and I370.

## Why

Millbrook's Armory drew 1,720. The crowd's taste scales the cost of the finishes by 1.5×. Neither figure tells the promoter whether interest rose or fell. The game already settles buzz once a week in each town, after the house has paid.

## Goals

- Put one sentence beneath the house in the existing night detail. Use the same detail from the Courier and past results. Leave the booking forecast alone.
- Give the direction of the town's actual change over the week. When the finishes cost buzz, distinguish that cost from the whole week's result. “The finishes cost Millbrook some buzz, but interest still rose for the week.” “The finishes hurt, and Millbrook lost ground this week.” “Interest in Millbrook held steady this week.”
- Easy hears from the first visit. Normal hears from the fourth completed night in that town, counting this one. Hard keeps Stan's existing words alone. Reading the town later leaves the first three nights as they were.
- Let past weeks keep what was known on the night through reload and archiving. Leave an old or rebuilt report without the line.

## Non-goals

Page only. No new rule for buzz, attendance, winners, money, repeats, promises or return dates. No new action, screen or forecast. Leave the engine version alone. No individual blame, estimate of lost ticket sales or use of a loop total as evidence in one town.

## Approaches considered

The next visit could show the effect, but that makes the promoter wait and leaves the final week out. The night detail already opens from the town and date in the paper. Keeping the observation there means it travels with the actual decision.

## Design

Join the finished night's town ID to that week's town summary. Compare the recorded buzz before and after. Give no verdict for a missing or ambiguous town result. A cancellation or a town without a show earns no line.

For a complete set of that show's actual results, use the engine's townFinishCost with the existing constants, the announcer's Damage Control and the town's Smart grade only where the style rules apply. If the evidence is incomplete or the weekly limit could mask the cost, report the direction alone. Keep just the direction and whether a cost can be named. Never rerun a week or look up today's buzz to fill a gap.

## Constraints

Follow AGENTS.md. Use Node 22 and pnpm 10. Keep 1952 wording, readable text at 320, 390 and 430 px in both palettes, visible focus and 44×44 controls. Preserve the saved October 25 card and the clean fourth alternative. Compare gameplay separately from optional report facts.

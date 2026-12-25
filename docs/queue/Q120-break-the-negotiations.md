# Q120 · Break the salary negotiations

**Lane** Test · **Branch** `queue/q120-break-the-negotiations` · **Version** none · **Decision** none

## Why

The owner: "We need to really make sure the logic and AI for negotiating salaries is really, really good. This is a massive problem in games like Madden, where developing algorithms for rational behavior by AI athletes and AI management is very challenging." It's [backlog 212](../BACKLOG.md). You didn't write these rules, so you're the right one to attack them.

## What to find out

Play the renewals, raises, signings and releases as somebody trying to cheat, then as somebody watching for nonsense. Read `packages/engine/src/econ/payroll.ts`, the renewals in `packages/engine/src/sim/tick.ts` and `renewalPolicy` in `packages/engine/src/ai/owner.ts` first.

**Tricks a player could learn.** Measure each against an owner who always pays the ask:

1. Always counter by the same amount. Which cut saves the most over a career?
2. Cut only the points, or only the guarantee. The gap weighs both halves the same, whatever each is worth in dollars.
3. Beat a man for a month before his deal ends, then renew him cheap.
4. Sign risers early and never offer a raise.
5. Let him go and sign him back from the free agents.
6. Reload and try another counter until one takes. The same counter always gets the same answer, but a different one may not.
7. Anything else you find.

**Things no sane wrestler or promoter would do.** Count how often each happens:

8. He leaves for good over a dollar. By the formula, a counter a dollar under the ask is refused about 12 times in 100, and a refusal ends the talks.
9. His ask ignores what's around him: his place on the card, the title, a rival office that wants him, how long he's been there, what a man beside him earns.
10. The office signs somebody it can't afford or won't use, lets a star go it could have kept, or pays an old man on the slide as if he'd never slip.
11. An ask jumps or falls by more than half in a year with nothing on the page to explain it.

## How

A headless study in `packages/cli/src/pay-tricks.ts`, run by `sim paytricks`. At least 40 careers of four years for each trick, the same seeds for each, started with a new game's full rules (`NEW_GAME`; `packages/cli/src/pay-harness.ts` and `opening-pay-harness.ts` are models). Report payroll as a share of the gate, profit, cash, people lost, roster strength and the best Classic, with the spread as well as the middle.

Start from `origin/main`. Deliver `docs/PAY-TRICKS-REPORT.md`: the answer first, a table of tricks from worst to least, three real negotiations told week by week, then what you'd change. Each change says what it fixes, what it might break and how to test it.

## You decide

The strategies, the counts and what "sane" means, as long as you say so.

## Ask

Nothing. Don't change a rule: the owner sees the numbers first.

## Done when

- Every trick above has a number and its spread, from the same seeds.
- Every "never" has a count, with one real case and how to see it again.
- A second run gives the same file.
- `pnpm check` passes.

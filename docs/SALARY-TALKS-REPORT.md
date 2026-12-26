# Salary talks, before and after

**Nobody walks out over a dollar any more, and no way of haggling beats paying a wrestler what he asks.** The best of the old tricks, reloading a refused offer and trying again, was worth $41,067 over four years. It now ends $3,808 behind.

Engine 0.80.0, Version 389 (I523). The rules are in [the proposal](SALARY-TALKS-PROPOSAL.md) the owner approved (D253, D257). [The first trick hunt](PAY-TRICKS-REPORT.md) is what they answer.

## Against the targets

The same 121 territories before and after, seeds 1–41 and 101–180, four years each. Every other choice is the office's own.

| | Before | The target | After |
|---|---|---|---|
| Talks ended by $1 | 17.1% (608 of 3,553) | 0 | **0 of 3,646** |
| Reloading against paying the ask | +$41,067, ahead in 94 of 121 | within $5,000, ahead in 55 of 100 at most | **−$3,808, ahead in 58 of 121** |
| Haggling every time against paying the ask | about even | about even | **−$3,808, the same 58 of 121** |
| Affordable top-three stars the office loses | 33 of 165 | 5% or fewer | **0 of 151** |
| Weekly payroll, paying the ask | $12,158 | within 3% | **$12,200** (+0.3%) |
| Weekly payroll, the office left to itself | $11,839 | within 3% | **$12,059** (+1.9%) |
| Four-year profit, paying the ask | $103,287 | within 3% | **$108,866** (+5.4%, well inside the noise) |
| Four-year profit, the office left to itself | $116,085 | within 3% | **$103,828** (−10.6%): missed |

Differences between two policies are medians across territories. Payrolls and profits in the last four rows are averages.

**The miss is real.** An office left to run itself pays its wrestlers $47,000 more over four years than it did and takes $33,000 more at the gate, so it ends about $12,000 worse off [−$20,700, −$3,700]. It used to lose 23% of its men at renewal, 738 of them over an offer it had cut too far, and lived off cheaper replacements. It now loses 17%, none of them over an offer, and keeps every star it can afford. Making that pay is a question about what a good roster is worth, not about how talks go: see the last section.

## The trick hunt, again

Twenty-one ways to beat the talks, each against paying the ask in the same territory. Median gain over four years, with a 95% range, and how many territories came out ahead.

| Policy | Gain | Ahead, of 121 |
|---|---:|---:|
| Hire a youngster every year, never give a raise | +$5,719 [−$808, +$11,674] | 71 |
| Never give a raise | +$4,451 [−$5,631, +$12,514] | 66 |
| Beat him first: he loses for four weeks before the talks | +$78 [−$10,644, +$7,210] | 61 |
| Offer 5% less | +$69 [−$4,872, +$4,855] | 61 |
| Haggle only with men who like it here | $0 | 39 |
| Offer 1% less | −$1,042 [−$9,032, +$5,602] | 59 |
| Let him go and hire him back | −$1,473 [−$7,182, +$4,833] | 58 |
| Offer a dollar less | −$1,524 [−$6,987, +$1,336] | 55 |
| Cut only the check, by 19% | −$1,728 [−$6,587, +$3,523] | 57 |
| Insult everybody: 30% less | −$2,312 [−$8,282, +$8,537] | 59 |
| Beat every raise down to the last price | −$3,245 [−$11,737, +$1,960] | 53 |
| Half the check and a bigger share | −$3,763 [−$9,379, +$2,526] | 53 |
| Open at the lowest offer nobody walks out over (also 15% less, 20% less and both ways of reloading) | −$3,808 [−$11,961, +$5,760] | 58 |
| Cut only the share, by 19% | −$4,616 [−$12,482, +$5,760] | 57 |
| Say no to every raise | −$5,506 [−$12,486, +$2,848] | 50 |
| Hire a youngster every year, give the raises | −$6,002 [−$14,129, +$3,463] | 52 |
| Offer 10% less | −$7,043 [−$15,110, −$1,270] | 47 |

Five of them share a line because they are now one policy. However he's pushed, he names the same last price, and there's nothing left to reload.

Nothing at the top of the table clears its own range. Never giving a raise was worth $18,700 on average under the old rule and is worth $3,600 now. It's the one to watch.

## What a last price is

- It sits 6.4% under his ask on average, and between 2.9% and 10.3% under for eight men in ten. A sour man gives less, a contented one more, and a man you've beaten down before less again.
- Haggling isn't free. After the first year, men who are always beaten down ask for 5.0% more than their Drawing Power alone would bring. Men who are paid what they ask, 2.3% less. The haggler ends up paying a little more for the same men.
- Of 3,556 insults, 1,803 ended the talks that day.

## What it doesn't fix

**Insulting everybody costs almost nothing.** A promoter who offered 30% less to every man lost half of them and still finished about level. That isn't about the talks: a cheap crew sells nearly as many tickets as a good one, because only the top two or three matches fill a hall. Codex measured it separately in the cheap roster report (Q125, backlog 227), and it's the next money rule to design.

## How it was run

`pnpm -s sim paytricks --seeds 1-41` and `--seeds 101-180`; `PAYTRICKS_BEFORE=1` plays the old rule, and `PAYTRICKS_ONLY` picks policies. 2,783 careers under the new rules and 1,058 under the old. Fourteen of the old rule's eighteen policies were played on seeds 1–41 only. Ranges are bootstrapped over territories. One setting was tried and thrown out on the way: letting every week left short count against the promoter, whether or not he had the money, cost about $11,000 and folded three offices in four years.

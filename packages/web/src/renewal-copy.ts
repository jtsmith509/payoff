/**
 * A contract renewal's words (D208). The screen shows the deal, the ask and the booker's advice; how renewals work is in
 * the help card. The advice gives the office's real reason (the engine's renewal policy), so it can't contradict the
 * numbers beside it. Pure, so the wording is tested.
 */
import { offerablePoints, type DealTerms } from '@payoff/engine';
import type { HelpSection } from './help-copy';

interface Pronouns { readonly he: string; readonly him: string; readonly his: string; readonly He: string }
type Proposal = { kind: 'accept' } | { kind: 'let_go' } | { kind: 'counter'; guarantee: number; points: number };

/** Whether what's written in is his ask: the points are asked to the thousandth, and read and offered to the hundredth. */
export const isTheAsk = (ask: DealTerms, offer: { readonly guarantee: number; readonly points: number }): boolean =>
  offer.guarantee === ask.guarantee && offerablePoints(offer.points) === offerablePoints(ask.points);

/**
 * The booker's advice. The office lets a wrestler go only when it is losing money, its cash is under its buffer, and his
 * draw for what he'd cost at his ask is below the roster's middle (engine `ai/owner.ts`), so that is what he says.
 */
export function renewalAdvice(p: Proposal, x: Pronouns, dollars: (cents: number) => string, points: (p: number) => string, full?: 'cap' | 'limit'): string {
  // With nothing left to promise, that's the reason, whatever the books say (I525).
  if (p.kind === 'let_go' && full) return full === 'cap' ? `There's no room for ${x.him} under your cap. Raise it, or let ${x.him} go.` : `There are no points left to give ${x.him}. Let ${x.him} go.`;
  if (p.kind === 'accept') return `Sign ${x.him}. We can carry it.`;
  if (p.kind === 'let_go') return `Let ${x.him} go. We're losing money, and for what ${x.he} costs ${x.he} draws less than most of the roster.`;
  return `Offer ${dollars(p.guarantee)}/week and ${points(p.points)} points.`;
}

const weekly = (cents: number, dollars: (cents: number) => string) => (cents === 0 ? 'no change' : `${dollars(Math.abs(cents))} a week ${cents < 0 ? 'less' : 'more'}`);

/** The weekly payroll change at the ask, as a figure, with what this week's other renewals already changed. */
export function payrollLine(change: number, committed: number, dollars: (cents: number) => string, at = 'the ask'): string {
  return `Payroll at ${at}: ${weekly(change, dollars)}${committed ? ` · other renewals this week: ${weekly(committed, dollars)}` : ''}`;
}

/** The renewal's help card. */
export function renewalHelp(o: { term: number }): HelpSection[] {
  return [
    { title: 'Points', text: 'Points are a wrestler\'s share of each night\'s payoff, on top of the weekly guarantee.' },
    { title: 'Letting a wrestler go', text: 'A wrestler you let go works this week as advertised, on the old deal, and leaves at the end of it. A champion who leaves vacates the belt.' },
    { title: 'Offering less', text: 'A wrestler offered less than the ask takes it or leaves. Turned down, the offer ends the same way as letting the wrestler go. The office\'s read of the chance is under the offer.' },
    { title: 'The term', text: `A new deal runs ${o.term} weeks.` },
  ];
}

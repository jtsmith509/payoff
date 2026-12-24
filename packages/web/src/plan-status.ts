import { BLOWOFF_MIN_MEETINGS, type WeekCards } from '@payoff/engine';
import { payoffProblem, type PayoffProblem } from './book-feud';
import { namesFor } from './contracts';
import type { Plan } from './plans';
import { board } from './screens/board-page';

/**
 * The Office's top line on Easy (the Office's plans, said once): the plan followed and where it stands, with its fix
 * only when it's behind. The checkpoint's figures live in the plan's card at the Office, not here.
 */
export type CheckState = 'ahead' | 'on' | 'behind' | 'lost';

const WORDS: Record<CheckState, string> = { ahead: 'on track', on: 'on track', behind: 'behind', lost: 'out of reach' };

export function planStatus(name: string, state: CheckState | null, fix: string | null): string {
  if (!state) return name;
  const line = `${name} · ${WORDS[state]}`;
  return state === 'behind' && fix ? `${line}. ${fix}` : line;
}

/** Sentences joined with one space, each closed with a full stop unless it already ends a sentence. */
export const sentences = (...parts: (string | null | undefined)[]): string =>
  parts.filter((p): p is string => !!p).map((p, i, xs) => (i < xs.length - 1 && !/[.!?]$/.test(p) ? `${p}.` : p)).join(' ');

/** The Office knows this week's departures after renewals. The saved world knows completed dates.
 * During a build the owner's slots replace the proposal, card by card. */
export function payoffLimit(a: string, b: string, start: number, end: number, cards?: WeekCards, countLoop = false): PayoffProblem | null {
  const g = board.game!, now = g.world.week + 1;
  const desk = board.lastOwnerView?.calendar.week === now ? board.lastOwnerView : null;
  const works = (id: string) => (['loop', 'big'] as const).some(k => {
    const build = board.builds.week === now ? board.builds[k] : undefined;
    // A match that pays down an outstanding meeting already has a date reserved.
    const extra = (pair?: readonly string[]) => pair?.includes(id) && !(countLoop && k === 'loop' && pair.includes(a) && pair.includes(b));
    if (!cards && board.touched(build)) return build.slots.some(x => extra(x?.wrestlers));
    const bill = cards ?? g.answers.cards ?? (board.step?.kind === 'decision' && board.step.decision.kind === 'cards' ? board.handoffBase(board.step.decision) : null);
    return bill?.[k]?.matches.some(m => extra(m.wrestlers));
  });
  let first: PayoffProblem | null = null;
  for (const id of [a, b]) {
    const w = g.world.wrestlers[id];
    if (!w) continue;
    const leaving = desk?.roster.find(x => x.id === id)?.leaving;
    if (!w.attraction && !w.suspendedWeeksLeft && !w.awayWeeksLeft && !w.leaving && !w.pendingRetirement && !leaving) continue;
    if (namesFor(g.answers.owner, 'hire').includes(id)) continue;
    const issue = payoffProblem({
      ...(w.attraction ? { tour: w.attraction, booked: start > now && works(id) } : {}),
      ...(leaving ? { last: now } : w.leaving || w.pendingRetirement ? { last: now - 1 } : {}),
      suspended: w.suspendedWeeksLeft, away: w.awayWeeksLeft ?? 0,
    }, board.nameOf(id), now, start, end, board.wkNo);
    if (issue && (!first || issue.week < first.week)) first = issue;
  }
  return first;
}

/** Apply the same calendar to the chooser and the booker's pick, including a future start from the shortlist. */
export function reachableEnds(a: string, b: string, start = board.game!.world.week + 1): number[] {
  const now = board.game!.world.week + 1;
  return board.endOptions(a, b).filter(end => (start <= now || end - start >= board.C.BLOWOFF_MIN_WEEKS)
    && !payoffLimit(a, b, start, end));
}

/** Never suggest a past show or a date outside the pair's available Saturdays. */
export function nextPayoff(a: string, b: string, week: number, missed: number, available: number[], label: (end: number) => string): string | null {
  const next = available.find(w => w >= week && w > missed);
  if (!next) return null;
  const when = [`Saturday of week ${label(next)}`, `the Saturday show in week ${label(next)}`, `the Saturday bill in week ${label(next)}`];
  const call = [`Settle ${a} and ${b}`, `Give ${a} and ${b} a winner`, `Finish it between ${a} and ${b}`];
  return `${call[week % 3]} on ${when[(week + Math.floor(week / 3)) % 3]}.`;
}

/** Only the current save supplies dates. Historical plans and independent simulations have no live desk. */
export function payoffWarning(p: Plan, cards?: WeekCards): string | null {
  const g = board?.game;
  if (!g?.plans?.includes(p) || p.kind !== 'end') return null;
  const a = p.who[0]!, b = p.who[1]!, now = g.world.week + 1;
  const script = g.scripts?.find(s => !s.state && p.id === `script-${s.id}`);
  const program = board.programNow(a, b);
  const owed = !program && g.world.repeatRules ? BLOWOFF_MIN_MEETINGS : board.matchesOwed(program);
  const start = script?.start ?? Math.max(now, p.until - owed);
  const issue = payoffLimit(a, b, start, p.until, cards, !script && owed > 0);
  if (!issue) return null;
  const why = `Week ${board.wkNo(issue.week)} is out of reach. ${issue.why}`;
  if (issue.saveDate) return `This booking costs the week ${board.wkNo(issue.week)} payoff. ${issue.why} Save this week's date.`;
  const earlier = !p.headliner && reachableEnds(a, b, script?.start).find(end => end < p.until);
  if (earlier) return `${why} Move the payoff to week ${board.wkNo(earlier)} or drop the plan.`;
  if (!p.headliner && !script) {
    // Allow enough dates to start again even if the old pairing lapses during an absence.
    const dates = board.endOptions(a, b).filter(end => {
      const first = end - Math.max(board.C.BLOWOFF_MIN_WEEKS, owed);
      return end > p.until && first >= now && !payoffLimit(a, b, first, end, cards);
    });
    const next = nextPayoff(board.nameOf(a), board.nameOf(b), now, p.until, dates, board.wkNo);
    if (next) return `${issue.why} ${next}`;
  }
  return `${why} Choose another opponent or drop the plan.`;
}

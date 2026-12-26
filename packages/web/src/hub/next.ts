import type { Call, NextAction, WeekFacts } from './facts';

/** The results' way on, as the results page words it (continueLabel in main.ts). */
function resultsAction(r: WeekFacts['resultsNext']): NextAction {
  const on = (label: string, sub: string | null = null): NextAction => ({ label, sub, id: 'results-continue', act: 'continue' });
  if (!r) return on('On to next week ▶');
  switch (r.kind) {
    case 'week': return on(`On to ${r.name} ▶`);
    case 'review': return on(`Review ${r.name} ▶`, 'The year in review');
    case 'verdict': return on('See the season\'s verdict ▶');
    case 'ended': return on('See how it ended ▶');
    case 'back': return on('Back to this week ▶');
  }
}

/** The refused step, named on the week button (copy pass release 1): Fix the card, Fix the office, Fix the offer… */
export function faultLabel(key: string): string {
  if (key === 'owner') return 'Fix the office';
  if (key === 'cards') return 'Fix the card';
  if (key.startsWith('refusal')) return 'Fix the refusal';
  if (key.startsWith('renewal')) return 'Fix the offer';
  if (key === 'broadcast') return 'Fix the broadcast';
  if (key === 'error') return 'Fix the week';
  return 'Fix the broken finish';
}

/**
 * The week button's words for an owed call: "Answer {name}" for a wrestler, a verb for the calls with no one to name
 * (the final review: never "Answer Recovery"), else "Answer" and its title with a leading "The" in lower case.
 */
const answerLabel = (c: Call, f: WeekFacts): string => {
  if (c.who) return `Answer ${c.who}`;
  if (c.kind === 'renewal') return 'Answer the renewals';
  if (c.kind === 'refusal') return 'Answer the refusal';
  if (c.kind === 'recovery') return 'Settle the broken finish';
  if (c.kind === 'office' && f.office === 'changing') return 'Confirm office changes';
  return `Answer ${c.title.replace(/^The /, 'the ')}`;
};

/**
 * The week button (spec §4): its label, the line under it saying what pressing does or where it stops, and what it does,
 * in the engine's step order. The main event's own call is not counted as an owed answer; it has its own rows (Call the
 * main event, Finish card, Approve card, Run week). No state leaves it disabled: a blocked card says why
 * and goes there.
 */
export function nextAction(f: WeekFacts, calls: readonly Call[]): NextAction | null {
  if (f.results) return resultsAction(f.resultsNext);
  if (f.finished) return null;
  if (f.review) return { label: f.closing ? 'On to the close ▶' : 'On to the new year ▶', sub: null, id: 'review-continue', act: 'review' };

  if (f.fault) return { label: faultLabel(f.fault.key), sub: f.fault.message, id: 'week-answer', act: 'panel', panel: 'step' };

  // A plan stop's owed row (the 0.66.0 playtest (proposal A)) is worded by the planAsk branch below, as the button always
  // said it. Stopgap: proposal B's plan check replaces this.
  const owed = calls.filter((c) => c.stamp === 'owed' && c.kind !== 'call' && c.kind !== 'plans');
  const [first] = owed;
  if (first) {
    // Standing on the Office's page, the answer is what's in front of you (I524). Its own id, so the second half of a
    // double-click on Home's button never confirms an Office nobody has read (tapguard).
    if (first.kind === 'office' && f.officeShown && f.office !== 'changing') return { label: 'Confirm office', sub: null, id: 'week-confirm', act: 'panel', panel: 'step' };
    if (first.kind === 'broadcast' && f.airShown && !f.live) return { label: 'Put it on the air', sub: null, id: 'week-air', act: 'panel', panel: 'step' };
    // A question someone put to the promoter opens its letter in the Inbox (audit pass 2).
    const go = first.letter ? { act: 'letter' as const, letter: first.letter } : { act: 'panel' as const, panel: first.panel };
    return owed.length === 1
      ? { label: answerLabel(first, f), sub: first.line, id: 'week-answer', ...go }
      : { label: answerLabel(first, f), sub: `${owed.length} calls waiting`, id: 'week-answer', ...go };
  }

  if (f.planAsk && (f.step === 'run' || f.step === 'cards')) {
    return f.planConflict
      ? { label: 'Review conflict', sub: f.planConflict, id: 'week-answer', act: 'panel', panel: 'plans' }
      : f.classicAsk ? { label: 'Check the card', sub: 'Nothing left for the Classic', id: 'week-answer', act: 'panel', panel: 'plans' }
      : { label: 'Review plan', sub: null, id: 'week-answer', act: 'panel', panel: 'plans' };
  }
  // The broadcast, on the way out of Cards and at the run (I469): next, or set.
  const aired = f.broadcastSet ? 'Broadcast set' : null;
  if (f.step === 'run') return { label: 'Run week ▶', sub: aired, id: 'run-week', act: 'run' };
  if (f.cardsBlocked) return { label: 'Fix the card', sub: f.cardsBlocked.reason, id: 'week-card', act: 'card', focus: f.cardsBlocked.focus };
  if (f.call === 'open') return { label: 'Call the main event', sub: 'Pick the finish, or book every bout', id: 'week-call', act: 'panel', panel: 'call' };
  if (f.call === 'building') return { label: 'Finish card', sub: null, id: 'week-card', act: 'card' };
  // A shortlist or filter can be open while the whole proposal still belongs to the booker.
  const proposal = f.call === 'booker';
  return f.broadcastLater
    ? { label: proposal ? 'Approve the booker’s card ▶' : 'Approve card ▶', sub: 'Broadcast next', id: 'approve-run', act: 'approve' }
    : { label: proposal ? 'Run the booker’s card ▶' : 'Approve & run ▶', sub: aired, id: 'approve-run', act: 'approve' };
}

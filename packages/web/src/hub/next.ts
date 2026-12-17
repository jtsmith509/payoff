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

/**
 * The week button (spec §4): its label, the line under it saying what pressing does or where it stops, and what it does,
 * in the engine's step order. The main event's own call is not counted as an owed answer; it has its own rows (Call the
 * main event, Finish the card, Approve the card, Run the week). No state leaves it disabled: a blocked card says why
 * and goes there.
 */
export function nextAction(f: WeekFacts, calls: readonly Call[]): NextAction | null {
  if (f.results) return resultsAction(f.resultsNext);
  if (f.finished) return null;
  if (f.review) return { label: f.closing ? 'On to the close ▶' : 'On to the new year ▶', sub: null, id: 'review-continue', act: 'review' };

  if (f.fault) return { label: 'Answer: That won\'t work', sub: f.fault.message, id: 'week-answer', act: 'panel', panel: 'step' };

  // A plan stop's owed row (the 0.66.0 playtest (proposal A)) is worded by the planAsk branch below, as the button always
  // said it. Stopgap: proposal B's plan check replaces this.
  const owed = calls.filter((c) => c.stamp === 'owed' && c.kind !== 'call' && c.kind !== 'plans');
  const [first] = owed;
  if (first) {
    // A question someone put to the promoter opens its letter in the Inbox (audit pass 2).
    const go = first.letter ? { act: 'letter' as const, letter: first.letter } : { act: 'panel' as const, panel: first.panel };
    return owed.length === 1
      ? { label: `Answer: ${first.title}`, sub: first.line, id: 'week-answer', ...go }
      : { label: `Answer ${owed.length} calls`, sub: `First: ${first.title}`, id: 'week-answer', ...go };
  }

  if (f.planAsk && (f.step === 'run' || f.step === 'cards')) {
    return { label: 'Answer: Your plans', sub: 'A plan needs your answer before the week runs', id: 'week-answer', act: 'panel', panel: 'plans' };
  }
  if (f.step === 'run') return { label: 'Run the week ▶', sub: 'The week runs to its results', id: 'run-week', act: 'run' };
  if (f.cardsBlocked) return { label: 'Fix the card', sub: f.cardsBlocked.reason, id: 'week-card', act: 'card', focus: f.cardsBlocked.focus };
  if (f.call === 'open') return { label: 'Call the main event', sub: 'Pick the finish, or book every bout', id: 'week-call', act: 'panel', panel: 'call' };
  if (f.call === 'building') return { label: 'Finish the card', sub: 'Card in progress', id: 'week-card', act: 'card' };
  return f.broadcastLater
    ? { label: 'Approve the card ▶', sub: 'then the broadcast pick', id: 'approve-run', act: 'approve' }
    : { label: 'Run the week ▶', sub: 'Approves the card and runs the week', id: 'approve-run', act: 'approve' };
}

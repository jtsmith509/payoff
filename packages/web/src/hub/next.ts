import type { Call, NextAction, WeekFacts } from './facts';

/**
 * The week button: its label and what it does, in the engine's step order. The main event's own call is not counted as
 * an owed answer; it has its own rows (Call the main event, Finish the card, Run the week).
 */
export function nextAction(f: WeekFacts, calls: readonly Call[]): NextAction | null {
  if (f.finished) return null;
  if (f.results) return { label: 'On to next week ▶', id: 'results-continue', act: 'continue' };
  if (f.review) return { label: 'On to the new year ▶', id: 'review-continue', act: 'review' };

  const owed = calls.filter((c) => c.stamp === 'owed' && c.kind !== 'call');
  const [first] = owed;
  if (first) {
    const label = owed.length === 1 ? `Answer: ${first.title}` : `Answer ${owed.length} calls`;
    return { label, id: 'week-answer', act: 'panel', panel: first.panel };
  }

  if (f.step === 'run') return { label: 'Run the week ▶', id: 'run-week', act: 'run' };
  if (f.step === 'blocked') return null;
  if (f.call === 'open') return { label: 'Call the main event', id: 'week-call', act: 'panel', panel: 'call' };
  if (f.call === 'building') return { label: 'Finish the card', id: 'week-card', act: 'card' };
  return { label: 'Run the week ▶', id: 'approve-run', act: 'approve' };
}

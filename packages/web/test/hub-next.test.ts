import { describe, expect, it } from 'vitest';
import { callsFor } from '../src/hub/calls';
import { nextAction } from '../src/hub/next';
import type { Call, WeekFacts } from '../src/hub/facts';

const base: WeekFacts = {
  step: 'cards', office: null, who: null, call: 'open', broadcastLater: false,
  results: false, review: false, finished: false, underpaid: [], pricesDiffer: false,
  headliner: false, planWarnings: 0, officeAnswered: true, bookerName: 'Stan',
};
const next = (o: Partial<WeekFacts>) => { const f = { ...base, ...o }; return nextAction(f, callsFor(f)); };
const owed = (key: string, title: string, panel: Call['panel']): Call => ({ key, kind: 'office', stamp: 'owed', title, line: '', panel });

describe('nextAction', () => {
  it('one owed call: Answer with its title', () => {
    expect(next({ step: 'renewal', who: 'Sid Tully' })).toEqual({ label: 'Answer: Renewal — Sid Tully', id: 'week-answer', act: 'panel', panel: 'step' });
  });
  it('two owed calls: Answer 2 calls, opens the first', () => {
    const calls = [owed('a', 'A', 'office'), { ...owed('w', 'W', 'call'), stamp: 'waiting' as const }, owed('b', 'B', 'step')];
    expect(nextAction(base, calls)).toEqual({ label: 'Answer 2 calls', id: 'week-answer', act: 'panel', panel: 'office' });
  });
  it('cards/open with only the call owed: Call the main event', () => {
    expect(next({ call: 'open' })).toEqual({ label: 'Call the main event', id: 'week-call', act: 'panel', panel: 'call' });
  });
  it('cards/open with an owed broadcast: Answer', () => {
    const f = { ...base, step: 'cards' as const, call: 'open' as const };
    const calls: Call[] = [
      { key: 'call', kind: 'call', stamp: 'owed', title: 'Call the main event', line: '', panel: 'call' },
      { key: 'broadcast', kind: 'broadcast', stamp: 'owed', title: 'The broadcast pick', line: '', panel: 'step' },
    ];
    expect(nextAction(f, calls)).toEqual({ label: 'Answer: The broadcast pick', id: 'week-answer', act: 'panel', panel: 'step' });
  });
  it('cards/building: Finish the card', () => {
    expect(next({ call: 'building' })).toEqual({ label: 'Finish the card', id: 'week-card', act: 'card' });
  });
  it('cards/called: Run the week', () => {
    expect(next({ call: 'called' })).toEqual({ label: 'Run the week ▶', id: 'approve-run', act: 'approve' });
    expect(next({ call: 'booker' })).toEqual({ label: 'Run the week ▶', id: 'approve-run', act: 'approve' });
  });
  it('run: runs the week', () => {
    expect(next({ step: 'run', call: 'called' })).toEqual({ label: 'Run the week ▶', id: 'run-week', act: 'run' });
  });
  it('results win over every step', () => {
    expect(next({ results: true, step: 'renewal', who: 'Sid Tully' })).toEqual({ label: 'On to next week ▶', id: 'results-continue', act: 'continue' });
  });
  it('review: On to the new year', () => {
    expect(next({ review: true })).toEqual({ label: 'On to the new year ▶', id: 'review-continue', act: 'review' });
  });
  it('finished with results open: the results continue, not hidden', () => {
    expect(next({ finished: true, results: true })).toEqual({ label: 'On to next week ▶', id: 'results-continue', act: 'continue' });
  });
  it('finished with the review open: the review continues', () => {
    expect(next({ finished: true, review: true })).toEqual({ label: 'On to the new year ▶', id: 'review-continue', act: 'review' });
  });
  it('finished alone: null', () => {
    expect(next({ finished: true })).toBeNull();
  });
});

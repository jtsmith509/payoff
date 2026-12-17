import { describe, expect, it } from 'vitest';
import { callsFor } from '../src/hub/calls';
import { nextAction } from '../src/hub/next';
import type { Call, WeekFacts } from '../src/hub/facts';

const base: WeekFacts = {
  step: 'cards', office: null, who: null, call: 'open', broadcastLater: false,
  results: false, review: false, finished: false, resultsNext: null, planAsk: false, cardsBlocked: null, fault: null, officeNext: null,
  underpaid: [], pricesDiffer: false, pricesKept: false, headliner: false, planWarnings: 0, officeAnswered: true, bookerName: 'Stan',
  renewalKey: null, refusalKey: null,
};
const next = (o: Partial<WeekFacts>) => { const f = { ...base, ...o }; return nextAction(f, callsFor(f)); };
const owed = (key: string, title: string, panel: Call['panel'], line = ''): Call => ({ key, kind: 'office', stamp: 'owed', title, line, panel });
const week12 = { kind: 'week' as const, name: 'Week 12' };

describe('nextAction', () => {
  it('one owed call: Answer with its title, its line under it', () => {
    expect(next({ step: 'renewal', who: 'Sid Tully' })).toEqual({ label: 'Answer: Renewal — Sid Tully', sub: 'A contract is up', id: 'week-answer', act: 'panel', panel: 'step' });
  });
  it('two owed calls: Answer 2 calls, First: the first title, opens the first', () => {
    const calls = [owed('a', 'A', 'office'), { ...owed('w', 'W', 'call'), stamp: 'waiting' as const }, owed('b', 'B', 'step')];
    expect(nextAction(base, calls)).toEqual({ label: 'Answer 2 calls', sub: 'First: A', id: 'week-answer', act: 'panel', panel: 'office' });
  });
  it('cards/open with only the call owed: Call the main event', () => {
    expect(next({ call: 'open' })).toEqual({ label: 'Call the main event', sub: 'Pick the finish, or book every bout', id: 'week-call', act: 'panel', panel: 'call' });
  });
  it('cards/open with an owed broadcast: Answer', () => {
    const f = { ...base, step: 'cards' as const, call: 'open' as const };
    const calls: Call[] = [
      { key: 'call', kind: 'call', stamp: 'owed', title: 'Call the main event', line: '', panel: 'call' },
      { key: 'broadcast', kind: 'broadcast', stamp: 'owed', title: 'The broadcast pick', line: 'Choose what goes on air', panel: 'step' },
    ];
    expect(nextAction(f, calls)).toEqual({ label: 'Answer: The broadcast pick', sub: 'Choose what goes on air', id: 'week-answer', act: 'panel', panel: 'step' });
  });
  it('cards/building: Finish the card', () => {
    expect(next({ call: 'building' })).toEqual({ label: 'Finish the card', sub: 'Card in progress', id: 'week-card', act: 'card' });
  });
  it('cards/called: Run the week, which approves the card', () => {
    expect(next({ call: 'called' })).toEqual({ label: 'Run the week ▶', sub: 'Approves the card and runs the week', id: 'approve-run', act: 'approve' });
    expect(next({ call: 'booker' })).toEqual({ label: 'Run the week ▶', sub: 'Approves the card and runs the week', id: 'approve-run', act: 'approve' });
  });
  it('cards/called with a broadcast pick to follow: Approve the card', () => {
    expect(next({ call: 'called', broadcastLater: true })).toEqual({ label: 'Approve the card ▶', sub: 'then the broadcast pick', id: 'approve-run', act: 'approve' });
  });
  it('cards/mine behaves as cards/called', () => {
    expect(next({ call: 'mine' })).toEqual({ label: 'Run the week ▶', sub: 'Approves the card and runs the week', id: 'approve-run', act: 'approve' });
    expect(next({ call: 'mine', broadcastLater: true })).toEqual({ label: 'Approve the card ▶', sub: 'then the broadcast pick', id: 'approve-run', act: 'approve' });
  });
  it('a card the rules refuse: Fix the card, with the reason, at the blocking row, whatever the call', () => {
    const cardsBlocked = { reason: 'Saturday runs 12 minutes long', focus: 'big-time' };
    const want = { label: 'Fix the card', sub: 'Saturday runs 12 minutes long', id: 'week-card', act: 'card', focus: 'big-time' };
    for (const call of ['open', 'building', 'called', 'mine', 'booker'] as const) expect(next({ call, cardsBlocked })).toEqual(want);
  });
  it('a plan stop waiting, at the run or the cards: Answer: Your plans', () => {
    const want = { label: 'Answer: Your plans', sub: 'A plan needs your answer before the week runs', id: 'week-answer', act: 'panel', panel: 'plans' };
    expect(next({ step: 'run', call: 'called', planAsk: true })).toEqual(want);
    expect(next({ step: 'cards', call: 'called', planAsk: true })).toEqual(want);
  });
  it('the engine refused an answer: Answer: That won\'t work, with its message', () => {
    expect(next({ fault: { key: 'cards', message: 'X is booked twice' } })).toEqual({ label: 'Answer: That won\'t work', sub: 'X is booked twice', id: 'week-answer', act: 'panel', panel: 'step' });
    expect(next({ step: 'renewal', fault: { key: 'renewal:1:a', message: 'No such offer' } })).toMatchObject({ label: 'Answer: That won\'t work', sub: 'No such offer' });
  });
  it('run: runs the week to its results', () => {
    expect(next({ step: 'run', call: 'called' })).toEqual({ label: 'Run the week ▶', sub: 'The week runs to its results', id: 'run-week', act: 'run' });
  });
  it('results: what comes next, as the results page words it', () => {
    const r = (resultsNext: WeekFacts['resultsNext']) => next({ results: true, resultsNext });
    expect(r(week12)).toEqual({ label: 'On to Week 12 ▶', sub: null, id: 'results-continue', act: 'continue' });
    expect(r({ kind: 'review', name: '1953' })).toEqual({ label: 'Review 1953 ▶', sub: 'The year in review', id: 'results-continue', act: 'continue' });
    expect(r({ kind: 'verdict', name: '' })).toMatchObject({ label: 'See the season\'s verdict ▶', id: 'results-continue', act: 'continue' });
    expect(r({ kind: 'ended', name: '' })).toMatchObject({ label: 'See how it ended ▶', id: 'results-continue', act: 'continue' });
    expect(r({ kind: 'back', name: '' })).toMatchObject({ label: 'Back to this week ▶', id: 'results-continue', act: 'continue' });
  });
  it('results win over every step', () => {
    expect(next({ results: true, resultsNext: week12, step: 'renewal', who: 'Sid Tully' })).toEqual({ label: 'On to Week 12 ▶', sub: null, id: 'results-continue', act: 'continue' });
  });
  it('review: On to the new year', () => {
    expect(next({ review: true })).toEqual({ label: 'On to the new year ▶', sub: null, id: 'review-continue', act: 'review' });
  });
  it('finished with results open: the results continue, not hidden', () => {
    expect(next({ finished: true, results: true, resultsNext: { kind: 'verdict', name: '' } })).toEqual({ label: 'See the season\'s verdict ▶', sub: null, id: 'results-continue', act: 'continue' });
  });
  it('review of a promotion\'s last year: On to the close', () => {
    expect(next({ review: true, closing: true })).toEqual({ label: 'On to the close ▶', sub: null, id: 'review-continue', act: 'review' });
  });
  it('precedence is results, then finished, then review: a finished run with a review due shows no button', () => {
    expect(next({ finished: true, review: true })).toBeNull();
  });
  it('finished alone: null', () => {
    expect(next({ finished: true })).toBeNull();
  });

  it('an owed renewal opens its letter', () => {
    expect(next({ step: 'renewal', who: 'Sid Tully', renewalKey: 'renewal:k1' })).toEqual({ label: 'Answer: Renewal — Sid Tully', sub: 'A contract is up', id: 'week-answer', act: 'letter', letter: 'renewal:k1' });
  });
  it('two owed calls, the first a renewal: opens the first letter', () => {
    const calls: Call[] = [{ ...owed('renewal', 'Renewal — A', 'step'), kind: 'renewal', letter: 'renewal:k1' }, owed('b', 'B', 'office')];
    expect(nextAction(base, calls)).toMatchObject({ label: 'Answer 2 calls', act: 'letter', letter: 'renewal:k1' });
  });
  it('a fault still opens the step panel', () => {
    expect(next({ step: 'renewal', who: 'A', renewalKey: 'renewal:k1', fault: { key: 'x', message: 'No.' } })).toMatchObject({ act: 'panel', panel: 'step' });
  });
});

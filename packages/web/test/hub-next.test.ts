import { describe, expect, it } from 'vitest';
import { callsFor } from '../src/hub/calls';
import { faultLabel, nextAction } from '../src/hub/next';
import type { Call, WeekFacts } from '../src/hub/facts';

const base: WeekFacts = {
  step: 'cards', office: null, who: null, call: 'open', broadcastLater: false,
  results: false, review: false, finished: false, resultsNext: null, planAsk: false, cardsBlocked: null, fault: null, officeNext: null,
  underpaid: [], pricesDiffer: false, pricesKept: false, headliner: null, planWarnings: 0, officeAnswered: true, bookerName: 'Stan',
  renewalKey: null, refusalKey: null, planConflict: null,
};
const next = (o: Partial<WeekFacts>) => { const f = { ...base, ...o }; return nextAction(f, callsFor(f)); };
const owed = (key: string, title: string, panel: Call['panel'], line = ''): Call => ({ key, kind: 'office', stamp: 'owed', title, line, panel });
const week12 = { kind: 'week' as const, name: 'Week 12' };

describe('nextAction', () => {
  it('confirms the Office from its own page, under an id of its own (I524)', () => {
    expect(next({ step: 'owner', office: 'opening' })?.id).toBe('week-answer');
    expect(next({ step: 'owner', office: 'opening', officeShown: true })).toEqual({ label: 'Confirm office', sub: null, id: 'week-confirm', act: 'panel', panel: 'step' });
    // Changes already made, and a renewal that comes first, keep their own words.
    expect(next({ step: 'owner', office: 'changing', officeShown: true })?.label).toBe('Confirm office changes');
    expect(next({ step: 'renewal', who: 'Sid Tully', officeShown: true })?.label).toBe('Answer Sid Tully');
  });
  it('puts the pick on the air from the broadcast\'s own page, under an id of its own (I543)', () => {
    expect(next({ step: 'broadcast' })).toMatchObject({ label: 'Answer the broadcast pick', id: 'week-answer' });
    expect(next({ step: 'broadcast', airShown: true })).toEqual({ label: 'Put it on the air', sub: null, id: 'week-air', act: 'panel', panel: 'step' });
    // The live call has two answers, so the button only leads to it.
    expect(next({ step: 'broadcast', live: true, airShown: true })).toMatchObject({ label: 'Answer the live call', id: 'week-answer' });
  });
  it('one owed call: Answer with its name, its line under it', () => {
    expect(next({ step: 'renewal', who: 'Sid Tully' })).toEqual({ label: 'Answer Sid Tully', sub: 'A contract is up', id: 'week-answer', act: 'panel', panel: 'step' });
  });
  it('two owed calls: Answer the first, how many wait under it, opens the first', () => {
    const calls = [owed('a', 'A', 'office'), { ...owed('w', 'W', 'call'), stamp: 'waiting' as const }, owed('b', 'B', 'step')];
    expect(nextAction(base, calls)).toEqual({ label: 'Answer A', sub: '2 calls waiting', id: 'week-answer', act: 'panel', panel: 'office' });
  });
  it('one owed call with no name: Answer its title (a leading The in lower case)', () => {
    expect(next({ step: 'owner', office: 'opening' })).toMatchObject({ label: 'Answer Opening prices' });
  });
  it('unnamed calls read as a verb, never a bare title (final review I2)', () => {
    expect(next({ step: 'recovery' })).toMatchObject({ label: 'Settle the broken finish' });
    expect(next({ step: 'renewal', who: null })).toMatchObject({ label: 'Answer the renewals' });
    expect(next({ step: 'refusal', who: null })).toMatchObject({ label: 'Answer the refusal' });
    expect(next({ step: 'owner', office: 'changing' })).toMatchObject({ label: 'Confirm office changes' });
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
    expect(nextAction(f, calls)).toEqual({ label: 'Answer the broadcast pick', sub: 'Choose what goes on air', id: 'week-answer', act: 'panel', panel: 'step' });
  });
  it('cards/building: Finish card', () => {
    expect(next({ call: 'building' })).toEqual({ label: 'Finish card', sub: null, id: 'week-card', act: 'card' });
  });
  it('cards/called: Approve & run', () => {
    expect(next({ call: 'called' })).toEqual({ label: 'Approve & run ▶', sub: null, id: 'approve-run', act: 'approve' });
  });
  it('names an untouched proposal and runs it directly on an ordinary week', () => {
    expect(next({ call: 'booker' })).toEqual({ label: 'Run the booker’s card ▶', sub: null, id: 'approve-run', act: 'approve' });
  });
  it('names the proposal and the pending broadcast when approval stops at the station', () => {
    expect(next({ call: 'booker', broadcastLater: true })).toEqual({ label: 'Approve the booker’s card ▶', sub: 'Broadcast next', id: 'approve-run', act: 'approve' });
  });
  it('cards/called with a broadcast pick to follow: Approve card, Broadcast next', () => {
    expect(next({ call: 'called', broadcastLater: true })).toEqual({ label: 'Approve card ▶', sub: 'Broadcast next', id: 'approve-run', act: 'approve' });
  });
  it('a broadcast already picked says so on the way out of Cards, and at the run (I469)', () => {
    expect(next({ call: 'called', broadcastSet: true })).toEqual({ label: 'Approve & run ▶', sub: 'Broadcast set', id: 'approve-run', act: 'approve' });
    expect(next({ call: 'booker', broadcastSet: true })).toEqual({ label: 'Run the booker’s card ▶', sub: 'Broadcast set', id: 'approve-run', act: 'approve' });
    expect(next({ step: 'run', call: 'called', broadcastSet: true })).toEqual({ label: 'Run week ▶', sub: 'Broadcast set', id: 'run-week', act: 'run' });
  });
  it('cards/mine behaves as cards/called', () => {
    expect(next({ call: 'mine' })).toEqual({ label: 'Approve & run ▶', sub: null, id: 'approve-run', act: 'approve' });
    expect(next({ call: 'mine', broadcastLater: true })).toEqual({ label: 'Approve card ▶', sub: 'Broadcast next', id: 'approve-run', act: 'approve' });
  });
  it('a card the rules refuse: Fix the card, with the reason, at the blocking row, whatever the call', () => {
    const cardsBlocked = { reason: 'Saturday runs 12 minutes long', focus: 'big-time' };
    const want = { label: 'Fix the card', sub: 'Saturday runs 12 minutes long', id: 'week-card', act: 'card', focus: 'big-time' };
    for (const call of ['open', 'building', 'called', 'mine', 'booker'] as const) expect(next({ call, cardsBlocked })).toEqual(want);
  });
  it('a plan stop with no conflict, at the run or the cards: Review plan', () => {
    const want = { label: 'Review plan', sub: null, id: 'week-answer', act: 'panel', panel: 'plans' };
    expect(next({ step: 'run', call: 'called', planAsk: true })).toEqual(want);
    expect(next({ step: 'cards', call: 'called', planAsk: true })).toEqual(want);
  });
  it('a plan stop with a conflict: Review conflict, the plan under it', () => {
    expect(next({ step: 'run', call: 'called', planAsk: true, planConflict: 'Hale vs Boyle: keep it going' }))
      .toEqual({ label: 'Review conflict', sub: 'Hale vs Boyle: keep it going', id: 'week-answer', act: 'panel', panel: 'plans' });
  });
  it('a card that leaves the Classic nothing: said on the button, on its own or under a plan (I489)', () => {
    expect(next({ step: 'run', call: 'mine', planAsk: true, classicAsk: true }))
      .toEqual({ label: 'Check the card', sub: 'Nothing left for the Classic', id: 'week-answer', act: 'panel', panel: 'plans' });
    expect(next({ step: 'run', call: 'mine', planAsk: true, classicAsk: true, planConflict: 'Hale vs Boyle: keep it going' })).toMatchObject({ label: 'Review conflict' });
  });
  it('the engine refused an answer: Fix the step that refused, with its message', () => {
    expect(next({ fault: { key: 'cards', message: 'X is booked twice' } })).toEqual({ label: 'Fix the card', sub: 'X is booked twice', id: 'week-answer', act: 'panel', panel: 'step' });
    expect(next({ step: 'renewal', fault: { key: 'renewal:1:a', message: 'No such offer' } })).toMatchObject({ label: 'Fix the offer', sub: 'No such offer' });
  });
  it('faultLabel names the step', () => {
    expect(faultLabel('owner')).toBe('Fix the office');
    expect(faultLabel('cards')).toBe('Fix the card');
    expect(faultLabel('refusal:x')).toBe('Fix the refusal');
    expect(faultLabel('renewal:x')).toBe('Fix the offer');
    expect(faultLabel('broadcast')).toBe('Fix the broadcast');
    expect(faultLabel('error')).toBe('Fix the week');
    expect(faultLabel('recovery:1')).toBe('Fix the broken finish');
  });
  it('run: runs the week to its results', () => {
    expect(next({ step: 'run', call: 'called' })).toEqual({ label: 'Run week ▶', sub: null, id: 'run-week', act: 'run' });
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
    expect(next({ step: 'renewal', who: 'Sid Tully', renewalKey: 'renewal:k1' })).toEqual({ label: 'Answer Sid Tully', sub: 'A contract is up', id: 'week-answer', act: 'letter', letter: 'renewal:k1' });
  });
  it('two owed calls, the first a renewal: opens the first letter', () => {
    const calls: Call[] = [{ ...owed('renewal', 'Renewal — A', 'step'), kind: 'renewal', who: 'A', letter: 'renewal:k1' }, owed('b', 'B', 'office')];
    expect(nextAction(base, calls)).toMatchObject({ label: 'Answer A', sub: '2 calls waiting', act: 'letter', letter: 'renewal:k1' });
  });
  it('a fault still opens the step panel', () => {
    expect(next({ step: 'renewal', who: 'A', renewalKey: 'renewal:k1', fault: { key: 'x', message: 'No.' } })).toMatchObject({ act: 'panel', panel: 'step' });
  });
});

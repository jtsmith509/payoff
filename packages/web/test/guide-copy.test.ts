import { describe, expect, it } from 'vitest';
import { guideBout, guideCard, guidePrice, guideResult } from '../src/guide-copy';

describe('the optional first-week guide (copy deck §3)', () => {
  it('distinguishes an empty price from one already filled in', () => {
    expect(guidePrice(null)).toBe('Set the ticket price, then review cards.');
    expect(guidePrice(175)).toBe('Keep the price or change it.');
  });

  it('uses the same reason as Lock, with one action at a time', () => {
    expect(guideBout('pick-pair')).toBe('Pick two wrestlers.');
    expect(guideBout('pick-one')).toBe('Pick an opponent.');
    expect(guideBout('winner')).toBe('Choose a winner.');
    expect(guideBout('finish')).toBe('Choose a finish.');
    expect(guideBout('draw-min')).toBe('Choose a length.');
    expect(guideBout('feud-call')).toBe('Decide whether to end the feud.');
    expect(guideBout(null)).toBe('Lock the bout.');
  });

  it('counts the remaining bouts or names the actual week button when the card is ready', () => {
    expect(guideCard({ open: 3, booker: 'Fran' })).toBe('Fran can book the remaining 3 bouts.');
    expect(guideCard({ open: 1, booker: 'Stan' })).toBe('Stan can book the remaining bout.');
    expect(guideCard({ act: 'approve', label: 'Approve & run ▶' })).toBe('Card ready · Approve & run ▶');
    expect(guideCard({ act: 'card', label: 'Fix the card' })).toBe('Fix the card');
    expect(guideCard({ act: 'run', label: 'Run week ▶' })).toBe('Card ready · Run week ▶');
  });

  it('gives the next step for the run, on the civil calendar', () => {
    expect(guideResult('road-to-december')).toBe('Choose December’s headliner in Feuds.');
    expect(guideResult('road-to-december', undefined, true)).toBe('Check December’s headliner in Feuds.');
    expect(guideResult('first-champion')).toBe('Announce the belt in Week 17. Sat. April 26');
    expect(guideResult('first-champion', 21)).toBe('Crown a champion in Week 21. Sat. May 24');
    expect(guideResult('channel-6')).toBe('The station writes in Week 12. Mon. March 17');
    expect(guideResult('vacant-belt')).toBe('Crown a champion in Week 17 or 21. Sat. April 26 or Sat. May 24');
    for (const id of ['sandbox-year', 'promotion-1952']) expect(guideResult(id)).toBe('Plan your first feud.');
    for (const id of ['three-saturdays', 'tv-bids']) expect(guideResult(id)).toBeNull();
  });
});

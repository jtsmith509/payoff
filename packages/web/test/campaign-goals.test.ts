import { describe, expect, it } from 'vitest';
import { cashProgress, goalState, roadEvidence } from '../src/campaign-goals';
import { NEW_GAME } from '../src/scenarios';

describe('the campaign scorecard', () => {
  it('keeps a cash lead provisional and needs one cent more than the opening balance', () => {
    expect(cashProgress(10102, 10101)).toMatchObject({ gained: 1, state: 'ahead', margin: '$0.01 ahead' });
    expect(cashProgress(10101, 10101)).toMatchObject({ gained: 0, state: 'pending', margin: '$0.01 needed' });
    expect(cashProgress(10100, 10101)).toMatchObject({ gained: -1, state: 'pending', margin: '$0.02 needed' });
    expect(goalState({ met: false }, 'ahead')).toBe('missed');
    expect(goalState({ met: true }, 'pending')).toBe('confirmed');
  });

  it('leaves even a full house forecast pending and uses only the actual paid count', () => {
    const full = { capacity: 4000, attendance: 4000, matches: [] };
    const forecast = roadEvidence(NEW_GAME, 4000, undefined);
    expect(forecast.paid).toBeUndefined();
    expect(forecast.needed).toBe(4000);
    expect(roadEvidence(NEW_GAME, 5000, full).seatGap).toBe(0);
    expect(roadEvidence(NEW_GAME, 4000, { ...full, attendance: 3999 }).seatGap).toBe(1);
    expect(roadEvidence({}, 4000, { ...full, capacity: 4001, attendance: 3600 })).toMatchObject({ needed: 3601, seatGap: 1, target: 4 });
  });

  it('judges the best feud payoff separately from the main event', () => {
    const bout = { a: 'A', b: 'B', blowoff: true, official: 2.25 };
    const show = { capacity: 3000, attendance: 3000, matches: [{ ...bout, official: null }, bout, { ...bout, blowoff: false, official: 3.75 }] };
    expect(roadEvidence(NEW_GAME, 3000, show)).toMatchObject({ target: 3.25, judged: bout, starGap: 1 });
    for (const official of [3.25, 3.5]) {
      expect(roadEvidence(NEW_GAME, 3000, { ...show, matches: [...show.matches, { ...bout, official }] }).starGap).toBe(3.25 - official);
    }
    expect(roadEvidence(NEW_GAME, 3000, { ...show, matches: show.matches.slice(-1) }).judged).toBeUndefined();
  });
});

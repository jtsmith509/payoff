import { describe, expect, it } from 'vitest';
import { bestPayoff, seasonHead } from '../src/season-head';

const bout = { blowoff: true, a: 'Reed', b: 'Bell', official: 3.25, critic: 1.5 };
const show = { attendance: 4000, capacity: 4000 };
const all = { folded: false, won: true, house: true, payoff: true, cash: true, show, judged: bout, target: 3.25, share: 1, gained: 1 };

describe('Road’s season headline', () => {
  it('credits the judged official payoff even with a better headliner and a different critic pick', () => {
    const judged = bestPayoff([{ ...bout, a: 'West', official: 3, critic: 5 }, bout, { ...bout, a: 'Hale', blowoff: false, official: 5 }]);
    expect(seasonHead({ ...all, judged })).toBe('Reed and Bell settled it at the Classic.');
  });
  it('gives an official tie to the bout higher on the card and never promotes a non-payoff or an unrated bout', () => {
    expect(bestPayoff([bout, { ...bout, a: 'Ward' }])?.a).toBe('Ward');
    expect(bestPayoff([{ ...bout, official: null }, bout])).toEqual(bout);
    expect(bestPayoff([{ ...bout, blowoff: false }])).toBeUndefined();
  });
  it('uses the saved house share, even for the last seat', () => {
    const lost = { ...all, won: false, house: false, cash: false, share: 0.85 };
    expect(seasonHead({ ...lost, show: { ...show, attendance: 3399 } })).toBe('The Classic fell 1 seat short.');
    expect(seasonHead({ ...lost, show: { ...show, attendance: 2100 } })).toBe('The Classic fell 1,300 seats short.');
  });
  it('tells no payoff, unrated, an older 4-star miss, and no Classic apart', () => {
    const lost = { ...all, won: false, payoff: false, cash: false, target: 4 };
    expect(seasonHead({ ...lost, judged: undefined })).toBe('No feud payoff booked.');
    expect(seasonHead({ ...lost, judged: { ...bout, official: null } })).toBe('The feud payoff went unrated.');
    expect(seasonHead(lost)).toBe('The feud payoff earned 3.25 stars. You needed 4.');
    expect(seasonHead({ ...lost, show: null, house: false })).toBe('The Classic didn’t run.');
  });
  it('reports the actual cash-only miss and never calls a tie a loss of money', () => {
    expect(seasonHead({ ...all, won: false, cash: false, gained: 0 })).toBe('The office broke even.');
    expect(seasonHead({ ...all, won: false, cash: false, gained: -1 })).toBe('The office lost $0.01.');
  });
  it('a fold takes precedence, and an absent report never supplies a pairing', () => {
    expect(seasonHead({ ...all, folded: true })).toBe('The promotion went out of business');
    expect(seasonHead({ ...all, show: undefined, judged: undefined })).toBe('');
  });
});

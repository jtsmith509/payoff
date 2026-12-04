/**
 * The length range (D165 step 3; LENGTH_RULE 1, the default since 0.29.0, with the ladder as LENGTH_RULE 0): a bout's useful length comes from the pair and the kind of match
 * they're working, with a pull toward the slot. The two fixtures: an 11-minute giant attraction in the main event and a
 * 19-minute technical semi-main, each judged on the ladder and on the range.
 */
import { describe, expect, it } from 'vitest';
import { loadPinnedConstants } from '@payoff/constants';
import {
  PHASE_WEIGHTS, boutIdeas, fTime, lengthRange, qbasePair, syntheticBookerView, tOpt,
  type BookerRosterEntry, type BookerView, type WorkGrades,
} from '../src';

const C = loadPinnedConstants();
const RANGE = { ...C, LENGTH_RULE: 1 };
const LADDER = { ...C, LENGTH_RULE: 0 };

const giant: WorkGrades = { physicality: 60, storytelling: 35, persona: 85 };
const hand: WorkGrades = { physicality: 55, storytelling: 55, persona: 55 };
const novice: WorkGrades = { physicality: 30, storytelling: 25, persona: 25 };
const technician: WorkGrades = { physicality: 65, storytelling: 75, persona: 50 };
const slowTechnician: WorkGrades = { physicality: 30, storytelling: 75, persona: 50 };
const mean = (a: WorkGrades, b: WorkGrades) => (a.physicality + b.physicality) / 2;
/** The match's base quality (phase-weighted) times its length factor: how the bout rates before the crowd and the card. */
const rated = (a: WorkGrades, b: WorkGrades, minutes: number, label: 'main' | 'semi', range: boolean) =>
  PHASE_WEIGHTS.reduce((x, w, k) => x + w * qbasePair(a, b)[k]!, 0) * fTime(minutes, label, mean(a, b), range ? lengthRange(a, b, label) : undefined);

describe('the length range (D165 step 3)', () => {
  it('is the default', () => expect(C.LENGTH_RULE).toBe(1));

  it('an 11-minute giant attraction is the right main event on the range, and a 20-minute one runs too long', () => {
    const r = lengthRange(giant, hand, 'main');
    expect(r.low).toBeLessThanOrEqual(11);
    expect(r.high).toBeLessThan(tOpt('main'));
    // The ladder rushes him at 11 minutes; the range doesn't.
    expect(fTime(11, 'main', mean(giant, hand))).toBeLessThan(0.75);
    expect(fTime(11, 'main', mean(giant, hand), r)).toBe(1);
    // The ladder's 20 minutes is past what the pair's work suits.
    expect(fTime(20, 'main', mean(giant, hand), r)).toBeLessThan(1);
    expect(rated(giant, hand, 11, 'main', true)).toBeGreaterThan(rated(giant, hand, 20, 'main', true));
  });

  it('the short attraction still suffers when the matchup gives the crowd too little', () => {
    expect(rated(giant, novice, 11, 'main', true)).toBeLessThan(0.85 * rated(giant, hand, 11, 'main', true));
  });

  it('a 19-minute technical semi-main is within the pair\'s range, and suffers when one of them can\'t keep the pace', () => {
    const r = lengthRange(technician, technician, 'semi');
    expect(r.low).toBeLessThanOrEqual(19);
    expect(r.high).toBeGreaterThanOrEqual(19);
    expect(fTime(19, 'semi', 65, r)).toBe(1);
    // A partner who can't keep the pace caps the range below 19; the ladder never notices (19 is inside his stamina).
    const slow = lengthRange(technician, slowTechnician, 'semi');
    expect(slow.high).toBeLessThan(19);
    expect(fTime(19, 'semi', mean(technician, slowTechnician))).toBe(1);
    expect(fTime(19, 'semi', mean(technician, slowTechnician), slow)).toBeLessThan(0.92);
  });

  it('books the attraction short and the technical bout long on the same card, and the ladder the other way round', () => {
    const base = syntheticBookerView({ week: 10, roster: [['face', 60, 60, 50], ['heel', 55, 60, 50], ['face', 50, 60, 50], ['face', 20, 60, 50], ['heel', 15, 60, 50], ['heel', 12, 60, 50]] });
    const as = (r: BookerRosterEntry, g: WorkGrades): BookerRosterEntry => ({ ...r, est: { ...r.est, ...g } });
    const view: BookerView = { ...base, roster: base.roster.map((r, k) => (k === 3 ? as(r, giant) : k === 4 ? as(r, hand) : k === 5 || k === 2 ? as(r, technician) : r)) };
    const main = { label: 'main', kind: 'loop', program: false, blowoff: false } as const;
    const semi = { ...main, label: 'semi' } as const;
    const onRange = [boutIdeas(view, 'W13', 'W14', main, RANGE)[0].minutes, boutIdeas(view, 'W12', 'W15', semi, RANGE)[0].minutes];
    const onLadder = [boutIdeas(view, 'W13', 'W14', main, LADDER)[0].minutes, boutIdeas(view, 'W12', 'W15', semi, LADDER)[0].minutes];
    expect(onRange[0]).toBeLessThan(onRange[1]!);
    expect(onRange[0]).toBeGreaterThanOrEqual(11);
    expect(onRange[0]).toBeLessThanOrEqual(15);
    expect(onRange[1]).toBeGreaterThanOrEqual(18);
    expect(onLadder[0]).toBeGreaterThan(onLadder[1]!);
  });
});

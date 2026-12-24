// The story endings' cash line and loss headings (copy audit §1, Version 231): the cash line takes its pass or fail
// from the judge, says "Broke even" for a tie and keeps cents that rounding would erase; a heading names the miss that
// decided the story, not a guess.
import { describe, expect, it } from 'vitest';
import { amount, bidsHeading, cashCell, championHeading, beltHeading, tvHeading, tourResult, tourHeadliner } from '../src/ending-copy';

describe('the cash line on a story ending', () => {
  it('says "Broke even" for an exact tie, and a goal that needed a gain marks it missed', () => {
    expect(cashCell(0, false)).toEqual({ text: 'Broke even', tone: 'bad' });
  });
  it('takes its colour from the judge, not the sign', () => {
    expect(cashCell(61_600, true)).toEqual({ text: '+$616', tone: 'good' });
    expect(cashCell(-120_000, false)).toEqual({ text: '−$1,200', tone: 'bad' });
  });
  it('keeps cents when rounding would erase a win or a loss', () => {
    expect(cashCell(1, true).text).toBe('+$0.01');
    expect(cashCell(-49, false).text).toBe('−$0.49');
    expect(amount(150)).toBe('$1.50');
    expect(amount(-123456)).toBe('$1,234.56');
  });
  it('with no cash goal, a tie is neither good nor bad', () => {
    expect(cashCell(0)).toEqual({ text: 'Broke even', tone: 'even' });
    expect(cashCell(500)).toEqual({ text: '+$5', tone: 'good' });
  });
});

describe('The First Champion\'s loss heading', () => {
  const goals = (crowned: boolean, defense: boolean, cash: boolean, defenseDetail = '3.5★, 4,000 of 4,000 (100%)') => [
    { id: 'crowned', met: crowned, detail: '' }, { id: 'defense', met: defense, detail: defenseDetail }, { id: 'cash', met: cash, detail: '' }];
  const base = { won: false, folded: false, titled: true, crowned: true, defenseMonth: 'June', target: 3, first: 'Reed', home: 'Port Quinlan' };
  it('blames the cash, not the defense, when cash was the only miss (the audit\'s case: 3.5★ against 3★, cash flat)', () => {
    expect(championHeading({ ...base, goals: goals(true, true, false), gained: 0 })).toBe('The office broke even.');
    expect(championHeading({ ...base, goals: goals(true, true, false), gained: -250_000 })).toBe('The office lost $2,500.');
  });
  it('tells a missing defense from a poor one', () => {
    expect(championHeading({ ...base, goals: goals(true, false, true, 'no champion defended the title on the third Saturday'), gained: 100 })).toBe('No title defense in June.');
    expect(championHeading({ ...base, goals: goals(true, false, true, '2.5★, 3,900 of 4,000 (98%)'), gained: 100 })).toBe('The defense earned 2.5 stars. You needed 3.');
  });
  it('leads with the decisive miss when several missed', () => {
    expect(championHeading({ ...base, goals: goals(true, false, false, '2.5★, 3,900 of 4,000 (98%)'), gained: -100 })).toBe('The defense earned 2.5 stars. You needed 3.');
  });
  it('uses the official result on a title change and distinguishes an unrated defense from missing history', () => {
    const miss = { ...base, gained: 0, target: 3.25, goals: goals(true, false, false, '') };
    expect(championHeading({ ...miss, defense: { official: 3 } })).toBe('The defense earned 3 stars. You needed 3.25.');
    expect(championHeading({ ...miss, defense: { official: null } })).toBe('The defense went unrated.');
    expect(championHeading(miss)).toBe('The defense fell short.');
  });
  it('keeps the win, fold and vacant headings', () => {
    expect(championHeading({ ...base, won: true, goals: goals(true, true, true), gained: 100 })).toBe('Reed became Port Quinlan’s first champion.');
    expect(championHeading({ ...base, folded: true, goals: goals(true, true, false), gained: -1 })).toBe('The promotion went out of business');
    expect(championHeading({ ...base, titled: false, crowned: false, goals: goals(false, false, true), gained: 1 })).toBe('The territory never had a champion');
    expect(championHeading({ ...base, crowned: false, goals: goals(false, false, true), gained: 1 })).toBe('The belt never found its champion');
  });
});

describe('The Television Bids\' loss heading', () => {
  const base = { won: false, folded: false, houseMet: false, floor: 1_000_000, money: true, net: 2750001 };
  it('keeps the gate mandatory even with the money earned', () => {
    expect(bidsHeading({ ...base, classicGate: 876_000 })).toBe('The Classic fell $1,240 short.');
    expect(bidsHeading({ ...base, classicGate: 999_970 })).toBe('The Classic fell $0.30 short.');
    expect(bidsHeading({ ...base, classicGate: 999_849 })).toBe('The Classic fell $1.51 short.');
  });
  it('distinguishes a Classic that never ran from a missing report', () => {
    expect(bidsHeading({ ...base, classicGate: null })).toBe('The Classic didn’t run.');
    expect(bidsHeading({ ...base, classicGate: undefined })).toBe('The Classic missed its target.');
  });
  it('keeps the held-Classic, win and fold headings separate', () => {
    const held = { ...base, houseMet: true, classicGate: 1_100_000, money: false };
    expect(bidsHeading(held)).toBe('The Classic met its target. You missed all three TV goals.');
    expect(bidsHeading({ ...held, won: true, money: true })).toBe('The deal netted $27,500.01 including guarantees.');
    expect(bidsHeading({ ...held, won: true, face: { name: 'Red', towns: 4, home: 'Fairview' } })).toBe('Red caught on in 4 towns outside Fairview.');
    expect(bidsHeading({ ...held, won: true, market: { town: 'Port Adair', attendance: 1500 } })).toBe('Port Adair drew 1,500.');
    expect(bidsHeading({ ...held, won: true, folded: true })).toBe('The promotion went out of business');
  });
});

describe('Channel 6', () => {
  const base = { won: false, folded: false, renewed: true, house: false, cash: false, gained: -1, gate: 949999, target: 950000 };
  it('separates a pass from a renewal, missing show, short gate or cash-only miss', () => {
    expect(tvHeading({ ...base, renewed: false, status: 'passed' })).toBe('Channel 6 passed.');
    expect(tvHeading({ ...base, renewed: false, status: 'declined' })).toBe('Channel 6’s offer was declined.');
    expect(tvHeading({ ...base, renewed: false, status: 'cancelled' })).toBe('The office took the show off Channel 6.');
    expect(tvHeading(base)).toBe('Channel 6 renewed. September’s gate fell $0.01 short.');
    expect(tvHeading({ ...base, gate: null })).toBe('Channel 6 renewed. September’s show didn’t run.');
    expect(tvHeading({ ...base, house: true, gate: 950000 })).toBe('The office lost $0.01.');
    expect(tvHeading({ ...base, house: true, gate: 950000, won: true, cash: true })).toBe('Wrestling stays on Channel 6.');
    expect(tvHeading({ ...base, folded: true })).toBe('The promotion went out of business');
  });
});

describe('The Vacant Belt', () => {
  const base = { won: false, folded: false, crowned: true, name: 'Bell', star: false, sp: 499.9, target: 500, gateMet: true, gate: 700000, floor: 700000 };
  it('names the current champion and real gaps, vacancy first', () => {
    expect(beltHeading({ ...base, won: true, star: true, sp: 501 })).toBe('Bell holds the belt. May drew $7,000.');
    expect(beltHeading({ ...base, crowned: false, gateMet: false })).toBe('The belt is still vacant.');
    expect(beltHeading({ ...base, gateMet: false, gate: 699899 })).toBe('May’s gate fell $1.01 short.');
    expect(beltHeading(base)).toBe('Bell needed 0.1 more Drawing Power.');
    expect(beltHeading({ ...base, folded: true })).toBe('The promotion went out of business');
  });
});

describe('Three Saturdays', () => {
  const base = { won: true, folded: false, money: true, star: true, town: true, visitor: 'West', place: 'Millbrook', over: 459999,
    target: 450000, final: { attendance: 3123, town: 'Millbrook' }, visited: true, local: { name: 'Reed', gain: 12 }, starGain: 10, starHouse: 3000, townHouse: 2400 };
  it('selects a real opponent by unrounded gain then ID', () => {
    const a = { id: 'a', name: 'A', gain: 10 }, b = { id: 'b', name: 'B', gain: 10 };
    expect(tourHeadliner([b, a], ['a', 'b'])).toEqual(a);
    expect(tourHeadliner([{ ...b, gain: 10.1 }, a], ['a', 'b'])?.name).toBe('B');
    expect(tourHeadliner([b, a], ['b'])?.name).toBe('B');
    expect(tourHeadliner([b], ['a'])).toBeNull();
  });
  it('keeps all three winning facts, including the strongest qualifying local', () => {
    const r = tourResult(base);
    expect(r.heading).toBe('Millbrook drew 3,123 without West.');
    expect(r.rows.money).toContain('$4,599.99');
    expect(r.rows.star).toContain('Reed');
    expect(r.rows.town).toContain('3,123');
    expect(tourResult({ ...base, town: false }).heading).toBe('Reed headlined for 3,123.');
    expect(tourResult({ ...base, town: false, star: false }).heading).toBe('The tour beat three sellouts by $4,599.99.');
  });
  const miss = { ...base, won: false, money: false, star: false, town: false, over: 449999, final: { attendance: 2399, town: 'Millbrook' }, local: { name: 'Reed', gain: 9.9 } };
  it('shows every numeric gap including both parts of the local goal', () => {
    const r = tourResult(miss);
    expect(r.heading).toBe('The tour ended without a win.');
    expect(r.rows.money).toContain('$0.01 short');
    expect(r.rows.star).toContain('0.1 more Drawing Power');
    expect(r.rows.star).toContain('601 more');
    expect(r.rows.town).toContain('1 more');
  });
  it('says which qualifying action was missing without inventing a result', () => {
    const r = tourResult({ ...miss, visited: false, local: null, over: null });
    expect(r.rows.money).toContain('No tour dates');
    expect(r.rows.star).toContain('No headliner faced the visitor');
    expect(r.rows.town).toContain('No tour date in Millbrook');
    expect(tourResult({ ...miss, final: null }).rows.town).toContain('didn’t run');
    expect(tourResult({ ...miss, final: undefined }).rows.town).toContain('unavailable');
    expect(tourResult({ ...base, folded: true }).heading).toBe('The promotion went out of business');
  });
});

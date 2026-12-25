import { describe, expect, it } from 'vitest';
import { NEW_GAME, ROAD_RULES } from '../src/scenarios';
import { bidsNext, championCountdown, championSchedule, goalMoney, powerAt, roadGoals, stationNext, VACANT_FINISH } from '../src/story-goals';

describe('story goals in play', () => {
  it('reads both December requirements from the run, including a legacy house share', () => {
    expect(roadGoals(ROAD_RULES)).toEqual({
      house: 'Sell out the Week 51 Classic.',
      payoff: 'Book a feud payoff rated at least 3.75 official stars on that card.',
    });
    // A season begun before the goals went up (I509) keeps its own.
    for (const rules of [NEW_GAME, { ...NEW_GAME, decemberRules: 'feud-v1' as const }]) expect(roadGoals(rules).payoff).toContain('3.25');
    expect(roadGoals({})).toEqual({
      house: 'Fill at least 90% of the house at the Week 51 Classic.',
      payoff: 'Book a feud payoff rated at least 4 official stars on that card.',
    });
    expect(roadGoals({ halls: true, admission: true }).house).toContain('85%');
  });

  it('keeps odd cents on cash thresholds and signs losses with the minus sign', () => {
    expect(goalMoney(123400)).toBe('$1,234');
    expect(goalMoney(123401)).toBe('$1,234.01');
    expect(goalMoney(-1)).toBe('−$0.01');
  });

  it('keeps a narrow Drawing Power miss below the belt target', () => {
    expect(powerAt(501, 500)).toBe('501');
    expect(powerAt(499.6, 500)).toBe('499.6, 0.4 short of 500');
    expect(powerAt(499.99, 500)).toBe('499.99, 0.01 short of 500');
    expect(powerAt(499.999, 500)).toBe('Less than 0.01 short of 500');
  });

  it('dates the commission, a chosen crowning and the real defense separately', () => {
    expect(championSchedule({ now: 14 })).toEqual([
      'Week 17 · Announce · Sat. April 26',
      'Week 21 · Crown · Sat. May 24',
      'Week 25 · Defend · Sat. June 21',
    ]);
    expect(championSchedule({ now: 15, crown: 17 })[0]).toBe('Week 17 · Crown · Sat. April 26');
    expect(championSchedule({ now: 22, crown: 21, holder: 'The Shining Light' }))
      .toEqual(['Week 25 · Defend · Sat. June 21 · The Shining Light defending']);
  });

  it('never sends players back to a missed date or promises a defense after a late crowning', () => {
    expect(championSchedule({ now: 18 })[0]).toMatch(/^Week 18 · Announce/);
    expect(championSchedule({ now: 22, crown: 21 })).toEqual(['Week 25 · Crown · Sat. June 21']);
    expect(championSchedule({ now: 18, crown: 25 })).toEqual(['Week 25 · Crown · Sat. June 21']);
    expect(championSchedule({ now: 25 })).toEqual([]);
  });

  it('keeps the countdown on the next real championship decision', () => {
    expect(championCountdown({ now: 14 })).toEqual({ week: 17, label: 'To the announcement' });
    expect(championCountdown({ now: 14, crown: 17 })).toEqual({ week: 17, label: 'To the crowning' });
    expect(championCountdown({ now: 22, crown: 21 })).toEqual({ week: 25, label: 'To the crowning' });
    expect(championCountdown({ now: 22, crown: 21, holder: 'Lee' })).toEqual({ week: 25, label: 'To the first defense' });
    expect(championCountdown({ now: 25 })).toBeNull();
  });

  it('follows Channel 6 from the letter through the trial to the decision', () => {
    const dates = { offered: 12, from: 14, decide: 26 };
    expect(stationNext(1, dates)).toMatch(/Week 12.*station writes.*March 17/i);
    expect(stationNext(13, dates)).toMatch(/Week 14.*first broadcast.*Mon\. March 31/i);
    expect(stationNext(14, dates)).toMatch(/Ratings start counting in Week 21\. Tues\. May 20/);
    expect(stationNext(20, dates)).toContain('Ratings start counting in Week 21.');
    expect(stationNext(21, dates)).toMatch(/Week 26.*renewal.*June 28/i);
    expect(stationNext(21, { ...dates, decide: 27 })).toContain('Week 22');
  });

  it('moves from the letters to a booked market and then to the mandatory Classic', () => {
    expect(bidsNext(40, 41, null, 'Port Adair')).toContain('Week 41 · Answer the letters · Sat. Oct. 11');
    expect(bidsNext(41, null, 45, 'Port Adair')).toBe('Week 45 · Port Adair · Sat. Nov. 8');
    expect(bidsNext(46, null, 45, 'Port Adair')).toBeNull();
  });

  it('gives every vacant-title finish, draws included, without naming a loser', () => {
    expect(VACANT_FINISH).toBe('A clean or dirty win takes the belt. A DQ, draw or no contest leaves it vacant.');
  });
});

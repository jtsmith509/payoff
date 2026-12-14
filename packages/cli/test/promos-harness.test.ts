/**
 * The promos harness (D211): a new game's year under each promo policy, by the booker's cards with his promos as booked,
 * switched to one focus, or a develop arm that builds a wrestler's other side before a turn; deterministic per seed.
 */
import { describe, expect, it } from 'vitest';
import { loadPinnedConstants } from '@payoff/constants';
import { OPENER_NOTICE, promosRun } from '../src/promos-harness';

const C = loadPinnedConstants();

describe('the promos harness', () => {
  const booker = promosRun(2, 'booker', C, 8);
  it('reports the money, the feud money, the speakers\' Star Power and the tentpole rate', () => {
    expect(Number.isFinite(booker.money)).toBe(true);
    expect(booker.feudMoney).toBeGreaterThanOrEqual(0);
    expect(booker.speakerStarPower).toBeGreaterThan(0);
    expect(booker.tentpole5).toBeGreaterThanOrEqual(0);
    expect(booker.promos).toBeGreaterThan(0);
  });
  it('plays a run the same way every time', () => {
    expect(promosRun(2, 'booker', C, 8)).toEqual(booker);
  });
  it('runs no promo rules with the policy off, and only self pushes with self', () => {
    expect(promosRun(2, 'off', C, 8).promos).toBe(0);
    const self = promosRun(2, 'self', C, 8);
    expect(self.selfPushes).toBe(self.promos);
    expect(promosRun(2, 'match', C, 8).selfPushes).toBe(0);
  });
  it('develops a wrestler on his other side, then turns him, against a cold turn', () => {
    const d = promosRun(2, 'develop', C, 18);
    expect(d.developed).toBeDefined();
    expect(d.developed!.promos).toBeGreaterThan(0);
    expect(Number.isFinite(d.developed!.newSide)).toBe(true);
    expect(Number.isFinite(d.developed!.coldNewSide)).toBe(true);
  });
});

describe('the promo ends in the harness (D218)', () => {
  const ends = promosRun(2, 'ends', C, 12);
  it('reads the spots, the opener\'s stars against a feud\'s heat step, and the closer\'s crowds', () => {
    expect(ends.ends).toBeDefined();
    const e = ends.ends!;
    expect(e.opened + e.closed).toBeGreaterThan(0);
    expect(e.crowdShows).toBeGreaterThan(0);
    expect(e.crowdShare).toBeGreaterThan(0);
    expect(e.heatStep).toBeGreaterThan(1);
    expect(Number.isFinite(e.openerStars)).toBe(true);
    expect(Number.isFinite(e.stepStars)).toBe(true);
  });
  it('plays the same way every time, and the booker\'s arm has no ends', () => {
    expect(promosRun(2, 'ends', C, 12)).toEqual(ends);
    expect(promosRun(2, 'booker', C, 12).ends).toBeUndefined();
  });
  it('takes the sweep\'s sizes', () => {
    const big = promosRun(2, 'ends', C, 12, { opener: 1.2, closer: 0.08 });
    expect(big.ends!.lifts).toEqual({ opener: 1.2, closer: 0.08 });
  });
  it('reads the opener on typical openers: every night\'s first bout, and how many a lift there clears a noticeable +0.05★', () => {
    const e = ends.ends!;
    expect(OPENER_NOTICE).toBe(0.05);
    expect(e.firstBouts).toBeGreaterThan(0);
    expect(e.firstStars).toBeGreaterThan(0);
    expect(e.firstClear).toBeGreaterThanOrEqual(0);
    expect(e.firstClear).toBeLessThanOrEqual(e.firstBouts);
    expect(e.openerClear).toBeGreaterThanOrEqual(0);
    expect(e.openerClear).toBeLessThanOrEqual(e.openerBouts);
    // A bigger lift adds more on the same first bouts (the booker's cards differ only where he opens the show).
    const big = promosRun(2, 'ends', C, 12, { opener: 1.2 }).ends!;
    expect(big.firstStars).toBeGreaterThan(e.firstStars);
    expect(big.firstClear / big.firstBouts).toBeGreaterThanOrEqual(e.firstClear / e.firstBouts);
  });
});

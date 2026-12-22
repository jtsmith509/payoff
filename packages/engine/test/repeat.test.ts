/**
 * The rotate loop (I410, sameness step 4): a pairing on consecutive weeknight cards costs the match, the streak read
 * from the pair's meetings, and only a world with the rules records the weeknight meeting.
 */
import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import {
  DEFAULT_HOOKS, ENGINE_VERSION, REPEAT_CAP, REPEAT_COST, RULESET_VERSION, STANDARD_SCENARIO, createDraftWorld,
  generateDraftPool, loopStreak, officeDraft, repeatMult, tick, type Meeting, type World,
} from '../src/index';

const c = loadPinnedConstants();
const id = (seed: number) => ({ seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(c) });
const draft = (repeatRules: boolean, seed = 7): World => {
  const pool = generateDraftPool(id(seed), c);
  return createDraftWorld(pool, officeDraft(pool, 'booker'), c, { halls: true, admission: true, finishes: true, feuds: true, promos: true, starPowerRules: 'walk-v1', ...(repeatRules ? { repeatRules: 'rotate-v1' as const } : {}) });
};
const m = (week: number, opts: { loop?: boolean; big?: boolean } = { loop: true }): Meeting => ({
  week, winner: null, finish: 'pinfall', minutes: 10, big: opts.big === true, blowoff: false, ...(opts.loop ? { loop: true as const } : {}),
});

describe('repeatMult', () => {
  it('costs a tenth a week in a row, to the cap', () => {
    expect(repeatMult(0)).toBe(1);
    expect(repeatMult(1)).toBeCloseTo(0.9, 10);
    expect(repeatMult(2)).toBeCloseTo(0.8, 10);
    expect(repeatMult(3)).toBeCloseTo(0.7, 10);
    expect(repeatMult(5)).toBeCloseTo(0.7, 10);
  });
  it('never costs more than 30% (owner: "Cap it at 30%")', () => {
    expect(REPEAT_COST * REPEAT_CAP).toBeLessThanOrEqual(0.30 + 1e-9);
  });
});

describe('loopStreak', () => {
  it('counts weeknight meetings back from last week', () => {
    expect(loopStreak([m(9)], 10)).toBe(1);
    expect(loopStreak([m(7), m(8), m(9)], 10)).toBe(3);
  });
  it('skips a big-show-only week without breaking the streak', () => {
    expect(loopStreak([m(8), m(9, { big: true })], 10)).toBe(1);
  });
  it('ends at a week they did not meet', () => {
    expect(loopStreak([m(7), m(9)], 10)).toBe(1);
  });
  it('counts a week they met on the loop and at the big show', () => {
    expect(loopStreak([m(9, { loop: true, big: true })], 10)).toBe(1);
  });
  it('never counts this week, and nothing without meetings', () => {
    expect(loopStreak([m(10)], 10)).toBe(0);
    expect(loopStreak(undefined, 10)).toBe(0);
  });
});

describe('the weeknight meeting record', () => {
  it('a world with the rules marks the week a pair met on the loop', () => {
    const w = tick(draft(true), { constants: c, hooks: DEFAULT_HOOKS }).world;
    const met = w.relationships.flatMap((r) => r.meetings ?? []).filter((x) => x.week === 1);
    expect(met.length).toBeGreaterThan(0);
    expect(met.every((x) => x.loop === true || x.big)).toBe(true);
    expect(met.some((x) => x.loop === true)).toBe(true);
  });
  it('a world without them records meetings as before, with no loop key', () => {
    const w = tick(draft(false), { constants: c, hooks: DEFAULT_HOOKS }).world;
    const met = w.relationships.flatMap((r) => r.meetings ?? []);
    expect(met.length).toBeGreaterThan(0);
    expect(met.every((x) => !('loop' in x))).toBe(true);
  });
});

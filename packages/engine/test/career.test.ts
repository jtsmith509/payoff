/**
 * The career record (Promotion Mode, D236): what a promotion has earned is on the world, the commission check reads it,
 * a career world draws with no belt, and a world with no record keeps today's rules.
 */
import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import {
  DEFAULT_HOOKS, DecisionRejected, ENGINE_VERSION, RULESET_VERSION, STANDARD_SCENARIO, careerAllows, careerOpening, commissionProblems,
  createDraftWorld, earliestCrowning, generateDraftPool, officeDraft, tick, type SimHooks, type World,
} from '../src/index';

const c = loadPinnedConstants();
const id = (seed: number) => ({ seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(c) });
const drawn = (seed: number, opts: Parameters<typeof createDraftWorld>[3]): World => {
  const pool = generateDraftPool(id(seed), c, { recipe: 2 });
  return createDraftWorld(pool, officeDraft(pool, 'booker'), c, opts);
};
const X = { name: 'Heavyweight Championship', crowning: 8 };

describe('the career record', () => {
  it('lists the earned features with the open ones, sorted, and fixes the story window', () => {
    const earned = careerOpening(['championships']);
    expect(earned.features).toEqual(['championships', 'flagshipPlanning', 'localTV', 'touring']);
    expect(careerOpening([]).features).not.toContain('championships');
    expect(careerOpening(['championships', 'touring']).features).toEqual(earned.features);
    for (const o of [earned, careerOpening([])]) {
      expect(o.lastTurn).toBe(416);
      expect(o.mode).toBe('promotion-1952-v1');
      expect(o.window).toMatchObject({ story: 'first-champion', feature: 'championships', introduction: 2 });
      expect(o.window.beats).toEqual([{ key: 'announce', week: 4 }, { key: 'crown', week: 8 }, { key: 'defend', week: 12 }]);
      expect(Object.isFrozen(o)).toBe(true);
      expect(Object.isFrozen(o.features)).toBe(true);
    }
  });
  it('allows everything when there is no record', () => {
    expect(careerAllows({}, 'championships')).toBe(true);
    expect(careerAllows({ career: careerOpening([]) }, 'championships')).toBe(false);
    expect(careerAllows({ career: careerOpening([]) }, 'touring')).toBe(true);
  });
  it('finds the second big show after a week', () => {
    expect(earliestCrowning(2)).toBe(8);
    expect(earliestCrowning(4)).toBe(12);
    expect(earliestCrowning(5)).toBe(12);
  });
});

describe('commissioning under a career', () => {
  it('refuses without championships, and before the second big show', () => {
    expect(commissionProblems(X, 2, undefined, careerOpening([]))).toEqual(["the promotion hasn't earned championships"]);
    expect(commissionProblems({ ...X, crowning: 4 }, 2, undefined, careerOpening(['championships']))).toEqual(['the crowning must be week 8 or later']);
    expect(commissionProblems(X, 2, undefined, careerOpening(['championships']))).toEqual([]);
    expect(commissionProblems({ ...X, crowning: 4 }, 2, undefined)).toEqual([]);
  });
  it('draws a career world with no belt, whatever the title flag says', () => {
    const w = drawn(3, { title: true, career: careerOpening(['championships']) });
    expect(w.promotion!.title).toBeUndefined();
    expect(w.career!.features).toContain('championships');
    expect(drawn(3, { title: true }).promotion!.title).toBeDefined();
    expect(drawn(3, {}).career).toBeUndefined();
  });
  const commissioning = (): SimHooks => ({ ...DEFAULT_HOOKS, ownerDecisions: (i) => ({ ...DEFAULT_HOOKS.ownerDecisions(i), commission: X }) });
  it('rejects the owner\'s commission in a world that has not earned championships', () => {
    const w = tick(drawn(5, { career: careerOpening([]) }), { constants: c, hooks: DEFAULT_HOOKS }).world;
    expect(() => tick(w, { constants: c, hooks: commissioning() })).toThrow(DecisionRejected);
    expect(() => tick(w, { constants: c, hooks: commissioning() })).toThrow(/hasn't earned championships/);
  });
  it('accepts it when earned: commissioned in week 2, nobody holds it before week 8', () => {
    let w = tick(drawn(5, { career: careerOpening(['championships']) }), { constants: c, hooks: DEFAULT_HOOKS }).world;
    expect(w.week).toBe(1);
    const r = tick(w, { constants: c, hooks: commissioning() });
    expect(r.events.some((e) => e.type === 'title_commissioned')).toBe(true);
    w = r.world;
    while (w.week < 7) {
      expect(w.promotion!.title!.holder).toBeNull();
      w = tick(w, { constants: c, hooks: DEFAULT_HOOKS }).world;
    }
    expect(w.promotion!.title!.holder).toBeNull();
  });
  it('a zero-win delegated year never sees a belt', () => {
    for (const seed of [3, 11, 29]) {
      let w = drawn(seed, { career: careerOpening([]) });
      for (let k = 0; k < 52 && w.status === 'running'; k++) {
        const r = tick(w, { constants: c, hooks: DEFAULT_HOOKS });
        expect(r.events.filter((e) => e.type.startsWith('title_'))).toEqual([]);
        w = r.world;
      }
      expect(w.promotion!.title).toBeUndefined();
    }
  }, 120_000);
});

/**
 * Specialists (D164 step 3): the authored grade, the sandbox's recipe 4 and Road to December's opening 2.
 */
import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import {
  ENGINE_VERSION, RULESET_VERSION, SPECIALIST, STANDARD_SCENARIO, draftFingerprint, generateDraftPool, makeSpecialist, startRoadToDecember,
  type WrestlerState,
} from '../src';

const c = loadPinnedConstants();
const id = (seed: number) => ({ seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(c) });
const g = (value: number, floor = value - 10, ceiling = value + 10) => ({ value, floor, ceiling });

describe('a specialist (D164)', () => {
  const w = { grades: { physicality: g(64), storytelling: g(50, 45, 70), persona: g(40), face: g(55), heel: g(33) } } as unknown as WrestlerState;

  it('sets the dominant grade with its floor at it and room above, and holds the others to C+', () => {
    const s = makeSpecialist(w, 'storytelling', SPECIALIST.A_MINUS);
    expect(s.grades.storytelling).toEqual({ value: 83, floor: 83, ceiling: 85 });
    expect(s.grades.physicality).toEqual({ value: SPECIALIST.OTHERS_CAP, floor: 54, ceiling: 74 }); // capped, its own ceiling kept
    expect(s.grades.persona).toEqual(w.grades.persona); // already a weaker side
    expect([s.grades.face, s.grades.heel]).toEqual([w.grades.face, w.grades.heel]); // his crowd reads are his own
  });

  it('keeps a higher ceiling, and an A specialist\'s floor at his grade', () => {
    const s = makeSpecialist({ ...w, grades: { ...w.grades, physicality: g(70, 60, 95) } }, 'physicality', SPECIALIST.A);
    expect(s.grades.physicality).toEqual({ value: 89, floor: 89, ceiling: 95 });
  });
});

describe('the sandbox pool, recipe 4 (D164)', () => {
  const pools = Array.from({ length: 12 }, (_, k) => generateDraftPool(id(k + 1), c, { recipe: 4, typicalWeeklyGain: 3 }));

  it('places zero to two specialists from its own stream: the rest of the pool is recipe 2\'s', () => {
    const counts = pools.map((p) => p.specialists!.length);
    expect(counts.every((n) => n >= 0 && n <= 2)).toBe(true);
    expect(new Set(counts).size).toBeGreaterThan(1);
    for (const [k, p] of pools.entries()) {
      const p2 = generateDraftPool(id(k + 1), c, { recipe: 2, typicalWeeklyGain: 3 });
      expect(p.version).toBe(4);
      expect(p.candidates.map((x) => x.id).sort()).toEqual(p2.candidates.map((x) => x.id).sort());
      for (const x of p.specialists!) {
        expect(p.wrestlers[x.id]!.grades[x.skill]).toMatchObject({ value: x.value, floor: x.value });
        expect([SPECIALIST.A_MINUS, SPECIALIST.A]).toContain(x.value);
      }
      const special = new Set(p.specialists!.map((x) => x.id));
      for (const x of p.candidates) if (!special.has(x.id)) expect(p.wrestlers[x.id]!.grades).toEqual(p2.wrestlers[x.id]!.grades);
    }
  });

  it('is the same pool for the same seed, and its print covers the specialists\' floors', () => {
    const p = pools.find((x) => x.specialists!.length > 0)!;
    const again = generateDraftPool(p.identity, c, { recipe: 4, typicalWeeklyGain: 3 });
    expect(again.fingerprint).toBe(p.fingerprint);
    expect(draftFingerprint(p, 4)).toBe(p.fingerprint);
    const s = p.specialists![0]!, w = p.wrestlers[s.id]!;
    const moved = { ...p, wrestlers: { ...p.wrestlers, [s.id]: { ...w, grades: { ...w.grades, [s.skill]: { ...w.grades[s.skill], floor: 70 } } } } };
    expect(draftFingerprint(moved, 4)).not.toBe(p.fingerprint);
  });
});

describe('Road to December\'s opening 2 (D164)', () => {
  const one = startRoadToDecember(id(5), c, { opening: 1 });
  const two = startRoadToDecember(id(5), c, { opening: 2 });

  it('authors one great talker on the roster as it stands: never the champion or the biggest draw', () => {
    expect(one.scenario.opening).toBeUndefined();
    expect(one.scenario.specialist).toBeUndefined();
    expect(two.scenario.opening).toBe(2);
    const who = two.scenario.specialist!;
    const promo = one.world.promotion!;
    expect(two.world.promotion!.roster).toEqual(promo.roster);
    expect(promo.roster).toContain(who);
    expect(who).not.toBe(promo.title?.holder);
    const before = one.world.wrestlers[who]!, after = two.world.wrestlers[who]!;
    expect(after.grades.storytelling).toMatchObject({ value: SPECIALIST.A_MINUS, floor: SPECIALIST.A_MINUS });
    // the best talker among the rest, before he was authored
    const rest = promo.roster.filter((x) => one.world.wrestlers[x]!.status === 'active' && x !== promo.title?.holder);
    const star = [...rest].sort((a, b) => one.world.wrestlers[b]!.starPower - one.world.wrestlers[a]!.starPower || (a < b ? -1 : 1))[0]!;
    expect(who).not.toBe(star);
    expect(Math.max(...rest.filter((x) => x !== star).map((x) => one.world.wrestlers[x]!.grades.storytelling.value))).toBe(before.grades.storytelling.value);
    // a proven name: the roster's second-best Star Power, the star's still the top
    expect(after.starPower).toBeGreaterThanOrEqual(before.starPower);
    expect(after.starPower).toBeLessThanOrEqual(one.world.wrestlers[star]!.starPower);
    // nobody else changes
    for (const x of promo.roster) if (x !== who) expect(two.world.wrestlers[x]).toEqual(one.world.wrestlers[x]);
  });

  it('refuses an opening this engine doesn\'t know', () => {
    expect(() => startRoadToDecember(id(5), c, { opening: 9 })).toThrow(/no opening 9/);
  });
});

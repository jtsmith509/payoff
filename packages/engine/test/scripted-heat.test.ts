/**
 * A feud's heat through a script (D134 M2): the same path as `heatPath` when every week is dirty, a clean week builds
 * less, a blowoff ends the path, a pairing with no feud starts one, and a skipped week stops it. Read-only.
 */
import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import { ENGINE_VERSION, RULESET_VERSION, STANDARD_SCENARIO, bookerViewOf, heatPath, scriptedHeatPath, startRoadToDecember, type ScriptedWeek } from '../src';

const C = loadPinnedConstants();
const world = startRoadToDecember({ seed: 2, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(C) }, C).world;
const view = bookerViewOf(world, C)!;
const running = [...view.pairs.values()].find((p) => p.program)!;
const idle = [...view.pairs.values()].find((p) => !p.program)!;
const now = world.week + 1;
const weeks = (n: number, finish: ScriptedWeek['finish'], blowoffAt?: number): ScriptedWeek[] =>
  Array.from({ length: n }, (_, k) => ({ week: now + k, nights: 5, finish, blowoff: blowoffAt === now + k, stars: 2.5 }));

describe('scriptedHeatPath', () => {
  it('matches heatPath when every week is dirty', () => {
    const a = scriptedHeatPath(view, running.a, running.b, weeks(4, 'dirty'), C);
    const b = heatPath(view, running.a, running.b, now, now + 3, 2.5, C, () => 5);
    expect(a.map((x) => x.heat)).toEqual(b.map((x) => x.heat));
  });
  it('builds less on a clean week than a dirty one', () => {
    const dirty = scriptedHeatPath(view, running.a, running.b, weeks(1, 'dirty'), C)[0]!;
    const clean = scriptedHeatPath(view, running.a, running.b, weeks(1, 'clean'), C)[0]!;
    expect(clean.heat).toBeLessThan(dirty.heat);
  });
  it('stops after the blowoff, and at a skipped week', () => {
    expect(scriptedHeatPath(view, running.a, running.b, weeks(4, 'dirty', now + 1), C).map((x) => x.week)).toEqual([now, now + 1]);
    const gap = weeks(3, 'dirty').filter((x) => x.week !== now + 1);
    expect(scriptedHeatPath(view, running.a, running.b, gap, C).map((x) => x.week)).toEqual([now]);
  });
  it('starts a feud for a pairing that has none, and changes nothing', () => {
    const before = JSON.stringify(world);
    const p = scriptedHeatPath(view, idle.a, idle.b, weeks(2, 'dirty'), C);
    expect(p.map((x) => x.built)).toEqual([1, 2]);
    expect(JSON.stringify(world)).toBe(before);
  });
});

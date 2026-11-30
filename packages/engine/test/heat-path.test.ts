/**
 * A feud's projected path to December (D130): built weeks rise by one a week, it can end only at a big show once it
 * has BLOWOFF_MIN_WEEKS behind it, and past MAX_RUN it goes stale and its heat stops rising.
 */
import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import { ENGINE_VERSION, RULESET_VERSION, STANDARD_SCENARIO, autoWeek, bookerViewOf, heatPath, startRoadToDecember, stepWeek, type BookerView } from '../src';

const C = loadPinnedConstants();

describe('heatPath', () => {
  it('builds a week at a time, ends only at a big show, and goes stale past MAX_RUN', () => {
    const w = startRoadToDecember({ seed: 2, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(C) }, C).world;
    let a = {};
    let view: BookerView | null = null;
    for (let g = 0; g < 10 && !view; g++) {
      const s = stepWeek(w, C, a);
      if (s.kind !== 'decision') break;
      if (s.decision.kind === 'cards') view = s.decision.view;
      else if (s.decision.kind === 'owner') a = { ...a, owner: s.decision.proposal };
    }
    expect(view).not.toBeNull();
    const feud = [...view!.pairs.values()].find((p) => p.program);
    expect(feud).toBeDefined();
    const path = heatPath(view!, feud!.a, feud!.b, w.week + 1, 51, 2.5, C, () => 5);
    expect(path.map((p) => p.week)).toEqual(Array.from({ length: 51 - w.week }, (_, k) => w.week + 1 + k));
    path.forEach((p, k) => expect(p.built).toBe(feud!.program!.weeks + k + 1));
    for (const p of path) expect(p.canEnd).toBe(p.big && p.built - 1 >= C.BLOWOFF_MIN_WEEKS);
    for (const p of path) expect(p.stale).toBe(p.built > C.MAX_RUN);
    const fresh = path.filter((p) => !p.stale);
    fresh.forEach((p, k) => { if (k) expect(p.heat).toBeGreaterThanOrEqual(fresh[k - 1]!.heat - 1e-9); });
  });

  it('bookerViewOf rebuilds the booker\'s read between weeks without drawing, matching the next cards step', () => {
    let w = startRoadToDecember({ seed: 2, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(C) }, C).world;
    w = autoWeek(w, C).world;
    const before = JSON.stringify(w.estimates);
    const v = bookerViewOf(w, C)!;
    expect(JSON.stringify(w.estimates)).toBe(before);
    expect(v.pairs.size).toBeGreaterThan(0);
    let a = {};
    let next: BookerView | null = null;
    for (let g = 0; g < 10 && !next; g++) {
      const s = stepWeek(w, C, a);
      if (s.kind !== 'decision') break;
      if (s.decision.kind === 'cards') next = s.decision.view;
      else if (s.decision.kind === 'owner') a = { ...a, owner: s.decision.proposal };
    }
    for (const [k, p] of v.pairs) { const q = next!.pairs.get(k); if (q) expect(q.estBase).toBeCloseTo(p.estBase, 12); }
  });
});

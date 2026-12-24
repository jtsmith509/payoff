/**
 * A feud's projected path to December (D130): built weeks rise by one a week, it can end only at a big show once it
 * has BLOWOFF_MIN_WEEKS behind it, and past MAX_RUN it goes stale and its heat stops rising.
 */
import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import { ENGINE_VERSION, RULESET_VERSION, STANDARD_SCENARIO, autoWeek, bookerViewOf, heatPath, pairKey, startRoadToDecember, stepWeek, type BookerView } from '../src';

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
    // Going in to a show, it's the weeks behind it that count (I501): a payoff at exactly MAX_RUN is the feud's peak, not past it.
    for (const p of path) expect(p.staleIn).toBe(p.built - 1 > C.MAX_RUN);
    const fresh = path.filter((p) => !p.stale);
    fresh.forEach((p, k) => { if (k) expect(p.heat).toBeGreaterThanOrEqual(fresh[k - 1]!.heat - 1e-9); });
  });

  it('a new pairing\'s hottest start for the Classic never brings it in stale (I501)', () => {
    const w = startRoadToDecember({ seed: 2, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(C) }, C).world, view = bookerViewOf(w, C)!;
    const on = new Set(view.roster.map((r) => r.id)), fresh = [...view.pairs.values()].filter((p) => !p.program && on.has(p.a) && on.has(p.b)).slice(0, 12);
    expect(fresh.length).toBeGreaterThan(5);
    for (const p of fresh) {
      const ways = Array.from({ length: 47 - w.week }, (_, k) => w.week + 1 + k).map((start) => {
        const program = { startWeek: start, weeks: 0 } as NonNullable<typeof p.program>;
        return heatPath({ ...view, pairs: new Map(view.pairs).set(pairKey(p.a, p.b), { ...p, program }) }, p.a, p.b, start, 51, 2.5, C, () => 4).at(-1)!;
      }).filter((x) => x.canEnd);
      const best = ways.reduce((x, y) => (y.heatIn > x.heatIn + 1e-9 ? y : x));
      expect(best.built - 1).toBe(C.MAX_RUN);
      expect(best.staleIn).toBe(false);
    }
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

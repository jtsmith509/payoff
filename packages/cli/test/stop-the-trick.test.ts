import { appendFileSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { opening, play } from '../src/one-trick';
import { adjust, checkpoint, curve, curveTable, dueFinish, study, townCost, type Rules } from '../src/stop-the-trick';

it('keeps the first draw, caps a repeat and never restores heat already lost', () => {
  const d = { draw: 1, escape: 0, share: 1, stars: 4, reset: 0, stale: false };
  expect(adjust(2, 3, { ...d, draw: 0 }, { cap: 1 })).toBe(3);
  expect(adjust(2, 3, d, { cap: 1 })).toBe(2);
  expect(adjust(2, 1, d, { cap: 1 })).toBe(1);
  expect(adjust(2, 3, d, { spend: 0.2 })).toBeCloseTo(2.85);
  expect(adjust(2, 3, { ...d, escape: 1 }, { escape: 0 })).toBe(2);
  expect(adjust(0.1, 3, { ...d, escape: 1 }, { escape: 0.2 })).toBe(0);
});

it('reproduces the original habits, scoring actual bouts and comparing like openings', () => {
  const world = opening(121);
  for (const plan of ['booker', 'draw', 'dq', 'keep', 'stars', 'drop', 'fixed'] as const) {
    const r = study(world, plan, {}, 10);
    const base = play(world, plan === 'booker' ? [] : [plan], 10);
    expect(r.profit).toBe(base.profit);
    expect(r.stars).toBeCloseTo(base.rating, 10);
    expect(r.draw).toBe(base.draws);
    expect(r.dq).toBe(base.disqualifications);
    expect(r.clean + r.dirty + r.draw + r.dq + r.nc).toBe(base.rated);
  }
}, 30000);

it('a last-visit penalty needs a previous main and the opening can be replayed', () => {
  const w = opening(124), r: Rules = { tickets: 0.04 };
  expect(study(w, 'draw', r, 1)).toEqual(study(w, 'draw', {}, 1));
  expect(study(w, 'draw', r, 10).profit).toBeLessThan(study(w, 'draw', {}, 10).profit);
  expect(w.week).toBe(0);
});

it('reduces just the repeat bonus and increases cooling only past the peak', () => {
  const e = { draw: 1, escape: 0, share: 0, stars: 2, reset: 0, stale: false };
  expect(adjust(1, 2, e, { cap: 0.5 })).toBe(1.5);
  expect(adjust(1, 2, e, { fade: 0.4 })).toBe(2);
  expect(adjust(1, 2, { ...e, stale: true }, { fade: 0.4 })).toBe(1.6);
  expect(adjust(1, 2, { ...e, share: 1 }, { spend: 0.2 })).toBe(2);
});

it('a promotion that refuses all blowoffs cannot collect the advertised bonus', () => {
  const w = opening(122);
  expect(study(w, 'keep', { payoff: 0.15 }, 12)).toEqual(study(w, 'keep', {}, 12));
  expect(study(w, 'booker', { payoff: 0.15 }, 12).triggers).toBeGreaterThan(0);
  const monthly = study(w, 'sensible', { tickets: 0.02 }, 12);
  expect(monthly.bouts).toBeGreaterThan(0);
  expect(monthly.clean + monthly.dirty + monthly.draw + monthly.dq + monthly.nc).toBe(monthly.bouts);
}, 30000);

it('takes the one-year control from the longer career, including early folds', () => {
  const rules = { cap: 1, escape: 0, fade: 0.4 };
  for (const player of ['booker', 'cheap'] as const) {
    const start = opening(126);
    const year = study(start, player, rules, 52);
    const snapshots: unknown[] = [];
    study(start, player, rules, 54, row => snapshots.push(row));
    expect(snapshots).toEqual([year]);
  }
}, 30000);

it('spreads the interventions over eligible mains without changing a zero share', () => {
  for (const pct of [0, 10, 20, 35, 50, 100]) {
    const picks = Array.from({ length: 100 }, (_, i) => dueFinish(i + 1, pct));
    expect(picks.filter(Boolean)).toHaveLength(pct);
    for (let i = 1; i <= 100; i++) expect(Math.abs(picks.slice(0, i).filter(Boolean).length - i * pct / 100)).toBeLessThanOrEqual(0.50001);
  }
  const w = opening(125);
  const r = curve(w, { kind: 'draw', share: 0 }, {}, 8);
  expect(r.profit).toBe(study(w, 'booker', {}, 8).profit);
  expect(r.forced).toBe(0);
  const all = curve(w, { kind: 'draw', share: 100 }, {}, 8);
  expect(all.forced).toBeGreaterThan(0);
  expect(all.forced).toBe(all.eligible);
  expect(all.mainDraw).toBeGreaterThanOrEqual(r.mainDraw);
  expect(() => curveTable([all], [{ ...r, seed: 126 }])).toThrow('mismatched territory');
  expect(curveTable([all], [r]).gap).toBeCloseTo(all.profit - r.profit);
}, 30000);

it('charges only a repeat of that finish in the same four-show window', () => {
  expect(townCost(['clean', 'dq'], 'draw', 0.01)).toBe(0);
  expect(townCost(['draw', 'dq', 'draw', 'clean', 'draw'], 'draw', 0.01)).toBe(0.02);
  expect(townCost(['dq', 'dq', 'dq'], 'dq', 0.02)).toBe(0.06);
  expect(townCost(['clean', 'clean'], 'clean', 0.02)).toBe(0);
});

it('resumes completed careers exactly once when interrupted in the next line', () => {
  const dir = mkdtempSync(join(tmpdir(), 'payoff-q49-'));
  try {
    const path = join(dir, 'resume.jsonl');
    const row = curve(opening(121), { kind: 'policy', name: 'booker' }, {}, 1);
    const complete = JSON.stringify([121, { kind: 'policy', name: 'booker' }, {}, 1]);
    checkpoint(path).save([complete, row]);
    appendFileSync(path, '["[122,');
    const recovered = checkpoint(path);
    expect([...recovered.data]).toEqual([[complete, row]]);
    const second = JSON.stringify([122, { kind: 'policy', name: 'booker' }, {}, 1]);
    recovered.save([second, { ...row, seed: 122 }]);
    expect([...checkpoint(path).data.keys()]).toEqual([complete, second]);
    expect(readFileSync(path, 'utf8').trim().split('\n')).toHaveLength(2);
  } finally {
    rmSync(dir, { recursive: true });
  }
});

it('keeps legal payoff dates, monthly control and never-settle decisions', () => {
  const start = opening(122);
  const monthly = curve(start, { kind: 'policy', name: 'sensible' }, {}, 12);
  expect(monthly).toMatchObject(study(start, 'sensible', {}, 12));
  const early = curve(start, { kind: 'end', age: 4 }, {}, 30);
  const late = curve(start, { kind: 'end', age: 16 }, {}, 30);
  expect(early.settled).toBeGreaterThan(late.settled);
  expect(late.settled).toBeGreaterThan(0);
  expect(late.ageSum).toBeGreaterThanOrEqual(16 * late.settled);
  const keep = { kind: 'policy', name: 'keep' } as const;
  const unchanged = curve(start, keep, {}, 22);
  expect(unchanged.settled).toBe(0);
  expect(curve(start, keep, { legacy: 20 }, 22)).toEqual(unchanged);
}, 30000);

it('applies a penalty only after enough history, and never rewrites an opening', () => {
  const start = opening(123);
  const all = { kind: 'dq', share: 100 } as const;
  const today = curve(start, all, {}, 7);
  expect(curve(start, all, { fade: 0.01 }, 7)).toEqual(today);
  expect(curve(start, all, { town: 0.02 }, 7).stars).toBeLessThan(today.stars);
  expect(curve(start, all, { build: 0.3 }, 1)).toEqual(curve(start, all, {}, 1));
  expect(curve(start, all, {}, 7)).toEqual(today);
  expect(start.week).toBe(0);
}, 30000);

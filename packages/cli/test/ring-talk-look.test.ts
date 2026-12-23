import { expect, it } from 'vitest';
import { base, cast, debut, grades, look, plans, play, rosters, types } from '../src/ring-talk-look';

it('splits match skill three to one and keeps Ring out of starting heat', () => {
  for (const s of [0.1, 0.2, 0.3]) {
    expect([0, 50, 100].map(x => look(x, s))).toEqual([1 - s, 1, 1 + s]);
    expect(base([70, 50, 50], s)).toEqual({ work: 65, heat: 50 });
    expect(base([50, 70, 50], s)).toEqual({ work: 55, heat: 66 });
    expect(base([50, 50, 100], s).work).toBeCloseTo(50 * (1 + s));
    expect(base([50, 50, 0], s).heat).toBeCloseTo(50 * (1 - s));
  }
});

it('keeps the same fourteen contracts, sides and grade budget for all five drafts', () => {
  const w = debut(17), p = w.promotion!;
  expect(p.roster).toHaveLength(14);
  expect(Object.keys(types)).toHaveLength(6);
  expect(rosters).toHaveLength(5);
  const terms = (x: typeof w) => p.roster.map(id => [x.wrestlers[id]!.alignment, x.wrestlers[id]!.deal]);
  for (const name of rosters) {
    const x = cast(w, name, 0.2);
    expect(terms(x)).toEqual(terms(w));
    expect(p.roster.flatMap(id => grades(x.wrestlers[id]!)).reduce((a, b) => a + b, 0)).toBeCloseTo(2100);
    expect(x.relationships.every(r => !r.heat || (r.heat.base >= 1.02 && r.heat.base <= 1.25))).toBe(true);
  }
  expect(cast(w, 'ring', 0.2).relationships).toEqual(cast(w, 'stock', 0.2).relationships);
});

it('balances card treatments across time and territories', () => {
  for (const key of ['length', 'promo', 'finish'] as const) {
    const levels = key === 'finish' ? 4 : 3;
    for (let seed = 1; seed <= 60; seed++) {
      const cells = plans(seed).map(p => p[key]);
      expect(new Set(cells).size).toBe(levels);
      for (const v of cells) expect(cells.filter(x => v === x)).toHaveLength(12 / levels);
    }
    for (let i = 0; i < 12; i++) {
      const cells = Array.from({ length: 60 }, (_, j) => plans(j + 1)[i]![key]);
      for (const v of cells) expect(cells.filter(x => v === x)).toHaveLength(60 / levels);
    }
  }
});

it('runs real nights, preserves the opening and pairs the booker with a card trial', () => {
  const w = debut(17);
  const a = play(w, 'mix', 0.2, false, 16);
  const b = play(w, 'mix', 0.2, true, 16);
  expect(a.gate).toBeGreaterThan(0);
  expect(a.heat).toBeGreaterThan(1);
  expect(a.stars).toBeGreaterThan(0);
  expect(w.week).toBe(0);
  expect(b.blocks).toHaveLength(1);
  expect(play(w, 'mix', 0.2, false, 16)).toEqual(a);
}, 30000);

it('assigns each exact card twenty times across a roster’s 720 periods', () => {
  const counts = new Map<string, number>();
  for (let seed = 1; seed <= 60; seed++) {
    for (const cell of plans(seed)) {
      const key = JSON.stringify(cell);
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
  }
  expect(counts.size).toBe(36);
  expect(new Set(counts.values())).toEqual(new Set([20]));
});

it('moves only the chosen grade, caps it at 100 and recomputes the pair bases', () => {
  const w = debut(29), stock = cast(w, 'stock', 0.3);
  for (const [k, team] of (['ring', 'talk', 'look'] as const).entries()) {
    const x = cast(w, team, 0.3);
    for (const id of w.promotion!.roster) {
      const old = grades(w.wrestlers[id]!);
      expect(grades(x.wrestlers[id]!)).toEqual(old.map((v, j) => j === k ? Math.min(100, v + 20) : v));
    }
    const deltas = x.relationships.map((r, i) => (r.heat?.base ?? 0) - (stock.relationships[i]!.heat?.base ?? 0));
    expect(Math.min(...deltas)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...deltas) > 0).toBe(team !== 'ring');
  }
});

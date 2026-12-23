import { expect, it } from 'vitest';
import { qbasePair, type Card } from '@payoff/engine';
import { fitTrial, dealtType, pairedProfit, classify, follow, forecastShift, ticketFactor, base, cast, debut, grades, look, plans, play, rosters, types } from '../src/ring-talk-look';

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

it('replaces only estimated pair quality and preserves the same forecast error', () => {
  const a = { physicality: 20, storytelling: 80, persona: 90 };
  const b = { physicality: 90, storytelling: 40, persona: 30 };
  const old = qbasePair(a, b).reduce((n, q) => n + q, 0) / 4;
  // 60% toward the weaker grade on each axis, before applying Look.
  const target = base([48, 56, 54], 0.2).work * 1.010 / 100;
  for (const z of [-1.2, 0, 0.9]) {
    const sigma = 0.125;
    expect(old * Math.exp(sigma * (z + forecastShift(a, b, 0.2, sigma))))
      .toBeCloseTo(target * Math.exp(sigma * z), 12);
  }
  expect(forecastShift(a, b, 0.2, 0.125)).toBe(forecastShift(b, a, 0.2, 0.125));
});

it('counts a draft pick once, leaves outliers out and handles close types', () => {
  for (const [name, triple] of Object.entries(types)) expect(classify(triple, 20)).toBe(name);
  expect(classify([38, 30, 86], 20)).toBe('idol');
  expect(classify([20, 40, 70], 20)).toBe('giant');
  expect(classify([99, 99, 99], 20)).toBe('none');
  expect(classify([71, 50, 50], 20)).toBe('none');
  expect(classify([71, 50, 50], 25)).toBe('all');
  expect([0, 50, 100].map(ticketFactor)).toEqual([0.8, 1, 1.2]);
});

it('replays the original draft and tests each finish from the first week', () => {
  const w = debut(1);
  const rows = follow(w, 'looks', 3);
  expect(rows.map(x => x.arm)).toEqual(['original', 'aware', 'wide', 'tickets', 'short', 'first', 'second']);
  expect(rows[0]!.profit).toBe(play(w, 'looks', 0.2, false, 3).profit);
  expect(rows.map(x => x.s)).toEqual([0.2, 0.2, 0.3, 0.2, 0.2, 0.2, 0.2]);
  expect(rows[4]!.trimmed).toBeGreaterThan(0);
  expect(rows.filter(r => r.arm !== 'short').every(r => !r.trimmed)).toBe(true);
  expect(rows.slice(-2).map(r => r.blocks[0]?.finish)).toEqual(['draw', 'clean']);
  expect(rows.slice(-2).every(r => r.blocks[0]?.weeks === 3)).toBe(true);
  expect(w.week).toBe(0);
}, 30000);

it('uses the backlog cutoffs, resolving a giant who also qualifies as an idol only once', () => {
  expect(dealtType([40, 40, 70], 250)).toBe('giant');
  expect(dealtType([40, 40, 70], 249)).toBe('idol');
  expect(dealtType([60, 60, 45], 220)).toBe('worker');
  expect(dealtType([65, 45, 45], 220)).toBe('technician');
  expect(dealtType([40, 65, 45], 220)).toBe('talker');
  expect(dealtType([40, 60, 50], 220)).toBe('all');
  expect(dealtType([40, 61, 50], 220)).toBe('none');
});

it('takes the margin on matched differences, rejecting a shuffled or incomplete comparison', () => {
  const a = Array.from({ length: 60 }, (_, i) => ({ seed: i + 1, profit: 1000 * i }));
  const b = a.map(r => ({ ...r, profit: r.profit - 10 }));
  expect(pairedProfit(a, b)).toEqual({ mean: 10, margin95: 0 });
  expect(() => pairedProfit(a, b.slice(1))).toThrow();
  expect(() => pairedProfit(a, b.reverse())).toThrow();
});

it('keeps the booker’s main when a fifth mandatory twenty-minute draw cannot fit the loop', () => {
  const card: Card = { id: 'loop', kind: 'loop', matches: Array.from({ length: 6 }, (_, i) => ({
    id: String(i), wrestlers: ['a' + i, 'b' + i], plannedWinner: 'a' + i,
    minutes: i < 4 ? 20 : 5, finish: i < 4 ? 'draw' : 'clean',
  })) };
  const changed = card.matches.map((m, i) => i === 5 ? { ...m, minutes: 20, finish: 'draw' as const } : m);
  expect(fitTrial(card, changed, 3)).toEqual(card.matches);
  expect(fitTrial(card, changed.slice(1), 3).at(-1)?.finish).toBe('draw');
});

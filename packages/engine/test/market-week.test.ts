import { expect, it } from 'vitest';
import { cents, joinChance, leaveFor, marketWeek, stayWeeks, territoryPull, type MarketWeekInput } from '../src';
import { c, career } from './market-fixtures';

const w = career(2), outside = w.outside!, week = 17;
const listed = new Map(w.talentPool.map(({ id }) => [id, { character: w.characters[id]!, wrestler: w.wrestlers[id]! }]));
const input: MarketWeekInput = { seed: 2, week, market: outside, pool: w.talentPool, listed, pull: 1, wearing: new Set(),
  worn: new Map(), contacts: w.contacts, nextSeq: w.nextCharacterSeq, c };

it('big names want a bigger territory', () => {
  expect(territoryPull([], 0)).toBeCloseTo(0.909, 3);
  expect(territoryPull([cents(300000), cents(360000)], 2500)).toBe(1.875);
  expect([0, 200, 450, 600, 700, 900].map(s => +joinChance(s, 1, 'ordinary').toFixed(3))).toEqual([1, 0.996, 0.668, 0.264, 0.124, 0.031]);
  expect(joinChance(700, 1.875, 'ordinary')).toBeCloseTo(0.767, 3);
  expect(joinChance(450, 1, 'thin')).toBeCloseTo(0.378, 3);
});

it('names leave sooner', () => {
  expect([0, 450, 700].map(s => stayWeeks(s, 'ordinary', 0.5))).toEqual([7, 4, 3]);
  expect([stayWeeks(0, 'rich', 0), stayWeeks(0, 'rich', 0.999)]).toEqual([3, 10]);
});

it('gives the same week twice, whoever else is signed', () => {
  const a = marketWeek(input), b = marketWeek({ ...input, pool: input.pool.slice(1) });
  expect(marketWeek(input)).toEqual(a);
  expect(a.joined).toEqual(b.joined);
  expect(a.gone).toHaveLength(input.pool.length);
  expect(a.gone.slice(1)).toEqual(b.gone);
  expect(a.market.cast.filter(p => p.id !== input.pool[0]!.id)).toEqual(b.market.cast);
});

it('a released wrestler stays away 12 weeks, even during cuts', () => {
  const id = w.promotion!.roster[0]!;
  for (let n = 0; n < 500; n++) {
    const p = leaveFor({ character: w.characters[id]!, wrestler: w.wrestlers[id]! }, 'released', week, 'X1', week + n % 26);
    expect(p.until).toBeGreaterThanOrEqual(week + 12);
    expect(p.wrestler.deal).toBeUndefined();
    expect(p.yours?.signed).toBe(1);
    expect(marketWeek({ ...input, seed: n, week: week + 1, pool: [], market: { ...outside, cast: [p] } }).joined).toHaveLength(0);
  }
});

it('nobody joins wearing a face already in the territory', () => {
  const p = outside.cast[0]!, face = w.wrestlers[w.promotion!.roster[0]!]!.face!;
  const trial = { ...input, pull: 100, pool: [], market: { ...outside, cast: [{ ...p, until: week, wrestler: { ...p.wrestler, face } }] } };
  expect(marketWeek(trial).joined).toHaveLength(1);
  const blocked = marketWeek({ ...trial, wearing: new Set([face]) });
  expect(blocked.joined).toHaveLength(0);
  expect(blocked.market.cast[0]!.until).toBeGreaterThan(week);
});

it('a stretch runs 8 to 16 weeks and half are ordinary', () => {
  let ordinary = 0;
  for (let seed = 1; seed <= 4000; seed++) {
    const s = marketWeek({ ...input, seed, market: { ...outside, cast: [] }, pool: [] }).started!;
    expect(s.until - s.from).toBeGreaterThanOrEqual(8);
    expect(s.until - s.from).toBeLessThanOrEqual(16);
    if (s.kind === 'ordinary') ordinary++;
  }
  expect(ordinary).toBeGreaterThanOrEqual(1920);
  expect(ordinary).toBeLessThanOrEqual(2080);
});

it('a rich stretch frees people from the named office and a thin one sends them there', () => {
  let rich = 0, thin = 0, eligible = 0, freed = 0;
  const cast = outside.cast.map(x => ({ ...x, until: 50 }));
  for (let seed = 1; seed <= 2000 && (rich < 200 || thin < 200); seed++) {
    const s = marketWeek({ ...input, seed, market: { ...outside, cast: [] }, pool: [] }).started!;
    if (s.kind === 'rich' && rich < 200) {
      const result = marketWeek({ ...input, seed, market: { ...outside, cast }, pool: [] });
      eligible += cast.filter(x => x.officeId === s.officeId).length;
      for (const p of cast) {
        const now = result.market.cast.find(x => x.id === p.id);
        if (now?.until === 50) continue;
        expect(p.officeId).toBe(s.officeId);
        if (now?.officeId === p.officeId && now.since === 0) expect(now.until).toBeLessThan(week + 8);
        freed++;
      }
      rich++;
    } else if (s.kind === 'thin' && thin < 200) {
      const result = marketWeek({ ...input, seed, market: { ...outside, cast: [{ ...cast[0]!, until: week }] }, pull: 0 });
      expect(result.gone.every(x => x.officeId === s.officeId)).toBe(true);
      expect(result.market.cast.every(p => p.officeId === s.officeId)).toBe(true);
      thin++;
    }
  }
  expect([rich, thin]).toEqual([200, 200]);
  expect(freed / eligible).toBeGreaterThan(0.45);
  expect(freed / eligible).toBeLessThan(0.55);
});

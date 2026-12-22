/**
 * The booker under the rotate loop (I410): on a weeknight-only week he weighs each running feud that met last week
 * twice, together and apart, and keeps the card that rates higher. Apart, the feud gets its promo and each side wrestles
 * someone else; a hot enough feud still meets. Big weeks, and worlds without the rules, book exactly as before.
 */
import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants, type Constants } from '@payoff/constants';
import {
  DEFAULT_HOOKS, ENGINE_VERSION, RULESET_VERSION, STANDARD_SCENARIO, calendarWeek, createDraftWorld, feudDrops, generateDraftPool,
  generateWorld, greedyBooker, officeDraft, openStreams, pairKey, syntheticBookerView, tick,
  type BookerView, type Meeting, type SimHooks, type WeekCards, type World,
} from '../src/index';
import { C } from './fixtures/territory';

const gen = (seed: number): World => generateWorld({ seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(C) }, C);
const eight = [
  ['face', 40, 60, 70], ['heel', 30, 60, 65], ['face', 20, 60, 60], ['heel', 10, 60, 55],
  ['face', 5, 60, 50], ['heel', 4, 60, 45], ['face', 3, 60, 40], ['heel', 2, 60, 35],
] as const;
const W = (i: number) => `W${i + 10}`;
const met = (week: number): Meeting => ({ week, loop: true, winner: null, finish: 'dq', minutes: 15, big: false, blowoff: false });

/** A week-3 view with one running feud, W10–W11 at the given heat, which met on the last two weeknight cards. */
const viewOf = (heat: number, rules = true, week = 3): BookerView => {
  const v = syntheticBookerView({ week, roster: eight, programs: [[0, 1, 2, heat]] });
  const pairs = new Map(v.pairs);
  const k = pairKey(W(0), W(1));
  pairs.set(k, { ...pairs.get(k)!, recent: [met(week - 2), met(week - 1)] });
  return { ...v, pairs, ...(rules ? { repeatRules: 'rotate-v1' as const } : {}) };
};
const book = (v: BookerView, c: Constants = C): WeekCards => greedyBooker(v, c, openStreams(gen(1).rng).ai);
const together = (wc: WeekCards, a: string, b: string) => wc.loop.matches.some((m) => pairKey(m.wrestlers[0], m.wrestlers[1]) === pairKey(a, b));
const onCard = (wc: WeekCards, x: string) => wc.loop.matches.some((m) => m.wrestlers.includes(x));
const promoBetween = (wc: WeekCards, a: string, b: string) => (wc.loop.segments ?? []).some((s) => [s.wrestlerId, s.targetId].sort().join() === [a, b].sort().join());

describe('the booker rotates a feud that met last week', () => {
  it('week 3 is a weeknight-only week (the cases below rely on it)', () => {
    expect(calendarWeek(3).isBigShowWeek).toBe(false);
  });

  it('(a) a cool feud rests: each side wrestles someone else, the feud gets its promo, and he says so', () => {
    const wc = book(viewOf(1.0));
    expect(together(wc, W(0), W(1))).toBe(false);
    expect(onCard(wc, W(0)) && onCard(wc, W(1))).toBe(true);
    expect(promoBetween(wc, W(0), W(1))).toBe(true);
    expect(wc.notes?.loop).toContain('W10 and W11 met last week; the feud gets a promo tonight.');
  });

  it('(b) a hot feud still meets: the card rates higher with them together, cost and all', () => {
    const wc = book(viewOf(2.2));
    expect(together(wc, W(0), W(1))).toBe(true);
    expect(wc.notes?.loop ?? '').not.toContain('met last week');
  });

  it('(d) a big week books as it would without the rules', () => {
    const big = [...Array(12).keys()].map((k) => k + 2).find((w) => calendarWeek(w).isBigShowWeek)!;
    expect(book(viewOf(1.0, true, big))).toEqual(book(viewOf(1.0, false, big)));
  });

  it('(f) he lifts a pairing that has never met, as the ring does, not only pairs on record', () => {
    // A record with no meetings, no program and the default heat is the same pair as no record at all: same cards either way.
    const v = viewOf(1.0);
    // Half the roster loses its records, so a booker who lifted only pairs on record would favour the other half.
    const off = new Set([W(2), W(4), W(6)]);
    const bare = new Map([...v.pairs].filter(([, p]) => p.program || p.recent?.length || p.estHeat !== 1 || !(off.has(p.a) || off.has(p.b))));
    expect(bare.size).toBeLessThan(v.pairs.size);
    expect(book({ ...v, pairs: bare })).toEqual(book(v));
  });

  it('(e) without the rules he books as on the commit before the rotate loop (426e5054)', () => {
    // sha256 of the cards' JSON there, for this view with heat 1.0 and with 2.2 (the same cards).
    const BEFORE = '015828bf05178f78f2cdac8265e27efbb9fdd2bfc3ca81fa33cbe61bb25636dc';
    for (const heat of [1.0, 2.2]) expect(createHash('sha256').update(JSON.stringify(book(viewOf(heat, false)))).digest('hex')).toBe(BEFORE);
  });
});

describe('(c) a rested feud is still a booked feud (Review Focus 3)', () => {
  const c = loadPinnedConstants();
  it('the promo week keeps its unbooked count at 0, and he never drops it for resting', () => {
    const pool = generateDraftPool({ seed: 7, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(c) }, c);
    let w = createDraftWorld(pool, officeDraft(pool, 'booker'), c, { halls: true, admission: true, finishes: true, feuds: true, promos: true, starPowerRules: 'walk-v1', repeatRules: 'rotate-v1' });
    const viewAt = (world: World) => { let v: BookerView | undefined; tick(world, { constants: c, hooks: { ...DEFAULT_HOOKS, bookCards: (i) => { v = i.view; return DEFAULT_HOOKS.bookCards(i); } } }); return v!; };
    let found = 0;
    for (let k = 0; k < 40; k++) {
      let cards: WeekCards | undefined;
      let view: BookerView | undefined;
      const hooks: SimHooks = { ...DEFAULT_HOOKS, bookCards: (input) => { view = input.view; cards = DEFAULT_HOOKS.bookCards(input); return cards; } };
      w = tick(w, { constants: c, hooks }).world;
      if (!cards?.notes?.loop?.includes('met last week; the feud gets a promo tonight.')) continue;
      for (const p of view!.pairs.values()) {
        if (!p.program || together(cards, p.a, p.b) || !promoBetween(cards, p.a, p.b)) continue;
        const rel = w.relationships.find((r) => r.key === pairKey(p.a, p.b))!;
        expect(rel.program).not.toBeNull();
        expect(rel.program!.unbooked ?? 0).toBe(0);
        expect(feudDrops(viewAt(w), c).map((d) => pairKey(d.a, d.b))).not.toContain(pairKey(p.a, p.b));
        found++;
      }
    }
    expect(found).toBeGreaterThan(0);
  });
});

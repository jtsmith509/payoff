/**
 * The rotate loop in the ring (I410): a weeknight bout between a pair who met on last week's weeknight card rates a
 * step lower a week in a row, never on a blowoff or a big card, and a world without the rules plays exactly as before.
 */
import { expectReplay } from './fixtures/replay';
import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import {
  DEFAULT_HOOKS, ENGINE_VERSION, boutForecast, repeatFor, RULESET_VERSION, STANDARD_SCENARIO, ScriptedRng, boutRepeatMult, createDraftWorld,
  generateDraftPool, loopStreak, officeDraft, pairKey, repeatMult, resolveMatchModel, tick,
  type BookerView, type MatchContext, type SimHooks, type World,
} from '../src/index';

const c = loadPinnedConstants();
const id = (seed: number) => ({ seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(c) });
const draft = (repeatRules: boolean, seed = 7): World => {
  const pool = generateDraftPool(id(seed), c);
  return createDraftWorld(pool, officeDraft(pool, 'booker'), c, { halls: true, admission: true, finishes: true, feuds: true, promos: true, starPowerRules: 'walk-v1', ...(repeatRules ? { repeatRules: 'rotate-v1' as const } : {}) });
};
/** The same seed-7 world without the rules, four weeks in, hashed on the commit before the rotate loop (426e5054). */
const BEFORE_HASH = 'ad09f7fdb1e6936b0705c99a050116eabc8d3f636e491a0b088bc0686a54e768';
const fixed = () => ({ rng: new ScriptedRng({ normals: [0, 0, 0] }), aiRng: new ScriptedRng({ floats: [...Array(8).fill(0), ...Array(4).fill(0.999)] }) });

describe('boutRepeatMult', () => {
  it('charges a weeknight repeat, never a blowoff, a big card or a world without the rules', () => {
    expect(boutRepeatMult('rotate-v1', 'loop', false, 1)).toBe(repeatMult(1));
    expect(boutRepeatMult('rotate-v1', 'loop', false, 3)).toBe(repeatMult(3));
    expect(boutRepeatMult('rotate-v1', 'loop', true, 3)).toBeUndefined();
    expect(boutRepeatMult('rotate-v1', 'big', false, 3)).toBeUndefined();
    expect(boutRepeatMult(undefined, 'loop', false, 3)).toBeUndefined();
  });
  it('lifts a fresh weeknight pairing, a blowoff included, never a big card or a world without the rules', () => {
    expect(boutRepeatMult('rotate-v1', 'loop', false, 0)).toBeCloseTo(1.1, 10);
    expect(boutRepeatMult('rotate-v1', 'loop', true, 0)).toBeCloseTo(1.1, 10);
    expect(boutRepeatMult('rotate-v1', 'big', false, 0)).toBeUndefined();
    expect(boutRepeatMult(undefined, 'loop', false, 0)).toBeUndefined();
  });
});

describe('the cost in the rating', () => {
  it('the multiplier scales the rating and nothing else', () => {
    // A real weeknight bout's context, resolved twice on fixed draws: with the cost, and without it.
    let seen: MatchContext | undefined;
    const hooks: SimHooks = { ...DEFAULT_HOOKS, resolveMatch: (ctx) => { if (!seen && ctx.cardKind === 'loop') seen = ctx; return DEFAULT_HOOKS.resolveMatch(ctx); } };
    tick(draft(true), { constants: c, hooks });
    const { repeat: _r, ...bare } = seen!;
    const without = resolveMatchModel({ ...bare, ...fixed() });
    const withCost = resolveMatchModel({ ...bare, repeat: 0.9, ...fixed() });
    expect(withCost.mOut! / without.mOut!).toBeCloseTo(0.9, 10);
  });

  it('a pair on last week\'s weeknight card meets this week at a cost, and the result says so', () => {
    let w = tick(draft(true), { constants: c, hooks: DEFAULT_HOOKS }).world;
    const ctxs: MatchContext[] = [];
    const hooks: SimHooks = { ...DEFAULT_HOOKS, resolveMatch: (ctx) => { ctxs.push(ctx); return DEFAULT_HOOKS.resolveMatch(ctx); } };
    const r = tick(w, { constants: c, hooks });
    const streakOf = (ctx: MatchContext) => loopStreak(w.relationships.find((x) => x.key === pairKey(ctx.match.wrestlers[0], ctx.match.wrestlers[1]))?.meetings, 2);
    const repeated = ctxs.filter((x) => x.cardKind === 'loop' && !x.match.blowoff && streakOf(x) > 0);
    expect(repeated.length).toBeGreaterThan(0);
    const fresh = ctxs.filter((x) => x.cardKind === 'loop' && streakOf(x) === 0);
    expect(fresh.length).toBeGreaterThan(0);
    for (const x of repeated) expect(x.repeat).toBeCloseTo(repeatMult(1), 10);
    for (const x of fresh) expect(x.repeat).toBeCloseTo(1.1, 10);
    for (const x of ctxs.filter((y) => !repeated.includes(y) && !fresh.includes(y))) expect(x.repeat).toBeUndefined();
    const marked = r.events.filter((e) => e.type === 'match_result' && (e.payload as { repeat?: unknown }).repeat).map((e) => (e.payload as { repeat: { streak: number; mult: number } }).repeat);
    expect(marked.length).toBe(repeated.length + fresh.length);
    expect(marked).toContainEqual({ streak: 1, mult: repeatMult(1) });
    expect(marked).toContainEqual({ streak: 0, mult: 1.1 });
    w = r.world;
  });

  it('a world without the rules plays exactly as before', () => {
    let w = draft(false);
    for (let k = 0; k < 4; k++) w = tick(w, { constants: c, hooks: DEFAULT_HOOKS }).world;
    expectReplay({ ...w, identity: { ...w.identity, engineVersion: 'x' } }, BEFORE_HASH);
  });
});

describe('the booker sees the cost (forecast and view)', () => {
  /** Week 2 of a rules world: the view the booker books from, and what the week then ran. */
  const weekTwo = (rules: boolean) => {
    const w = tick(draft(rules), { constants: c, hooks: DEFAULT_HOOKS }).world;
    let view: BookerView | undefined;
    const hooks: SimHooks = { ...DEFAULT_HOOKS, bookCards: (input) => { view = input.view; return DEFAULT_HOOKS.bookCards(input); } };
    const r = tick(w, { constants: c, hooks });
    return { w, view: view!, events: r.events };
  };

  it('repeatFor charges a weeknight repeat under the rules only', () => {
    const { view, w } = weekTwo(true);
    expect(view.repeatRules).toBe('rotate-v1');
    const rel = w.relationships.find((x) => loopStreak(x.meetings, 2) === 1)!;
    expect(repeatFor(view, rel.a, rel.b, 'loop', false)).toEqual({ streak: 1, mult: repeatMult(1) });
    expect(repeatFor(view, rel.a, rel.b, 'loop', true)).toBeNull();
    const fresh = view.roster.flatMap((x) => view.roster.map((y) => [x.id, y.id] as const)).find(([a, b]) => a < b && loopStreak(w.relationships.find((x) => x.key === pairKey(a, b))?.meetings, 2) === 0)!;
    expect(repeatFor(view, fresh[0], fresh[1], 'loop', false)).toEqual({ streak: 0, mult: expect.closeTo(1.1, 10) });
    expect(repeatFor(view, rel.a, rel.b, 'big', false)).toBeNull();
    const { view: plain } = weekTwo(false);
    expect(plain.repeatRules).toBeUndefined();
    expect(repeatFor(plain, rel.a, rel.b, 'loop', false)).toBeNull();
  });

  it('the forecast takes the cost into M, like any multiplier on the match', () => {
    const { view, w } = weekTwo(true);
    const rel = w.relationships.find((x) => loopStreak(x.meetings, 2) === 1 && view.roster.some((r) => r.id === x.a) && view.roster.some((r) => r.id === x.b))!;
    const base = { kind: 'loop' as const, wrestlers: [rel.a, rel.b] as const, label: 'main' as const, minutes: 15, matchCount: 6 };
    const { repeatRules: _r, ...without } = view;
    expect(boutForecast(view, base, c)!.stars).toEqual(boutForecast(without as BookerView, { ...base, occasion: repeatMult(1) }, c)!.stars);
    expect(boutForecast(view, { ...base, blowoff: true }, c)!.stars).toEqual(boutForecast(without as BookerView, base, c)!.stars);
    const other = view.roster.find((r) => r.id !== rel.a && loopStreak(w.relationships.find((x) => x.key === pairKey(rel.a, r.id))?.meetings, 2) === 0)!;
    const freshBout = { ...base, wrestlers: [rel.a, other.id] as const };
    expect(boutForecast(view, freshBout, c)!.stars).toEqual(boutForecast(without as BookerView, { ...freshBout, occasion: repeatMult(0) }, c)!.stars);
  });

  it('what the booker expected is what the ring charged (Review Focus 2)', () => {
    const { view, events } = weekTwo(true);
    const results = events.filter((e) => e.type === 'match_result' && e.payload.cardKind === 'loop');
    expect(results.some((e) => e.payload.repeat)).toBe(true);
    for (const e of results) {
      const [a, b] = e.participants as [string, string];
      const booked = e.payload.booked as { blowoff: boolean };
      const want = repeatFor(view, a, b, 'loop', booked.blowoff);
      const got = e.payload.repeat as { streak: number; mult: number } | undefined;
      expect(got ?? null).toEqual(want);
    }
  });
});

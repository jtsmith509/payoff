/**
 * The feud rules (D209): a feud is declared (by the owner or the booker) or grows when a pair's heat crosses a line; a
 * declared one lapses after weeks apart, a grown one fades, a blowoff or a Drop cools the pair down.
 */
import { describe, expect, it } from 'vitest';
import { loadPinnedConstants } from '@payoff/constants';
import {
  FEUD_COOL_WEEKS, FEUD_FADE, FEUD_LAPSE_WEEKS, cooling, feudProblems, feudWeek, heatValue, heatWeek, openPremise,
  type FeudCtx, type FeudWeekInput, type PairWeek, type Relationship,
} from '../src/index';

const c = loadPinnedConstants();
const staff = { longTermPlanning: 50, framing: 50 };
const WEEK = 20;
type Rel = FeudWeekInput['rel'];
const rel = (o: Partial<Rel> = {}): Rel => ({ heat: { base: 1.1, exponent: 2 }, program: null, storyAngleWeeksLeft: 0, ...o });
const met = (stars = 3, blowoff = false): PairWeek => ({ matches: [{ stars, finish: 'clean', blowoff, townId: 'T-A', winner: 'A' }], segment: false });
const input = (o: Partial<FeudWeekInput>): FeudWeekInput => ({ rel: rel(), week: WEEK, record: null, staff, c, growHeat: 99, paused: false, feudingElsewhere: false, ...o });
const heatOf = (r: { readonly heat: { readonly base: number; readonly exponent: number } | null }) => heatValue(r.heat!.base, r.heat!.exponent);
/** A line between a worked week's heat before and after, so the week crosses it. */
const lineCrossedBy = (r: Rel, record: PairWeek) => {
  const after = heatWeek({ ...r, program: null }, WEEK, record, staff, c);
  return (heatValue(r.heat!.base, r.heat!.exponent) + heatOf(after)) / 2;
};

describe('feudWeek: how a feud begins', () => {
  it('carries the last weeknight rating into a promo without a match', () => {
    const r = feudWeek(input({ rel: rel({ lastLoopStars: 4 }), declared: 'owner', record: { matches: [], segment: true } }));
    expect(r.chapter).toBeCloseTo(1.18);
  });

  it('owner declaration opens a program with no match', () => {
    const r = feudWeek(input({ declared: 'owner' }));
    expect(r.program).toEqual({ startWeek: WEEK, weeks: 0, how: 'declared', by: 'owner', unbooked: 0 });
    expect(r.programStarted).toBe(true);
    expect(r.declaredNow).toBe(true);
    expect(r.ended).toBeNull();
  });

  it('an owner declaration with no match opens the premise named with it', () => {
    const premise = openPremise({ kind: 'size', favoured: 'A', fit: 'strong' });
    expect(feudWeek(input({ declared: 'owner', opening: premise })).program?.premise).toEqual(premise);
  });

  it("a declared feud's first worked week is built week 1", () => {
    const r = feudWeek(input({ declared: 'booker', record: met() }));
    expect(r.program).toMatchObject({ startWeek: WEEK, weeks: 1, how: 'declared', by: 'booker', unbooked: 0 });
    const opened = feudWeek(input({ declared: 'owner' }));
    const next = feudWeek(input({ rel: rel({ program: opened.program }), week: WEEK + 1, record: met() }));
    expect(next.program).toMatchObject({ startWeek: WEEK, weeks: 1, how: 'declared', by: 'owner' });
  });

  it("a worked pair that isn't a feud gets heat but no program", () => {
    const r = feudWeek(input({ record: met() }));
    const plain = heatWeek({ ...rel(), program: null }, WEEK, met(), staff, c);
    expect(r.program).toBeNull();
    expect(r.heat.exponent).toBe(plain.heat.exponent);
    expect(r.stale).toBe(false);
    expect(r.grown).toBe(false);
    expect(r.programStarted).toBe(false);
  });

  it('heat crossing the line grows a feud', () => {
    const growHeat = lineCrossedBy(rel(), met());
    const r = feudWeek(input({ record: met(), growHeat }));
    expect(r.program).toMatchObject({ startWeek: WEEK, weeks: 1, how: 'grown' });
    expect(r.program?.by).toBeUndefined();
    expect(r.grown).toBe(true);
    expect(r.programStarted).toBe(true);
  });

  it("heat already over the line doesn't grow one", () => {
    const r = feudWeek(input({ record: met(), growHeat: heatOf(rel()) - 0.01 }));
    expect(r.program).toBeNull();
    expect(r.grown).toBe(false);
  });

  it("a cooling pair doesn't grow, nor one with a wrestler feuding elsewhere", () => {
    const growHeat = lineCrossedBy(rel(), met());
    expect(feudWeek(input({ rel: rel({ feudEnd: { week: WEEK - 3, reason: 'blowoff' } }), record: met(), growHeat })).program).toBeNull();
    expect(feudWeek(input({ record: met(), growHeat, feudingElsewhere: true })).program).toBeNull();
  });

  it('the owner takes over a grown feud', () => {
    const premise = openPremise({ kind: 'size', favoured: 'A', fit: 'strong' });
    const grown = { startWeek: WEEK - 4, weeks: 4, how: 'grown' as const, premise };
    const r = feudWeek(input({ rel: rel({ program: grown }), declared: 'owner' }));
    expect(r.program).toEqual({ startWeek: WEEK - 4, weeks: 4, premise, how: 'declared', by: 'owner', unbooked: 0 });
    expect(r.programStarted).toBe(false);
    expect(r.ended).toBeNull();
  });
});

describe('feudWeek: how a feud ends', () => {
  const declared = { startWeek: WEEK - 5, weeks: 3, how: 'declared' as const, by: 'owner' as const, unbooked: 0 };

  it('a declared feud apart three weeks lapses', () => {
    let r = rel({ program: declared });
    const seen: Array<number | undefined> = [];
    let last = feudWeek(input({ rel: r }));
    for (let k = 0; k < FEUD_LAPSE_WEEKS; k++) {
      last = feudWeek(input({ rel: r, week: WEEK + k }));
      seen.push(last.program?.unbooked);
      r = rel({ program: last.program, heat: last.heat });
    }
    expect(seen).toEqual([1, 2, undefined]);
    expect(last.ended).toBe('lapsed');
    expect(last.program).toBeNull();
  });

  it('a week apart decays the heat and adds no built week', () => {
    const r = feudWeek(input({ rel: rel({ program: declared }) }));
    expect(r.heat.exponent).toBeLessThan(2);
    expect(r.program).toMatchObject({ weeks: 3, unbooked: 1 });
    expect(r.programEnded).toBeNull();
  });

  it("paused week doesn't count toward the lapse", () => {
    const r = feudWeek(input({ rel: rel({ program: { ...declared, unbooked: 2 } }), paused: true }));
    expect(r.program).toMatchObject({ unbooked: 2 });
    expect(r.ended).toBeNull();
  });

  it('a worked week clears the count', () => {
    expect(feudWeek(input({ rel: rel({ program: { ...declared, unbooked: 2 } }), record: met() })).program).toMatchObject({ unbooked: 0, weeks: 4 });
  });

  it('a grown feud fades under the line × FEUD_FADE', () => {
    const grown = { startWeek: WEEK - 2, weeks: 2, how: 'grown' as const };
    const after = heatWeek({ ...rel(), program: null }, WEEK, null, staff, c);
    const r = feudWeek(input({ rel: rel({ program: grown }), growHeat: heatOf(after) / FEUD_FADE + 0.01 }));
    expect(r.ended).toBe('faded');
    expect(r.program).toBeNull();
  });

  it('a grown feud apart decays but runs on while over the fade line', () => {
    const grown = { startWeek: WEEK - 2, weeks: 2, how: 'grown' as const };
    const r = feudWeek(input({ rel: rel({ program: grown }), growHeat: heatOf(rel()) }));
    expect(r.ended).toBeNull();
    expect(r.program).toEqual(grown);
  });

  it("a blowoff ends it 'blowoff'", () => {
    const r = feudWeek(input({ rel: rel({ program: { ...declared, weeks: 5 } }), record: met(3.5, true) }));
    expect(r.ended).toBe('blowoff');
    expect(r.program).toBeNull();
    expect(r.programEnded).toBe('blowoff');
  });

  it("a drop ends it 'dropped', the heat decayed as apart", () => {
    const r = feudWeek(input({ rel: rel({ program: declared }), dropped: true }));
    expect(r.ended).toBe('dropped');
    expect(r.program).toBeNull();
    expect(r.heat.exponent).toBe(heatWeek({ ...rel(), program: null }, WEEK, null, staff, c).heat.exponent);
  });
});

describe('cooling', () => {
  it('runs FEUD_COOL_WEEKS after a blowoff or a drop, not after a lapse', () => {
    expect(cooling({ feudEnd: { week: WEEK - (FEUD_COOL_WEEKS - 1), reason: 'blowoff' } }, WEEK)).toBe(true);
    expect(cooling({ feudEnd: { week: WEEK - FEUD_COOL_WEEKS, reason: 'blowoff' } }, WEEK)).toBe(false);
    expect(cooling({ feudEnd: { week: WEEK - 1, reason: 'dropped' } }, WEEK)).toBe(true);
    expect(cooling({ feudEnd: { week: WEEK - 1, reason: 'lapsed' } }, WEEK)).toBe(false);
    expect(cooling({}, WEEK)).toBe(false);
  });
});

describe('feudProblems', () => {
  const programs = new Map<string, Relationship['program']>();
  const coolingPairs = new Set<string>();
  const key = (a: string, b: string) => (a < b ? `${a}&${b}` : `${b}&${a}`);
  const ctx: FeudCtx = {
    programOf: (a, b) => programs.get(key(a, b)) ?? null,
    coolingOf: (a, b) => coolingPairs.has(key(a, b)),
    feuding: (id) => [...programs.entries()].some(([k, p]) => p && k.split('&').includes(id)),
    division: (id) => (id.startsWith('W') ? 'women' : 'men'),
  };
  const booked = [{ wrestlers: ['A', 'B'] as const }, { wrestlers: ['C', 'D'] as const }];
  const run = (feuds: Parameters<typeof feudProblems>[0], rules = true) => feudProblems(feuds, rules, booked, ctx);

  it('nothing to check, nothing wrong', () => {
    expect(run(undefined)).toEqual([]);
    expect(run(undefined, false)).toEqual([]);
    expect(run({ declare: [{ a: 'A', b: 'B', by: 'booker' }] })).toEqual([]);
  });
  it('without the rules the cards can carry no feud', () => {
    expect(run({ declare: [{ a: 'A', b: 'B', by: 'owner' }] }, false)).toEqual(['this world has no feud rules, so the cards can declare no feud']);
  });
  it('a declaration names two wrestlers of one division', () => {
    expect(run({ declare: [{ a: 'A', b: 'A', by: 'owner' }] })).toHaveLength(1);
    expect(run({ declare: [{ a: 'A', b: 'W1', by: 'owner' }] })).toHaveLength(1);
  });
  it("an owner's declaration needn't be booked; a booker's must", () => {
    expect(run({ declare: [{ a: 'A', b: 'C', by: 'owner' }] })).toEqual([]);
    expect(run({ declare: [{ a: 'A', b: 'C', by: 'booker' }] })).toHaveLength(1);
  });
  it('a wrestler feuding with someone else, or named in two declarations, is refused', () => {
    programs.set(key('A', 'E'), { startWeek: 1, weeks: 2, how: 'declared', by: 'booker' });
    expect(run({ declare: [{ a: 'A', b: 'B', by: 'owner' }] })).toHaveLength(1);
    programs.clear();
    expect(run({ declare: [{ a: 'A', b: 'B', by: 'owner' }, { a: 'A', b: 'C', by: 'owner' }] })).toHaveLength(1);
  });
  it('a feud dropped on the same cards frees its wrestlers for a new one', () => {
    programs.set(key('A', 'E'), { startWeek: 1, weeks: 10, how: 'declared', by: 'booker' });
    expect(run({ declare: [{ a: 'A', b: 'B', by: 'booker' }], drop: [{ a: 'A', b: 'E', by: 'booker' }] })).toEqual([]);
    expect(run({ declare: [{ a: 'A', b: 'B', by: 'booker' }], drop: [{ a: 'C', b: 'E', by: 'booker' }] }).filter((x) => x.includes('already in a feud'))).toHaveLength(1);
    programs.clear();
  });
  it("a pair already in a program declared by the owner, or any program for a booker declaration", () => {
    programs.set(key('A', 'B'), { startWeek: 1, weeks: 2, how: 'grown' });
    expect(run({ declare: [{ a: 'A', b: 'B', by: 'owner' }] })).toEqual([]);
    expect(run({ declare: [{ a: 'A', b: 'B', by: 'booker' }] })).toHaveLength(1);
    programs.set(key('A', 'B'), { startWeek: 1, weeks: 2, how: 'declared', by: 'owner' });
    expect(run({ declare: [{ a: 'A', b: 'B', by: 'owner' }] })).toHaveLength(1);
    programs.clear();
  });
  it('a cooling pair only by the owner', () => {
    coolingPairs.add(key('A', 'B'));
    expect(run({ declare: [{ a: 'A', b: 'B', by: 'booker' }] })).toHaveLength(1);
    expect(run({ declare: [{ a: 'A', b: 'B', by: 'owner' }] })).toEqual([]);
    coolingPairs.clear();
  });
  it('a drop names a running feud', () => {
    expect(run({ drop: [{ a: 'A', b: 'B', by: 'owner' }] })).toHaveLength(1);
    programs.set(key('A', 'B'), { startWeek: 1, weeks: 2, how: 'grown' });
    expect(run({ drop: [{ a: 'A', b: 'B', by: 'booker' }] })).toEqual([]);
    programs.clear();
  });
});

describe('heatWeek: a self push at the rival with no bout between them (D211, final review)', () => {
  const selfPush: PairWeek = { matches: [], segment: true, promoTerm: 0, showUp: 1 };
  it('the feud gets nothing from it and cools a little, yet the week counts as worked', () => {
    const quiet = heatWeek({ ...rel(), program: null }, WEEK, null, staff, c);
    const pushed = heatWeek({ ...rel(), program: null }, WEEK, selfPush, staff, c);
    expect(heatOf(pushed)).toBeLessThan(heatOf(rel()));
    expect(pushed.program?.weeks).toBe(1);
    expect(quiet.program).toBeNull();
  });
  it('a match push with no bout still builds as a promo week did', () => {
    const matchPush: PairWeek = { matches: [], segment: true, promoTerm: 1 };
    expect(heatOf(heatWeek({ ...rel(), program: null }, WEEK, matchPush, staff, c))).toBeGreaterThan(heatOf(rel()));
  });
});

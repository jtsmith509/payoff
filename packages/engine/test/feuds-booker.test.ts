/**
 * The booker under the feud rules (D209): the owner's feuds come first and count toward his cap, he declares the programs
 * he starts and drops his stale ones, never starts one with a feuding wrestler or a cooling pair, and a grown feud he
 * keeps stays grown.
 */
import { describe, expect, it } from 'vitest';
import { constantsHash, type Constants } from '@payoff/constants';
import {
  DEFAULT_HOOKS, createDraftWorld, generateDraftPool, officeDraft, tick,
  ENGINE_VERSION, RULESET_VERSION, STANDARD_SCENARIO, boutIdeas, generateWorld, greedyBooker, openStreams, pairKey, runningPrograms, syntheticBookerView,
  type BookerView, type Relationship, type WeekCards, type World,
} from '../src/index';
import { C } from './fixtures/territory';

const gen = (seed: number): World => generateWorld({ seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(C) }, C);
const eight = [
  ['face', 40, 60, 70], ['heel', 30, 60, 65], ['face', 20, 60, 60], ['heel', 10, 60, 55],
  ['face', 5, 60, 50], ['heel', 4, 60, 45], ['face', 3, 60, 40], ['heel', 2, 60, 35],
] as const;
type Prog = NonNullable<Relationship['program']>;
const W = (i: number) => `W${i + 10}`;
/** The synthetic view under the feud rules, with the given programs (index pairs) and cooling pairs. */
const viewOf = (progs: Array<[number, number, number, Partial<Prog>]>, cool: Array<[number, number]> = [], week = 2): BookerView => {
  const v = syntheticBookerView({ week, roster: eight, programs: progs.map(([a, b, heat, p]) => [a, b, p.weeks ?? 2, heat] as const) });
  const pairs = new Map(v.pairs);
  for (const [a, b, , p] of progs) { const k = pairKey(W(a), W(b)); pairs.set(k, { ...pairs.get(k)!, program: { ...pairs.get(k)!.program!, ...p } }); }
  for (const [a, b] of cool) { const k = pairKey(W(a), W(b)); pairs.set(k, { ...pairs.get(k)!, cooling: true }); }
  return { ...v, pairs, feuds: true };
};
const book = (v: BookerView, c: Constants = C): WeekCards => greedyBooker(v, c, openStreams(gen(1).rng).ai);
const keys = (xs: ReadonlyArray<{ a: string; b: string }>) => xs.map((p) => pairKey(p.a, p.b)).sort();
const bookedTogether = (wc: WeekCards, a: string, b: string) => [wc.loop, ...(wc.big ? [wc.big] : [])].some((cd) => cd.matches.some((m) => pairKey(m.wrestlers[0], m.wrestlers[1]) === pairKey(a, b)));

describe('the booker under the feud rules', () => {
  const owner = { how: 'declared', by: 'owner' } as const;

  it('owner feuds come first and count toward the cap', () => {
    const v = viewOf([[0, 1, 1.2, owner], [2, 3, 1.2, owner], [4, 5, 1.2, owner], [6, 7, 1.9, { how: 'grown' }]]);
    expect(keys(runningPrograms(v, C))).toEqual(keys([{ a: W(0), b: W(1) }, { a: W(2), b: W(3) }, { a: W(4), b: W(5) }]));
    expect(book(v).feuds?.declare ?? []).toEqual([]);
  });

  it("owner feuds aren't dropped at MAX_RUN; his own past MAX_RUN, not due a blowoff, is", () => {
    const v = viewOf([[0, 1, 1.3, { ...owner, weeks: C.MAX_RUN }], [2, 3, 1.3, { how: 'declared', by: 'booker', weeks: C.MAX_RUN }]]);
    expect(v.calendar.isBigShowWeek).toBe(false);
    expect(keys(runningPrograms(v, C))).toContain(pairKey(W(0), W(1)));
    const wc = book(v);
    expect(wc.feuds?.drop).toEqual([{ a: W(2), b: W(3), by: 'booker' }]);
  });

  it("never declares a wrestler whose feud partner is out this week (the pair isn't in his view)", () => {
    for (const out of [0, 1, 2, 3]) {
      const wc = book({ ...viewOf([]), feuding: [W(out), 'W99'] });
      for (const d of wc.feuds?.declare ?? []) expect([d.a, d.b]).not.toContain(W(out));
    }
  });

  it('new starts are declared, each booked against each other', () => {
    const wc = book(viewOf([]));
    const declared = wc.feuds?.declare ?? [];
    expect(declared).toHaveLength(C.PROGRAMS_MIN);
    for (const d of declared) {
      expect(d.by).toBe('booker');
      expect(bookedTogether(wc, d.a, d.b)).toBe(true);
    }
  });

  it('new starts skip cooling pairs and feuding wrestlers', () => {
    const first = book(viewOf([])).feuds!.declare![0]!;
    const ix = (id: string) => Number(id.slice(1)) - 10;
    const cooled = book(viewOf([], [[ix(first.a), ix(first.b)]])).feuds?.declare ?? [];
    expect(keys(cooled)).not.toContain(pairKey(first.a, first.b));
    // With room for one feud, the colder grown one isn't booked as a feud, and neither of its men starts another.
    const one = { ...C, PROGRAMS_MAX: 1 } as Constants;
    const wc = book(viewOf([[0, 1, 1.9, { how: 'grown' }], [2, 3, 1.1, { how: 'grown' }]]), one);
    for (const d of wc.feuds?.declare ?? []) for (const x of [d.a, d.b]) expect([W(2), W(3)]).not.toContain(x);
  });

  it('a grown feud he keeps stays grown', () => {
    const wc = book(viewOf([[0, 1, 1.5, { how: 'grown' }]]));
    expect(keys(wc.feuds?.declare ?? [])).not.toContain(pairKey(W(0), W(1)));
  });

  it('without the rules he declares and drops nothing', () => {
    const { feuds: _f, ...v } = viewOf([[2, 3, 1.3, { weeks: C.MAX_RUN }]]);
    expect(book(v).feuds).toBeUndefined();
  });

  it('a season under the rules: his declarations pass the week, and feuds start, run and end', () => {
    const pool = generateDraftPool({ seed: 5, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(C) }, C);
    let w: World = { ...createDraftWorld(pool, officeDraft(pool, 'booker'), C, { halls: true, admission: true, finishes: true }), feuds: { version: 1 } };
    const seen = { declared: 0, ended: 0 };
    for (let k = 0; k < 52; k++) {
      const r = tick(w, { constants: C, hooks: DEFAULT_HOOKS });
      for (const e of r.events) {
        if (e.type === 'program_start' && e.payload.how === 'declared') seen.declared++;
        if (e.type === 'blowoff' || e.type === 'program_end') seen.ended++;
      }
      w = r.world;
    }
    expect(seen.declared).toBeGreaterThan(4);
    expect(seen.ended).toBeGreaterThan(2);
    const feuding = w.relationships.filter((r) => r.program).flatMap((r) => [r.a, r.b]);
    expect(new Set(feuding).size).toBe(feuding.length);
  });
});

describe('the booker under the feud pay (I410)', () => {
  // W17, at the bottom, has won two of the feud's weeks off W10, the top star.
  const pay = (won: Record<string, number>) => ({ opening: { W10: 40, W17: 2 }, paid: 30, won, challenger: 'W17' });
  const number = pay({ W10: 0, W17: 2 });
  const even = pay({ W10: 1, W17: 1 });
  const mainOf = (wc: WeekCards) => pairKey(...wc.loop.matches.at(-1)!.wrestlers);
  const strip = (v: BookerView): BookerView => {
    const pairs = new Map(v.pairs);
    for (const [k, p] of pairs) if (p.program?.pay) { const { pay: _p, ...rest } = p.program; pairs.set(k, { ...p, program: rest }); }
    return { ...v, pairs };
  };

  // A big show's main event, and the week's loop card in its usual order (the 277 tuning: billing it every loop night cost
  // the gate more than it gave the challenger).
  const bigMain = (wc: WeekCards) => pairKey(...wc.big!.matches.at(-1)!.wrestlers);
  it('bills a challenger with the star\'s number in a big show\'s main event, over a pair that scores higher', () => {
    const plain = viewOf([[0, 7, 1.2, { how: 'declared', by: 'booker' }], [1, 2, 1.9, { how: 'grown' }]], [], 4);
    expect(bigMain(book(plain))).not.toBe(pairKey(W(0), W(7)));
    const v = viewOf([[0, 7, 1.2, { how: 'declared', by: 'booker', pay: number }], [1, 2, 1.9, { how: 'grown' }]], [], 4);
    expect(bigMain(book(v))).toBe(pairKey(W(0), W(7)));
  });

  it('leaves the loop card in its usual order', () => {
    const v = viewOf([[0, 7, 1.2, { how: 'declared', by: 'booker', pay: number }], [1, 2, 1.9, { how: 'grown' }]]);
    expect(book(v).loop).toEqual(book(strip(v)).loop);
    expect(mainOf(book(v))).not.toBe(pairKey(W(0), W(7)));
  });

  it('gives the challenger the blowoff, clean', () => {
    const v = viewOf([[0, 7, 1.6, { how: 'declared', by: 'booker', pay: number }]]);
    const [rec, alt] = boutIdeas(v, W(0), W(7), { label: 'main', kind: 'big', program: true, blowoff: true }, C);
    expect(rec).toMatchObject({ winner: W(7), finish: 'clean', why: { code: 'settle_challenger' } });
    expect(alt).toMatchObject({ winner: W(0), why: { code: 'settle_upset' } });
  });

  it('without the number, books as before', () => {
    const v = viewOf([[0, 7, 1.2, { how: 'declared', by: 'booker', pay: even }], [1, 2, 1.9, { how: 'grown' }]]);
    expect(book(v)).toEqual(book(strip(v)));
    const ctx = { label: 'main', kind: 'big', program: true, blowoff: true } as const;
    expect(boutIdeas(v, W(0), W(7), ctx, C)).toEqual(boutIdeas(strip(v), W(0), W(7), ctx, C));
  });

  it('with no pay on the view, nothing changes', () => {
    const v = viewOf([[0, 7, 1.2, { how: 'declared', by: 'booker' }], [1, 2, 1.9, { how: 'grown' }]]);
    expect(book(v)).toEqual(book(strip(v)));
  });
});

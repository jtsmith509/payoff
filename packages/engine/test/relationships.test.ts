/**
 * Step 4: relationships (brief §6 step 4; spec §3). Unit tests and boundary
 * cases live in the registry; this file covers creation in a generated world,
 * the weekly heat lifecycle, the spec's strength targets, properties (E ≥ 0,
 * Heat ≥ 1) and the tick integration.
 */
import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { constantsHash } from '@payoff/constants';
import {
  ENGINE_VERSION,
  RULESET_VERSION,
  STANDARD_SCENARIO,
  affinityDrift,
  affinityOf,
  coopOf,
  findRelationship,
  generateWorld,
  heatValue,
  heatWeek,
  chapterValue,
  speakerMult,
  pairKey,
  STUB_RESOLVE_MATCH,
  tick,
  type PairWeek,
  type PhaseChoices,
  type Relationship,
  type SimEvent,
  type SimHooks,
  type World,
} from '@payoff/engine';
import { C, WEEK23_ROWS, card, fixtureWorld, hooks } from './fixtures/territory';

const ofType = (events: readonly SimEvent[], type: SimEvent['type']) => events.filter((e) => e.type === type);
const COOP: PhaseChoices = [true, true, true, true];
const STIFF_HEAT: PhaseChoices = [true, false, true, true];
const staff = { longTermPlanning: 50, framing: 50 };
const rel0 = (base = 1.1): Pick<Relationship, 'heat' | 'program' | 'storyAngleWeeksLeft'> => ({ heat: { base, exponent: 0 }, program: null, storyAngleWeeksLeft: 0 });
const loopWeek = (stars: number | null, finish: 'clean' | 'dirty' | 'dq' = 'dq', segment = false): PairWeek => ({
  matches: ['T-A', 'T-B', 'T-C', 'T-D', 'T-E'].map((townId) => ({ stars, finish, blowoff: false, townId })),
  segment,
});

describe('creation in a generated world (spec §3.1)', () => {
  const w = generateWorld({ seed: 1950, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(C) }, C);
  const rels = w.relationships;

  it('everyone employed together has a relationship: 17 people → 136 pairs, keyed by the sorted pair', () => {
    expect(rels).toHaveLength(136);
    for (const r of rels) {
      expect(r.a < r.b).toBe(true);
      expect(r.key).toBe(`${r.a}|${r.b}`);
      expect(r.createdWeek).toBe(0);
    }
  });

  it('wrestler pairs (91) have heat with E = 0 and a Base in [1.02, 1.25]; pairs with staff have none', () => {
    const roster = new Set(w.promotion!.roster);
    const wrestlerPairs = rels.filter((r) => roster.has(r.a) && roster.has(r.b));
    expect(wrestlerPairs).toHaveLength(91);
    for (const r of wrestlerPairs) {
      expect(r.heat!.exponent).toBe(0);
      expect(r.heat!.base).toBeGreaterThanOrEqual(1.02);
      expect(r.heat!.base).toBeLessThanOrEqual(1.25);
    }
    for (const r of rels.filter((x) => !roster.has(x.a) || !roster.has(x.b))) {
      expect(r.heat).toBeNull();
      expect(r.coopMemory).toBeNull();
    }
  });

  it('Affinity starts equal in both directions; cooperation memory starts at the other\'s Do Business / 100', () => {
    for (const r of rels) {
      expect(affinityOf(r, r.a)).toBe(affinityOf(r, r.b));
      expect(r.affinity.a >= 0 && r.affinity.a <= 100).toBe(true);
      if (r.heat) {
        expect(coopOf(r, r.a)).toBeCloseTo(w.wrestlers[r.b]!.doBusiness / 100, 12);
        expect(coopOf(r, r.b)).toBeCloseTo(w.wrestlers[r.a]!.doBusiness / 100, 12);
      }
    }
  });
});

describe("the speaker's promo (D164)", () => {
  it('scales the promo by the speaker\'s Talk: 0.75× at worst, 1× for an average talker or none named, 1.25× at best', () => {
    expect(speakerMult(undefined)).toBe(1);
    expect(speakerMult(50)).toBe(1);
    expect(speakerMult(0)).toBeCloseTo(0.75, 12);
    expect(speakerMult(100)).toBeCloseTo(1.25, 12);
    expect(speakerMult(140)).toBeCloseTo(1.25, 12); // clamped
  });

  it('touches only the promo\'s part of the chapter', () => {
    const base = { avgStars: 2.5, framing: 50 };
    expect(chapterValue({ ...base, segment: false, speaker: 100 })).toBe(chapterValue({ ...base, segment: false }));
    expect(chapterValue({ ...base, segment: true, speaker: 50 })).toBeCloseTo(chapterValue({ ...base, segment: true }), 12);
    const promo = (talk: number) => chapterValue({ ...base, segment: true, speaker: talk }) - chapterValue({ ...base, segment: false });
    expect(promo(100) / promo(50)).toBeCloseTo(1.25, 12);
    expect(promo(20) / promo(50)).toBeCloseTo(0.85, 12);
  });

  it('a better talker builds the feud\'s heat further in the weekly step', () => {
    const r = { ...rel0(1.1), heat: { base: 1.1, exponent: 2 }, program: { startWeek: 1, weeks: 2 } };
    const week = (speaker?: number) => heatWeek(r, 3, { ...loopWeek(2.5, 'clean', true), ...(speaker !== undefined ? { speaker } : {}) }, staff, C);
    expect(week(50).heat.exponent).toBeCloseTo(week().heat.exponent, 12);
    expect(week(95).heat.exponent).toBeGreaterThan(week(50).heat.exponent);
    expect(week(20).heat.exponent).toBeLessThan(week(50).heat.exponent);
    expect(week(95).chapter! - week(50).chapter!).toBeCloseTo(0.3 * (0.8 + 0.4 * 0.5) * 0.5 * 0.45, 12);
  });

  it('a promo-only week reads the pair\'s last weeknight match, when the program kept one (I410)', () => {
    const r = { ...rel0(1.1), heat: { base: 1.1, exponent: 2 }, program: { startWeek: 1, weeks: 2 } };
    const promo: PairWeek = { matches: [], segment: true };
    const kept = { ...r, lastLoopStars: 2.5 };
    expect(heatWeek(kept, 3, promo, staff, C).chapter! - heatWeek(r, 3, promo, staff, C).chapter!).toBeCloseTo(0.6 * 2.5 / 5, 12);
    // A week with a match is rated on its own matches, and a self push alone still gives the feud nothing.
    expect(heatWeek(kept, 3, loopWeek(4), staff, C)).toEqual(heatWeek(r, 3, loopWeek(4), staff, C));
    expect(heatWeek(kept, 3, { ...promo, promoTerm: 0 }, staff, C).chapter).toBe(0);
  });
});

describe('heat lifecycle (spec §3.2)', () => {
  it('spec strength target: six strong chapters at B = 1.10 give ≈ +25% match quality and ≈ +45% draw', () => {
    // Chapter exactly 1.0 with no loop spend: avg 3★ (spends nothing) plus a segment framed at 0 (framing_mult 0.8) → 0.4 + 0.36 + 0.24 = 1.0.
    // The spec's target is for the buildup itself, so the finish's own effect (O106) is taken as neutral here.
    const N = { ...C, FINISH_BUILD_DQ: 1 };
    let e = rel0(1.1);
    for (let wk = 1; wk <= 6; wk++) {
      const h = heatWeek(e, wk, loopWeek(3, 'dq', true), { longTermPlanning: 50, framing: 0 }, N);
      expect(h.chapter).toBeCloseTo(1.0, 12);
      expect(h.reset).toBe(0);
      e = { ...e, heat: h.heat, program: h.program };
    }
    const heat = heatValue(1.1, e.heat!.exponent);
    expect(e.heat!.exponent).toBeCloseTo(5.70, 2);
    expect(heat).toBeCloseTo(1.72, 2);
    expect(Math.pow(heat, 0.41)).toBeCloseTo(1.25, 2); // HEAT_MULT (§4.6): ≈ +25% blowoff match quality
    expect(Math.pow(heat, 0.69)).toBeCloseTo(1.45, 1); // appeal (§5.2): ≈ +45% draw
  });

  it('the finish shapes an ongoing feud\'s buildup (O106): clean settles a little, dirty and a DQ build more', () => {
    const after = (f: 'clean' | 'dirty' | 'dq') => heatWeek(rel0(1.1), 1, loopWeek(2.5, f), staff, C).heat.exponent;
    expect(after('clean')).toBeLessThan(after('dirty'));
    expect(after('dirty')).toBeLessThan(after('dq'));
    expect(after('dq') / after('clean')).toBeCloseTo(C.FINISH_BUILD_DQ / C.FINISH_BUILD_CLEAN, 6);
  });

  it('spec target: a planned blowoff spends at least half; post-blowoff E drops ≥ 50% and the program ends', () => {
    let r = rel0(1.1);
    for (let wk = 1; wk <= 5; wk++) {
      const h = heatWeek(r, wk, loopWeek(2.5), staff, C);
      r = { ...r, heat: h.heat, program: h.program };
    }
    const before = r.heat!.exponent;
    const matches = [...loopWeek(2.5).matches.slice(1), { stars: 2.2, finish: 'clean' as const, blowoff: true, townId: 'T-A' }];
    const blow = heatWeek(r, 6, { matches, segment: false }, staff, C);
    expect(blow.blowoff).toBe(true);
    expect(blow.reset).toBe(0.5); // a disappointing 2.2★ blowoff still spends R_MIN
    const avg = (4 * 2.5 + 2.2) / 5;
    const afterBuild = before + 1.5 * 1.0 * (1 - before / 8) * (0.4 + 0.6 * (avg / 5));
    expect(blow.heat.exponent).toBeCloseTo(afterBuild * 0.5, 12); // buildup first, then half spent
    expect(blow.heat.exponent).toBeLessThanOrEqual(afterBuild * 0.5 + 1e-12); // E drops ≥ 50% from its post-buildup peak
    expect(blow.program).toBeNull();
    expect(blow.programEnded).toBe('blowoff');
  });

  it('a week with loop matches and a blowoff: buildup over all the week\'s matches, then only the blowoff spend', () => {
    const r = { ...rel0(1.2), heat: { base: 1.2, exponent: 3 }, program: { startWeek: 1, weeks: 4 } };
    const rec: PairWeek = { matches: [{ stars: 4.8, finish: 'clean', blowoff: false, townId: 'T-B' }, { stars: 4.8, finish: 'clean', blowoff: true, townId: 'T-A' }], segment: false };
    const h = heatWeek(r, 5, rec, staff, C);
    const chapter = 0.4 + 0.6 * (4.8 / 5);
    expect(h.chapter).toBeCloseTo(chapter, 12);
    const afterBuild = 3 + 1.5 * 1.0 * (1 - 3 / 8) * chapter;
    expect(h.reset).toBeCloseTo((4.8 - 2) / 3, 12); // the blowoff's spend, not the loop's
    expect(h.heat.exponent).toBeCloseTo(afterBuild * (1 - (4.8 - 2) / 3), 12);
  });

  it('staleness: a program past MAX_RUN loses 0.4 a week until its blowoff', () => {
    let r = rel0(1.1);
    const stale: number[] = [];
    for (let wk = 1; wk <= 13; wk++) {
      const h = heatWeek(r, wk, loopWeek(2), staff, C);
      if (h.stale) stale.push(wk);
      r = { ...r, heat: h.heat, program: h.program };
    }
    expect(stale).toEqual([11, 12, 13]);
    expect(r.program).toEqual({ startWeek: 1, weeks: 13 });
  });

  it('a week apart decays E by 5% and ends the program; the next match starts a new one', () => {
    let r: Pick<Relationship, 'heat' | 'program' | 'storyAngleWeeksLeft'> = { ...rel0(1.1), heat: { base: 1.1, exponent: 4 }, program: { startWeek: 1, weeks: 3 } };
    const apart = heatWeek(r, 4, null, staff, C);
    expect(apart.heat.exponent).toBeCloseTo(3.8, 12);
    expect(apart.program).toBeNull();
    expect(apart.programEnded).toBe('apart');
    r = { ...r, heat: apart.heat, program: apart.program };
    const back = heatWeek(r, 5, loopWeek(2), staff, C);
    expect(back.programStarted).toBe(true);
    expect(back.program).toEqual({ startWeek: 5, weeks: 1 });
  });

  it('before the match model exists, a week without star ratings skips buildup and spend but still counts as worked', () => {
    const r = { ...rel0(1.1), heat: { base: 1.1, exponent: 2 }, program: { startWeek: 1, weeks: 10 } };
    const h = heatWeek(r, 11, loopWeek(null), staff, C);
    expect(h.rated).toBe(false);
    expect(h.chapter).toBeNull();
    expect(h.heat.exponent).toBeCloseTo(1.6, 12); // staleness still applies (week 11)
    expect(h.program).toEqual({ startWeek: 1, weeks: 11 });
  });

  it('a story angle multiplies buildup by 1.3', () => {
    const plain = heatWeek(rel0(1.1), 1, loopWeek(2), staff, C).heat.exponent;
    const angle = heatWeek({ ...rel0(1.1), storyAngleWeeksLeft: 4 }, 1, loopWeek(2), staff, C).heat.exponent;
    expect(angle / plain).toBeCloseTo(1.3, 12);
  });
});

describe('properties: E ≥ 0 and Heat ≥ 1 (brief §8)', () => {
  const arbWeek = fc.option(
    fc.record({
      matches: fc.array(fc.record({
        stars: fc.option(fc.double({ min: 0, max: 5, noNaN: true }), { nil: null }),
        finish: fc.constantFrom('clean' as const, 'dirty' as const, 'dq' as const, 'no_contest' as const),
        blowoff: fc.boolean(),
        townId: fc.constantFrom('T-A', 'T-B', 'T-C', 'T-D', 'T-E'),
      }), { maxLength: 7 }),
      segment: fc.boolean(),
    }),
    { nil: null },
  );

  it('any sequence of weeks keeps E ≥ 0, E finite and Heat ≥ 1', () => {
    fc.assert(fc.property(
      fc.double({ min: 1.02, max: 1.25, noNaN: true }),
      fc.array(arbWeek, { minLength: 1, maxLength: 40 }),
      fc.integer({ min: 0, max: 100 }), fc.integer({ min: 0, max: 100 }), fc.integer({ min: 0, max: 8 }),
      (base, weeks, ltp, framing, angle) => {
        let r: Pick<Relationship, 'heat' | 'program' | 'storyAngleWeeksLeft'> = { heat: { base, exponent: 0 }, program: null, storyAngleWeeksLeft: angle };
        for (let i = 0; i < weeks.length; i++) {
          const h = heatWeek(r, i + 1, weeks[i]!, { longTermPlanning: ltp, framing }, C);
          if (!(h.heat.exponent >= 0) || !Number.isFinite(h.heat.exponent)) return false;
          if (!(heatValue(base, h.heat.exponent) >= 1)) return false;
          if (h.heat.exponent > C.HEAT_E_MAX + 1e-9) return false;
          r = { ...r, heat: h.heat, program: h.program };
        }
        return true;
      },
    ));
  });

  it('Affinity drift stays in [0, 100] and reverts toward 50', () => {
    fc.assert(fc.property(fc.double({ min: 0, max: 100, noNaN: true }), fc.double({ min: -6, max: 6, noNaN: true }), (a, z) => {
      const x = affinityDrift(a, z);
      return x >= 0 && x <= 100;
    }));
    let a = 90;
    for (let i = 0; i < 200; i++) a = affinityDrift(a, 0);
    expect(a).toBeCloseTo(50 + 40 * 0.99 ** 200, 9);
  });
});

describe('tick integration (brief §3a: one heat update per pair per week)', () => {
  const ratedResolver = (stars: number, choicesFor: (id: string) => PhaseChoices = () => COOP): SimHooks['resolveMatch'] =>
    ({ match }) => ({ winnerId: match.plannedWinner, finish: match.finish, minutes: match.minutes, starsRaw: stars, choices: { [match.wrestlers[0]]: choicesFor(match.wrestlers[0]), [match.wrestlers[1]]: choicesFor(match.wrestlers[1]) } });
  const week23 = () => ({ loop: card('C23-L', 'loop', WEEK23_ROWS) });

  it('the worked week: every pair that worked gets exactly one heat update and a program start; unrated stubs leave E at 0', () => {
    const r = tick(fixtureWorld(), { constants: C, hooks: hooks({ bookCards: week23, resolveMatch: STUB_RESOLVE_MATCH, rollInjuries: ({ match, night }) => (night.day === 'Wed' && match.wrestlers.includes('W10') ? [{ wrestlerId: 'W10', drop: 11 }] : []) }) });
    const heat = ofType(r.events, 'heat');
    const keys = heat.map((e) => e.payload.key);
    expect(new Set(keys).size).toBe(keys.length); // once per pair
    expect(keys).toContain(pairKey('W01', 'W08')); // Dolan–Sabre
    expect(keys).toContain(pairKey('W03', 'W14')); // the substitute pairing
    expect(heat).toHaveLength(7);
    expect(ofType(r.events, 'program_start')).toHaveLength(7);
    expect(heat.every((e) => e.payload.rated === false && e.payload.exponentAfter === 0)).toBe(true);
    expect(r.world.relationships).toHaveLength(136); // 14 wrestlers + 3 staff, created at shared employment
  });

  it('with star ratings, Dolan–Sabre heat builds once a week; with all-cooperative matches Affinity and trust rise', () => {
    let w: World = fixtureWorld({ week: 21 }); // weeks 22–24 are ordinary June weeks
    const k = pairKey('W01', 'W08');
    const exps: number[] = [];
    for (let i = 0; i < 3; i++) {
      const res = tick(w, { constants: C, hooks: hooks({ bookCards: () => ({ loop: card(`C${22 + i}-L`, 'loop', WEEK23_ROWS) }), resolveMatch: ratedResolver(2.5), weeklyLongevityDrift: () => 0 }) });
      expect(ofType(res.events, 'heat').filter((e) => e.payload.key === k)).toHaveLength(1);
      w = res.world;
      exps.push(findRelationship(w.relationships, 'W01', 'W08')!.heat!.exponent);
    }
    expect(exps[0]).toBeGreaterThan(0);
    expect(exps[1]).toBeGreaterThan(exps[0]!);
    expect(exps[2]).toBeGreaterThan(exps[1]!);
    expect(findRelationship(w.relationships, 'W01', 'W08')!.program).toEqual({ startWeek: 22, weeks: 3 });
    // Affinity: +0.45 × 5 matches a week, minus drift noise; trust moves toward 1 from Do Business 0.70.
    expect(coopOf(findRelationship(w.relationships, 'W01', 'W08')!, 'W01')).toBeGreaterThan(0.7);
    expect(coopOf(findRelationship(w.relationships, 'W01', 'W08')!, 'W01')).toBeCloseTo(1 - 0.3 * 0.9 ** 15, 9);
  });

  it('a stiff worker costs his opponent\'s trust and Affinity, but not his own trust in the opponent', () => {
    const resolver = ratedResolver(2.5, (id) => (id === 'W08' ? STIFF_HEAT : COOP));
    const res = tick(fixtureWorld(), { constants: C, hooks: hooks({ bookCards: week23, resolveMatch: resolver }) });
    const r = findRelationship(res.world.relationships, 'W01', 'W08')!;
    expect(coopOf(r, 'W01')).toBeCloseTo(0.7 * 0.9 ** 5 + 0.75 * (1 - 0.9 ** 5), 9); // Dolan remembers Sabre's 0.75
    expect(coopOf(r, 'W08')).toBeCloseTo(1 - 0.3 * 0.9 ** 5, 9); // Sabre remembers Dolan's full cooperation
  });

  it('a planned blowoff on the big show spends heat and ends the program', () => {
    let w: World = fixtureWorld({ week: 0 });
    const k = pairKey('W01', 'W08');
    // The feud starts in week 1; a blowoff needs BLOWOFF_MIN_WEEKS of build (D114), so it comes at week 8's big show.
    for (let wk = 1; wk <= 8; wk++) {
      const bookCards: SimHooks['bookCards'] = ({ calendar }) => {
        const loop = card(`C${wk}-L`, 'loop', WEEK23_ROWS);
        if (!calendar.isBigShowWeek) return { loop };
        const big = card(`C${wk}-B`, 'big', WEEK23_ROWS.map(([a, b, , , m]) => [a, b, a, 'clean', m] as const));
        return { loop, big: { ...big, matches: big.matches.map((m, i) => (wk === 8 && i === big.matches.length - 1 ? { ...m, blowoff: true } : m)) } };
      };
      const res = tick(w, { constants: C, hooks: hooks({ bookCards, resolveMatch: ratedResolver(3.5) }) });
      if (wk === 8) {
        const blow = ofType(res.events, 'blowoff');
        expect(blow.map((e) => e.payload.key)).toEqual([k]);
        expect(blow[0]!.payload.reset).toBeCloseTo(0.5, 12); // (3.5 − 2)/3 = 0.5, clean
        expect(findRelationship(res.world.relationships, 'W01', 'W08')!.program).toBeNull();
      }
      w = res.world;
    }
  });

  it('a blowoff flag on the loop card is rejected', () => {
    const bad: SimHooks['bookCards'] = () => {
      const loop = card('L', 'loop', WEEK23_ROWS);
      return { loop: { ...loop, matches: loop.matches.map((m, i) => (i === 5 ? { ...m, blowoff: true } : m)) } };
    };
    expect(() => tick(fixtureWorld(), { constants: C, hooks: hooks({ bookCards: bad }) })).toThrow(/blowoff/);
  });

  it('hooks see the week\'s frozen relationships: Heat, Affinity and trust for each pair', () => {
    let seen: unknown = null;
    tick(fixtureWorld(), {
      constants: C,
      hooks: hooks({
        bookCards: week23,
        resolveMatch: ({ match, frozen }) => {
          if (match.id === 'C23-L-6' && seen === null) seen = frozen.relationships.get(pairKey('W01', 'W08'));
          return { winnerId: match.plannedWinner, finish: match.finish, minutes: match.minutes, starsRaw: null };
        },
      }),
    });
    expect(seen).toMatchObject({ a: 'W01', b: 'W08', heat: 1, coopMemory: { a: 0.7, b: 0.7 } });
  });

  it('only current employees drift: a retired wrestler\'s relationships freeze and are archived', () => {
    const w0 = fixtureWorld({ week: 22 });
    const r1 = tick(w0, { constants: C, hooks: hooks({ bookCards: week23, rollInjuries: ({ match, night }) => (night.day === 'Mon' && match.wrestlers.includes('W10') ? [{ wrestlerId: 'W10', drop: 60 }] : []) }) });
    expect(r1.world.wrestlers.W10!.pendingRetirement).toBe(true);
    const r2 = tick(r1.world, { constants: C, hooks: hooks({ bookCards: () => ({ loop: card('C24-L', 'loop', WEEK23_ROWS.map((row) => (row[1] === 'W10' ? (['W03', 'W14', 'W14', 'dirty', 12] as const) : row))) }) }) });
    // His pairs leave the live list for the archive in the week he retires (O75), unchanged.
    expect(findRelationship(r2.world.relationships, 'W01', 'W10')).toBeUndefined();
    expect(r2.world.pastRelationships.find((r) => r.key === 'W01|W10')).toEqual(findRelationship(r1.world.relationships, 'W01', 'W10'));
    expect(findRelationship(r2.world.relationships, 'W01', 'W02')).not.toEqual(findRelationship(r1.world.relationships, 'W01', 'W02'));
  });
});

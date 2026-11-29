/**
 * Step 5: the match (brief §6 step 5; spec §4). Structural assertions must pass;
 * target measurements (spec §11.2) are printed, not required (brief §8).
 */
import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import {
  RngStream,
  ScriptedRng,
  STUB_RESOLVE_MATCH,
  defaultAllocation,
  dilemmaMult,
  findRelationship,
  affinityOf,
  pairKey,
  perfMult,
  positionLabel,
  resolveMatchModel,
  seedStream,
  tick,
  type AllocationShare,
  type FrozenWeek,
  type MatchContext,
  type MatchOutcome,
  type PositionLabel,
  type SimEvent,
  type SimHooks,
  type StaffSet,
  type WrestlerGrades,
  build,
  doBusinessStep,
} from '@payoff/engine';
import { occasionLift } from '../src/econ/event';
import { C, WEEK23_ROWS, card, fixtureWorld, hooks } from './fixtures/territory';

const log = (msg: string): void => console.log(`[match] ${msg}`);
const ofType = (events: readonly SimEvent[], type: SimEvent['type']) => events.filter((e) => e.type === type);
const G = (v: number) => ({ value: v, floor: Math.max(0, v - 15), ceiling: Math.min(100, v + 15) });
const grades = (work: number, align = work): WrestlerGrades => ({ physicality: G(work), persona: G(work), storytelling: G(work), face: G(align), heel: G(align) });
const staff = (booth = 50, booker = 50): StaffSet => ({
  owner: { id: 'S-OWN', archetype: 'showman', yearsInBusiness: 10, grades: { talentEvaluation: 50, negotiation: 50, promotion: 50, financialMgmt: 50, lockerRoomLeadership: 50 } },
  booker: { id: 'S-BKR', yearsInBusiness: 10, grades: { matchMaking: booker, longTermPlanning: 50, talentEvaluation: 50, crowdReading: 50, lockerRoomMgmt: booker } },
  announcer: { id: 'S-ANN', yearsInBusiness: 10, grades: { framing: booth, sellingTheStory: booth, credibility: booth, damageControl: booth, starMaking: booth, promoterLoyalty: 50 } },
});

interface Spec {
  work?: number; align?: number; heat?: number; affinity?: number; memory?: number; ego?: number; loyalty?: number;
  booth?: number; booker?: number; label?: PositionLabel; matchCount?: number; shares?: AllocationShare; minutes?: number;
  same?: boolean; rng?: MatchContext['rng']; aiRng?: MatchContext['aiRng']; estimate?: MatchContext['announcerEstimate'];
  cardKind?: MatchContext['cardKind'];
  /** The event budget's production spend in dollars (this year's tentpole) [override O103]. */
  eventProduction?: number;
}

/** A one-match context: I (face) vs J (heel), main event of a 6-match card unless told otherwise. */
function ctxFor(sp: Spec = {}): MatchContext {
  const work = sp.work ?? 50, align = sp.align ?? work;
  const label = sp.label ?? 'main', n = sp.matchCount ?? 6;
  const labels = Array.from({ length: n }, (_, k) => positionLabel(k, n));
  const shares = sp.shares ?? defaultAllocation(labels, C)[labels.indexOf(label)]!;
  const fw = (alignment: 'face' | 'heel') => ({ alignment, starPower: 0, grades: grades(work, align), ego: sp.ego ?? 50, charisma: 50, promoterLoyalty: sp.loyalty ?? 50, doBusiness: 70, constitution: 50, nightsLast4: 20 });
  const frozen: FrozenWeek = {
    calendar: { week: 23, year: 1, weekOfYear: 23, month: 6, monthName: 'Jun', weekOfMonth: 2, isBigShowWeek: false, isTentpole: false },
    wrestlers: { I: fw('face'), J: fw(sp.same ? 'face' : 'heel') },
    staff: staff(sp.booth, sp.booker),
    towns: [],
    ticketPrice: 150 as never,
    dials: { production: 'normal', promotion: 'normal' },
    prestige: 0,
    eventBudget: sp.eventProduction === undefined ? null : { year: 1, production: Math.round(sp.eventProduction * 100) as never, promotion: 0 as never },
    relationships: new Map([[pairKey('I', 'J'), { a: 'I', b: 'J', heat: sp.heat ?? 1, storyAngle: false, affinity: { a: sp.affinity ?? 50, b: sp.affinity ?? 50 }, coopMemory: { a: sp.memory ?? 0.7, b: sp.memory ?? 0.7 } }]]),
  };
  return {
    constants: C,
    match: { id: 'M1', wrestlers: ['I', 'J'], plannedWinner: 'I', finish: 'clean', minutes: sp.minutes ?? 20 },
    night: { day: 'Mon', townIndex: 0, card: sp.cardKind && sp.cardKind !== 'loop' ? 'big' : 'loop', cardKind: sp.cardKind ?? 'loop' },
    town: { id: 'T-A', name: 'A', population: 1, capacity: 1, buzz: 0, popularity: 50, reputation: 50 },
    cardKind: sp.cardKind ?? 'loop', position: label, indexFromOpener: labels.indexOf(label), matchCount: n, shares, frozen,
    rng: sp.rng ?? new ScriptedRng({ normals: [0, 0, 0] }),
    aiRng: sp.aiRng ?? new ScriptedRng({ floats: [...Array(8).fill(0), ...Array(4).fill(0.999)] }), // all cooperate, all call
    announcerEstimate: sp.estimate ?? ((id, g) => frozen.wrestlers[id]!.grades[g].value),
  };
}

const quantile = (xs: number[], q: number) => [...xs].sort((a, b) => a - b)[Math.floor(q * (xs.length - 1))]!;

describe('structural: one match (spec §4.1–4.10)', () => {
  it('an average card\'s middle match, everyone cooperating and calling, no noise: ≈ 2.1★ (the target median is 1.5–2.5)', () => {
    const o = resolveMatchModel(ctxFor({ label: 'third', minutes: 15.2 }));
    expect(o.winnerId).toBe('I');
    expect(o.finish).toBe('clean');
    expect(o.offenders).toEqual([]);
    expect(o.booth).toEqual(['call', 'call', 'call', 'call']);
    // M = 0.5 × booth × align 1 × heat 1 × build; the third slot's default share (0.4/2.65) is just under an even sixth.
    const share = 0.4 / 2.65;
    const booth = 1 + 0.06 * Math.sqrt(share * 6);
    const b = build({ minutes: 15.2, label: 'third', meanPhysicality: 50, production: share, hype: share, matchCount: 6, dial: 'normal', storyAngle: false });
    expect(b).toBeCloseTo((1 + 0.08 * (share * 6 - 1)) * (1 + 0.06 * (share * 6 - 1)), 12);
    expect(o.mOut).toBeCloseTo(0.5 * booth * b, 12);
    expect(o.starsRaw).toBeCloseTo(5.3 / (1 + Math.exp(-(0.5 * booth * b - C.STAR_MID) / C.STAR_WIDTH)), 12);
    log(`average middle match, no noise: M = ${o.mOut!.toFixed(4)}, ${o.starsRaw!.toFixed(2)}★ (displays ${o.starsDisplay})`);
  });

  it('a competed finish is a blown finish: no contest, no winner, stars capped at 2, the offender named', () => {
    const one = resolveMatchModel(ctxFor({ work: 90, heat: 3, aiRng: new ScriptedRng({ floats: [0, 0, 0, 0, 0, 0, 0.9999999, 0, 0.999, 0.999, 0.999, 0.999] }) }));
    expect(one).toMatchObject({ winnerId: null, finish: 'no_contest', offenders: ['I'] });
    expect(one.starsRaw).toBeLessThanOrEqual(2);
    const both = resolveMatchModel(ctxFor({ aiRng: new ScriptedRng({ floats: [0, 0, 0, 0, 0, 0, 0.9999999, 0.9999999, 0.999, 0.999, 0.999, 0.999] }) }));
    expect(both.offenders).toEqual(['I', 'J']);
  });

  it('competing in the heat phase hurts the match and lifts the competitor\'s performance', () => {
    const coop = resolveMatchModel(ctxFor());
    const stiff = resolveMatchModel(ctxFor({ aiRng: new ScriptedRng({ floats: [0, 0, 0, 0.9999999, 0, 0, 0, 0, 0.999, 0.999, 0.999, 0.999] }) }));
    expect(stiff.choices!.J).toEqual([true, false, true, true]);
    expect(stiff.mOut!).toBeLessThan(coop.mOut!);
    expect(stiff.perf!.J!).toBeGreaterThan(coop.perf!.J!);
    expect(stiff.perf!.I!).toBeLessThan(coop.perf!.I!);
    expect(stiff.finish).toBe('clean'); // only the finish decides a no contest
  });

  it('selling costs 3% a phase; an unfocused match gets 0.95 whatever the choice', () => {
    const call = resolveMatchModel(ctxFor());
    const callValue = 1 + 0.06 * Math.sqrt((1 / 2.65) * 6); // main event's default focus share
    const sell = resolveMatchModel(ctxFor({ aiRng: new ScriptedRng({ floats: [...Array(8).fill(0), 0, 0, 0, 0] }) }));
    expect(sell.booth).toEqual(['sell', 'sell', 'sell', 'sell']);
    expect(sell.mOut! / call.mOut!).toBeCloseTo(0.97 / callValue, 12);
    const even = { focus: 1 / 6, production: 1 / 6, hype: 1 / 6 };
    const evenCall = resolveMatchModel(ctxFor({ shares: even }));
    const unfocused = resolveMatchModel(ctxFor({ shares: { ...even, focus: 0 } }));
    expect(unfocused.booth).toEqual(['call', 'call', 'call', 'call']);
    expect(unfocused.mOut! / evenCall.mOut!).toBeCloseTo(0.95 / 1.06, 12);
  });

  it('a same-alignment match is multiplied by 0.85', () => {
    const opp = resolveMatchModel(ctxFor({ align: 50 }));
    const same = resolveMatchModel(ctxFor({ align: 50, same: true }));
    expect(same.mOut! / opp.mOut!).toBeCloseTo(0.85, 12);
  });

  it('heat multiplies match quality by Heat^0.41', () => {
    const cold = resolveMatchModel(ctxFor());
    const hot = resolveMatchModel(ctxFor({ heat: 1.72 }));
    expect(hot.mOut! / cold.mOut!).toBeCloseTo(Math.pow(1.72, 0.41), 12);
  });

  it('draw counts are fixed: 12 decision floats and 3 noise normals, whatever the inputs', () => {
    for (const sp of [{ work: 10 }, { work: 95, heat: 4, ego: 90 }, { same: true, booth: 100 }] as Spec[]) {
      const ai = new RngStream(seedStream(1, 'ai')), m = new RngStream(seedStream(1, 'match'));
      resolveMatchModel(ctxFor({ ...sp, aiRng: ai, rng: m }));
      expect(ai.draws).toBe(24); // 12 nextFloat calls × 2 uint32 each
      expect(m.draws).toBe(3 * 4); // 3 normals × (2 floats × 2 uint32)
    }
  });

  it('the announcer decides from his estimates, never the truth (AI view invariance)', () => {
    const fixedEstimate: MatchContext['announcerEstimate'] = () => 50;
    const a = resolveMatchModel(ctxFor({ work: 20, estimate: fixedEstimate, aiRng: new RngStream(seedStream(9, 'ai')), rng: new RngStream(seedStream(9, 'match')) }));
    const b = resolveMatchModel(ctxFor({ work: 90, estimate: fixedEstimate, aiRng: new RngStream(seedStream(9, 'ai')), rng: new RngStream(seedStream(9, 'match')) }));
    expect(b.booth).toEqual(a.booth);
    expect(b.mOut).not.toBe(a.mOut);
  });

  it('property: stars in [0, 5], display within ⅛★ of raw and on a ¼ step, performance finite, finish rules hold', () => {
    fc.assert(fc.property(
      fc.record({ work: fc.integer({ min: 0, max: 100 }), align: fc.integer({ min: 0, max: 100 }), heat: fc.double({ min: 1, max: 6, noNaN: true }), affinity: fc.integer({ min: 0, max: 100 }), memory: fc.double({ min: 0, max: 1, noNaN: true }), ego: fc.integer({ min: 0, max: 100 }), booth: fc.integer({ min: 0, max: 100 }), minutes: fc.integer({ min: 3, max: 45 }), same: fc.boolean(), seed: fc.nat() }),
      ({ seed, ...sp }) => {
        const o: MatchOutcome = resolveMatchModel(ctxFor({ ...sp, aiRng: new RngStream(seedStream(seed, 'ai')), rng: new RngStream(seedStream(seed, 'match')) }));
        const s = o.starsRaw!;
        if (!(s >= 0 && s <= 5)) return false;
        if (Math.abs(o.starsDisplay! - s) > 0.125 + 1e-12 || (o.starsDisplay! * 4) % 1 !== 0) return false;
        if (!Object.values(o.perf!).every(Number.isFinite)) return false;
        if (o.offenders!.length > 0) return o.finish === 'no_contest' && o.winnerId === null && s <= 2;
        return o.finish === 'clean' && o.winnerId === 'I';
      },
    ));
  });

  it('property: the dilemma ordering T > R > P > S (individual) and CC > CD = DC > DD (match)', () => {
    expect(perfMult(false, true)).toBeGreaterThan(perfMult(true, true));
    expect(perfMult(true, true)).toBeGreaterThan(perfMult(false, false));
    expect(perfMult(false, false)).toBeGreaterThan(perfMult(true, false));
    expect(dilemmaMult(true, true)).toBeGreaterThan(dilemmaMult(true, false));
    expect(dilemmaMult(true, false)).toBe(dilemmaMult(false, true));
    expect(dilemmaMult(false, true)).toBeGreaterThan(dilemmaMult(false, false));
  });
});

describe('target measurements (reported, not required; spec §11.2)', () => {
  const N = 4000;
  const run = (sp: Spec, seed0 = 1) => Array.from({ length: N }, (_, s) => resolveMatchModel(ctxFor({ ...sp, aiRng: new RngStream(seedStream(seed0 + s, 'ai')), rng: new RngStream(seedStream(seed0 + s, 'match')) })));

  it('ordinary cards: an average territory\'s full card (target: median 1.5–2.5★, ≥ 4★ in 2–5%, 5★ ≤ 0.5%)', () => {
    // A 6-match card of grade-~50 workers (spread ±15), real AI choices and booth, default allocation, neutral heat.
    const labels: PositionLabel[] = ['opener', 'fifth', 'fourth', 'third', 'semi', 'main'];
    const stars: number[] = [];
    let noContests = 0;
    for (let s = 0; s < N / 6; s++) {
      const r = new RngStream(seedStream(s, 'talent'));
      labels.forEach((label, k) => {
        const o = resolveMatchModel(ctxFor({ work: 35 + 30 * r.nextFloat(), align: 35 + 30 * r.nextFloat(), label, minutes: [8, 10, 12, 15, 17, 20][k], aiRng: new RngStream(seedStream(s * 6 + k, 'ai')), rng: new RngStream(seedStream(s * 6 + k, 'match')) }));
        if (o.finish === 'no_contest') noContests++;
        else stars.push(o.starsRaw!);
      });
    }
    const four = stars.filter((x) => x >= 4).length / stars.length, five = stars.filter((x) => x >= C.FIVE_STAR_DISPLAY_THRESHOLD).length / stars.length;
    log(`ordinary card (${stars.length} matches): median ${quantile(stars, 0.5).toFixed(2)}★, ≥4★ ${(100 * four).toFixed(2)}%, 5★ ${(100 * five).toFixed(3)}%, no contests ${noContests}`);
    expect(stars.every((x) => x >= 0 && x <= 5)).toBe(true);
  });

  it('cooperation: an average wrestler cooperates ≈ 77% in the opening and ~100% at the finish', () => {
    const os = run({ label: 'third', minutes: 15 });
    const phaseRate = (k: number) => os.reduce((a, o) => a + (o.choices!.I![k] ? 1 : 0) + (o.choices!.J![k] ? 1 : 0), 0) / (2 * os.length);
    log(`cooperation rates by phase: ${[0, 1, 2, 3].map((k) => (100 * phaseRate(k)).toFixed(1) + '%').join(' / ')}; blown finishes ${os.filter((o) => o.finish === 'no_contest').length} of ${os.length}`);
    expect(phaseRate(3)).toBeGreaterThan(0.999);
    const sells = [0, 1, 2, 3].map((k) => os.filter((o) => o.booth![k] === 'sell').length / os.length);
    log(`neutral announcer, middle match: sells ${sells.map((x) => (100 * x).toFixed(0) + '%').join(' / ')} by phase (intent: mostly the opening, rarely the finish)`);
  });

  it('concentration: an average roster with everything on the main event (target: 5★ main on 5–15% of big shows; undercard −0.5★ or more)', () => {
    const labels: PositionLabel[] = ['opener', 'fifth', 'fourth', 'third', 'semi', 'main'];
    const full: AllocationShare[] = labels.map((l) => (l === 'main' ? { focus: 1, production: 1, hype: 1 } : { focus: 0, production: 0, hype: 0 }));
    const dflt = defaultAllocation(labels, C);
    const five = (os: MatchOutcome[]) => os.filter((o) => o.starsRaw! >= C.FIVE_STAR_DISPLAY_THRESHOLD).length / os.length;
    for (const [work, heat] of [[50, 1], [50, 1.3], [60, 1.5]] as const) {
      const mainOf = (shares: AllocationShare) => run({ work, align: work, heat, label: 'main', minutes: 20, shares }, 50_000);
      const conc = mainOf(full[5]!), base = mainOf(dflt[5]!);
      const under = (shares: AllocationShare[]) => labels.slice(0, 5).map((label, k) => run({ work, align: work, label, minutes: [8, 10, 12, 15, 17][k], shares: shares[k] }, 90_000 + k * N).reduce((a, o) => a + o.starsRaw!, 0) / N);
      const ua = under(full).reduce((a, b) => a + b, 0) / 5, ub = under(dflt).reduce((a, b) => a + b, 0) / 5;
      log(`concentration (grade-${work} roster, main-event heat ${heat}): 5★ main event ${(100 * five(conc)).toFixed(1)}% concentrated vs ${(100 * five(base)).toFixed(1)}% default; undercard ${ua.toFixed(2)}★ vs ${ub.toFixed(2)}★ (Δ ${(ua - ub).toFixed(2)})`);
      expect(five(conc)).toBeGreaterThanOrEqual(five(base));
      expect(ua).toBeLessThan(ub);
    }
  });

  it('the perfectly prepared tentpole: elite workers on a real tentpole card reach the spec\'s perfect-card rate (Codex 0.7.0 review)', () => {
    // The spec's fixture (§11): elite workers (90), six-week strong-chemistry feuds (B = 1.25, E ≈ 5.7 → Heat ≈ 3.57) in the main
    // and the semi, trusting and friendly, a strong booth, the tentpole's 50/50 split (O98), lengths within stamina. Run as a
    // tentpole card (the occasion applies), and assert it actually reaches the peak, not merely that it runs.
    const labels: PositionLabel[] = ['opener', 'fifth', 'fourth', 'third', 'semi', 'main'];
    const shares: AllocationShare[] = labels.map((l) => (l === 'main' || l === 'semi' ? { focus: 0.5, production: 0.5, hype: 0.5 } : { focus: 0, production: 0, hype: 0 }));
    const cards = 400;
    let perfect = 0;
    for (let s = 0; s < cards; s++) {
      let fives = 0;
      labels.forEach((label, k) => {
        const o = resolveMatchModel(ctxFor({ cardKind: 'tentpole', eventProduction: 1e6, work: 90, align: 90, heat: k >= 4 ? Math.pow(1.25, 5.7) : 1.3, affinity: 70, memory: 0.9, ego: 40, booth: 90, booker: 90, label, minutes: [8, 10, 12, 15, 18, 20][k], shares: shares[k], aiRng: new RngStream(seedStream(7_000 + s * 6 + k, 'ai')), rng: new RngStream(seedStream(7_000 + s * 6 + k, 'match')) }));
        if (o.starsRaw! >= C.FIVE_STAR_DISPLAY_THRESHOLD) fives++;
      });
      if (fives >= 2) perfect++;
    }
    log(`perfectly prepared tentpole: ≥ 2 five-star matches on ${(100 * perfect / cards).toFixed(1)}% of ${cards} cards`);
    expect(perfect / cards).toBeGreaterThanOrEqual(0.4);
  });

  it('the same match as a loop and as a tentpole: quality × the event budget\'s production lift exactly, individual performance unchanged (Codex 0.7.0 review; O103)', () => {
    const shares: AllocationShare = { focus: 0.5, production: 0.5, hype: 0.5 };
    const spec = (cardKind: MatchContext['cardKind'], eventProduction?: number) => ctxFor({ cardKind, work: 60, heat: 1.5, label: 'main', shares, rng: new ScriptedRng({ normals: [0.4, 0, 0] }), ...(eventProduction === undefined ? {} : { eventProduction }) });
    const loop = resolveMatchModel(spec('loop', 5000)), tent = resolveMatchModel(spec('tentpole', 5000));
    expect(tent.mOut! / loop.mOut!).toBeCloseTo(occasionLift(5000, C), 12);
    expect(occasionLift(5000, C)).toBeGreaterThan(1.1);
    expect(tent.perf).toEqual(loop.perf);
    expect(tent.choices).toEqual(loop.choices);
    expect(tent.booth).toEqual(loop.booth);
    // No budget, no lift; a fortune buys only the ceiling.
    expect(resolveMatchModel(spec('tentpole')).mOut).toBeCloseTo(loop.mOut!, 12);
    // Last year's budget lifts nothing this year (Codex 0.11.0 review).
    const t = spec('tentpole', 5000);
    expect(resolveMatchModel({ ...t, frozen: { ...t.frozen, eventBudget: { ...t.frozen.eventBudget!, year: 0 } } }).mOut).toBeCloseTo(loop.mOut!, 12);
    expect(resolveMatchModel(spec('tentpole', 1e9)).mOut! / loop.mOut!).toBeCloseTo(C.TENTPOLE_OCCASION_MULT, 9);
  });
});

describe('tick integration', () => {
  const week23: SimHooks['bookCards'] = () => ({ loop: card('C23-L', 'loop', WEEK23_ROWS) });

  it('the worked week with the real match model: every match rated, booth tallied, heat updated from stars, ledger still balanced', () => {
    const r = tick(fixtureWorld(), { constants: C, hooks: hooks({ bookCards: week23 }) });
    const results = ofType(r.events, 'match_result');
    expect(results).toHaveLength(30);
    expect(results.every((e) => typeof e.payload.starsRaw === 'number' && (e.payload.starsRaw as number) >= 0 && (e.payload.starsRaw as number) <= 5)).toBe(true);
    expect(r.summary.nights.every((n) => n.boothPhases === 24 && n.sells >= 0 && n.sells <= 24)).toBe(true);
    expect(ofType(r.events, 'heat').every((e) => e.payload.rated === true)).toBe(true);
    expect(r.summary.openingCash + r.ledger.reduce((a, e) => a + e.amount, 0)).toBe(r.summary.closingCash);
    const sells = r.summary.nights.reduce((a, n) => a + n.sells, 0);
    log(`worked week: ${sells} of ${30 * 4} phases sold; stars ${results.map((e) => (e.payload.starsRaw as number).toFixed(1)).slice(0, 6).join(', ')} … (Monday)`);
  });

  it('each sold phase raises the owner\'s Affinity toward the announcer by 0.2 (before weekly drift)', () => {
    const w0 = fixtureWorld();
    const r = tick(w0, { constants: C, hooks: hooks({ bookCards: week23 }) });
    const sells = r.summary.nights.reduce((a, n) => a + n.sells, 0);
    const rel = findRelationship(r.world.relationships, 'S-ANN', 'S-OWN')!;
    // Affinity starts at 50 ± 10z for the pair, then +0.2 × sells, then one drift step (≤ ~2 points of noise and 1% reversion).
    expect(sells).toBeGreaterThan(0);
    expect(affinityOf(rel, 'S-OWN') - affinityOf(rel, 'S-ANN')).toBeCloseTo(0.2 * sells, -1);
  });

  it('a blown finish: event logged, victim −20 and booker/owner −25 Affinity toward the offender, offender Do Business −35', () => {
    const resolver: SimHooks['resolveMatch'] = (ctx) => {
      const base = STUB_RESOLVE_MATCH(ctx);
      const [i, j] = ctx.match.wrestlers;
      const c4 = [true, true, true, true] as const;
      if (ctx.match.id === 'C23-L-6' && ctx.night.day === 'Mon') {
        return { ...base, winnerId: null, finish: 'no_contest', starsRaw: 1.5, choices: { [i]: c4, [j]: [true, true, true, false] }, offenders: [j] };
      }
      return { ...base, starsRaw: 2, choices: { [i]: c4, [j]: c4 } };
    };
    const w0 = fixtureWorld();
    const r = tick(w0, { constants: C, hooks: hooks({ bookCards: week23, resolveMatch: resolver, weeklyLongevityDrift: () => 0 }) });
    expect(ofType(r.events, 'blown_finish').map((e) => [e.day, e.payload.offenders])).toEqual([['Mon', ['W08']]]);
    // Do Business, match by match (§6.3): Monday's update then −35, then four honest matches (Tue–Fri crowds).
    const crowd = [2400, 1500, 1100, 700, 380];
    let db = doBusinessStep(70, [true, true, true, false], crowd[0]!, C) - 35;
    for (const att of crowd.slice(1)) db = doBusinessStep(db, [true, true, true, true], att, C);
    expect(r.world.wrestlers.W08!.doBusiness).toBeCloseTo(db, 9);
    // Compare with an identical week without the double-cross (same streams, so the same drift noise).
    const clean: SimHooks['resolveMatch'] = (ctx) => ({ ...STUB_RESOLVE_MATCH(ctx), starsRaw: 2, choices: { [ctx.match.wrestlers[0]]: [true, true, true, true], [ctx.match.wrestlers[1]]: [true, true, true, true] } });
    const r0 = tick(w0, { constants: C, hooks: hooks({ bookCards: week23, resolveMatch: clean, weeklyLongevityDrift: () => 0 }) });
    const d = (x: string, y: string, holder: string) => affinityOf(findRelationship(r.world.relationships, x, y)!, holder) - affinityOf(findRelationship(r0.world.relationships, x, y)!, holder);
    // Dolan's Affinity toward Sabre: −20 shock, and he was used at the finish (−1.2 × 0.4 instead of +0.45 × 0.4);
    // then weekly reversion returns 1% of any gap (× 0.99). Same streams, so the same drift noise.
    expect(d('W01', 'W08', 'W01')).toBeCloseTo((-20 + 0.4 * (-1.2 - 0.45)) * 0.99, 6);
    expect(d('S-BKR', 'W08', 'S-BKR')).toBeCloseTo(-25 * 0.99, 6);
    expect(d('S-OWN', 'W08', 'S-OWN')).toBeCloseTo(-25 * 0.99, 6);
    expect(r.world.wrestlers.W01!.doBusiness).toBe(r0.world.wrestlers.W01!.doBusiness); // the victim's record is untouched by the double-cross
  });

  it('segments run before the matches each night and add to the pair\'s heat chapter', () => {
    const withSeg: SimHooks['bookCards'] = () => ({ loop: { ...card('C23-L', 'loop', WEEK23_ROWS), segments: [{ id: 'S1', wrestlerId: 'W08', targetId: 'W01' }] } });
    const r = tick(fixtureWorld(), { constants: C, hooks: hooks({ bookCards: withSeg }) });
    const segs = ofType(r.events, 'segment');
    expect(segs).toHaveLength(5);
    expect(segs.every((e) => e.payload.ran === true)).toBe(true);
    const firstSeg = r.events.findIndex((e) => e.type === 'segment'), firstMatch = r.events.findIndex((e) => e.type === 'match_result');
    expect(firstSeg).toBeLessThan(firstMatch);
    const r0 = tick(fixtureWorld(), { constants: C, hooks: hooks({ bookCards: week23 }) });
    const chapter = (res: typeof r) => ofType(res.events, 'heat').find((e) => e.payload.key === pairKey('W01', 'W08'))!.payload.chapter as number;
    expect(chapter(r) - chapter(r0)).toBeCloseTo(0.3 * (0.8 + 0.4 * 0.5), 9); // + 0.3 × framing_mult (Framing 50)
  });

  it('a segment whose wrestler is out that night does not run; segments must feature wrestlers on the card', () => {
    const withSeg: SimHooks['bookCards'] = () => ({ loop: { ...card('C23-L', 'loop', WEEK23_ROWS), segments: [{ id: 'S1', wrestlerId: 'W10' }] } });
    const r = tick(fixtureWorld(), { constants: C, hooks: hooks({ bookCards: withSeg, rollInjuries: ({ match, night }) => (night.day === 'Tue' && match.wrestlers.includes('W10') ? [{ wrestlerId: 'W10', drop: 9 }] : []) }) });
    expect(ofType(r.events, 'segment').map((e) => [e.day, e.payload.ran])).toEqual([['Mon', true], ['Tue', true], ['Wed', false], ['Thu', false], ['Fri', false]]);
    const bad: SimHooks['bookCards'] = () => ({ loop: { ...card('L', 'loop', WEEK23_ROWS), segments: [{ id: 'S1', wrestlerId: 'W07' }] } });
    expect(() => tick(fixtureWorld(), { constants: C, hooks: hooks({ bookCards: bad }) })).toThrow(/not on card/);
  });

  it('a custom allocation is validated, used, and rescaled over the survivors when a match is dropped', () => {
    const shares: AllocationShare[] = [0, 0, 0, 0, 0.3, 0.7].map((x) => ({ focus: x, production: x, hype: x }));
    const seen: Array<[string, string, AllocationShare]> = [];
    const spy: SimHooks['resolveMatch'] = (ctx) => { seen.push([ctx.night.day, ctx.match.id, ctx.shares]); return STUB_RESOLVE_MATCH(ctx); };
    const book: SimHooks['bookCards'] = () => ({ loop: { ...card('C23-L', 'loop', WEEK23_ROWS), allocation: shares } });
    tick(fixtureWorld(), { constants: C, hooks: hooks({ bookCards: book, resolveMatch: spy }) });
    expect(seen.filter(([d, id]) => d === 'Mon' && id === 'C23-L-6')[0]![2].focus).toBe(0.7);
    const bad: SimHooks['bookCards'] = () => ({ loop: { ...card('L', 'loop', WEEK23_ROWS), allocation: shares.map((s) => ({ ...s, hype: 0.5 })) } });
    expect(() => tick(fixtureWorld(), { constants: C, hooks: hooks({ bookCards: bad }) })).toThrow(/hype shares sum/);
  });
});

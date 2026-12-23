/**
 * Step 6: the economy (brief §6 step 6; spec §5). Done when one simulated month
 * reconciles to the cent and folding produces a valid terminal state.
 * Calibration measurements (spec §11.2 occupancy, town popularity, survival) are printed, not required.
 */
import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { constantsHash } from '@payoff/constants';
import {
  DEFAULT_HOOKS,
  ENGINE_VERSION,
  RULESET_VERSION,
  STANDARD_SCENARIO,
  cents,
  generateWorld,
  nextBuzz,
  production,
  rent,
  retainer,
  tick,
  toCents,
  travel,
  type AttendanceContext,
  type SimEvent,
  type SimHooks,
  type TickResult,
  type World,
} from '@payoff/engine';
import { C, canBook, hooks, pairingBooker } from './fixtures/territory';

const log = (msg: string): void => console.log(`[economy] ${msg}`);
const ofType = (events: readonly SimEvent[], type: SimEvent['type']) => events.filter((e) => e.type === type);
const identity = (seed: number) => ({ seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(C) });
/** The real systems: match model and draw; the test booker until step 8. */
const real = (over: Partial<SimHooks> = {}): SimHooks => hooks({ attendance: DEFAULT_HOOKS.attendance, bookCards: pairingBooker(), ...over });

function runWeeks(w0: World, n: number, h: SimHooks = real()): { world: World; results: TickResult[] } {
  let w = w0;
  const results: TickResult[] = [];
  for (let i = 0; i < n && w.status === 'running' && canBook(w); i++) {
    const r = tick(w, { constants: C, hooks: h });
    results.push(r);
    w = r.world;
  }
  return { world: w, results };
}

describe('one simulated month reconciles to the cent (brief §6 step 6)', () => {
  const w0 = generateWorld(identity(1950), C);
  const { world, results } = runWeeks(w0, 4); // weeks 1–4: three loop weeks and January's big show

  it('the month has 20 shows (week 4: Saturday big show in Town A instead of Monday)', () => {
    expect(results.flatMap((r) => r.summary.nights)).toHaveLength(20);
    expect(results[3]!.summary.nights.map((n) => n.day)).toEqual(['Tue', 'Wed', 'Thu', 'Fri', 'Sat']);
  });

  it('every night recomputes exactly from its attendance: gate, concessions, pool split, rent, travel, production', () => {
    for (const r of results) {
      for (const n of r.summary.nights) {
        expect(n.gate).toBe(n.attendance * n.price);
        expect(n.concessions).toBe(toCents(n.attendance * 0.25));
        expect(n.rent).toBe(rent(n.gate, C));
        expect(n.production).toBe(production(w0.promotion!.dials.production, C));
        const pay = r.ledger.filter((e) => e.week === r.summary.calendar.week && e.day === n.day && e.account === 'payoff');
        expect(-pay.reduce((a, e) => a + e.amount, 0)).toBe(n.payoffPool);
        expect(n.travel).toBe(travel(pay.length + 2, w0.promotion!.staff.owner.grades.financialMgmt, C));
        expect(n.net).toBe(n.gate + n.concessions - n.payoffPool - n.rent - n.travel - n.production);
        expect(n.attendance).toBeLessThanOrEqual(w0.towns.find((t) => t.id === n.townId)!.capacity);
      }
    }
  });

  it('each week: opening + Σ ledger = closing; nightly nets plus weekly costs = the change in cash', () => {
    for (const r of results) {
      const sum = r.ledger.reduce((a, e) => a + e.amount, 0);
      expect(r.summary.openingCash + sum).toBe(r.summary.closingCash);
      const nightly = r.summary.nights.reduce((a, n) => a + n.net, 0);
      const weekly = r.ledger.filter((e) => e.day === null).reduce((a, e) => a + e.amount, 0);
      expect(nightly + weekly).toBe(r.summary.closingCash - r.summary.openingCash);
    }
  });

  it('the month: cash flows chain week to week and the whole ledger reconciles', () => {
    for (let i = 1; i < results.length; i++) expect(results[i]!.summary.openingCash).toBe(results[i - 1]!.summary.closingCash);
    const all = results.flatMap((r) => r.ledger);
    expect(all.map((e) => e.seq)).toEqual(all.map((_, i) => all[0]!.seq + i));
    expect(w0.promotion!.cash + all.reduce((a, e) => a + e.amount, 0)).toBe(world.promotion!.cash);
    const byAccount: Record<string, number> = {};
    for (const e of all) byAccount[e.account] = (byAccount[e.account] ?? 0) + e.amount;
    const nights = results.flatMap((r) => r.summary.nights);
    expect(byAccount.gate).toBe(nights.reduce((a, n) => a + n.gate, 0));
    expect(-byAccount.payoff!).toBe(nights.reduce((a, n) => a + n.payoffPool, 0));
    // Retainers: one per roster wrestler per week, each the §5.6 amount for the owner's Negotiation.
    const each = retainer(w0.promotion!.staff.owner.grades.negotiation, C);
    for (const r of results) {
      const ret = r.ledger.filter((e) => e.account === 'retainer');
      expect(ret).toHaveLength(r.world.promotion!.roster.length); // retirements leave the roster before the weekly settlement
      expect(ret.every((e) => e.amount === -each)).toBe(true);
    }
    expect(-byAccount.retainer!).toBe(results.reduce((a, r) => a + r.ledger.filter((e) => e.account === 'retainer').length, 0) * each);
    log(`month 1 (seed 1950): cash ${(w0.promotion!.cash / 100).toFixed(2)} → ${(world.promotion!.cash / 100).toFixed(2)}; gate ${(byAccount.gate! / 100).toFixed(2)}, payoffs ${(-byAccount.payoff! / 100).toFixed(2)}, circuit occupancy ${(100 * nights.reduce((a, n) => a + n.attendance, 0) / nights.reduce((a, n) => a + w0.towns.find((t) => t.id === n.townId)!.capacity, 0)).toFixed(1)}%`);
  });
});

describe('folding is a valid terminal state (spec §5.7)', () => {
  it('a promotion that can\'t draw at an extreme price folds at the weekly check, with a settlement record', () => {
    const w0 = generateWorld(identity(7), C);
    const broke: World = { ...w0, promotion: { ...w0.promotion!, cash: cents(50_000), ticketPrice: cents(2_000) } };
    const { world, results } = runWeeks(broke, 10);
    const last = results[results.length - 1]!;
    expect(world.status).toBe('folded');
    expect(last.summary.folded).toBe(true);
    expect(last.summary.closingCash).toBeLessThan(0);
    const fold = ofType(last.events, 'fold');
    expect(fold).toHaveLength(1);
    expect(fold[0]!.payload).toMatchObject({ settlement: { week: world.week, closingCash: last.summary.closingCash } });
    expect(last.summary.openingCash + last.ledger.reduce((a, e) => a + e.amount, 0)).toBe(last.summary.closingCash);
    expect(() => tick(world, { constants: C, hooks: real() })).toThrow(/folded/);
    log(`fold at $20 tickets with $500 cash: week ${world.week}, attendance ${last.summary.nights.map((n) => n.attendance).join('/')}`);
  });
});

describe('the draw inside the week (brief §3a: frozen inputs)', () => {
  it('every night reads the start-of-week buzz and popularity; each town updates exactly once at week\'s end', () => {
    const w0 = generateWorld(identity(3), C);
    const seeded: World = { ...w0, towns: w0.towns.map((t, i) => ({ ...t, buzz: 0.1 * (i - 2), popularity: 40 + 5 * i })) };
    const r = tick(seeded, { constants: C, hooks: real() });
    for (const n of r.summary.nights) {
      const t = seeded.towns.find((x) => x.id === n.townId)!;
      expect([n.buzz, n.popularity]).toEqual([t.buzz, t.popularity]);
    }
    expect(r.summary.towns.map((t) => t.townId)).toEqual(seeded.towns.map((t) => t.id));
    for (const t of r.summary.towns) expect(r.world.towns.find((x) => x.id === t.townId)).toMatchObject({ buzz: t.buzzAfter, popularity: t.popularityAfter });
  });

  it('a town\'s buzz update matches §5.4 recomputed from the week\'s show', () => {
    const w0 = generateWorld(identity(4), C);
    const r = tick(w0, { constants: C, hooks: real() });
    for (const t of r.summary.towns) {
      const night = r.summary.nights.find((n) => n.townId === t.townId)!;
      const matches = ofType(r.events, 'match_result').filter((e) => e.payload.townId === t.townId);
      const ann = w0.promotion!.staff.announcer.grades;
      const expected = nextBuzz({
        buzz: t.buzzBefore,
        show: { stars: matches.map((e) => e.payload.starsRaw as number), finishes: matches.map((e) => e.payload.finish as 'clean'), occupancy: night.attendance / w0.towns.find((x) => x.id === t.townId)!.capacity, boothPhases: night.boothPhases, sells: night.sells },
        credibility: ann.credibility,
        damageControl: ann.damageControl,
      }, C);
      expect(t.buzzAfter).toBeCloseTo(expected, 12);
    }
  });

  it('the standard loop never fatigues a town (one show per town per week)', () => {
    const seen: number[] = [];
    const spy: SimHooks['attendance'] = (ctx: AttendanceContext) => { seen.push(ctx.extraShows); return DEFAULT_HOOKS.attendance(ctx); };
    runWeeks(generateWorld(identity(5), C), 8, real({ attendance: spy }));
    expect(seen).toHaveLength(40);
    expect(seen.every((x) => x === 0)).toBe(true);
  });

  it('a higher price draws fewer fans (same seeds); attendance stays within capacity', () => {
    const w0 = generateWorld(identity(6), C);
    const at = (price: number) => tick({ ...w0, promotion: { ...w0.promotion!, ticketPrice: cents(price) } }, { constants: C, hooks: real() }).summary.nights.reduce((a, n) => a + n.attendance, 0);
    const a1 = at(100), a2 = at(150), a3 = at(250);
    expect(a1).toBeGreaterThan(a2);
    expect(a2).toBeGreaterThan(a3);
    log(`price elasticity (seed 6, week 1 total attendance): $1.00 → ${a1}, $1.50 → ${a2}, $2.50 → ${a3}`);
  });

  it('heat and Star Power lift the draw (§5.2)', () => {
    const w0 = generateWorld(identity(8), C);
    const hot: World = { ...w0, relationships: w0.relationships.map((r) => (r.heat ? { ...r, heat: { base: r.heat.base, exponent: 6 } } : r)) };
    const stars: World = { ...w0, wrestlers: Object.fromEntries(Object.entries(w0.wrestlers).map(([k, v]) => [k, { ...v, starPower: v.starPower * 3 + 50 }])) };
    const appeal = (w: World) => tick(w, { constants: C, hooks: real() }).summary.nights.reduce((a, n) => a + (n.appeal ?? 0), 0);
    expect(appeal(hot)).toBeGreaterThan(appeal(w0) * 1.3); // Heat ≈ 1.1^6 ≈ 1.77 → × 1.48 on the advertised matches
    expect(appeal(stars)).toBeGreaterThan(appeal(w0));
  });
});

describe('properties (brief §8): popularity ∈ [0, 100], buzz ∈ [−1, 1], ledger balanced, over long runs', () => {
  it('two years from random seeds and prices', () => {
    fc.assert(fc.property(fc.integer({ min: 1, max: 1_000_000 }), fc.constantFrom(75, 100, 150, 200, 300), (seed, price) => {
      const w0 = generateWorld(identity(seed), C);
      const { results } = runWeeks({ ...w0, promotion: { ...w0.promotion!, ticketPrice: cents(price) } }, 104);
      return results.every((r) =>
        r.summary.openingCash + r.ledger.reduce((a, e) => a + e.amount, 0) === r.summary.closingCash &&
        r.world.towns.every((t) => t.popularity >= 0 && t.popularity <= 100 && t.buzz >= -1 && t.buzz <= 1));
    }), { numRuns: 12, interruptAfterTimeLimit: 60_000 });
  }, 120_000);
});

describe('calibration measurements (reported, not required; spec §11.2)', () => {
  it('occupancy at launch, profit, and town popularity over five years (fixed $1.50 price, test booker)', () => {
    const seeds = 40;
    const launchOcc: number[] = [], profits: number[] = [], pop5: number[] = [], buzz5: number[] = [], occ5: number[] = [];
    let folds = 0;
    for (let s = 1; s <= seeds; s++) {
      const w0 = generateWorld(identity(10_000 + s), C);
      const cap = w0.towns.reduce((a, t) => a + t.capacity, 0);
      const { world, results } = runWeeks(w0, 260);
      if (world.status === 'folded') folds++;
      const first = results.slice(0, 4).flatMap((r) => r.summary.nights);
      launchOcc.push(first.reduce((a, n) => a + n.attendance, 0) / (cap * 4));
      profits.push((results[3]!.summary.closingCash - w0.promotion!.cash) / 4 / 100);
      const lastYear = results.slice(-52).flatMap((r) => r.summary.nights);
      occ5.push(lastYear.reduce((a, n) => a + n.attendance, 0) / (cap * 52));
      pop5.push(world.towns.reduce((a, t) => a + t.popularity, 0) / 5);
      buzz5.push(world.towns.reduce((a, t) => a + t.buzz, 0) / 5);
    }
    const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
    log(`launch (weeks 1–4, ${seeds} seeds): circuit occupancy ${(100 * mean(launchOcc)).toFixed(1)}% (range ${(100 * Math.min(...launchOcc)).toFixed(0)}–${(100 * Math.max(...launchOcc)).toFixed(0)}%); profit $${mean(profits).toFixed(0)}/week`);
    log(`(runs end early if retirements leave too few wrestlers: talent arrivals come in step 10)`);
    log(`after 5 years: circuit occupancy ${(100 * mean(occ5)).toFixed(1)}%, mean town popularity ${mean(pop5).toFixed(1)}, mean buzz ${mean(buzz5).toFixed(3)}, folds ${folds}/${seeds}`);
    expect(launchOcc.every((x) => x > 0 && x <= 1)).toBe(true);
  }, 120_000);
});

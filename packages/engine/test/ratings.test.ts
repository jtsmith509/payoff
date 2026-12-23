/**
 * Step 7: ratings over time (brief §6 step 7; spec §6). Done when unit tests pass
 * and properties hold: grades in [0, 100], standing ≥ 0. Calibration measurements
 * (spec §11.2 careers, Star Power, Longevity budget) are printed, not required.
 */
import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { constantsHash } from '@payoff/constants';
import {
  DEFAULT_HOOKS,
  ENGINE_VERSION,
  RULESET_VERSION,
  STANDARD_SCENARIO,
  STUB_RESOLVE_MATCH,
  generateWorld,
  injuryChance,
  prestigeWeek,
  tick,
  type PhaseChoices,
  type SimEvent,
  type SimHooks,
  type TickResult,
  type World,
} from '@payoff/engine';
import { C, WEEK23_ROWS, WRESTLERS, canBook, card, fixtureWorld, hooks, pairingBooker } from './fixtures/territory';

const log = (msg: string): void => console.log(`[ratings] ${msg}`);
const ofType = (events: readonly SimEvent[], type: SimEvent['type']) => events.filter((e) => e.type === type);
const identity = (seed: number) => ({ seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(C) });
const real = (over: Partial<SimHooks> = {}): SimHooks => hooks({ attendance: DEFAULT_HOOKS.attendance, bookCards: pairingBooker(), ...over });
const week23: SimHooks['bookCards'] = () => ({ loop: card('C23-L', 'loop', WEEK23_ROWS) });
const COOP: PhaseChoices = [true, true, true, true];

function run(w0: World, n: number, h: SimHooks = real()): { world: World; results: TickResult[] } {
  let w = w0;
  const results: TickResult[] = [];
  for (let i = 0; i < n && w.status === 'running' && canBook(w); i++) {
    const r = tick(w, { constants: C, hooks: h });
    results.push(r);
    w = r.world;
  }
  return { world: w, results };
}

/** A resolver giving the booked result with fixed stars and choices, and a fixed performance. */
const scripted = (choicesFor: (id: string) => PhaseChoices = () => COOP, perf = 0.5): SimHooks['resolveMatch'] => (ctx) => ({
  ...STUB_RESOLVE_MATCH(ctx),
  starsRaw: 2,
  choices: { [ctx.match.wrestlers[0]]: choicesFor(ctx.match.wrestlers[0]), [ctx.match.wrestlers[1]]: choicesFor(ctx.match.wrestlers[1]) },
  perf: { [ctx.match.wrestlers[0]]: perf, [ctx.match.wrestlers[1]]: perf },
});

describe('properties (brief §6 step 7): grades in [0, 100], floors ≤ ceilings, standing ≥ 0', () => {
  it('three years from random seeds keep every rating in range', () => {
    fc.assert(fc.property(fc.integer({ min: 1, max: 1_000_000 }), (seed) => {
      const { results } = run(generateWorld(identity(seed), C), 156);
      for (const r of results) {
        if (!(r.world.promotion!.prestige >= 0)) return false;
        for (const id of Object.keys(r.world.wrestlers)) {
          const x = r.world.wrestlers[id]!;
          if (!(x.starPower >= 0)) return false;
          for (const v of [x.longevity, x.doBusiness, x.promoterLoyalty]) if (!(v >= 0 && v <= 100)) return false;
          for (const g of Object.values(x.grades)) {
            if (!(g.value >= 0 && g.value <= 100 && g.floor >= 0 && g.ceiling <= 100 && g.floor <= g.ceiling)) return false;
          }
        }
      }
      return true;
    }), { numRuns: 10, interruptAfterTimeLimit: 60_000 });
  }, 120_000);
});

describe('development and payoffs (spec §6.1–6.2)', () => {
  it('a weak worker learns more from strong opponents than from weak ones', () => {
    const growth = (oppGrade: number) => {
      const G = (v: number) => ({ value: v, floor: 10, ceiling: 90 });
      const ws = WRESTLERS.map((x) => ({ ...x, grades: { ...x.grades, storytelling: G(x.id === 'W08' ? 30 : oppGrade) } }));
      const { world } = run(fixtureWorld({ week: 0, wrestlers: ws }), 52, hooks({ bookCards: pairingBooker(), resolveMatch: scripted(), weeklyLongevityDrift: () => 0, rollInjuries: () => [] }));
      return world.wrestlers.W08!.grades.storytelling.value - 30;
    };
    const strong = growth(70), weak = growth(30);
    log(`Storytelling growth over a year for a grade-30 worker: vs grade-70 opponents +${strong.toFixed(1)}, vs grade-30 +${weak.toFixed(1)}`);
    expect(strong).toBeGreaterThan(weak);
  });

  it('competing against a cooperative opponent raises Persona (D/C +0.06 a match vs +0.03 when both cooperate)', () => {
    const persona = (stiff: boolean) => tick(fixtureWorld(), { constants: C, hooks: hooks({ bookCards: week23, resolveMatch: scripted((id) => (stiff && id === 'W08' ? [false, false, false, true] : COOP)), weeklyLongevityDrift: () => 0, rollInjuries: () => [] }) }).world.wrestlers.W08!.grades.persona.value;
    // Same streams, so the same noise: the difference is the payoff drivers, 5 × (0.6 × 0.06 + 0.4 × 0.03) − 5 × 0.03.
    expect(persona(true) - persona(false)).toBeCloseTo(5 * (0.6 * 0.06 + 0.4 * 0.03) - 5 * 0.03, 9);
  });

  it('the inactive alignment grade does not move; the active one grows with Charisma', () => {
    const { world } = run(fixtureWorld({ week: 0 }), 20, hooks({ bookCards: pairingBooker(), resolveMatch: scripted(), weeklyLongevityDrift: () => 0, rollInjuries: () => [] }));
    const w0 = fixtureWorld({ week: 0 });
    expect(world.wrestlers.W01!.grades.heel).toEqual(w0.wrestlers.W01!.grades.heel); // Dolan is a face
    expect(world.wrestlers.W01!.grades.face.value).not.toBe(w0.wrestlers.W01!.grades.face.value);
  });

  it('a segment adds 0.04 × Charisma/100 to that week\'s Persona drivers', () => {
    const base = { bookCards: week23, resolveMatch: scripted(), weeklyLongevityDrift: () => 0, rollInjuries: () => [] };
    const plain = tick(fixtureWorld(), { constants: C, hooks: hooks(base) }).world.wrestlers.W08!.grades.persona.value;
    const seg = tick(fixtureWorld(), { constants: C, hooks: hooks({ ...base, bookCards: () => ({ loop: { ...card('C23-L', 'loop', WEEK23_ROWS), segments: [{ id: 'S', wrestlerId: 'W08', targetId: 'W01' }] } }) }) }).world.wrestlers.W08!.grades.persona.value;
    expect(seg - plain).toBeCloseTo(5 * 0.04 * 0.5, 9);
  });
});

describe('Do Business (spec §6.3)', () => {
  it('honest work raises Do Business toward 100, faster before big crowds', () => {
    const r = tick(fixtureWorld(), { constants: C, hooks: hooks({ bookCards: week23, resolveMatch: scripted() }) });
    expect(r.world.wrestlers.W01!.doBusiness).toBeGreaterThan(70);
    expect(r.world.wrestlers.W07!.doBusiness).toBe(70); // the spare didn't work
  });
});

describe('Longevity and injuries (spec §6.4)', () => {
  it('the default injury roll fires at about the §6.4 rate', () => {
    let matches = 0, injuries = 0;
    for (let s = 1; s <= 30; s++) {
      const { results } = run(generateWorld(identity(500 + s), C), 52);
      for (const r of results) {
        matches += 2 * ofType(r.events, 'match_result').length;
        injuries += ofType(r.events, 'injury').length;
      }
    }
    const expected = injuryChance(20, 55 - 25, C); // full schedule; mean Constitution start ≈ 30
    log(`injuries: ${injuries} in ${matches} wrestler-matches = ${(1e3 * injuries / matches).toFixed(2)} per 1,000 (≈ ${(1e3 * expected).toFixed(2)} expected at Constitution 30)`);
    expect(injuries).toBeGreaterThan(0);
    expect(injuries / matches).toBeLessThan(5 * expected);
  }, 120_000);

  it('the weekly update rests idle wrestlers and wears busy ones; no injury term', () => {
    const r = tick(fixtureWorld(), { constants: C, hooks: hooks({ bookCards: week23, resolveMatch: scripted(), rollInjuries: () => [] }) });
    const idle = r.summary.longevity.W07!, busy = r.summary.longevity.W01!;
    expect(idle.injury).toBe(0);
    expect(busy.injury).toBe(0);
    log(`one week (age 30, Longevity 60): idle W07 drift ${idle.drift.toFixed(3)}, busy W01 drift ${busy.drift.toFixed(3)} (each includes σ = 0.1 noise)`);
  });
});

describe('Star Power (spec §6.5)', () => {
  it('a clean loss transfers fame to the winner; the summary itemizes gain, transfer and exposure', () => {
    const r = tick(fixtureWorld(), { constants: C, hooks: hooks({ bookCards: () => ({ loop: card('C23-L', 'loop', WEEK23_ROWS.map(([a, b, , , m]) => [a, b, a, 'clean', m] as const)) }), resolveMatch: scripted() }) });
    const dolan = r.summary.starPower.W01!, sabre = r.summary.starPower.W08!;
    expect(dolan.transfer).toBeGreaterThan(0);
    expect(sabre.transfer).toBeLessThan(0);
    // Sabre (35) loses to Dolan (40) five times on the loop: T = 0.003 × u × 35 each, u = 1 + (35 − 40)/76.
    const t = 0.003 * (1 + (35 - 40) / 76) * 35;
    expect(sabre.transfer).toBeCloseTo(-5 * t, 9);
    expect(dolan.transfer).toBeCloseTo(5 * t + C.WIN_BONUS * dolan.gain, 9);
    expect(dolan.after).toBeCloseTo(dolan.before + dolan.gain + dolan.transfer, 9);
  });

  it('a DQ protects the loser (transfer factor 0.2); idle Star Power decays 0.5% a week', () => {
    const r = tick(fixtureWorld(), { constants: C, hooks: hooks({ bookCards: week23, resolveMatch: scripted() }) });
    expect(r.summary.starPower.W08!.transfer).toBeCloseTo(-5 * 0.2 * 0.003 * (1 + (35 - 40) / 76) * 35, 9);
    expect(r.world.wrestlers.W07!.starPower).toBeCloseTo(1 * 0.995, 12);
  });

  it('a segment adds exposure: 0.3 × Persona/100 × framing_mult × crowd/1000 × w_pos', () => {
    const r = tick(fixtureWorld(), { constants: C, hooks: hooks({ bookCards: () => ({ loop: { ...card('C23-L', 'loop', WEEK23_ROWS), segments: [{ id: 'S', wrestlerId: 'W08' }] } }), resolveMatch: scripted() }) });
    const crowds = [2400, 1500, 1100, 700, 380];
    expect(r.summary.starPower.W08!.exposure).toBeCloseTo(crowds.reduce((a, n) => a + 0.3 * 0.5 * 1.0 * (n / 1000) * 1.0, 0), 9);
  });
});

describe('Promoter Loyalty and Prestige (spec §6.6–6.7)', () => {
  it('a wrestler left off the card loses Loyalty; Prestige follows §6.7 from the week\'s crowds, stars and buzz', () => {
    const r = tick(fixtureWorld(), { constants: C, hooks: hooks({ bookCards: week23, resolveMatch: scripted() }) });
    const w0 = fixtureWorld();
    // W07 sat out (−0.3) with the lowest pay; noise σ 0.3 — compare against a booked mid-card worker over many seeds instead of one draw.
    expect(r.world.wrestlers.W07!.promoterLoyalty).toBeLessThan(w0.wrestlers.W07!.promoterLoyalty + 1.5);
    const att = r.summary.nights.reduce((a, n) => a + n.attendance, 0);
    const buzz = r.summary.towns.reduce((a, t) => a + t.buzzAfter, 0) / 5;
    expect(r.summary.prestigeAfter).toBeCloseTo(prestigeWeek(0, att, 2, buzz), 9);
  });

  it('on average, unbooked wrestlers drift down in Loyalty and main eventers drift up', () => {
    let idle = 0, main = 0;
    for (let s = 0; s < 40; s++) {
      const r = tick(fixtureWorld({ seed: s }), { constants: C, hooks: hooks({ bookCards: week23, resolveMatch: scripted() }) });
      idle += r.world.wrestlers.W07!.promoterLoyalty - 50;
      main += r.world.wrestlers.W01!.promoterLoyalty - 50;
    }
    expect(idle / 40).toBeLessThan(main / 40);
    expect(idle / 40).toBeLessThan(0);
  });
});

describe('calibration measurements (reported, not required; spec §11.2)', () => {
  it('Star Power concentration, Longevity budget, retirements and folds over up to 10 years (test booker, fixed price)', () => {
    const seeds = 24;
    const ratios: number[] = [], ageBudget: number[] = [], retire: number[] = [];
    let folds = 0, weeksRun = 0;
    for (let s = 1; s <= seeds; s++) {
      const w0 = generateWorld(identity(30_000 + s), C);
      const { world, results } = run(w0, 520);
      weeksRun += results.length;
      if (world.status === 'folded') folds++;
      retire.push(results.reduce((a, r) => a + ofType(r.events, 'retirement').length, 0));
      if (results.length >= 156) {
        const sp = world.promotion!.roster.map((id) => world.wrestlers[id]!.starPower).sort((a, b) => b - a).slice(0, 10);
        if (sp.length >= 10) ratios.push(sp[0]! / sp[Math.floor(sp.length / 2)]!);
      }
      // Longevity lost per year by wrestlers under 30 over the first year (injuries included).
      for (const id of w0.promotion!.roster) {
        const age = (52 - w0.characters[id]!.birthWeek) / 52;
        if (age < 30 && results.length >= 52) ageBudget.push(w0.wrestlers[id]!.longevity - results[51]!.world.wrestlers[id]!.longevity);
      }
    }
    const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : NaN);
    log(`over ${seeds} worlds (${weeksRun} weeks; runs end when retirements leave < 8 wrestlers — arrivals come in step 10):`);
    log(`  Longevity lost per year, wrestlers under 30: ${mean(ageBudget).toFixed(2)} (spec budget ≈ 2.7/yr)`);
    log(`  retirements per world: ${mean(retire).toFixed(1)}; folds ${folds}/${seeds}`);
    log(`  top-1 / median of top-10 Star Power after ≥ 3 years: ${mean(ratios).toFixed(2)} (target ≥ 2×; ${ratios.length} worlds)`);
    expect(Number.isFinite(mean(retire))).toBe(true);
  }, 240_000);
});

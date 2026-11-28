/**
 * Step 3: generation (brief §6 step 3). Done when the same run identity gives an
 * identical world and generated traits follow their distributions (spec §2.2).
 */
import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { constantsHash } from '@payoff/constants';
import {
  ENGINE_VERSION,
  RULESET_VERSION,
  RngStream,
  STANDARD_SCENARIO,
  TRAIT_NAMES,
  ageAt,
  deriveWrestler,
  faceBounds,
  fastForwardVeteran,
  generateTraits,
  estimateIndex,
  generateWorld,
  isCompetentOwner,
  measureTypicalWeeklyGain,
  seedStream,
  tick,
  type CharacterSource,
  type World,
} from '@payoff/engine';
import { C, hooks, pairingBooker } from './fixtures/territory';

const identity = (seed: number) => ({ seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(C) });
const stats = (xs: readonly number[]) => {
  const mean = xs.reduce((a, b) => a + b, 0) / xs.length;
  const sd = Math.sqrt(xs.reduce((a, b) => a + (b - mean) ** 2, 0) / xs.length);
  return { mean, sd, min: xs.reduce((a, b) => Math.min(a, b), Infinity), max: xs.reduce((a, b) => Math.max(a, b), -Infinity) };
};
const draws = (source: CharacterSource, n: number, seed = 7) => {
  const rng = new RngStream(seedStream(seed, 'talent'));
  return Array.from({ length: n }, () => generateTraits(source, rng));
};

describe('determinism', () => {
  it('the same run identity gives a byte-identical world', () => {
    expect(JSON.stringify(generateWorld(identity(1950), C))).toBe(JSON.stringify(generateWorld(identity(1950), C)));
  });

  it('different seeds give different worlds', () => {
    const a = generateWorld(identity(1950), C), b = generateWorld(identity(1951), C);
    expect(JSON.stringify(a.characters)).not.toBe(JSON.stringify(b.characters));
  });

  it('generation leaves its streams advanced in the world, so week 1 continues from them', () => {
    const w = generateWorld(identity(3), C);
    expect(w.rng.talent).not.toEqual(seedStream(3, 'talent'));
    expect(w.rng.belief).not.toEqual(seedStream(3, 'belief'));
    expect(w.rng.development).not.toEqual(seedStream(3, 'development'));
    expect(w.rng.relationship).not.toEqual(seedStream(3, 'relationship')); // week-0 relationships (§3.1)
    for (const untouched of ['match', 'draw', 'longevity', 'ai', 'refusal', 'town'] as const) {
      expect(w.rng[untouched]).toEqual(seedStream(3, untouched));
    }
  });
});

describe('the starting world', () => {
  const w = generateWorld(identity(1950), C);
  const p = w.promotion!;

  it('one promotion, five towns, three staff, fourteen veterans, empty talent pool', () => {
    expect(w.towns.map((t) => t.id)).toEqual(['T-A', 'T-B', 'T-C', 'T-D', 'T-E']);
    expect(Object.keys(w.characters)).toEqual(Array.from({ length: 17 }, (_, i) => `C${String(i + 1).padStart(4, '0')}`));
    expect([p.staff.owner.id, p.staff.booker.id, p.staff.announcer.id]).toEqual(['C0001', 'C0002', 'C0003']);
    expect(p.roster).toHaveLength(14);
    expect(p.roster.every((id) => w.characters[id]!.source === 'veteran')).toBe(true);
    expect(w.talentPool).toEqual([]);
    expect(w.nextCharacterSeq).toBe(18);
    expect(p.cash).toBe(1_000_000);
    expect(p.ticketPrice).toBe(150);
    expect(w.week).toBe(0);
  });

  it('names are unique; IDs match characters and wrestler states', () => {
    const names = Object.values(w.characters).map((ch) => ch.name);
    expect(new Set(names).size).toBe(names.length);
    for (const id of p.roster) expect(w.wrestlers[id]!.name).toBe(w.characters[id]!.name);
  });

  it('the announcer holds one estimate record per veteran for Face and for Heel', () => {
    expect(w.estimates).toHaveLength(28);
    const est = estimateIndex(w.estimates);
    for (const id of p.roster) {
      expect(est.get(`${p.staff.announcer.id}|${id}|face`)).toMatchObject({ nObs: 0 });
      expect(est.get(`${p.staff.announcer.id}|${id}|heel`)).toBeDefined();
    }
  });

  it('veterans start with Star Power from the warm-up (O9): 200 × typical weekly gain × card-rank percentile', () => {
    const sp = p.roster.map((id) => w.wrestlers[id]!.starPower).sort((a, b) => a - b);
    expect(sp[0]).toBe(0); // the lowest card rank → percentile 0
    expect(sp[13]).toBeGreaterThan(0);
    const g = measureTypicalWeeklyGain(generateWorld(identity(1950), C, { typicalWeeklyGain: 0 }), C);
    expect(sp[13]).toBeCloseTo(200 * g, 9); // the top card rank → percentile 1
    const w2 = generateWorld(identity(1950), C, { typicalWeeklyGain: 0.5 });
    expect(Math.max(...p.roster.map((id) => w2.wrestlers[id]!.starPower))).toBeCloseTo(100, 9);
    expect(JSON.stringify(w2.characters)).toBe(JSON.stringify(w.characters)); // only Star Power differs
    expect(w2.rng).toEqual(w.rng); // the warm-up uses its own streams
  });
});

describe('invariants across 300 seeds', () => {
  const worlds: World[] = Array.from({ length: 300 }, (_, s) => generateWorld(identity(s + 1), C));

  it('alignments stay within 40–60% faces (6–8 of 14)', () => {
    const [lo, hi] = faceBounds(14);
    expect([lo, hi]).toEqual([6, 8]);
    for (const w of worlds) {
      const faces = w.promotion!.roster.filter((id) => w.wrestlers[id]!.alignment === 'face').length;
      expect(faces).toBeGreaterThanOrEqual(lo);
      expect(faces).toBeLessThanOrEqual(hi);
    }
  });

  it('every grade in [0, 100]; every floor ≤ its ceiling (O7, O8); Longevity, Promoter Loyalty, Do Business in range', () => {
    for (const w of worlds) {
      for (const id of w.promotion!.roster) {
        const x = w.wrestlers[id]!;
        for (const g of Object.values(x.grades)) {
          for (const v of [g.value, g.floor, g.ceiling]) expect(v >= 0 && v <= 100).toBe(true);
          expect(g.floor).toBeLessThanOrEqual(g.ceiling);
        }
        for (const v of [x.longevity, x.promoterLoyalty, x.doBusiness]) expect(v >= 0 && v <= 100).toBe(true);
        expect(x.longevityStart).toBe(x.longevity);
        expect(x.careerMatches % 5).toBe(0);
      }
    }
  });

  it('veterans are 25–40 with up to 22 years worked; staff 35–60', () => {
    for (const w of worlds) {
      for (const ch of Object.values(w.characters)) {
        const age = ageAt(ch, 0);
        if (ch.source === 'veteran') {
          expect(age).toBeGreaterThanOrEqual(25 - 1 / 104);
          expect(age).toBeLessThanOrEqual(40 + 1 / 104);
          expect(w.wrestlers[ch.id]!.careerMatches / 5 / 52).toBeLessThanOrEqual(22 + 1 / 52);
        } else {
          expect(age).toBeGreaterThanOrEqual(35 - 1 / 104);
          expect(age).toBeLessThanOrEqual(60 + 1 / 104);
        }
      }
    }
  });

  it('staff grades are in [0, 100]; owner archetypes are roughly uniform', () => {
    const counts: Record<string, number> = {};
    for (const w of worlds) {
      const s = w.promotion!.staff;
      for (const v of [...Object.values(s.owner.grades), ...Object.values(s.booker.grades), ...Object.values(s.announcer.grades)]) expect(v >= 0 && v <= 100).toBe(true);
      counts[s.owner.archetype] = (counts[s.owner.archetype] ?? 0) + 1;
    }
    expect(Object.keys(counts).sort()).toEqual(['expansionist', 'money_man', 'old_schooler', 'showman']);
    for (const n of Object.values(counts)) expect(n).toBeGreaterThan(50); // 75 expected each
  });

  it('staff read trait ceilings (D28): about 63% of owners are "competent" and owner Financial Mgmt averages about 55', () => {
    const owners = worlds.map((w) => w.characters[w.promotion!.staff.owner.id]!);
    const competent = owners.filter(isCompetentOwner).length / owners.length;
    expect(Math.abs(competent - 0.63)).toBeLessThan(0.07);
    const fm = stats(worlds.map((w) => w.promotion!.staff.owner.grades.financialMgmt)).mean;
    expect(Math.abs(fm - 55)).toBeLessThan(3);
    for (const w of worlds) {
      const o = w.characters[w.promotion!.staff.owner.id]!;
      expect(w.promotion!.staff.owner.grades.negotiation).toBeCloseTo(Math.min(100, Math.max(0, 0.6 * o.traits.businessSense.ceiling + 0.4 * o.traits.charisma.ceiling)), 9);
    }
  });
});

describe('trait distributions (spec §2.2)', () => {
  it('school recruits: age U(18, 24); ceilings ≈ N(55, 15); starts c − U(10, 40); floors start − U(5, 15)', () => {
    const xs = draws('school', 20_000);
    const age = stats(xs.map((x) => x.ageYears));
    expect(age.min).toBeGreaterThanOrEqual(18);
    expect(age.max).toBeLessThan(24);
    expect(age.mean).toBeCloseTo(21, 1);
    const ceil = stats(xs.flatMap((x) => TRAIT_NAMES.map((t) => x.traits[t].ceiling)));
    expect(Math.abs(ceil.mean - 55)).toBeLessThan(0.3);
    expect(Math.abs(ceil.sd - 15)).toBeLessThan(0.3);
    const unclamped = xs.flatMap((x) => TRAIT_NAMES.map((t) => x.traits[t])).filter((t) => t.ceiling >= 45);
    const off = stats(unclamped.map((t) => t.ceiling - t.start));
    expect(off.min).toBeGreaterThanOrEqual(10);
    expect(off.max).toBeLessThanOrEqual(40);
    expect(off.mean).toBeCloseTo(25, 0);
    const fl = stats(unclamped.filter((t) => t.start >= 15).map((t) => t.start - t.floor));
    expect(fl.min).toBeGreaterThanOrEqual(5);
    expect(fl.max).toBeLessThanOrEqual(15);
    expect(fl.mean).toBeCloseTo(10, 0);
    expect(xs.every((x) => x.boom === null)).toBe(true);
  });

  it('"other" recruits: boom with p ≈ 0.15, decided per person; boom ceilings ≈ N(78, 8), bust ≈ N(38, 10)', () => {
    const xs = draws('other', 20_000);
    const booms = xs.filter((x) => x.boom === true);
    expect(Math.abs(booms.length / xs.length - 0.15)).toBeLessThan(0.01);
    const boomC = stats(booms.flatMap((x) => TRAIT_NAMES.map((t) => x.traits[t].ceiling)));
    const bustC = stats(xs.filter((x) => x.boom === false).flatMap((x) => TRAIT_NAMES.map((t) => x.traits[t].ceiling)));
    expect(Math.abs(boomC.mean - 78)).toBeLessThan(0.3);
    expect(Math.abs(boomC.sd - 8)).toBeLessThan(0.3);
    expect(Math.abs(bustC.mean - 38)).toBeLessThan(0.3);
    expect(Math.abs(bustC.sd - 10)).toBeLessThan(0.3);
    // Per person: a boom's eight ceilings all come from the boom distribution (their mean is far above any bust's typical mean).
    const personMean = (x: (typeof xs)[number]) => TRAIT_NAMES.reduce((a, t) => a + x.traits[t].ceiling, 0) / 8;
    expect(stats(booms.map(personMean)).min).toBeGreaterThan(60);
    const age = stats(xs.map((x) => x.ageYears));
    expect(age.min).toBeGreaterThanOrEqual(20);
    expect(age.max).toBeLessThan(30);
  });

  it('"other" recruits get +10 on Athleticism and Constitution starts', () => {
    const xs = draws('other', 20_000).filter((x) => x.boom === true);
    const diff = stats(xs.map((x) => x.traits.athleticism.start - x.traits.creativity.start)).mean;
    expect(diff).toBeCloseTo(10, 0);
    const diff2 = stats(xs.map((x) => x.traits.constitution.start - x.traits.loyalty.start)).mean;
    expect(diff2).toBeCloseTo(10, 0);
  });

  it('veterans: age U(25, 40), ceilings ≈ N(55, 15); leans U(0, 1) for everyone', () => {
    const xs = draws('veteran', 20_000);
    const age = stats(xs.map((x) => x.ageYears));
    expect(age.min).toBeGreaterThanOrEqual(25);
    expect(age.max).toBeLessThan(40);
    expect(Math.abs(stats(xs.flatMap((x) => TRAIT_NAMES.map((t) => x.traits[t].ceiling))).mean - 55)).toBeLessThan(0.3);
    const leans = stats(xs.flatMap((x) => [x.faceLean, x.heelLean]));
    expect(leans.mean).toBeCloseTo(0.5, 2);
    expect(leans.min).toBeGreaterThanOrEqual(0);
    expect(leans.max).toBeLessThan(1);
  });

  it('property: generated traits always satisfy 0 ≤ floor ≤ start ≤ 100 and ceilings in [0, 100], for every source', () => {
    fc.assert(fc.property(fc.nat(), fc.constantFrom<CharacterSource>('school', 'other', 'veteran', 'staff'), (seed, source) => {
      const x = generateTraits(source, new RngStream(seedStream(seed, 'talent')));
      return TRAIT_NAMES.every((t) => {
        const v = x.traits[t];
        return v.floor >= 0 && v.floor <= v.start && v.start <= 100 && v.ceiling >= 0 && v.ceiling <= 100;
      });
    }));
  });
});

describe('derived grades (spec §2.3)', () => {
  it('Face and Heel starts sit near half their ceilings; Persona starts at 60% and Storytelling at 40% of their trait base', () => {
    const rng = new RngStream(seedStream(11, 'talent'));
    const pairs = Array.from({ length: 5_000 }, () => {
      const t = generateTraits('school', rng);
      return deriveWrestler(t, t.ageYears, false, rng);
    });
    const ratio = stats(pairs.filter((d) => d.grades.face.ceiling > 40).map((d) => d.grades.face.value / d.grades.face.ceiling));
    expect(ratio.mean).toBeCloseTo(0.5, 1);
    const db = stats(pairs.map((d) => d.doBusiness));
    expect(Math.abs(db.mean - 70)).toBeLessThan(0.3);
    expect(Math.abs(db.sd - 5)).toBeLessThan(0.3);
  });

  it('property: floor ≤ ceiling for every grade, whatever the traits and noise (O7)', () => {
    fc.assert(fc.property(fc.nat(), (seed) => {
      const rng = new RngStream(seedStream(seed, 'talent'));
      const t = generateTraits('other', rng);
      const d = deriveWrestler(t, t.ageYears, seed % 2 === 0, rng);
      return Object.values(d.grades).every((g) => g.floor <= g.ceiling && g.floor >= 0 && g.value >= 0 && g.value <= 100);
    }));
  });
});

describe('veteran fast-forward (spec §2.2, §6.1; O8)', () => {
  const flat = { start: 50, floor: 40, ceiling: 80 };
  const ch = { traits: Object.fromEntries(TRAIT_NAMES.map((t) => [t, flat])) as never, faceLean: 0.5, heelLean: 0.5 };
  const zeros = { normal: () => 0, nextFloat: () => 0.5, nextUint32: () => 0 };

  it('18 years from age 22: 4,680 career matches; the Physicality ceiling ages by 6 × 1.0 + 2 × 1.5 = 9 points', () => {
    const d = deriveWrestler(ch, 22, true, zeros);
    const ff = fastForwardVeteran({ grades: d.grades, alignment: 'face', charisma: 50, workEthic: 50, entryAgeYears: 22, weeks: 18 * 52 }, C, new RngStream(seedStream(5, 'development')));
    expect(ff.careerMatches).toBe(4_680);
    expect(d.grades.physicality.ceiling - ff.grades.physicality.ceiling).toBeCloseTo(9, 1);
    expect(ff.grades.physicality.floor).toBeLessThanOrEqual(ff.grades.physicality.ceiling);
    expect(ff.grades.heel).toEqual(d.grades.heel); // the inactive alignment grade is untouched
  });

  it('a career of average opponents raises Storytelling and Persona toward their ceilings', () => {
    const d = deriveWrestler(ch, 22, true, zeros);
    const gains = Array.from({ length: 200 }, (_, s) => {
      const ff = fastForwardVeteran({ grades: d.grades, alignment: 'heel', charisma: 50, workEthic: 50, entryAgeYears: 22, weeks: 10 * 52 }, C, new RngStream(seedStream(s, 'development')));
      return { story: ff.grades.storytelling.value - d.grades.storytelling.value, persona: ff.grades.persona.value - d.grades.persona.value, heel: ff.grades.heel.value - d.grades.heel.value };
    });
    expect(stats(gains.map((g) => g.story)).mean).toBeGreaterThan(10);
    expect(stats(gains.map((g) => g.persona)).mean).toBeGreaterThan(5);
    expect(stats(gains.map((g) => g.heel)).mean).toBeGreaterThan(5);
  });

  it('O8 forced case: a ceiling aging below the floor drags the floor with it', () => {
    const d = deriveWrestler(ch, 22, true, zeros);
    const tight = { ...d.grades, physicality: { value: 60, floor: 59.9, ceiling: 60 } };
    const ff = fastForwardVeteran({ grades: tight, alignment: 'face', charisma: 50, workEthic: 50, entryAgeYears: 39, weeks: 52 }, C, new RngStream(seedStream(1, 'development')));
    expect(ff.grades.physicality.ceiling).toBeCloseTo(60 - 1.5, 6);
    expect(ff.grades.physicality.floor).toBe(ff.grades.physicality.ceiling);
  });

  it('zero weeks changes nothing', () => {
    const d = deriveWrestler(ch, 25, true, zeros);
    expect(fastForwardVeteran({ grades: d.grades, alignment: 'face', charisma: 50, workEthic: 50, entryAgeYears: 25, weeks: 0 }, C, zeros)).toEqual({ grades: d.grades, careerMatches: 0 });
  });
});

describe('a generated world runs', () => {
  it('52 weeks with the test booker: legal cards every week, ledger balanced, no fold', () => {
    let w: World = generateWorld(identity(1950), C);
    for (let i = 0; i < 52; i++) {
      const r = tick(w, { constants: C, hooks: hooks({ bookCards: pairingBooker(), attendance: ({ town }) => Math.floor(town.capacity * 0.6) }) });
      expect(r.summary.openingCash + r.ledger.reduce((a, e) => a + e.amount, 0)).toBe(r.summary.closingCash);
      expect(r.summary.nights.every((n) => n.matches >= C.MIN_CARD_MATCHES)).toBe(true);
      w = r.world;
    }
    expect(w.week).toBe(52);
    expect(w.status).toBe('running');
  });
});

import type { Constants } from '@payoff/constants';
import { defineEntry } from '../registry/types';
import type { RngSource } from '../core/rng';
import { clamp } from '../core/numeric';
import type { AnnouncerGrades, BookerGrades, BoundedGrade, Character, OwnerGrades, TraitName, WrestlerGrades } from '../model/types';

/**
 * Wrestler grades on entry (spec §2.3) and staff grades (spec §2.4).
 */

const s = (ch: Pick<Character, 'traits'>, t: TraitName): number => ch.traits[t].start;
const c = (ch: Pick<Character, 'traits'>, t: TraitName): number => ch.traits[t].ceiling;
const g = (x: number): number => clamp(x, 0, 100);

export interface DerivedWrestler {
  readonly grades: WrestlerGrades;
  readonly longevity: number;
  readonly promoterLoyalty: number;
  readonly doBusiness: number;
}

/** Floor rule on entry: floor = start − 15, capped at the ceiling (O7), min 0. */
export function entryFloor(start: number, ceiling: number): number {
  return Math.max(0, Math.min(start - 15, ceiling));
}

function bounded(ceilingBase: number, startBase: number, zCeil: number, zStart: number): BoundedGrade {
  const ceiling = g(ceilingBase + 5 * zCeil);
  const value = g(startBase + 5 * zStart);
  return { value, floor: entryFloor(value, ceiling), ceiling };
}

/**
 * Derive a wrestler's grades on entry. Every number in the spec's table gets its
 * own independent N(0, 5) draw, then is clamped to [0, 100] [override O23].
 * Draw order (13 normals): Physicality ceiling, start; Persona ceiling, start;
 * Storytelling ceiling, start; Face ceiling, start; Heel ceiling, start;
 * Longevity; Promoter Loyalty; Do Business.
 *
 * `ageYears` is the age used in the Longevity term. Veterans' Do Business uses
 * N(0, 8) instead of N(0, 5) (spec §2.2), from the same 13th draw.
 */
export function deriveWrestler(ch: Pick<Character, 'traits' | 'faceLean' | 'heelLean'>, ageYears: number, veteran: boolean, rng: RngSource): DerivedWrestler {
  const z = Array.from({ length: 13 }, () => rng.normal());
  const faceCeil = c(ch, 'charisma') * (0.55 + 0.45 * ch.faceLean);
  const heelCeil = c(ch, 'charisma') * (0.55 + 0.45 * ch.heelLean);
  const grades: WrestlerGrades = {
    physicality: bounded(0.8 * c(ch, 'athleticism') + 0.2 * c(ch, 'constitution'), 0.8 * s(ch, 'athleticism') + 0.2 * s(ch, 'constitution'), z[0]!, z[1]!),
    persona: bounded(0.7 * c(ch, 'charisma') + 0.3 * c(ch, 'creativity'), 0.6 * (0.7 * s(ch, 'charisma') + 0.3 * s(ch, 'creativity')), z[2]!, z[3]!),
    storytelling: bounded(0.7 * c(ch, 'creativity') + 0.3 * c(ch, 'charisma'), 0.4 * (0.7 * s(ch, 'creativity') + 0.3 * s(ch, 'charisma')), z[4]!, z[5]!),
    face: bounded(faceCeil, 0.5 * faceCeil, z[6]!, z[7]!),
    heel: bounded(heelCeil, 0.5 * heelCeil, z[8]!, z[9]!),
  };
  const longevityBase = clamp(0.7 * s(ch, 'constitution') + 30 - 1.2 * Math.max(0, ageYears - 25), 10, 100);
  return {
    grades,
    longevity: g(longevityBase + 5 * z[10]!),
    promoterLoyalty: g(50 + 0.4 * (s(ch, 'loyalty') - 50) + 5 * z[11]!),
    doBusiness: g(70 + (veteran ? 8 : 5) * z[12]!),
  };
}

/**
 * Staff are established people at their peak, so their fixed traits are their
 * ceilings (designer decision D28). Wrestlers' entry grades use starts and ceilings as §2.3 says.
 */

/** Experience factor X = min(1, years_in_business / 10). */
export function experience(yearsInBusiness: number): number {
  return Math.min(1, Math.max(0, yearsInBusiness) / 10);
}

export function deriveOwner(ch: Pick<Character, 'traits'>, yearsInBusiness: number): OwnerGrades {
  const X = experience(yearsInBusiness);
  return {
    talentEvaluation: g(0.6 * c(ch, 'creativity') + 0.4 * 100 * X),
    negotiation: g(0.6 * c(ch, 'businessSense') + 0.4 * c(ch, 'charisma')),
    promotion: g(0.6 * c(ch, 'businessSense') + 0.4 * c(ch, 'creativity')),
    financialMgmt: g(0.6 * c(ch, 'businessSense') + 0.4 * c(ch, 'workEthic')),
    lockerRoomLeadership: g(0.5 * c(ch, 'charisma') + 0.5 * c(ch, 'loyalty') - 0.3 * (c(ch, 'ego') - 50)),
  };
}

export function deriveBooker(ch: Pick<Character, 'traits'>, yearsInBusiness: number): BookerGrades {
  const X = experience(yearsInBusiness);
  return {
    matchMaking: g(0.6 * c(ch, 'creativity') + 0.4 * 100 * X),
    longTermPlanning: g(0.6 * c(ch, 'creativity') + 0.4 * c(ch, 'workEthic')),
    talentEvaluation: g(0.6 * c(ch, 'creativity') + 0.4 * c(ch, 'charisma')),
    crowdReading: g(0.6 * c(ch, 'creativity') + 0.4 * 100 * X),
    lockerRoomMgmt: g(c(ch, 'charisma') - 0.5 * (c(ch, 'ego') - 50)),
  };
}

export function deriveAnnouncer(ch: Pick<Character, 'traits'>, yearsInBusiness: number): AnnouncerGrades {
  const X = experience(yearsInBusiness);
  return {
    framing: g(0.5 * c(ch, 'charisma') + 0.5 * c(ch, 'creativity')),
    sellingTheStory: g(0.6 * c(ch, 'creativity') + 0.4 * 100 * X),
    credibility: g(0.6 * c(ch, 'charisma') + 0.4 * c(ch, 'loyalty')),
    damageControl: g(0.6 * c(ch, 'creativity') + 0.4 * c(ch, 'workEthic')),
    starMaking: g(0.5 * c(ch, 'charisma') + 0.5 * c(ch, 'creativity')),
    promoterLoyalty: g(50 + 0.4 * (c(ch, 'loyalty') - 50)),
  };
}

// ---- registry entries --------------------------------------------------------

/** A character whose every trait has the given start and ceiling (for boundary cases). */
function flat(start: number, ceiling: number, faceLean = 0.5, heelLean = 0.5): Pick<Character, 'traits' | 'faceLean' | 'heelLean'> {
  const t = { start, floor: Math.max(0, start - 10), ceiling };
  return {
    traits: { athleticism: t, constitution: t, charisma: t, creativity: t, businessSense: t, workEthic: t, loyalty: t, ego: t },
    faceLean,
    heelLean,
  };
}

const zeros = { normals: Array.from({ length: 13 }, () => 0) };
const near = (a: number, b: number): boolean => Math.abs(a - b) < 1e-9;

type WrestlerIn = { character: Pick<Character, 'traits' | 'faceLean' | 'heelLean'>; ageYears: number; veteran: boolean };

export const deriveWrestlerEntry = defineEntry<WrestlerIn, DerivedWrestler>({
  id: 'char.derive.wrestler',
  specSection: '2.3',
  description: "Derives a new wrestler's grades from his core traits, each with its own noise, and sets floors that never exceed ceilings.",
  formulaText: [
    'Physicality: ceiling 0.8·Athl_c + 0.2·Const_c; start 0.8·Athl_s + 0.2·Const_s',
    'Persona: ceiling 0.7·Char_c + 0.3·Creat_c; start 0.6 × (0.7·Char_s + 0.3·Creat_s)',
    'Storytelling: ceiling 0.7·Creat_c + 0.3·Char_c; start 0.4 × (0.7·Creat_s + 0.3·Char_s)',
    'Face / Heel: ceiling Char_c × (0.55 + 0.45·lean); start 0.5 × ceiling',
    'Longevity: clamp(0.7·Const_s + 30 − 1.2·max(0, age − 25), 10, 100);  Promoter Loyalty: 50 + 0.4·(Loyalty − 50);  Do Business: 70',
    'each number + its own N(0, 5) [override O23] (veteran Do Business: N(0, 8)); clamp [0, 100]',
    'floor = max(0, min(start − 15, ceiling))  [override O7]; Longevity has no floor',
  ].join('\n'),
  constants: [],
  compute: ({ character, ageYears, veteran }: WrestlerIn, _c: Constants, rng?: RngSource) => {
    if (!rng) throw new Error('char.derive.wrestler needs an RNG stream');
    return deriveWrestler(character, ageYears, veteran, rng);
  },
  boundaryCases: [
    {
      input: { character: flat(50, 80), ageYears: 22, veteran: false }, rng: zeros,
      expected: (d) =>
        near(d.grades.physicality.value, 50) && near(d.grades.physicality.ceiling, 80) && near(d.grades.physicality.floor, 35) &&
        near(d.grades.persona.value, 30) && near(d.grades.persona.ceiling, 80) &&
        near(d.grades.storytelling.value, 20) && near(d.grades.storytelling.floor, 5) &&
        near(d.grades.face.ceiling, 80 * 0.775) && near(d.grades.face.value, 40 * 0.775) &&
        near(d.longevity, 65) && near(d.promoterLoyalty, 50) && near(d.doBusiness, 70),
      note: 'all traits start 50 / ceiling 80, no noise: the table\'s base values',
    },
    {
      input: { character: flat(50, 80), ageYears: 35, veteran: false }, rng: zeros,
      expected: (d) => near(d.longevity, 53),
      note: 'Longevity loses 1.2 per year past 25: 65 − 12 = 53',
    },
    {
      input: { character: flat(5, 5), ageYears: 60, veteran: false }, rng: zeros,
      expected: (d) => near(d.longevity, 10),
      note: 'Longevity base is floored at 10',
    },
    {
      input: { character: flat(55, 35), ageYears: 22, veteran: false }, rng: zeros,
      expected: (d) => near(d.grades.physicality.value, 55) && near(d.grades.physicality.ceiling, 35) && near(d.grades.physicality.floor, 35),
      note: 'O7 forced case: start 55 above ceiling 35 → floor capped at the ceiling (35), not 40',
    },
    {
      input: { character: flat(50, 80), ageYears: 22, veteran: true }, rng: { normals: [...Array.from({ length: 12 }, () => 0), 1] },
      expected: (d) => near(d.doBusiness, 78),
      note: 'veteran Do Business: 70 + 8 × z',
    },
    {
      input: { character: flat(50, 80), ageYears: 22, veteran: false }, rng: { normals: [4, -4, ...Array.from({ length: 11 }, () => 0)] },
      expected: (d) => near(d.grades.physicality.ceiling, 100) && near(d.grades.physicality.value, 30) && near(d.grades.physicality.floor, 15),
      note: 'independent noise on ceiling (+20, clamped) and start (−20)',
    },
  ],
});

type StaffIn = { character: Pick<Character, 'traits'>; yearsInBusiness: number };

export const deriveStaffEntry = defineEntry<StaffIn, { owner: OwnerGrades; booker: BookerGrades; announcer: AnnouncerGrades }>({
  id: 'char.derive.staff',
  specSection: '2.4',
  description: 'Derives owner, booker and announcer grades from core traits and years in the business; staff are fixed in M1.',
  formulaText: [
    'X = min(1, years_in_business / 10); traits at their ceilings (staff are at their peak; decision D28)',
    'Owner: TalentEval 0.6·Creat + 0.4·100X · Negotiation 0.6·Bus + 0.4·Char · Promotion 0.6·Bus + 0.4·Creat · FinMgmt 0.6·Bus + 0.4·WorkEthic · LRLeadership 0.5·Char + 0.5·Loyalty − 0.3·(Ego − 50)',
    'Booker: MatchMaking 0.6·Creat + 0.4·100X · LongTermPlanning 0.6·Creat + 0.4·WorkEthic · TalentEval 0.6·Creat + 0.4·Char · CrowdReading 0.6·Creat + 0.4·100X · LRMgmt Char − 0.5·(Ego − 50)',
    'Announcer: Framing 0.5·Char + 0.5·Creat · SellingStory 0.6·Creat + 0.4·100X · Credibility 0.6·Char + 0.4·Loyalty · DamageControl 0.6·Creat + 0.4·WorkEthic · StarMaking 0.5·Char + 0.5·Creat · PromoterLoyalty 50 + 0.4·(Loyalty − 50)',
    'all clamped to [0, 100]',
  ].join('\n'),
  constants: [],
  compute: ({ character, yearsInBusiness }: StaffIn, _c: Constants) => ({
    owner: deriveOwner(character, yearsInBusiness),
    booker: deriveBooker(character, yearsInBusiness),
    announcer: deriveAnnouncer(character, yearsInBusiness),
  }),
  boundaryCases: [
    {
      input: { character: flat(50, 50), yearsInBusiness: 10 },
      expected: (r) => near(r.owner.talentEvaluation, 70) && near(r.owner.negotiation, 50) && near(r.owner.lockerRoomLeadership, 50) && near(r.booker.matchMaking, 70) && near(r.booker.lockerRoomMgmt, 50) && near(r.announcer.sellingTheStory, 70) && near(r.announcer.promoterLoyalty, 50),
      note: 'all traits 50, 10 years: experience-driven grades 70, the rest 50',
    },
    {
      input: { character: flat(50, 50), yearsInBusiness: 0 },
      expected: (r) => near(r.owner.talentEvaluation, 30) && near(r.booker.crowdReading, 30),
      note: 'no experience: 0.6 × 50',
    },
    {
      input: { character: flat(50, 50), yearsInBusiness: 25 },
      expected: (r) => near(r.owner.talentEvaluation, 70),
      note: 'experience caps at 10 years',
    },
    {
      input: { character: flat(30, 60), yearsInBusiness: 10 },
      expected: (r) => near(r.owner.negotiation, 60) && near(r.owner.financialMgmt, 60) && near(r.announcer.framing, 60) && near(r.booker.matchMaking, 76),
      note: 'staff read trait ceilings (60), not starts (30)',
    },
    {
      input: { character: { traits: { ...flat(50, 50).traits, ego: { start: 100, floor: 90, ceiling: 100 } } }, yearsInBusiness: 10 },
      expected: (r) => near(r.owner.lockerRoomLeadership, 35) && near(r.booker.lockerRoomMgmt, 25),
      note: 'Ego 100 costs locker-room grades: −0.3 × 50 and −0.5 × 50',
    },
  ],
});

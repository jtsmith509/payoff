import type { Constants } from '@payoff/constants';
import { defineEntry } from '../registry/types';
import type { RngSource } from '../core/rng';
import { clamp } from '../core/numeric';
import { TRAIT_NAMES, type Character, type CharacterSource, type TraitName, type TraitTriple } from '../model/types';

/**
 * Character generation by source (spec §2.2).
 *
 * | Source   | Age       | Trait ceiling c                                       |
 * |----------|-----------|-------------------------------------------------------|
 * | school   | U(18, 24) | N(55, 15)                                             |
 * | other    | U(20, 30) | per person: boom (p = 0.15) N(78, 8), else bust N(38, 10) |
 * | veteran  | U(25, 40) | N(55, 15)                                             |
 * | staff    | U(35, 60) | N(55, 15)   [override O26]                             |
 *
 * Each trait: c clamped to [0, 100]; start = max(5, c − U(10, 40)); "other"
 * recruits +10 to Athleticism and Constitution starts (before the floor draw);
 * floor = max(0, start − U(5, 15)); all clamped to [0, 100]. Leans f, h ~ U(0, 1).
 *
 * Draw order is fixed (age, boom, then each trait's ceiling, start and floor in
 * trait order, then both leans) so a stream's position never depends on values.
 */
export const BOOM_P = 0.15;

const AGE_RANGE: Readonly<Record<CharacterSource, readonly [number, number]>> = {
  school: [18, 24],
  other: [20, 30],
  veteran: [25, 40],
  staff: [35, 60],
};

export function uniform(rng: RngSource, a: number, b: number): number {
  return a + (b - a) * rng.nextFloat();
}

export interface GeneratedTraits {
  readonly ageYears: number;
  readonly boom: boolean | null;
  readonly traits: Record<TraitName, TraitTriple>;
  readonly faceLean: number;
  readonly heelLean: number;
}

/** How "other" recruits boom [override O101]: the chance, and the mean ceiling of a boom. */
export interface BoomRule { readonly p: number; readonly mean: number }
export const DEFAULT_BOOM: BoomRule = { p: BOOM_P, mean: 78 };

export function generateTraits(source: CharacterSource, rng: RngSource, boomRule: BoomRule = DEFAULT_BOOM): GeneratedTraits {
  const [a0, a1] = AGE_RANGE[source];
  const ageYears = uniform(rng, a0, a1);
  const boomDraw = rng.nextFloat(); // drawn for every source so draw counts never depend on the source's values
  const boom = source === 'other' ? boomDraw < boomRule.p : null;
  const [mu, sd] = source === 'other' ? (boom ? [boomRule.mean, 8] : [38, 10]) : [55, 15];
  const traits = {} as Record<TraitName, TraitTriple>;
  for (const t of TRAIT_NAMES) {
    const ceiling = clamp(mu + sd * rng.normal(), 0, 100);
    let start = Math.max(5, ceiling - uniform(rng, 10, 40));
    if (source === 'other' && (t === 'athleticism' || t === 'constitution')) start += 10;
    start = clamp(start, 0, 100);
    const floor = clamp(start - uniform(rng, 5, 15), 0, 100);
    traits[t] = { start, floor, ceiling };
  }
  return { ageYears, boom, traits, faceLean: rng.nextFloat(), heelLean: rng.nextFloat() };
}

export function generateCharacter(input: { id: string; name: string; source: CharacterSource; week: number }, rng: RngSource, boomRule: BoomRule = DEFAULT_BOOM): Character {
  const g = generateTraits(input.source, rng, boomRule);
  return {
    id: input.id,
    name: input.name,
    birthWeek: input.week - Math.round(g.ageYears * 52),
    source: input.source,
    boom: g.boom,
    traits: g.traits,
    faceLean: g.faceLean,
    heelLean: g.heelLean,
  };
}

/** A character's stable ID from the world's sequence number: C0001, C0002, … */
export function characterId(seq: number): string {
  return `C${String(seq).padStart(4, '0')}`;
}

export function ageAt(ch: Pick<Character, 'birthWeek'>, week: number): number {
  return (week - ch.birthWeek) / 52;
}

/** Scripted draws giving every trait the same z (ceiling), start offset U and floor offset U. */
function script(age: number, boom: number, z: number, startU: number, floorU: number, leans: readonly [number, number] = [0.25, 0.75]) {
  return {
    normals: TRAIT_NAMES.map(() => z),
    floats: [age, boom, ...TRAIT_NAMES.flatMap(() => [startU, floorU]), ...leans],
  };
}

const all = (g: GeneratedTraits, f: (t: TraitTriple, name: TraitName) => boolean): boolean => TRAIT_NAMES.every((n) => f(g.traits[n], n));
const near = (a: number, b: number): boolean => Math.abs(a - b) < 1e-9;

export const generateEntry = defineEntry<{ source: CharacterSource }, GeneratedTraits>({
  id: 'char.generate',
  specSection: '2.2',
  description: 'Draws a new character\'s age, core-trait ceilings, starts and floors, and alignment leans by source; "other" recruits are boom or bust as a whole person.',
  formulaText: [
    'age: school U(18,24) · other U(20,30) · veteran U(25,40) · staff U(35,60) [override O26]',
    'ceiling c: school/veteran/staff N(55,15) · other: boom (p = OTHER_BOOM_P) N(OTHER_BOOM_MEAN, 8) for every trait, else N(38,10); clamp [0,100]  [override O101]',
    'start = max(5, c − U(10,40)); other: +10 to Athleticism and Constitution starts; floor = max(0, start − U(5,15))',
    'leans f_lean, h_lean ~ U(0,1)',
  ].join('\n'),
  constants: ['OTHER_BOOM_P', 'OTHER_BOOM_MEAN'],
  compute: ({ source }: { source: CharacterSource }, c: Constants, rng?: RngSource) => {
    if (!rng) throw new Error('char.generate needs an RNG stream');
    return generateTraits(source, rng, { p: c.OTHER_BOOM_P, mean: c.OTHER_BOOM_MEAN });
  },
  boundaryCases: [
    {
      input: { source: 'school' }, rng: script(0.5, 0.01, 0, 0.5, 0.5),
      expected: (g) => near(g.ageYears, 21) && g.boom === null && all(g, (t) => near(t.ceiling, 55) && near(t.start, 30) && near(t.floor, 20)) && g.faceLean === 0.25 && g.heelLean === 0.75,
      note: 'school, mean draws: age 21, ceiling 55, start 55 − 25 = 30, floor 30 − 10 = 20; the boom draw is ignored',
    },
    {
      input: { source: 'other' }, rng: script(0, 0.05, 0, 0.5, 0.5),
      expected: (g) => g.boom === true && near(g.ageYears, 20) && all(g, (t, n) => near(t.ceiling, 78) && near(t.start, n === 'athleticism' || n === 'constitution' ? 63 : 53) && near(t.floor, t.start - 10)),
      note: 'other, boom (0.05 < OTHER_BOOM_P 0.08, O101): every ceiling 78; Athleticism and Constitution starts +10',
    },
    {
      input: { source: 'other' }, rng: script(0.999, 0.15, 0, 0.5, 0.5),
      expected: (g) => g.boom === false && all(g, (t, n) => near(t.ceiling, 38) && near(t.start, n === 'athleticism' || n === 'constitution' ? 23 : 13)),
      note: 'other, bust (0.15 is not < 0.15): every ceiling 38',
    },
    {
      input: { source: 'school' }, rng: script(0.5, 0.5, -3, 0.5, 0.5),
      expected: (g) => all(g, (t) => near(t.ceiling, 10) && near(t.start, 5) && near(t.floor, 0)),
      note: 'low ceiling: start floored at 5, floor at 0',
    },
    {
      input: { source: 'veteran' }, rng: script(0.999, 0.5, 4, 0, 0),
      expected: (g) => Math.abs(g.ageYears - 39.985) < 1e-9 && all(g, (t) => near(t.ceiling, 100) && near(t.start, 90) && near(t.floor, 85)),
      note: 'veteran near age 40; ceiling 55 + 4×15 clamps to 100; minimum offsets (10, 5)',
    },
  ],
});

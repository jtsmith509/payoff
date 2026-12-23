import { RngStream, seedKeyedStream } from '../core/rng';
import { divisionOf, type Character, type Division } from '../model/types';
import type { DraftPool } from './draft';
import { billedWeight, sizeLabel } from './profile';
import { isMaskedRingName } from './ring';

export type FaceBuild = 'light' | 'heavy' | 'giant' | 'lean' | 'strong';
export interface FaceRow {
  readonly key: string;
  readonly division: Division;
  readonly build: FaceBuild;
  readonly age: 'u30' | '30s' | '37p' | 'any';
  readonly masked: boolean;
}
export type FacePerson = { readonly character: Character; readonly ringName: string };
export type Worn = ReadonlyMap<string, 'around' | 'finished'>;

export const WOMEN_LEAN_BELOW_LB = 140;
export function buildOf(seed: number, ch: Character): FaceBuild {
  const lb = billedWeight(seed, ch, false);
  if (ch.division === 'women') return lb < WOMEN_LEAN_BELOW_LB ? 'lean' : 'strong';
  const size = sizeLabel(lb);
  return size === 'Giant' ? 'giant' : size === 'Heavyweight' ? 'heavy' : 'light';
}

// Portrait manifest order is part of the draft. The engine carries only the matching fields.
export const FACES: readonly FaceRow[] = [
  { key: 'w-strong-u30-01', division: 'women', build: 'strong', age: 'u30', masked: false },
  { key: 'm-heavy-u30-01', division: 'men', build: 'heavy', age: 'u30', masked: false },
  { key: 'm-heavy-u30-02', division: 'men', build: 'heavy', age: 'u30', masked: false },
  { key: 'm-heavy-u30-03', division: 'men', build: 'heavy', age: 'u30', masked: false },
  { key: 'm-heavy-u30-04', division: 'men', build: 'heavy', age: 'u30', masked: false },
  { key: 'm-heavy-u30-05', division: 'men', build: 'heavy', age: 'u30', masked: false },
  { key: 'm-heavy-u30-06', division: 'men', build: 'heavy', age: 'u30', masked: false },
  { key: 'm-heavy-u30-07', division: 'men', build: 'heavy', age: 'u30', masked: false },
  { key: 'm-heavy-u30-08', division: 'men', build: 'heavy', age: 'u30', masked: false },
  { key: 'm-heavy-u30-09', division: 'men', build: 'heavy', age: 'u30', masked: false },
  { key: 'm-heavy-u30-10', division: 'men', build: 'heavy', age: 'u30', masked: false },
  { key: 'm-heavy-u30-11', division: 'men', build: 'heavy', age: 'u30', masked: false },
  { key: 'm-heavy-u30-12', division: 'men', build: 'heavy', age: 'u30', masked: false },
  { key: 'm-heavy-30s-01', division: 'men', build: 'heavy', age: '30s', masked: false },
  { key: 'm-heavy-30s-02', division: 'men', build: 'heavy', age: '30s', masked: false },
  { key: 'm-heavy-30s-03', division: 'men', build: 'heavy', age: '30s', masked: false },
  { key: 'm-heavy-30s-04', division: 'men', build: 'heavy', age: '30s', masked: false },
  { key: 'm-heavy-30s-05', division: 'men', build: 'heavy', age: '30s', masked: false },
  { key: 'm-heavy-30s-06', division: 'men', build: 'heavy', age: '30s', masked: false },
  { key: 'm-heavy-30s-07', division: 'men', build: 'heavy', age: '30s', masked: false },
  { key: 'm-heavy-30s-08', division: 'men', build: 'heavy', age: '30s', masked: false },
  { key: 'm-heavy-30s-09', division: 'men', build: 'heavy', age: '30s', masked: false },
  { key: 'm-heavy-30s-10', division: 'men', build: 'heavy', age: '30s', masked: false },
  { key: 'm-heavy-30s-11', division: 'men', build: 'heavy', age: '30s', masked: false },
  { key: 'm-heavy-30s-12', division: 'men', build: 'heavy', age: '30s', masked: false },
  { key: 'm-heavy-37p-01', division: 'men', build: 'heavy', age: '37p', masked: false },
  { key: 'm-heavy-37p-02', division: 'men', build: 'heavy', age: '37p', masked: false },
  { key: 'm-heavy-37p-03', division: 'men', build: 'heavy', age: '37p', masked: false },
  { key: 'm-heavy-37p-04', division: 'men', build: 'heavy', age: '37p', masked: false },
  { key: 'm-heavy-37p-05', division: 'men', build: 'heavy', age: '37p', masked: false },
  { key: 'm-heavy-37p-06', division: 'men', build: 'heavy', age: '37p', masked: false },
  { key: 'm-heavy-37p-07', division: 'men', build: 'heavy', age: '37p', masked: false },
  { key: 'm-heavy-37p-08', division: 'men', build: 'heavy', age: '37p', masked: false },
  { key: 'm-heavy-any-mask-01', division: 'men', build: 'heavy', age: 'any', masked: true },
  { key: 'm-heavy-any-mask-02', division: 'men', build: 'heavy', age: 'any', masked: true },
  { key: 'm-heavy-any-mask-03', division: 'men', build: 'heavy', age: 'any', masked: true },
  { key: 'm-heavy-any-mask-04', division: 'men', build: 'heavy', age: 'any', masked: true },
  { key: 'm-giant-any-01', division: 'men', build: 'giant', age: 'any', masked: false },
  { key: 'm-giant-any-02', division: 'men', build: 'giant', age: 'any', masked: false },
  { key: 'm-giant-any-03', division: 'men', build: 'giant', age: 'any', masked: false },
  { key: 'm-giant-any-04', division: 'men', build: 'giant', age: 'any', masked: false },
  { key: 'm-giant-any-mask-01', division: 'men', build: 'giant', age: 'any', masked: true },
  { key: 'm-giant-any-mask-02', division: 'men', build: 'giant', age: 'any', masked: true },
  { key: 'm-light-u30-01', division: 'men', build: 'light', age: 'u30', masked: false },
  { key: 'm-light-u30-02', division: 'men', build: 'light', age: 'u30', masked: false },
  { key: 'm-light-u30-03', division: 'men', build: 'light', age: 'u30', masked: false },
  { key: 'm-light-u30-04', division: 'men', build: 'light', age: 'u30', masked: false },
  { key: 'm-light-u30-05', division: 'men', build: 'light', age: 'u30', masked: false },
  { key: 'm-light-u30-06', division: 'men', build: 'light', age: 'u30', masked: false },
  { key: 'm-light-u30-07', division: 'men', build: 'light', age: 'u30', masked: false },
  { key: 'm-light-u30-08', division: 'men', build: 'light', age: 'u30', masked: false },
  { key: 'm-light-30s-01', division: 'men', build: 'light', age: '30s', masked: false },
  { key: 'm-light-30s-02', division: 'men', build: 'light', age: '30s', masked: false },
  { key: 'm-light-30s-03', division: 'men', build: 'light', age: '30s', masked: false },
  { key: 'm-light-30s-04', division: 'men', build: 'light', age: '30s', masked: false },
  { key: 'm-light-30s-05', division: 'men', build: 'light', age: '30s', masked: false },
  { key: 'm-light-30s-06', division: 'men', build: 'light', age: '30s', masked: false },
  { key: 'm-light-30s-07', division: 'men', build: 'light', age: '30s', masked: false },
  { key: 'm-light-30s-08', division: 'men', build: 'light', age: '30s', masked: false },
  { key: 'm-light-37p-01', division: 'men', build: 'light', age: '37p', masked: false },
  { key: 'm-light-37p-02', division: 'men', build: 'light', age: '37p', masked: false },
  { key: 'm-light-37p-03', division: 'men', build: 'light', age: '37p', masked: false },
  { key: 'm-light-37p-04', division: 'men', build: 'light', age: '37p', masked: false },
  { key: 'm-light-37p-05', division: 'men', build: 'light', age: '37p', masked: false },
  { key: 'm-light-37p-06', division: 'men', build: 'light', age: '37p', masked: false },
  { key: 'm-light-any-mask-01', division: 'men', build: 'light', age: 'any', masked: true },
  { key: 'm-light-any-mask-02', division: 'men', build: 'light', age: 'any', masked: true },
  { key: 'm-light-any-mask-03', division: 'men', build: 'light', age: 'any', masked: true },
  { key: 'm-light-any-mask-04', division: 'men', build: 'light', age: 'any', masked: true },
  { key: 'w-lean-u30-01', division: 'women', build: 'lean', age: 'u30', masked: false },
  { key: 'w-lean-u30-02', division: 'women', build: 'lean', age: 'u30', masked: false },
  { key: 'w-lean-30s-01', division: 'women', build: 'lean', age: '30s', masked: false },
  { key: 'w-lean-30s-02', division: 'women', build: 'lean', age: '30s', masked: false },
  { key: 'w-strong-u30-02', division: 'women', build: 'strong', age: 'u30', masked: false },
  { key: 'w-strong-30s-01', division: 'women', build: 'strong', age: '30s', masked: false },
  { key: 'w-strong-30s-02', division: 'women', build: 'strong', age: '30s', masked: false },
  { key: 'w-lean-any-mask-01', division: 'women', build: 'lean', age: 'any', masked: true },
  { key: 'w-strong-any-mask-01', division: 'women', build: 'strong', age: 'any', masked: true },
];

const band = { u30: 0, '30s': 1, '37p': 2 } as const;

/** Build, distance in age bands, then reuse. A tie uses only this person's stream. */
export function faceFor(seed: number, p: FacePerson, wearing: ReadonlySet<string>, worn: Worn, week = 0): string | null {
  const ch = p.character, division = divisionOf(ch), masked = isMaskedRingName(p.ringName);
  const build = buildOf(seed, ch), years = (week - ch.birthWeek) / 52;
  const age = years < 30 ? 0 : years < 37 || division === 'women' ? 1 : 2;
  let best = Infinity;
  const ties: string[] = [];
  for (const f of FACES) {
    if (f.division !== division || f.masked !== masked || wearing.has(f.key)) continue;
    const distance = f.age === 'any' ? 0 : Math.abs(age - band[f.age]);
    const history = worn.get(f.key);
    const score = 9 * Number(f.build !== build) + 3 * distance + (history === 'around' ? 2 : history ? 1 : 0);
    if (score < best) { best = score; ties.length = 0; }
    if (score === best) ties.push(f.key);
  }
  if (!ties.length) return null;
  const rng = new RngStream(seedKeyedStream(seed, 'market', 'face/' + ch.id));
  return ties[Math.floor(rng.nextFloat() * ties.length)]!;
}

export function draftFaces(pool: DraftPool): Readonly<Record<string, string | null>> {
  const out: Record<string, string | null> = {};
  const wearing = new Set<string>();
  for (const character of pool.characters) {
    const w = pool.wrestlers[character.id];
    if (!w) continue;
    const key = faceFor(pool.identity.seed, { character, ringName: w.ringName ?? w.name }, wearing, new Map());
    out[w.id] = key;
    if (key) wearing.add(key);
  }
  return Object.freeze(out);
}

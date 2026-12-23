import type { Constants } from '@payoff/constants';
import { BAND_EDGES } from '../core/grades';
import { RngStream, seedKeyedStream } from '../core/rng';
import { longevityWeek } from '../dev/ratings';
import { ageAt, characterId } from '../gen/character';
import { generateDraftPool, type DraftPool } from '../gen/draft';
import { drawName } from '../gen/names';
import { billedName } from '../gen/ring';
import { fastForwardVeteran } from '../gen/veteran';
import type { OutsideContact } from '../info/contacts';
import type { Character, WrestlerState } from '../model/types';
import { traitValue } from '../rel/relationships';
import { generateProspect } from './talent';

export const LIVING = {
  CAST: 56, MOST: 70, FIRST_DEAL: [3, 52], ELSEWHERE: [8, 25], AFTER_LIST: [13, 42],
  STAY: [3, 10], BACK_AFTER: 12, SWING: 90, YOUNG: 28, OLD: 37, LEAN_YOUNG: 30, LEAN_OLD: -45,
  TOP: 900, STRETCH: [8, 16], ARRIVALS: { school: 0.25, other: 0.15 }, QUARTER: 13,
} as const;

export interface OutsideWrestler {
  readonly id: string;
  readonly character: Character;
  readonly wrestler: WrestlerState;
  readonly officeId: string;
  readonly since: number;
  readonly until: number;
  readonly fading?: true;
  readonly listed?: true;
  readonly yours?: { readonly week: number; readonly how: 'released' | 'left'; readonly signed: number };
}
export type StretchCause = 'hall' | 'television_lost' | 'cuts' | 'television' | 'town' | 'hot';
export interface Stretch {
  readonly kind: 'ordinary' | 'rich' | 'thin';
  readonly from: number;
  readonly until: number;
  readonly cause?: StretchCause;
  readonly officeId?: string;
}
export interface OutsideMarket {
  readonly cast: readonly OutsideWrestler[];
  readonly stretch: Stretch;
  readonly last?: { readonly name: string; readonly officeId: string; readonly week: number };
}

const stream = (seed: number, key: string) => new RngStream(seedKeyedStream(seed, 'market', key));
const span = (rng: RngStream, [lo, hi]: readonly [number, number]) => lo + Math.floor(rng.nextFloat() * (hi - lo + 1));
const pick = <T>(rng: RngStream, xs: readonly T[]): T => xs[Math.floor(rng.nextFloat() * xs.length)]!;
const openings = new WeakMap<DraftPool, { market: OutsideMarket; nextSeq: number; key: string; constants: Constants }>();

/** Use the draft's measured weekly gain for the other two pools too. No second warm-up or shared world draws. */
export function openingCast(pool: DraftPool, contacts: readonly OutsideContact[], seq: number, c: Constants) {
  const key = JSON.stringify([seq, contacts.map(k => [k.id, k.name])]);
  const hit = openings.get(pool);
  if (hit?.key === key && hit.constants === c) return { market: hit.market, nextSeq: hit.nextSeq };
  const seed = pool.identity.seed;
  const names = new Set([...pool.characters.map(ch => ch.name), ...contacts.map(x => x.name)]);
  const billed = new Set(Object.values(pool.wrestlers).map(w => w.ringName ?? w.name));
  const cast: OutsideWrestler[] = [];
  for (let n = 0; cast.length < LIVING.CAST; n++) {
    const other = generateDraftPool({ ...pool.identity, seed: stream(seed, 'pool/' + n).nextUint32() }, c,
      { typicalWeeklyGain: pool.typicalWeeklyGain });
    for (const ch of other.characters) {
      const original = other.wrestlers[ch.id];
      if (!original || cast.length === LIVING.CAST) continue;
      const id = characterId(seq++), rng = stream(seed, 'opening/' + id);
      const name = names.has(ch.name) ? drawName(rng, names) : ch.name;
      const ringName = name === ch.name && original.ringName && !billed.has(original.ringName)
        ? original.ringName : billedName(rng, seed, name, original.alignment, billed).display;
      names.add(name);
      billed.add(ringName);
      const character = Object.freeze({ ...ch, id, name });
      const wrestler = Object.freeze({ ...original, id, name, ringName });
      cast.push(Object.freeze({ id, character, wrestler, officeId: pick(rng, contacts).id, since: 0, until: span(rng, LIVING.FIRST_DEAL) }));
    }
  }
  const stretch = Object.freeze({ kind: 'ordinary' as const, from: 1, until: 1 + span(stream(seed, 'stretch/1'), LIVING.STRETCH) });
  const market = Object.freeze({ cast: Object.freeze(cast), stretch });
  openings.set(pool, { market, nextSeq: seq, key, constants: c });
  return { market, nextSeq: seq };
}

const nights = Array.from({ length: 5 }, () => ({ minutes: 15, opponentCompetedPhases: 0 }));

/** Reckon the intervening weeks only when the outside deal comes due. */
export function timeAway(p: OutsideWrestler, week: number, c: Constants, rng: RngStream): OutsideWrestler | 'retired' {
  const { character: ch, wrestler: w } = p;
  let { grades, careerMatches, longevity } = w;
  const charisma = traitValue(ch, 'charisma'), workEthic = traitValue(ch, 'workEthic');
  for (let t = p.since; t < week; t++) {
    const ageYears = ageAt(ch, t);
    ({ grades, careerMatches } = fastForwardVeteran({ grades, alignment: w.alignment, charisma, workEthic,
      entryAgeYears: ageYears, weeks: 1, careerMatches }, c, rng));
    longevity = longevityWeek({ longevity, longevityStart: w.longevityStart, ageYears,
      physicality: grades.physicality.value, matches: nights, nightsWorked: nights.length }, rng.normal(), c).next;
    if (longevity < BAND_EDGES[1]!) return 'retired';
  }
  const age = ageAt(ch, week);
  const lean = age < LIVING.YOUNG ? LIVING.LEAN_YOUNG : age >= LIVING.OLD ? LIVING.LEAN_OLD : 0;
  const starPower = Math.min(LIVING.TOP, Math.max(0, w.starPower + rng.normal() * LIVING.SWING + lean));
  const { fading: _old, ...person } = p;
  return { ...person, since: week, ...(starPower < w.starPower ? { fading: true } : {}),
    wrestler: { ...w, careerMatches, grades, longevity, starPower } };
}

export function topUp(people: readonly OutsideWrestler[], seed: number, week: number, nextSeq: number,
  contacts: readonly OutsideContact[], taken: ReadonlySet<string>, used: ReadonlySet<string>) {
  const dropped = [...people].sort((a, b) => a.wrestler.starPower - b.wrestler.starPower).slice(0, Math.max(0, people.length - LIVING.MOST));
  const cast = people.filter(x => !dropped.includes(x));
  const names = new Set([...taken, ...people.map(p => p.character.name), ...contacts.map(x => x.name)]);
  const billed = new Set([...used, ...people.map(p => p.wrestler.ringName ?? p.character.name)]);
  for (let i = 0; cast.length < LIVING.CAST; i++) {
    const id = characterId(nextSeq++), rng = stream(seed, 'rookie/' + week + '/' + id);
    const name = drawName(rng, names);
    const { character, wrestler } = generateProspect({ id, name, week, source: i % 3 === 2 ? 'other' : 'school' }, rng);
    const alignment = rng.nextFloat() < 0.5 ? 'heel' : 'face';
    const ringName = billedName(rng, seed, name, alignment, billed).display;
    names.add(name);
    billed.add(ringName);
    cast.push({ id, character, wrestler: { ...wrestler, alignment, ringName }, officeId: pick(rng, contacts).id,
      since: week, until: week + span(rng, LIVING.ELSEWHERE) });
  }
  return { cast, dropped, nextSeq };
}

import type { Constants } from '@payoff/constants';
import { BAND_EDGES } from '../core/grades';
import { RngStream, seedKeyedStream } from '../core/rng';
import { longevityWeek } from '../dev/ratings';
import { ageAt, characterId } from '../gen/character';
import { generateDraftPool, type DraftPool } from '../gen/draft';
import { drawName } from '../gen/names';
import { billedName } from '../gen/ring';
import { FAST_FORWARD_MATCHES_PER_WEEK, FAST_FORWARD_OPPONENT_GRADE } from '../gen/veteran';
import { dynamicUpdate } from '../core/dynamic-update';
import { agePhysicalityWeek, alignmentDriver, devDrivers, DEV_SIGMA } from '../dev/development';
import type { OutsideContact } from '../info/contacts';
import type { Cents } from '../core/money';
import { nextSigning } from '../econ/payroll';
import { faceFor, type Worn } from '../gen/faces';
import type { BoundedGrade, Character, PoolEntry, WrestlerState } from '../model/types';
import { traitValue } from '../rel/relationships';
import { generateProspect } from './talent';

export const LIVING = {
  CAST: 56, MOST: 70, LIST_LIMIT: 20, FIRST_DEAL: [3, 52], ELSEWHERE: [8, 25], AFTER_LIST: [13, 42],
  STAY: [3, 10], BACK_AFTER: 12, REMEMBER: 104, SWING: 90, YOUNG: 28, OLD: 37, LEAN_YOUNG: 20, LEAN_OLD: -75,
  TOP: 900, STRETCH: [8, 16], ARRIVALS: { school: 0.25, other: 0.15 }, QUARTER: 13,
  BASE_GATE: 2000, GATE_REF: 2200, PRESTIGE_REF: 2000, PREMIUM: 0.25, POWER_REF: 450,
  SHAPE: 1.2, SLOPE: 5, FLOOR: 0.05, INTERCEPT: 0.7, THIN: 1.2,
  URGENCY: { ordinary: 1.4, rich: 0.9, thin: 1.7 }, CUT_CHANCE: 0.5, CUT_WEEKS: 8,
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
  /** A renewed outside deal changes since, but not the last week the territory saw a prospect. */
  readonly forgetAt?: number;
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

// Keep the calendar and reserved names apart from the full file. Only immutable records
// can reuse an entry. A renewal or a move creates a new record, and reloading rebuilds it.
type Appointment = { due: number; officeId: string; name: string; billed: string; face?: string };
const appointments = new WeakMap<OutsideWrestler, Appointment>();
export function appointment(p: OutsideWrestler): Readonly<Appointment> {
  const hit = appointments.get(p);
  if (hit) return hit;
  const entry = Object.freeze({ due: Math.min(p.until, p.forgetAt ?? p.until), officeId: p.officeId,
    name: p.character.name, billed: p.wrestler.ringName ?? p.character.name, face: p.wrestler.face });
  if (Object.isFrozen(p)) appointments.set(p, entry);
  return entry;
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
      { recipe: 4, typicalWeeklyGain: pool.typicalWeeklyGain });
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

const opponents = Array.from({ length: FAST_FORWARD_MATCHES_PER_WEEK }, () => FAST_FORWARD_OPPONENT_GRADE);
const nights = opponents.map(() => ({ minutes: 15, opponentCompetedPhases: 0 }));

/** Reckon the intervening weeks only when the outside deal comes due. */
export function timeAway(p: OutsideWrestler, week: number, c: Constants, rng: RngStream): OutsideWrestler | 'retired' {
  const { character: ch, wrestler: w } = p;
  let { careerMatches, longevity } = w;
  const { grades, alignment } = w;
  const workEthic = traitValue(ch, 'workEthic');
  const align = alignmentDriver(traitValue(ch, 'charisma'), nights.length);
  // The same schedule as fastForwardVeteran, with a longevity draw and possible
  // retirement between weeks. Only Physicality changes its bounds while away.
  let physicality = grades.physicality;
  let persona = grades.persona.value, storytelling = grades.storytelling.value, active = grades[alignment].value;
  const develop = (g: number, { floor, ceiling }: BoundedGrade,
    drivers = devDrivers({ grade: g, opponents, workEthic, careerMatches })) =>
    dynamicUpdate({ g, floor, ceiling, drivers, sigma: DEV_SIGMA }, c, rng);
  for (let t = p.since; t < week; t++) {
    const ageYears = ageAt(ch, t);
    const aged = agePhysicalityWeek(physicality, ageYears, c);
    physicality = { ...aged, value: develop(aged.value, aged) };
    persona = develop(persona, grades.persona);
    storytelling = develop(storytelling, grades.storytelling);
    active = develop(active, grades[alignment], align);
    careerMatches += nights.length;
    longevity = longevityWeek({ longevity, longevityStart: w.longevityStart, ageYears,
      physicality: physicality.value, matches: nights, nightsWorked: nights.length }, rng.normal(), c).next;
    if (longevity < BAND_EDGES[1]!) return 'retired';
  }
  const developed = week <= p.since ? grades : {
    physicality, persona: { ...grades.persona, value: persona }, storytelling: { ...grades.storytelling, value: storytelling },
    face: alignment === 'face' ? { ...grades.face, value: active } : grades.face,
    heel: alignment === 'heel' ? { ...grades.heel, value: active } : grades.heel,
  };
  const age = ageAt(ch, week);
  const lean = age < LIVING.YOUNG ? LIVING.LEAN_YOUNG : age >= LIVING.OLD ? LIVING.LEAN_OLD : 0;
  const starPower = Math.min(LIVING.TOP, Math.max(0, w.starPower + rng.normal() * LIVING.SWING + lean));
  const { fading: _old, ...person } = p;
  // Four completed weeks of actual work, including the five outside nights per week above.
  // Preserve the last local appearance, but never carry a self-push streak or a swing across a gap.
  const { selfPromos: _streak, ...kept } = w;
  const worked = Array.from({ length: Math.min(4, week - p.since) }, () => nights.length);
  const recentNights = [...w.recentNights, ...worked].slice(-4);
  return { ...person, since: week, ...(starPower < w.starPower ? { fading: true } : {}),
    wrestler: { ...kept, careerMatches, grades: developed, longevity, starPower, recentNights,
      ...(w.crowd ? { crowd: { ...w.crowd, recent: [] } } : {}) } };
}

export function topUp(people: readonly OutsideWrestler[], seed: number, week: number, nextSeq: number,
  contacts: readonly OutsideContact[], taken: ReadonlySet<string>, used: ReadonlySet<string>) {
  const dropped = people.length > LIVING.MOST
    ? [...people].sort((a, b) => a.wrestler.starPower - b.wrestler.starPower).slice(0, people.length - LIVING.MOST)
    : [];
  const cast = people.filter(x => !dropped.includes(x));
  if (cast.length >= LIVING.CAST) return { cast, dropped, nextSeq };
  const names = new Set([...taken, ...people.map(p => appointment(p).name), ...contacts.map(x => x.name)]);
  const billed = new Set([...used, ...people.map(p => appointment(p).billed)]);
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

export type ListingReason = 'between' | 'fading' | 'school' | 'new' | 'released' | 'back' | 'undrafted';
export interface Listing {
  readonly why: ListingReason;
  readonly until: number;
  readonly officeId?: string;
  readonly yours?: OutsideWrestler['yours'];
}
type Person = { character: Character; wrestler: WrestlerState };
export interface MarketWeekInput {
  seed: number;
  week: number;
  market: OutsideMarket;
  pool: readonly PoolEntry[];
  listed: ReadonlyMap<string, Person>;
  pull: number;
  wearing: ReadonlySet<string>;
  worn: Worn;
  contacts: readonly OutsideContact[];
  nextSeq: number;
  c: Constants;
  names?: ReadonlySet<string>;
  billed?: ReadonlySet<string>;
}
export interface MarketWeek {
  market: OutsideMarket;
  joined: readonly { person: OutsideWrestler; listing: Listing }[];
  gone: readonly { id: string; name: string; officeId: string }[];
  out: readonly OutsideWrestler[];
  retired: number;
  expired: readonly string[];
  started?: Stretch;
  nextSeq: number;
}

export function territoryPull(gates: readonly Cents[], prestige: number): number {
  const gate = gates.length ? gates.reduce((a, b) => a + b, 0) / (100 * gates.length) : LIVING.BASE_GATE;
  return gate / LIVING.GATE_REF * (1 + LIVING.PREMIUM * Math.min(1, prestige / LIVING.PRESTIGE_REF));
}

export function joinChance(starPower: number, pull: number, stretch: Stretch['kind']): number {
  const need = Math.pow(starPower / LIVING.POWER_REF, LIVING.SHAPE);
  const x = LIVING.SLOPE * (Math.log(Math.max(LIVING.FLOOR, pull)) - Math.log(Math.max(LIVING.FLOOR, need)))
    + LIVING.INTERCEPT - (stretch === 'thin' ? LIVING.THIN : 0);
  return 1 / (1 + Math.exp(-x));
}

export function stayWeeks(starPower: number, stretch: Stretch['kind'], u: number): number {
  const [lo, hi] = LIVING.STAY;
  return lo + Math.floor((hi - lo + 1) * Math.pow(u, 1 + starPower / LIVING.POWER_REF * LIVING.URGENCY[stretch]));
}

export function leaveFor(p: Person, how: 'released' | 'left', week: number, officeId: string, until: number): OutsideWrestler {
  const { deal, weeksShort: _short, payPull: _pull, owed: _owed, saidNo: _no, jumpedTo: _jump, leaving: _why, letGo: _letGo, returnedWeek: _return,
    awayWeeksLeft: _away, ...kept } = p.wrestler;
  return { id: kept.id, character: p.character, wrestler: { ...kept, status: 'prospect', pendingRetirement: false,
    pendingDeparture: false, suspendedWeeksLeft: 0, weeksUnbooked: 0 }, officeId, since: week,
    until: Math.max(week + LIVING.BACK_AFTER, until), yours: { week, how, signed: nextSigning(deal) - 1 } };
}

export function outsideDeal(p: Person, how: 'released' | 'left', seed: number, week: number, contacts: readonly OutsideContact[], office?: string) {
  const rng = stream(seed, 'exit/' + week + '/' + p.character.id);
  return leaveFor(p, how, week, office ?? pick(rng, contacts).id, week + span(rng, LIVING.AFTER_LIST));
}

function newStretch(i: MarketWeekInput): Stretch {
  const rng = stream(i.seed, 'stretch/' + i.week);
  const dates = { from: i.week, until: i.week + span(rng, LIVING.STRETCH) };
  const kind = pick(rng, ['thin', 'ordinary', 'ordinary', 'rich'] as const);
  if (kind === 'ordinary') return { kind, ...dates };
  const cause = kind === 'rich' ? pick(rng, ['cuts', 'hall', 'television_lost'] as const) : pick(rng, ['television', 'town', 'hot'] as const);
  return { kind, ...dates, cause, officeId: pick(rng, i.contacts).id };
}

function reason(p: OutsideWrestler, week: number): ListingReason {
  if (p.yours) return p.yours.how === 'released' ? 'released' : 'back';
  return p.fading && ageAt(p.character, week) >= LIVING.OLD ? 'fading' : 'between';
}

export function marketWeek(i: MarketWeekInput): MarketWeek {
  const { seed, week, contacts, c } = i;
  const started = week >= i.market.stretch.until ? newStretch(i) : undefined;
  const stretch = started ?? i.market.stretch;
  const office = (rng: RngStream) => stretch.kind === 'thin' ? stretch.officeId! : pick(rng, contacts).id;
  const cast: OutsideWrestler[] = [], out: OutsideWrestler[] = [];
  const joined: MarketWeek['joined'][number][] = [], gone: MarketWeek['gone'][number][] = [];
  const expired: string[] = [];
  const wearing = new Set(i.wearing);
  let last = i.market.last;
  for (const e of i.pool) {
    if ((e.listing?.until ?? e.arrivedWeek + c.UNSIGNED_WEEKS) > week) continue;
    const p = i.listed.get(e.id)!;
    const rng = stream(seed, 'signed/' + week + '/' + e.id);
    const officeId = office(rng), name = p.wrestler.ringName ?? p.character.name;
    if (p.wrestler.face) wearing.delete(p.wrestler.face);
    cast.push({ ...p, id: e.id, officeId, listed: true, since: week, until: week + span(rng, LIVING.AFTER_LIST),
      ...(e.listing?.yours ? { yours: e.listing.yours } : { forgetAt: week + LIVING.REMEMBER }) });
    gone.push({ id: e.id, name, officeId });
    last = { name, officeId, week };
  }
  for (let p of i.market.cast) {
    const date = appointment(p);
    const cuts = started?.kind === 'rich' && started.officeId === date.officeId;
    if (!cuts && date.due > week) { cast.push(p); continue; }
    if (!p.yours && p.forgetAt !== undefined && week >= p.forgetAt) {
      expired.push(p.id);
      const { forgetAt: _deadline, ...kept } = p;
      p = kept;
    }
    if (cuts) {
      const cut = stream(seed, 'cut/' + week + '/' + p.id);
      if (cut.nextFloat() < LIVING.CUT_CHANCE) {
        const earliest = p.yours ? p.yours.week + LIVING.BACK_AFTER : week;
        const until = Math.max(earliest, week + Math.floor(cut.nextFloat() * LIVING.CUT_WEEKS));
        if (until < p.until) p = { ...p, until };
      }
    }
    if (p.until > week) { cast.push(p); continue; }
    const rng = stream(seed, 'deal/' + week + '/' + p.id);
    const aged = timeAway(p, week, c, rng);
    if (aged === 'retired') { out.push(p); continue; }
    const w = aged.wrestler;
    // Honour all advertised stays. At capacity, a fresh outside deal waits for its next expiry.
    const room = i.pool.length - gone.length + joined.length < LIVING.LIST_LIMIT;
    if (room && (!p.yours || week >= p.yours.week + LIVING.BACK_AFTER) && rng.nextFloat() < joinChance(w.starPower, i.pull, stretch.kind)) {
      const face = w.face ?? faceFor(seed, { character: p.character, ringName: w.ringName ?? w.name }, wearing, i.worn, week);
      if (face && !wearing.has(face)) {
        wearing.add(face);
        const listing = { why: reason(aged, week), officeId: p.officeId, until: week + stayWeeks(w.starPower, stretch.kind, rng.nextFloat()),
          ...(p.yours ? { yours: p.yours } : {}) };
        joined.push({ person: { ...aged, listed: true, wrestler: { ...w, face, status: 'prospect' } }, listing });
        continue;
      }
    }
    cast.push({ ...aged, officeId: office(rng), until: week + span(rng, LIVING.ELSEWHERE) });
  }
  const result = week % LIVING.QUARTER === 0
    ? topUp(cast, seed, week, i.nextSeq, contacts, i.names ?? new Set(), i.billed ?? new Set())
    : { cast, dropped: [], nextSeq: i.nextSeq };
  return { market: { cast: result.cast, stretch, ...(last ? { last } : {}) }, joined, gone,
    retired: out.length, expired, out: [...out, ...result.dropped], ...(started ? { started } : {}), nextSeq: result.nextSeq };
}

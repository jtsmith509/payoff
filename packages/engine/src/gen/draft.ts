/**
 * The sandbox draft (D135 S2): a pool of candidates generated once, frozen before any pick, and a starting world built
 * from the player's picks. `generateWorld` is untouched, so every Road to December world stays as it was.
 *
 * The pool (`generateDraftPool`), in `generateWorld`'s order and streams:
 *  1. staff: owner, booker, announcer (talent), as `generateWorld`;
 *  2. DRAFT.POOL_SIZE veteran candidates (talent), drawn as `generateWorld` draws its veterans;
 *  3. debut alignments across the whole pool from the announcer's estimates (belief);
 *  4. each candidate fast-forwarded through his years worked (development); ring names (naming);
 *  5. Star Power = 200 × typical_weekly_gain × card-rank percentile across the whole pool (O9). The warm-up's reference
 *     roster is a fixed, balanced DRAFT.REFERENCE of the pool (every other candidate by card rank), never the picks,
 *     so a strong class doesn't inflate itself and no pick changes anyone's Star Power;
 *  6. tiers by card rank across the pool: the top DRAFT.STARS are stars, the next DRAFT.REGULARS regulars, the rest
 *     prospects; each tier has a fixed charge against the opening allowance.
 *
 * The world (`createDraftWorld`): the picks (validated: in the pool, no repeats, DRAFT.MIN–DRAFT.MAX of them, within
 * the allowance) are the roster; the rest go to the talent pool, leaving one by one from DRAFT.LEAVE_FROM to
 * DRAFT.LEAVE_TO, best first, as other offices sign them. Relationships among everyone employed (relationship), the
 * outside offices and the veterans' ties (info), and the booker's estimates of the roster and its pairs (belief), so
 * the booker's view is full before the first week runs.
 */
import { sha256Hex, type Constants } from '@payoff/constants';
import { HARBOR_CITY_PROFILE } from './identity';
import { EstimateBook } from '../core/belief';
import { cents, toCents, type Cents } from '../core/money';
import { openStreams, seedStreams, snapshotStreams, type RngStates } from '../core/rng';
import { assignDebutAlignments } from '../ai/announcer';
import { estimateGrades, estimateHeatBase } from '../ai/view';
import { chargeFor, tierOf, type DraftTier } from '../econ/allowance';
import type { Allowance, Character, PoolEntry, Promotion, WrestlerState } from '../model/types';
import type { EstimateEntry } from '../core/belief';
import type { RunIdentity } from '../model/run-identity';
import { createWorld, type World } from '../model/world';
import { ageAt, characterId, generateCharacter, uniform } from './character';
import { deriveAnnouncer, deriveBooker, deriveOwner, deriveWrestler } from './derive';
import { drawName } from './names';
import { STANDARD_LOOP } from './towns';
import { fastForwardVeteran } from './veteran';
import { generateContacts, tieWrestler } from '../info/contacts';
import { byKey, employees, ensureRelationships } from '../rel/employment';
import { billedName } from './ring';
import { cardRankScore } from './rank';
import { OWNER_ARCHETYPES, measureTypicalWeeklyGain, rankPercentiles } from './world';
import { newTitle } from '../sim/title';

/** Bumped whenever the pool a seed generates could change, so a saved draft can tell its people are still the same. */
export const DRAFT_POOL_VERSION = 2; // 2: the fingerprint covers the whole starting recipe (Codex R9); 1: the candidates only

/**
 * The draft's numbers (D135). Kept here, not in the pinned constants, so adding the sandbox leaves Road to December's
 * rules (and its saves' constants hash) as they were. Money in cents.
 */
export const DRAFT = Object.freeze({
  POOL_SIZE: 28,
  /** The warm-up's reference roster size, and the roster the draft recommends. */
  REFERENCE: 14,
  RECOMMENDED: 14,
  MIN: 10,
  MAX: 18,
  /** Tier sizes by card rank across the pool: the rest are prospects. */
  STARS: 6,
  REGULARS: 12,
  CHARGES: Object.freeze({ star: 500_000, regular: 250_000, prospect: 100_000 }),
  /** The opening allowance: the draft and the first EARLY_WEEKS weeks' signings draw on it. */
  ALLOWANCE: 3_500_000,
  EARLY_WEEKS: 8,
  /** The undrafted leave one by one between these weeks (absolute), best first. */
  LEAVE_FROM: 6,
  LEAVE_TO: 16,
});

/** One candidate, as the draft shows him: frozen before any pick. */
export interface DraftCandidate {
  readonly id: string;
  readonly tier: DraftTier;
  readonly charge: Cents;
  /** Card-rank score (O30), the tiers' measure. */
  readonly score: number;
}

/** The frozen pool: everything a draft world is built from, besides the picks. */
export interface DraftPool {
  readonly version: number;
  readonly identity: RunIdentity;
  /**
   * A fingerprint of the whole starting recipe, to check a saved draft against (Codex R9): the candidates (ids, names,
   * grades, Star Power), the staff, the allowance, the warm-up's gain, the random streams, the estimates and the next
   * character number. Version 1 pools fingerprinted the candidates alone (`draftFingerprint(pool, 1)`).
   */
  readonly fingerprint: string;
  /** Best first by card rank. */
  readonly candidates: readonly DraftCandidate[];
  readonly characters: readonly Character[];
  readonly wrestlers: Readonly<Record<string, WrestlerState>>;
  readonly staff: Promotion['staff'];
  readonly estimates: readonly EstimateEntry[];
  readonly rng: RngStates;
  readonly nextCharacterSeq: number;
  readonly allowance: Allowance;
  /** The warm-up's typical weekly gain on the reference roster (O9). */
  readonly typicalWeeklyGain: number;
}

export interface DraftOptions {
  readonly size?: number;
  /** Skip the warm-up (tests): typical_weekly_gain as given. */
  readonly typicalWeeklyGain?: number;
}

/** Version 1's fingerprint: the candidates' ids, names, alignments, grades and Star Power, hashed. */
export function poolFingerprint(wrestlers: Readonly<Record<string, WrestlerState>>, ids: readonly string[]): string {
  const rows = [...ids].sort().map((id) => {
    const w = wrestlers[id]!, g = w.grades;
    return [id, w.name, w.ringName ?? '', w.alignment, g.physicality.value, g.storytelling.value, g.persona.value, g.face.value, g.heel.value, Math.round(w.starPower * 1000)].join('|');
  });
  return sha256Hex(`1\n${rows.join('\n')}`).slice(0, 16);
}
/** A pool's fingerprint at a version (1: the candidates; 2: the whole starting recipe), or null for one this engine doesn't know. */
export function draftFingerprint(pool: Omit<DraftPool, 'fingerprint' | 'version'>, version: number): string | null {
  const v1 = poolFingerprint(pool.wrestlers, pool.candidates.map((x) => x.id));
  if (version === 1) return v1;
  if (version !== 2) return null;
  const recipe = { v1, staff: pool.staff, allowance: pool.allowance, gain: Math.round(pool.typicalWeeklyGain * 1e6), rng: pool.rng, estimates: pool.estimates, seq: pool.nextCharacterSeq, characters: pool.characters.map((c) => c.id) };
  return sha256Hex(`2\n${JSON.stringify(recipe)}`).slice(0, 16);
}

export function generateDraftPool(identity: RunIdentity, c: Constants, opts: DraftOptions = {}): DraftPool {
  const week = 0;
  const size = opts.size ?? DRAFT.POOL_SIZE;
  if (size < DRAFT.REFERENCE) throw new Error(`generateDraftPool: a pool of ${size} is smaller than the reference roster (${DRAFT.REFERENCE})`);
  const rng = openStreams(seedStreams(identity.seed));
  const names = new Set<string>();
  let seq = 1;
  const characters: Character[] = [];
  const newCharacter = (source: Character['source']): Character => {
    const name = drawName(rng.talent, names);
    names.add(name);
    const ch = generateCharacter({ id: characterId(seq++), name, source, week }, rng.talent);
    characters.push(ch);
    return ch;
  };

  // 1. staff, as generateWorld
  const ownerCh = newCharacter('staff');
  const bookerCh = newCharacter('staff');
  const announcerCh = newCharacter('staff');
  const years = [uniform(rng.talent, 2, 20), uniform(rng.talent, 2, 20), uniform(rng.talent, 2, 20)] as const;
  const archetype = OWNER_ARCHETYPES[Math.min(OWNER_ARCHETYPES.length - 1, Math.floor(rng.talent.nextFloat() * OWNER_ARCHETYPES.length))]!;
  const announcerGrades = deriveAnnouncer(announcerCh, years[2]);
  const staff: Promotion['staff'] = {
    owner: { id: ownerCh.id, archetype, yearsInBusiness: years[0], grades: deriveOwner(ownerCh, years[0]) },
    booker: { id: bookerCh.id, yearsInBusiness: years[1], grades: deriveBooker(bookerCh, years[1]) },
    announcer: { id: announcerCh.id, yearsInBusiness: years[2], grades: announcerGrades },
  };

  // 2. candidates, drawn as generateWorld's veterans
  const vets = Array.from({ length: size }, () => {
    const ch = newCharacter('veteran');
    const age = ageAt(ch, week);
    const entryAge = Math.min(age, uniform(rng.talent, 18, 24));
    const derived = deriveWrestler(ch, age, true, rng.talent);
    return { ch, age, entryAge, derived };
  });

  // 3. debut alignments across the whole pool
  const book = new EstimateBook([], rng.belief);
  const framing = announcerGrades.framing / 100;
  const alignment = assignDebutAlignments(vets.map(({ ch, derived }) => ({
    id: ch.id,
    estFace: book.estimate(announcerCh.id, ch.id, 'face', derived.grades.face.value, framing),
    estHeel: book.estimate(announcerCh.id, ch.id, 'heel', derived.grades.heel.value, framing),
  })));

  // 4. fast-forward, then ring names
  const billed = new Set<string>();
  const list: WrestlerState[] = vets.map(({ ch, age, entryAge, derived }) => {
    const weeks = Math.round((age - entryAge) * 52);
    const ff = fastForwardVeteran(
      { grades: derived.grades, alignment: alignment[ch.id]!, charisma: ch.traits.charisma.start, workEthic: ch.traits.workEthic.start, entryAgeYears: entryAge, weeks },
      c, rng.development,
    );
    return {
      id: ch.id, name: ch.name, alignment: alignment[ch.id]!, grades: ff.grades, starPower: 0,
      longevity: derived.longevity, longevityStart: derived.longevity, promoterLoyalty: derived.promoterLoyalty, doBusiness: derived.doBusiness,
      refusalPrecedent: 0, status: 'prospect' as const, suspendedWeeksLeft: 0, pendingRetirement: false, pendingDeparture: false, weeksUnbooked: 0,
      careerMatches: ff.careerMatches, lifetimeAppearances: ff.careerMatches, recentNights: [5, 5, 5, 5],
    };
  }).map((x) => {
    const ring = billedName(rng.naming, identity.seed, x.name, x.alignment, billed).display;
    billed.add(ring);
    return { ...x, ringName: ring };
  });

  // 6. tiers by card rank across the pool (best first)
  const ranked = [...list].sort((a, b) => cardRankScore(b) - cardRankScore(a) || (a.id < b.id ? -1 : 1));
  const score = (k: number) => cardRankScore(ranked[Math.min(k, ranked.length - 1)]!);
  // The cuts sit at the last star's and the last regular's scores, so new arrivals are tiered the same way.
  const cuts = { star: score(DRAFT.STARS - 1), regular: score(DRAFT.STARS + DRAFT.REGULARS - 1) };
  const charges = { star: cents(DRAFT.CHARGES.star), regular: cents(DRAFT.CHARGES.regular), prospect: cents(DRAFT.CHARGES.prospect) };
  const allowance: Allowance = Object.freeze({ left: cents(DRAFT.ALLOWANCE), until: DRAFT.EARLY_WEEKS, cuts: Object.freeze(cuts), charges: Object.freeze(charges) });

  // 5. Star Power from a fixed, balanced reference roster's warm-up: every other candidate by card rank
  const reference = ranked.filter((_, k) => k % 2 === 0).slice(0, DRAFT.REFERENCE).map((x) => x.id);
  const snapshot = snapshotStreams(rng);
  const wrestlers0 = Object.fromEntries(list.map((x) => [x.id, x]));
  const g = opts.typicalWeeklyGain ?? measureTypicalWeeklyGain(assemble(identity, c, {
    staff, characters, wrestlers: wrestlers0, estimates: book.snapshot(), rng: snapshot, nextCharacterSeq: seq, allowance,
  }, reference, false), c);
  if (!Number.isFinite(g) || g < 0) throw new Error(`generateDraftPool: typicalWeeklyGain must be ≥ 0, got ${g}`);
  const pct = rankPercentiles(list.map((w) => ({ id: w.id, score: cardRankScore(w) })));
  const wrestlers = Object.freeze(Object.fromEntries(list.map((w) => [w.id, Object.freeze({ ...w, starPower: 200 * g * (pct[w.id] ?? 0) })])));

  const candidates = ranked.map((x) => Object.freeze({ id: x.id, tier: tierOf(cardRankScore(x), cuts), charge: chargeFor(x, allowance), score: cardRankScore(x) }));
  const parts = {
    identity: Object.freeze({ ...identity }),
    candidates: Object.freeze(candidates),
    characters: Object.freeze(characters.map((ch) => Object.freeze(ch))),
    wrestlers,
    staff: Object.freeze(staff),
    estimates: Object.freeze(book.snapshot()),
    rng: snapshot,
    nextCharacterSeq: seq,
    allowance,
    typicalWeeklyGain: g,
  };
  return Object.freeze({ ...parts, version: DRAFT_POOL_VERSION, fingerprint: draftFingerprint(parts, DRAFT_POOL_VERSION)! });
}

/** Why a draft can't be used, or null if it can: picks in the pool, no repeats, MIN–MAX of them, within the allowance. */
export function draftProblem(pool: Pick<DraftPool, 'candidates' | 'allowance'>, picks: readonly string[]): string | null {
  const byId = new Map(pool.candidates.map((x) => [x.id, x]));
  const stranger = picks.find((id) => !byId.has(id));
  if (stranger) return `${stranger} isn't in the draft pool`;
  if (new Set(picks).size !== picks.length) return 'a wrestler is picked twice';
  if (picks.length < DRAFT.MIN) return `a roster needs at least ${DRAFT.MIN}`;
  if (picks.length > DRAFT.MAX) return `a roster holds at most ${DRAFT.MAX}`;
  const spent = picks.reduce((s, id) => s + byId.get(id)!.charge, 0);
  if (spent > pool.allowance.left) return `the picks charge $${(spent / 100).toLocaleString('en-US')}, over the $${(pool.allowance.left / 100).toLocaleString('en-US')} allowance`;
  return null;
}

/** What the picks charge, and what's left of the allowance. */
export function draftSpend(pool: Pick<DraftPool, 'candidates' | 'allowance'>, picks: readonly string[]): { spent: Cents; left: Cents } {
  const byId = new Map(pool.candidates.map((x) => [x.id, x]));
  const spent = picks.reduce((s, id) => s + (byId.get(id)?.charge ?? 0), 0);
  return { spent: cents(spent), left: cents(pool.allowance.left - spent) };
}

/** The world a draft starts: the picks are the roster, the allowance is what they left, the rest are the talent pool. */
/**
 * The sandbox's world from the pool and the picks. It opens with a vacant championship (D138) unless `title` is false:
 * runs drafted before titles (engine 0.18.0) rebuild without one.
 */
export function createDraftWorld(pool: DraftPool, picks: readonly string[], c: Constants, opts: { title?: boolean } = {}): World {
  const problem = draftProblem(pool, picks);
  if (problem) throw new Error(`createDraftWorld: ${problem}`);
  if (pool.version !== DRAFT_POOL_VERSION) throw new Error(`createDraftWorld: the pool is version ${pool.version}, this engine makes ${DRAFT_POOL_VERSION}`);
  if (draftFingerprint(pool, pool.version) !== pool.fingerprint) throw new Error('createDraftWorld: the pool doesn\'t match its fingerprint');
  return assemble(pool.identity, c, pool, [...picks].sort(), true, opts.title ?? true);
}

/**
 * A draft world from the pool's parts and a roster. `real` adds the undrafted to the talent pool on their schedule,
 * the allowance left after the picks, and the booker's estimates; the warm-up's reference world needs none of them.
 */
function assemble(identity: RunIdentity, c: Constants, p: Pick<DraftPool, 'staff' | 'characters' | 'wrestlers' | 'estimates' | 'rng' | 'nextCharacterSeq' | 'allowance'> & { candidates?: readonly DraftCandidate[] }, roster: readonly string[], real: boolean, title = false): World {
  const week = 0;
  const rng = openStreams(p.rng);
  const picked = new Set(roster);
  const wrestlers = Object.values(p.wrestlers).map((w) => ({ ...w, status: picked.has(w.id) ? 'active' as const : 'prospect' as const }));
  const rosterW = wrestlers.filter((w) => picked.has(w.id));
  const spent = roster.reduce((s, id) => s + chargeFor(p.wrestlers[id]!, p.allowance), 0);
  const promotion: Promotion = {
    id: 'P1', name: `${STANDARD_LOOP[0]!.name} Wrestling`, staff: p.staff, roster: [...roster].sort(),
    cash: toCents(c.STARTING_CASH), dials: { production: 'normal', promotion: 'normal' }, ticketPrice: cents(toCents(c.PRICE_REF)),
    prestige: 0, rosterPrecedent: 0, eventBudget: null, lastTentpole: null, profile: HARBOR_CITY_PROFILE,
    ...(real ? { allowance: Object.freeze({ ...p.allowance, left: cents(p.allowance.left - spent) }) } : {}),
    ...(real && title ? { title: newTitle() } : {}),
  };

  // Relationships among everyone employed (§3.1), as generateWorld.
  const byId = Object.fromEntries(p.characters.map((ch) => [ch.id, ch]));
  const wById = Object.fromEntries(rosterW.map((w) => [w.id, w]));
  const relationships = [...ensureRelationships(new Map(), employees(promotion), byId, wById, week, rng.relationship).values()].sort(byKey);

  // Outside offices, and each drafted veteran's tie to the one he worked for [override O91].
  const names = new Set(p.characters.map((ch) => ch.name));
  let contacts = generateContacts(c, rng.info, (taken) => drawName(rng.info, taken), names);
  for (const id of [...roster].sort()) contacts = tieWrestler(contacts, id, c, rng.info);

  // The booker's read of the roster and its pairs, drawn now (belief), so his view is full before the first week (D135).
  const book = new EstimateBook(p.estimates, rng.belief);
  if (real) {
    const bk = p.staff.booker, skill = bk.grades.talentEvaluation / 100;
    for (const w of [...rosterW].sort((a, b) => (a.id < b.id ? -1 : 1))) estimateGrades(book, bk.id, w, skill);
    for (const r of relationships) if (r.heat && picked.has(r.a) && picked.has(r.b)) estimateHeatBase(book, bk.id, r, bk.grades.matchMaking);
  }

  // The undrafted: in the talent pool, leaving one by one, best first, from LEAVE_FROM to LEAVE_TO (each leaves at
  // arrivedWeek + UNSIGNED_WEEKS, the pool's own rule).
  const order = (p.candidates ?? []).filter((x) => !picked.has(x.id)).map((x) => x.id);
  const span = DRAFT.LEAVE_TO - DRAFT.LEAVE_FROM;
  const talentPool: PoolEntry[] = real ? order.map((id, k) => ({ id, arrivedWeek: DRAFT.LEAVE_FROM + (order.length > 1 ? Math.round((k * span) / (order.length - 1)) : 0) - c.UNSIGNED_WEEKS })) : [];
  const inWorld = new Set([...roster, ...talentPool.map((e) => e.id)]);

  return createWorld(identity, {
    week, contacts, towns: STANDARD_LOOP,
    characters: p.characters.filter((ch) => ch.source === 'staff' || inWorld.has(ch.id)),
    wrestlers: wrestlers.filter((w) => inWorld.has(w.id)),
    promotion, talentPool, estimates: book.snapshot(), relationships, rng: snapshotStreams(rng), nextCharacterSeq: p.nextCharacterSeq,
  });
}

/** The ids the office would draft: the "Booker's picks" draft, and the harness's other drafts (D135 S2). */
export type DraftStrategy = 'booker' | 'stars' | 'depth' | 'weak';
/**
 * A legal draft by strategy, best card rank first within each choice:
 * - `booker`: a balanced 14: three stars, then regulars, filled with prospects, balancing faces and heels;
 * - `stars`: as many stars as the allowance allows, then the cheapest roster up to DRAFT.MIN–12;
 * - `depth`: one star, then regulars, to 16;
 * - `weak`: the cheapest DRAFT.MIN, prospects only.
 * Each fits the allowance by construction; `draftProblem` confirms it.
 */
export function officeDraft(pool: Pick<DraftPool, 'candidates' | 'allowance' | 'wrestlers'>, strategy: DraftStrategy): string[] {
  const of = (t: DraftTier) => pool.candidates.filter((x) => x.tier === t);
  const budget = pool.allowance.left;
  const out: DraftCandidate[] = [];
  const spent = () => out.reduce((s, x) => s + x.charge, 0);
  const add = (xs: readonly DraftCandidate[], n: number, reserve = 0) => {
    for (const x of xs) {
      if (n <= 0) break;
      if (out.includes(x) || out.length >= DRAFT.MAX || spent() + x.charge + reserve > budget) continue;
      out.push(x); n--;
    }
  };
  const cheapest = DRAFT.CHARGES.prospect;
  switch (strategy) {
    case 'booker': {
      // Balance sides: alternate faces and heels within each tier.
      const balanced = (xs: readonly DraftCandidate[]) => {
        const f = xs.filter((x) => pool.wrestlers[x.id]!.alignment === 'face'), h = xs.filter((x) => pool.wrestlers[x.id]!.alignment === 'heel');
        const z: DraftCandidate[] = [];
        for (let k = 0; k < Math.max(f.length, h.length); k++) { if (f[k]) z.push(f[k]!); if (h[k]) z.push(h[k]!); }
        return z;
      };
      add(balanced(of('star')), 3, cheapest * (DRAFT.RECOMMENDED - 3));
      add(balanced(of('regular')), DRAFT.RECOMMENDED - out.length, 0);
      // Keep enough back to fill to 14 with prospects.
      while (out.length > 3 && spent() + cheapest * (DRAFT.RECOMMENDED - out.length) > budget) out.pop();
      add(balanced(of('prospect')), DRAFT.RECOMMENDED - out.length);
      break;
    }
    case 'stars':
      add(of('star'), DRAFT.STARS, cheapest * (12 - DRAFT.STARS));
      while (out.length > 0 && spent() + cheapest * (12 - out.length) > budget) out.pop();
      add([...of('prospect')], 12 - out.length);
      break;
    case 'depth':
      add(of('star'), 1, cheapest * 15);
      add(of('regular'), 16 - out.length, 0);
      while (out.length > 1 && spent() + cheapest * (16 - out.length) > budget) out.pop();
      add(of('prospect'), 16 - out.length);
      break;
    case 'weak':
      add([...of('prospect')].reverse(), DRAFT.MIN);
      break;
  }
  return out.map((x) => x.id).sort();
}

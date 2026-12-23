import { openingCast } from '../sim/market';
import { draftFaces } from './faces';
import { SHARE, SHARES, guaranteeAt, type GateShare } from '../econ/share';
import { marketFactor, payrollOf, sumPoints, tradeTerms, withEconomy, worthOf, type OpeningTerms } from '../econ/payroll';
import { withFinishes } from '../sim/stipulation';
import { withFeuds } from '../rel/feuds';
import { withPromoEnds, withPromos } from '../rel/promos';
import { withStyle, type StyleChoice } from '../ai/style';
import { withPresence } from '../sim/presence';
import { withPremises } from '../rel/premise';
import { withTownMemory } from '../rel/towns';
import { settledTuneOf, withSettledMemory, type SettledTune } from '../rel/settled';
import { withStyleFit } from '../match/fit';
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
 * The world (`createDraftWorld`): at least DRAFT.MIN distinct picks, within the contract points limit (or the old
 * allowance and size limits). The rest go to the talent pool, leaving one by one from DRAFT.LEAVE_FROM to
 * DRAFT.LEAVE_TO, best first, as other offices sign them. Relationships among everyone employed (relationship), the
 * outside offices and the veterans' ties (info), and the booker's estimates of the roster and its pairs (belief), so
 * the booker's view is full before the first week runs.
 */
import { sha256Hex, type Constants } from '@payoff/constants';
import { HARBOR_CITY_PROFILE } from './identity';
import { EstimateBook } from '../core/belief';
import { cents, toCents, type Cents } from '../core/money';
import { RngStream, openStreams, seedIndexedStream, seedKeyedStream, seedStreams, snapshotStreams, type RngSource, type RngStates } from '../core/rng';
import { assignDebutAlignments } from '../ai/announcer';
import { estimateGrades, estimateHeatBase } from '../ai/view';
import { chargeFor, tierOf, type DraftTier } from '../econ/allowance';
import { divisionOf, type Alignment, type Allowance, type Character, type Division, type PoolEntry, type Promotion, type WrestlerState } from '../model/types';
import type { EstimateEntry } from '../core/belief';
import type { RunIdentity } from '../model/run-identity';
import { createWorld, type CareerOpening, type Divisions, type Economy, type World } from '../model/world';
import { ageAt, characterId, generateCharacter, uniform } from './character';
import { deriveAnnouncer, deriveBooker, deriveOwner, deriveWrestler } from './derive';
import { drawName, drawWomanName } from './names';
import { billedWomanName } from './women-ring';
import { STANDARD_LOOP } from './towns';
import { fastForwardVeteran } from './veteran';
import { generateContacts, tieWrestler } from '../info/contacts';
import { byKey, employees, ensureRelationships } from '../rel/employment';
import { billedName } from './ring';
import { cardRankScore } from './rank';
import { OWNER_ARCHETYPES, measureTypicalWeeklyGain, rankPercentiles } from './world';
import { newTitle } from '../sim/title';
import { withTastes } from '../rel/tastes';
import { withMoves } from '../sim/moves';
import { HALL_OPENING_CASH, withHalls, type HallRate } from '../econ/halls';
import { withAdmission } from '../sim/admission';
import { SPECIALIST, SPECIALIST_SKILLS, makeSpecialist, type SpecialistSkill } from './specialist';

/** Bumped whenever the pool a seed generates could change, so a saved draft can tell its people are still the same. */
export const DRAFT_POOL_VERSION = 4; // 4: zero to two seeded specialists (D164); 2: the fingerprint covers the whole starting recipe (Codex R9); 1: the candidates only
/**
 * The recipes this engine can generate (D143). 4 is every new ordinary sandbox run's: recipe 2's pool with zero to two
 * seeded specialists (D164); 2 is the ordinary runs' before it; 3 is the mixed setup (22 men and 6 women), gated to
 * development in build 2's first cycle. A saved draft names its recipe, and a rebuild generates that one, never the latest.
 */
export const DRAFT_RECIPES: readonly number[] = [2, 3, 4];
export type DraftRecipe = 2 | 3 | 4;
export const isDraftRecipe = (v: unknown): v is DraftRecipe => v === 2 || v === 3 || v === 4;

/**
 * Recipe 4's specialists (D164 step 3). How many a pool has (0, 1 or 2) by these chances; each one's skill is drawn
 * evenly from Ring, Talk and Look, and he is one of the TOP candidates at it, not already a specialist; his grade is A−
 * or, at A_CHANCE, A.
 */
export const DRAFT_SPECIALISTS = Object.freeze({ CHANCES: Object.freeze([0.25, 0.5, 0.25]), TOP: 6, A_CHANCE: 0.3 });
/** One specialist in a pool: who, in what, at what grade. */
export interface PoolSpecialist { readonly id: string; readonly skill: SpecialistSkill; readonly value: number }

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

/**
 * The mixed setup's numbers (D143, recipe 3). The six women fill curated slots with seeded variation: one star-tier
 * anchor, three regulars and two prospects, three faces and three heels, on the same tier cuts and charges as the
 * men, so the pool keeps DRAFT's 6 stars, 12 regulars and 10 prospects. The warm-up's reference roster is 10 men and
 * 4 women; a woman prospect arrives in week PROSPECTS.from and every PROSPECTS.every weeks after.
 */
export const MIXED = Object.freeze({
  MEN: 22,
  WOMEN: Object.freeze({ star: 1, regular: 3, prospect: 2 }),
  FACES: 3,
  HEELS: 3,
  /** Women's candidates drawn at most, before the closest misses fill what's left. */
  DRAW_CAP: 400,
  REFERENCE_MEN: 10,
  REFERENCE_WOMEN: 4,
  /** The warm-up's and the prospect stream's recipe versions, in the fingerprint. */
  WARMUP_VERSION: 1,
  DIVISIONS: Object.freeze({ version: 1, prospects: Object.freeze({ version: 1, from: 5, every: 6 }) }) as Divisions,
  /** The Booker's mixed picks: women and men by tier. */
  BOOKER_WOMEN: Object.freeze({ star: 1, regular: 2, prospect: 1 }),
  BOOKER_MEN: Object.freeze({ star: 2, regular: 3, prospect: 5 }),
});

/** One candidate, as the draft shows him: frozen before any pick. */
export interface DraftCandidate {
  readonly id: string;
  readonly tier: DraftTier;
  readonly charge: Cents;
  /** Card-rank score (O30), the tiers' measure. */
  readonly score: number;
  /** Set in a mixed pool (recipe 3) only. */
  readonly division?: Division;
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
  /** A mixed pool's division setup (recipe 3), carried to its world. */
  readonly divisions?: Divisions;
  /** A mixed pool's warm-up reference roster (recipe 3), for the record. */
  readonly reference?: readonly string[];
  /** A mixed pool's women placed by the closest-miss fallback rather than their band (Codex R15); 0 in every sampled pool. */
  readonly womenFallbacks?: number;
  /** Recipe 4's specialists (D164), in the order they were placed; empty when the pool has none. */
  readonly specialists?: readonly PoolSpecialist[];
}

export interface DraftOptions {
  readonly size?: number;
  /** Skip the warm-up (tests): typical_weekly_gain as given. */
  readonly typicalWeeklyGain?: number;
  /** The recipe to generate (D143): DRAFT_POOL_VERSION unless given. */
  readonly recipe?: DraftRecipe;
  /** Watches each week of the pool's own warm-up (harness and tests, Codex R15). Changes nothing. */
  readonly observeWarmup?: Parameters<typeof measureTypicalWeeklyGain>[2];
  /** Tests only: the women's draws before the closest misses fill what's left (MIXED.DRAW_CAP unless given). */
  readonly drawCap?: number;
}

/** Version 1's fingerprint: the candidates' ids, names, alignments, grades and Star Power, hashed. */
export function poolFingerprint(wrestlers: Readonly<Record<string, WrestlerState>>, ids: readonly string[]): string {
  const rows = [...ids].sort().map((id) => {
    const w = wrestlers[id]!, g = w.grades;
    return [id, w.name, w.ringName ?? '', w.alignment, g.physicality.value, g.storytelling.value, g.persona.value, g.face.value, g.heel.value, Math.round(w.starPower * 1000)].join('|');
  });
  return sha256Hex(`1\n${rows.join('\n')}`).slice(0, 16);
}
/** Print 5 changes only the check, never recipe 4's draw. Like the mixed recipe, hash the actual
 * numbers together, including the ordered candidates, instead of embedding a pre-hashed grade string. */
export function draftFingerprint(pool: Omit<DraftPool, 'fingerprint' | 'version'>, version: number, format: 'current' | 'legacy' = 'current'): string | null {
  if (version === 4 && format === 'current') {
    const recipe = {
      recipe: version, candidates: pool.candidates, characters: pool.characters, wrestlers: pool.wrestlers,
      staff: pool.staff, allowance: pool.allowance, gain: pool.typicalWeeklyGain, rng: pool.rng,
      estimates: pool.estimates, seq: pool.nextCharacterSeq, specialists: pool.specialists,
    };
    return '5-' + sha256Hex(`5\n${JSON.stringify(canonical(recipe))}`).slice(0, 16);
  }
  const v1 = poolFingerprint(pool.wrestlers, pool.candidates.map((x) => x.id));
  if (version === 1) return v1;
  if (version === 3) return mixedFingerprint(pool);
  if (version !== 2 && version !== 4) return null;
  const recipe = { v1, staff: pool.staff, allowance: pool.allowance, gain: Math.round(pool.typicalWeeklyGain * 1e6), rng: pool.rng, estimates: pool.estimates, seq: pool.nextCharacterSeq, characters: pool.characters.map((c) => c.id) };
  // Version 4 is version 2's print with the specialists (D164) and their grades' floors, which the candidates' row leaves out.
  if (version === 4) {
    const floors = (pool.specialists ?? []).map((x) => [x.id, x.skill, x.value, pool.wrestlers[x.id]!.grades[x.skill].floor]);
    return sha256Hex(`4\n${JSON.stringify(canonical({ ...recipe, specialists: floors }))}`).slice(0, 16);
  }
  return sha256Hex(`2\n${JSON.stringify(recipe)}`).slice(0, 16);
}

/**
 * A canonical form for hashing (D143): keys sorted, undefined dropped, and every number rounded to millionths (a
 * whole number as itself, any other as a string of millionths), so a last-digit difference between JavaScript engines can't change the hash.
 */
export function canonical(x: unknown): unknown {
  if (typeof x === 'number') {
    const u = Math.round(x * 1e6);
    return u % 1e6 === 0 ? u / 1e6 : `~${u}`;
  }
  if (Array.isArray(x)) return x.map(canonical);
  if (x && typeof x === 'object') {
    const o = x as Record<string, unknown>;
    return Object.fromEntries(Object.keys(o).filter((k) => o[k] !== undefined).sort().map((k) => [k, canonical(o[k])]));
  }
  return x;
}
/**
 * Version 3's fingerprint (D143): the whole starting recipe in canonical form: every character (stable ids, division),
 * every candidate's state (billed names, grades, Star Power), the tiers and charges, the staff, the allowance, the
 * warm-up's gain and reference, the streams, the estimates, the next character number, and the division setup with the
 * warm-up's and the prospect stream's recipe versions.
 */
function mixedFingerprint(pool: Omit<DraftPool, 'fingerprint' | 'version'>): string {
  const recipe = {
    recipe: 3, warmup: MIXED.WARMUP_VERSION, divisions: pool.divisions ?? null, reference: pool.reference ?? [],
    characters: [...pool.characters].sort((a, b) => (a.id < b.id ? -1 : 1)),
    wrestlers: Object.keys(pool.wrestlers).sort().map((id) => pool.wrestlers[id]),
    candidates: pool.candidates, staff: pool.staff, allowance: pool.allowance, gain: pool.typicalWeeklyGain,
    rng: pool.rng, estimates: pool.estimates, seq: pool.nextCharacterSeq,
  };
  return sha256Hex(`3\n${JSON.stringify(canonical(recipe))}`).slice(0, 16);
}

export function generateDraftPool(identity: RunIdentity, c: Constants, opts: DraftOptions = {}): DraftPool {
  const week = 0;
  const recipe: DraftRecipe = opts.recipe ?? DRAFT_POOL_VERSION;
  if (!isDraftRecipe(recipe)) throw new Error(`generateDraftPool: this engine has no recipe ${String(recipe)}`);
  const mixed = recipe === 3;
  const size = mixed ? MIXED.MEN : opts.size ?? DRAFT.POOL_SIZE;
  if (mixed && opts.size !== undefined && opts.size !== DRAFT.POOL_SIZE) throw new Error(`generateDraftPool: the mixed pool is ${DRAFT.POOL_SIZE}`);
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
    const ch0 = newCharacter('veteran');
    // A mixed pool names every wrestler's division (D143).
    const ch = mixed ? Object.assign(ch0, { division: 'men' as const }) : ch0;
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
  const men: WrestlerState[] = vets.map((v) => veteranState(v, alignment[v.ch.id]!, c, rng.development)).map((x) => {
    const ring = billedName(rng.naming, identity.seed, x.name, x.alignment, billed).display;
    billed.add(ring);
    return { ...x, ringName: ring };
  });

  // 4a. recipe 4's specialists (D164): drawn from their own stream, so the rest of the pool is recipe 2's
  const specialists: PoolSpecialist[] = [];
  let placed: WrestlerState[] = men;
  if (recipe === 4) ({ out: placed } = placeSpecialists(identity.seed, men, specialists));

  // 4b. a mixed pool's women: curated slots, drawn from their own numbered streams, then billed (D143)
  let estimates0 = book.snapshot();
  let list = placed;
  let womenFallbacks = 0;
  if (mixed) {
    const { out: women, fallbacks } = drawWomen(identity.seed, c, men, seq, names, announcerCh.id, framing, opts.drawCap ?? MIXED.DRAW_CAP);
    womenFallbacks = fallbacks;
    seq += women.length;
    for (const x of women) { characters.push(x.ch); names.add(x.ch.name); }
    estimates0 = [...estimates0, ...women.flatMap((x) => x.estimates)].sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
    list = [...men, ...women.map((x) => {
      const ring = billedWomanName(rng.naming, x.w.name, x.w.alignment, billed).display;
      billed.add(ring);
      return { ...x.w, ringName: ring };
    })];
  }

  // 6. tiers by card rank across the pool (best first)
  const ranked = [...list].sort((a, b) => cardRankScore(b) - cardRankScore(a) || (a.id < b.id ? -1 : 1));
  const score = (k: number) => cardRankScore(ranked[Math.min(k, ranked.length - 1)]!);
  // The cuts sit at the last star's and the last regular's scores, so new arrivals are tiered the same way.
  const cuts = { star: score(DRAFT.STARS - 1), regular: score(DRAFT.STARS + DRAFT.REGULARS - 1) };
  const charges = { star: cents(DRAFT.CHARGES.star), regular: cents(DRAFT.CHARGES.regular), prospect: cents(DRAFT.CHARGES.prospect) };
  const allowance: Allowance = Object.freeze({ left: cents(DRAFT.ALLOWANCE), until: DRAFT.EARLY_WEEKS, cuts: Object.freeze(cuts), charges: Object.freeze(charges) });

  // 5. Star Power from a fixed, balanced reference roster's warm-up: every other candidate by card rank (a mixed pool:
  // 10 men and 4 women, balanced by alignment within each division)
  const div = (id: string) => divisionOf(characters.find((ch) => ch.id === id));
  const reference = mixed
    ? [...balancedReference(ranked.filter((x) => div(x.id) === 'men'), MIXED.REFERENCE_MEN), ...balancedReference(ranked.filter((x) => div(x.id) === 'women'), MIXED.REFERENCE_WOMEN)]
    : ranked.filter((_, k) => k % 2 === 0).slice(0, DRAFT.REFERENCE).map((x) => x.id);
  const snapshot = snapshotStreams(rng);
  const wrestlers0 = Object.fromEntries(list.map((x) => [x.id, x]));
  const g = opts.typicalWeeklyGain ?? measureTypicalWeeklyGain(assemble(identity, c, {
    staff, characters, wrestlers: wrestlers0, estimates: mixed ? estimates0 : book.snapshot(), rng: snapshot, nextCharacterSeq: seq, allowance,
  }, reference), c, opts.observeWarmup);
  if (!Number.isFinite(g) || g < 0) throw new Error(`generateDraftPool: typicalWeeklyGain must be ≥ 0, got ${g}`);
  const pct = rankPercentiles(list.map((w) => ({ id: w.id, score: cardRankScore(w) })));
  const wrestlers = Object.freeze(Object.fromEntries(list.map((w) => [w.id, Object.freeze({ ...w, starPower: 200 * g * (pct[w.id] ?? 0) })])));

  const candidates = ranked.map((x) => Object.freeze({ id: x.id, tier: tierOf(cardRankScore(x), cuts), charge: chargeFor(x, allowance), score: cardRankScore(x), ...(mixed ? { division: div(x.id) } : {}) }));
  const parts = {
    identity: Object.freeze({ ...identity }),
    candidates: Object.freeze(candidates),
    characters: Object.freeze(characters.map((ch) => Object.freeze(ch))),
    wrestlers,
    staff: Object.freeze(staff),
    estimates: Object.freeze(mixed ? estimates0 : book.snapshot()),
    rng: snapshot,
    nextCharacterSeq: seq,
    allowance,
    typicalWeeklyGain: g,
    ...(mixed ? { divisions: MIXED.DIVISIONS, reference: Object.freeze(reference) } : {}),
    ...(recipe === 4 ? { specialists: Object.freeze(specialists.map((x) => Object.freeze(x))) } : {}),
  };
  // How many of a mixed pool's women the closest-miss fallback placed: a record for the harness, outside the print.
  const record = mixed ? { womenFallbacks } : {};
  return Object.freeze({ ...parts, ...record, version: recipe, fingerprint: draftFingerprint(parts, recipe)! });
}

/** A veteran candidate's state from his draw: fast-forwarded through his years worked on `alignment`. */
function veteranState(v: { ch: Character; age: number; entryAge: number; derived: ReturnType<typeof deriveWrestler> }, alignment: Alignment, c: Constants, rng: RngSource): WrestlerState {
  const { ch, age, entryAge, derived } = v;
  const weeks = Math.round((age - entryAge) * 52);
  const ff = fastForwardVeteran(
    { grades: derived.grades, alignment, charisma: ch.traits.charisma.start, workEthic: ch.traits.workEthic.start, entryAgeYears: entryAge, weeks },
    c, rng,
  );
  return {
    id: ch.id, name: ch.name, alignment, grades: ff.grades, starPower: 0,
    longevity: derived.longevity, longevityStart: derived.longevity, promoterLoyalty: derived.promoterLoyalty, doBusiness: derived.doBusiness,
    refusalPrecedent: 0, status: 'prospect' as const, suspendedWeeksLeft: 0, pendingRetirement: false, pendingDeparture: false, weeksUnbooked: 0,
    careerMatches: ff.careerMatches, lifetimeAppearances: ff.careerMatches, recentNights: [5, 5, 5, 5],
  };
}

/**
 * Recipe 4's specialists (D164 step 3), from their own stream ("draft_specialists"), so the seed alone fixes them and no
 * game stream moves: 0, 1 or 2 by DRAFT_SPECIALISTS.CHANCES; each in a skill drawn evenly, chosen among the TOP
 * candidates at it who aren't specialists already, at A− or (A_CHANCE) A. Placed after the fast-forward and before the
 * tiers, so card rank prices him and the warm-up's Star Power follows.
 */
function placeSpecialists(seed: number, men: readonly WrestlerState[], into: PoolSpecialist[]): { out: WrestlerState[] } {
  const r = new RngStream(seedIndexedStream(seed, 'draft_specialists', 0));
  const u = r.nextFloat();
  const [p0, p1] = DRAFT_SPECIALISTS.CHANCES;
  const n = u < p0! ? 0 : u < p0! + p1! ? 1 : 2;
  const out = [...men];
  for (let k = 0; k < n; k++) {
    const skill = SPECIALIST_SKILLS[Math.min(SPECIALIST_SKILLS.length - 1, Math.floor(r.nextFloat() * SPECIALIST_SKILLS.length))]!;
    const taken = new Set(into.map((x) => x.id));
    const top = out.filter((x) => !taken.has(x.id)).sort((a, b) => b.grades[skill].value - a.grades[skill].value || (a.id < b.id ? -1 : 1)).slice(0, DRAFT_SPECIALISTS.TOP);
    const who = top[Math.min(top.length - 1, Math.floor(r.nextFloat() * top.length))]!;
    const value = r.nextFloat() < DRAFT_SPECIALISTS.A_CHANCE ? SPECIALIST.A : SPECIALIST.A_MINUS;
    out[out.indexOf(who)] = makeSpecialist(who, skill, value);
    into.push({ id: who.id, skill, value });
  }
  return { out };
}

/** Every other candidate by card rank within each side, faces and heels alternating, `n` in all (D143's reference). */
function balancedReference(ranked: readonly WrestlerState[], n: number): string[] {
  const side = (a: Alignment) => ranked.filter((x) => x.alignment === a);
  const pickN = (xs: readonly WrestlerState[], k: number) => [...xs.filter((_, i) => i % 2 === 0), ...xs.filter((_, i) => i % 2 === 1)].slice(0, k);
  const f = pickN(side('face'), Math.ceil(n / 2)), h = pickN(side('heel'), Math.floor(n / 2));
  const out = [...f, ...h];
  // A side too short to give its half: the rest by rank.
  for (const x of ranked) { if (out.length >= n) break; if (!out.includes(x)) out.push(x); }
  return out.map((x) => x.id);
}

type WomanSlot = keyof typeof MIXED.WOMEN;
/**
 * The mixed pool's six women (D143): curated slots with seeded variation. Draw k comes from its own stream
 * ("draft_women", k), so who fills each slot is fixed by the seed alone. A draw goes to the slot whose band her
 * card-rank score falls in, judged against the men's ranks so the pool keeps its tier sizes: a star above the 6th
 * man; a regular at or below the 6th and above the 15th; a prospect at or below the 15th. Her side is the announcer's
 * read unless that side's three are taken. Once the bands are full, or after DRAW_CAP draws, any open slot takes the
 * closest miss. Each keeps the next character number in turn.
 */
function drawWomen(seed: number, c: Constants, men: readonly WrestlerState[], seq0: number, taken: ReadonlySet<string>, announcerId: string, framing: number, cap: number) {
  const week = 0;
  const m = [...men].map(cardRankScore).sort((a, b) => b - a);
  const sixth = m[DRAFT.STARS - 1]!, fifteenth = m[DRAFT.STARS - 1 + 9]!;
  const bandOf = (s: number): WomanSlot => (s > sixth ? 'star' : s > fifteenth ? 'regular' : 'prospect');
  const distance = (s: number, slot: WomanSlot) => (slot === 'star' ? Math.max(0, sixth - s + 1e-9) : slot === 'regular' ? (s > sixth ? s - sixth : s <= fifteenth ? fifteenth - s + 1e-9 : 0) : Math.max(0, s - fifteenth));
  const open: Record<WomanSlot, number> = { ...MIXED.WOMEN };
  const sides = { face: 0, heel: 0 };
  const names = new Set(taken);
  type Drawn = { ch: Character; w: WrestlerState; estimates: ReturnType<EstimateBook['snapshot']>; slot: WomanSlot; k: number };
  const out: Drawn[] = [];
  const misses: Array<{ draw: (id: string) => Drawn; score: number; k: number }> = [];
  const total = () => open.star + open.regular + open.prospect;
  const draw = (k: number, id: string, sideCounts: { face: number; heel: number }) => {
    const r = new RngStream(seedIndexedStream(seed, 'draft_women', k));
    const name = drawWomanName(r, names);
    const ch: Character = { ...generateCharacter({ id, name, source: 'veteran', week }, r), division: 'women' };
    const age = ageAt(ch, week);
    const entryAge = Math.min(age, uniform(r, 18, 24));
    const derived = deriveWrestler(ch, age, true, r);
    const book = new EstimateBook([], r);
    const estFace = book.estimate(announcerId, id, 'face', derived.grades.face.value, framing);
    const estHeel = book.estimate(announcerId, id, 'heel', derived.grades.heel.value, framing);
    let side: Alignment = estFace > estHeel ? 'face' : estHeel > estFace ? 'heel' : sideCounts.face <= sideCounts.heel ? 'face' : 'heel';
    if (side === 'face' && sideCounts.face >= MIXED.FACES) side = 'heel';
    else if (side === 'heel' && sideCounts.heel >= MIXED.HEELS) side = 'face';
    const w = veteranState({ ch, age, entryAge, derived }, side, c, r);
    return { ch, w, estimates: book.snapshot(), slot: bandOf(cardRankScore(w)), k };
  };
  for (let k = 0; k < cap && total() > 0; k++) {
    const id = characterId(seq0 + out.length);
    const x = draw(k, id, sides);
    if (open[x.slot] > 0) {
      open[x.slot]--; sides[x.w.alignment]++; names.add(x.ch.name); out.push(x);
    } else misses.push({ draw: (id2) => draw(k, id2, sides), score: cardRankScore(x.w), k });
  }
  // The closest misses fill what the bands didn't (a draw is redrawn under its new id, so it's the same woman).
  const banded = out.length;
  for (const slot of ['star', 'regular', 'prospect'] as const) {
    while (open[slot] > 0) {
      const best = misses.filter((x) => !out.some((o) => o.k === x.k)).sort((a, b) => distance(a.score, slot) - distance(b.score, slot) || a.k - b.k)[0];
      if (!best) throw new Error('generateDraftPool: no woman candidate left for an open slot');
      const x = best.draw(characterId(seq0 + out.length));
      open[slot]--; sides[x.w.alignment]++; names.add(x.ch.name); out.push({ ...x, slot });
    }
  }
  return { out, fallbacks: out.length - banded };
}

/** Opening deals use the same market as withEconomy: no shows and zero Prestige, whoever is picked. */
export function draftTerms(pool: DraftPool, economy: Economy, c?: Constants, openingPay?: CareerOpening['openingPay'], share?: GateShare): Readonly<Record<string, OpeningTerms>> {
  const t = payrollOf(economy, c), market = marketFactor(null, 0, t);
  const chars = new Map(pool.characters.map(ch => [ch.id, ch]));
  const seed = pool.identity.seed;
  return Object.freeze(Object.fromEntries(pool.candidates.map(({ id }) => {
    // Trade once at the reference share before applying the selected guarantee scale.
    const ask = worthOf(seed, pool.wrestlers[id]!, chars.get(id)!, market, t, share === undefined ? undefined : SHARE.DEFAULT);
    const terms = economy.version === 2 && openingPay === 'trade-v1'
      ? tradeTerms(ask, new RngStream(seedKeyedStream(seed, 'opening_terms', id)).nextFloat(), share === undefined ? undefined : 'share')
      : ask;
    if (share === undefined) return [id, terms];
    const at40 = { guarantee: terms.guarantee, ...(terms.traded ? { traded: terms.traded } : {}) };
    return [id, { ...terms, at40, guarantee: guaranteeAt(at40.guarantee, share) }];
  })));
}

/** Economy 2 counts all contracts, including the bench, against one limit. */
export interface DraftContracts {
  readonly terms: Readonly<Record<string, OpeningTerms>>;
  readonly limit: number;
}

export function draftContracts(pool: DraftPool, c: Constants, economy?: Economy | null, openingPay?: CareerOpening['openingPay'], share?: GateShare): DraftContracts | undefined {
  return economy?.version === 2 ? { terms: draftTerms(pool, economy, c, openingPay, share), limit: share ?? c.CONTRACT_POINT_CAP } : undefined;
}

export function draftPoints(contracts: DraftContracts, picks: readonly string[]): number {
  return sumPoints(picks.map(id => contracts.terms[id]!.points));
}

/** Why a draft can't be used, or null if it can. Older drafts still use the opening allowance and size ceiling. */
export function draftProblem(pool: Pick<DraftPool, 'candidates' | 'allowance'>, picks: readonly string[], contracts?: DraftContracts): string | null {
  const byId = new Map(pool.candidates.map((x) => [x.id, x]));
  const stranger = picks.find((id) => !byId.has(id));
  if (stranger !== undefined) return `${stranger} isn't in the draft pool`;
  if (new Set(picks).size !== picks.length) return 'a wrestler is picked twice';
  if (picks.length < DRAFT.MIN) return `a roster needs at least ${DRAFT.MIN}`;
  if (contracts) {
    const points = draftPoints(contracts, picks);
    return points > contracts.limit ? `the picks commit ${points.toFixed(2)} points, over the limit of ${contracts.limit}` : null;
  }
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

/**
 * The sandbox's world from the pool and the picks. It opens with a vacant championship (D138) unless `title` is false:
 * runs drafted before titles (engine 0.18.0) rebuild without one.
 */
export function createDraftWorld(pool: DraftPool, picks: readonly string[], c: Constants, opts: { title?: boolean; economy?: Economy; style?: StyleChoice; premises?: boolean; presence?: boolean; townMemory?: boolean; styleFit?: boolean; settledMemory?: boolean | SettledTune; moves?: boolean; halls?: boolean | HallRate; admission?: boolean; finishes?: boolean; feuds?: boolean; promos?: boolean; promoEnds?: boolean; starPowerRules?: World['starPowerRules']; repeatRules?: World['repeatRules']; nightRules?: World['nightRules']; townRules?: World['townRules']; career?: CareerOpening; share?: GateShare } = {}): World {
  const { share } = opts;
  if (opts.career?.gateShare === 'share-v1') {
    if (share === undefined || !SHARES.includes(share) || opts.economy?.version !== 2) throw new Error('createDraftWorld: choose a valid gate share for direct contracts');
  } else if (share !== undefined) throw new Error('createDraftWorld: this draft has no gate share rule');
  const contracts = draftContracts(pool, c, opts.economy, opts.career?.openingPay, share);
  const problem = draftProblem(pool, picks, contracts);
  if (problem) throw new Error(`createDraftWorld: ${problem}`);
  if (!isDraftRecipe(pool.version)) throw new Error(`createDraftWorld: the pool is version ${pool.version}, this engine makes ${DRAFT_RECIPES.join(' and ')}`);
  if (draftFingerprint(pool, pool.version) !== pool.fingerprint) throw new Error('createDraftWorld: the pool doesn\'t match its fingerprint');
  const start = assemble(pool.identity, c, pool, [...picks].sort(), { title: opts.career ? false : opts.title ?? true, allowance: !contracts });
  const signed = withStyle(withEconomy(start, opts.economy, c, contracts?.terms), opts.style);
  const world = share === undefined ? signed : Object.freeze({ ...signed, promotion: Object.freeze({ ...signed.promotion!, gateShare: share }) });
  // The premise rules (D178), with the style rules; the Presence rules (slice 2) for the station that may come.
  const premised0 = opts.premises ? withPremises(world) : world;
  // The town rules (D182 release 2), with them.
  const premised1 = opts.townMemory ? withTownMemory(premised0) : premised0;
  const premised2 = opts.styleFit ? withStyleFit(premised1) : premised1;
  // The settled rules (D187), with them.
  const premised3 = opts.settledMemory ? withSettledMemory(premised2, settledTuneOf(opts.settledMemory)) : premised2;
  // The move rules (D196), with them.
  const premised4 = opts.moves ? withMoves(premised3) : premised3;
  // The hall rules (D198), with them (a rate: the harness's), and the smaller bank a year from scratch opens with.
  const opened = opts.halls || contracts ? withOpening(premised4, HALL_OPENING_CASH) : premised4;
  const premised5 = opts.halls ? withHalls(opened, opts.halls === true ? undefined : opts.halls) : opened;
  // The admission rules (D199), with them.
  const premised6 = opts.admission ? withAdmission(premised5) : premised5;
  // The finishes rules (D207), with them.
  const premised7 = opts.finishes ? withFinishes(premised6) : premised6;
  // The feud rules (D209), with them.
  const premised8 = opts.feuds ? withFeuds(premised7) : premised7;
  // The promo rules (D211), with them.
  const premised9 = opts.promos ? withPromos(premised8) : premised8;
  // The promo ends (D218), with them.
  const premised = opts.promoEnds ? withPromoEnds(premised9) : premised9;
  const walked = opts.starPowerRules ? Object.freeze({ ...premised, starPowerRules: opts.starPowerRules }) : premised;
  const rotated = opts.repeatRules ? Object.freeze({ ...walked, repeatRules: opts.repeatRules }) : walked;
  const rules = opts.nightRules ? Object.freeze({ ...rotated, nightRules: opts.nightRules }) : rotated;
  // Towns with tastes (I418): the deal replaces the circuit's two fixed crowds.
  const dealt = opts.townRules ? withTastes(rules) : rules;
  const presented = opts.presence ? withPresence(dealt) : dealt;
  if (opts.career?.market) {
    const faces = draftFaces(pool);
    const wrestlers = Object.freeze(Object.fromEntries(Object.entries(presented.wrestlers).map(([id, w]) =>
      [id, faces[id] ? Object.freeze({ ...w, face: faces[id] }) : w])));
    const { market, nextSeq } = openingCast(pool, presented.contacts, presented.nextCharacterSeq, c);
    return Object.freeze({ ...presented, wrestlers, career: opts.career, outside: market, nextCharacterSeq: nextSeq });
  }
  return opts.career ? Object.freeze({ ...presented, career: opts.career }) : presented;
}

/**
 * A draft world from the pool's parts and a roster. The opening adds the undrafted on their schedule, the booker's
 * estimates and any title or allowance. The warm-up's reference world needs none of them.
 */
function assemble(identity: RunIdentity, c: Constants, p: Pick<DraftPool, 'staff' | 'characters' | 'wrestlers' | 'estimates' | 'rng' | 'nextCharacterSeq' | 'allowance'> & { candidates?: readonly DraftCandidate[]; divisions?: Divisions }, roster: readonly string[], opening?: { title: boolean; allowance: boolean }): World {
  const week = 0;
  const rng = openStreams(p.rng);
  const picked = new Set(roster);
  const wrestlers = Object.values(p.wrestlers).map((w) => ({ ...w, status: picked.has(w.id) ? 'active' as const : 'prospect' as const }));
  const rosterW = wrestlers.filter((w) => picked.has(w.id));
  const spent = opening?.allowance ? roster.reduce((s, id) => s + chargeFor(p.wrestlers[id]!, p.allowance), 0) : 0;
  const promotion: Promotion = {
    id: 'P1', name: `${STANDARD_LOOP[0]!.name} Wrestling`, staff: p.staff, roster: [...roster].sort(),
    cash: toCents(c.STARTING_CASH), dials: { production: 'normal', promotion: 'normal' }, ticketPrice: cents(toCents(c.PRICE_REF)),
    prestige: 0, rosterPrecedent: 0, eventBudget: null, lastTentpole: null, profile: HARBOR_CITY_PROFILE,
    ...(opening?.allowance ? { allowance: Object.freeze({ ...p.allowance, left: cents(p.allowance.left - spent), charged: Object.freeze(Object.fromEntries(roster.map((id) => [id, chargeFor(p.wrestlers[id]!, p.allowance)]))) }) } : {}),
    ...(opening?.title ? { title: newTitle() } : {}),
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
  if (opening) {
    const bk = p.staff.booker, skill = bk.grades.talentEvaluation / 100;
    for (const w of [...rosterW].sort((a, b) => (a.id < b.id ? -1 : 1))) estimateGrades(book, bk.id, w, skill);
    for (const r of relationships) if (r.heat && picked.has(r.a) && picked.has(r.b)) estimateHeatBase(book, bk.id, r, bk.grades.matchMaking);
  }

  // The undrafted: in the talent pool, leaving one by one, best first, from LEAVE_FROM to LEAVE_TO (each leaves at
  // arrivedWeek + UNSIGNED_WEEKS, the pool's own rule).
  const order = (p.candidates ?? []).filter((x) => !picked.has(x.id)).map((x) => x.id);
  const span = DRAFT.LEAVE_TO - DRAFT.LEAVE_FROM;
  const talentPool: PoolEntry[] = opening ? order.map((id, k) => ({ id, arrivedWeek: DRAFT.LEAVE_FROM + (order.length > 1 ? Math.round((k * span) / (order.length - 1)) : 0) - c.UNSIGNED_WEEKS })) : [];
  const inWorld = new Set([...roster, ...talentPool.map((e) => e.id)]);

  return createWorld(identity, {
    week, contacts, towns: STANDARD_LOOP,
    characters: p.characters.filter((ch) => ch.source === 'staff' || inWorld.has(ch.id)),
    wrestlers: wrestlers.filter((w) => inWorld.has(w.id)),
    promotion, talentPool, estimates: book.snapshot(), relationships, rng: snapshotStreams(rng), nextCharacterSeq: p.nextCharacterSeq,
    ...(opening && p.divisions ? { divisions: p.divisions } : {}),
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
 * Economy 2 keeps the same mix where possible. Swap the dearest pick for the best cheaper candidate until it fits.
 */
export function officeDraft(pool: Pick<DraftPool, 'candidates' | 'allowance' | 'wrestlers'>, strategy: DraftStrategy, contracts?: DraftContracts): string[] {
  const picks = preferredDraft(pool, strategy);
  if (!contracts) return picks;
  const cost = (id: string) => contracts.terms[id]!.points;
  while (draftPoints(contracts, picks) > contracts.limit) {
    const dear = picks.reduce((a, b) => cost(a) > cost(b) ? a : b);
    const cheaper = pool.candidates.find(x => !picks.includes(x.id) && cost(x.id) < cost(dear));
    if (cheaper) picks[picks.indexOf(dear)] = cheaper.id;
    else if (picks.length > DRAFT.MIN) picks.splice(picks.indexOf(dear), 1);
    else throw new Error('The contract points cannot cover a minimum roster');
  }
  return picks.sort();
}

function preferredDraft(pool: Pick<DraftPool, 'candidates' | 'allowance' | 'wrestlers'>, strategy: DraftStrategy): string[] {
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
  if (strategy === 'booker' && pool.candidates.some((x) => x.division === 'women')) return mixedBookerDraft(pool);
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

/**
 * The Booker's picks in a mixed pool (D143): 4 women (1 star, 2 regulars, 1 prospect, two faces and two heels: the
 * best-ranked set that balances) and 10 men (2 stars, 3 regulars, 5 prospects, each pick taking the side the men have
 * fewer of), $33,500 of the $35,000. A tier short of women is filled from the next one down, then up. Should the set
 * run over the allowance, the dearest man is swapped for the best cheaper one until it fits.
 */
function mixedBookerDraft(pool: Pick<DraftPool, 'candidates' | 'allowance' | 'wrestlers'>): string[] {
  const side = (x: DraftCandidate) => pool.wrestlers[x.id]!.alignment;
  const tiers = ['star', 'regular', 'prospect'] as const;
  const women = pool.candidates.filter((x) => x.division === 'women');
  const men = pool.candidates.filter((x) => x.division !== 'women');
  // Women: every way to take the tier counts (short tiers borrowing from the next), best ranks first; the first that
  // balances wins, else the closest to balance.
  const want = { ...MIXED.BOOKER_WOMEN };
  const n = want.star + want.regular + want.prospect;
  const rank = new Map(pool.candidates.map((x, k) => [x.id, k]));
  const byTier = (t: DraftTier) => women.filter((x) => x.tier === t);
  const combos: DraftCandidate[][] = [];
  const choose = (xs: readonly DraftCandidate[], k: number, from = 0, acc: DraftCandidate[] = []): DraftCandidate[][] => {
    if (acc.length === k) return [acc];
    const out: DraftCandidate[][] = [];
    for (let i = from; i < xs.length; i++) out.push(...choose(xs, k, i + 1, [...acc, xs[i]!]));
    return out;
  };
  {
    // Counts per tier, borrowing from the next tier down (then up) when a tier is short.
    const have = { star: byTier('star').length, regular: byTier('regular').length, prospect: byTier('prospect').length };
    const take = { star: Math.min(want.star, have.star), regular: Math.min(want.regular, have.regular), prospect: Math.min(want.prospect, have.prospect) };
    let short = n - take.star - take.regular - take.prospect;
    for (const t of ['regular', 'prospect', 'star'] as const) { const more = Math.min(short, have[t] - take[t]); take[t] += more; short -= more; }
    const parts = tiers.map((t) => choose(byTier(t), take[t]));
    for (const a of parts[0]!) for (const b of parts[1]!) for (const cc of parts[2]!) combos.push([...a, ...b, ...cc]);
  }
  const imbalance = (xs: readonly DraftCandidate[]) => Math.abs(xs.filter((x) => side(x) === 'face').length * 2 - xs.length);
  const key = (xs: readonly DraftCandidate[]) => xs.map((x) => rank.get(x.id)!).sort((a, b) => a - b);
  const better = (a: readonly DraftCandidate[], b: readonly DraftCandidate[]) => {
    const d = imbalance(a) - imbalance(b);
    if (d !== 0) return d < 0;
    const ka = key(a), kb = key(b);
    for (let i = 0; i < ka.length; i++) if (ka[i] !== kb[i]) return ka[i]! < kb[i]!;
    return false;
  };
  let w: DraftCandidate[] = [];
  for (const x of combos) if (w.length === 0 || better(x, w)) w = x;
  // Men: by tier, best rank first, each pick taking the side the whole roster has fewer of when both are open.
  const out = [...w];
  for (const t of tiers) {
    const xs = men.filter((x) => x.tier === t && !out.includes(x));
    for (let k = 0; k < MIXED.BOOKER_MEN[t]; k++) {
      const faces = out.filter((x) => side(x) === 'face').length, heels = out.length - faces;
      const prefer = faces <= heels ? 'face' : 'heel';
      const x = xs.find((y) => side(y) === prefer && !out.includes(y)) ?? xs.find((y) => !out.includes(y));
      if (x) out.push(x);
    }
  }
  // Fit the allowance: swap the dearest man for the best cheaper one not taken.
  const spent = () => out.reduce((s2, x) => s2 + x.charge, 0);
  for (let guard = 0; spent() > pool.allowance.left && guard < 20; guard++) {
    const dear = out.filter((x) => x.division !== 'women').sort((a, b) => b.charge - a.charge || rank.get(b.id)! - rank.get(a.id)!)[0];
    const cheaper = dear && men.find((y) => !out.includes(y) && y.charge < dear.charge);
    if (!dear || !cheaper) break;
    out[out.indexOf(dear)] = cheaper;
  }
  return out.map((x) => x.id).sort();
}

/**
 * What a mixed roster can book (D143's injury cover, shown and recommended, not enforced): legal pairs by division,
 * the most bouts a show can use, and what one absence in each division leaves. A roster without divisions counts as
 * all men.
 */
export interface DraftCover {
  readonly men: number;
  readonly women: number;
  /** floor(men / 2) + floor(women / 2). */
  readonly pairs: number;
  /** The most bouts a show uses (MAX_CARD_MATCHES). */
  readonly showBouts: number;
  /** Bouts each division can still form with one of its own unavailable. */
  readonly menBoutsOneOut: number;
  readonly womenBoutsOneOut: number;
}
export function draftCover(divisions: readonly Division[], maxCardMatches: number): DraftCover {
  const men = divisions.filter((d) => d !== 'women').length, women = divisions.length - men;
  return {
    men, women, pairs: Math.floor(men / 2) + Math.floor(women / 2), showBouts: maxCardMatches,
    menBoutsOneOut: Math.floor(Math.max(0, men - 1) / 2), womenBoutsOneOut: Math.floor(Math.max(0, women - 1) / 2),
  };
}

/** The world with its promotion's opening cash set (dollars): a year from scratch under the hall rules (D198). */
function withOpening(world: World, dollars: number): World {
  return Object.freeze({ ...world, promotion: Object.freeze({ ...world.promotion!, cash: toCents(dollars) }) });
}

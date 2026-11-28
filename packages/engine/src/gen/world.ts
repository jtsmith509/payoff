import type { Constants } from '@payoff/constants';
import { defineEntry } from '../registry/types';
import { EstimateBook } from '../core/belief';
import { cents, toCents } from '../core/money';
import { openStreams, seedStreams, snapshotStreams } from '../core/rng';
import { assignDebutAlignments } from '../ai/announcer';
import type { Character, OwnerArchetype, Promotion, WrestlerState } from '../model/types';
import type { RunIdentity } from '../model/run-identity';
import { createWorld, type World } from '../model/world';
import { ageAt, generateCharacter, uniform } from './character';
import { deriveAnnouncer, deriveBooker, deriveOwner, deriveWrestler } from './derive';
import { drawName } from './names';
import { STANDARD_LOOP } from './towns';
import { fastForwardVeteran } from './veteran';
import { byKey, employees, ensureRelationships } from '../rel/employment';

/**
 * The starting world (brief §1: one promotion, five towns, a roster, staff, a
 * talent pool), generated from the run identity's seed. Pure and deterministic.
 *
 * Order and streams:
 *  1. staff: owner, booker, announcer (talent): character, years in business U(2, 20),
 *     owner archetype uniform over the four  [override O26]
 *  2. veterans, STARTING_ROSTER_SIZE of them (talent): character; entry age U(18, 24);
 *     grades derived at entry age (Longevity uses current age)  [override O28]
 *  3. debut alignments from the announcer's estimates of entry Face/Heel (belief), §7.3
 *  4. fast-forward each veteran through his years worked (development)
 *  5. veteran Star Power = 200 × typical_weekly_gain × card_rank_percentile (O9)
 *  6. promotion: standard loop, STARTING_CASH, PRICE_REF, dials normal; empty talent pool
 *  7. relationships among everyone employed together (relationship), spec §3.1
 */
export const OWNER_ARCHETYPES: readonly OwnerArchetype[] = ['old_schooler', 'money_man', 'showman', 'expansionist'];
export const STANDARD_SCENARIO = 'standard-1950s';

export interface GenerateOptions {
  /**
   * typical_weekly_gain for veteran Star Power (O9). It is measured by a warm-up
   * run once the match, attendance and Star Power formulas exist (steps 5–7);
   * until then the default is 0, so veterans start with no Star Power [O30].
   */
  readonly typicalWeeklyGain?: number;
}

/** "Competent" owner (spec §12): Business Sense ≥ 50, read from the trait ceiling like every staff trait (D28). */
export function isCompetentOwner(owner: Pick<Character, 'traits'>): boolean {
  return owner.traits.businessSense.ceiling >= 50;
}

const pad = (n: number): string => `C${String(n).padStart(4, '0')}`;

/** Card-rank score for O9's percentile: mean of Physicality, Persona, Storytelling and the active alignment grade [override O30]. */
export function cardRankScore(w: Pick<WrestlerState, 'grades' | 'alignment'>): number {
  const g = w.grades;
  return (g.physicality.value + g.persona.value + g.storytelling.value + (w.alignment === 'face' ? g.face.value : g.heel.value)) / 4;
}

/** Percentile of each ID by score: 0 = lowest, 1 = highest; ties share the lower rank's position by ID order. */
export function rankPercentiles(scores: ReadonlyArray<{ id: string; score: number }>): Record<string, number> {
  const sorted = [...scores].sort((a, b) => a.score - b.score || (a.id < b.id ? -1 : 1));
  const n = sorted.length;
  return Object.fromEntries(sorted.map((x, i) => [x.id, n === 1 ? 1 : i / (n - 1)]));
}

export function generateWorld(identity: RunIdentity, c: Constants, opts: GenerateOptions = {}): World {
  const week = 0;
  const rng = openStreams(seedStreams(identity.seed));
  const names = new Set<string>();
  let seq = 1;
  const characters: Character[] = [];
  const newCharacter = (source: Character['source']): Character => {
    const name = drawName(rng.talent, names);
    names.add(name);
    const ch = generateCharacter({ id: pad(seq++), name, source, week }, rng.talent);
    characters.push(ch);
    return ch;
  };

  // 1. staff
  const ownerCh = newCharacter('staff');
  const bookerCh = newCharacter('staff');
  const announcerCh = newCharacter('staff');
  const years = [uniform(rng.talent, 2, 20), uniform(rng.talent, 2, 20), uniform(rng.talent, 2, 20)] as const;
  const archetype = OWNER_ARCHETYPES[Math.min(OWNER_ARCHETYPES.length - 1, Math.floor(rng.talent.nextFloat() * OWNER_ARCHETYPES.length))]!;
  const announcerGrades = deriveAnnouncer(announcerCh, years[2]);

  // 2. veterans
  const n = c.STARTING_ROSTER_SIZE;
  if (n < 2 * c.MIN_CARD_MATCHES) throw new Error(`generateWorld: a starting roster of ${n} can't fill a ${c.MIN_CARD_MATCHES}-match card`);
  const vets = Array.from({ length: n }, () => {
    const ch = newCharacter('veteran');
    const age = ageAt(ch, week);
    const entryAge = Math.min(age, uniform(rng.talent, 18, 24));
    const derived = deriveWrestler(ch, age, true, rng.talent);
    return { ch, age, entryAge, derived };
  });

  // 3. debut alignments from the announcer's estimates (§1.6, §7.3)
  const book = new EstimateBook({}, rng.belief);
  const framing = announcerGrades.framing / 100;
  const alignment = assignDebutAlignments(
    vets.map(({ ch, derived }) => ({
      id: ch.id,
      estFace: book.estimate(announcerCh.id, ch.id, 'face', derived.grades.face.value, framing),
      estHeel: book.estimate(announcerCh.id, ch.id, 'heel', derived.grades.heel.value, framing),
    })),
  );

  // 4. fast-forward
  const wrestlers: WrestlerState[] = vets.map(({ ch, age, entryAge, derived }) => {
    const weeks = Math.round((age - entryAge) * 52);
    const ff = fastForwardVeteran(
      { grades: derived.grades, alignment: alignment[ch.id]!, charisma: ch.traits.charisma.start, workEthic: ch.traits.workEthic.start, entryAgeYears: entryAge, weeks },
      c,
      rng.development,
    );
    return {
      id: ch.id,
      name: ch.name,
      alignment: alignment[ch.id]!,
      grades: ff.grades,
      starPower: 0,
      longevity: derived.longevity,
      longevityStart: derived.longevity,
      promoterLoyalty: derived.promoterLoyalty,
      doBusiness: derived.doBusiness,
      refusalPrecedent: 0,
      status: 'active',
      pendingRetirement: false,
      careerMatches: ff.careerMatches,
      lifetimeAppearances: ff.careerMatches,
    };
  });

  // 5. veteran Star Power (O9)
  const g = opts.typicalWeeklyGain ?? 0;
  if (!Number.isFinite(g) || g < 0) throw new Error(`generateWorld: typicalWeeklyGain must be ≥ 0, got ${g}`);
  const pct = rankPercentiles(wrestlers.map((w) => ({ id: w.id, score: cardRankScore(w) })));
  const roster = wrestlers.map((w) => ({ ...w, starPower: 200 * g * pct[w.id]! }));

  // 6. promotion
  const promotion: Promotion = {
    id: 'P1',
    name: `${STANDARD_LOOP[0]!.name} Wrestling`,
    staff: {
      owner: { id: ownerCh.id, archetype, yearsInBusiness: years[0], grades: deriveOwner(ownerCh, years[0]) },
      booker: { id: bookerCh.id, yearsInBusiness: years[1], grades: deriveBooker(bookerCh, years[1]) },
      announcer: { id: announcerCh.id, yearsInBusiness: years[2], grades: announcerGrades },
    },
    roster: roster.map((w) => w.id),
    cash: toCents(c.STARTING_CASH),
    dials: { production: 'normal', promotion: 'normal' },
    ticketPrice: cents(toCents(c.PRICE_REF)),
    prestige: 0,
  };

  // 7. relationships at shared employment (§3.1)
  const byId = Object.fromEntries(characters.map((ch) => [ch.id, ch]));
  const wById = Object.fromEntries(roster.map((w) => [w.id, w]));
  const relationships = [...ensureRelationships(new Map(), employees(promotion), byId, wById, week, rng.relationship).values()].sort(byKey);

  return createWorld(identity, {
    week,
    towns: STANDARD_LOOP,
    characters,
    wrestlers: roster,
    promotion,
    talentPool: [],
    estimates: book.toRecord(),
    relationships,
    rng: snapshotStreams(rng),
    nextCharacterSeq: seq,
  });
}

export const startingWorldEntry = defineEntry<{ seed: number }, { roster: number; staff: number; cash: number; price: number; towns: number }>({
  id: 'gen.world.start',
  specSection: '2.2',
  description: 'Generates the starting territory from the seed: fixed staff, a veteran roster with debut alignments and fast-forwarded careers, five towns, starting cash and price.',
  formulaText: [
    'staff: 3 characters (owner, booker, announcer); years in business U(2, 20); owner archetype uniform  [override O26]',
    'roster: STARTING_ROSTER_SIZE veterans [override O25]; grades at entry age U(18, 24); debut alignments (§7.3); fast-forward (§2.2)',
    'Star Power = 200 × typical_weekly_gain × card_rank_percentile  [override O9; gain 0 until step 7, O30]',
    'towns: the standard loop [override O27]; cash STARTING_CASH; price PRICE_REF; dials normal; talent pool empty',
  ].join('\n'),
  constants: ['STARTING_ROSTER_SIZE', 'STARTING_CASH', 'PRICE_REF'],
  compute: ({ seed }: { seed: number }, c: Constants) => {
    const w = generateWorld({ seed, scenarioId: STANDARD_SCENARIO, engineVersion: 'n/a', rulesetVersion: 'n/a', constantsHash: 'n/a' }, c);
    return { roster: w.promotion!.roster.length, staff: 3, cash: w.promotion!.cash, price: w.promotion!.ticketPrice, towns: w.towns.length };
  },
  boundaryCases: [
    { input: { seed: 1 }, expected: { roster: 14, staff: 3, cash: 1_000_000, price: 150, towns: 5 }, note: 'seed 1: 14 veterans, 3 staff, $10,000, $1.50, five towns' },
    { input: { seed: 2 ** 40 }, expected: (o) => o.roster === 14 && o.cash === 1_000_000, note: 'a large seed works the same way' },
  ],
});

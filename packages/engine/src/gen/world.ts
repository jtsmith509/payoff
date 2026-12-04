import { withEconomy } from '../econ/payroll';
import { HARBOR_CITY_PROFILE } from './identity';
import type { Constants } from '@payoff/constants';
import { defineEntry } from '../registry/types';
import { EstimateBook } from '../core/belief';
import { cents, toCents } from '../core/money';
import { STREAM_NAMES, openStreams, seedStream, seedStreams, snapshotStreams, type RngStates, type RngStreamState, type StreamName } from '../core/rng';
import { assignDebutAlignments } from '../ai/announcer';
import { divisionOf, type Character, type OwnerArchetype, type Promotion, type WrestlerState } from '../model/types';
import type { RunIdentity } from '../model/run-identity';
import { createWorld, type Economy, type World } from '../model/world';
import { ageAt, characterId, generateCharacter, uniform } from './character';
import { deriveAnnouncer, deriveBooker, deriveOwner, deriveWrestler } from './derive';
import { drawName } from './names';
import { STANDARD_LOOP } from './towns';
import { fastForwardVeteran } from './veteran';
import { generateContacts, tieWrestler } from '../info/contacts';
import { byKey, employees, ensureRelationships } from '../rel/employment';
import { tick } from '../sim/tick';
import { DEFAULT_HOOKS, FIXED_OWNER, type SimHooks } from '../sim/hooks';
import { positionLabel } from '../sim/card';
import { tOpt } from '../match/quality';
import { billedName } from './ring';
import type { Card, MatchBooking } from '../model/types';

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
 *  8. outside offices, CONTACT_OFFICES of them, and each veteran's tie to the one he worked for (info) [override O91]
 */
export const OWNER_ARCHETYPES: readonly OwnerArchetype[] = ['old_schooler', 'money_man', 'showman', 'expansionist'];
export const STANDARD_SCENARIO = 'standard-1950s';

export interface GenerateOptions {
  /**
   * typical_weekly_gain for veteran Star Power (O9). Omitted: measured by the
   * warm-up run (`measureTypicalWeeklyGain`). Pass a value to skip the warm-up.
   */
  readonly typicalWeeklyGain?: number;
  /** The pay rules (D156): omitted is the legacy economy, which leaves the world exactly as before. */
  readonly economy?: Economy;
}

/** "Competent" owner (spec §12): Business Sense ≥ 50, read from the trait ceiling like every staff trait (D28). */
export function isCompetentOwner(owner: Pick<Character, 'traits'>): boolean {
  return owner.traits.businessSense.ceiling >= 50;
}

const pad = characterId;

export { cardRankScore } from './rank';
import { cardRankScore } from './rank';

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
  const book = new EstimateBook([], rng.belief);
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
      suspendedWeeksLeft: 0,
      pendingRetirement: false,
      pendingDeparture: false,
      weeksUnbooked: 0,
      careerMatches: ff.careerMatches,
      lifetimeAppearances: ff.careerMatches,
      recentNights: [5, 5, 5, 5], // veterans arrive off a full schedule [override O50]
    };
  });

  // Ring names for the starting roster (D118), from the naming stream only.
  const billed = new Set<string>();
  const roster = wrestlers.map((x) => {
    const ring = billedName(rng.naming, identity.seed, x.name, x.alignment, billed).display;
    billed.add(ring);
    return { ...x, ringName: ring };
  });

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
    rosterPrecedent: 0,
    eventBudget: null,
    lastTentpole: null,
    profile: HARBOR_CITY_PROFILE,
  };

  // 7. relationships at shared employment (§3.1)
  const byId = Object.fromEntries(characters.map((ch) => [ch.id, ch]));
  const wById = Object.fromEntries(roster.map((w) => [w.id, w]));
  const relationships = [...ensureRelationships(new Map(), employees(promotion), byId, wById, week, rng.relationship).values()].sort(byKey);

  // 8. outside offices and the veterans' ties to them [override O91]
  let contacts = generateContacts(c, rng.info, (taken) => drawName(rng.info, taken), names);
  for (const v of roster) contacts = tieWrestler(contacts, v.id, c, rng.info);

  const world = createWorld(identity, {
    week,
    contacts,
    towns: STANDARD_LOOP,
    characters,
    wrestlers: roster,
    promotion,
    talentPool: [],
    estimates: book.snapshot(),
    relationships,
    rng: snapshotStreams(rng),
    nextCharacterSeq: seq,
  });

  // 5. veteran Star Power = 200 × typical_weekly_gain × card_rank_percentile (O9, O30)
  const g = opts.typicalWeeklyGain ?? measureTypicalWeeklyGain(world, c);
  if (!Number.isFinite(g) || g < 0) throw new Error(`generateWorld: typicalWeeklyGain must be ≥ 0, got ${g}`);
  const pct = rankPercentiles(roster.map((w) => ({ id: w.id, score: cardRankScore(w) })));
  const wrestlersWithSp = Object.fromEntries(Object.entries(world.wrestlers).map(([id, w]) => [id, Object.freeze({ ...w, starPower: 200 * g * (pct[id] ?? 0) })]));
  return withEconomy(Object.freeze({ ...world, wrestlers: Object.freeze(wrestlersWithSp) }), opts.economy);
}

/** Streams for the warm-up: derived from the world seed under separate names, so the real run's streams are untouched (O9: its own fixed seed derivation). */
function warmupStreams(seed: number): RngStates {
  const out = {} as Record<StreamName, RngStreamState>;
  for (const name of STREAM_NAMES) out[name] = seedStream(seed, `warmup_${name}`);
  return Object.freeze(out);
}

/**
 * The O9 warm-up: run the generated world for VETERAN_WARMUP_WEEKS discarded
 * weeks with the real match model and draw, a fixed price and roster, booked by card rank (faces vs heels,
 * best pair in the main event, clean finishes, optimal lengths). Returns the main
 * event pair's average weekly Star Power gain from performances (transfers excluded).
 */
export function measureTypicalWeeklyGain(world: World, c: Constants, observe?: (r: ReturnType<typeof tick>) => void): number {
  const mains: Array<readonly [string, string] | null> = [];
  // A mixed world (D143) books each division apart: a pair is legal only within one.
  const mixed = Object.values(world.characters).some((ch) => ch.division !== undefined);
  const division = (id: string) => divisionOf(world.characters[id]);
  const bookCards: SimHooks['bookCards'] = ({ calendar, view }) => {
    const byRank = (ids: string[]) => ids.sort((a, b) => cardRankScore(world.wrestlers[b]!) - cardRankScore(world.wrestlers[a]!) || (a < b ? -1 : 1));
    // Faces against heels by rank first; then, if the card is still short, same-alignment pairs from those left
    // (the legal-card fallback, spec §7.2), so a lopsided roster still books a legal card (Codex review #5).
    const pairsOf = (roster: typeof view.roster): Array<readonly [string, string]> => {
      const faces = byRank(roster.filter((r) => r.alignment === 'face').map((r) => r.id));
      const heels = byRank(roster.filter((r) => r.alignment === 'heel').map((r) => r.id));
      const opposite = Math.min(c.MAX_CARD_MATCHES, faces.length, heels.length);
      const out: Array<readonly [string, string]> = Array.from({ length: opposite }, (_, k) => [faces[k]!, heels[k]!] as const);
      const rest = byRank([...faces.slice(opposite), ...heels.slice(opposite)]);
      for (let k = 0; out.length < c.MAX_CARD_MATCHES && k + 1 < rest.length; k += 2) out.push([rest[k]!, rest[k + 1]!] as const);
      return out;
    };
    // Mixed: each division's legal pairs, ranked together by the pair's mean card rank (best first), the card's
    // worth kept. Otherwise exactly as before.
    const pairScore = ([a, b]: readonly [string, string]) => (cardRankScore(world.wrestlers[a]!) + cardRankScore(world.wrestlers[b]!)) / 2;
    const ranked = mixed
      ? (['men', 'women'] as const).flatMap((d) => pairsOf(view.roster.filter((r) => division(r.id) === d)))
        .sort((x, y) => pairScore(y) - pairScore(x) || (x[0] < y[0] ? -1 : 1)).slice(0, c.MAX_CARD_MATCHES)
      : pairsOf(view.roster);
    const n = ranked.length;
    const pairs = ranked.reverse(); // running order: weakest pair opens
    const mk = (id: string, kind: Card['kind']): Card => ({
      id, kind,
      matches: pairs.map(([a, b], k): MatchBooking => ({ id: `${id}-${k + 1}`, wrestlers: [a, b], plannedWinner: a, finish: 'clean', minutes: Math.round(tOpt(positionLabel(k, n))) })),
    });
    mains.push(n > 0 ? pairs[n - 1]! : null);
    const loop = mk(`WU${calendar.week}-L`, 'loop');
    return calendar.isBigShowWeek ? { loop, big: mk(`WU${calendar.week}-B`, calendar.isTentpole ? 'tentpole' : 'big') } : { loop };
  };
  // A mixed warm-up's substitute comes from the absent wrestler's own division (D143).
  const chooseSubstitute: SimHooks['chooseSubstitute'] = (input) => DEFAULT_HOOKS.chooseSubstitute({ ...input, candidates: input.candidates.filter((x) => division(x.id) === division(input.outId)) });
  let w: World = { ...world, rng: warmupStreams(world.identity.seed) };
  const gains: number[] = [];
  for (let k = 0; k < c.VETERAN_WARMUP_WEEKS && w.status === 'running'; k++) {
    // No refusals in the warm-up: it measures an ordinary week's gain, so no broken finish (and none of its handling) can reach the starting world.
    const r = tick(w, { constants: c, hooks: { ...DEFAULT_HOOKS, ownerDecisions: FIXED_OWNER, bookCards, refusalCheck: () => ({ refused: false }), ...(mixed ? { chooseSubstitute } : {}) } });
    observe?.(r);
    const main = mains[mains.length - 1];
    if (main) gains.push(((r.summary.starPower[main[0]]?.gain ?? 0) + (r.summary.starPower[main[1]]?.gain ?? 0)) / 2); // no card, no main event
    w = r.world;
  }
  return gains.length ? gains.reduce((x, y) => x + y, 0) / gains.length : 0;
}

export const startingWorldEntry = defineEntry<{ seed: number }, { roster: number; staff: number; cash: number; price: number; towns: number }>({
  id: 'gen.world.start',
  specSection: '2.2',
  description: 'Generates the starting territory from the seed: fixed staff, a veteran roster with debut alignments and fast-forwarded careers, five towns, starting cash and price.',
  formulaText: [
    'staff: 3 characters (owner, booker, announcer); years in business U(2, 20); owner archetype uniform  [override O26]',
    'roster: STARTING_ROSTER_SIZE veterans [override O25]; grades at entry age U(18, 24); debut alignments (§7.3); fast-forward (§2.2)',
    'Star Power = 200 × typical_weekly_gain × card_rank_percentile;  gain = the main-event pair\'s mean weekly gain over a discarded VETERAN_WARMUP_WEEKS warm-up  [override O9]',
    'towns: the standard loop [override O27]; cash STARTING_CASH; price PRICE_REF; dials normal; talent pool empty',
  ].join('\n'),
  constants: ['STARTING_ROSTER_SIZE', 'STARTING_CASH', 'PRICE_REF', 'VETERAN_WARMUP_WEEKS'],
  compute: ({ seed }: { seed: number }, c: Constants) => {
    const w = generateWorld({ seed, scenarioId: STANDARD_SCENARIO, engineVersion: 'n/a', rulesetVersion: 'n/a', constantsHash: 'n/a' }, c, { typicalWeeklyGain: 0 });
    return { roster: w.promotion!.roster.length, staff: 3, cash: w.promotion!.cash, price: w.promotion!.ticketPrice, towns: w.towns.length };
  },
  boundaryCases: [
    { input: { seed: 1 }, expected: { roster: 14, staff: 3, cash: 10_000_000, price: 150, towns: 5 }, note: 'seed 1: 14 veterans, 3 staff, $100,000 (STARTING_CASH, O102), $1.50, five towns' },
    { input: { seed: 2 ** 40 }, expected: (o) => o.roster === 14 && o.cash === 10_000_000, note: 'a large seed works the same way' },
  ],
});

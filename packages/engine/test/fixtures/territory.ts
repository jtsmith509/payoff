/**
 * A tiny hand-built territory for the step-2 week fixtures (brief §6 step 2):
 * five towns, fourteen wrestlers (7 faces, 7 heels), fixed staff, fixed cards.
 * Fourteen rather than the brief's "~10" because a 6-match card needs 12
 * wrestlers and the worked week needs a spare to substitute.
 */
import { constantsHash, loadPinnedConstants, validateConstants } from '@payoff/constants';
import {
  ENGINE_VERSION,
  DEFAULT_HOOKS,
  FIXED_OWNER,
  RULESET_VERSION,
  cents,
  createWorld,
  type BookerView,
  type Card,
  type Character,
  type CardKind,
  type FinishType,
  type MatchBooking,
  type Promotion,
  type SimHooks,
  type TownInput,
  type WeekCards,
  type World,
  type WrestlerState,
} from '@payoff/engine';

/**
 * The fixture territory runs on the brief's worked-example economy: the pinned constants, with the money and
 * talent values the O101/O102 calibration retuned set back to the spec's (D107). The mechanics tests built on this
 * fixture (the worked week's hand calculations, the calendar, folding, scoring) test rules, not tuned levels; the
 * shipped economy is exercised by the 30-year regression seeds and the harness.
 */
export const C = validateConstants({
  ...loadPinnedConstants(),
  PAYOFF_PCT_LOW: 0.3, PAYOFF_PCT_NORMAL: 0.35, PAYOFF_PCT_HIGH: 0.4,
  OWNER_SKILL_PIVOT: 50, NEGOTIATION_COST_K: 0.2, NEGOTIATION_PAYOFF_K: 0, FINANCE_COST_K: 0.2,
  STARTING_CASH: 10_000, WEAR_PER_NIGHT: 0.0015, AGE_ACCEL: 0.0015, OTHER_BOOM_P: 0.15,
});
/** The shipped (pinned) constants, for tests that are about them. */
export const PINNED = loadPinnedConstants();

export const TOWNS: readonly TownInput[] = [
  { id: 'T-A', name: 'Port Quinlan', population: 400_000, capacity: 4_000 },
  { id: 'T-B', name: 'Millbrook', population: 150_000, capacity: 2_500 },
  { id: 'T-C', name: 'Fairview', population: 90_000, capacity: 1_800 },
  { id: 'T-D', name: 'Cedar Falls', population: 50_000, capacity: 1_200 },
  { id: 'T-E', name: 'Lone Pine', population: 20_000, capacity: 600 },
];

/** Fixed attendance per town for the worked week. */
export const FIXED_ATTENDANCE: Readonly<Record<string, number>> = { 'T-A': 2_400, 'T-B': 1_500, 'T-C': 1_100, 'T-D': 700, 'T-E': 380 };

const G = (value: number) => ({ value, floor: value - 15, ceiling: value + 15 });
const W = (id: string, name: string, alignment: 'face' | 'heel', starPower: number): WrestlerState => ({
  id, name, alignment, starPower,
  grades: { physicality: G(50), persona: G(50), storytelling: G(50), face: G(alignment === 'face' ? 55 : 35), heel: G(alignment === 'heel' ? 55 : 35) },
  longevity: 60, longevityStart: 60, promoterLoyalty: 50, doBusiness: 70, refusalPrecedent: 0,
  status: 'active', suspendedWeeksLeft: 0, pendingRetirement: false, pendingDeparture: false, weeksUnbooked: 0, careerMatches: 500, lifetimeAppearances: 500, recentNights: [5, 5, 5, 5],
});

export const WRESTLERS: readonly WrestlerState[] = [
  W('W01', 'Jack Dolan', 'face', 40),
  W('W02', 'Eddie Marsh', 'face', 18),
  W('W03', 'Tommy Kell', 'face', 12),
  W('W04', 'Ray Cordell', 'face', 8),
  W('W05', 'Billy Quinn', 'face', 5),
  W('W06', 'Sonny Pike', 'face', 2),
  W('W07', 'Hank Tolliver', 'face', 1),
  W('W08', 'The Sabre', 'heel', 35),
  W('W09', 'Gus Vronsky', 'heel', 16),
  W('W10', 'Rocco Bruno', 'heel', 10),
  W('W11', 'Mad Dog Mullins', 'heel', 7),
  W('W12', 'Karl Steiger', 'heel', 4),
  W('W13', 'Lefty Graves', 'heel', 2),
  W('W14', 'Big Otis', 'heel', 1),
];

/** Characters for every fixture person: all traits 50 (staff included), so relationship creation has traits to read. */
const T = { start: 50, floor: 40, ceiling: 50 };
const CH = (id: string, name: string, source: Character['source']): Character => ({
  id, name, birthWeek: -52 * 30, source, boom: null, faceLean: 0.5, heelLean: 0.5,
  traits: { athleticism: T, constitution: T, charisma: T, creativity: T, businessSense: T, workEthic: T, loyalty: T, ego: T },
});
export const CHARACTERS: readonly Character[] = [
  ...WRESTLERS.map((w) => CH(w.id, w.name, 'veteran')),
  CH('S-OWN', 'Owen Marsh', 'staff'),
  CH('S-BKR', 'Bert Kincaid', 'staff'),
  CH('S-ANN', 'Al Nolan', 'staff'),
];

export const PROMOTION: Omit<Promotion, 'prestige' | 'rosterPrecedent' | 'eventBudget' | 'lastTentpole'> = {
  id: 'P1',
  name: 'Port Quinlan Wrestling',
  staff: {
    owner: { id: 'S-OWN', archetype: 'showman', yearsInBusiness: 10, grades: { talentEvaluation: 50, negotiation: 50, promotion: 50, financialMgmt: 50, lockerRoomLeadership: 50 } },
    booker: { id: 'S-BKR', yearsInBusiness: 10, grades: { matchMaking: 50, longTermPlanning: 50, talentEvaluation: 50, crowdReading: 50, lockerRoomMgmt: 50 } },
    announcer: { id: 'S-ANN', yearsInBusiness: 10, grades: { framing: 50, sellingTheStory: 50, credibility: 50, damageControl: 50, starMaking: 50, promoterLoyalty: 50 } },
  },
  roster: WRESTLERS.map((w) => w.id),
  cash: cents(1_000_000),
  dials: { production: 'normal', promotion: 'normal' },
  ticketPrice: cents(150),
};

export interface FixtureProspect { readonly character: Character; readonly wrestler: WrestlerState; readonly arrivedWeek: number }

export function fixtureWorld(opts: { week?: number; seed?: number; wrestlers?: readonly WrestlerState[]; promotion?: Partial<Promotion>; pool?: readonly FixtureProspect[] } = {}): World {
  const wrestlers = opts.wrestlers ?? WRESTLERS;
  const pool = opts.pool ?? [];
  return createWorld(
    { seed: opts.seed ?? 1950, scenarioId: 'fixture-territory', engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(C) },
    {
      week: opts.week ?? 22, towns: TOWNS, characters: [...CHARACTERS, ...pool.map((p) => p.character)], wrestlers: [...wrestlers, ...pool.map((p) => p.wrestler)],
      promotion: { ...PROMOTION, roster: wrestlers.map((w) => w.id), ...opts.promotion },
      talentPool: pool.map((p) => ({ id: p.wrestler.id, arrivedWeek: p.arrivedWeek })),
      nextCharacterSeq: 100,
    },
  );
}

type Row = readonly [string, string, string, FinishType, number];

export function card(id: string, kind: CardKind, rows: readonly Row[]): Card {
  const matches: MatchBooking[] = rows.map(([a, b, winner, finish, minutes], i) => ({ id: `${id}-${i + 1}`, wrestlers: [a, b], plannedWinner: winner, finish, minutes }));
  return { id, kind, matches };
}

/** The worked week's loop card, in running order (opener first). Main event: Dolan (face) over Sabre (heel) by DQ. */
export const WEEK23_ROWS: readonly Row[] = [
  ['W06', 'W13', 'W06', 'clean', 8],
  ['W05', 'W12', 'W12', 'dirty', 10],
  ['W04', 'W11', 'W04', 'clean', 10],
  ['W03', 'W10', 'W10', 'dirty', 12],
  ['W02', 'W09', 'W02', 'dq', 14],
  ['W01', 'W08', 'W01', 'dq', 18],
];

/**
 * A simple deterministic test booker: pairs available faces and heels by Star
 * Power (top pair main event), up to `maxMatches`; if opposite-alignment pairs run
 * short, it fills with same-alignment pairs (spec §7.2). Big-show weeks get a big
 * card with the same pairings.
 */
export function pairingBooker(maxMatches = 6): SimHooks['bookCards'] {
  return ({ calendar, view }: { calendar: { week: number; isBigShowWeek: boolean; isTentpole: boolean }; view: BookerView }): WeekCards => {
    const bySp = (a: { starPower: number; id: string }, b: { starPower: number; id: string }) => b.starPower - a.starPower || (a.id < b.id ? -1 : 1);
    const faces = view.roster.filter((r) => r.alignment === 'face').sort(bySp);
    const heels = view.roster.filter((r) => r.alignment === 'heel').sort(bySp);
    const pairs: Array<[string, string]> = [];
    while (pairs.length < maxMatches && faces.length && heels.length) pairs.push([faces.shift()!.id, heels.shift()!.id]);
    const rest = [...faces, ...heels].sort(bySp);
    while (pairs.length < maxMatches && rest.length >= 2) pairs.push([rest.shift()!.id, rest.shift()!.id]);
    const n = pairs.length;
    const rows: Row[] = [];
    for (let i = n - 1; i >= 0; i--) rows.push([pairs[i]![0], pairs[i]![1], pairs[i]![0], i === 0 ? 'dq' : 'clean', 8 + 2 * (n - i)]);
    const loop = card(`C${calendar.week}-L`, 'loop', rows);
    if (!calendar.isBigShowWeek) return { loop };
    return { loop, big: card(`C${calendar.week}-B`, calendar.isTentpole ? 'tentpole' : 'big', rows.map(([a, b, , , m]) => [a, b, a, 'clean', m + 5] as const)) };
  };
}

/** True when the active roster can still fill a minimum card (2 × MIN_CARD_MATCHES wrestlers). Until talent arrivals (step 10), long runs end when this fails. */
export function canBook(w: World): boolean {
  return w.promotion!.roster.filter((id) => w.wrestlers[id]!.status === 'active' && !w.wrestlers[id]!.pendingRetirement).length >= 2 * C.MIN_CARD_MATCHES;
}

export function hooks(overrides: Partial<SimHooks> = {}): SimHooks {
  return {
    ...DEFAULT_HOOKS,
    ownerDecisions: FIXED_OWNER,
    bookCards: pairingBooker(),
    attendance: ({ town }) => FIXED_ATTENDANCE[town.id] ?? 0,
    ...overrides,
  };
}

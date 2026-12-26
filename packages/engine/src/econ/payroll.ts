import { loadPinnedConstants, type Constants } from '@payoff/constants';
import { gatePayoff } from './settlement';
import { defineEntry } from '../registry/types';
import { cents, toCents, type Cents } from '../core/money';
import { RngStream, seedKeyedStream } from '../core/rng';
import { traitValue } from '../rel/relationships';
import type { Character, Deal, WeekRecord, WrestlerState } from '../model/types';
import type { Economy, World } from '../model/world';
import type { Offer, TalkFacts } from './talks';

/**
 * Personal deals (D156, D157; docs/SALARY-PLAN.md). In an economy-1 world each roster wrestler holds a deal: a weekly
 * guarantee in place of the flat retainer, and points, his share weight in the nightly payoff in place of
 * (1 + ln(1 + Star Power)). In economy 2 a point earns one percent of the gate on a night worked.
 *
 * A wrestler's worth (what he would sign for now) comes from his Star Power, his temperament and the market:
 *   guarantee = BASE × (1 + S/S_REF)^ALPHA × market × temperament      (whole dollars, at least FLOOR)
 *   points    = (1 + S/S_REF)^BETA × temperament (economy 1, three decimals) or scaled to gate points (economy 2, two)
 *   market    = clamp((loop gate per show / GATE_REF)^GATE_EXP × (1 + PRESTIGE_K × min(1, Prestige / PRESTIGE_REF)), MIN, MAX)
 *   temperament = clamp(1 + EGO_K·(Ego−50)/50 + BIZ_K·(Business Sense−50)/50 − LOYAL_K·(Loyalty−50)/50 + personal, T_MIN, T_MAX)
 * The market's main signal is the ordinary (loop) show's gate over the books' last weeks, like for like: big shows and
 * the tentpole are left out, and with no loop shows on the books it is the reference. Prestige adds only a capped
 * premium. Profit is never an input. Division is never an input.
 *
 * The old pay rules stay frozen. Economy 2 adds its guarantee base, point scale and roster limit in the pinned constants.
 */
const originalPayroll = Object.freeze({
    /** A deal's term in weeks. */
    TERM: 52,
    /** An opening roster's first deals end from this many weeks in, spread through the term by roster order. */
    FIRST_TERM_MIN: 8,
    BASE: 15,
    FLOOR: 15,
    S_REF: 200,
    ALPHA: 1.6,
    BETA: 0.5,
    GATE_REF: 2200,
    GATE_EXP: 1.0,
    PRESTIGE_REF: 2000,
    PRESTIGE_K: 0.25,
    MARKET_MIN: 0.7,
    MARKET_MAX: 2.0,
    EGO_K: 0.15,
    BIZ_K: 0.1,
    LOYAL_K: 0.1,
    PERSONAL_SD: 0.06,
    PERSONAL_MAX: 0.12,
    T_MIN: 0.7,
    T_MAX: 1.4,
    // ---- renewals (step 2) ----
    /** A counter's chance he takes it: logistic in Z0 + PL_K·(Promoter Loyalty−50)/50 + LOY_K·(Loyalty−50)/50 − GAP_K·gap. */
    COUNTER_Z0: 2,
    COUNTER_PL_K: 1,
    COUNTER_LOY_K: 0.5,
    COUNTER_GAP_K: 12,
    /** The gap's weight on the guarantee (the rest on the points): gap = W_G·ln(ask/offer guarantee) + (1−W_G)·ln(ask/offer points). */
    COUNTER_W_G: 0.5,
    /** The AI owner's counter: these shares of the ask. */
    AI_COUNTER_G: 0.85,
    AI_COUNTER_P: 0.92,
    /** The AI owner accepts while the projected pay stays inside this share of recurring revenue. */
    AI_AFFORD_SHARE: 0.6,
    /** The Old-Schooler stretches to keep this many of the roster's top Star Powers. */
    AI_HEADLINERS: 3,
    /** The Money Man signs an affordable ask that raises the deal by no more than this share (D160); he counters only a dearer one he'd get less from. */
    AI_NEAR_RAISE: 0.25,
    // ---- underpay (step 3, D157) ----
    /** He is short when his worth is above his guarantee by more than this: u = ln(worth / guarantee) > U0 (about 16%). */
    UNDERPAY_U0: 0.15,
    /** Weeks running short before it weighs on him (the grace period). */
    UNDERPAY_GRACE: 8,
    /** Then Promoter Loyalty loses K × u a week (in place of the pay-rank term), at most CAP. */
    UNDERPAY_K: 0.2,
    UNDERPAY_CAP: 0.08,
    /** How fast the pay-caused share of his loyalty loss fades: Promoter Loyalty's own reversion rate (§6.6, 1% a week). */
    UNDERPAY_FADE: 0.01,
});

const directPayroll = (c: Constants) => Object.freeze({ ...originalPayroll, BASE: c.CONTRACT_GUARANTEE_BASE, POINT_SCALE: c.CONTRACT_POINT_SCALE });
export const PAYROLL = Object.freeze({
  1: originalPayroll,
  2: directPayroll(loadPinnedConstants()),
});
export type PayrollTable = (typeof PAYROLL)[Economy['version']];

export const ECONOMY_VERSIONS = [1, 2] as const;

export function payrollOf(economy: Economy, c?: Constants): PayrollTable {
  if (economy.version === 2 && c) return directPayroll(c);
  const t = PAYROLL[economy.version];
  if (!t) throw new Error(`payroll: no table for economy version ${String(economy.version)}`);
  return t;
}

/** The mean gate per loop show over the books' weeks (dollars), or null with none. */
export function loopGatePerShow(history: readonly WeekRecord[]): number | null {
  let sum = 0, n = 0;
  for (const wk of history) for (const s of wk.shows) if (s.kind === 'loop') { sum += s.gate / 100; n++; }
  return n ? sum / n : null;
}

/** The market factor (D157): the loop gate against its reference, with a capped Prestige premium, clamped. */
export function marketFactor(gatePerShow: number | null, prestige: number, t: PayrollTable): number {
  const gate = gatePerShow === null ? 1 : Math.pow(Math.max(0, gatePerShow) / t.GATE_REF, t.GATE_EXP);
  const premium = 1 + t.PRESTIGE_K * Math.min(1, Math.max(0, prestige) / t.PRESTIGE_REF);
  return Math.min(t.MARKET_MAX, Math.max(t.MARKET_MIN, gate * premium));
}

/** His personal factor: one standard normal draw keyed by the seed and his ID (`deal_personal`), scaled and capped. */
export function personalFactor(seed: number, wrestlerId: string, t: PayrollTable): number {
  const z = new RngStream(seedKeyedStream(seed, 'deal_personal', wrestlerId)).normal();
  return Math.max(-t.PERSONAL_MAX, Math.min(t.PERSONAL_MAX, z * t.PERSONAL_SD));
}

export function temperament(ch: Pick<Character, 'traits' | 'source'>, personal: number, t: PayrollTable): number {
  const v = 1 + t.EGO_K * (traitValue(ch, 'ego') - 50) / 50 + t.BIZ_K * (traitValue(ch, 'businessSense') - 50) / 50 - t.LOYAL_K * (traitValue(ch, 'loyalty') - 50) / 50 + personal;
  return Math.min(t.T_MAX, Math.max(t.T_MIN, v));
}

export interface WorthInput { readonly starPower: number; readonly market: number; readonly temperament: number }
export interface Worth { readonly guarantee: Cents; readonly points: number }

/** What he would sign for now (D156). */
export function worth({ starPower, market, temperament: temp }: WorthInput, t: PayrollTable): Worth {
  const s = 1 + Math.max(0, starPower) / t.S_REF;
  const dollars = Math.max(t.FLOOR, Math.round(t.BASE * Math.pow(s, t.ALPHA) * market * temp));
  const raw = Math.pow(s, t.BETA) * temp;
  const points = 'POINT_SCALE' in t ? offerablePoints(raw * t.POINT_SCALE) : Math.round(raw * 1000) / 1000;
  return { guarantee: toCents(dollars), points };
}

/** Trade v1 exchanges one dollar for a hundredth of a gate point, after the floor. */
export type OpeningTerms = Worth & Pick<Deal, 'traded'>;
export function tradeTerms(ask: Worth, u: number): OpeningTerms {
  const g = ask.guarantee / 100;
  const swing = Math.min(100, Math.round(g / 4));
  const dollars = Math.max(PAYROLL[2].FLOOR, g + (u < 1 / 3 ? -swing : u < 2 / 3 ? 0 : swing));
  const given = g - dollars;
  if (!given) return ask;
  return { guarantee: toCents(dollars), points: (Math.round(100 * ask.points) + given) / 100, traded: toCents(given) };
}

/** Economy 2 uses whole hundredths so exact fits survive addition and subtraction. */
export function sumPoints(points: readonly number[]): number {
  return points.reduce((n, p) => n + Math.round(p * 100), 0) / 100;
}

/** The entire payroll, including absences and contracts that end after the advertised week. */
export function committedPoints(roster: readonly { readonly deal?: { readonly points: number } }[]): number {
  return sumPoints(roster.map((r) => r.deal?.points ?? 0));
}

export const contractPointsEntry = defineEntry<WorthInput & { otherPoints: number; gate: Cents }, Worth & { fits: boolean; payoff: Cents }>({
  id: 'econ.payroll.points',
  specSection: '5.6',
  description: 'Economy 2 limits points on all deals and pays one percent of the ticket gate per point on a night worked.',
  formulaText: [
    'guarantee = max(FLOOR, round(CONTRACT_GUARANTEE_BASE × (1 + S/S_REF)^ALPHA × market × temperament)) whole dollars',
    'points = round2(CONTRACT_POINT_SCALE × (1 + S/S_REF)^BETA × temperament)',
    'other committed points + points ≤ CONTRACT_POINT_CAP, replacing any old deal',
    'payoff = round to cents(gate × points / 100) once for each wrestler who worked, including a promo alone',
  ].join('\n'),
  constants: ['CONTRACT_GUARANTEE_BASE', 'CONTRACT_POINT_SCALE', 'CONTRACT_POINT_CAP'],
  compute: (input, c) => {
    const { guarantee, points } = worth(input, directPayroll(c));
    return { guarantee, points, fits: sumPoints([input.otherPoints, points]) <= c.CONTRACT_POINT_CAP, payoff: gatePayoff(input.gate, points) };
  },
  boundaryCases: [
    { input: { starPower: 0, market: 1, temperament: 1, otherPoints: 72.5, gate: cents(10_000) }, expected: { guarantee: 4_000, points: 2.5, fits: true, payoff: 250 }, note: 'exactly at the limit' },
    { input: { starPower: 0, market: 2, temperament: 1, otherPoints: 72.51, gate: cents(10_020) }, expected: { guarantee: 8_000, points: 2.5, fits: false, payoff: 251 }, note: 'a hundredth over, and a half cent rounds up' },
  ],
});

export const worthEntry = defineEntry<WorthInput, Worth>({
  id: 'econ.payroll.worth',
  specSection: '5.6',
  description: "A wrestler's worth in an economy-1 world (D156, D157): the weekly guarantee and the points he would sign for now.",
  formulaText: [
    'guarantee = max(FLOOR, round(BASE × (1 + S/S_REF)^ALPHA × market × temperament)) whole dollars',
    'points = round3((1 + S/S_REF)^BETA × temperament)',
    'numbers from PAYROLL[economy version], not the pinned constants',
  ].join('\n'),
  constants: [],
  compute: (i: WorthInput, _c: Constants) => worth(i, PAYROLL[1]),
  boundaryCases: [
    { input: { starPower: 0, market: 1, temperament: 1 }, expected: { guarantee: 1_500, points: 1 }, note: 'a green prospect: $15, one point' },
    { input: { starPower: 600, market: 1, temperament: 1 }, expected: { guarantee: 13_800, points: 2 }, note: 'S = 3 × S_REF: 4^1.6 ≈ 9.2 times the base ($138), twice the points' },
    { input: { starPower: 600, market: 1.5, temperament: 1.2 }, expected: { guarantee: 24_800, points: 2.4 }, note: 'a hot market and a proud man: $248' },
    { input: { starPower: 0, market: 0.7, temperament: 0.7 }, expected: { guarantee: 1_500, points: 0.7 }, note: 'never under the $15 floor' },
  ],
});

export const marketEntry = defineEntry<{ gatePerShow: number | null; prestige: number }, number>({
  id: 'econ.payroll.market',
  specSection: '5.6',
  description: 'The market factor in a wrestler\'s worth (D157): the ordinary show\'s gate, with a smaller capped premium for Prestige.',
  formulaText: 'market = clamp((loop gate per show / GATE_REF)^GATE_EXP × (1 + PRESTIGE_K × min(1, Prestige / PRESTIGE_REF)), MARKET_MIN, MARKET_MAX); no loop shows on the books → the gate term is 1',
  constants: [],
  compute: ({ gatePerShow, prestige }: { gatePerShow: number | null; prestige: number }, _c: Constants) => marketFactor(gatePerShow, prestige, PAYROLL[1]),
  boundaryCases: [
    { input: { gatePerShow: null, prestige: 0 }, expected: 1, note: 'an empty history: the reference' },
    { input: { gatePerShow: 2200, prestige: 2000 }, expected: 1.25, note: 'the reference gate, full Prestige premium' },
    { input: { gatePerShow: 2200, prestige: 9000 }, expected: 1.25, note: 'the premium is capped' },
    { input: { gatePerShow: 0, prestige: 0 }, expected: 0.7, note: 'an empty house is floored' },
    { input: { gatePerShow: 8800, prestige: 0 }, expected: 2, note: 'and a boom is capped' },
  ],
});

/** The market a world offers now: its loop gate on the books and its Prestige. */
export function marketOf(world: Pick<World, 'history' | 'promotion'>, t: PayrollTable): number {
  return marketFactor(loopGatePerShow(world.history), world.promotion?.prestige ?? 0, t);
}

/** A deal at his worth, signed in `week` and ending in `endsWeek`; `n` is his signing number. */
/** His worth now: what he would sign for (`dealFor` without the term). */
export function worthOf(seed: number, w: Pick<WrestlerState, 'id' | 'starPower'>, ch: Pick<Character, 'traits' | 'source'>, market: number, t: PayrollTable): Worth {
  return worth({ starPower: w.starPower, market, temperament: temperament(ch, personalFactor(seed, w.id, t), t) }, t);
}

export function dealFor(seed: number, w: Pick<WrestlerState, 'id' | 'starPower'>, ch: Pick<Character, 'traits' | 'source'>, market: number, week: number, endsWeek: number, n: number, t: PayrollTable): Deal {
  return signDeal(w.id, worthOf(seed, w, ch, market, t), week, endsWeek, n);
}

function signDeal(id: string, v: OpeningTerms, week: number, endsWeek: number, n: number): Deal {
  if (!(v.guarantee > 0) || !Number.isFinite(v.points) || !(v.points > 0)) throw new Error(`payroll: a deal for ${id} must have a positive guarantee and finite positive points`);
  return Object.freeze({ key: `${id}/${n}`, guarantee: cents(v.guarantee), points: v.points, signedWeek: week, endsWeek, ...(v.traded ? { traded: v.traded } : {}) });
}

/** The signing number of the deal after `prev` (1 for his first). */
export function nextSigning(prev: Deal | undefined): number {
  return prev ? Number(prev.key.slice(prev.key.lastIndexOf('/') + 1)) + 1 : 1;
}

const marked = (e: Economy): Economy => Object.freeze({ version: e.version, ...(e.talks ? { talks: e.talks } : {}) });
/**
 * Give a world its economy (D156): marks it, and gives every roster wrestler the opening offer or ordinary worth, the terms
 * spread through the next TERM weeks by roster order (FIRST_TERM_MIN at the earliest) so renewals don't all fall at once.
 * Call it on a world at its start, before any week has run. A world already with an economy is returned as it is.
 */
export function withEconomy(world: World, economy: Economy | undefined, c?: Constants, offers?: Readonly<Record<string, OpeningTerms>>): World {
  if (!economy || world.economy) return world;
  const t = payrollOf(economy, c);
  const promo = world.promotion;
  if (!promo) return Object.freeze({ ...world, economy: marked(economy) });
  const market = marketOf(world, t);
  // A visiting star already has separate terms for the booked dates.
  const roster = promo.roster.filter((id) => economy.version === 1 || !world.wrestlers[id]!.attraction?.deal).sort();
  const span = t.TERM - t.FIRST_TERM_MIN;
  const wrestlers = { ...world.wrestlers };
  roster.forEach((id, i) => {
    const w = world.wrestlers[id]!;
    const ends = world.week + t.FIRST_TERM_MIN + Math.round((span * (i + 1)) / roster.length);
    const terms = offers ? offers[id]! : worthOf(world.identity.seed, w, world.characters[id]!, market, t);
    wrestlers[id] = Object.freeze({ ...w, deal: Object.freeze({ ...signDeal(id, terms, world.week, ends, 1), ...(economy.talks ? { power: w.starPower, since: world.week } : {}) }) });
  });
  return Object.freeze({ ...world, wrestlers: Object.freeze(wrestlers), economy: marked(economy) });
}

// ---- renewals (D156, D157; the plan's step 2) ------------------------------------------------------------------------

/** Terms on the table: a weekly guarantee (whole dollars) and points. */
export interface DealTerms { readonly guarantee: Cents; readonly points: number }

/**
 * The owner's answer to a renewal: sign him at his ask; offer him less (he may refuse); or let him go. A wrestler who
 * isn't renewed works this week on his old deal, as advertised, and leaves at the next week boundary (D157).
 */
export type RenewalAnswer =
  | { readonly kind: 'accept' }
  /**
   * Less than he asks. Under salary talks (D253) it can be for half a year, and `last` answers the last price he names if
   * it isn't enough: pay it, or let him go. Without one, he's still waiting for that answer.
   */
  | { readonly kind: 'counter'; readonly guarantee: Cents; readonly points: number; readonly weeks?: 26; readonly last?: 'pay' | 'let_go' }
  | { readonly kind: 'let_go' };

/** A deal that ends this week, as the owner sees it. */
export interface RenewalSituation {
  readonly wrestlerId: string;
  /** The deal that ends this week. */
  readonly deal: Deal;
  /** What he asks for: his worth now. It can be less than he has. */
  readonly ask: DealTerms;
  /** He holds the championship: if he leaves, the belt is vacated at the week boundary. */
  readonly holdsTitle: boolean;
  /** The weekly guarantees already added (or saved) by this week's earlier renewals, in cents. */
  readonly committed: number;
  /** How he seems about the promotion, as the office can tell: a band of his Promoter Loyalty (the number stays hidden). */
  readonly mood: Mood;
  /** Salary talks (D253): what the ask rests on, and how he weighs an answer. Absent under the older rule. */
  readonly talk?: TalkFacts;
  /** The offer wasn't enough: the least he'd sign for, and what he was offered. The answer is his price (`accept`) or `let_go`. */
  readonly last?: { readonly price: Offer; readonly offer: Offer };
}

export type Mood = 'content' | 'steady' | 'sour';
/** The office's band on a wrestler's Promoter Loyalty: content from 60, sour under 40. */
export function moodOf(promoterLoyalty: number): Mood {
  return promoterLoyalty >= 60 ? 'content' : promoterLoyalty >= 40 ? 'steady' : 'sour';
}
/** The Promoter Loyalty each band spans, for the office's estimate of a counter. */
export const MOOD_RANGE: Readonly<Record<Mood, readonly [number, number]>> = Object.freeze({ content: [60, 100], steady: [40, 60], sour: [0, 40] });

/** The gap between an ask and an offer below it (0 at the ask). */
export function counterGap(ask: DealTerms, offer: DealTerms, t: PayrollTable): number {
  const g = Math.log(ask.guarantee / offer.guarantee), p = Math.log(ask.points / offer.points);
  return Math.max(0, t.COUNTER_W_G * g + (1 - t.COUNTER_W_G) * p);
}

/** The chance he takes a counter: higher with his Promoter Loyalty and his Loyalty trait, lower with the gap. */
export function counterChance(i: { readonly promoterLoyalty: number; readonly loyalty: number; readonly gap: number }, t: PayrollTable): number {
  const z = t.COUNTER_Z0 + t.COUNTER_PL_K * (i.promoterLoyalty - 50) / 50 + t.COUNTER_LOY_K * (i.loyalty - 50) / 50 - t.COUNTER_GAP_K * i.gap;
  return 1 / (1 + Math.exp(-z));
}

export const counterEntry = defineEntry<{ promoterLoyalty: number; loyalty: number; gap: number }, number>({
  id: 'econ.payroll.counter',
  specSection: '5.6',
  description: 'The chance a wrestler takes the owner\'s counter at renewal (D156, D157): his loyalty to the promotion and his Loyalty trait against how far the offer is under his ask.',
  formulaText: [
    'gap = max(0, W_G × ln(ask guarantee / offer guarantee) + (1 − W_G) × ln(ask points / offer points))',
    'p = 1 / (1 + exp(−(Z0 + PL_K × (Promoter Loyalty − 50)/50 + LOY_K × (Loyalty − 50)/50 − GAP_K × gap)))',
    'one draw from the deal-keyed stream deal_counter (the expiring deal\'s key): the same counter gets the same answer on a reload',
  ].join('\n'),
  constants: [],
  compute: (i, _c: Constants) => Math.round(counterChance(i, PAYROLL[1]) * 1000) / 1000,
  boundaryCases: [
    { input: { promoterLoyalty: 50, loyalty: 50, gap: 0 }, expected: 0.881, note: 'an average man, offered his ask in all but name' },
    { input: { promoterLoyalty: 50, loyalty: 50, gap: 0.1 }, expected: 0.69, note: 'about 10% under' },
    { input: { promoterLoyalty: 50, loyalty: 50, gap: 0.25 }, expected: 0.269, note: 'about a quarter under' },
    { input: { promoterLoyalty: 90, loyalty: 80, gap: 0.25 }, expected: 0.525, note: 'a loyal man takes more of a cut' },
    { input: { promoterLoyalty: 10, loyalty: 20, gap: 0.1 }, expected: 0.426, note: 'a sour one less' },
  ],
});

/**
 * Points as an office offers them, and as the page shows them: to the hundredth (the Year From Scratch playtest). An
 * ask is worked out to the thousandth, so his 1.716 reads 1.72, and a counter of 1.72 is his ask's points, not above it.
 */
export const offerablePoints = (p: number): number => Math.round(p * 100) / 100;

/**
 * Whole dollars, positive, at most the ask; points finite, positive, at most the ask as offered (to the hundredth); and
 * not the ask itself. A counter that matches his points as shown signs at his exact points (`counterPoints`).
 */
export function counterProblem(ask: DealTerms, offer: { readonly guarantee: number; readonly points: number }): string | null {
  if (!Number.isSafeInteger(offer.guarantee) || offer.guarantee <= 0 || offer.guarantee % 100 !== 0) return 'the guarantee must be a whole number of dollars above nothing';
  if (!Number.isFinite(offer.points) || offer.points <= 0) return 'the points must be a number above nothing';
  const above = offer.points > ask.points && offerablePoints(offer.points) > offerablePoints(ask.points);
  if (offer.guarantee > ask.guarantee || above) return 'a counter can\'t be above his ask';
  if (offer.guarantee === ask.guarantee && counterPoints(ask, offer.points) === ask.points) return 'that\'s his ask: accept it instead';
  return null;
}

/** The points a valid counter signs at: what was offered, or his exact ask when the offer is his points as shown. */
export const counterPoints = (ask: DealTerms, points: number): number => Math.min(points, ask.points);

/** His one draw for a counter on this deal, keyed by its key: the same counter gets the same answer. */
export function counterDraw(seed: number, dealKey: string): number {
  return new RngStream(seedKeyedStream(seed, 'deal_counter', dealKey)).nextFloat();
}

/**
 * The office's estimate of a counter (D157, by difficulty on the page): his Loyalty trait is unknown (20–80) and his
 * Promoter Loyalty is known only by its band. `low`/`high` span both; `mid` is the band's middle with an average trait.
 */
export function counterEstimate(ask: DealTerms, offer: DealTerms, mood: Mood, t: PayrollTable): { readonly low: number; readonly mid: number; readonly high: number } {
  const gap = counterGap(ask, offer, t);
  const [lo, hi] = MOOD_RANGE[mood];
  return {
    low: counterChance({ promoterLoyalty: lo, loyalty: 20, gap }, t),
    mid: counterChance({ promoterLoyalty: (lo + hi) / 2, loyalty: 50, gap }, t),
    high: counterChance({ promoterLoyalty: hi, loyalty: 80, gap }, t),
  };
}

// ---- underpay (step 3, D157) ----------------------------------------------------------------------------------------

/** Only dollars surrendered for points lower the underpay threshold. Raises still cost the full ask. */
export function judgedWorth(worthGuarantee: Cents, deal: Pick<Deal, 'traded'>): Cents {
  return cents(Math.max(PAYROLL[2].FLOOR * 100, worthGuarantee - Math.max(0, deal.traded ?? 0)));
}

export const judgedWorthEntry = defineEntry<{ worth: number; traded?: number }, Cents>({
  id: 'econ.payroll.judged_worth',
  specSection: '6.6',
  description: 'The weekly guarantee used to judge underpay while an opening trade lasts (I404).',
  formulaText: 'judged worth = max(FLOOR, worth − max(0, guarantee given up for points)), in cents',
  constants: [],
  compute: ({ worth, traded }) => judgedWorth(cents(worth), traded === undefined ? {} : { traded: cents(traded) }),
  boundaryCases: [
    { input: { worth: 30800, traded: 7700 }, expected: 23100, note: '$77 less for 0.77 more points' },
    { input: { worth: 30800, traded: -7700 }, expected: 30800, note: 'taking more leaves the bar alone' },
    { input: { worth: 30800 }, expected: 30800, note: 'ordinary terms, including renewals' },
    { input: { worth: 8000, traded: 7700 }, expected: 1500, note: 'a falling market stops at the $15 floor' },
  ],
});

/** How far short he is: u = max(0, ln(worth / guarantee)). */
export function shortfall(worthGuarantee: number, guarantee: number): number {
  return guarantee > 0 && worthGuarantee > guarantee ? Math.log(worthGuarantee / guarantee) : 0;
}

/** Whether a shortfall is material: above U0. */
export const isShort = (u: number, t: PayrollTable): boolean => u > t.UNDERPAY_U0;

/** A raise is for a deal with more than this many weeks left: one ending sooner comes up for renewal instead (D163). */
export const RAISE_CLEAR_WEEKS = 4;

/** The last four weeks as the office reads them: what came in at the door, and what went out in pay, a week. Null before there are four. */
export function lastMonth(history: readonly WeekRecord[]): { revenue: number; pay: number } | null {
  const recent = history.slice(-4), mean = (f: (wk: WeekRecord) => number) => recent.reduce((s, wk) => s + f(wk), 0) / recent.length;
  if (recent.length < 4) return null;
  const revenue = mean((wk) => wk.shows.reduce((x, sh) => x + sh.gate + sh.concessions, 0));
  return revenue > 0 ? { revenue, pay: mean((wk) => Object.values(wk.pay).reduce((x, v) => x + v, 0)) } : null;
}

/** Whether that month would carry `more` cents of pay a week, by the measure the office gives raises on (D163). */
export function canCarry(history: readonly WeekRecord[], more: number, t: PayrollTable): boolean {
  const m = lastMonth(history);
  return m !== null && (m.pay + more) / m.revenue <= t.AI_AFFORD_SHARE;
}

/**
 * This week's pull on his Promoter Loyalty from pay (D157): nothing until he has been short for more than the grace
 * period (`weeksShort` counts this week), then K × u, at most CAP. It replaces the pay-rank term of §6.6 in an economy-1
 * world: a well-paid wrestler gains nothing from pay, an underpaid one loses a bounded amount.
 */
export function underpayPull(u: number, weeksShort: number, t: PayrollTable): number {
  return isShort(u, t) && weeksShort > t.UNDERPAY_GRACE ? Math.min(t.UNDERPAY_CAP, t.UNDERPAY_K * u) : 0;
}

export const underpayEntry = defineEntry<{ worth: number; guarantee: number; weeksShort: number }, number>({
  id: 'econ.payroll.underpay',
  specSection: '6.6',
  description: 'The weekly pull on an underpaid wrestler\'s loyalty to the promotion (D157): nothing while his guarantee is near his worth or he has been short only a few weeks; then a bounded loss that grows with the gap.',
  formulaText: [
    'u = max(0, ln(judged worth / his guarantee));  short when u > UNDERPAY_U0',
    'pull = [short for more than UNDERPAY_GRACE weeks] × min(UNDERPAY_CAP, UNDERPAY_K × u), taken off Promoter Loyalty in place of the pay-rank term',
    'the pay-caused share of his loss fades at UNDERPAY_FADE a week (§6.6\'s reversion); a departure is "jumped for money" only when the draw would have stayed under the chance without it',
  ].join('\n'),
  constants: [],
  compute: (i, _c: Constants) => Math.round(underpayPull(shortfall(i.worth, i.guarantee), i.weeksShort, PAYROLL[1]) * 10000) / 10000,
  boundaryCases: [
    { input: { worth: 11000, guarantee: 10000, weeksShort: 20 }, expected: 0, note: '10% short: not material' },
    { input: { worth: 15000, guarantee: 10000, weeksShort: 8 }, expected: 0, note: 'half again short, but still inside the grace period' },
    { input: { worth: 14000, guarantee: 10000, weeksShort: 9 }, expected: 0.0673, note: 'past the grace period: 0.2 × ln 1.4' },
    { input: { worth: 13000, guarantee: 10000, weeksShort: 9 }, expected: 0.0525, note: 'about a quarter short: 0.2 × ln 1.3' },
    { input: { worth: 30000, guarantee: 10000, weeksShort: 30 }, expected: 0.08, note: 'three times short: at the cap' },
  ],
});

/** Whether a departure was a jump for money: the draw fell under the chance, and would not have without the pay effect. */
export function jumpedForMoney(draw: number, chance: number, chanceWithoutPay: number): boolean {
  return draw < chance && draw >= chanceWithoutPay;
}

/** The outside office he jumps to: the one he worked for, else one picked by a draw keyed by his deal. */
export function jumpOffice<T extends { readonly id: string; readonly ties: readonly { readonly wrestlerId: string }[] }>(contacts: readonly T[], seed: number, wrestlerId: string, dealKey: string): T | null {
  if (!contacts.length) return null;
  const tied = contacts.find((x) => x.ties.some((y) => y.wrestlerId === wrestlerId));
  if (tied) return tied;
  const k = Math.min(contacts.length - 1, Math.floor(new RngStream(seedKeyedStream(seed, 'deal_jump', dealKey)).nextFloat() * contacts.length));
  return contacts[k]!;
}

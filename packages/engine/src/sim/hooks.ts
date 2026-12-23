import type { RngSource } from '../core/rng';
import type { FinishRules } from '../model/world';
import type { RingStyle } from '../gen/profile';
import type { Cents } from '../core/money';
import type { InboxItem } from '../info/channels';
import type { Constants } from '@payoff/constants';
import type { Alignment, AllocationShare, Card, CardKind, Dials, EventBudget, MatchBooking, MatchOutcome, PairValues, StaffSet, StipulationKind, Town, WeekCards, WrestlerGrades, WrestlerState } from '../model/types';
import type { PositionLabel } from './card';
import type { CalendarWeek, NightPlan } from './calendar';
import type { SubCandidate } from './card';
import type { NightRoll } from '../match/night';
import { resolveMatchModel } from '../match/resolve';
import { attendanceModel } from '../econ/attendance-model';
import { injuryChance, injuryDrop, longevityWeek, type LongevityMatch } from '../dev/ratings';
import type { BookerView, OwnerView } from '../ai/view';
import type { Attraction } from './attraction';
import type { AirChoice, AirOffer, AirOption, AirWhy, OfferContext } from './broadcast-offers';
import type { AirReason } from './broadcast';
import type { MomentAnswer } from './broadcast-moments';
import type { BroadcastPick, FrozenTv, Television } from './tv';
import { greedyBooker, matchValue } from '../ai/booker';
import { ownerPolicy, renewalPolicy, type OwnerDecisions } from '../ai/owner';
import type { RenewalAnswer, RenewalSituation } from '../econ/payroll';
import { pairKey } from '../rel/relationships';
import { rollRefusal, type RecoveryPlan, type RefusalInput, type RefusalResponse } from './refusal';
import { recoveryPolicy, refusalPolicy, type Incident, type RefusalSituation } from '../ai/backstage';
import { stipInjuryMult } from './stipulation';

/**
 * Pluggable parts of the weekly tick. Step 2 builds the timing contract (brief
 * §3a) and the ledger around these seams; later steps replace each default
 * with the real system:
 *
 * | Hook                  | Replaced in | By                                      |
 * |-----------------------|-------------|-----------------------------------------|
 * | ownerDecisions        | built (8)   | §7.1 budget rule: `ownerPolicy`          |
 * | bookCards             | built (8)   | §7.2 greedy booker: `greedyBooker`       |
 * | chooseSubstitute      | built (8)   | booker's estimated value: `substituteByValue` |
 * | refusalCheck          | built (9)   | §4.12 refusal logit: `rollRefusal`       |
 * | refusalResponse       | built (9)   | §4.12 owner policy: `refusalPolicy`      |
 * | recoveryDecision      | built (9)   | §4.13 owner policy: `recoveryPolicy`     |
 * | attendance            | built (6)   | §5.2–5.3 appeal and demand: `attendanceModel` |
 * | resolveMatch          | built (5)   | §4 four-phase match: `resolveMatchModel` |
 * | rollInjuries          | built (7)   | §6.4 injury roll (charged nightly, O3)  |
 * | weeklyLongevityDrift  | built (7)   | §6.4 weekly update without injury (O3)  |
 *
 * Each hook receives only what it may see: AI hooks get a view of public
 * information, resolvers get the week's frozen inputs. Each gets its own named
 * RNG stream.
 */

/** A wrestler as frozen at the start of the week: what the resolvers read (true values). */
export interface FrozenWrestler {
  readonly alignment: Alignment;
  /** The share of his skill for his side he works at this week: below 1 just after a turn [override O108]; 1 if absent. */
  readonly turnShare?: number;
  readonly starPower: number;
  readonly grades: WrestlerGrades;
  /** Trait values (start, fixed in M1). */
  readonly ego: number;
  readonly charisma: number;
  readonly promoterLoyalty: number;
  readonly doBusiness: number;
  /** Trait value, for the injury chance. */
  readonly constitution: number;
  /** Nights worked in the previous four completed weeks (spec §6.4 injury chance). */
  readonly nightsLast4: number;
  /** What's left of his return's lift after being away (D150), 0–1; absent when none. */
  readonly returnFade?: number;
  /** A Special Attraction in his window this week (D164 step 5); absent otherwise. */
  readonly attraction?: Attraction;
}

/** Values frozen at the start of the week and read by every night (brief §3a). */
export interface FrozenWeek {
  readonly draw?: import('../econ/draw').DrawRule;
  readonly calendar: CalendarWeek;
  readonly wrestlers: Readonly<Record<string, FrozenWrestler>>;
  readonly staff: StaffSet;
  /** Towns with their buzz and popularity as of the start of the week. */
  readonly towns: readonly Town[];
  readonly ticketPrice: Cents;
  /** Saturday's own price this week (D199, admission rules), when the owner has set one. */
  readonly saturdayPrice?: Cents;
  readonly dials: Dials;
  /** Organization Prestige at the start of the week. */
  readonly prestige: number;
  /** The December event budget committed for this year, if any (D98, D109) [override O103]. */
  readonly eventBudget: EventBudget | null;
  /** Pairs of current employees by pair key: Heat (wrestler pairs), Affinity and cooperation memory per direction (`.a` = lower ID's). */
  readonly relationships: ReadonlyMap<string, FrozenRelationship>;
  /** Each stipulation's freshness this week (D150), 0–1; absent: all fresh. */
  readonly stipFresh?: Readonly<Partial<Record<StipulationKind, number>>>;
  /** The finishes rules (D207): falls on any card, paced matches, falls fresh on the loop. */
  readonly finishes?: FinishRules;
  /** A television deal's recognition and recent episodes (D166), for the draw; absent without one. */
  readonly tv?: FrozenTv;
  /** TV Presence by wrestler id (0–100), under the Presence rules (D178 slice 2) while there's a deal; absent otherwise. */
  readonly presence?: Readonly<Record<string, number>>;
  /** Each wrestler's ring style, under the style rules for the ring (D182 release 3); absent otherwise. */
  readonly ringStyles?: Readonly<Record<string, RingStyle>>;
}

export interface FrozenRelationship {
  readonly a: string;
  readonly b: string;
  readonly heat: number | null;
  readonly storyAngle: boolean;
  readonly affinity: PairValues;
  readonly coopMemory: PairValues | null;
  /** Under the settled rules (D187): the share of the pair's draw the crowd withholds, a recent blowoff having settled it. Absent: none. */
  readonly settled?: number;
  /** The rotate loop (I410): weeks in a row, ending last week, the pair met on the weeknight card. Only under the rules, when above 0. */
  readonly streak?: number;
}

export type { BookerView, OwnerView } from '../ai/view';

/** Everything the match resolver needs for one match on one night (spec §4.1). */
export interface MatchContext {
  readonly constants: Constants;
  /** The match as it runs tonight (after any substitution). */
  readonly match: MatchBooking;
  readonly night: NightPlan;
  readonly town: Town;
  readonly cardKind: CardKind;
  readonly position: PositionLabel;
  readonly indexFromOpener: number;
  readonly matchCount: number;
  /** This match's share of tonight's focus, production and hype. */
  readonly shares: AllocationShare;
  readonly frozen: FrozenWeek;
  /** Noise draws (match quality, performance). */
  readonly rng: RngSource;
  /** Decision draws (wrestlers' choices, the announcer's call/sell). */
  readonly aiRng: RngSource;
  /** The announcer's estimate of a wrestler's grade (§1.6): his AI view, never the truth. */
  readonly announcerEstimate: (wrestlerId: string, grade: 'physicality' | 'storytelling' | 'persona') => number;
  /** A called bluff decided tonight (§4.12): this wrestler's finish-phase choice is forced (true = does business). */
  readonly forcedFinish?: { readonly wrestlerId: string; readonly cooperate: boolean };
  /**
   * Signature moves tonight (D196), drawn by the tick: the bout's factor from both men's tries, and each man's own (a hit
   * lifts his performance too). Absent: no move rules, or neither tried.
   */
  readonly moves?: { readonly lift: number; readonly perf: Readonly<Record<string, number>> };
  /** A promo before this bout tonight (D211): the bout's heat multiplier × this. Absent: no promo sells it. */
  readonly heatLift?: number;
  /** The promo ends (D218): a promo opened the show before this bout, the night's first: its rating × this. Absent: none. */
  readonly openerLift?: number;
  /** The rotate loop (I410): weeknight repeats cost stars and a fresh pairing gets a lift. Absent: no adjustment. */
  readonly repeat?: number;
  /** The night decides (I411): tonight's roll and what leans it. Absent: no night rules, and the match runs as booked. */
  readonly roll?: NightRoll;
}

/** One backstage refusal check (spec §4.12): the booked loser of a significant match. */
export interface RefusalContext {
  readonly constants: Constants;
  readonly wrestlerId: string;
  readonly opponentId: string;
  readonly match: MatchBooking;
  readonly card: Card;
  readonly stakes: number;
  /** His state for the logit (true values: it's his own decision). */
  readonly wrestler: RefusalInput;
  readonly rng: RngSource;
}

/** Everything the draw needs for one show (spec §5.2–5.3). */
export interface AttendanceContext {
  readonly constants: Constants;
  readonly night: NightPlan;
  /** The town, frozen at the start of the week (its buzz and popularity). */
  readonly town: Town;
  /** Tonight's card in running order, with each match's slot and resource shares. */
  readonly card: readonly MatchBooking[];
  readonly labels: readonly PositionLabel[];
  readonly shares: readonly AllocationShare[];
  /** Shows already held in this town this week (0 for the normal weekly visit). */
  readonly extraShows: number;
  readonly frozen: FrozenWeek;
  readonly rng: RngSource;
  /** The promo ends (D218): a closing promo's lift waiting in this town, spent tonight: demand × (1 + this). Absent: none. */
  readonly crowdLift?: number;
  /** Broadcasts (I439): what they sold of tonight, or took from it: demand × (1 + this). Absent: nothing. */
  readonly airLift?: number;
}

/** An attendance model may report its working (logged on the show). */
export interface AttendanceResult {
  readonly attendance: number;
  readonly appeal?: number;
  readonly demand?: number;
  /** With an `airLift`: tonight's crowd on the same luck at another one (0: with no broadcast). */
  readonly at?: (airLift: number) => number;
}

export interface InjuryContext {
  readonly constants: Constants;
  readonly match: MatchBooking;
  readonly outcome: MatchOutcome;
  readonly night: NightPlan;
  readonly frozen: FrozenWeek;
  readonly rng: RngSource;
}

/**
 * The §6.4 injury roll for one match: for each wrestler, in match order, two
 * floats (the chance, then the drop U(4, 16)), always drawn.
 */
export function rollInjuriesModel(ctx: InjuryContext): Array<{ wrestlerId: string; drop: number }> {
  const out: Array<{ wrestlerId: string; drop: number }> = [];
  for (const id of ctx.match.wrestlers) {
    const fw = ctx.frozen.wrestlers[id];
    if (!fw) throw new Error(`rollInjuriesModel: no frozen state for ${id}`);
    const u = ctx.rng.nextFloat();
    const v = ctx.rng.nextFloat();
    // A cage or no-DQ match raises the chance for both (D150).
    if (u < Math.min(1, injuryChance(fw.nightsLast4, fw.constitution, ctx.constants) * stipInjuryMult(ctx.match))) out.push({ wrestlerId: id, drop: injuryDrop(v) });
  }
  return out;
}

/** One wrestler's week for the weekly Longevity update (spec §6.4). */
export interface LongevityContext {
  readonly constants: Constants;
  readonly wrestler: WrestlerState;
  readonly ageYears: number;
  readonly matches: readonly LongevityMatch[];
  readonly nightsWorked: number;
  readonly rng: RngSource;
}

export interface SimHooks {
  /** Start of week, before booking: price, release, hire (spec §7.1). Pure: no stream. */
  ownerDecisions(input: { constants: Constants; view: OwnerView }): OwnerDecisions;
  /**
   * Start of week, before the owner's other decisions, under personal deals: his answer to one deal that ends this
   * week (D156, D157), in deal-key order. Pure: no stream. Optional: a hook set without it uses the AI owner's policy.
   */
  renewalDecision?(input: { constants: Constants; view: OwnerView; situation: RenewalSituation }): RenewalAnswer;
  /**
   * A broadcast week (D166), once the cards are locked: the bout and the interview the station features from the loop
   * card. Pure: no stream. Optional: a hook set without it, or an answer of null, leaves it to the booker.
   */
  chooseBroadcast?(input: { constants: Constants; calendar: CalendarWeek; card: Card; frozen: FrozenWeek; tv: Television; protect: ReadonlyArray<readonly [string, string]> }): BroadcastPick | null;
  /**
   * A broadcast week under the offers' rules (I439), once the cards are locked: what the show is for and who's on it, one
   * of `offers`. Pure: no stream. Optional: a hook set without it, or an answer of null, takes the booker's `proposal`
   * (`why` is his reason).
   */
  chooseAir?(input: { constants: Constants; context: OfferContext; offers: readonly AirOffer[]; proposal: AirChoice; why: AirWhy }): AirChoice | null;
  /**
   * Once that's settled, on a week the show stops and asks (I439): the bold answer or the safe one. `lean` is what the
   * office's own read says, null when it's anyone's guess. Pure: no stream. Optional: without it the booker's `proposal`.
   */
  answerMoment?(input: { id: string; reason: AirReason; offer: AirOffer; option: AirOption; lean: MomentAnswer | null; proposal: MomentAnswer }): MomentAnswer;
  /** Start of week: the loop card, plus the big-show card in big-show weeks. Stream: ai. */
  bookCards(input: {
    constants: Constants; calendar: CalendarWeek; view: BookerView; rng: RngSource;
    /**
     * The week's card rules against this roster and calendar: throws DecisionRejected('cards') if `cards` breaks them.
     * Lets a hook check cards before it returns them, e.g. a booker's proposal before it is offered to a player (I116).
     */
    check?: (cards: WeekCards) => void;
  }): WeekCards;
  /** Start of week: does the booked loser of a significant match refuse? Stream: refusal. */
  refusalCheck(input: RefusalContext): { refused: boolean; p?: number };
  /** Start of week, after a refusal: the owner's response (spec §4.12). Pure: no stream. */
  refusalResponse(input: { constants: Constants; view: OwnerView; situation: RefusalSituation }): RefusalResponse;
  /** Right after a night with a blown finish: the owner's recovery (spec §4.13, O5). Pure: no stream. */
  /** The start of the week after a broken finish (O94): the incident as the owner sees it, and his inbox items about it (O91). */
  recoveryDecision(input: { constants: Constants; view: OwnerView; incident: Incident; items: readonly InboxItem[] }): RecoveryPlan;
  /** Each night: paying attendance, an integer in [0, capacity] (spec §5.2–5.3). Stream: draw. */
  attendance(input: AttendanceContext): number | AttendanceResult;
  /** Each match: what happened (spec §4). Streams: match (noise), ai (decisions). */
  resolveMatch(input: MatchContext): MatchOutcome;
  /** After each match: injuries, as Longevity drops. Stream: longevity. */
  rollInjuries(input: InjuryContext): ReadonlyArray<{ wrestlerId: string; drop: number }>;
  /** Mid-week: pick a substitute from one fallback tier (O4), or null to try the next tier. Stream: ai. */
  chooseSubstitute(input: { constants: Constants; match: MatchBooking; outId: string; tier: 'opposite' | 'any'; candidates: readonly SubCandidate[]; view: BookerView; rng: RngSource }): string | null;
  /** End of week, after the fold check: the change in Longevity (no injury term, O3). Stream: longevity. */
  weeklyLongevityDrift(input: LongevityContext): number;
}

/** A stand-in resolver for tests: the booked result, no stars, no choices. */
export const STUB_RESOLVE_MATCH: SimHooks['resolveMatch'] = ({ match }) => ({ winnerId: match.finish === 'draw' ? null : match.plannedWinner, finish: match.finish, minutes: match.minutes, starsRaw: null });

/**
 * The substitute the booker rates best against the remaining opponent, by his estimated match value
 * [override O64]. Ties: lower ID. No draw (the `ai` stream is left alone mid-week).
 */
export function substituteByValue(input: Parameters<SimHooks['chooseSubstitute']>[0], c: Constants): string | null {
  const { match, outId, candidates, view } = input;
  const oppId = match.wrestlers[0] === outId ? match.wrestlers[1] : match.wrestlers[0];
  const byId = new Map(view.roster.map((r) => [r.id, r] as const));
  const opp = byId.get(oppId);
  let best: string | null = null, bestV = -Infinity;
  for (const cand of [...candidates].sort((x, y) => (x.id < y.id ? -1 : 1))) {
    const r = byId.get(cand.id);
    const v = r && opp ? matchValue(r, opp, view.pairs.get(pairKey(r.id, opp.id))?.estHeat ?? 1, c) : 0;
    if (v > bestV) { best = cand.id; bestV = v; }
  }
  return best;
}

/** An owner who changes nothing: fixed price, no roster moves (tests and the O9 warm-up). */
export const FIXED_OWNER: SimHooks['ownerDecisions'] = ({ view }) => ({ ticketPrice: view.ticketPrice, release: null, hire: null });

/**
 * Default hooks: the real systems.
 */
export const DEFAULT_HOOKS: SimHooks = {
  ownerDecisions: ({ constants, view }) => ownerPolicy(view, constants),
  renewalDecision: ({ constants, view, situation }) => renewalPolicy(view, situation, constants),
  bookCards: ({ constants, view, rng, check }) => greedyBooker(view, constants, rng, check),
  refusalCheck: (ctx) => rollRefusal(ctx.wrestler, ctx.constants, ctx.rng),
  refusalResponse: ({ constants, view, situation }) => refusalPolicy(view.archetype, situation, constants),
  recoveryDecision: ({ constants, view, incident }) => recoveryPolicy(view.archetype, incident, constants),
  attendance: (ctx) => attendanceModel(ctx),
  resolveMatch: (ctx) => resolveMatchModel(ctx),
  rollInjuries: (input) => rollInjuriesModel(input),
  chooseSubstitute: (input) => substituteByValue(input, input.constants),
  weeklyLongevityDrift: (ctx) => longevityWeek({ longevity: ctx.wrestler.longevity, longevityStart: ctx.wrestler.longevityStart, ageYears: ctx.ageYears, physicality: ctx.wrestler.grades.physicality.value, matches: ctx.matches, nightsWorked: ctx.nightsWorked }, ctx.rng.normal(), ctx.constants).next - ctx.wrestler.longevity,
};

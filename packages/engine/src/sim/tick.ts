import type { Constants } from '@payoff/constants';
import { chargeFor, openAllowance } from '../econ/allowance';
import { BAND_EDGES } from '../core/grades';
import { cents, type Cents } from '../core/money';
import { assertFinite, clamp } from '../core/numeric';
import { RngStream, openStreams, seedKeyedStream, seedIndexedStream, snapshotStreams } from '../core/rng';
import { canCarry, committedPoints, RAISE_CLEAR_WEEKS, offerablePoints, counterDraw, counterChance, counterGap, counterPoints, counterProblem, dealFor, isShort, judgedWorth, jumpedForMoney, jumpOffice, marketOf, moodOf, nextSigning, payrollOf, shortfall, underpayPull, worthOf, type RenewalAnswer } from '../econ/payroll';
import { quietOver, raiseProblem, raiseReply, raiseTalk } from '../econ/raise-talks';
import { askFor, circumstancesOf, firstSpotOwed, gladOf, lastPrice as leastHeSigns, offerProblem, readOffer, shortOpen, talkDeal, talksOf, type Bargainer, type Offer, type TalkAsk } from '../econ/talks';
import { nextSaturdayHouses, renewalPolicy, renewalRoom, seedSaturdayHouses, soldExtra } from '../ai/owner';
import { showRevenue, payoffDialForArchetype, payoffPool, splitPayoffs, gatePayoff, type PayoffRecipient, rent, hallFee, travel, production, retainer, staffSalaries, promotionSpend, overhead, isValidPrice, payoffPct as payoffPctOf } from '../econ/settlement';
import { MEETINGS_KEPT, divisionOf } from '../model/types';
import type { AllocationShare, Card, Division, SegmentBooking, EventBudget, FinishType, MatchBooking, MatchOutcome, Character, PastProspect, PhaseChoices, PoolEntry, Promotion, Relationship, ShowRecord, Town, WeekCards, Weekday, WeekRecord, WrestlerState, WrestlerStatus, YearRecord, YearToDate } from '../model/types';
import { affinityMatchDelta, coopPrivate, heatMoved, heatValue, heatWeek, pairKey, affinityDrift, type PairWeek, type PairWeekMatch } from '../rel/relationships';
import { BLOWOFF_MIN_MEETINGS, blowoffReady, boutRepeatMult, loopStreak } from '../rel/repeat';
import { byKey, employees, ensureRelationships, freezeRelationship, restoreRelationships } from '../rel/employment';
import { traitValue } from '../rel/relationships';
import { PROMO_BEFORE_LIFT, PROMO_SHOWUP_SP, focusOf, placeOf, promoExposureMult, promoLifts, promoProblems, promoTerm, toneDrivers, toneOf, type PromoEffect } from '../rel/promos';
import { bookerPremise, openPremise, premiseProblems, readPremise, type PremiseKind, type PremiseSubject, type ProgramPremise } from '../rel/premise';
import { FEUD_GROW_HEAT, cooling, feudProblems, feudWeek, type FeudCtx } from '../rel/feuds';
import { REPEAT_BEAT, townWeek } from '../rel/towns';
import { settledCost, settlementExpired, settlementOf } from '../rel/settled';
import { billedWeight, ringStyleOf, type RingStyle } from '../gen/profile';
import { TASTE, alongTaste, rankOf, tastePoints, tasteScore, tasteShare, type TasteBout, type TasteScore, type TasteShow } from '../rel/tastes';
import { findRelationship } from '../rel/employment';
import { EstimateBook } from '../core/belief';
import { WeeklyScouting } from './scouting';
import { checkAllocation, defaultAllocation, renormalize } from '../match/allocation';
import { nightDraw } from '../match/night';
import { starsFrom } from '../match/quality';
import { nextBuzz, nextPopularity, type TownShowWeek } from '../econ/town';
import { buildBuzz, eventAdjustRates, isBuildWeek, isEventBudgetWeek, nextReputation, promiseGap, promotionPlan, type ShowPromise } from '../econ/event';
import { advertisedIndices, cardAppeals, nightPromoSpend } from '../econ/attendance-model';
import { doBusinessStep, payoffPersona, prestigeWeek, promoterLoyaltyWeek, segmentExposure, starPowerGain } from '../dev/ratings';
import { canTurn, turnShare } from '../rel/turn';
import { agePhysicalityWeek, alignmentDriver, devDrivers, DEV_SIGMA } from '../dev/development';
import { dynamicUpdate } from '../core/dynamic-update';
import { ageAt, characterId } from '../gen/character';
import type { World } from '../model/world';
import { calendarOf, weekNights, type CalendarWeek, type NightPlan } from './calendar';
import { cardMinutes, cardShapeProblems, checkCard, divisionProblems, legalPairCount, positionLabel, showMinutes, positionWeight, refusalStakes, significantMatches, substitutionTiers, type PositionLabel, type SubCandidate } from './card';
import type { EventType, LedgerAccount, LedgerEntry, SimEvent } from './events';
import type { RatingEffects, MatchRead } from '../match/resolve';
import type { HouseEffects, HouseRead, HouseSource } from '../econ/attendance-model';
import type { AttendanceResult, FrozenWeek, SimHooks } from './hooks';
import { DecisionRejected } from './errors';
import { scoreboard } from '../score/method-b';
import { appointment, LIVING, marketWeek, outsideDeal, stayWeeks, territoryPull } from './market';
import { faceFor } from '../gen/faces';
import { departureProbability, drawArrivals, generateProspect, poissonFromUniform } from './talent';
import { drawName, drawWomanName } from '../gen/names';
import { billedWomanName } from '../gen/women-ring';
import { assignDebutAlignments } from '../ai/announcer';
import { clampGrade } from '../core/grades';
import { changeFinish, FIRING, makeItRightCost, payoffCost, PAYOFF_RESOLVES, PRECEDENT_WEEKLY_DECAY, rollDoubleCross, suspensionEffects, threatComplyProbability } from './refusal';
import { discloseFacts, type Fact } from './disclosure';
import { checkRecoveryPlan, recoveryLegal, reliabilityBand, type Incident } from '../ai/backstage';
import { byDelivery, deliveredByStartOf, routeFacts, type Recipient } from '../info/channels';
import { bookerFinding, contactAccount, rawDealChance, tieOf, tieTo, tieWrestler, trulyReliable, unjustFiringLoyalty } from '../info/contacts';
import type { PendingRecovery } from '../model/world';
import { billedName } from '../gen/ring';
import { commissionProblems, commissionTitle, isTitleBout, resolveTitleMatch, titleEligible, titleIdOf, titleProblems, vacateTitle } from './title';
import { homeLookup, walkMatches, type PlayedMatch } from './crowd-week';
import type { Reaction } from './crowd';
import { winTransfer } from './transfer';
import { freshnessTable, LLT_AWAY_WEEKS, RETURN_HEAT, returnFade, stipStakes, stipulationProblems, withoutStip } from './stipulation';
import { leaningView } from '../ai/leaning';
import { airView, bookerAttraction, estimateGrades, estimateHeatBase, finishesView, rosterStyleOf, soldFor, styleOf, type BookerPair, type BookerView, type OwnerRosterEntry, type OwnerView } from '../ai/view';
import { VISIT_BUZZ, applyVisitorAsk, attractionDone, attractionFee, attractionMet, attractionOpen, attractionWorked, managerProblems, type VisitorChange } from './attraction';
import { nightPrice } from './admission';
import { presenceTable } from './presence';
import { drawHit, moveAfter, moveChoicesOf, moveHitChance, moveLift, moveSetup, opponentWeight, routineCall, seedMove, switchMove, townCrossing, type MoveCall } from './moves';
import { bidsProblems, COUNTER_BAR, counterScore, MARKET_INDEX, marketHouse, networkDeal, offerTerms, townAtIndex, withMarketSaturday, type BidsState } from './bids';
import { wantedByNight } from '../ai/books';
import { bookerAir } from '../ai/broadcast-pick';
import { airRoll, type AirMeasure } from './broadcast';
import { leanOf, momentFor, type MomentAnswer } from './broadcast-moments';
import { airLiftOn, airRecord, airTonight, airTowns, airWaiting, countsOn, saturdayAir, saturdayRow, type AirSettled } from './broadcast-night';
import { airOffers, type AirOffer, type AirOption, type OfferContext } from './broadcast-offers';
import { bookerBroadcast, castOf, offerEpisode, protectedOnAir, broadcastProblems, freezeTv, makeEpisode, nextExposure, nextRecognition, OFFER, offerDue, offerFor, onAir, SEASON_WEEKS, stationVerdict, type BroadcastPick, type Episode, type StationReview, type Television } from './tv';

/** Weeks of books the world keeps for the owner (two pricing months) [override O56]. */
export const HISTORY_WEEKS = 8;
/** The booker's memo that a deal is ending arrives this many weeks before it ends (D157). */
export const DEAL_HEADS_UP_WEEKS = 4;

/**
 * The weekly tick (brief §3a, with overrides O1–O6). Pure: the input world is
 * never mutated, and the same world and context always give the same result.
 *
 * Order within a week:
 *  start   retirements from last week → owner decisions (price, release, hire) → booker builds cards
 *          → refusal checks → cards lock → freeze inputs
 *  nights  substitutions for unavailable wrestlers → attendance → matches in card order
 *          (each followed by its injury roll, charged at once, O3) → nightly settlement
 *  end     weekly settlement → fold check → weekly drift
 * Heat, Star Power, development, buzz, popularity and Prestige join the end of
 * the week in steps 4, 6 and 7; owner decisions and the booker in 8; talent flow and recovery in 9–10.
 */

export interface TickContext {
  readonly constants: Constants;
  readonly hooks: SimHooks;
}

export interface NightSummary {
  readonly day: Weekday;
  readonly townId: string;
  readonly cardId: string;
  readonly matches: number;
  readonly emergency: boolean;
  readonly attendance: number;
  readonly gate: Cents;
  readonly concessions: Cents;
  readonly payoffPool: Cents;
  readonly rent: Cents;
  readonly travel: Cents;
  readonly production: Cents;
  readonly net: Cents;
  /** Phases the announcer worked tonight and how many he sold (spec §5.4 plug value). */
  readonly boothPhases: number;
  readonly sells: number;
  readonly price: Cents;
  /** The draw's working, when the attendance model reports it. */
  readonly appeal: number | null;
  readonly demand: number | null;
  /** The town's buzz and popularity as frozen at the start of the week. */
  readonly buzz: number;
  readonly popularity: number;
}

export interface TownWeekSummary {
  readonly townId: string;
  readonly buzzBefore: number;
  readonly buzzAfter: number;
  readonly popularityBefore: number;
  readonly popularityAfter: number;
  readonly reputationBefore: number;
  readonly reputationAfter: number;
  /** Each show's promise this week: kind, promotion spend ($), delivered − promised (0 if cancelled) [override O104]. */
  readonly promises: ReadonlyArray<{ readonly kind: Card['kind']; readonly spend: number; readonly advertisedAppeal: number; readonly delivered: number; readonly gap: number; readonly cancelled: boolean }>;
  /** Towns with tastes (I418): the night on the five pairs, how much of the town's love and hate it gave (0–1), and the popularity that moved. Absent without a taste or a show. */
  readonly taste?: { readonly show: TasteShow; readonly score: TasteScore; readonly love: number; readonly hate: number; readonly points: number };
}

export interface WeekSummary {
  readonly calendar: CalendarWeek;
  /** The cards as they locked, after refusals and the owner's responses. */
  readonly cards: WeekCards;
  /** The year's scoring record, in week 52 (or a fold's week); otherwise null. */
  readonly yearEnd: YearRecord | null;
  readonly nights: readonly NightSummary[];
  /** Nights worked this week, per wrestler who worked. */
  readonly appearances: Readonly<Record<string, number>>;
  /** Longevity lost to injuries this week and the separate end-of-week drift, per roster wrestler. */
  readonly longevity: Readonly<Record<string, { readonly injury: number; readonly drift: number }>>;
  readonly openingCash: Cents;
  readonly closingCash: Cents;
  readonly folded: boolean;
  /** Each town's buzz and popularity before and after this week's update (in loop order). */
  readonly towns: readonly TownWeekSummary[];
  /** One entry per wrestler and played bout, only in walk-v1. */
  readonly reactions?: readonly Reaction[];
  /** Star Power changes this week per wrestler who had any (before weekly decay). */
  readonly starPower: Readonly<Record<string, { readonly before: number; readonly gain: number; readonly transfer: number; readonly exposure: number; /** The week's broadcast (I439), as it really moved him. */ readonly tv?: number; readonly after: number }>>;
  readonly prestigeBefore: number;
  readonly prestigeAfter: number;
}

// Keyed by the exact output world, never by seed or a shared draft pool.
const homesByWorld = new WeakMap<World, ReturnType<typeof homeLookup>>();

export interface NightEffects {
  readonly house: HouseEffects;
  /** The matches behind each of them (I491), by their place on the card. */
  readonly by?: HouseSource;
  /** Same order as the night's results, including unrated bouts. */
  readonly ratings: readonly RatingEffects[];
}

export interface TickResult {
  /** Explanations for this report only. Never copied into the world, events or decision log. */
  readonly causes: readonly NightEffects[];
  readonly world: World;
  readonly events: readonly SimEvent[];
  /** What the week's events disclose, and to whom [override O88]. The interface for anything character- or player-facing. */
  readonly facts: readonly Fact[];
  readonly ledger: readonly LedgerEntry[];
  readonly summary: WeekSummary;
  /** Trial counts only. Kept out of the save and the office's view. */
  readonly marketExits?: { readonly retired: number; readonly dropped: number };
}

type MutableWrestler = { -readonly [K in keyof WrestlerState]: WrestlerState[K] };

export const RETIREMENT_THRESHOLD = BAND_EDGES[1]!; // F− edge, 100/15 (O11)
/** Weeks an inbox item stays in the world after delivery, unless its incident is still open. */
const INBOX_WEEKS = 8;

function byId(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

function deepFreeze<T>(o: T): T {
  if (o && typeof o === 'object' && !Object.isFrozen(o)) {
    Object.freeze(o);
    for (const v of Object.values(o as Record<string, unknown>)) deepFreeze(v);
  }
  return o;
}

export function tick(world: World, ctx: TickContext): TickResult {
  if (world.status !== 'running') throw new Error(`tick: the promotion has ${world.status}; the run is over`);
  const promo0 = world.promotion;
  if (!promo0) throw new Error('tick: world has no promotion');
  const c = ctx.constants;
  const hooks = ctx.hooks;
  // A mixed world (D143): its wrestlers carry divisions, and the views name them. Every other world is one division.
  const mixed = world.divisions !== undefined;
  if (!isValidPrice(promo0.ticketPrice, c)) throw new Error(`tick: illegal ticket price ${promo0.ticketPrice}¢`);

  const cal = calendarOf(world, world.week + 1);
  /** Every person in the world; arrivals this week are added (spec §9). Copied only when it changes (it can be large). */
  let characters = world.characters as Record<string, Character>;
  let charactersCopied = false;
  const editCharacters = (): Record<string, Character> => {
    if (!charactersCopied) { characters = { ...characters }; charactersCopied = true; }
    return characters;
  };
  /** Prospects who left unsigned this week, archived out of the live maps [override O75]. */
  const pastProspects: PastProspect[] = [];
  /** Everyone who left the territory this week (their estimates are forgotten at the week's end). */
  const gone = new Set<string>();
  let marketExits: TickResult['marketExits'];
  let outside = world.career?.market ? world.outside : undefined;
  let pastRelationships = world.pastRelationships;
  const unlisted = new Set<string>();
  const unsignedExits = new Set<string>();
  const sendAway = (id: string, how: 'released' | 'left', office?: string) => {
    if (!outside || w(id).attraction?.deal) return;
    const p = outsideDeal({ character: characters[id]!, wrestler: w(id) }, how, world.identity.seed, cal.week, world.contacts, office);
    outside = { ...outside, cast: [...outside.cast, p] };
  };
  let nextCharacterSeq = world.nextCharacterSeq;
  const rng = openStreams(world.rng);

  // ---- working copy (the input world is never touched) ----------------------
  const wrestlers: Record<string, MutableWrestler> = {};
  // Working copies of the live wrestlers only: the roster and the pool (everyone else is history and stays as is).
  for (const id of [...promo0.roster, ...world.talentPool.map((e) => e.id)].sort()) wrestlers[id] = { ...world.wrestlers[id]! };
  let roster = [...promo0.roster].sort(byId);
  let rels: Relationship[] = [...world.relationships]; // key-ordered
  let cash: number = promo0.cash;
  const openingCash = promo0.cash;
  let eventSeq = world.nextEventSeq;
  let ledgerSeq = world.nextLedgerSeq;
  const events: SimEvent[] = [];
  const ledger: LedgerEntry[] = [];

  // Where each night's show is, so every event records its place and show occurrence [override O88].
  const nightTown = new Map(weekNights(cal).map((n) => [n.day, townAtIndex(world, n.townIndex)!.id]));
  /** Where in the week the tick is, for events without a show night [override O100]. */
  let weekPhase: 'start_of_week' | 'end_of_week' = 'start_of_week';
  const emit = (type: EventType, day: Weekday | null, participants: readonly string[], payload: Record<string, unknown>): void => {
    const townId = day === null ? null : nightTown.get(day) ?? null;
    events.push({ id: `E${eventSeq++}`, week: cal.week, day, townId, showId: townId === null ? null : `W${cal.week}-${day}`, phase: day !== null ? 'night' : weekPhase, type, participants: [...participants].sort(byId), payload });
  };
  const post = (account: LedgerAccount, amount: Cents, day: Weekday | null, townId: string | null, party: string | null = null): void => {
    ledger.push({ seq: ledgerSeq++, week: cal.week, day, townId, account, amount, party });
    cash += amount;
    if (!Number.isSafeInteger(cash)) throw new Error('tick: cash left the safe-integer range');
  };
  const w = (id: string): MutableWrestler => {
    const x = wrestlers[id];
    if (!x) throw new Error(`tick: unknown wrestler ${id}`);
    return x;
  };

  // ---- start of week ---------------------------------------------------------
  emit('week_start', null, [], { calendar: cal });
  // Television (D166): the station's offer comes at the start of its week.
  const tv0 = world.tv;
  if (tv0 && cal.week === tv0.offered && !tv0.rolling) {
    emit('tv_offer', null, [promo0.staff.owner.id], { station: tv0.station.name, callSign: tv0.station.callSign, reach: tv0.station.reach, from: tv0.from, review: tv0.review, decide: tv0.decide, until: tv0.until, production: tv0.production, pilotFee: tv0.pilotFee, fee: tv0.fee });
  }
  // The opening allowance (Parking lot 70): a man who retires or leaves without the office choosing it (not let go, not
  // a tour's end) returns what he was charged while it's open, in time for this week's signings.
  let refunded = openAllowance(promo0.allowance, cal.week);
  // His age in whole years, for the mail about him (D205): what the office knows of a man it employs.
  const yearsOld = (id: string) => (characters[id] ? { age: Math.floor(ageAt(characters[id]!, cal.week)) } : {});
  const refund = (id: string, why: 'retired' | 'departed' | 'jumped', leaving: string | undefined) => {
    const charge = refunded?.charged?.[id];
    if (!refunded || charge === undefined || leaving === 'not_renewed' || leaving === 'tour_ended') return;
    const { [id]: _paid, ...rest } = refunded.charged!;
    refunded = Object.freeze({ ...refunded, left: cents(refunded.left + charge), charged: Object.freeze(rest) });
    emit('allowance_refund', null, [id], { wrestlerId: id, charge, left: refunded.left, until: refunded.until, why, ...yearsOld(id) });
  };
  for (const id of roster) {
    const x = w(id);
    if (x.pendingRetirement) {
      x.status = 'retired';
      x.pendingRetirement = false;
      x.pendingDeparture = false;
      delete x.letGo;
      gone.add(id);
      emit('retirement', null, [id], { longevity: x.longevity, ...yearsOld(id) });
      refund(id, 'retired', x.leaving);
    } else if (x.pendingDeparture) {
      x.status = 'departed';
      x.pendingDeparture = false;
      gone.add(id);
      // Not renewed (D157): he worked out the week he was advertised for, and goes now.
      // Jumped for money (D157): to the outside office named when he decided.
      const leaving = x.leaving, letGo = x.letGo, office = x.jumpedTo ? world.contacts.find((k) => k.id === x.jumpedTo) : undefined;
      delete x.leaving;
      delete x.letGo;
      delete x.jumpedTo;
      if (leaving !== 'tour_ended') sendAway(id, letGo ? 'released' : 'left', office?.id);
      emit('departure', null, [id], { promoterLoyalty: x.promoterLoyalty, weeksUnbooked: x.weeksUnbooked, ...(leaving ? { reason: leaving } : {}), ...(office ? { officeId: office.id, office: office.office, promoter: office.name } : {}), ...yearsOld(id) });
      refund(id, leaving === 'jumped' ? 'jumped' : 'departed', leaving);
    }
  }
  roster = roster.filter((id) => w(id).status !== 'retired' && w(id).status !== 'departed');
  // Suspensions (§4.13): a wrestler serves the rest of the week he was suspended plus `suspendedWeeksLeft` full weeks.
  for (const id of roster) {
    const x = w(id);
    if (x.status !== 'suspended') continue;
    if (x.suspendedWeeksLeft > 0) x.suspendedWeeksLeft -= 1;
    else { x.status = 'active'; emit('suspension_end', null, [id], {}); }
  }
  // Away after a loser-leaves-town loss (D150): he misses `awayWeeksLeft` more full weeks, then comes back to a lift.
  for (const id of roster) {
    const x = w(id);
    if (x.status !== 'away') continue;
    if ((x.awayWeeksLeft ?? 0) > 0) x.awayWeeksLeft = (x.awayWeeksLeft ?? 0) - 1;
    else { x.status = 'active'; delete x.awayWeeksLeft; x.returnedWeek = cal.week; emit('returned', null, [id], {}); }
  }
  // Personal deals (D156, D157). Economy 2 commits points against the gate instead of weighting a pool.
  const pointLimit = world.economy?.version === 2 ? c.CONTRACT_POINT_CAP : undefined;
  const payroll = world.economy ? payrollOf(world.economy, c) : null;
  const market = payroll ? marketOf(world, payroll) : 1;
  // Salary talks (D253): he names his last price. Absent in an older career, which keeps one counter and one draw.
  const talks = payroll ? talksOf(world.economy) : null;
  if (payroll) for (const id of roster) if (!w(id).deal && !w(id).attraction?.deal) throw new Error(`tick: ${id} is on a personal-deal roster without a deal`);
  let rosterPrecedent = promo0.rosterPrecedent;
  /** Do Business events (§4.12–4.13), applied after the week's per-match updates and shocks (§6.3 order). */
  const dbEvents = new Map<string, number>();
  /** Popularity events per town this week (§5.8): made it right +5, declined −8. */
  const townEvents = new Map<string, number>();
  const makeItRightCosts: Array<{ townId: string; cost: Cents; day: Weekday | null }> = [];
  const fired = new Set<string>();
  const pendingAngles: string[] = [];
  /** Outside offices; "other" recruits who worked elsewhere are tied to one as they arrive [override O91]. */
  let contacts = world.contacts;

  // AI estimates (§1.6): persistent errors drawn lazily on `belief`, in a fixed order: the announcer's debut
  // alignments for arrivals, the owner's, the booker's (start of week), then the announcer's (during the nights).
  const book = new WeeklyScouting(world.estimates, rng.belief);

  // Talent arrivals (§9): school graduates, then "other" recruits, into the pool [overrides O71, O72].
  let talentPool: PoolEntry[] = [...world.talentPool];
  /**
   * Every name billed on the territory's record (D118): the live working copy, the world's records (a departed or
   * retired man's included) and, in a mixed world (D143), archived unsigned prospects' too.
   */
  const billedNames = (): Set<string> => new Set([
    ...[...Object.values(world.wrestlers), ...Object.values(wrestlers)].map((x) => x.ringName ?? x.name),
    ...(outside?.cast.map(p => appointment(p).billed) ?? []),
    ...(world.divisions || outside ? world.pastProspects.map((pp) => pp.wrestler.ringName ?? pp.wrestler.name) : []),
  ]);
  const legalNames = () => new Set([...Object.values(characters).map(ch => ch.name), ...world.pastProspects.map(pp => pp.character.name),
    ...(outside ? [...outside.cast.map(p => appointment(p).name), ...contacts.map(x => x.name)] : [])]);
  const arrivals = outside ? {
    school: poissonFromUniform(LIVING.ARRIVALS.school, rng.talent.nextFloat()),
    other: poissonFromUniform(LIVING.ARRIVALS.other, rng.talent.nextFloat()),
  } : drawArrivals(c, rng.talent);
  if (arrivals.school + arrivals.other > 0) {
    const taken = legalNames();
    const fresh: Array<Omit<WrestlerState, 'alignment'>> = [];
    for (const source of [...Array<'school'>(arrivals.school).fill('school'), ...Array<'other'>(arrivals.other).fill('other')]) {
      const id = characterId(nextCharacterSeq++);
      const name = drawName(rng.talent, taken);
      taken.add(name);
      const p = generateProspect({ id, name, source, week: cal.week }, rng.talent, { p: c.OTHER_BOOM_P, mean: c.OTHER_BOOM_MEAN });
      // A mixed world names every wrestler's division (D143).
      editCharacters()[id] = deepFreeze(world.divisions ? { ...p.character, division: 'men' as const } : p.character);
      fresh.push(p.wrestler);
    }
    // Debut alignments by the announcer (§7.3), against the current roster's balance.
    const annId0 = promo0.staff.announcer.id, framing0 = promo0.staff.announcer.grades.framing / 100;
    const faces = roster.filter((id) => w(id).alignment === 'face').length;
    const align = assignDebutAlignments(fresh.map((x) => ({
      id: x.id,
      estFace: book.estimate(annId0, x.id, 'face', x.grades.face.value, framing0),
      estHeel: book.estimate(annId0, x.id, 'heel', x.grades.heel.value, framing0),
    })), faces, roster.length);
    // Every name on the territory's record is taken, a departed or retired man's included (D118): the working copy holds
    // only the live wrestlers, so read the world's records too.
    const billed = billedNames();
    for (const x of fresh) {
      const ringName = billedName(rng.naming, world.identity.seed, x.name, align[x.id]!, billed).display; // D118
      billed.add(ringName);
      wrestlers[x.id] = { ...x, alignment: align[x.id]!, ringName };
      talentPool.push({ id: x.id, arrivedWeek: cal.week });
      if (characters[x.id]!.source === 'other' && rng.info.nextFloat() < c.CONTACT_TIE_P_OTHER) contacts = tieWrestler(contacts, x.id, c, rng.info);
      if (!outside) emit('arrival', null, [x.id], { wrestlerId: x.id, name: wrestlers[x.id]!.ringName ?? x.name, source: characters[x.id]!.source, alignment: align[x.id]!, age: ageAt(characters[x.id]!, cal.week) });
    }
  }
  // A mixed world's women's prospect (D143): one in week `from`, then every `every` weeks, through ordinary free agency.
  // Who she is comes from her own stream, fixed by the seed and the absolute week, so a reload or a delegated week
  // never rerolls her; her side is the announcer's read on that stream, balancing the women on the roster.
  const stream = world.divisions?.prospects;
  if (stream && cal.week >= stream.from && (cal.week - stream.from) % stream.every === 0) {
    const r = new RngStream(seedIndexedStream(world.identity.seed, 'women_prospect', cal.week));
    const taken = legalNames();
    const id = characterId(nextCharacterSeq++);
    const name = drawWomanName(r, taken);
    const p = generateProspect({ id, name, source: 'school', week: cal.week }, r, { p: c.OTHER_BOOM_P, mean: c.OTHER_BOOM_MEAN });
    editCharacters()[id] = deepFreeze({ ...p.character, division: 'women' as const });
    const annId = promo0.staff.announcer.id, framing = promo0.staff.announcer.grades.framing / 100;
    const read = new EstimateBook([], r);
    const women = roster.filter((x) => divisionOf(characters[x]) === 'women');
    const alignment = assignDebutAlignments([{
      id, estFace: read.estimate(annId, id, 'face', p.wrestler.grades.face.value, framing), estHeel: read.estimate(annId, id, 'heel', p.wrestler.grades.heel.value, framing),
    }], women.filter((x) => w(x).alignment === 'face').length, women.length)[id]!;
    const ringName = billedWomanName(r, name, alignment, billedNames()).display;
    wrestlers[id] = { ...p.wrestler, alignment, ringName };
    talentPool.push({ id, arrivedWeek: cal.week });
    if (!outside) emit('arrival', null, [id], { wrestlerId: id, name: ringName, source: 'school', alignment, age: ageAt(characters[id]!, cal.week) });
  }
  let marketView: OwnerView['market'];
  if (outside) {
    const seed = world.identity.seed, week = cal.week;
    const wearing = new Set<string>(), worn = new Map<string, 'around' | 'finished'>();
    for (const pp of world.pastProspects) if (pp.wrestler.face) worn.set(pp.wrestler.face, 'finished');
    for (const old of Object.values(world.wrestlers)) if (old.face) worn.set(old.face, 'finished');
    for (const p of outside.cast) {
      const { face } = appointment(p);
      if (face) worn.set(face, 'around');
    }
    for (const id of [...roster, ...talentPool.map(e => e.id)]) {
      const face = w(id).face;
      if (face) { wearing.add(face); worn.set(face, 'around'); }
    }
    // The draft's schedule is already encoded as a synthetic arrival date. This week's newcomers have no face yet, which
    // is what tells them apart: they find their places in marketWeek.
    talentPool = talentPool.map(e => {
      if (e.listing || !w(e.id).face) return e;
      return { ...e, listing: { why: 'undrafted', until: e.arrivedWeek + c.UNSIGNED_WEEKS } };
    });
    const listed = new Map(talentPool.map(e => [e.id, { character: characters[e.id]!, wrestler: w(e.id) }]));
    const result = marketWeek({ seed, week, market: outside, pool: talentPool, listed, wearing, worn,
      pull: territoryPull(world.history.flatMap(h => h.shows.filter(s => s.kind === 'loop').map(s => s.gate)), promo0.prestige),
      contacts, nextSeq: nextCharacterSeq, c, ...(week % LIVING.QUARTER === 0 ? { names: legalNames(), billed: billedNames() } : {}) });
    outside = result.market;
    if (result.expired.length) {
      const expired = new Set(result.expired);
      book.forget(expired);
      pastRelationships = Object.freeze(pastRelationships.filter(r => !expired.has(r.a) && !expired.has(r.b)));
    }
    marketExits = { retired: result.retired, dropped: result.out.length - result.retired };
    nextCharacterSeq = result.nextSeq;
    const offices = Object.fromEntries(contacts.map(x => [x.id, x.office]));
    const stretch = outside.stretch;
    if (result.started?.officeId) emit('market_stretch', null, [], { kind: stretch.kind, cause: stretch.cause,
      officeId: result.started.officeId, office: offices[result.started.officeId] });
    for (const { id, name, officeId } of result.gone) {
      emit('market_signed', null, [id], { wrestlerId: id, name, officeId, office: offices[officeId] });
      const x = w(id);
      if (x.face) wearing.delete(x.face);
      const yours = talentPool.find(e => e.id === id)?.listing?.yours;
      if (yours) x.status = yours.how === 'released' ? 'released' : 'departed';
      else { unlisted.add(id); delete editCharacters()[id]; delete wrestlers[id]; }
    }
    talentPool = talentPool.filter(e => !result.gone.some(x => x.id === e.id));
    for (const p of result.out) {
      gone.add(p.id);
      if (!p.yours) unsignedExits.add(p.id);
      if (p.listed && !p.yours) pastProspects.push(deepFreeze({ character: p.character,
        wrestler: { ...p.wrestler, status: 'unsigned' as const }, arrivedWeek: p.since, leftWeek: week }));
    }
    const joined: string[] = [];
    for (const { person, listing } of result.joined) {
      const { id, character, wrestler } = person;
      editCharacters()[id] = deepFreeze(character);
      wrestlers[id] = { ...wrestler };
      wearing.add(wrestler.face!);
      talentPool.push({ id, arrivedWeek: week, listing });
    }
    let places = LIVING.LIST_LIMIT - talentPool.filter(e => e.listing).length;
    const available: PoolEntry[] = [];
    for (const e of talentPool) {
      if (e.arrivedWeek !== week || e.listing?.why === 'undrafted') { available.push(e); continue; }
      const x = w(e.id), character = characters[e.id]!, name = x.ringName ?? x.name;
      let listing = e.listing;
      if (!listing) {
        const face = faceFor(seed, { character, ringName: name }, wearing, worn, week);
        if (!face || places <= 0) {
          // A school graduate or outsider with nowhere to debut takes a first deal away.
          const r = new RngStream(seedKeyedStream(seed, 'market', 'debut/' + week + '/' + e.id));
          const officeId = stretch.kind === 'thin' ? stretch.officeId! : contacts[Math.floor(r.nextFloat() * contacts.length)]!.id;
          const [lo, hi] = LIVING.ELSEWHERE;
          const until = week + lo + Math.floor(r.nextFloat() * (hi - lo + 1));
          outside = { ...outside, cast: [...outside.cast, { id: e.id, character, wrestler: x, officeId, since: week, until, forgetAt: week + LIVING.REMEMBER }] };
          delete editCharacters()[e.id];
          delete wrestlers[e.id];
          continue;
        }
        places--;
        x.face = face;
        wearing.add(face);
        const rng = new RngStream(seedKeyedStream(seed, 'market', 'stay/' + week + '/' + e.id));
        const until = week + stayWeeks(x.starPower, stretch.kind, rng.nextFloat());
        listing = { why: character.source === 'school' ? 'school' : 'new', until };
      }
      available.push({ ...e, listing });
      joined.push(e.id);
      emit('market_joined', null, [e.id], { wrestlerId: e.id, name, why: listing.why, until: listing.until,
        ...(listing.officeId ? { officeId: listing.officeId } : {}) });
    }
    talentPool = available;
    marketView = deepFreeze({ stretch, offices, joined, gone: result.gone, ...(outside.last ? { last: outside.last } : {}) });
  } else {
    // Unsigned expiries: a prospect stays UNSIGNED_WEEKS weeks.
    for (const e of talentPool) {
      if (cal.week - e.arrivedWeek < c.UNSIGNED_WEEKS) continue;
      w(e.id).status = 'unsigned';
      pastProspects.push(Object.freeze({ character: characters[e.id]!, wrestler: Object.freeze({ ...w(e.id) }), arrivedWeek: e.arrivedWeek, leftWeek: cal.week }));
      delete editCharacters()[e.id];
      delete wrestlers[e.id];
      gone.add(e.id);
      emit('unsigned_expiry', null, [e.id], { wrestlerId: e.id, arrivedWeek: e.arrivedWeek });
    }
    talentPool = talentPool.filter((e) => cal.week - e.arrivedWeek < c.UNSIGNED_WEEKS);
  }

  // Owner decisions (§7.1): price, then roster changes, from the office view (brief §3.9).
  const ownerId = promo0.staff.owner.id;
  const ownerSkill = promo0.staff.owner.grades.talentEvaluation / 100;
  const ownerEntry = (id: string): OwnerRosterEntry => {
    const x = w(id);
    const g = x.grades;
    const terms = payroll && characters[id] && (x.deal || !x.attraction?.deal) ? worthOf(world.identity.seed, x, characters[id]!, market, payroll) : null;
    return Object.freeze({
      id, name: x.ringName ?? x.name, ...(x.ringName && x.ringName !== x.name ? { legalName: x.name } : {}), starPower: x.starPower, status: x.status,
      ...(mixed ? { division: divisionOf(characters[id]) } : {}),
      ...(x.alignment ? { alignment: x.alignment } : {}),
      ...(characters[id] ? { age: Math.floor(ageAt(characters[id]!, cal.week)) } : {}),
      record: reliabilityBand(x.doBusiness, c),
      // Career matches are a public record (D158); the office reads them only under a roster philosophy.
      ...(rosterStyleOf(world) ? { careerMatches: x.careerMatches } : {}),
      est: Object.freeze({
        physicality: book.estimate(ownerId, id, 'physicality', g.physicality.value, ownerSkill),
        storytelling: book.estimate(ownerId, id, 'storytelling', g.storytelling.value, ownerSkill),
        persona: book.estimate(ownerId, id, 'persona', g.persona.value, ownerSkill),
      }),
      // The booker's read of his face and heel work, only where the booker already has one: no new records, no draws (D128 H4).
      ...((sf, sh) => (sf !== null && sh !== null ? { sides: Object.freeze({ face: sf, heel: sh }) } : {}))(
        book.peek(promo0.staff.booker.id, id, 'face', g.face.value, promo0.staff.booker.grades.talentEvaluation / 100),
        book.peek(promo0.staff.booker.id, id, 'heel', g.heel.value, promo0.staff.booker.grades.talentEvaluation / 100)),
      ...(x.turnedWeek !== undefined ? { turnedWeek: x.turnedWeek, turnShare: turnShare(x.turnedWeek, cal.week, c) } : {}),
      ...(x.deal && terms ? { deal: Object.freeze({ guarantee: x.deal.guarantee, points: x.deal.points, endsWeek: x.deal.endsWeek, worth: terms.guarantee, weeksShort: x.weeksShort ?? 0, ...(x.deal.traded ? { traded: x.deal.traded } : {}), ...(talks && x.owed ? { owed: x.owed } : {}), ...(talks && x.saidNo !== undefined ? { saidNo: x.saidNo } : {}) }) } : {}),
      ...(x.deal && terms && pointLimit !== undefined ? { raisePoints: terms.points } : {}),
      // A prospect's ask (D157): the deal he'd sign for this week, shown before you sign him.
      ...(!x.deal && terms ? { ask: Object.freeze(terms) } : {}),
      ...(payroll && x.pendingDeparture && x.leaving === 'not_renewed' ? { leaving: true as const } : {}),
    });
  };
  const allowance0 = refunded;
  let allowance = allowance0;
  // The names wait for the date even when their show has no extra tickets to charge for (I461).
  const soldPair = soldFor(tv0, cal.week);
  const soldLift = soldPair?.every((id) => roster.includes(id) && w(id).status === 'active')
    ? saturdayAir(tv0?.waiting, cal.week, [{ wrestlers: soldPair }]).lift : 0;
  const ownerView: OwnerView = Object.freeze({
    calendar: cal, cash: promo0.cash, ticketPrice: promo0.ticketPrice, archetype: promo0.staff.owner.archetype, owner: promo0.staff.owner.grades,
    payoffPct: payoffPctOf(payoffDialForArchetype(promo0.staff.owner.archetype), c),
    ...(pointLimit !== undefined ? { pointLimit, ...(promo0.pointsCap !== undefined ? { pointsCap: promo0.pointsCap } : {}) } : {}),
    roster: Object.freeze(roster.map(ownerEntry)),
    ...(marketView ? { market: marketView } : {}),
    pool: Object.freeze(talentPool.map(e => e.listing ? deepFreeze({ ...ownerEntry(e.id), listing: e.listing }) : ownerEntry(e.id))),
    history: world.history,
    lastTentpole: promo0.lastTentpole,
    // The hall rules (D198): the forecast nets each hall's own rent.
    ...(world.halls ? { halls: world.halls } : {}),
    ...(world.admission ? { admission: world.admission, ...(promo0.saturdayPrice !== undefined ? { saturdayPrice: promo0.saturdayPrice } : {}),
      ...(promo0.saturdayBy ? { saturdayBy: promo0.saturdayBy } : {}),
      ...((n) => (n ? ((t) => ({ saturdayTown: t, ...((h) => (h ? { saturdayHouses: h } : {}))((promo0.saturdayHouses ?? seedSaturdayHouses(world.history))[t]) }))(townAtIndex(world, n.townIndex)!.id) : {}))(weekNights(cal).find((n) => n.card === 'big')) } : {}),
    ...(world.tvRules && soldPair ? { soldPair } : {}),
    ...(soldLift > 0 ? { sold: soldLift } : {}),
    ...(rosterStyleOf(world) ? { rosterStyle: rosterStyleOf(world)! } : {}),
    // The opening allowance (D135), while signings draw on it: what's left and what each prospect would charge.
    ...(allowance0 ? { allowance: Object.freeze({ left: allowance0.left, charges: Object.freeze(Object.fromEntries(talentPool.map((e) => [e.id, chargeFor(w(e.id), allowance0)]))) }) } : {}),
  });
  /**
   * The owner answers a broken finish at the start of the week after it [overrides O69, O94], from what his inbox
   * holds by now (O91). He may ask the booker to look into an outside account once; the finding arrives a week later.
   * Consequences follow the truth: firing a truly reliable wrestler costs every remaining wrestler UNJUST_FIRING_LOYALTY.
   */
  /** The owner's inbox: what may reach him, named as of now [overrides O91, O97]. */
  const ownerRoute = (incidents: ReadonlySet<string>): Recipient => ({
    id: promo0.staff.owner.id, roles: ['owner'], bookerId: promo0.staff.booker.id, incidents,
    nameOf: (id) => wrestlers[id]?.ringName ?? characters[id]?.name ?? world.characters[id]?.name ?? contacts.find((x) => x.id === id)?.name,
  });
  const decideRecovery = (p: PendingRecovery, carried: PendingRecovery[], view: OwnerView): void => {
    // Only offenders still on the roster face a personnel decision; if they've all gone, the case is closed for
    // personnel and only the town is left to answer [override O97].
    const offenders = p.offenders.filter((o) => roster.includes(o));
    // A broken finish at the new market's Saturday (D197) is answered there too: it isn't one of the circuit's towns.
    const town = (world.towns.find((t) => t.id === p.townId) ?? (world.market?.id === p.townId ? world.market : undefined))!;
    const pops = world.towns.map((t) => t.population).sort((a, b) => a - b);
    const medianPop = pops.length % 2 ? pops[(pops.length - 1) / 2]! : (pops[pops.length / 2 - 1]! + pops[pops.length / 2]!) / 2;
    const bookerId = promo0.staff.booker.id;
    if (p.verifying) {
      for (const o of offenders) {
        const f = bookerFinding({ disposition: p.disposition[o]!, lockerRoomMgmt: promo0.staff.booker.grades.lockerRoomMgmt }, c, rng.info);
        emit('booker_finding', null, [bookerId, o], { incident: p.incident, bookerId, about: o, account: f.account, correct: f.correct });
      }
    }
    // His inbox about this case: what was delivered by now, plus the booker's finding just reported.
    const fresh = routeFacts(discloseFacts(events.filter((e) => e.type === 'booker_finding' && e.payload.incident === p.incident)), ownerRoute(new Set()));
    const items = [...world.inbox.filter((it) => it.incident === p.incident && deliveredByStartOf(it, cal.week)), ...fresh].sort(byDelivery);
    const accounts: Record<string, 'reliable' | 'unreliable'> = {};
    const findings: Record<string, 'reliable' | 'unreliable'> = {};
    for (const it of items) {
      const about = it.content.about as string | undefined, account = it.content.account as 'reliable' | 'unreliable' | undefined;
      if (!about || !account || !offenders.includes(about)) continue;
      if (it.claim === 'outside_account') accounts[about] = account;
      if (it.claim === 'booker_finding') findings[about] = account;
    }
    const victim0 = p.victim !== null && roster.includes(p.victim) ? p.victim : null;
    // A story angle sets the offender against the wronged opponent: only within a division (D144).
    const divided = victim0 !== null && offenders.some((o) => divisionOf(characters[o]) !== divisionOf(characters[victim0]));
    const incident: Incident = {
      id: p.incident, phase: p.verifying ? 'after_finding' : 'first', week: cal.week, ...(divided ? { divided: true as const } : {}),
      matchId: p.matchId, offenders, victim: victim0, townId: town.id, townPopulation: town.population, loopMedianPopulation: medianPop,
      reliability: Object.fromEntries(offenders.map((o) => [o, reliabilityBand(p.record[o]!, c)])), accounts, findings,
      bookerAccuracy: 0.5 + 0.5 * promo0.staff.booker.grades.lockerRoomMgmt / 100,
      canVerify: !p.verifying && Object.keys(accounts).length > 0,
      available: roster.filter((id) => w(id).status === 'active').length,
      activeOffenders: offenders.filter((o) => w(o).status === 'active').length,
      legal: recoveryLegal({ offenders, victim: victim0, divided, canVerify: !p.verifying && Object.keys(accounts).length > 0 }, c),
    };
    const plan = hooks.recoveryDecision({ constants: c, view, incident, items });
    const illegal = checkRecoveryPlan(incident.legal, plan);
    if (illegal) throw new DecisionRejected('recovery', `recovery:${incident.id}:${incident.phase}`, `tick: ${p.incident}: illegal recovery plan: ${illegal}`);
    if (plan.verify) {
      carried.push({ ...p, decideWeek: cal.week + 1, verifying: true });
      emit('recovery_deferred', null, [promo0.staff.owner.id, bookerId], { incident: p.incident, matchId: p.matchId, offenders });
      return;
    }
    const victim = incident.victim;
    for (const o of offenders) {
      const x = w(o);
      if (plan.fire) {
        const unjust = trulyReliable(p.disposition[o]!, c);
        x.status = 'released';
        x.suspendedWeeksLeft = 0;
        x.promoterLoyalty = 0;
        fired.add(o);
        gone.add(o);
        dbEvents.set(o, (dbEvents.get(o) ?? 0) + FIRING.doBusiness);
        roster = roster.filter((id) => id !== o);
        emit('release', null, [promo0.staff.owner.id, o], { wrestlerId: o, reason: 'double_cross', incident: p.incident });
        // The loyalty cost follows the truth (O93); what the dressing room says follows what the boys believe [override O96].
        const cost = unjust ? unjustFiringLoyalty(p.disposition[o]!, c) : 0;
        if (cost !== 0) for (const id of roster) w(id).promoterLoyalty = clampGrade(w(id).promoterLoyalty + cost);
        const read = lockerRoomRead(o, unjust);
        if (read.rawDeal * 2 >= read.of && read.of > 0) emit('locker_room_reaction', null, [o], { incident: p.incident, wrestlerId: o, rawDeal: read.rawDeal, of: read.of, loyalty: cost });
      } else if (plan.suspendWeeks > 0) {
        const fx = suspensionEffects(traitValue(characters[o]!, 'loyalty'), traitValue(characters[o]!, 'ego'), rng.refusal.normal(), rng.refusal.normal());
        // It starts with this whole week [override O94]; overlapping suspensions keep the later return date [override O97].
        const left = plan.suspendWeeks - 1;
        x.suspendedWeeksLeft = x.status === 'suspended' ? Math.max(x.suspendedWeeksLeft, left) : left;
        x.status = 'suspended';
        x.promoterLoyalty = clampGrade(x.promoterLoyalty + fx.promoterLoyalty);
        dbEvents.set(o, (dbEvents.get(o) ?? 0) + fx.doBusiness);
        emit('suspension', null, [o], { incident: p.incident, wrestlerId: o, weeks: plan.suspendWeeks, returnWeek: cal.week + x.suspendedWeeksLeft + 1, doBusiness: fx.doBusiness, promoterLoyalty: fx.promoterLoyalty });
      }
      if (plan.storyAngle && victim !== null) {
        x.refusalPrecedent += 0.8;
        rosterPrecedent += 0.2;
        pendingAngles.push(pairKey(o, victim));
      }
    }
    // Make it right: free once he's fired; otherwise a free return show's costs, or −8 for declining.
    let popularity: number;
    if (plan.fire && offenders.length) popularity = 5;
    else if (plan.makeItRight) {
      popularity = 5;
      makeItRightCosts.push({ townId: town.id, day: null, cost: cents(makeItRightCost(rent(cents(0), c, hallFee(world.halls, town.capacity)), travel(p.crew, promo0.staff.owner.grades.financialMgmt, c), production(promo0.dials.production, c))) });
    } else popularity = -8;
    townEvents.set(town.id, (townEvents.get(town.id) ?? 0) + popularity);
    const { verify: _v, ...shown } = plan;
    emit('recovery', null, [...offenders, ...(victim ? [victim] : [])], {
      incident: p.incident, matchId: p.matchId, townId: town.id, offenders, victim, ...shown, fire: shown.fire && offenders.length > 0,
      suspendWeeks: offenders.length ? shown.suspendWeeks : 0, storyAngle: shown.storyAngle && victim !== null && offenders.length > 0, popularity,
      ...(offenders.length ? {} : { closed: 'offenders_gone' }),
    });
  };
  /**
   * What the dressing room believes about a firing [override O96]: each remaining wrestler reads it right with probability
   * LOCKER_ROOM_READ, swayed by his Affinity with the fired man (± LOCKER_ROOM_AFFINITY_SWAY × Affinity/100). One `info`
   * float per wrestler, in roster order.
   */
  const lockerRoomRead = (firedId: string, unjust: boolean): { rawDeal: number; of: number } => {
    let rawDeal = 0;
    for (const id of roster) {
      const rel = findRelationship(rels, id, firedId);
      const aff = rel ? (rel.a === id ? rel.affinity.a : rel.affinity.b) : 0;
      if (rng.info.nextFloat() < rawDealChance(unjust, aff, c)) rawDeal++;
    }
    return { rawDeal, of: roster.length };
  };

  // Recoveries from last week's broken finishes, decided now from the inbox [override O94]; the owner's view is
  // rebuilt afterwards if anyone was fired or suspended (his estimates are memoized, so no new draws).
  const carried: PendingRecovery[] = [];
  let decidedAny = false;
  for (const p of world.pendingRecoveries) {
    if (p.decideWeek !== cal.week) { carried.push(p); continue; }
    decideRecovery(p, carried, ownerView);
    decidedAny = true;
  }
  let ownerViewNow: OwnerView = decidedAny ? Object.freeze({ ...ownerView, roster: Object.freeze(roster.map(ownerEntry)) }) : ownerView;
  // Renewals (D156, D157), under personal deals: each deal that ends this week, settled before the owner's other
  // decisions and before booking, in deal-key order. He asks for his worth now (it can be less than he has). The owner
  // accepts, counters or lets him go; a counter is taken by one draw keyed by the expiring deal, so the same counter gets
  // the same answer on a reload. Accepted guarantees are committed as they're signed, so the next renewal sees them. A
  // wrestler not renewed works this week on his old deal and leaves at its end; a champion's belt is vacated then. A
  // wrestler suspended or away when his deal ends is asked when he's back.
  // Each renewal is decided against next week's roster as the batch leaves it (D160): after each one the owner's view is
  // rebuilt, with the new deal or the wrestler marked leaving, so the next renewal (and the owner's release and hire)
  // can't count a wrestler already on his way out. No new draws: the estimates are memoized.
  if (payroll) {
    // A heads-up four weeks out (D157): the booker's memo that a deal is ending, and whether he'll want more.
    for (const id of [...roster].sort()) {
      const x = w(id);
      if (x.status !== 'active' || !x.deal || x.deal.endsWeek !== cal.week + DEAL_HEADS_UP_WEEKS) continue;
      const r = worthOf(world.identity.seed, x, characters[id]!, market, payroll).guarantee / x.deal.guarantee;
      emit('deal', null, [ownerId, id], { kind: 'ending', key: x.deal.key, wrestlerId: id, signedWeek: x.deal.signedWeek, endsWeek: x.deal.endsWeek, guarantee: x.deal.guarantee, points: x.deal.points, trend: r > 1.1 ? 'more' : r < 0.9 ? 'less' : 'same' });
    }
    const due = roster.filter((id) => w(id).status === 'active' && w(id).deal !== undefined && w(id).deal!.endsWeek <= cal.week).sort((a, b) => (w(a).deal!.key < w(b).deal!.key ? -1 : 1));
    let committed = 0;
    // The talks (D253, I523): he opens with his ask and his reasons; an offer he won't take gets the least he'd sign for,
    // and an insult gets nothing. He signs for what he said whatever was offered first, so trying offers tells nobody more.
    const talkRenewal = (id: string, t: NonNullable<typeof talks>): void => {
      const x = w(id), ch = characters[id]!, from = x.deal!, key = `renewal:${from.key}`, mood = moodOf(x.promoterLoyalty);
      const reject = (why: string): never => { throw new DecisionRejected('renewal', key, `tick: ${why}`); };
      const ask: TalkAsk = askFor(worthOf(world.identity.seed, x, ch, market, payroll), circumstancesOf({
        id, age: Math.floor(ageAt(ch, cal.week)), starPower: x.starPower, deal: from, ...(x.owed ? { owed: x.owed } : {}), ...(x.saidNo !== undefined ? { no: true } : {}), mood, week: cal.week, history: world.history, economy: world.economy!, reigns: promo0.title?.lineage ?? [],
        // The others as the week opened: answering one letter doesn't change the next.
        others: promo0.roster.flatMap((o) => { const y = world.wrestlers[o], d = y?.deal; return o === id || !d || y.attraction || y.status !== 'active' ? [] : [{ id: o, starPower: y.starPower, guarantee: d.guarantee, signedWeek: d.signedWeek, ...(d.cut !== undefined ? { cut: d.cut } : {}) }]; }),
      }, t), t, pointLimit === undefined ? (p) => Math.round(p * 1000) / 1000 : offerablePoints);
      const short = shortOpen(ageAt(ch, cal.week), x.starPower, from.power, t), terms = Object.freeze({ guarantee: ask.guarantee, points: ask.points });
      const situation = Object.freeze({ wrestlerId: id, deal: from, ask: terms, holdsTitle: promo0.title?.holder === id, committed, mood, talk: Object.freeze({ reasons: ask.reasons, sure: ask.sure, perPoint: ask.perPoint, short }) });
      const answer = (s: typeof situation & { last?: { price: Offer; offer: Offer } }): RenewalAnswer => (hooks.renewalDecision ? hooks.renewalDecision({ constants: c, view: ownerViewNow, situation: s }) : renewalPolicy(ownerViewNow, s, c, payroll));
      const room = renewalRoom(ownerViewNow, id), a = answer(situation), newKey = `${id}/${nextSigning(from)}`;
      const base = { key: from.key, signedWeek: from.signedWeek, ask: ask.guarantee, askPoints: ask.points, from: from.guarantee, fromPoints: from.points };
      const sign = (how: 'accepted' | 'countered', o: Offer, more: Record<string, unknown> = {}): void => {
        if (o.points > room) reject(`the new deal exceeds the point limit. Up to ${room} points are available.`);
        x.deal = talkDeal(ask, o, { key: newKey, week: cal.week, term: payroll.TERM, power: x.starPower, since: from.since ?? from.signedWeek }, t);
        x.promoterLoyalty = clamp(x.promoterLoyalty + gladOf(x.deal.cut!, t), 0, 100);
        delete x.owed; delete x.saidNo;
        committed += o.guarantee - from.guarantee;
        emit('deal', null, [ownerId, id], { kind: 'renewed', how, ...base, ...more, newKey, guarantee: o.guarantee, points: o.points, endsWeek: x.deal.endsWeek });
      };
      const leave = (how: 'refused' | 'let_go', more: Record<string, unknown> = {}): void => {
        x.pendingDeparture = true;
        x.leaving = 'not_renewed';
        if (how === 'let_go' && outside) x.letGo = true;
        emit('deal', null, [ownerId, id], { kind: 'not_renewed', how, ...base, ...more, holdsTitle: situation.holdsTitle });
      };
      if (a.kind === 'accept') sign('accepted', terms);
      else if (a.kind === 'let_go') leave('let_go');
      else if (a.kind === 'counter') {
        const problem = offerProblem(ask, a, short);
        if (problem) reject(`the counter to ${id}: ${problem}`);
        const offer: Offer = Object.freeze({ guarantee: cents(a.guarantee), points: a.points, ...(a.weeks ? { weeks: a.weeks } : {}) });
        if (offer.points > room) reject(`the counter exceeds the point limit. Up to ${room} points are available.`);
        const trait = (k: 'loyalty' | 'ego' | 'businessSense') => traitValue(ch, k);
        const him: Bargainer = { promoterLoyalty: x.promoterLoyalty, loyalty: trait('loyalty'), ego: trait('ego'), businessSense: trait('businessSense'), draw: counterDraw(world.identity.seed, from.key) };
        const { says } = readOffer(ask, offer, him, t);
        if (says === 'takes') sign('countered', offer, { offer });
        else if (says === 'walks') leave('refused', { offer, insult: true });
        else {
          const price = leastHeSigns(ask, him, t, Math.max(0, room), offer.weeks), b = answer({ ...situation, last: Object.freeze({ price, offer }) });
          if (b.kind === 'accept') sign('countered', price, { offer, last: price });
          else if (b.kind === 'let_go') leave('let_go', { offer, last: price });
          else reject(`${id} has named his last price: pay it or let him go`);
        }
      } else reject(`an answer to ${id}'s renewal must be accept, counter or let go`);
      ownerViewNow = Object.freeze({ ...ownerViewNow, roster: Object.freeze(roster.map(ownerEntry)) });
    };
    for (const id of due) {
      const x = w(id), from = x.deal!, key = `renewal:${from.key}`;
      const ask = dealFor(world.identity.seed, x, characters[id]!, market, cal.week, cal.week + payroll.TERM, nextSigning(from), payroll);
      const situation = Object.freeze({ wrestlerId: id, deal: from, ask: Object.freeze({ guarantee: ask.guarantee, points: ask.points }), holdsTitle: promo0.title?.holder === id, committed, mood: moodOf(x.promoterLoyalty) });
      if (talks) { talkRenewal(id, talks); continue; }
      const a: RenewalAnswer = hooks.renewalDecision ? hooks.renewalDecision({ constants: c, view: ownerViewNow, situation }) : renewalPolicy(ownerViewNow, situation, c, payroll);
      const base = { key: from.key, signedWeek: from.signedWeek, ask: ask.guarantee, askPoints: ask.points, from: from.guarantee, fromPoints: from.points };
      const room = renewalRoom(ownerViewNow, id);
      if (a.kind === 'accept') {
        if (ask.points > room) throw new DecisionRejected('renewal', key, `tick: the new deal exceeds the point limit. Up to ${room} points are available.`);
        x.deal = ask;
        committed += ask.guarantee - from.guarantee;
        emit('deal', null, [ownerId, id], { kind: 'renewed', how: 'accepted', ...base, newKey: ask.key, guarantee: ask.guarantee, points: ask.points, endsWeek: ask.endsWeek });
      } else if (a.kind === 'counter') {
        const problem = counterProblem(ask, a);
        if (problem) throw new DecisionRejected('renewal', key, `tick: the counter to ${id}: ${problem}`);
        if (pointLimit !== undefined && offerablePoints(a.points) !== a.points) throw new DecisionRejected('renewal', key, 'tick: offer points to the nearest hundredth');
        const points = counterPoints(ask, a.points);
        if (points > room) throw new DecisionRejected('renewal', key, `tick: the counter exceeds the point limit. Up to ${room} points are available.`);
        const p = counterChance({ promoterLoyalty: x.promoterLoyalty, loyalty: traitValue(characters[id]!, 'loyalty'), gap: counterGap(ask, { guarantee: a.guarantee, points }, payroll) }, payroll);
        const offer = { guarantee: a.guarantee, points: a.points };
        if (counterDraw(world.identity.seed, from.key) < p) {
          x.deal = Object.freeze({ ...ask, guarantee: cents(a.guarantee), points });
          committed += a.guarantee - from.guarantee;
          emit('deal', null, [ownerId, id], { kind: 'renewed', how: 'countered', ...base, offer, newKey: ask.key, guarantee: a.guarantee, points, endsWeek: ask.endsWeek });
        } else {
          x.pendingDeparture = true;
          x.leaving = 'not_renewed';
          emit('deal', null, [ownerId, id], { kind: 'not_renewed', how: 'refused', ...base, offer, holdsTitle: situation.holdsTitle });
        }
      } else if (a.kind === 'let_go') {
        x.pendingDeparture = true;
        x.leaving = 'not_renewed';
        if (outside) x.letGo = true;
        emit('deal', null, [ownerId, id], { kind: 'not_renewed', how: 'let_go', ...base, holdsTitle: situation.holdsTitle });
      } else throw new DecisionRejected('renewal', key, `tick: an answer to ${id}'s renewal must be accept, counter or let go`);
      ownerViewNow = Object.freeze({ ...ownerViewNow, roster: Object.freeze(roster.map(ownerEntry)) });
    }
  }
  const decisions = hooks.ownerDecisions({ constants: c, view: ownerViewNow });
  const ticketPrice = decisions.ticketPrice;
  if (!isValidPrice(ticketPrice, c)) throw new DecisionRejected('owner', 'owner', `tick: the owner set an illegal ticket price ${ticketPrice}¢`);
  if (ticketPrice !== promo0.ticketPrice) emit('price_change', null, [ownerId], { from: promo0.ticketPrice, to: ticketPrice });
  // Saturday's own price (D199), under the admission rules only: kept unless the owner sets it, null follows the road.
  let saturdayPrice: Cents | undefined = world.admission ? promo0.saturdayPrice : undefined;
  // Who set it (the 0.54.0 review): the office's own call, or the owner's choice, which the office then leaves alone.
  let saturdayBy: 'office' | 'owner' | undefined = world.admission ? promo0.saturdayBy : undefined;
  if (decisions.saturdayBy !== undefined && (decisions.saturdayBy !== 'office' || decisions.saturdayPrice === undefined)) throw new DecisionRejected('owner', 'owner', 'tick: saturdayBy names the office\'s own Saturday price, and goes with one');
  if (decisions.saturdayPrice !== undefined) {
    if (!world.admission) throw new DecisionRejected('owner', 'owner', 'tick: Saturday has no price of its own without the admission rules');
    if (decisions.saturdayPrice !== null && !isValidPrice(decisions.saturdayPrice, c)) throw new DecisionRejected('owner', 'owner', `tick: the owner set an illegal Saturday price ${decisions.saturdayPrice}¢`);
    saturdayPrice = decisions.saturdayPrice ?? undefined;
    saturdayBy = decisions.saturdayBy ?? 'owner';
  }
  // A Saturday sold on the air (I439): what's in the office's own price for it.
  const soldBump = soldExtra(ownerView, { ...(saturdayPrice !== undefined ? { saturdayPrice } : {}), ...(saturdayBy ? { saturdayBy } : {}) }, ticketPrice, c);
  if (saturdayPrice !== promo0.saturdayPrice && world.admission) emit('price_change', null, [ownerId], { saturday: true, from: promo0.saturdayPrice ?? null, to: saturdayPrice ?? null });
  // All releases precede signings. Check the combined commitments only once, after raises replace old deals.
  const rosterChanges = (first: string | null, rest: readonly string[] = []): string[] => {
    if (rest.length && (first === null || pointLimit === undefined)) throw new DecisionRejected('owner', 'owner', 'tick: additional roster changes need a first move and the new contract rules');
    return first === null ? [] : [first, ...rest];
  };
  const releases = rosterChanges(decisions.release, decisions.extraReleases);
  const hires = rosterChanges(decisions.hire, decisions.extraHires);
  if (new Set([...releases, ...hires]).size !== releases.length + hires.length) throw new DecisionRejected('owner', 'owner', 'tick: the same wrestler appears twice in the roster changes');
  for (const id of releases) {
    if (!roster.includes(id) || w(id).status !== 'active') throw new DecisionRejected('owner', 'owner', `tick: the owner can't release ${id}: not an active roster wrestler`);
    if (pointLimit !== undefined && (w(id).leaving || !w(id).deal)) throw new DecisionRejected('owner', 'owner', `tick: the owner can't release ${id} from a visiting or departing contract`);
    w(id).status = 'released';
    sendAway(id, 'released');
    roster = roster.filter((x) => x !== id);
    gone.add(id);
    emit('release', null, [ownerId, id], { wrestlerId: id });
  }
  for (const id of hires) {
    if (!talentPool.some((e) => e.id === id) || !wrestlers[id]) throw new DecisionRejected('owner', 'owner', `tick: the owner can't hire ${id}: not in the talent pool`);
    // While the opening allowance lasts (D135), a signing draws its tier's charge from it, and can't overdraw it.
    const charge = allowance ? chargeFor(w(id), allowance) : null;
    if (allowance && charge !== null && charge > allowance.left) throw new DecisionRejected('owner', 'owner', `tick: signing ${id} charges ${charge}¢ against an allowance with ${allowance.left}¢ left`);
    if (allowance && charge !== null) allowance = Object.freeze({ ...allowance, left: cents(allowance.left - charge), charged: Object.freeze({ ...(allowance.charged ?? {}), [id]: charge }) });
    const listing = talentPool.find(e => e.id === id)?.listing;
    if (listing?.officeId && !tieOf(contacts, id)) {
      contacts = tieTo(contacts, id, listing.officeId, c, new RngStream(seedKeyedStream(world.identity.seed, 'market', 'tie/' + cal.week + '/' + id)));
    }
    w(id).status = 'active';
    roster = [...roster, id].sort(byId);
    talentPool = talentPool.filter((e) => e.id !== id);
    emit('hire', null, [ownerId, id], { wrestlerId: id, ...(charge !== null ? { charge } : {}) });
    if (payroll) {
      const x = w(id);
      x.deal = dealFor(world.identity.seed, x, characters[id]!, market, cal.week, cal.week + payroll.TERM, listing?.yours ? listing.yours.signed + 1 : nextSigning(x.deal), payroll);
      if (talks) x.deal = Object.freeze({ ...x.deal, power: x.starPower, since: cal.week });
      emit('deal', null, [id], { kind: 'signed', key: x.deal.key, signedWeek: x.deal.signedWeek, guarantee: x.deal.guarantee, points: x.deal.points, endsWeek: x.deal.endsWeek });
    }
  }
  // Turns (D128 H4) [override O108]: the owner's, on this week's cards; one per wrestler per TURN_COOLDOWN_WEEKS.
  const turns = decisions.turns ?? [];
  if (new Set(turns).size !== turns.length) throw new DecisionRejected('owner', 'owner', 'tick: the owner turned the same wrestler twice');
  for (const id of turns) {
    if (!roster.includes(id) || !wrestlers[id]) throw new DecisionRejected('owner', 'owner', `tick: the owner can't turn ${id}: not on the roster`);
    if (!canTurn(w(id).turnedWeek, cal.week, c)) throw new DecisionRejected('owner', 'owner', `tick: ${id} was turned in week ${w(id).turnedWeek}; another turn needs ${c.TURN_COOLDOWN_WEEKS} weeks`);
    const from = w(id).alignment, to = from === 'face' ? 'heel' : 'face';
    w(id).alignment = to;
    w(id).turnedWeek = cal.week;
    emit('turn', null, [ownerId, id], { wrestlerId: id, from, to });
  }
  // One profile stream per wrestler this week. No extra data in a save.
  const styles = new Map<string, RingStyle>();
  const styleThisWeek = (id: string): RingStyle => {
    const seen = styles.get(id);
    if (seen !== undefined) return seen;
    const style = ringStyleOf(world.identity.seed, characters[id]!, w(id).attraction?.kind === 'giant');
    styles.set(id, style);
    return style;
  };

  // Signature moves (D196): a wrestler the rules haven't seen takes up Stan's first suggestion; then the owner's switches.
  const movesOn = !!world.moves;
  const moveSwitches = decisions.moves ?? [];
  if (moveSwitches.length && !movesOn) throw new DecisionRejected('owner', 'owner', 'tick: switching a signature move needs the move rules');
  if (movesOn) {
    const townIds = world.towns.map((t) => t.id);
    for (const id of roster) {
      const x = w(id);
      if (x.move) continue;
      const ch = characters[id]!;
      x.move = seedMove(moveChoicesOf(world.identity.seed, ch, styleThisWeek(id)), x.careerMatches, townIds, cal.week);
    }
    if (new Set(moveSwitches.map((x) => x.id)).size !== moveSwitches.length) throw new DecisionRejected('owner', 'owner', 'tick: the owner switched the same wrestler\'s move twice');
    for (const sw of moveSwitches) {
      if (!roster.includes(sw.id) || !wrestlers[sw.id]) throw new DecisionRejected('owner', 'owner', `tick: the owner can't switch ${sw.id}'s move: not on the roster`);
      const m0 = w(sw.id).move!;
      if (!m0.choices.includes(sw.move) || sw.move === m0.id) throw new DecisionRejected('owner', 'owner', `tick: ${sw.id} can switch only to Stan's other suggestion, ${m0.choices.find((x) => x !== m0.id)}`);
      w(sw.id).move = switchMove(m0, sw.move, w(sw.id).careerMatches, cal.week);
      emit('move_change', null, [ownerId, sw.id], { wrestlerId: sw.id, from: m0.id, to: sw.move });
    }
  }
  // Raises mid-term (D163), under personal deals: re-signed at his worth now for a new term, his weeks short cleared. The
  // grievance already taken from his loyalty fades as it does; the raise stops the pull.
  const raises = decisions.raises ?? [];
  if (raises.length && !payroll) throw new DecisionRejected('owner', 'owner', 'tick: raises need personal deals');
  if (new Set(raises).size !== raises.length) throw new DecisionRejected('owner', 'owner', 'tick: the owner raised the same wrestler twice');
  for (const id of raises) {
    const x = wrestlers[id] ? w(id) : undefined;
    if (!x || !roster.includes(id) || x.status !== 'active' || !x.deal || x.leaving) throw new DecisionRejected('owner', 'owner', `tick: the owner can't raise ${id}: not an active roster wrestler on a deal`);
    if (x.deal.endsWeek <= cal.week + RAISE_CLEAR_WEEKS) throw new DecisionRejected('owner', 'owner', `tick: ${id}'s deal ends in week ${x.deal.endsWeek}; it comes up for renewal instead`);
    const from = x.deal;
    const ask = dealFor(world.identity.seed, x, characters[id]!, market, cal.week, cal.week + payroll!.TERM, nextSigning(from), payroll!);
    if (ask.guarantee <= from.guarantee) throw new DecisionRejected('owner', 'owner', `tick: ${id} is paid at or above his worth; a raise must pay more`);
    x.deal = talks ? Object.freeze({ ...ask, cut: 0, power: x.starPower, since: from.since ?? from.signedWeek }) : ask;
    if (talks) { x.promoterLoyalty = clamp(x.promoterLoyalty + gladOf(0, talks), 0, 100); delete x.owed; delete x.saidNo; }
    delete x.weeksShort;
    emit('deal', null, [ownerId, id], { kind: 'renewed', how: 'raised', key: from.key, signedWeek: from.signedWeek, ask: ask.guarantee, askPoints: ask.points, from: from.guarantee, fromPoints: from.points, newKey: ask.key, guarantee: ask.guarantee, points: ask.points, endsWeek: ask.endsWeek });
  }
  // The other answers to a man who asked (D257): less than his worth, or a no. He stays on his deal either way.
  const raiseTalks = decisions.raiseTalks ?? [];
  if (raiseTalks.length && !talks) throw new DecisionRejected('owner', 'owner', 'tick: an offer or a no to a raise needs salary talks');
  for (const [i, a] of raiseTalks.entries()) {
    const no = (why: string): never => { throw new DecisionRejected('owner', 'owner', `tick: ${why}`); };
    if (raises.includes(a.id) || raiseTalks.findIndex((o) => o.id === a.id) !== i) no(`${a.id}'s letter has two answers`);
    const x = wrestlers[a.id] ? w(a.id) : undefined;
    if (!x || !roster.includes(a.id) || x.status !== 'active' || !x.deal || x.leaving) return no(`the owner can't answer ${a.id}: not an active roster wrestler on a deal`);
    if (!x.weeksShort) no(`${a.id} hasn't asked for a raise`);
    const from = x.deal, talk = raiseTalk(world, c, a.id);
    if (from.endsWeek <= cal.week + RAISE_CLEAR_WEEKS) no(`${a.id}'s deal ends in week ${from.endsWeek}; it comes up for renewal instead`);
    if (!talk) return no(`${a.id} is paid at or above his worth`);
    const base = { key: from.key, signedWeek: from.signedWeek, ask: talk.ask.guarantee, askPoints: talk.ask.points };
    const turnedDown = (how: 'turned_down' | 'insult' | 'last_price', more: Record<string, unknown> = {}): void => {
      x.saidNo = cal.week;
      x.promoterLoyalty = clamp(x.promoterLoyalty - talks!.NO_SORE, 0, 100);
      x.payPull = (x.payPull ?? 0) + talks!.NO_SORE; // if he jumps over it, he jumped for money
      emit('deal', null, [ownerId, a.id], { kind: 'no_raise', how, ...base, ...more, guarantee: from.guarantee, points: from.points, endsWeek: from.endsWeek });
    };
    if (a.say === 'no') { turnedDown('turned_down'); continue; }
    const problem = raiseProblem(talk, a), room = renewalRoom(ownerViewNow, a.id), offer: Offer = Object.freeze({ guarantee: cents(a.guarantee), points: a.points });
    if (problem) no(`the offer to ${a.id}: ${problem}`);
    if (offer.points > room) no(`the offer exceeds the point limit. Up to ${room} points are available.`);
    const said = raiseReply(talk, offer, room);
    if (said.says === 'no') turnedDown('insult', { offer });
    else if (said.says === 'names' && a.last !== 'pay') turnedDown('last_price', { offer, last: said.last });
    else {
      const terms = said.says === 'names' ? said.last : offer, newKey = `${a.id}/${nextSigning(from)}`;
      x.deal = talkDeal(talk.ask, terms, { key: newKey, week: cal.week, term: payroll!.TERM, power: x.starPower, since: from.since ?? from.signedWeek }, talks!);
      x.promoterLoyalty = clamp(x.promoterLoyalty + gladOf(x.deal.cut!, talks!), 0, 100);
      delete x.weeksShort; delete x.owed; delete x.saidNo;
      emit('deal', null, [ownerId, a.id], { kind: 'renewed', how: 'raised', ...base, from: from.guarantee, fromPoints: from.points, offer, ...(said.says === 'names' ? { last: said.last } : {}), newKey, guarantee: terms.guarantee, points: terms.points, endsWeek: x.deal.endsWeek });
    }
  }
  if (pointLimit !== undefined) {
    const points = committedPoints(roster.map(w));
    if (points > pointLimit) throw new DecisionRejected('owner', 'owner', `tick: the roster commits ${points} points, over the ${pointLimit} point limit`);
  }
  // The December event budget (D98, D109) [override O103]: committed in the first build week, paid at once, at most the cash on hand.
  let eventBudget: EventBudget | null = promo0.eventBudget && promo0.eventBudget.year === cal.year ? promo0.eventBudget : null;
  let lastTentpole = promo0.lastTentpole;
  if (decisions.eventBudget) {
    const { production: prodB, promotion: promoB } = decisions.eventBudget;
    if (!isEventBudgetWeek(cal, c)) throw new DecisionRejected('owner', 'owner', `tick: the event budget is committed in the first week of the build window, not week ${cal.week}`);
    if (eventBudget) throw new DecisionRejected('owner', 'owner', `tick: the event budget for ${cal.year} is already committed`);
    if (!Number.isSafeInteger(prodB) || !Number.isSafeInteger(promoB) || prodB < 0 || promoB < 0) throw new DecisionRejected('owner', 'owner', `tick: the event budget must be whole non-negative cents, got ${prodB}¢ and ${promoB}¢`);
    if (prodB + promoB > cash) throw new DecisionRejected('owner', 'owner', `tick: the event budget ${prodB + promoB}¢ exceeds the cash on hand ${cash}¢`);
    if (prodB + promoB > 0) {
      eventBudget = Object.freeze({ year: cal.year, production: cents(prodB), promotion: cents(promoB) });
      post('event_budget', cents(-(prodB + promoB)), null, null);
      emit('event_budget', null, [ownerId], { year: cal.year, production: prodB, promotion: promoB });
    }
  }
  // Adjusting the committed budget [override O107]: a raise is paid in full and buys the week's raise share of effect; a
  // cut comes off the budget and refunds the week's refund share. Both shrink toward the tentpole.
  if (decisions.eventBudgetChange && (decisions.eventBudgetChange.production !== 0 || decisions.eventBudgetChange.promotion !== 0)) {
    const { production: dp, promotion: dm } = decisions.eventBudgetChange;
    const rates = eventAdjustRates(cal, c);
    if (rates.raise === 0) throw new DecisionRejected('owner', 'owner', `tick: the event budget can only be adjusted between its commitment and the tentpole, not week ${cal.week}`);
    if (!Number.isSafeInteger(dp) || !Number.isSafeInteger(dm)) throw new DecisionRejected('owner', 'owner', `tick: an event budget change must be whole cents, got ${dp}¢ and ${dm}¢`);
    const base = eventBudget ?? { year: cal.year, production: cents(0), promotion: cents(0) };
    if (base.production + dp < 0 || base.promotion + dm < 0) throw new DecisionRejected('owner', 'owner', 'tick: a cut can\'t take the event budget below nothing');
    const paid = Math.max(0, dp) + Math.max(0, dm);
    const refund = Math.round((Math.max(0, -dp) + Math.max(0, -dm)) * rates.refund);
    if (paid - refund > cash) throw new DecisionRejected('owner', 'owner', `tick: the raise ${paid}¢ exceeds the cash on hand ${cash}¢`);
    const part = (now: number, d: number) => cents(d >= 0 ? now + Math.round(d * rates.raise) : now + d);
    eventBudget = Object.freeze({ year: cal.year, production: part(base.production, dp), promotion: part(base.promotion, dm) });
    if (paid) post('event_budget', cents(-paid), null, null);
    if (refund) post('event_budget', cents(refund), null, null);
    emit('event_budget', null, [ownerId], { year: cal.year, production: eventBudget.production, promotion: eventBudget.promotion, change: { production: dp, promotion: dm }, paid, refund });
  }
  // The championship (D138): a champion who has left (retired, departed, released or fired) leaves it vacant.
  let title = promo0.title;
  if (title?.holder != null && !roster.includes(title.holder)) {
    const holder = title.holder, st = w(holder).status;
    const why = st === 'retired' || st === 'departed' ? st : 'released';
    title = vacateTitle(title, cal.week, why);
    emit('title_vacated', null, [holder], { titleId: titleIdOf(title), title: title.name, holder, reason: why, ...(characters[holder] ? { age: Math.floor(ageAt(characters[holder]!, cal.week)) } : {}) });
  }
  // The first championship (D168): commissioned by the owner, vacant until its crowning night.
  if (decisions.commission) {
    const problems = commissionProblems(decisions.commission, cal.week, title, world.career);
    if (problems.length) throw new DecisionRejected('owner', 'owner', `tick: the owner can't commission that championship: ${problems[0]}`);
    title = commissionTitle(decisions.commission);
    emit('title_commissioned', null, [ownerId], { titleId: titleIdOf(title), title: title.name, crowning: title.crowning });
  }
  // A visiting star (D192): the owner moves his later dates, takes his manager's counteroffer, or asks for a loss.
  let saturdays = world.saturdays;
  if (decisions.visitor) {
    const ask = decisions.visitor;
    if (typeof ask !== 'object' || typeof ask.id !== 'string' || !roster.includes(ask.id)) throw new DecisionRejected('owner', 'owner', 'tick: the owner\'s word on a visiting star names nobody on the roster');
    let change: VisitorChange;
    try { change = applyVisitorAsk(ask, w(ask.id).attraction, saturdays ?? [], cal.week, world.towns.length); }
    catch (err) { throw new DecisionRejected('owner', 'owner', `tick: ${(err as Error).message}`); }
    if (ask.loss && !roster.includes(ask.loss.local)) throw new DecisionRejected('owner', 'owner', `tick: ${ask.loss.local} isn't on the roster`);
    w(ask.id).attraction = change.attraction;
    saturdays = change.saturdays;
    const a = change.answer;
    emit('visitor', null, [ownerId, ask.id, ...(a ? [a.local] : [])], {
      wrestlerId: ask.id, ...(ask.towns?.length ? { towns: ask.towns } : {}), ...(ask.counter ? { counter: true, deal: change.attraction.deal } : {}),
      ...(a ? { local: a.local, agreed: a.agreed, ...(a.agreed ? { fee: a.fee } : { reason: a.reason }) } : {}),
    });
  }
  // The Television Bids (D197): a counter, the office's answer, the new market's Saturday.
  let bids: BidsState | undefined = world.bids;
  const bidWord = decisions.bids ?? null;
  if (bidWord) {
    const problems = bidsProblems(bidWord, bids, cal.week, { ...(tv0 ? { tv: tv0 } : {}), ...(world.market ? { marketId: world.market.id } : {}), endWeek: bids?.endWeek ?? cal.week, ...(saturdays ? { saturdays } : {}) });
    if (problems.length) throw new DecisionRejected('owner', 'owner', `tick: ${problems[0]}`);
    if (bidWord.counter) {
      bids = Object.freeze({ ...bids!, counter: Object.freeze({ ...bidWord.counter, week: cal.week, bar: COUNTER_BAR }) });
      emit('tv_bid_counter', null, [ownerId], { offer: bidWord.counter.offer, term: bidWord.counter.term });
    }
    if (bidWord.accept) {
      bids = Object.freeze({ ...bids!, chosen: Object.freeze({ offer: bidWord.accept, week: cal.week, answered: true }) });
      emit('tv_bid_choice', null, [ownerId], { offer: bidWord.accept, answered: true, ...(bidWord.accept !== 'local' ? { from: cal.week + 1 } : {}) });
    }
    if (bidWord.market !== undefined) {
      saturdays = withMarketSaturday(saturdays, bidWord.market);
      bids = Object.freeze({ ...bids!, market: Object.freeze({ week: bidWord.market }) });
      emit('tv_bid_market', null, [ownerId], { week: bidWord.market, townId: world.market!.id });
    }
  }
  // Television in the sandbox (D174): the answer to the station's offer, or taking the show off the air.
  const tvAnswer = decisions.television ?? null;
  if (tvAnswer) {
    if (tvAnswer === 'off') {
      if (!world.tvMarket || !onAir(tv0, cal.week)) throw new DecisionRejected('owner', 'owner', `tick: there's no show on the air in week ${cal.week} to take off`);
    } else if (tvAnswer === 'accept' || tvAnswer === 'decline') {
      if (tv0?.status !== 'offered' || tv0.offered !== cal.week) throw new DecisionRejected('owner', 'owner', `tick: there's no station offer to answer in week ${cal.week}`);
    } else throw new DecisionRejected('owner', 'owner', 'tick: a television answer must be accept, decline or off');
  }
  const staffIds = employees({ roster, staff: promo0.staff });
  const employed = new Set(staffIds);
  // New pairs can only involve people not employed last week (a full pass if the world has none yet).
  const lastWeek = new Set(employees(promo0));
  const newcomers = world.relationships.length === 0 ? undefined : new Set(staffIds.filter((id) => !lastWeek.has(id)));
  if (!newcomers || newcomers.size > 0) {
    const map = new Map(rels.map((r) => [r.key, r] as const));
    if (outside) for (const id of hires) pastRelationships = restoreRelationships(map, pastRelationships, id, employed);
    ensureRelationships(map, staffIds, characters, wrestlers, cal.week, rng.relationship, newcomers);
    rels = [...map.values()].sort(byKey);
  }
  const relIndex = new Map<string, number>();
  rels.forEach((r, i) => relIndex.set(r.key, i));
  const active: number[] = []; // indices of relationships between current employees
  const relAt = (x: string, y: string): number => {
    const idx = relIndex.get(pairKey(x, y));
    if (idx === undefined) throw new Error(`tick: no relationship for ${pairKey(x, y)}`);
    return idx;
  };
  /** Add `delta` to holder's Affinity toward other, clamped to [0, 100]. */
  const shiftAffinity = (holder: string, other: string, delta: number): void => {
    const idx = relAt(holder, other);
    const r = rels[idx]!;
    const aff = holder === r.a ? { a: clamp(r.affinity.a + delta, 0, 100), b: r.affinity.b } : { a: r.affinity.a, b: clamp(r.affinity.b + delta, 0, 100) };
    rels[idx] = { ...r, affinity: aff };
  };
  rels.forEach((r, i) => { if (employed.has(r.a) && employed.has(r.b)) active.push(i); });

  // The booker's view (§7.2, brief §3.9): his estimates of grades and heat Bases, public records, no true values.
  const bookerId = promo0.staff.booker.id;
  const bookerGrades = promo0.staff.booker.grades;
  // A Special Attraction outside his window, or with his dates spent, can't be booked (D164 step 5).
  const activeRoster = roster.filter((id) => w(id).status === 'active' && attractionOpen(w(id).attraction, cal.week));
  const activeSet = new Set(activeRoster);
  /** The share of a pair's draw a recent settlement withholds this week (D187): 0 without the settled rules. */
  const settledShare = (r: Relationship): number => (world.settledMemory ? settledCost(r.settled, cal.week, world.settledMemory, [r.a, r.b], (id) => w(id).turnedWeek, title?.holder ?? null) : 0);
  const pairs = new Map<string, BookerPair>();
  for (const i of active) {
    const r = rels[i]!;
    if (!r.heat || !activeSet.has(r.a) || !activeSet.has(r.b)) continue;
    const estBase = estimateHeatBase(book, bookerId, r, bookerGrades.matchMaking);
    // What a recent payoff settled (D187): the crowd pays less for the rematch while it lasts, and the booker knows it.
    const settled = settledShare(r);
    pairs.set(r.key, Object.freeze({ a: r.a, b: r.b, estBase, exponent: r.heat.exponent, estHeat: Math.pow(estBase, r.heat.exponent), program: r.program, ...(r.meetings?.length ? { recent: r.meetings } : {}), ...(r.lastLoopStars !== undefined ? { lastLoopStars: r.lastLoopStars } : {}), ...(settled > 0 ? { settledCost: settled } : {}), ...(world.feuds && cooling(r, cal.week) ? { cooling: true as const } : {}) }));
  }
  /** Who's in a running feud (D209), a partner out this week or not: the booker starts nothing with them. */
  const feudingIds = new Set<string>();
  for (const i of active) { const r = rels[i]!; if (r.program) feudingIds.add(r.a).add(r.b); }
  const view: BookerView = Object.freeze({
    calendar: cal,
    roster: Object.freeze(activeRoster.map((id) => {
      const x = w(id);
      return Object.freeze({ id, name: x.ringName ?? x.name, alignment: x.alignment, starPower: x.starPower, doBusiness: x.doBusiness, careerMatches: x.careerMatches, est: Object.freeze(estimateGrades(book, bookerId, x, bookerGrades.talentEvaluation / 100)), ...(x.turnedWeek !== undefined ? { turnShare: turnShare(x.turnedWeek, cal.week, c) } : {}), ...(mixed ? { division: divisionOf(characters[id]) } : {}), ...(x.attraction ? { attraction: bookerAttraction(x.attraction, cal.week)! } : {}), ...(world.premises ? { weightLb: billedWeight(world.identity.seed, characters[id]!, x.attraction?.kind === 'giant') } : {}), ...(world.styleFit ? { ringStyle: styleThisWeek(id) } : {}), ...(world.promos && x.selfPromos ? { selfPromos: x.selfPromos } : {}), ...(talks && firstSpotOwed(world.history, id, x.deal, cal.week) ? { fresh: true as const } : {}) });
    })),
    pairs,
    booker: bookerGrades,
    ...(styleOf(world) ? { style: styleOf(world)! } : {}),
    ...(rosterStyleOf(world) ? { rosterStyle: rosterStyleOf(world)! } : {}),
    ...(world.premises ? { premises: world.premises.version === 2 ? 2 as const : true as const } : {}),
    ...(world.feuds ? { feuds: true as const, feuding: Object.freeze([...feudingIds].sort()) } : {}),
    ...(world.promos ? { promos: true as const } : {}),
    ...((e) => (e ? { promoEnds: e } : {}))(promoLifts(world)),
    ...(world.townMemory ? { townMemory: true as const } : {}),
    ...(world.settledMemory && world.settledMemory.booker !== false ? { settledMemory: true as const } : {}),
    ...(world.styleFit ? { styleFit: true as const } : {}),
    ...(world.repeatRules ? { repeatRules: world.repeatRules } : {}),
    ...(world.career?.draw ? { draw: world.career.draw } : {}),
    ...(world.nightRules ? { nightRules: world.nightRules } : {}),
    ...(world.decemberRules ? { decemberRules: world.decemberRules } : {}),
    ...leaningView(world, cal),
    ...airView(world, activeRoster, (id) => book.record(bookerId, id, 'storytelling').nObs),
    ...(saturdays ? { saturdays } : {}),
    ...finishesView(world, cal.week),
    ...(title ? { title: Object.freeze({ id: titleIdOf(title), holder: title.holder, eligible: Object.freeze(activeRoster.filter((id) => titleEligible(title!, characters[id]) && !w(id).attraction?.deal)), ...(title.crowning !== undefined ? { crowning: title.crowning } : {}) }) } : {}),
  });
  // Roster shortage (§9, O4): when the available wrestlers can't make MIN_CARD_MATCHES bouts, a smaller card is legal
  // and logged [override O74]. Bouts are made within a division (D144): Σ ⌊n ÷ 2⌋, which for one division is n < 2 × MIN.
  // Counted per card: on a Saturday week a visiting star with terms can't work the loop (the Saturday only, D192).
  const canWork = (id: string, kind: 'loop' | 'big'): boolean => !(kind === 'loop' && cal.isBigShowWeek && w(id).attraction?.deal);
  const shortOf = (kind: 'loop' | 'big') => legalPairCount(activeRoster.filter((id) => canWork(id, kind)).map((id) => divisionOf(characters[id]))) < c.MIN_CARD_MATCHES;
  const shortage = { loop: shortOf('loop'), big: shortOf('big') };
  const programOf = (a: string, b: string) => pairs.get(pairKey(a, b))?.program ?? null;
/** Which pairs are cooling down (D209), for the week's declarations. */
  const feudCtx: FeudCtx = {
    programOf,
    coolingOf: (a, b) => { const i = relIndex.get(pairKey(a, b)); return i !== undefined && cooling(rels[i]!, cal.week); },
    feuding: (x) => feudingIds.has(x),
    division: (x) => characters[x]?.division,
  };
  const checkCards = (cards: WeekCards): void => {
    if (typeof cards !== 'object' || cards === null) throw cardRejected('tick: no cards were booked');
    validateCards(cards.loop, cards.big, cal, roster, wrestlers, c, shortage, programOf, title, (id) => !title || (titleEligible(title, characters[id]) && !w(id).attraction?.deal), (id) => characters[id]?.division, world.finishes, world.promos !== undefined, world.repeatRules);
    // Premises for programs starting this week (D178).
    const bouts = [cards.loop, cards.big].flatMap((cd) => (cd ? cd.matches : []));
    // Feuds declared and dropped this week (D209): the premise of an owner's declared pair needn't wait for a booking.
    const declaredKeys = new Set((cards.feuds?.declare ?? []).filter((d) => d && typeof d.a === 'string' && typeof d.b === 'string').map((d) => pairKey(d.a, d.b)));
    const wrong = [
      ...feudProblems(cards.feuds, world.feuds !== undefined, bouts, feudCtx),
      ...premiseProblems(cards.premises, world.premises !== undefined, bouts, programOf, world.feuds ? (a, b) => declaredKeys.has(pairKey(a, b)) : undefined),
    ];
    if (wrong.length) throw cardRejected(`tick: ${wrong.join('; ')}`);
    // A visiting star's manager (D192): no loss he hasn't agreed, and the Saturday only on a Saturday week.
    const managed = managerProblems([cards.loop, cards.big].filter((cd): cd is Card => cd !== undefined), (id) => w(id)?.attraction, cal.week, cal.isBigShowWeek, (id) => w(id)?.ringName ?? w(id)?.name ?? id);
    if (managed.length) throw cardRejected(`tick: ${managed.join('; ')}`);
  };
  const proposed = hooks.bookCards({ constants: c, calendar: cal, view, rng: rng.ai, check: checkCards });
  checkCards(proposed);

  // Backstage refusal checks and the owner's responses (§4.12), each card in turn, each significant match in card order.
  const ownerLRL = promo0.staff.owner.grades.lockerRoomLeadership;
  const recentBooks = world.history.slice(-4);
  const trailingPay = (id: string): number => recentBooks.length
    ? recentBooks.reduce((a, wk) => a + (wk.pay[id] ?? 0), 0) / recentBooks.length
    : retainer(promo0.staff.owner.grades.negotiation, c);
  const allShows = recentBooks.flatMap((wk) => wk.shows);
  const gatePerShow = allShows.length ? allShows.reduce((a, sh) => a + sh.gate, 0) / allShows.length : 0;
  const nightsOf = (kind: Card['kind']) => weekNights(cal).filter((n) => (n.card === 'loop') === (kind === 'loop')).length;
  /** Called bluffs by match ID: the refuser, the stakes, the card night it's decided on (0-based), and `decided` once it is. */
  const calledBluffs = new Map<string, { wrestlerId: string; stakes: number; night: number; decided: boolean }>();
  const refusalPayoffs: Array<{ id: string; cost: Cents }> = [];
  const resolveRefusals = (card: Card): Card => {
    let matches = [...card.matches];
    for (const { match, setting } of significantMatches(card.kind, card.matches)) {
      if (match.finish === 'draw') continue; // a time-limit draw has no loser to refuse (D150)
      const loser = match.wrestlers[0] === match.plannedWinner ? match.wrestlers[1] : match.wrestlers[0];
      // A visiting star's finish was settled with his manager (D192): no refusal to roll.
      if (w(loser).attraction?.deal) continue;
      const winner = match.plannedWinner;
      const stakes = stipStakes(refusalStakes(setting, match.finish, !!title && isTitleBout(match, title)), match);
      const x = w(loser);
      const r = hooks.refusalCheck({
        constants: c, wrestlerId: loser, opponentId: winner, match, card, stakes, rng: rng.refusal,
        wrestler: { doBusiness: x.doBusiness, ego: traitValue(characters[loser]!, 'ego'), promoterLoyalty: x.promoterLoyalty, stakes, biggerStar: x.starPower > w(winner).starPower, precedent: x.refusalPrecedent + rosterPrecedent },
      });
      emit('refusal_check', null, [loser, winner], { matchId: match.id, cardId: card.id, loser, stakes, refused: r.refused, p: r.p ?? null });
      if (!r.refused) continue;
      const situation = { wrestlerId: loser, opponentId: winner, matchId: match.id, cardKind: card.kind, finish: match.finish, stakes, doBusiness: x.doBusiness, reliability: reliabilityBand(x.doBusiness, c), starPower: x.starPower, payoffCost: payoffCost(trailingPay(loser)), expectedGate: gatePerShow * nightsOf(card.kind) };
      const response = hooks.refusalResponse({ constants: c, view: ownerViewNow, situation });
      if (!['change_finish', 'pay', 'threaten', 'call_bluff'].includes(response)) throw new DecisionRejected('refusal', `refusal:${situation.matchId}:${situation.wrestlerId}`, `tick: unknown refusal response ${String(response)}`);
      let outcome: 'finish_changed' | 'paid_off' | 'complied' | 'bluff_called';
      let cost = 0;
      switch (response) {
        case 'change_finish': {
          const changed = changeFinish(match, loser);
          matches = matches.map((m) => (m.id === match.id ? changed : m));
          x.refusalPrecedent += 0.3;
          w(winner).promoterLoyalty = clampGrade(w(winner).promoterLoyalty - 2);
          shiftAffinity(winner, loser, -5);
          outcome = 'finish_changed';
          break;
        }
        case 'pay': {
          cost = payoffCost(trailingPay(loser));
          refusalPayoffs.push({ id: loser, cost: cents(cost) });
          x.refusalPrecedent += 0.2;
          outcome = rng.refusal.nextFloat() < PAYOFF_RESOLVES ? 'paid_off' : 'bluff_called';
          break;
        }
        case 'threaten': {
          const comply = rng.refusal.nextFloat() < threatComplyProbability(ownerLRL, traitValue(characters[loser]!, 'ego'));
          x.promoterLoyalty = clampGrade(x.promoterLoyalty - 8);
          outcome = comply ? 'complied' : 'bluff_called';
          break;
        }
        case 'call_bluff':
          outcome = 'bluff_called';
          break;
      }
      if (outcome === 'bluff_called') {
        // The night it's decided: uniform over the card's nights this week (1 `refusal` float) [override O66].
        const night = Math.floor(rng.refusal.nextFloat() * nightsOf(card.kind));
        calledBluffs.set(match.id, { wrestlerId: loser, stakes, night, decided: false });
      }
      emit('refusal', null, [loser, winner, promo0.staff.owner.id], { matchId: match.id, cardId: card.id, wrestlerId: loser, stakes, response, outcome, cost });
    }
    return { ...card, matches };
  };
  const loopCard = resolveRefusals(proposed.loop);
  const bigCard = proposed.big ? resolveRefusals(proposed.big) : undefined;
  const feudCards = world.feuds && (proposed.feuds?.declare?.length || proposed.feuds?.drop?.length) ? proposed.feuds : undefined;
  const cards: WeekCards = { loop: loopCard, ...(bigCard ? { big: bigCard } : {}), ...(proposed.premises?.length ? { premises: proposed.premises } : {}), ...(feudCards ? { feuds: feudCards } : {}) };
  /**
   * The premises opening this week (D178), by pair key: who each favours and how well it fits, by the booker's read (his
   * estimates and the public record), fixed as the cards lock.
   */
  const opening = new Map<string, ProgramPremise>();
  const rosterEntry = new Map(view.roster.map((r) => [r.id, r] as const));
  /** A wrestler as the booker reads him for a premise (D178); null off the active roster. */
  const premiseSubject = (id: string): PremiseSubject | null => {
    const r = rosterEntry.get(id);
    return r ? { id, alignment: r.alignment, starPower: r.starPower, careerMatches: r.careerMatches, est: r.est, ...(r.weightLb !== undefined ? { weightLb: r.weightLb } : {}), ...(r.division === 'women' ? { women: true } : {}) } : null;
  };
  if (cards.premises?.length) {
    const subject = (id: string): PremiseSubject => {
      const s = premiseSubject(id);
      if (!s) throw cardRejected(`tick: premise: ${id} isn't on the active roster`);
      return s;
    };
    for (const p of cards.premises) opening.set(pairKey(p.a, p.b), openPremise(readPremise(p.kind, subject(p.a), subject(p.b), world.premises?.version ?? 1)));
  }
  validateCards(cards.loop, cards.big, cal, roster, wrestlers, c, shortage, programOf, title, (id) => !title || (titleEligible(title, characters[id]) && !w(id).attraction?.deal), (id) => characters[id]?.division, world.finishes, world.promos !== undefined, world.repeatRules);
  emit('cards_locked', null, [], { loop: cards.loop.id, big: cards.big?.id ?? null });

  const frozen: FrozenWeek = deepFreeze({
    ...(world.career?.draw ? { draw: world.career.draw } : {}),
    calendar: cal,
    wrestlers: Object.fromEntries(roster.map((id) => {
      const x = w(id);
      const ch = characters[id];
      if (!ch) throw new Error(`tick: no character for wrestler ${id}`);
      return [id, {
        alignment: x.alignment, ...(x.turnedWeek !== undefined ? { turnShare: turnShare(x.turnedWeek, cal.week, c) } : {}), starPower: x.starPower, grades: x.grades, ego: traitValue(ch, 'ego'), charisma: traitValue(ch, 'charisma'),
        promoterLoyalty: x.promoterLoyalty, doBusiness: x.doBusiness, constitution: traitValue(ch, 'constitution'), nightsLast4: x.recentNights.reduce((a, b) => a + b, 0),
        ...(returnFade(x.returnedWeek, cal.week) > 0 ? { returnFade: returnFade(x.returnedWeek, cal.week) } : {}),
        ...(x.attraction && attractionOpen(x.attraction, cal.week) ? { attraction: x.attraction } : {}),
      }];
    })),
    staff: promo0.staff,
    towns: world.towns.map((t) => ({ ...t })),
    ticketPrice: ticketPrice,
    ...(saturdayPrice !== undefined ? { saturdayPrice } : {}),
    dials: { ...promo0.dials },
    prestige: promo0.prestige,
    eventBudget,
    relationships: new Map(
      active.map((i) => {
        const r = rels[i]!; // frozen: its affinity and memory objects can be shared, not copied
        return [r.key, Object.freeze({ a: r.a, b: r.b, heat: r.heat ? heatValue(r.heat.base, r.heat.exponent) : null, storyAngle: r.storyAngleWeeksLeft > 0, affinity: r.affinity, coopMemory: r.coopMemory, ...(settledShare(r) > 0 ? { settled: settledShare(r) } : {}), ...(world.repeatRules && loopStreak(r.meetings, cal.week) > 0 ? { streak: loopStreak(r.meetings, cal.week) } : {}) })] as const;
      }),
    ),
    ...(promo0.stipLastRun ? { stipFresh: freshnessTable(cal.week, promo0.stipLastRun) } : {}),
    ...(world.finishes ? { finishes: world.finishes } : {}),
    ...(tv0 ? { tv: freezeTv(tv0, cal.week, roster, world.bids?.letters, world.tvRules !== undefined) } : {}),
    // TV Presence (D178 slice 2), for the week's episode: the roster's, under the rules while there's a deal.
    ...(tv0?.presence && world.presence ? { presence: presenceTable({ identity: world.identity, wrestlers }, roster) } : {}),
    // Ring styles (D182 release 3), each the wrestler's program's, under the style rules for the ring.
    ...(world.styleFit ? { ringStyles: Object.fromEntries(roster.map((id) => [id, styleThisWeek(id)])) } : {}),
  });

  // Television (D166): a broadcast week features one bout and one interview from the loop card, taped at its first night.
  let broadcast: { pick: BroadcastPick; pickedBy: 'owner' | 'booker' } | null = null;
  // Under the offers' rules (I439) it's one show, chosen for what it's to do.
  let airing: { offer: AirOffer; option: AirOption; moment?: { id: string; answer: MomentAnswer }; pickedBy: 'owner' | 'booker' } | null = null;
  if (tv0 && world.tvRules && onAir(tv0, cal.week)) {
    const wanted = wantedByNight({ calendar: cal, ...(saturdays ? { saturdays } : {}), towns: world.towns, history: world.history, saturdayHouses: promo0.saturdayHouses ?? seedSaturdayHouses(world.history), ticketPrice, ...(saturdayPrice !== undefined ? { saturdayPrice } : {}) }, c);
    const context: OfferContext = {
      calendar: cal, ...(saturdays ? { saturdays } : {}), view, card: cards.loop, ...(cards.big ? { big: cards.big } : {}), tv: tv0, towns: frozen.towns,
      ...(promo0.winOver ? { winOver: promo0.winOver.town } : {}), production: promo0.dials.production,
      wanted, prices: { road: ticketPrice, saturday: saturdayPrice ?? ticketPrice }, constants: c,
    };
    // Those already sold on it (I439): the crowd this week's Saturday can count on.
    const ahead = cards.big ? saturdayAir(tv0.waiting, cal.week, cards.big.matches).lift : 0;
    for (const n of ahead ? weekNights(cal) : []) if (n.card === 'big' && context.wanted[`${cal.week}/${n.day}`] !== undefined) wanted[`${cal.week}/${n.day}`] = Math.round(wanted[`${cal.week}/${n.day}`]! * (1 + ahead));
    const offers = airOffers(context);
    if (offers.length) {
      const { choice: proposal, why } = bookerAir(context, offers);
      const own = hooks.chooseAir?.({ constants: c, context, offers, proposal, why }) ?? null, chosen = own ?? proposal;
      const offer = offers.find((o) => o.reason === chosen.reason), option = offer?.options.find((o) => o.id === chosen.option);
      if (!offer || !option) throw new DecisionRejected('owner', 'broadcast', `tick: the card has no ${String(chosen.reason)} broadcast like that this week`);
      // Now and then the show stops and asks; the answer is part of the same choice, so nothing of the night is known yet.
      const id = momentFor(world.identity.seed, cal.week, offer.reason, tv0.episodes), lean = leanOf(option.read);
      const answer = id === null ? null : hooks.answerMoment?.({ id, reason: offer.reason, offer, option, lean, proposal: lean ?? 'safe' }) ?? lean ?? 'safe';
      if (answer !== null && answer !== 'bold' && answer !== 'safe') throw new DecisionRejected('owner', 'moment', `tick: no such answer on the air: ${String(answer)}`);
      airing = { offer, option, pickedBy: own ? 'owner' : 'booker', ...(id !== null ? { moment: { id, answer: answer! } } : {}) };
    }
  } else if (tv0 && onAir(tv0, cal.week)) {
    // Once renewed, the booker keeps the next big show's likely headliners off a result on the air (I234).
    const protect = protectedOnAir(tv0, cal.week, world.towns[0]?.id, pairs, saturdays);
    const chosen = hooks.chooseBroadcast?.({ constants: c, calendar: cal, card: cards.loop, frozen, tv: tv0, protect }) ?? null;
    // A network's hour (D197) holds two bouts.
    const bouts = tv0.network?.slot.bouts ?? 1;
    if (chosen) {
      const problems = broadcastProblems(chosen, cards.loop, bouts);
      if (problems.length) throw new DecisionRejected('owner', 'broadcast', `tick: the station can't feature that: ${problems[0]}`);
    }
    broadcast = chosen ? { pick: chosen, pickedBy: 'owner' } : { pick: bookerBroadcast(cards.loop, frozen, protect, bouts), pickedBy: 'booker' };
  }
  let tapedAt: { day: Weekday; townId: string } | null = null;
  let taped: { wrestlers: readonly [string, string]; outcome: MatchOutcome } | null = null;
  let tapedSecond: { wrestlers: readonly [string, string]; outcome: MatchOutcome } | null = null;
  let onTheAir: AirSettled | null = null;
  /** What the broadcast did that week, as it really moved, and the tickets it sold or cost on the later nights. */
  const airDid: Partial<Record<AirMeasure, number>> = {}, airCooled: { townId: string; popularity: number }[] = [];
  let airTickets: { count: number; cents: number } | undefined;
  /** What earlier broadcasts left waiting (I439), and the tickets each sold or cost at this week's big Saturday, by its own week. */
  const waited = world.tvRules ? tv0?.waiting ?? [] : [], saturdayTickets = new Map<number, { count: number; cents: number; dearer?: Cents }>();
  const settleAirNow = (ran: boolean, taste: number): void => {
    if (!airing || onTheAir) return;
    onTheAir = airTonight({ offer: airing.offer, option: airing.option, ...(airing.moment ? { answer: airing.moment.answer } : {}), week: cal.week, frozen, tv: tv0!, roll: airRoll(world.identity.seed, cal.week), ran, taped, taste, here: available });
    airDid.audience = onTheAir.sizes.audience!;
  };

  // The announcer's estimates of grades (§1.6), for his call/sell decisions.
  const annId = promo0.staff.announcer.id;
  const annSkill = promo0.staff.announcer.grades.framing / 100; // [override O40]
  // Within a week his estimates can't change (frozen truth; exposure counted at week's end), so memoize them.
  const estCache = new Map<string, { physicality: number; storytelling: number; persona: number }>();
  const announcerEstimate = (id: string, grade: 'physicality' | 'storytelling' | 'persona'): number => {
    let v = estCache.get(id);
    if (v === undefined) {
      const g = frozen.wrestlers[id]!.grades;
      // Drawn in a fixed order the first time a wrestler is judged this week.
      v = {
        physicality: book.estimate(annId, id, 'physicality', g.physicality.value, annSkill),
        storytelling: book.estimate(annId, id, 'storytelling', g.storytelling.value, annSkill),
        persona: book.estimate(annId, id, 'persona', g.persona.value, annSkill),
      };
      estCache.set(id, v);
    }
    return v[grade];
  };

  // ---- show nights -----------------------------------------------------------
  const outForWeek = new Set<string>();
  /** This week's broken finishes, to be answered next week [override O94]. */
  const newIncidents: PendingRecovery[] = [];
  const subs = new Map<string, Map<string, string>>(); // matchId → (out → in), kept for the rest of the week
  const dropped = new Set<string>();
  const shortageLogged = new Set<string>();
  const appearances: Record<string, number> = {};
  const injuryLoss: Record<string, number> = {};
  const nights: NightSummary[] = [];
  const causes: NightEffects[] = [];
  const lastPrice = (id: string) => {
    const same = (s: ShowRecord) => s.townId === id;
    const earlier = showRecords.findLast(same);
    if (earlier) return earlier.price;
    for (let i = world.history.length - 1; i >= 0; i--) {
      const old = world.history[i]!.shows.findLast(same);
      if (old) return old.price;
    }
    return null;
  };
  const pairWeeks = new Map<string, { matches: PairWeekMatch[]; segment: boolean; speaker?: number; promoTowns?: string[]; promoTerm?: number; showUp?: number; showUpKeys?: string[] }>();
  const matchChoices: Array<{ i: string; j: string; ci: PhaseChoices; cj: PhaseChoices; offenders: readonly string[] }> = [];
  /** Every match worked this week, in order, with what end-of-week ratings need. */
  const weekMatches: PlayedMatch[] = [];
  /** Segments that ran: the wrestler, that night's crowd and his match's w_pos. */
  const weekSegments: Array<{ wrestlerId: string; attendance: number; wPos: number; /** Under the promo rules (D211): */ mult?: number; rival?: string; key?: string }> = [];
  const promoOn = world.promos !== undefined;
  // A promo-only speaker counts as booked that week (D211).
  const bookedThisWeek = new Set<string>([cards.loop, cards.big].flatMap((cd) => (cd ? [...cd.matches.flatMap((m) => [...m.wrestlers]), ...(promoOn ? (cd.segments ?? []).map((s) => s.wrestlerId) : [])] : [])));
  /** Each owner-or-booker promo's week under the promo rules (D211), by card and segment, for its effect event. */
  const promoWeek = new Map<string, { seg: SegmentBooking; cardId: string; focus: 'self' | 'match'; tone: 'over' | 'heat'; placed: boolean; nights: number; exposure: number; targetLoss: number; face: number; heel: number; feud: PromoEffect['feud']; opened?: { stars: number; nights: number }; closed?: string[] }>();
  /** The promo ends (D218), null without them: the two lifts, and each town's closing lift waiting for its next show. */
  const ends = promoOn ? promoLifts(world) : null;
  const closerLifts = new Map<string, number>(ends ? world.towns.flatMap((t) => (t.closerLift !== undefined ? [[t.id, t.closerLift] as const] : [])) : []);
  /** The week's tone drivers on each speaker's grades (D211). */
  const toneWeek = new Map<string, { face: number; heel: number }>();
  /** Who pushed himself on the microphone this week, and who worked a main event or semi-main (D211: the streak). */
  const selfPushed = new Set<string>();
  const topped = new Set<string>();
  let weekSells = 0;
  const rosterSet = new Set(roster);
  const available = (id: string): boolean => rosterSet.has(id) && w(id).status === 'active' && !outForWeek.has(id);
  // A Special Attraction is advertised, never a substitute (D164 step 5).
  const canSub = (id: string): boolean => available(id) && !w(id).attraction;
  const payoffDial = payoffDialForArchetype(promo0.staff.owner.archetype);
  const showRecords: ShowRecord[] = [];
  /** Matches that ran under a stipulation this week, for its freshness and loser leaves town (D150). */
  const stipsRun: Array<{ match: MatchBooking; outcome: MatchOutcome; kind: Card['kind'] }> = [];
  const showsInTown = new Map<string, number>();
  const cardNights = new Map<string, number>();
  const townShows = new Map<string, { stars: number[]; finishes: Array<FinishType | 'no_contest'>; occupancy: number; boothPhases: number; sells: number }>();
  /** Towns with tastes (I418): the matches each town saw and the promos that ran there, for how it feels about the night. */
  const townTastes = new Map<string, { show: TasteShow; bouts: TasteBout[]; promos: number }>();
  const rosterStars = world.townRules ? roster.map((id) => frozen.wrestlers[id]!.starPower) : [];
  /** Each show's promise and what its advertised matches delivered, by town, for the towns' reputation [override O103]. */
  const townPromises = new Map<string, Array<ShowPromise & { kind: Card['kind'] }>>();

  const feePaid = new Set<string>();
  // The buzz a visiting star's date leaves in its town this week (D192).
  const visitBuzz = new Map<string, number>();
  for (const night of weekNights(cal)) {
    const town = townAtIndex(world, night.townIndex);
    if (!town) throw new Error(`tick: no town at loop position ${night.townIndex}`);
    // The new market (D197): a town outside the circuit, drawing only on what its viewers know.
    const inMarket = night.townIndex === MARKET_INDEX;
    const locked = night.card === 'loop' ? cards.loop : cards.big!;
    const cardNight = cardNights.get(locked.id) ?? 0; // this card's night index this week, 0-based
    cardNights.set(locked.id, cardNight + 1);
    if ((broadcast || airing) && locked === cards.loop && cardNight === 0) tapedAt = { day: night.day, townId: town.id };
    const tonight = effectiveCard(locked, night);
    const card = tonight.map((x) => x.match);
    const labels = card.map((_, i) => positionLabel(i, card.length));
    const shares: AllocationShare[] = locked.allocation
      ? (tonight.length === locked.matches.length ? tonight.map((x) => locked.allocation![x.index]!) : renormalize(tonight.map((x) => locked.allocation![x.index]!)))
      : defaultAllocation(labels, c);
    // The show's promise [overrides O103, O104]: the advertised matches and their appeal as the card was announced
    // (before tonight's substitutions and drops), and the promotion selling it (at the tentpole, the whole event budget's).
    const lockedLabels = locked.matches.map((_, i) => positionLabel(i, locked.matches.length));
    const lockedAppeals = cardAppeals({ constants: c, frozen, card: locked.matches, labels: lockedLabels, shares: locked.allocation ?? defaultAllocation(lockedLabels, c), townId: town.id, tentpole: night.cardKind === 'tentpole', cardKind: night.cardKind });
    const advertised = advertisedIndices(lockedAppeals);
    const promiseSpend = nightPromoSpend(frozen, night, c) + (night.cardKind === 'tentpole' && eventBudget ? (eventBudget.promotion / 100) * (1 - c.EVENT_PROMO_NIGHT_SHARE) : 0);
    const promise = { spend: promiseSpend, advertisedAppeal: advertised.reduce((a, k) => a + lockedAppeals[k]!, 0) };
    const keepPromise = (p: ShowPromise) => { const list = townPromises.get(town.id) ?? []; list.push({ ...p, kind: night.cardKind }); townPromises.set(town.id, list); };
    const emergency = card.length < c.MIN_CARD_MATCHES;
    if (emergency && !shortageLogged.has(locked.id)) {
      shortageLogged.add(locked.id);
      emit('roster_shortage', night.day, [], { cardId: locked.id, matches: card.length, minimum: c.MIN_CARD_MATCHES });
    }
    if (card.length === 0) {
      // Nobody to put on: the show is cancelled (no gate, no show costs) [override O74]. The town holds the promotion to
      // its advertising, and a prepaid event budget is lost [override O104].
      const prepaid = night.cardKind === 'tentpole' && eventBudget ? eventBudget.production + eventBudget.promotion : 0;
      emit('show_cancelled', night.day, [], { townId: town.id, cardId: locked.id, ...(prepaid > 0 ? { prepaidEventBudget: prepaid } : {}) });
      keepPromise({ ...promise, delivered: 0, cancelled: true });
      continue;
    }

    const frozenTown = inMarket ? town : frozen.towns[night.townIndex]!;
    // What tonight charges (D199): Saturday's own price on a big show under the admission rules, else the road's.
    const price = nightPrice(frozen, night);
    const extraShows = showsInTown.get(town.id) ?? 0;
    showsInTown.set(town.id, extraShows + 1);
    // The promo ends (D218): a closing promo's lift waiting here is spent tonight (the new market keeps none).
    const crowdLift = ends && !inMarket ? closerLifts.get(town.id) : undefined;
    if (crowdLift !== undefined) closerLifts.delete(town.id);
    // The week's broadcast (I439), once it's gone out: what it sold of tonight, or gave away.
    const weeksLift = onTheAir && !inMarket ? airLiftOn(onTheAir, cal.week, { day: night.day, townId: town.id, big: night.card === 'big', card }, tv0!.station.reach) : undefined;
    // And what's been waiting for the big Saturday, this week's own match given away included.
    const free = onTheAir && airWaiting(onTheAir, { week: cal.week, reach: tv0!.station.reach, ...(saturdays ? { saturdays } : {}), towns: world.towns });
    const counted = night.card === 'big' && !inMarket ? countsOn([...waited, ...(free ? [free] : [])], cal.week, card) : [];
    const airLift = weeksLift === undefined && !counted.length ? undefined : (weeksLift ?? 0) + counted.reduce((a, x) => a + x.lift, 0);
    const previous = lastPrice(town.id), ratings: RatingEffects[] = [];
    const read: HouseRead = { compare: previous, constants: c, night, town: frozenTown, card, labels, shares, extraShows, frozen, rng: rng.draw,
      ...(crowdLift !== undefined ? { crowdLift } : {}), ...(airLift !== undefined ? { airLift } : {}) };
    const marketAt = (ticket: Cents) => marketHouse(town.capacity, card, id => tv0?.recognition[id]?.[town.id] ?? 0, world.admission ? { price: ticket, c } : undefined);
    const drawn: number | (AttendanceResult & { effects?: HouseEffects; by?: HouseSource }) = inMarket ? marketAt(price) : hooks.attendance(read);
    const house: HouseEffects = typeof drawn === 'number' ? {} : drawn.effects ?? {};
    if (inMarket && previous !== null && price !== previous && typeof drawn === 'number') {
      const other = marketAt(previous);
      if (other !== drawn && Math.abs(drawn - other) * 20 >= drawn) {
        house.price = drawn - other;
        house.gate = drawn * price - other * previous;
      }
    }
    causes.push({ house, ratings, ...(typeof drawn !== 'number' && drawn.by ? { by: drawn.by } : {}) });
    const attendance = typeof drawn === 'number' ? drawn : drawn.attendance;
    const appeal = typeof drawn === 'number' ? null : drawn.appeal ?? null;
    const demandM = typeof drawn === 'number' ? null : drawn.demand ?? null;
    if (!Number.isSafeInteger(attendance) || attendance < 0 || attendance > town.capacity) {
      throw new Error(`tick: attendance ${attendance} in ${town.id} must be an integer in [0, ${town.capacity}]`);
    }
    // What a broadcast sold of tonight, or cost it: the crowd beside the same night's without it.
    const airSold = (lift: number) => attendance - (typeof drawn === 'number' ? attendance : drawn.at?.(airLift! - lift) ?? attendance), airExtra = airLift === undefined ? 0 : airSold(airLift);
    const addAir = (sum: { count: number; cents: number } | undefined, count: number) => ({ count: (sum?.count ?? 0) + count, cents: (sum?.cents ?? 0) + count * price });
    // The office's dearer price is the broadcast's doing too: the same night without either, at the usual price.
    const dearer = (lift: number) => {
      const usual = typeof drawn === 'number' ? attendance : drawn.at?.((1 + airLift! - lift) * Math.exp((c.LAMBDA * soldBump) / 100 / c.PRICE_REF) - 1) ?? attendance;
      return { count: airSold(lift), cents: attendance * price - usual * (price - soldBump), dearer: soldBump };
    };
    for (const [lift, from, kind] of [...(weeksLift !== undefined ? [[weeksLift, cal.week, null] as const] : []), ...counted.map((x) => [x.lift, x.from, x.kind] as const)]) {
      if (from !== cal.week) { saturdayTickets.set(from, kind === 'sold' && soldBump ? dearer(lift) : addAir(saturdayTickets.get(from), airSold(lift))); continue; }
      airTickets = addAir(airTickets, airSold(lift));
      if (Math.abs(lift) > Math.abs(airDid.want ?? 0)) airDid.want = lift;
    }
    emit('show', night.day, [], { townId: town.id, cardId: locked.id, kind: night.cardKind, attendance, capacity: town.capacity, price, appeal, demand: demandM, matches: card.length, emergency, ...(crowdLift !== undefined ? { closerLift: crowdLift } : {}), ...(airLift !== undefined ? { air: { lift: airLift, extra: airExtra } } : {}) });
    if (night.cardKind === 'tentpole') lastTentpole = Object.freeze({ year: cal.year, attendance, capacity: town.capacity });
    const tally = { stars: [] as number[], finishes: [] as Array<FinishType | 'no_contest'>, occupancy: town.capacity > 0 ? attendance / town.capacity : 0, boothPhases: 0, sells: 0 };
    townShows.set(town.id, tally);
    const tasted = world.townRules ? { show: night.card, bouts: [] as TasteBout[], promos: 0 } : undefined;
    if (tasted) townTastes.set(town.id, tasted);
    const appealsTonight = cardAppeals({ constants: c, frozen, card, labels, shares, townId: town.id, tentpole: night.cardKind === 'tentpole', cardKind: night.cardKind });
    /** Unrounded stars by tonight's running order (null: not rated). */
    const starsTonight: Array<number | null> = card.map(() => null);

    // Segments run before the matches (brief §3a); a segment adds to the pair's heat chapter this week (§4.11).
    const onCard = new Set(card.flatMap((m) => m.wrestlers));
    const townHere: Town = town;
    const slotOf = new Map(card.flatMap((m, k) => m.wrestlers.map((id) => [id, k] as const)));
    const recipients: PayoffRecipient[] = [];
    /** Promos placed after a bout (D211), run once its result is in; and tonight's heat lift on the bouts a promo sells. */
    const afterBout = new Map<string, SegmentBooking[]>();
    const lift = new Map<string, number>();
    /** The promo ends (D218): tonight's first bout's lift, and the promos that opened the show for it. */
    let openerLift: number | undefined;
    const openedBy: string[] = [];
    if (promoOn) {
      for (const seg of locked.segments ?? []) {
        const p = placeOf(seg);
        if (p?.when === 'after' && card.some((m) => m.id === p.matchId && m.wrestlers.includes(seg.wrestlerId))) afterBout.set(p.matchId, [...(afterBout.get(p.matchId) ?? []), seg]);
        else runPromo(seg, null);
      }
    } else for (const seg of locked.segments ?? []) {
      const ran = onCard.has(seg.wrestlerId) && (seg.targetId === undefined || onCard.has(seg.targetId));
      if (ran) weekSegments.push({ wrestlerId: seg.wrestlerId, attendance, wPos: positionWeight(labels[slotOf.get(seg.wrestlerId)!]!, c) }); // [override O51]
      if (ran && tasted) tasted.promos += 1;
      emit('segment', night.day, seg.targetId ? [seg.wrestlerId, seg.targetId] : [seg.wrestlerId], { segmentId: seg.id, townId: town.id, wrestlerId: seg.wrestlerId, targetId: seg.targetId ?? null, ran });
      if (ran && seg.targetId) {
        const key = pairKey(seg.wrestlerId, seg.targetId);
        if (!pairWeeks.has(key)) pairWeeks.set(key, { matches: [], segment: false });
        const pw = pairWeeks.get(key)!;
        pw.segment = true;
        // Where they cut it (D182 release 2): a town that hears them out forgets the beat it saw last.
        if (world.townMemory && !(pw.promoTowns ??= []).includes(town.id)) pw.promoTowns.push(town.id);
        // The speaker's Talk as the week began (D164); the best speaker of the week counts. A wrestler signed this week
        // isn't on the week's opening books: his Talk is the one he works the week with.
        const talk = (outside ? frozen.wrestlers[seg.wrestlerId]! : world.wrestlers[seg.wrestlerId] ?? frozen.wrestlers[seg.wrestlerId]!).grades.storytelling.value;
        pw.speaker = Math.max(pw.speaker ?? 0, talk);
      }
    }

    /**
     * One promo tonight under the rules (D211). It runs when its speaker is here; an absent target leaves it aimed at
     * nobody. Its place counts when tonight's bout still has its speaker (or, before it, his target) in it.
     */
    function runPromo(seg: SegmentBooking, anchorWinner: { winnerId: string | null } | null): void {
      const town = townHere;
      const who = seg.wrestlerId;
      const here = (x: string) => onCard.has(x) || available(x);
      const ran = here(who);
      const target = seg.targetId !== undefined && here(seg.targetId) ? seg.targetId : undefined;
      const p = placeOf(seg);
      const anchor = p ? card.find((m) => m.id === p.matchId) : undefined;
      const placed = !!anchor && (p!.when === 'before' ? anchor.wrestlers.includes(who) || (target !== undefined && anchor.wrestlers.includes(target)) : anchorWinner !== null && anchor.wrestlers.includes(who));
      const side = (frozen.wrestlers[who] ?? w(who)).alignment;
      const focus = focusOf(seg), tn = toneOf(seg, side);
      const key = `${locked.id}/${seg.id}`;
      const pw0 = promoWeek.get(key) ?? { seg, cardId: locked.id, focus, tone: tn, placed: false, nights: 0, exposure: 0, targetLoss: 0, face: 0, heel: 0, feud: 'none' as const };
      promoWeek.set(key, pw0);
      emit('segment', night.day, target ? [who, target] : [who], { segmentId: seg.id, townId: town.id, wrestlerId: who, targetId: seg.targetId ?? null, ran, focus, tone: tn, at: p?.when ?? null, anchorId: p?.matchId ?? null, placed: ran && placed });
      if (!ran) return;
      if (tasted) tasted.promos += 1;
      pw0.nights += 1;
      pw0.placed ||= placed;
      if (focus === 'self') selfPushed.add(who);
      const afterWin = placed && p!.when === 'after' && anchorWinner!.winnerId === who;
      const afterLoss = placed && p!.when === 'after' && anchorWinner!.winnerId !== null && anchorWinner!.winnerId !== who;
      if (placed && p!.when === 'before') lift.set(anchor!.id, PROMO_BEFORE_LIFT);
      // The promo ends (D218): before tonight's first bout it warms the house; after tonight's main event it sells the
      // town's next show (a newer closer replaces one waiting).
      if (ends && placed && p!.when === 'before' && anchor === card[0]) { openerLift = ends.opener; openedBy.push(key); }
      if (ends && placed && p!.when === 'after' && anchor === card[card.length - 1] && !inMarket) {
        closerLifts.set(town.id, ends.closer);
        if (!(pw0.closed ??= []).includes(town.id)) pw0.closed.push(town.id);
      }
      const slot = slotOf.get(who);
      // A promo-only speaker weighs as the opener (D211).
      const wPos = positionWeight(slot === undefined ? 'opener' : labels[slot]!, c);
      const rival = target !== undefined && focus === 'self' && (outside ? rels : world.relationships)[relIndex.get(pairKey(who, target)) ?? -1]?.program ? target : undefined;
      weekSegments.push({ wrestlerId: who, attendance, wPos, mult: promoExposureMult({ focus, streak: (outside ? w(who) : world.wrestlers[who])?.selfPromos ?? 0, afterWin }), ...(rival ? { rival } : {}), key });
      const d = toneDrivers({ side, tone: tn, charisma: traitValue(characters[who]!, 'charisma') });
      pw0.face += d.face; pw0.heel += d.heel;
      const tw = toneWeek.get(who) ?? { face: 0, heel: 0 };
      toneWeek.set(who, { face: tw.face + d.face, heel: tw.heel + d.heel });
      // Paid for the night as the opener, under his own deal's points; a visiting star is paid his own terms (D192).
      if (slot === undefined && !onCard.has(who) && !w(who).attraction?.deal &&
        (pointLimit !== undefined ? !recipients.some((r) => r.id === who) : !locked.matches.some((m) => m.wrestlers.includes(who)))) {
        const x = w(who);
        recipients.push({ id: who, wPos, starPower: frozen.wrestlers[who]?.starPower ?? x.starPower, ...(payroll ? { points: x.deal!.points } : {}) });
      }
      if (target === undefined) return;
      const pk = pairKey(who, target);
      if (!pairWeeks.has(pk)) pairWeeks.set(pk, { matches: [], segment: false });
      const pw = pairWeeks.get(pk)!;
      pw.segment = true;
      const term = promoTerm({ focus, afterLoss, tone: tn });
      pw.promoTerm = Math.max(pw.promoTerm ?? 0, term);
      if (world.townMemory && !(pw.promoTowns ??= []).includes(town.id)) pw.promoTowns.push(town.id);
      if (term > 0) {
        const talk = (outside ? frozen.wrestlers[who]! : world.wrestlers[who] ?? frozen.wrestlers[who]!).grades.storytelling.value;
        pw.speaker = Math.max(pw.speaker ?? 0, talk);
        if (pw0.feud === 'none') pw0.feud = 'built';
      }
      if (rival) {
        if (!(pw.showUpKeys ??= []).includes(key)) pw.showUpKeys.push(key);
        pw.showUp = pw.showUpKeys.length;
        pw0.feud = 'cooled';
      }
    }

    const wrestledTonight = new Set<string>();
    const incidents: Array<{ match: MatchBooking; offenders: readonly string[] }> = [];
    let boothPhases = 0, sells = 0;
    // The night decides (I411): the minutes worked so far, and whether the match before this one tore the house down.
    let worked = 0, hot = false;
    card.forEach((m, i) => {
      const label: PositionLabel = labels[i]!;
      // A called bluff is decided on its drawn night, or his next night in the match if he's out that night (§4.12) [override O66].
      let forcedFinish: { wrestlerId: string; cooperate: boolean } | undefined;
      const bluff = calledBluffs.get(m.id);
      if (bluff && !bluff.decided && cardNight >= bluff.night && m.wrestlers.includes(bluff.wrestlerId)) {
        bluff.decided = true;
        const b = w(bluff.wrestlerId);
        const dc = rollDoubleCross({ doBusiness: b.doBusiness, ego: traitValue(characters[bluff.wrestlerId]!, 'ego'), stakes: bluff.stakes }, c, rng.refusal);
        forcedFinish = { wrestlerId: bluff.wrestlerId, cooperate: !dc.doubleCross };
        if (!dc.doubleCross) {
          dbEvents.set(bluff.wrestlerId, (dbEvents.get(bluff.wrestlerId) ?? 0) + 3);
          b.refusalPrecedent -= 0.2;
        }
        emit('double_cross_decision', night.day, m.wrestlers, { matchId: m.id, townId: town.id, wrestlerId: bluff.wrestlerId, doubleCross: dc.doubleCross, p: dc.p });
      }
      // Signature moves (D196): each man's call (the owner's, else the booker's routine) and whether he hits it, from a
      // stream keyed by the bout, so no other draw moves.
      const featured = label === 'main' || label === 'semi' || locked.kind !== 'loop';
      const tries = !movesOn ? [] : m.wrestlers.flatMap((id, k) => {
        const mv = w(id).move;
        if (!mv) return [];
        const opp = m.wrestlers[1 - k]!;
        const me = frozen.wrestlers[id] ?? w(id), them = frozen.wrestlers[opp] ?? w(opp);
        const rec = mv.towns[town.id] ?? 0;
        const call: MoveCall = m.moves?.[id] ?? routineCall(mv.reliability, rec, m.plannedWinner === id && m.finish === 'clean');
        const setup = moveSetup(them.grades.storytelling.value, m.minutes);
        const tried = call === 'try';
        const hit = tried && drawHit(world.identity.seed, `${cal.week}/${night.day}/${m.id}/${id}`, moveHitChance(mv.reliability, setup));
        return [{ id, move: mv.id, setup, tried, hit, rec, lift: moveLift(tried, hit, rec, opponentWeight(me.starPower, them.starPower)) }];
      });
      const moveCtx = tries.some((t) => t.tried) ? { lift: tries.reduce((a, t) => a * t.lift, 1), perf: Object.fromEntries(tries.map((t) => [t.id, t.lift])) } : undefined;
      const streakAt = frozen.relationships.get(pairKey(m.wrestlers[0], m.wrestlers[1]))?.streak ?? 0;
      const repeatAt = boutRepeatMult(world.repeatRules, locked.kind, m.blowoff === true, streakAt);
      const matchRead: MatchRead = { compare: true,
        constants: c, match: m, night, town, cardKind: locked.kind, position: label, indexFromOpener: i, matchCount: card.length,
        shares: shares[i]!, frozen, rng: rng.match, aiRng: rng.ai, announcerEstimate, ...(forcedFinish ? { forcedFinish } : {}), ...(moveCtx ? { moves: moveCtx } : {}),
        ...(lift.has(m.id) ? { heatLift: lift.get(m.id)! } : {}),
        ...(i === 0 && openerLift !== undefined ? { openerLift } : {}),
        ...(repeatAt !== undefined ? { repeat: repeatAt } : {}),
        ...(world.nightRules ? {
          roll: {
            ...nightDraw(world.identity.seed, `${cal.week}/${night.day}/${m.id}`), occupancy: tally.occupancy, afterHot: hot,
            // Only the last match can be squeezed: the show's running time less its promos and the minutes already worked.
            ...(i === card.length - 1 ? { left: showMinutes(locked.kind, c) - c.PROMO_MINUTES * (locked.segments?.length ?? 0) - worked } : {}),
          },
        } : {}),
      };
      const outcome: MatchOutcome & { effects?: RatingEffects } = hooks.resolveMatch(matchRead);
      ratings.push(outcome.starsRaw == null ? {} : outcome.effects ?? {});
      worked += outcome.minutes;
      hot = outcome.night?.turn === 1;
      // What the opener's lift added to the bout (D218): its stars against the same rating without the lift, capped as it was.
      if (i === 0 && openerLift !== undefined && outcome.starsRaw !== null && outcome.mOut !== undefined && outcome.mOut !== null) {
        const bare = starsFrom(outcome.mOut / openerLift, c);
        const added = outcome.starsRaw - ((outcome.offenders?.length ?? 0) > 0 ? Math.min(bare, 2) : bare);
        for (const k of openedBy) { const pw = promoWeek.get(k)!; const o = (pw.opened ??= { stars: 0, nights: 0 }); o.stars += added; o.nights += 1; }
      }
      if (outcome.offenders && outcome.offenders.length > 0) incidents.push({ match: m, offenders: outcome.offenders });
      validateOutcome(m, outcome);
      // What the crowd saw of the moves: who went for his, whether he hit it, and whether it took the deciding fall.
      const moveRows = tries.filter((t) => t.tried).map((t) => ({ id: t.id, move: t.move, hit: t.hit, deciding: t.hit && outcome.winnerId === t.id && outcome.finish === 'clean' }));
      const moveWin = moveRows.find((r) => r.deciding);
      if (locked === cards.loop && cardNight === 0 && m.id === (airing ? airing.option.matchId : broadcast?.pick.matchId)) taped = { wrestlers: m.wrestlers, outcome };
      if (broadcast && locked === cards.loop && cardNight === 0 && m.id === broadcast.pick.second) tapedSecond = { wrestlers: m.wrestlers, outcome };
      const matchSells = outcome.booth ? outcome.booth.filter((b) => b === 'sell').length : 0;
      if (outcome.starsRaw !== null) tally.stars.push(outcome.starsRaw);
      starsTonight[i] = outcome.starsRaw;
      tally.finishes.push(outcome.finish);
      if (outcome.booth) { boothPhases += outcome.booth.length; sells += matchSells; }
      emit('match_result', night.day, m.wrestlers, {
        matchId: m.id, townId: town.id, position: label, winnerId: outcome.winnerId, finish: outcome.finish, minutes: outcome.minutes, ...(m.stip ? { stip: m.stip } : {}), ...(outcome.falls ? { falls: outcome.falls } : {}),
        starsRaw: outcome.starsRaw, starsDisplay: outcome.starsDisplay ?? null, mOut: outcome.mOut ?? null, sells: matchSells,
        perf: outcome.perf ?? null, offenders: outcome.offenders ?? [],
        cardId: locked.id, cardKind: locked.kind, index: i, matchCount: card.length,
        booked: { winner: m.plannedWinner, finish: m.finish, minutes: m.minutes, blowoff: m.blowoff === true, ...(m.stip ? { stip: m.stip } : {}), ...(m.falls ? { falls: m.falls } : {}) },
        shares: shares[i]!, choices: outcome.choices ?? null, booth: outcome.booth ?? null, ...(outcome.fit ? { fit: outcome.fit } : {}),
        ...(moveRows.length ? { moves: moveRows } : {}),
        ...(repeatAt !== undefined ? { repeat: { streak: streakAt, mult: repeatAt } } : {}),
        ...(outcome.night ? { night: outcome.night } : {}), ...(outcome.judged !== undefined ? { judged: outcome.judged } : {}),
      });
      // The moves learn from the night: reliability from each try, the town's recognition from each hit (D196).
      for (const t of tries) {
        const before = w(t.id).move!;
        const after = moveAfter(before, { townId: town.id, tried: t.tried, hit: t.hit, deciding: moveWin?.id === t.id, featured, setup: t.setup });
        w(t.id).move = after;
        const cross = townCrossing(before.towns[town.id] ?? 0, after.towns[town.id] ?? 0);
        if (cross) emit('move_town', night.day, [t.id], { wrestlerId: t.id, move: t.move, townId: town.id, level: cross, recognition: after.towns[town.id] });
      }
      // A visiting star's first meeting with each opponent (D192): the house that night and the match's stars.
      for (const [k, id] of m.wrestlers.entries()) {
        const x = w(id);
        if (x.attraction?.deal) x.attraction = attractionMet(x.attraction, m.wrestlers[1 - k]!, cal.week, attendance, outcome.starsRaw ?? 0);
      }
      // A title bout counts only with both wrestlers eligible as they stand tonight (D144); a substitute from the
      // division keeps it, and a missing champion makes it non-title (resolveTitleMatch).
      if (title && m.title && isTitleBout(m, title) && m.wrestlers.every((x) => titleEligible(title!, characters[x]) && !w(x).attraction?.deal)) {
        const t = resolveTitleMatch(title, { wrestlers: m.wrestlers, winnerId: outcome.winnerId, finish: outcome.finish, starsRaw: outcome.starsRaw, week: cal.week, day: night.day, townId: town.id });
        title = t.title;
        const r = t.result;
        // Each title event names the belt and the night's actual winner, so a DQ win by the challenger reads right (Codex R11).
        const base = { matchId: m.id, townId: town.id, titleId: titleIdOf(title), title: title.name, winnerId: outcome.winnerId, finish: outcome.finish, starsRaw: outcome.starsRaw, prestige: title.prestige };
        if (r.kind === 'crowned' || r.kind === 'changed') emit('title_change', night.day, m.wrestlers, { ...base, from: r.from, to: r.to });
        else if (r.kind === 'defended') emit('title_defense', night.day, m.wrestlers, { ...base, holder: r.holder, challenger: m.wrestlers[0] === r.holder ? m.wrestlers[1] : m.wrestlers[0] });
        else if (r.kind === 'still_vacant') emit('title_defense', night.day, m.wrestlers, { ...base, holder: null, challenger: null });
      }
      if (outcome.offenders && outcome.offenders.length > 0) {
        emit('blown_finish', night.day, m.wrestlers, { matchId: m.id, townId: town.id, offenders: outcome.offenders, booked: { winner: m.plannedWinner, finish: m.finish } });
      }
      weekMatches.push({
        day: night.day, town, label, matchCount: card.length, shares: shares[i]!,
        match: m, outcome, attendance, wPos: positionWeight(label, c), kind: locked.kind,
        position: card.length === 1 ? 1 : -1 + (2 * i) / (card.length - 1), // O12: opener −1 … main +1
        focused: shares[i]!.focus >= 1 / card.length - 1e-12,
        ...(moveWin ? { moveWin: tries.find((t) => t.id === moveWin.id)!.rec } : {}),
      });
      const key = pairKey(m.wrestlers[0], m.wrestlers[1]);
      if (tasted) {
        const [a, b] = m.wrestlers, xa = frozen.wrestlers[a] ?? w(a), xb = frozen.wrestlers[b] ?? w(b);
        const rel = world.relationships[relIndex.get(key) ?? -1], met = rel?.meetings?.at(-1)?.week;
        tasted.bouts.push({
          styles: [styleThisWeek(a), styleThisWeek(b)], ...(m.stip ? { stip: m.stip } : {}), alignments: [xa.alignment, xb.alignment],
          winner: outcome.winnerId === null ? null : outcome.winnerId === a ? 0 : 1,
          rank: [rankOf(xa.starPower, rosterStars), rankOf(xb.starPower, rosterStars)],
          feud: !!rel?.program, metRecently: met !== undefined && cal.week - met < TASTE.FRESH_WEEKS,
        });
      }
      if (!pairWeeks.has(key)) pairWeeks.set(key, { matches: [], segment: false });
      pairWeeks.get(key)!.matches.push({ stars: outcome.starsRaw, finish: outcome.finish, blowoff: m.blowoff === true, townId: town.id, winner: outcome.winnerId, minutes: outcome.minutes, big: locked.kind !== 'loop', ...(world.townMemory && (label === 'main' || label === 'semi') ? { featured: true } : {}), ...(m.stip ? { stip: m.stip } : {}), ...(outcome.falls ? { falls: outcome.falls } : {}) });
      if (m.stip) stipsRun.push({ match: m, outcome, kind: locked.kind });
      if (promoOn) {
        if (label === 'main' || label === 'semi') for (const x of m.wrestlers) topped.add(x);
        // Promos placed after this bout react to its result (D211).
        for (const seg of afterBout.get(m.id) ?? []) runPromo(seg, outcome);
      }
      if (outcome.choices) {
        const [i, j] = m.wrestlers;
        const ci = outcome.choices[i], cj = outcome.choices[j];
        if (!ci || !cj) throw new Error(`tick: ${m.id}: choices must cover both wrestlers`);
        matchChoices.push({ i, j, ci, cj, offenders: outcome.offenders ?? [] });
      }
      for (const id of m.wrestlers) {
        appearances[id] = (appearances[id] ?? 0) + 1;
        wrestledTonight.add(id);
        const x = w(id);
        x.careerMatches += 1;
        x.lifetimeAppearances += 1;
        // A visiting star is paid his own terms (D192), not a share of the night's pool.
        if (!x.attraction?.deal) recipients.push({ id, wPos: positionWeight(label, c), starPower: frozen.wrestlers[id]?.starPower ?? x.starPower, ...(payroll ? { points: x.deal!.points } : {}) });
      }
      for (const inj of hooks.rollInjuries({ constants: c, match: m, outcome, night, frozen, rng: rng.longevity })) {
        if (!m.wrestlers.includes(inj.wrestlerId)) throw new Error(`tick: injury to ${inj.wrestlerId}, who was not in ${m.id}`);
        if (!(assertFinite(inj.drop, 'injury drop') > 0)) throw new Error(`tick: injury drop must be positive, got ${inj.drop}`);
        const x = w(inj.wrestlerId);
        const before = x.longevity;
        x.longevity = Math.max(0, before - inj.drop); // charged now, once (O3)
        const lost = before - x.longevity;
        injuryLoss[x.id] = (injuryLoss[x.id] ?? 0) + lost;
        const unavailable = inj.drop >= c.INJURY_UNAVAILABLE_THRESHOLD;
        if (unavailable) outForWeek.add(x.id);
        if (x.longevity < RETIREMENT_THRESHOLD) x.pendingRetirement = true;
        emit('injury', night.day, [x.id], { matchId: m.id, drop: inj.drop, longevityBefore: before, longevityAfter: x.longevity, unavailableRestOfWeek: unavailable, retiresNextWeek: x.pendingRetirement });
      }
    });
    // The broadcast goes out from the road card's first night, once its last match is over (I439).
    if (airing && locked === cards.loop && cardNight === 0) {
      const love = airing.offer.reason === 'town' ? world.towns.find((t) => t.id === airing!.offer.townId)?.taste?.love : undefined;
      const seen = tasted?.bouts[card.findIndex((m) => m.id === airing!.option.matchId)];
      settleAirNow(true, love && seen ? alongTaste(seen, love) : 0);
    }
    // (Double-cross recovery decisions, right after the night: step 9, O5.)

    // nightly settlement
    const rev = showRevenue({ attendance, ticketPrice: price }, c);
    post('gate', rev.gate, night.day, town.id);
    post('concessions', rev.concessions, night.day, town.id);
    const payments = pointLimit === undefined
      ? splitPayoffs(payoffPool(rev.gate, payoffDial, c, promo0.staff.owner.grades.negotiation), recipients)
      : recipients.sort((a, b) => byId(a.id, b.id)).map((r) => ({ id: r.id, amount: gatePayoff(rev.gate, r.points!) }));
    const pool = cents(payments.reduce((sum, p) => sum + p.amount, 0));
    for (const p of payments) post('payoff', cents(-p.amount), night.day, town.id, p.id);
    const rentC = rent(rev.gate, c, hallFee(world.halls, town.capacity));
    const travelC = travel(recipients.length + 2, promo0.staff.owner.grades.financialMgmt, c);
    const prodC = production(promo0.dials.production, c);
    post('rent', cents(-rentC), night.day, town.id);
    post('travel', cents(-travelC), night.day, town.id);
    post('production', cents(-prodC), night.day, town.id);
    // A visiting star's terms (D192): his guarantee and his share of the gate, once a date.
    let feeC = 0;
    for (const id of [...new Set(card.flatMap((m) => m.wrestlers))].sort()) {
      const d = w(id).attraction?.deal;
      // Once a date (D192): from the Saturday's settlement in a big-show week, else from his first night.
      if (!d || !wrestledTonight.has(id) || feePaid.has(id) || (cal.isBigShowWeek && night.card !== 'big')) continue;
      feePaid.add(id);
      visitBuzz.set(town.id, (visitBuzz.get(town.id) ?? 0) + VISIT_BUZZ * (town.capacity > 0 ? attendance / town.capacity : 0));
      // A loss his manager agreed this week is paid with his terms (D192).
      const agreed = w(id).attraction?.lossAgreed;
      const fee = attractionFee(d, rev.gate) + (agreed?.week === cal.week ? agreed.fee : 0);
      post('attraction_fee', cents(-fee), night.day, town.id, id);
      feeC += fee;
    }
    const net = cents(rev.gate + rev.concessions - pool - rentC - travelC - prodC - feeC);
    emit('night_settled', night.day, [], { townId: town.id, gate: rev.gate, concessions: rev.concessions, payoffPool: pool, rent: rentC, travel: travelC, production: prodC, ...(feeC ? { attractionFee: feeC } : {}), net });
    tally.boothPhases = boothPhases;
    tally.sells = sells;
    // What the advertised matches delivered, credited by replacement (D112) [override O104]: as advertised, its stars; with a
    // substitute, its stars × min(1, the replacement's appeal / the advertised appeal); dropped, 0★. An unrated match (a no
    // contest, already costed in buzz and popularity) is left out.
    const credited: number[] = [];
    for (const k of advertised) {
      const pos = tonight.findIndex((x) => x.index === k);
      if (pos < 0) { credited.push(0); continue; }
      const stars = starsTonight[pos];
      if (stars === null || stars === undefined) continue;
      const sameWorkers = tonight[pos]!.match.wrestlers.every((id) => locked.matches[k]!.wrestlers.includes(id));
      credited.push(sameWorkers ? stars : stars * Math.min(1, appealsTonight[pos]! / Math.max(1e-9, lockedAppeals[k]!)));
    }
    if (credited.length > 0) keepPromise({ ...promise, delivered: credited.reduce((a, b) => a + b, 0) / credited.length });
    nights.push({
      day: night.day, townId: town.id, cardId: locked.id, matches: card.length, emergency, attendance, gate: rev.gate, concessions: rev.concessions, payoffPool: pool,
      rent: rentC, travel: travelC, production: prodC, net, boothPhases, sells, price, appeal, demand: demandM, buzz: frozenTown.buzz, popularity: frozenTown.popularity,
    });
    weekSells += sells;
    // A broken finish is answered at the start of next week, once the news is in [override O94].
    for (const inc of incidents) {
      const victim = inc.offenders.length === 1 ? (inc.match.wrestlers[0] === inc.offenders[0] ? inc.match.wrestlers[1] : inc.match.wrestlers[0]) : null;
      newIncidents.push({ incident: `W${cal.week}-${night.day}/${inc.match.id}`, week: cal.week, day: night.day, townId: town.id, matchId: inc.match.id, offenders: [...inc.offenders].sort(byId), record: Object.fromEntries([...inc.offenders].sort(byId).map((o) => [o, frozen.wrestlers[o]!.doBusiness])), disposition: Object.fromEntries([...inc.offenders].sort(byId).map((o) => [o, { doBusiness: frozen.wrestlers[o]!.doBusiness, ego: frozen.wrestlers[o]!.ego, promoterLoyalty: frozen.wrestlers[o]!.promoterLoyalty }])), victim, crew: recipients.length + 2, decideWeek: cal.week + 1, verifying: false });
    }
    showRecords.push(Object.freeze({
      week: cal.week, townId: town.id, kind: night.cardKind, capacity: town.capacity, attendance, price, gate: rev.gate, concessions: rev.concessions, payoffPool: pool, rent: rentC,
      lineup: Object.freeze(card.map((m, k) => Object.freeze({ label: labels[k]!, wrestlers: m.wrestlers }))),
      ...(airLift !== undefined ? { air: airLift } : {}),
    }));
  }

  // ---- end of week -----------------------------------------------------------
  weekPhase = 'end_of_week';
  // Outside offices hear of this week's broken finishes and phone the owner about an offender who worked for them [override O91].
  for (const p of newIncidents) {
    for (const o of p.offenders) {
      const tie = tieOf(contacts, o);
      if (!tie) continue;
      const a = contactAccount({ disposition: p.disposition[o]!, honesty: tie.contact.honesty, stake: tie.stake }, c, rng.info);
      emit('contact_call', null, [promo0.staff.owner.id, o], { incident: p.incident, ownerId: promo0.staff.owner.id, contactId: tie.contact.id, about: o, account: a.account, honest: a.honest, stake: tie.stake });
    }
  }
  // Heat: one update per pair (spec §3.2; brief §3a). Pairs of current employees only.
  const staffForHeat = { longTermPlanning: promo0.staff.booker.grades.longTermPlanning, framing: promo0.staff.announcer.grades.framing };
  /** Pairs whose blowoff gave the crowd the premise's payoff this week (D178): the winner takes more Star Power. */
  const paidOff = new Set<string>();
  // The feud rules (D209): the week's declarations and drops, who's feuding, and feuds a departure ended.
  const feudRules = world.feuds;
  const growHeat = feudRules?.growHeat ?? FEUD_GROW_HEAT;
  const declaredOn = new Map((cards.feuds?.declare ?? []).map((d) => [pairKey(d.a, d.b), d.by] as const));
  const droppedOn = new Set((cards.feuds?.drop ?? []).map((d) => pairKey(d.a, d.b)));
  const feudingNow = new Set<string>();
  if (feudRules) {
    for (const i of active) { const r = rels[i]!; if (r.program && !droppedOn.has(r.key)) feudingNow.add(r.a).add(r.b); }
    for (const d of cards.feuds?.declare ?? []) feudingNow.add(d.a).add(d.b);
    rels.forEach((r, i) => {
      if (!r.program || (employed.has(r.a) && employed.has(r.b))) return;
      emit('program_end', null, [r.a, r.b], { key: r.key, reason: 'left', weeks: r.program.weeks });
      const { lastLoopStars: _ls, ...left } = r;
      rels[i] = { ...left, program: null, feudEnd: Object.freeze({ week: cal.week, reason: 'left' as const }) };
    });
  }
  /** Premises in use, for the booker's pick when a feud grows (D182: the least used among equal fits). */
  let premisesInUse: Map<PremiseKind, number> | undefined;
  const grownPremise = (a: string, b: string): ProgramPremise | undefined => {
    const x = premiseSubject(a), y = premiseSubject(b);
    if (!world.premises || !x || !y) return undefined;
    if (!premisesInUse) {
      premisesInUse = new Map();
      for (const r of rels) if (r.program?.premise) premisesInUse.set(r.program.premise.kind, (premisesInUse.get(r.program.premise.kind) ?? 0) + 1);
    }
    const read = bookerPremise(x, y, premisesInUse, world.premises?.version ?? 1);
    if (!read) return undefined;
    premisesInUse.set(read.kind, (premisesInUse.get(read.kind) ?? 0) + 1);
    return openPremise(read);
  };
  // A week he can't work doesn't count toward a declared feud's lapse (D209): suspended, away, or hurt out for the week.
  const paused = (x: string) => { const s = w(x).status; return s === 'suspended' || s === 'away' || outForWeek.has(x); };
  settleAirNow(false, 0); // the road card's first night was cancelled
  const onAirNow = onTheAir as AirSettled | null;
  for (const idx of active) {
    const r = rels[idx]!;
    if (!r.heat) continue;
    const k = r.key;
    const worked = pairWeeks.get(k) ?? null;
    // A wrestler back from being away gets a head start in his feuds while the return lasts (D150).
    const back = Math.max(frozen.wrestlers[r.a]?.returnFade ?? 0, frozen.wrestlers[r.b]?.returnFade ?? 0);
    const record: PairWeek | null = worked && back > 0 ? { ...worked, returnBoost: RETURN_HEAT * back } : worked;
    const open = r.program?.premise ? undefined : opening.get(k);
    const fw = feudRules ? feudWeek({
      rel: r, week: cal.week, record, staff: staffForHeat, c, growHeat, ...(open ? { opening: open } : {}),
      ...(declaredOn.has(k) ? { declared: declaredOn.get(k)! } : {}), ...(droppedOn.has(k) ? { dropped: true } : {}),
      paused: paused(r.a) || paused(r.b), feudingElsewhere: !r.program && !declaredOn.has(k) && (feudingNow.has(r.a) || feudingNow.has(r.b)),
    }) : null;
    // A feud that grows is sold on the booker's premise when the cards named none (D209, D178).
    const grownWith = fw?.grown && fw.program && !fw.program.premise ? grownPremise(r.a, r.b) : undefined;
    if (fw?.grown) feudingNow.add(r.a).add(r.b);
    const h0 = fw ? (grownWith ? { ...fw, program: { ...fw.program!, premise: grownWith } } : fw) : heatWeek(r, cal.week, record, staffForHeat, c, open);
    // A town remembers the feud (D182 release 2): a repeat of the beat it saw on its last visit costs a little heat.
    const tw = world.townMemory && (worked || r.townBeats) ? townWeek(r.townBeats, worked?.matches ?? [], worked?.promoTowns ?? [], cal.week) : null;
    const townCost = tw && tw.repeats > 0 ? Math.min(h0.heat.exponent, REPEAT_BEAT * tw.repeats) : 0;
    const h1 = townCost > 0 ? { ...h0, heat: { base: h0.heat.base, exponent: h0.heat.exponent - townCost } } : h0;
    // The broadcast (I439) moves a running feud's heat as the page counts it, between none at all and the most the two can draw.
    const byAir = onAirNow && r.program && onAirNow.names.length === 2 && k === pairKey(onAirNow.names[0]!, onAirNow.names[1]!) ? onAirNow.sizes.heat : undefined;
    const h = byAir === undefined ? h1 : { ...h1, heat: { base: h1.heat.base, exponent: heatMoved(h1.heat, byAir, c) } };
    if (byAir !== undefined) airDid.heat = heatValue(h.heat.base, h.heat.exponent) - heatValue(h1.heat.base, h1.heat.exponent);
    const pair = [r.a, r.b];
    const pm = h.premise;
    if (pm?.paidOff) paidOff.add(k);
    const startPremise = pm?.opened ? opening.get(k)! : grownWith ?? (fw?.declaredNow && !record ? fw.program?.premise : undefined);
    if (h.programStarted) emit('program_start', null, pair, { key: k, ...(startPremise ? { premise: startPremise.kind, favoured: startPremise.favoured, fit: startPremise.fit } : {}), ...(fw ? { how: fw.program?.how ?? 'declared', ...(fw.program?.by ? { by: fw.program.by } : {}) } : {}) });
    if (record) emit('heat', null, pair, { key: k, exponentBefore: h.before, exponentAfter: h.heat.exponent, ...(byAir !== undefined ? { air: airDid.heat } : {}), chapter: h.chapter, reset: h.reset, stale: h.stale, rated: h.rated, programWeeks: h.program?.weeks ?? null, ...(tw?.seen.length ? { townRepeats: tw.seen.map((x) => ({ townId: x.townId, winner: x.winner, kind: x.kind, count: x.count })), townCost } : {}), ...(pm ? { premise: pm.kind, verdict: pm.verdict, ...(pm.opened ? { opened: true } : {}), ...(pm.paidOff !== undefined ? { paidOff: pm.paidOff } : {}) } : {}) });
    if (h.programEnded === 'blowoff') emit('blowoff', null, pair, { key: k, exponentBefore: h.before, exponentAfter: h.heat.exponent, reset: h.reset });
    if (h.programEnded === 'apart') emit('program_end', null, pair, { key: k, reason: 'apart', weeks: r.program?.weeks ?? 0 });
    if (fw?.ended && fw.ended !== 'blowoff') emit('program_end', null, pair, { key: k, reason: fw.ended, weeks: r.program?.weeks ?? 0 });
    // The week's meeting (D165): the last night they worked, kept with the last few.
    const last = worked?.matches.at(-1);
    const meetings = last ? [...(r.meetings ?? []), Object.freeze({ week: cal.week, winner: last.winner ?? null, finish: last.finish, minutes: last.minutes ?? 0, big: last.big === true, blowoff: last.blowoff, ...(last.falls ? { falls: last.falls } : {}), ...(world.repeatRules && worked!.matches.some((x) => !x.big) ? { loop: true as const } : {}) })].slice(-MEETINGS_KEPT) : r.meetings;
    const { townBeats: _tb, settled: _st, lastLoopStars: _ls, ...rest } = r;
    const beats = tw ? tw.towns : r.townBeats;
    // What the payoff settled (D187): a clean blowoff settles the pair; a disputed one clears it; it runs its course.
    const blow = h.programEnded === 'blowoff' ? worked?.matches.find((m) => m.blowoff) : undefined;
    const settled = !world.settledMemory ? undefined
      : blow ? settlementOf(cal.week, blow.finish, blow.winner, title?.holder ?? null) ?? undefined
        : r.settled && !settlementExpired(r.settled, cal.week + 1, world.settledMemory) ? r.settled : undefined;
    const feudEnd = fw?.ended ? { feudEnd: Object.freeze({ week: cal.week, reason: fw.ended }) } : {};
    // The rotate loop (I410): the program's weeknight matches, carried across the week's rebuild of the program.
    const program = world.repeatRules && h.program
      ? { ...h.program, loopMeetings: (r.program && r.program.startWeek === h.program.startWeek ? r.program.loopMeetings ?? 0 : 0) + (worked?.matches.some((x) => !x.big) ? 1 : 0) }
      : h.program;
    // And its last weeknight rating, for a promo-only week to build on: this week's, or the running program's.
    const loopStars = world.repeatRules && h.program ? (worked?.matches ?? []).flatMap((x) => (!x.big && x.stars !== null ? [x.stars] : [])) : [];
    const lastLoopStars = loopStars.length ? loopStars.reduce((x, y) => x + y, 0) / loopStars.length
      : world.repeatRules && h.program && r.program?.startWeek === h.program.startWeek ? r.lastLoopStars : undefined;
    rels[idx] = { ...rest, ...feudEnd, heat: h.heat, program, lastWorkedWeek: record ? cal.week : r.lastWorkedWeek, ...(meetings ? { meetings: Object.freeze(meetings) } : {}), ...(lastLoopStars !== undefined ? { lastLoopStars } : {}), ...(beats?.length ? { townBeats: beats } : {}), ...(settled ? { settled } : {}) };
  }
  // Stipulations (D150): each that ran is stale from this week, and a loser-leaves-town loser is away from next week.
  let stipLastRun = promo0.stipLastRun;
  for (const { match: m, outcome, kind } of stipsRun) {
    // Under the finishes rules falls on the loop is the ordinary format: only a big show's falls go stale (D207).
    if (!(world.finishes && m.stip === 'falls' && kind === 'loop')) stipLastRun = Object.freeze({ ...stipLastRun, [m.stip!]: cal.week });
    if (m.stip !== 'llt' || outcome.winnerId === null || (outcome.finish !== 'clean' && outcome.finish !== 'dirty')) continue;
    const loser = m.wrestlers[0] === outcome.winnerId ? m.wrestlers[1] : m.wrestlers[0];
    const x = w(loser);
    if (x.status !== 'active') continue;
    x.status = 'away';
    x.awayWeeksLeft = LLT_AWAY_WEEKS;
    emit('left_town', null, [loser, outcome.winnerId], { matchId: m.id, wrestlerId: loser, winnerId: outcome.winnerId, weeks: LLT_AWAY_WEEKS, returnWeek: cal.week + LLT_AWAY_WEEKS + 1 });
  }
  // Star Power (spec §6.5): per-match gains and transfers from start-of-week values, applied now (O6).
  const ann = promo0.staff.announcer.grades;
  const spDelta: Record<string, { gain: number; transfer: number; exposure: number; tv?: number }> = {};
  const spOf = (id: string) => (spDelta[id] ??= { gain: 0, transfer: 0, exposure: 0 });
  const remembered = new Map<string, Set<string>>();
  if (world.starPowerRules && world.townMemory) for (const rel of world.relationships) {
    for (const beat of rel.townBeats ?? []) {
      if (!remembered.has(beat.winner)) remembered.set(beat.winner, new Set());
      remembered.get(beat.winner)!.add(beat.townId);
    }
  }
  const home = world.starPowerRules === 'walk-v1' ? homesByWorld.get(world) ?? homeLookup() : undefined;
  const closeCrowdWeek = home
    ? walkMatches({ home, seed: world.identity.seed, characters, frozen, view, paidOff, towns: remembered, matches: weekMatches, wrestler: w, delta: spOf }, c)
    : undefined;
  if (!closeCrowdWeek) for (const wm of weekMatches) {
    const [i, j] = wm.match.wrestlers;
    const heat = frozen.relationships.get(pairKey(i, j))?.heat ?? 1;
    const gi = starPowerGain(wm.outcome.perf?.[i] ?? 0, wm.attendance, wm.wPos, heat);
    const gj = starPowerGain(wm.outcome.perf?.[j] ?? 0, wm.attendance, wm.wPos, heat);
    spOf(i).gain += gi;
    spOf(j).gain += gj;
    const winner = wm.outcome.winnerId;
    if (winner !== null) {
      const loser = winner === i ? j : i;
      // The payoff the crowd wanted, at a premise's blowoff (D178): the winner takes more from it.
      // And a blowoff won with his signature move, by what the town knows of it (D196).
      // A straight-falls sweep takes more (D207).
      const t = winTransfer({ sWinner: frozen.wrestlers[winner]!.starPower, sLoser: frozen.wrestlers[loser]!.starPower, finish: wm.outcome.finish, kind: wm.kind, falls: wm.outcome.falls, blowoff: !!wm.match.blowoff, paidOff: paidOff.has(pairKey(i, j)), moveWin: wm.moveWin }, c);
      spOf(winner).transfer += t + c.WIN_BONUS * (winner === i ? gi : gj);
      spOf(loser).transfer -= t;
    }
  }
  for (const sg of weekSegments) {
    const base = segmentExposure(frozen.wrestlers[sg.wrestlerId]!.grades.persona.value, ann.framing, sg.attendance, sg.wPos);
    if (sg.mult === undefined) { spOf(sg.wrestlerId).exposure += base; continue; }
    // Under the promo rules (D211): a self push pays more, a match push a little; a self push at a feud rival shows him up.
    const e = base * sg.mult;
    spOf(sg.wrestlerId).exposure += e;
    const pw = promoWeek.get(sg.key!)!;
    pw.exposure += e;
    if (sg.rival) {
      spOf(sg.rival).exposure -= PROMO_SHOWUP_SP * e;
      pw.targetLoss -= PROMO_SHOWUP_SP * e;
    }
  }
  // The broadcast (I439): the new star's, or a little for a match's winner.
  const raised = onAirNow?.sizes.power === undefined ? null : onAirNow.offer.reason === 'star' ? onAirNow.names[0]! : onAirNow.night.outcome?.winnerId ?? null;
  if (raised !== null) spOf(raised).tv = onAirNow!.sizes.power!;
  const spSummary: Record<string, { before: number; gain: number; transfer: number; exposure: number; tv?: number; after: number }> = {};
  for (const id of Object.keys(spDelta).sort(byId)) {
    const x = w(id), { tv, ...d } = spDelta[id]!;
    const before = x.starPower;
    const own = Math.max(0, before + d.gain + d.transfer + d.exposure);
    x.starPower = tv === undefined ? own : Math.max(0, own + tv);
    if (tv !== undefined) airDid.power = x.starPower - own;
    spSummary[id] = { before, ...d, ...(tv !== undefined ? { tv: airDid.power! } : {}), after: x.starPower };
  }
  for (const id of [...fired].sort(byId)) w(id).starPower *= FIRING.starPowerMult; // fired after a double-cross (§4.13)
  // What each promo did this week (D211), for the results.
  for (const pw of promoWeek.values()) {
    const { seg } = pw;
    emit('promo_effect', null, seg.targetId ? [seg.wrestlerId, seg.targetId] : [seg.wrestlerId], {
      segmentId: seg.id, cardId: pw.cardId, wrestlerId: seg.wrestlerId, targetId: seg.targetId ?? null, focus: pw.focus, tone: pw.tone,
      at: placeOf(seg)?.when ?? null, anchorId: placeOf(seg)?.matchId ?? null, placed: pw.placed, ran: pw.nights > 0, nights: pw.nights,
      starPower: pw.exposure, targetStarPower: pw.targetLoss, feud: pw.feud, face: pw.face, heel: pw.heel,
      ...(ends && pw.opened ? { opened: pw.opened.stars / pw.opened.nights } : {}),
      ...(ends && pw.closed ? { closed: { lift: ends.closer, towns: pw.closed } } : {}),
    } satisfies PromoEffect);
  }

  // Development (§6.1) and payoffs (§6.2): one dynamic update per grade per wrestler, drivers summed over the week.
  for (const id of roster) {
    const x = w(id);
    const ch = characters[id]!;
    const we = traitValue(ch, 'workEthic'), charisma = traitValue(ch, 'charisma');
    const mine = weekMatches.filter((wm) => wm.match.wrestlers.includes(id));
    const career0 = x.careerMatches - mine.length;
    const opp = (wm: (typeof mine)[number]) => frozen.wrestlers[wm.match.wrestlers[0] === id ? wm.match.wrestlers[1] : wm.match.wrestlers[0]]!.grades;
    const drivers = (g: 'physicality' | 'storytelling' | 'persona') => {
      let sum = 0;
      mine.forEach((wm, k) => {
        const d = devDrivers({ grade: frozen.wrestlers[id]!.grades[g].value, opponents: [opp(wm)[g].value], workEthic: we, careerMatches: career0 + k });
        sum += g === 'persona' && wm.focused ? d * (1 + 0.1 * (ann.starMaking / 100)) : d; // Star Making (§8) [override O49]
      });
      return sum;
    };
    let persona = drivers('persona');
    for (const wm of mine) {
      const ch2 = wm.outcome.choices;
      if (ch2) persona += payoffPersona(ch2[id]!, ch2[wm.match.wrestlers[0] === id ? wm.match.wrestlers[1] : wm.match.wrestlers[0]]!);
    }
    persona += weekSegments.filter((sg) => sg.wrestlerId === id).length * 0.04 * (charisma / 100); // §4.11
    const age = ageAt(ch, cal.week);
    const step = (g: typeof x.grades.physicality, d: number) => ({ ...g, value: dynamicUpdate({ g: g.value, floor: g.floor, ceiling: g.ceiling, drivers: d, sigma: DEV_SIGMA }, c, rng.development) });
    const physAged = agePhysicalityWeek(x.grades.physicality, age, c);
    const physicality = step(physAged, drivers('physicality'));
    const personaG = step(x.grades.persona, persona);
    const storytelling = step(x.grades.storytelling, drivers('storytelling'));
    const align = alignmentDriver(charisma, mine.length);
    // A promo's tone drivers (D211): on his side's grade with his matches'; the other grade moves only when a promo drives it.
    const td = toneWeek.get(id);
    const face = x.alignment === 'face' ? step(x.grades.face, align + (td?.face ?? 0)) : td && td.face !== 0 ? step(x.grades.face, td.face) : x.grades.face;
    const heel = x.alignment === 'heel' ? step(x.grades.heel, align + (td?.heel ?? 0)) : td && td.heel !== 0 ? step(x.grades.heel, td.heel) : x.grades.heel;
    x.grades = { physicality, persona: personaG, storytelling, face, heel };
    // The self-push streak (D211): a week in the main event or semi-main, or a week without one, clears it.
    if (promoOn) {
      if (selfPushed.has(id) && !topped.has(id)) x.selfPromos = ((outside ? x : world.wrestlers[id])?.selfPromos ?? 0) + 1;
      else delete x.selfPromos;
    }
  }
  // Affinity (spec §3.3) and private cooperation memory (spec §3.4), in match order.
  for (const { i, j, ci, cj, offenders } of matchChoices) {
    const k = pairKey(i, j);
    const idx = relIndex.get(k);
    if (idx === undefined) throw new Error(`tick: no relationship for ${k}`);
    const r = rels[idx]!;
    if (!r.coopMemory) throw new Error(`tick: ${k} has no cooperation memory`);
    // Orient the choices to the record's fixed fields: a = lower ID.
    const [ca, cb] = i === r.a ? [ci, cj] : [cj, ci];
    rels[idx] = {
      ...r,
      affinity: { a: clamp(r.affinity.a + affinityMatchDelta(ca, cb), 0, 100), b: clamp(r.affinity.b + affinityMatchDelta(cb, ca), 0, 100) },
      coopMemory: { a: 0.9 * r.coopMemory.a + 0.1 * coopPrivate(cb), b: 0.9 * r.coopMemory.b + 0.1 * coopPrivate(ca) },
    };
    // §4.9 blown finish: the victim's Affinity toward each offender −20 (both ways if both competed);
    // the booker's and owner's Affinity toward each offender −25.
    for (const o of offenders) {
      shiftAffinity(o === i ? j : i, o, -20);
      shiftAffinity(promo0.staff.booker.id, o, -25);
      shiftAffinity(promo0.staff.owner.id, o, -25);
    }
  }
  // §4.5 each sold phase: +0.2 to the promoter's Affinity toward the announcer.
  if (weekSells > 0) shiftAffinity(promo0.staff.owner.id, promo0.staff.announcer.id, 0.2 * weekSells);
  // Do Business (§6.3), per match in match order: the public-record update, then that match's blown-finish shock (§4.9).
  for (const wm of weekMatches) {
    for (const id of wm.match.wrestlers) {
      const x = w(id);
      const mineChoices = wm.outcome.choices?.[id];
      let db = mineChoices ? doBusinessStep(x.doBusiness, mineChoices, wm.attendance, c) : x.doBusiness;
      if (wm.outcome.offenders?.includes(id)) db -= 35;
      x.doBusiness = clamp(db, 0, 100);
    }
  }
  // Then the week's other Do Business events (§6.3): doing business after a called bluff, suspension, firing.
  for (const [id, d] of [...dbEvents.entries()].sort(([a], [b]) => byId(a, b))) w(id).doBusiness = clamp(w(id).doBusiness + d, 0, 100);
  // A fired wrestler takes both the Star Power and Do Business penalties to the next office.
  if (outside) for (const id of fired) sendAway(id, 'released');
  // Estimates (§1.6): every observer saw this week's matches.
  book.observe(appearances);
  // Whoever talked on the broadcast (I439) was heard as well as he is over two matches.
  if (onAirNow && onAirNow.option.form !== 'brawl') book.observe(Object.fromEntries(onAirNow.voices.map((v) => [v.wrestlerId, 2])));
  // Forget estimates of anyone who left the territory this week (retired, departed, released, unsigned) [override O75].
  // The living office keeps a former employee's full history, even after retirement.
  book.forget(outside ? unsignedExits : gone);
  // Buzz, then popularity, each town once (spec §5.4, §5.8; brief §3a). A town without a show only decays.
  const airPopularity = onAirNow ? airTowns(onAirNow, tv0!.station.reach) : new Map<string, number>();
  const townSummaries: TownWeekSummary[] = [];
  const towns: Town[] = world.towns.map((t) => {
    const show = townShows.get(t.id);
    const tw: TownShowWeek | null = show ?? null;
    // A build week's event promotion adds buzz in the tentpole town (Town A), worth what the town believes [override O103].
    const promoBuzz = eventBudget && isBuildWeek(cal, c) && t.id === world.towns[0]!.id ? buildBuzz(promotionPlan(eventBudget.promotion / 100, c).weekly, t.reputation, c) : 0;
    const buzz = nextBuzz({ buzz: t.buzz, show: tw, credibility: promo0.staff.announcer.grades.credibility, damageControl: promo0.staff.announcer.grades.damageControl, promotionBuzz: promoBuzz + (visitBuzz.get(t.id) ?? 0), ...(world.style && t.smart !== undefined ? { smart: t.smart } : {}) }, c);
    const seen = t.taste ? townTastes.get(t.id) : undefined, score = seen && seen.bouts.length > 0 ? tasteScore(seen.bouts, seen.promos, c) : undefined;
    const taste = t.taste && seen && score ? { show: seen.show, score, love: tasteShare(t.taste.love, score, seen.show), hate: tasteShare(t.taste.hate, score, seen.show), points: tastePoints(t.taste, score, seen.show) } : undefined;
    const events = (townEvents.get(t.id) ?? 0) + (taste?.points ?? 0), z = rng.town.normal(), byAir = airPopularity.get(t.id);
    const popularity = nextPopularity(t.popularity, buzz, events + (byAir ?? 0), z, c); // events: make it right +5, declined −8 (§4.13)
    if (byAir !== undefined) {
      const moved = popularity - nextPopularity(t.popularity, buzz, events, z, c);
      if (t.id === onAirNow!.offer.townId) airDid.popularity = moved;
      else airCooled.push({ townId: t.id, popularity: moved });
    }
    const reputation = nextReputation(t.reputation, townPromises.get(t.id) ?? [], c);
    townSummaries.push({ townId: t.id, buzzBefore: t.buzz, buzzAfter: buzz, popularityBefore: t.popularity, popularityAfter: popularity, reputationBefore: t.reputation, reputationAfter: reputation, promises: (townPromises.get(t.id) ?? []).map((p) => ({ kind: p.kind, spend: p.spend, advertisedAppeal: p.advertisedAppeal, delivered: p.delivered, gap: promiseGap(p, c), cancelled: p.cancelled ?? false })), ...(taste ? { taste } : {}) });
    if (!ends) return Object.freeze({ ...t, buzz, popularity, reputation });
    // The promo ends (D218): a closing lift still waiting for the town's next show.
    const { closerLift: _spent, ...t0 } = t;
    const waiting = closerLifts.get(t.id);
    return Object.freeze({ ...t0, buzz, popularity, reputation, ...(waiting !== undefined ? { closerLift: waiting } : {}) });
  });
  // Organization Prestige (§6.7) from the week's crowds, stars and the towns' updated buzz.
  const allStars = [...townShows.values()].flatMap((t) => t.stars);
  const prestige = prestigeWeek(
    promo0.prestige,
    nights.reduce((a, n) => a + n.attendance, 0),
    allStars.length ? allStars.reduce((a, b) => a + b, 0) / allStars.length : 0,
    towns.reduce((a, t) => a + t.buzz, 0) / Math.max(1, towns.length),
  );
  if (payroll) {
    // His deal's guarantee in place of the retainer (D156), on the same terms: not while suspended or away.
    for (const id of roster) if (!sidelined(w(id).status) && w(id).deal) post('guarantee', cents(-w(id).deal!.guarantee), null, null, id);
  } else {
    const retainerC = retainer(promo0.staff.owner.grades.negotiation, c);
    for (const id of roster) if (!sidelined(w(id).status) && !w(id).attraction?.deal) post('retainer', cents(-retainerC), null, null, id);
  }
  const staff = staffSalaries(c);
  post('staff_booker', cents(-staff.booker), null, null, promo0.staff.booker.id);
  post('staff_announcer', cents(-staff.announcer), null, null, promo0.staff.announcer.id);
  post('promotion', cents(-promotionSpend(promo0.dials.promotion, c)), null, null);
  post('overhead', cents(-overhead(promo0.staff.owner.grades.financialMgmt, c)), null, null);
  for (const p of refusalPayoffs) post('refusal_payoff', cents(-p.cost), null, null, p.id);
  for (const m of makeItRightCosts) post('make_it_right', cents(-m.cost), null, m.townId);
  // Television (D166): the episode as it aired, its money, recognition, and the station's review and renewal.
  let tvNext: Television | undefined = tv0;
  if (tv0) {
    let episode: Episode | null = null;
    if (broadcast || onAirNow) {
      const at = tapedAt ?? (() => { const n = weekNights(cal).find((x) => x.card === 'loop')!; return { day: n.day, townId: world.towns[n.townIndex]!.id }; })();
      const aired = { week: cal.week, day: at.day, townId: at.townId, frozen, tv: tv0, taped };
      episode = broadcast ? makeEpisode({ ...aired, pickedBy: broadcast.pickedBy, pick: broadcast.pick, tapedSecond })
        : offerEpisode({ ...aired, pickedBy: airing!.pickedBy, matchId: airing!.option.matchId, offer: airRecord(onAirNow!, { week: cal.week, reach: tv0.station.reach, did: airDid, cooled: airCooled, ...(airing!.moment ? { moment: airing!.moment } : {}), ...(airTickets ? { tickets: { count: airTickets.count, cents: cents(airTickets.cents) } } : {}) }) });
      post('tv_production', cents(-tv0.production), null, null);
      const rights = tv0.status === 'renewed' ? tv0.fee : tv0.pilotFee;
      if (rights > 0) post('tv_rights', cents(rights), null, null);
      const faces = [...new Set(castOf(episode))];
      emit('tv_episode', null, faces, { station: tv0.station.name, day: episode.day, townId: episode.townId, pickedBy: episode.pickedBy, bout: episode.bout, ...(episode.second !== undefined ? { second: episode.second } : {}), interview: episode.interview, ...(episode.offer ? { offer: episode.offer } : {}), audience: episode.audience, production: tv0.production, rights: tv0.status === 'renewed' ? tv0.fee : tv0.pilotFee });
    }
    // Earlier broadcasts whose Saturday has come (I439): each row gets the tickets it sold or cost there, or a promise nobody kept.
    const broken = new Set(waited.filter((x) => x.kind === 'sold' && x.week === cal.week && !saturdayTickets.has(x.from)).map((x) => x.from));
    const settled = tv0.episodes.map((e) => {
      const sum = saturdayTickets.get(e.week);
      return e.offer && (sum || broken.has(e.week)) ? { ...e, offer: saturdayRow(e.offer, sum ? { count: sum.count, cents: cents(sum.cents), ...(sum.dearer ? { dearer: sum.dearer } : {}) } : 'lost') } : e;
    });
    const episodes = episode ? [...settled, episode] : settled;
    // A big Saturday spends or loses all that was waiting for it; what's left runs on, with or without a deal.
    const bigSaturday = weekNights(cal).some((n) => n.card === 'big');
    const left = onAirNow && airWaiting(onAirNow, { week: cal.week, reach: tv0.station.reach, ...(saturdays ? { saturdays } : {}), towns: world.towns });
    const waiting = [...waited.filter((x) => x.week > cal.week && !bigSaturday), ...(left && (left.kind === 'sold' || !bigSaturday) ? [left] : [])];
    let status = tv0.status;
    let until = tv0.until;
    const reviews: StationReview[] = [...tv0.reviews];
    const judge = (kind: StationReview['kind']) => {
      const r = stationVerdict({ ...tv0, episodes }, cal.week, kind);
      reviews.push(r);
      return r;
    };
    if (cal.week === tv0.review && tv0.status === 'pilot' && tvAnswer !== 'off') {
      const r = judge('review');
      emit('tv_review', null, [promo0.staff.owner.id], { station: tv0.station.name, ...r });
    }
    if (cal.week === tv0.decide && tv0.status === 'pilot' && tvAnswer !== 'off') {
      const r = judge('renewal');
      status = r.ok ? 'renewed' : 'passed';
      emit('tv_renewal', null, [promo0.staff.owner.id], { station: tv0.station.name, ...r, renewed: r.ok, until: r.ok ? tv0.until : null, fee: r.ok ? tv0.fee : 0 });
    }
    // The sandbox's offer (D174): answered at the Office in its letter's week; no answer is a no.
    if (tv0.status === 'offered' && cal.week === tv0.offered) {
      status = tvAnswer === 'accept' ? 'pilot' : 'declined';
      emit('tv_answer', null, [promo0.staff.owner.id], { station: tv0.station.name, accepted: status === 'pilot', answered: tvAnswer === 'accept' || tvAnswer === 'decline', from: tv0.from });
    }
    // Rolling seasons (D174): at a renewed season's last week the station judges that season and renews or passes.
    if (tv0.rolling && tv0.status === 'renewed' && cal.week === tv0.until && tvAnswer !== 'off') {
      const r = judge('renewal');
      status = r.ok ? 'renewed' : 'passed';
      if (r.ok) until = tv0.until + SEASON_WEEKS;
      emit('tv_renewal', null, [promo0.staff.owner.id], { station: tv0.station.name, ...r, renewed: r.ok, until: r.ok ? until : null, fee: r.ok ? tv0.fee : 0 });
    }
    // Taken off the air (D174): this week's episode was the last; the station won't come back for a year.
    if (tvAnswer === 'off') {
      status = 'cancelled';
      emit('tv_cancelled', null, [promo0.staff.owner.id], { station: tv0.station.name, episodes: episodes.filter((e) => e.week >= tv0.from).length });
    }
    const started = cal.week >= tv0.from;
    // Under the Presence rules (D178 slice 2) each town's exposure moves with the week: up on the air, down off it.
    const presence = tv0.presence && started ? { presence: { ...tv0.presence, exposure: nextExposure(tv0, episode !== null) } } : {};
    const { waiting: _waited, ...tvRest } = tv0;
    tvNext = deepFreeze({ ...tvRest, ...(waiting.length ? { waiting } : {}), status, until, episodes, reviews, recognition: started ? nextRecognition(tv0, episode) : tv0.recognition, ...presence });
  }
  // The Television Bids at the week's end (D197): the counter answered by the record; a network taken replaces the local
  // deal after this week's episode; the deadline passing without an answer stays local.
  if (bids) {
    const ct = bids.counter;
    if (ct && ct.week === cal.week && ct.agreed === undefined) {
      const score = counterScore(tvNext, bids.letters, cal.week), agreed = score >= ct.bar;
      bids = Object.freeze({ ...bids, counter: Object.freeze({ ...ct, score, agreed }) });
      emit('tv_bid_answer', null, [ownerId], { offer: ct.offer, term: ct.term, score, bar: ct.bar, agreed });
    }
    const ch = bids.chosen;
    if (ch && ch.week === cal.week && ch.offer !== 'local') {
      const left = tvNext;
      tvNext = deepFreeze(networkDeal(offerTerms(bids, ch.offer), cal.week, left, !!world.presence));
      bids = Object.freeze({ ...bids, ...(left ? { left } : {}) });
    }
    if (!bids.chosen && cal.week >= bids.deadline) {
      bids = Object.freeze({ ...bids, chosen: Object.freeze({ offer: 'local' as const, week: cal.week, answered: false }) });
      emit('tv_bid_choice', null, [ownerId], { offer: 'local', answered: false });
    }
  }
  emit('week_settled', null, [], { openingCash, closingCash: cash });

  const folded = cash < 0;
  const drift: Record<string, number> = {};
  if (folded) {
    emit('fold', null, [promo0.staff.owner.id], {
      cash,
      settlement: { week: cal.week, openingCash, closingCash: cash, roster: [...roster], entries: ledger.length },
    });
    // Open cases end with the promotion: closed, not answered [override O97].
    for (const p of [...carried, ...newIncidents]) emit('case_closed', null, [...p.offenders], { incident: p.incident, matchId: p.matchId, offenders: p.offenders, reason: 'fold' });
  } else {
    for (const id of roster) {
      const x = w(id);
      const matches = weekMatches.filter((wm) => wm.match.wrestlers.includes(id)).map((wm) => {
        const other = wm.match.wrestlers[0] === id ? wm.match.wrestlers[1] : wm.match.wrestlers[0];
        const oc = wm.outcome.choices?.[other];
        return { minutes: wm.outcome.minutes, opponentCompetedPhases: oc ? oc.filter((ok) => !ok).length : 0 };
      });
      const d = assertFinite(hooks.weeklyLongevityDrift({ constants: c, wrestler: { ...x }, ageYears: ageAt(characters[id]!, cal.week), matches, nightsWorked: appearances[id] ?? 0, rng: rng.longevity }), 'longevity drift');
      const before = x.longevity;
      x.longevity = clamp(before + d, 0, 100);
      drift[id] = x.longevity - before;
      if (x.longevity < RETIREMENT_THRESHOLD) x.pendingRetirement = true;
    }
    // Affinity drift and reversion (spec §3.3), both directions, current employees only.
    for (const idx of active) {
      const r = rels[idx]!;
      const aa = affinityDrift(r.affinity.a, rng.relationship.normal());
      const ab = affinityDrift(r.affinity.b, rng.relationship.normal());
      rels[idx] = { ...r, affinity: { a: aa, b: ab }, storyAngleWeeksLeft: Math.max(0, r.storyAngleWeeksLeft - 1) };
    }
    // Story angles from this week's double-crosses run the next STORY_ANGLE_WEEKS weeks (§4.13).
    for (const key of pendingAngles) {
      const idx = relIndex.get(key);
      if (idx !== undefined) rels[idx] = { ...rels[idx]!, storyAngleWeeksLeft: c.STORY_ANGLE_WEEKS };
    }
    // Precedent decays 50% a year (§4.12), personal and roster-wide.
    for (const id of roster) w(id).refusalPrecedent *= PRECEDENT_WEEKLY_DECAY;
    rosterPrecedent *= PRECEDENT_WEEKLY_DECAY;
    // Promoter Loyalty (§6.6): pay rank this week (payoffs + retainer), card position, being left off the card.
    const pay: Record<string, number> = {};
    for (const e of ledger) if (e.party && (e.account === 'payoff' || e.account === 'retainer' || e.account === 'guarantee' || e.account === 'attraction_fee')) pay[e.party] = (pay[e.party] ?? 0) - e.amount;
    const payRank = rankPercentile(roster.map((id) => ({ id, v: pay[id] ?? 0 })));
    // Underpay (D157), under personal deals: how far his guarantee is under his worth this week; past the grace period
    // it pulls his Promoter Loyalty in place of the pay-rank term, and the pay-caused share of the loss is kept (fading
    // with §6.6's reversion) so a departure can be told apart as a jump for money.
    const pull: Record<string, number> = {};
    if (payroll) for (const id of roster) {
      const x = w(id);
      if (!x.deal) continue;
      const ask = worthOf(world.identity.seed, x, characters[id]!, market, payroll);
      const u = shortfall(judgedWorth(ask.guarantee, x.deal), x.deal.guarantee);
      const weeksShort = isShort(u, payroll) ? (x.weeksShort ?? 0) + 1 : 0;
      if (weeksShort) x.weeksShort = weeksShort; else delete x.weeksShort;
      pull[id] = underpayPull(u, weeksShort, payroll);
      if (talks) {
        // He counts what he goes without, in the weeks the money was there for it (D257). Told no, he stops souring over it until he's ready to ask again.
        const gone = judgedWorth(ask.guarantee, x.deal) - x.deal.guarantee;
        if (pull[id] && gone > 0 && x.deal.endsWeek > cal.week + RAISE_CLEAR_WEEKS && canCarry(world.history, gone, payroll)) x.owed = (x.owed ?? 0) + gone;
        if (!quietOver(x.saidNo, cal.week, talks)) pull[id] = 0;
      }
      const kept = (x.payPull ?? 0) * (1 - payroll.UNDERPAY_FADE) + pull[id]!;
      if (kept > 1e-6) x.payPull = kept; else delete x.payPull;
    }
    for (const id of roster) {
      const x = w(id);
      const mine = weekMatches.filter((wm) => wm.match.wrestlers.includes(id));
      x.promoterLoyalty = promoterLoyaltyWeek({
        promoterLoyalty: x.promoterLoyalty,
        loyalty: traitValue(characters[id]!, 'loyalty'),
        payRank: payRank[id]!,
        cardPosition: mine.length ? mine.reduce((a, wm) => a + wm.position, 0) / mine.length : null,
        unbooked: !bookedThisWeek.has(id) && !sidelined(x.status),
        ownerLockerRoomLeadership: promo0.staff.owner.grades.lockerRoomLeadership,
        ...(payroll ? { payPull: pull[id] ?? 0 } : {}),
      }, rng.development.normal());
    }
    // Off-map departures (§9): the unbooked streak, then one `talent` float per roster wrestler [overrides O71, O73].
    for (const id of roster) {
      const x = w(id);
      if (!sidelined(x.status)) x.weeksUnbooked = bookedThisWeek.has(id) ? 0 : x.weeksUnbooked + 1;
      if (x.pendingRetirement) continue; // a retiring wrestler takes no departure draw [override O71] (Codex review #7)
      if (x.status === 'away') continue; // working another territory, he comes back when his time is up (D150)
      const u = rng.talent.nextFloat();
      // A Special Attraction leaves when his tour is over (D164 step 5): his float is drawn all the same.
      if (x.attraction) continue;
      // In an economy-1 world the bottom-quartile flag is gone (D157): pay works through his loyalty alone.
      const longUnbooked = x.weeksUnbooked >= 3;
      const p = departureProbability({ promoterLoyalty: x.promoterLoyalty, bottomQuartilePay: !payroll && payRank[id]! <= 0.25, longUnbooked }, c);
      if (u < p) {
        x.pendingDeparture = true;
        // A jump for money only when he'd have stayed without what underpay took from his loyalty.
        if (payroll && x.payPull && !x.leaving && x.deal) {
          const without = departureProbability({ promoterLoyalty: Math.min(100, x.promoterLoyalty + x.payPull), bottomQuartilePay: false, longUnbooked }, c);
          if (jumpedForMoney(u, p, without)) {
            x.leaving = 'jumped';
            const office = jumpOffice(contacts, world.identity.seed, id, x.deal.key);
            if (office) x.jumpedTo = office.id;
          }
        }
      }
    }
    // A Special Attraction (D164 step 5): a week he worked in his window spends a date; when the window ends or his
    // dates are spent, his tour is over and he leaves at the week's end.
    for (const id of roster) {
      const x = w(id);
      if (!x.attraction || x.status === 'retired' || x.status === 'departed') continue;
      if ((appearances[id] ?? 0) > 0 && attractionOpen(x.attraction, cal.week)) x.attraction = attractionWorked(x.attraction, cal.week);
      if (attractionDone(x.attraction, cal.week) && !x.pendingDeparture && !x.pendingRetirement) { x.pendingDeparture = true; x.leaving = 'tour_ended'; }
    }
    // Star Power decay (§6.5) and the rolling count of nights worked.
    for (const id of roster) {
      const x = w(id);
      x.starPower = Math.max(0, x.starPower * (1 - (closeCrowdWeek ? c.WALK_DECAY : 0.005)));
      x.recentNights = [...x.recentNights.slice(-3), appearances[id] ?? 0];
    }
    // A week on the local list is a week off, even when last month's work was elsewhere.
    if (outside) for (const e of talentPool) {
      const x = w(e.id);
      if (x.recentNights.some(n => n > 0)) x.recentNights = [...x.recentNights.slice(-3), 0];
    }
    // (Precedent decay: step 9. Week-52 scoring: step 11.)
  }

  // ---- ledger check: opening + Σ entries = closing, to the cent -------------
  const sum = ledger.reduce((a, e) => a + e.amount, 0);
  if (openingCash + sum !== cash) throw new Error(`tick: ledger out of balance by ${openingCash + sum - cash}¢`);

  const { allowance: _spent, title: _title, saturdayPrice: _saturday, saturdayBy: _by, saturdayHouses: _houses, ...promoRest } = promo0;
  // The allowance carries into next week only while its weeks last (D135); outside the sandbox there is none.
  const allowanceNext = openAllowance(allowance, cal.week + 1);
  // What the office added for a Saturday sold on the air (I439) was for that night only.
  const saturdayAfter = !soldBump ? saturdayPrice : ((usual) => (usual === ticketPrice ? undefined : usual))(cents((saturdayPrice ?? ticketPrice) - soldBump));
  const promotion: Promotion = { ...promoRest, roster: Object.freeze(roster), cash: cents(cash), prestige, ticketPrice, ...(saturdayAfter !== undefined ? { saturdayPrice: saturdayAfter } : {}), ...(saturdayBy ? { saturdayBy } : {}), rosterPrecedent, eventBudget, lastTentpole, ...(allowanceNext ? { allowance: allowanceNext } : {}), ...(title ? { title } : {}), ...(stipLastRun ? { stipLastRun } : {}) };
  // The week's books for the owner's trailing data (§7.1): its shows, outflow, net and each wrestler's pay.
  const weekPay: Record<string, Cents> = {};
  for (const e of ledger) if (e.party && (e.account === 'payoff' || e.account === 'retainer' || e.account === 'guarantee' || e.account === 'attraction_fee')) weekPay[e.party] = cents((weekPay[e.party] ?? 0) - e.amount);
  const weekRecord: WeekRecord = Object.freeze({
    week: cal.week, shows: Object.freeze(showRecords),
    outflow: cents(-ledger.reduce((a, e) => a + Math.min(0, e.amount), 0)), net: cents(cash - openingCash), pay: Object.freeze(weekPay),
    // The event budget's movements, gross (Codex, I138): a refund is neither negative spending nor recurring income.
    oneTime: cents(-ledger.filter((e) => e.account === 'event_budget').reduce((a, e) => a + Math.min(0, e.amount), 0)),
    ...((x) => (x > 0 ? { oneTimeIn: cents(x) } : {}))(ledger.filter((e) => e.account === 'event_budget').reduce((a, e) => a + Math.max(0, e.amount), 0)),
    // Under personal deals (D156), the guarantees inside `pay`, so the office's payroll receipt splits it exactly.
    ...(payroll ? { guarantees: cents(-ledger.filter((e) => e.account === 'guarantee').reduce((a, e) => a + e.amount, 0)) } : {}),
  });
  // The office's Saturday record (the 0.54.0 review), under the admission rules only: each town's last two Saturdays.
  const saturdayHouses = world.admission ? nextSaturdayHouses(promo0.saturdayHouses ?? seedSaturdayHouses(world.history), weekRecord.shows, soldBump) : undefined;
  // Year-to-date scoring metrics (spec §10); at week 52 (or a fold) they become the year's record.
  const ytd0: YearToDate = world.yearToDate ?? { openingCash: promo0.cash, weeks: 0, announcer: 0, wrestlers: {}, rosterWeeks: {} };
  const ytdWrestlers: Record<string, number> = { ...ytd0.wrestlers };
  let ytdAnnouncer = ytd0.announcer;
  for (const wm of weekMatches) {
    const k = wm.attendance / 1000;
    if (wm.outcome.starsRaw !== null) ytdAnnouncer += wm.outcome.starsRaw * k;
    for (const id of wm.match.wrestlers) {
      const perf = wm.outcome.perf?.[id];
      if (perf !== undefined) ytdWrestlers[id] = (ytdWrestlers[id] ?? 0) + perf * k;
    }
  }
  const rosterWeeks: Record<string, number> = { ...ytd0.rosterWeeks };
  for (const id of roster) rosterWeeks[id] = (rosterWeeks[id] ?? 0) + 1;
  const weeksThisYear = ytd0.weeks + 1;
  let yearRecord: YearRecord | null = null;
  let yearToDate: YearToDate | null = Object.freeze({ openingCash: ytd0.openingCash, weeks: weeksThisYear, announcer: ytdAnnouncer, wrestlers: Object.freeze(ytdWrestlers), rosterWeeks: Object.freeze(rosterWeeks) });
  if (cal.weekOfYear === 52 || folded) {
    yearRecord = Object.freeze({
      year: cal.year, weeks: weeksThisYear, folded, profit: cents(cash - ytd0.openingCash), prestige, announcer: ytdAnnouncer,
      wrestlers: Object.freeze(ytdWrestlers),
      fullYear: Object.freeze(Object.keys(rosterWeeks).filter((id) => rosterWeeks[id] === weeksThisYear && roster.includes(id)).sort(byId)),
    });
    yearToDate = folded ? null : Object.freeze({ openingCash: cents(cash), weeks: 0, announcer: 0, wrestlers: Object.freeze({}), rosterWeeks: Object.freeze({}) });
  }
  const years = yearRecord ? Object.freeze([...world.years, yearRecord]) : world.years;
  if (yearRecord) {
    const board = scoreboard({ years, promotion }, c);
    const staffScore = (role: string) => board.find((b) => b.role === role)?.score ?? null;
    emit('year_end', null, [], {
      year: yearRecord.year, weeks: yearRecord.weeks, folded, profit: yearRecord.profit, prestige: yearRecord.prestige, announcer: yearRecord.announcer,
      fullYearWrestlers: yearRecord.fullYear.length,
      scores: { owner: staffScore('owner'), booker: staffScore('booker'), announcer: staffScore('announcer') },
    });
  }

  // Relationships involving anyone who left the territory this week move to the archive: nobody uses them again,
  // and the live list is indexed every week [override O75].
  const liveRels: Relationship[] = [];
  const archivedRels: Relationship[] = [];
  for (const r of rels) (gone.has(r.a) || gone.has(r.b) ? archivedRels : liveRels).push(freezeRelationship(r));

  // What the week disclosed, and what reached the owner's inbox [overrides O88, O91].
  const facts = discloseFacts(events);
  const newItems = routeFacts(facts, ownerRoute(new Set(newIncidents.map((p) => p.incident))))
    .filter((it) => !world.inbox.some((x) => x.id === it.id));
  const pendingNext: PendingRecovery[] = folded ? [] : [...carried, ...newIncidents];
  // A new star's jump on the air is the broadcast's to tell, not a match's (I439).
  const reactions = closeCrowdWeek?.(onAirNow?.offer.reason === 'star' && raised !== null ? new Set([raised]) : undefined);
  const frozenWrestlers: Record<string, WrestlerState> = { ...world.wrestlers };
  for (const id of unlisted) delete frozenWrestlers[id];
  for (const pp of pastProspects) delete frozenWrestlers[pp.wrestler.id];
  for (const id of Object.keys(wrestlers)) frozenWrestlers[id] = Object.freeze({ ...wrestlers[id]! });
  // The sandbox's station (D174): a no, a pass or a show taken off the air puts its next offer a year off; otherwise it
  // writes when the home town has drawn and the cash can carry a season, the letter arriving for next week's Office.
  let station = world.tvMarket;
  if (station && !folded) {
    const ended = tvNext && tvNext.status !== tv0?.status && (tvNext.status === 'declined' || tvNext.status === 'passed' || tvNext.status === 'cancelled');
    if (ended) station = Object.freeze({ ...station, next: cal.week + OFFER.retryWeeks });
    if (offerDue(station, tvNext, cal.week + 1, [...world.history.slice(-(HISTORY_WEEKS - 1)), weekRecord], cash)) {
      const offer = offerFor(station, cal.week + 1, tvNext, !!world.presence);
      tvNext = deepFreeze(offer);
      emit('tv_offer', null, [promo0.staff.owner.id], { station: offer.station.name, callSign: offer.station.callSign, reach: offer.station.reach, offered: offer.offered, from: offer.from, review: offer.review, decide: offer.decide, until: offer.until, production: offer.production, pilotFee: offer.pilotFee, fee: offer.fee });
    }
  }
  const next: World = Object.freeze({
    ...world,
    ...(saturdays !== world.saturdays ? { saturdays } : {}),
    week: cal.week,
    rng: snapshotStreams(rng),
    status: folded ? 'folded' : 'running',
    nextEventSeq: eventSeq,
    nextLedgerSeq: ledgerSeq,
    wrestlers: Object.freeze(frozenWrestlers),
    relationships: Object.freeze(liveRels),
    ...(outside ? { outside: deepFreeze(outside) } : {}),
    pastRelationships: archivedRels.length ? Object.freeze([...pastRelationships, ...archivedRels]) : pastRelationships,
    estimates: book.snapshot(),
    promotion: Object.freeze(saturdayHouses ? { ...promotion, saturdayHouses } : promotion),
    towns: Object.freeze(towns),
    talentPool: Object.freeze(talentPool.map((e) => Object.freeze(e))),
    characters: charactersCopied ? Object.freeze(characters) : world.characters,
    pastProspects: pastProspects.length ? Object.freeze([...world.pastProspects, ...pastProspects]) : world.pastProspects,
    nextCharacterSeq,
    history: Object.freeze([...world.history.slice(-(HISTORY_WEEKS - 1)), weekRecord]),
    years,
    yearToDate,
    contacts: contacts === world.contacts ? world.contacts : deepFreeze(contacts),
    inbox: Object.freeze([...world.inbox.filter((it) => it.deliveredWeek > cal.week - INBOX_WEEKS || pendingNext.some((p) => p.incident === it.incident)), ...newItems].sort(byDelivery)),
    pendingRecoveries: Object.freeze(pendingNext.map((p) => Object.freeze(p))),
    ...(tvNext ? { tv: tvNext } : {}),
    ...(station ? { tvMarket: station } : {}),
    ...(bids ? { bids } : {}),
  });
  if (home) homesByWorld.set(next, home);
  const longevity: Record<string, { injury: number; drift: number }> = {};
  for (const id of [...new Set([...promo0.roster, ...Object.keys(injuryLoss)])].sort(byId)) longevity[id] = { injury: injuryLoss[id] ?? 0, drift: drift[id] ?? 0 };

  return {
    world: next, causes,
    ...(marketExits ? { marketExits } : {}),
    events,
    facts,
    ledger,
    summary: { calendar: cal, cards, yearEnd: yearRecord, nights, appearances, longevity, openingCash, closingCash: cents(cash), folded, towns: townSummaries, starPower: spSummary, ...(reactions ? { reactions } : {}), prestigeBefore: promo0.prestige, prestigeAfter: prestige },
  };

  // ---- substitution: the legal-card fallback for tonight (O4) ----------------
  function effectiveCard(locked: Card, night: NightPlan): Array<{ match: MatchBooking; index: number }> {
    const indexOf = new Map(locked.matches.map((m, k) => [m.id, k] as const));
    const live = locked.matches.filter((m) => !dropped.has(m.id));
    const tonight = new Set<string>();
    for (const m of live) for (const id of m.wrestlers) if (available(id)) tonight.add(id);
    const out: Array<{ match: MatchBooking; index: number }> = [];
    for (const m of live) {
      const ws: [string, string] = [m.wrestlers[0], m.wrestlers[1]];
      let winner = m.plannedWinner;
      let ok = true;
      // Substitutions stay provisional until both slots are filled: a match that can't be filled must not use up a
      // spare another match could have had (Codex review #2).
      const pending: Array<{ orig: string; sub: string; continuing: boolean }> = [];
      const taken = new Set<string>();
      for (const k of [0, 1] as const) {
        const orig = m.wrestlers[k];
        if (available(orig)) continue;
        // A substitute comes from the original wrestler's division, new or carried from an earlier night (D144).
        const division = divisionOf(characters[orig]);
        const fits = (id: string) => divisionOf(characters[id]) === division;
        const kept = subs.get(m.id)?.get(orig);
        let sub: string | null = kept !== undefined && canSub(kept) && !tonight.has(kept) && !taken.has(kept) && fits(kept) ? kept : null;
        const continuing = sub !== null;
        if (sub === null) {
          const other = ws[1 - k]!;
          const opponentAlignment = available(other) || tonight.has(other) || taken.has(other) ? w(other).alignment : null;
          const candidates: SubCandidate[] = roster.filter((id) => canSub(id) && !tonight.has(id) && !taken.has(id) && fits(id)).map((id) => ({ id, alignment: w(id).alignment }));
          const tiers = substitutionTiers(opponentAlignment, candidates);
          for (const tier of ['opposite', 'any'] as const) {
            const offer = tiers[tier];
            if (offer.length === 0) continue;
            const pick = hooks.chooseSubstitute({ constants: c, match: m, outId: orig, tier, candidates: offer, view, rng: rng.ai });
            if (pick !== null) {
              if (!offer.some((s) => s.id === pick)) throw new Error(`tick: substitute ${pick} was not offered`);
              sub = pick;
              break;
            }
          }
        }
        if (sub === null) {
          ok = false;
          break;
        }
        taken.add(sub);
        ws[k] = sub;
        if (winner === orig) winner = sub;
        pending.push({ orig, sub, continuing });
      }
      if (!ok) {
        dropped.add(m.id);
        // Its wrestlers who are still fit are free tonight: they can cover another match.
        for (const id of m.wrestlers) tonight.delete(id);
        emit('match_dropped', night.day, m.wrestlers, { matchId: m.id, cardId: locked.id, reason: 'no legal substitute' });
        continue;
      }
      for (const p of pending) {
        if (!subs.has(m.id)) subs.set(m.id, new Map());
        subs.get(m.id)!.set(p.orig, p.sub);
        tonight.add(p.sub);
        const sameAlignment = w(ws[0]).alignment === w(ws[1]).alignment;
        emit('substitution', night.day, [p.orig, p.sub], { matchId: m.id, out: p.orig, in: p.sub, continuing: p.continuing, sameAlignment });
      }
      // A substitute can't inherit the feud's payoff: with someone swapped in, the blowoff is called off (D114), and so is
      // the stipulation (D150).
      out.push({ match: ws[0] === m.wrestlers[0] && ws[1] === m.wrestlers[1] ? m : withoutStip(withoutBlowoff({ ...m, wrestlers: ws, plannedWinner: winner })), index: indexOf.get(m.id)! });
    }
    return out;
  }
}

/** Out of the ring for a while but still under contract: suspended (§4.13) or away (D150). No retainer, no unbooked streak. */
const sidelined = (s: WrestlerStatus): boolean => s === 'suspended' || s === 'away';

function withoutBlowoff(m: MatchBooking): MatchBooking {
  const { blowoff: _b, ...rest } = m;
  return rest;
}


/** A problem with the cards the booker proposed or the owner approved: the player's to fix (D114). */
const cardRejected = (message: string) => new DecisionRejected('cards', 'cards', message);

function validateCards(loop: Card, big: Card | undefined, cal: CalendarWeek, roster: readonly string[], wrestlers: Record<string, MutableWrestler>, c: Constants, shortage: { readonly loop: boolean; readonly big: boolean }, programOf: (a: string, b: string) => Relationship['program'], title: Promotion['title'], eligible: (id: string) => boolean, division: (id: string) => Division | undefined, finishes: World['finishes'], promos: boolean, repeatRules?: World['repeatRules']): void {
  // Shape first, then the booking rules (I114).
  for (const [label, cd] of [['loop', loop], ['big', big]] as const) {
    if (label === 'big' && cd === undefined) continue;
    const shape = cardShapeProblems(cd);
    if (shape.length) throw cardRejected(`tick: the ${label} card is malformed: ${shape.join('; ')}`);
  }
  if (loop.kind !== 'loop') throw cardRejected(`tick: loop card has kind ${loop.kind}`);
  if (cal.isBigShowWeek && !big) throw cardRejected(`tick: week ${cal.week} is a big-show week but no big card was booked`);
  if (!cal.isBigShowWeek && big) throw cardRejected(`tick: week ${cal.week} has no big show, but a big card was booked`);
  if (big && big.kind !== (cal.isTentpole ? 'tentpole' : 'big')) throw cardRejected(`tick: big card kind ${big.kind} doesn't match the calendar`);
  const ids = new Set<string>();
  for (const card of [loop, big].filter((x): x is Card => x !== undefined)) {
    const check = checkCard(card.matches, c);
    if (check.problems.length) throw cardRejected(`tick: illegal card ${card.id}: ${check.problems.join('; ')}`);
    // Bouts and targeted promos stay within a division (D144).
    const crossed = divisionProblems(card, division);
    if (crossed.length) throw cardRejected(`tick: illegal card ${card.id}: ${crossed.join('; ')}`);
    const titled = titleProblems(card, title, eligible, cal.week);
    if (titled.length) throw cardRejected(`tick: ${titled.join('; ')}`);
    if (check.emergency && !(card === loop ? shortage.loop : shortage.big)) throw cardRejected(`tick: card ${card.id} is below the minimum at booking (${card.matches.length} < ${c.MIN_CARD_MATCHES})`);
    // The show's running time (D116) [override O105].
    const used = cardMinutes(card, c), limit = showMinutes(card.kind, c);
    if (used > limit) throw cardRejected(`tick: card ${card.id} runs ${used} minutes (matches and promos); the show has ${limit}`);
    if (card.allocation) {
      if (card.allocation.length !== card.matches.length) throw cardRejected(`tick: card ${card.id}: allocation has ${card.allocation.length} entries for ${card.matches.length} matches`);
      const problems = checkAllocation(card.allocation);
      if (problems.length) throw cardRejected(`tick: card ${card.id}: ${problems.join('; ')}`);
    }
    // The promo rules (D211): a speaker may appear for a promo only, and each promo's target and place are checked.
    const bookable = (id: string) => roster.includes(id) && wrestlers[id]?.status === 'active' && (!wrestlers[id]!.attraction || attractionOpen(wrestlers[id]!.attraction!, cal.week));
    const promoed = promoProblems(card, promos, { bookable, division });
    if (promoed.length) throw cardRejected(`tick: illegal card ${card.id}: ${promoed.join('; ')}`);
    const booked = new Set(card.matches.flatMap((m) => m.wrestlers));
    if (!promos) for (const seg of card.segments ?? []) {
      if (!booked.has(seg.wrestlerId)) throw cardRejected(`tick: segment ${seg.id}: ${seg.wrestlerId} is not on card ${card.id}`);
      if (seg.targetId !== undefined && (seg.targetId === seg.wrestlerId || !booked.has(seg.targetId))) throw cardRejected(`tick: segment ${seg.id}: target ${seg.targetId} must be another wrestler on card ${card.id}`);
    }
    for (const m of card.matches) {
      if (m.blowoff && card.kind === 'loop') throw cardRejected(`tick: ${m.id}: a planned blowoff belongs on a big-show card, not the loop`);
      // Stipulations and time-limit draws (D150).
      const stipped = stipulationProblems(m, card.kind, title?.holder ?? null, finishes);
      if (stipped.length) throw cardRejected(`tick: ${stipped.join('; ')}`);
      // Only a running feud built at least BLOWOFF_MIN_WEEKS can be blown off (D114).
      if (m.blowoff) {
        const prog = programOf(m.wrestlers[0], m.wrestlers[1]);
        if (!prog) throw cardRejected(`tick: ${m.id}: only a running feud can be blown off, and these two aren't feuding`);
        if (prog.weeks < c.BLOWOFF_MIN_WEEKS) throw cardRejected(`tick: ${m.id}: this feud has run ${prog.weeks} week${prog.weeks === 1 ? '' : 's'}; a blowoff needs at least ${c.BLOWOFF_MIN_WEEKS}`);
        // The rotate loop (I410): and the matches to pay off, on the weeknight card.
        if (!blowoffReady(prog, repeatRules, c)) { const n = BLOWOFF_MIN_MEETINGS - (prog.loopMeetings ?? 0); throw cardRejected(`tick: ${m.id}: this feud ${n === 1 ? 'needs one more match' : `needs ${n} more matches`} on the weeknight card before its blowoff`); }
      }
      // The owner's calls on the signature moves (D196): only for the bout's two men, try or save.
      for (const [id, call] of Object.entries(m.moves ?? {})) {
        if (!m.wrestlers.includes(id)) throw cardRejected(`tick: ${m.id}: a move call for ${id}, who isn't in the bout`);
        if (call !== 'try' && call !== 'save') throw cardRejected(`tick: ${m.id}: a move call must be try or save, not ${String(call)}`);
      }
      if (ids.has(m.id)) throw cardRejected(`tick: duplicate match id ${m.id}`);
      ids.add(m.id);
      for (const id of m.wrestlers) {
        if (!roster.includes(id)) throw cardRejected(`tick: ${id} is booked but not on the roster`);
        if (wrestlers[id]!.status !== 'active') throw cardRejected(`tick: ${id} is booked but ${wrestlers[id]!.status}`);
        const att = wrestlers[id]!.attraction;
        if (att && !attractionOpen(att, cal.week)) throw cardRejected(`tick: ${id} is a special attraction for weeks ${att.from}–${att.to}${att.dates !== undefined ? `, ${att.dates} date${att.dates === 1 ? '' : 's'}` : ''}, and can't work week ${cal.week}`);
      }
    }
  }
}

/** Percentile rank 0 (lowest) … 1 (highest); ties share the mean of their ranks. */
function rankPercentile(xs: ReadonlyArray<{ id: string; v: number }>): Record<string, number> {
  const sorted = [...xs].sort((a, b) => a.v - b.v || (a.id < b.id ? -1 : 1));
  const out: Record<string, number> = {};
  const n = sorted.length;
  for (let i = 0; i < n; ) {
    let j = i;
    while (j + 1 < n && sorted[j + 1]!.v === sorted[i]!.v) j++;
    const pct = n === 1 ? 0.5 : (i + j) / 2 / (n - 1);
    for (let k = i; k <= j; k++) out[sorted[k]!.id] = pct;
    i = j + 1;
  }
  return out;
}

function validateOutcome(m: MatchBooking, o: MatchOutcome): void {
  if (o.winnerId !== null && !m.wrestlers.includes(o.winnerId)) throw new Error(`tick: winner ${o.winnerId} was not in ${m.id}`);
  if ((o.winnerId === null) !== (o.finish === 'no_contest' || o.finish === 'draw')) throw new Error(`tick: ${m.id}: a no contest or a draw has no winner, and only those`);
  if (o.finish === 'draw' && m.finish !== 'draw') throw new Error(`tick: ${m.id}: a draw happens only when it's booked`);
  if (o.falls !== undefined && (m.stip !== 'falls' || o.finish === 'no_contest' || (o.falls === '1-1') !== (o.finish === 'draw'))) throw new Error(`tick: ${m.id}: a fall score ${o.falls} doesn't fit a ${o.finish} finish`);
  if (!(o.minutes > 0)) throw new Error(`tick: ${m.id}: minutes must be positive`);
  if (o.starsRaw !== null && !(o.starsRaw >= 0 && o.starsRaw <= 5)) throw new Error(`tick: ${m.id}: stars ${o.starsRaw} outside [0, 5]`);
  if (o.offenders && o.offenders.length > 0 && o.finish !== 'no_contest') throw new Error(`tick: ${m.id}: a competed finish must be a no contest`);
  for (const x of o.offenders ?? []) if (!m.wrestlers.includes(x)) throw new Error(`tick: ${m.id}: offender ${x} was not in the match`);
}

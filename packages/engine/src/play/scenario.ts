import type { Constants } from '@payoff/constants';
import { withFinishes } from '../sim/stipulation';
import { withFeuds } from '../rel/feuds';
import { withPromoEnds, withPromos } from '../rel/promos';
import { cents, type Cents } from '../core/money';
import { dealFor, isShort, judgedWorth, marketOf, nextSigning, payrollOf, shortfall, worthOf } from '../econ/payroll';
import { calendarWeek } from '../sim/calendar';
import { pronounsOf } from '../gen/profile';
import type { SimEvent } from '../sim/events';
import { DEFAULT_HOOKS } from '../sim/hooks';
import { tick } from '../sim/tick';
import { generateWorld } from '../gen/world';
import type { RunIdentity } from '../model/run-identity';
import type { Economy, World } from '../model/world';
import { SPECIALIST, makeSpecialist } from '../gen/specialist';
import { RngStream, seedIndexedStream } from '../core/rng';
import { characterId } from '../gen/character';
import { drawName } from '../gen/names';
import { billedName } from '../gen/ring';
import { generateProspect } from '../sim/talent';
import { byKey, employees, ensureRelationships } from '../rel/employment';
import { hallFee, payoffDialForArchetype, payoffPool, rent, showRevenue } from '../econ/settlement';
import { attractionFee, type Attraction, type AttractionDeal, type ManagerBars } from '../sim/attraction';
import type { AddedSaturday } from '../sim/calendar';
import { channelSix, OFFER, openTelevision, type Television } from '../sim/tv';
import { guaranteedAfter, MARKET_TOWN, openBids } from '../sim/bids';
import { NEWCOMER_MATCHES, VETERAN_MATCHES, withStyle, type StyleChoice } from '../ai/style';
import { withPremises, type PremiseVersion } from '../rel/premise';
import { withTownMemory } from '../rel/towns';
import { withStyleFit } from '../match/fit';
import { settledTuneOf, withSettledMemory, type SettledTune } from '../rel/settled';
import { withMoves } from '../sim/moves';
import { withHalls, type HallRate } from '../econ/halls';
import { withAdmission } from '../sim/admission';
import { cameraOf, withPresence } from '../sim/presence';
import { newTitle } from '../sim/title';
import { EstimateBook } from '../core/belief';
import { withRng } from '../model/world';
import { estimateGrades, estimateHeatBase } from '../ai/view';

/**
 * "Road to December", the first playable scenario (D102 E2, D113): the player takes over a 1950s promotion at the start
 * of week 40, commits the December event budget, builds a feud through the October and November big shows, and blows it
 * off at the tentpole (week 51). The territory runs on the real AI until then.
 *
 * Goals, judged once the tentpole has run:
 * - the tentpole has a planned blowoff that rates `blowoffStars` or better (the official rating, revealed at the end);
 * - the tentpole draws at least HOUSE_SHARE of its building;
 * - the promotion ends week 51 with more cash than it had at the start of week 40.
 */
export const ROAD_TO_DECEMBER = {
  id: 'road-to-december',
  title: 'Road to December',
  startWeek: 40,
  endWeek: 51,
  blowoffStars: 4,
  houseShare: 0.9,
  /** The bars under the move rules (D196, I276): a blowoff can be won with a known finish, so the Classic has to sell out. */
  withMoves: { houseShare: 1 },
  /** A new game's bars without the move rules (D203, I302): the office wins 33 of 100 at 4★ and 85% of the house against
   * 36 under the rules at a sellout; 3.75★ would win 42 or more. */
  withoutMoves: { houseShare: 0.85 },
  /** A new game's bars under the finishes rules (D207): the office wins 37 of 100 at 4★ and 85% of the house against 33
   * without them; at a sellout, 36. */
  withFinishes: { houseShare: 1 },
  /** A new game's bars under the feud rules (D209): the office wins 13 of 100 at 4★ and a sellout against 36 without them
   * (a quarter of its runs reach the Classic with no feud built long enough to blow off); at 3.25★, 35. */
  withFeuds: { blowoffStars: 3.25 },
  /** A new game's payoff since the December rules made sure of one (D249, I509): the office wins 406 of 600 at 3.25★, 355 at
   * 3.5★ and 290 (48%) at 3.75★. */
  withDecember: { blowoffStars: 3.75 },
} as const;

/** How the Classic's house bar reads: "draws 90% of the house", or "sells out". */
export const houseWords = (share: number): string => (share >= 1 ? 'sells out' : `draws ${Math.round(100 * share)}% of the house`);

/**
 * The bars a run is judged on (I276): a run under the move rules (D196) takes its scenario's `withMoves` bars, set by
 * the scenario harnesses so a booker wins about as often as before them; a run started without them keeps the old bars.
 * A run under the hall rules too (D198) then takes its `withHalls` bars, set the same way against the move rules' bars,
 * and one under the admission rules as well (D199) its `withAdmission` bars.
 */
export function barsOf<T extends { readonly withMoves?: object; readonly withHalls?: object; readonly withAdmission?: object; readonly withoutMoves?: object; readonly withFinishes?: object; readonly withFeuds?: object; readonly withPromos?: object; readonly withPromoEnds?: object; readonly withDecember?: object }>(x: T, world: { readonly moves?: unknown; readonly halls?: unknown; readonly admission?: unknown; readonly finishes?: unknown; readonly feuds?: unknown; readonly promos?: unknown; readonly promoEnds?: unknown; readonly decemberRules?: unknown }): T {
  // A new game since 0.60.0 (D203, I302): the hall and admission rules without the move rules. Its bars start from the
  // ones a run with all three takes, and its scenario's `withoutMoves` layer moves those the retune found had moved.
  if (!world.moves && world.halls && world.admission) {
    const today = barsOf(x, { moves: true, halls: world.halls, admission: world.admission });
    const parked = x.withoutMoves ? ({ ...today, ...x.withoutMoves } as T) : today;
    // A new game since 0.63.0 (D207) has the finishes rules too: its scenario's `withFinishes` layer, set the same way
    // (`--finishes on|off`), moves the bars the retune found had moved.
    const finished = world.finishes && x.withFinishes ? ({ ...parked, ...x.withFinishes } as T) : parked;
    // A new game since 0.64.0 (D209) has the feud rules too: its scenario's `withFeuds` layer, set the same way
    // (`--feuds on|off`), moves the bars the retune found had moved.
    const feuded = world.feuds && x.withFeuds ? ({ ...finished, ...x.withFeuds } as T) : finished;
    // A new game since 0.65.0 (D211) has the promo rules too: its scenario's `withPromos` layer, set the same way
    // (`--promos on|off`), moves the bars the retune found had moved.
    const promoted = world.promos && x.withPromos ? ({ ...feuded, ...x.withPromos } as T) : feuded;
    // A new game since 0.66.0 (D218) has the promo ends too: its scenario's `withPromoEnds` layer, set the same way
    // (`--promo-ends on|off`), moves the bars the retune found had moved.
    const ended = world.promos && world.promoEnds && x.withPromoEnds ? ({ ...promoted, ...x.withPromoEnds } as T) : promoted;
    // Road to December's goals went up once the booker always had a payoff for it (D249, I509): its `withDecember` layer.
    return world.feuds && world.decemberRules === 'feud-v2' && x.withDecember ? ({ ...ended, ...x.withDecember } as T) : ended;
  }
  const moved = world.moves && x.withMoves ? ({ ...x, ...x.withMoves } as T) : x;
  const halled = world.moves && world.halls && x.withHalls ? ({ ...moved, ...x.withHalls } as T) : moved;
  // Under the admission rules too (D199): their `withAdmission` bars, set against the hall rules' (`--admission on|off`).
  return world.moves && world.halls && world.admission && x.withAdmission ? ({ ...halled, ...x.withAdmission } as T) : halled;
}

export interface ScenarioState {
  /** Road to December's id, or another scenario's (the page's sandbox, D135). */
  readonly id: string;
  /** Road to December's opening (D164): 2 has its authored specialist; absent on runs opened before it (opening 1). */
  readonly opening?: number;
  /** Road's authored specialist (opening 2), by id. */
  readonly specialist?: string;
  /** Road's touring giant, the Special Attraction (opening 3), by id. */
  readonly attraction?: string;
  /** The Vacant Belt (D177): the champion who jumped, the reliable veteran and the prospect worth building, by id. */
  readonly departed?: string;
  /** The Vacant Belt: the office he jumped to, as the page names it ("the Lakeshore office"). */
  readonly departedTo?: string;
  readonly veteran?: string;
  readonly prospect?: string;
  /** The Vacant Belt: the AI's big Saturdays with the belt before the takeover, its ticket price and gate each (cents). */
  readonly slip?: readonly { readonly week: number; readonly price: Cents; readonly gate: Cents; readonly attendance: number; readonly capacity?: number }[];
  /**
   * Wrestling on Channel 6 under the Presence rules (D178 slice 2): the proven live draw the camera doesn't love, and the
   * overlooked performer it does, by id.
   */
  readonly draw?: string;
  readonly breakout?: string;
  /** Three Saturdays (D192): the visiting star and the local champion at the takeover, by id (the prospect is `prospect`). */
  readonly visitor?: string;
  readonly champion?: string;
  /** Three Saturdays: what one full Port Quinlan Saturday nets at the takeover's price, without him (the money ending's line). */
  readonly without?: Cents;
  /** Three Saturdays: the roster's Star Power at the takeover (the star ending measures the headliner's gain from it). */
  readonly takeoverStarPower?: Readonly<Record<string, number>>;
  /** Three Saturdays (D202): Saturday's price at the takeover (cents), the price the plans go back to after his dates. */
  readonly takeoverPrice?: Cents;
  /** The Television Bids (I278): a full Classic at the ticket price when the letters came (the home floor's line, cents). */
  readonly classicLine?: Cents;
  /** Set at the letters in new stories only (D259). Absence preserves the old judge on replay. */
  readonly moneyGate?: Cents;
  readonly seed: number;
  readonly startWeek: number;
  readonly endWeek: number;
  readonly startCash: Cents;
}

/**
 * Road to December's openings (D164): 1 is the territory as the AI left it; 2 adds the authored specialist; 3 adds the
 * touring giant, a Special Attraction. A run keeps the opening it started with, so a rebuild sets up the same roster; a
 * new run opens on ROAD_OPENING.
 */
export const ROAD_OPENINGS: readonly number[] = [1, 2, 3];
export const ROAD_OPENING = 3;

/** Generates the territory and plays it on the AI until the player's first week (40) is next. */
export function startRoadToDecember(identity: RunIdentity, c: Constants, opts: { economy?: Economy; opening?: number; style?: StyleChoice; premises?: boolean | PremiseVersion; townMemory?: boolean; styleFit?: boolean; settledMemory?: boolean | SettledTune; moves?: boolean; halls?: boolean | HallRate; admission?: boolean; finishes?: boolean; feuds?: boolean; promos?: boolean; promoEnds?: boolean; decemberRules?: World['decemberRules'] } = {}): { world: World; scenario: ScenarioState } {
  const opening = opts.opening ?? ROAD_OPENING;
  if (!ROAD_OPENINGS.includes(opening)) throw new Error(`startRoadToDecember: this engine has no opening ${opening}`);
  let world = generateWorld(identity, c, opts.economy ? { economy: opts.economy } : {});
  while (world.week < ROAD_TO_DECEMBER.startWeek - 1 && world.status === 'running') world = tick(world, { constants: c, hooks: DEFAULT_HOOKS }).world;
  if (world.status !== 'running' || !world.promotion) throw new Error(`startRoadToDecember: seed ${identity.seed} folded before week ${ROAD_TO_DECEMBER.startWeek}`);
  // The specialist first, so the office's deals price him as the proven name he is.
  const authored = opening >= 2 ? authorRoadSpecialist(world) : null;
  if (authored) world = authored.world;
  // The touring giant next (D164 step 5), so the deals see him too.
  const giant = opening >= 3 ? authorRoadAttraction(world) : null;
  if (giant) world = giant.world;
  if (world.economy) world = authorRoadDeals(world);
  // The style rules from the takeover (D158): the territory's past is the AI's under either rules.
  world = withStyle(world, opts.style);
  // The premise rules (D178) start with the style rules, where the run is handed over.
  if (opts.premises) world = withPremises(world, opts.premises);
  // The town rules (D182 release 2) start there too.
  if (opts.townMemory) world = withTownMemory(world);
  if (opts.styleFit) world = withStyleFit(world);
  // The settled rules (D187) too.
  if (opts.settledMemory) world = withSettledMemory(world, settledTuneOf(opts.settledMemory));
  // The move rules (D196): a new game of every scenario starts under them (I276); a run in progress keeps its own.
  if (opts.moves) world = withMoves(world);
  // The hall rules (D198): a new game of every scenario rents its halls by their seats (a rate: the harness's).
  if (opts.halls) world = withHalls(world, opts.halls === true ? undefined : opts.halls);
  // The admission rules (D199): Saturday may charge its own price.
  if (opts.admission) world = withAdmission(world);
  if (opts.finishes) world = withFinishes(world);
  if (opts.feuds) world = withFeuds(world);
  if (opts.promos) world = withPromos(world);
  if (opts.promoEnds) world = withPromoEnds(world);
  // A payoff at every December Classic (I489): this story is judged on one.
  if (opts.decemberRules) world = Object.freeze({ ...world, decemberRules: opts.decemberRules });
  return {
    world,
    scenario: {
      id: ROAD_TO_DECEMBER.id, seed: identity.seed, startWeek: ROAD_TO_DECEMBER.startWeek, endWeek: ROAD_TO_DECEMBER.endWeek, startCash: world.promotion!.cash,
      ...(opening >= 2 ? { opening } : {}), ...(authored ? { specialist: authored.id } : {}), ...(giant ? { attraction: giant.id } : {}),
    },
  };
}

/** The roster's biggest draw who isn't the champion: Road's stale-contract star under personal deals (D160). */
function roadStar(world: World): string | undefined {
  const promo = world.promotion!;
  const active = promo.roster.filter((id) => world.wrestlers[id]!.status === 'active' && id !== promo.title?.holder);
  return [...active].sort((a, b) => world.wrestlers[b]!.starPower - world.wrestlers[a]!.starPower || (a < b ? -1 : 1))[0];
}

/**
 * Road to December's authored specialist (D164 step 3, opening 2): the roster's best talker, never the champion or
 * the star whose contract is the scenario's pay question, made a great talker: Talk A− (SPECIALIST.A_MINUS) with its
 * floor near it, his Ring and Look held to a weaker side. He is a proven name: his Star Power is raised to the roster's
 * second-best (the star's stays the top). A great talker on the microphone builds the December feud faster (I194).
 * Null if the roster has nobody to author (it always has in practice).
 */
export function authorRoadSpecialist(world: World): { world: World; id: string } | null {
  const promo = world.promotion!;
  const star = roadStar(world);
  const pool = promo.roster.filter((id) => world.wrestlers[id]!.status === 'active' && id !== promo.title?.holder && id !== star);
  const id = [...pool].sort((a, b) => world.wrestlers[b]!.grades.storytelling.value - world.wrestlers[a]!.grades.storytelling.value || (a < b ? -1 : 1))[0];
  if (!id) return null;
  const others = promo.roster.filter((x) => x !== id && world.wrestlers[x]!.status === 'active').map((x) => world.wrestlers[x]!.starPower).sort((a, b) => b - a);
  const w = makeSpecialist(world.wrestlers[id]!, 'storytelling', SPECIALIST.A_MINUS);
  const starPower = Math.max(w.starPower, others[1] ?? others[0] ?? w.starPower);
  return { id, world: Object.freeze({ ...world, wrestlers: Object.freeze({ ...world.wrestlers, [id]: Object.freeze({ ...w, starPower }) }) }) };
}

/** Road's touring giant's record (D164 step 5): three dates between the takeover and the Classic's last build week. */
export const ROAD_ATTRACTION: Attraction = Object.freeze({ hook: 'a touring giant on a limited tour of the territory', kind: 'giant', from: 40, to: 49, dates: 3 });

/** The touring giant's Talk (he doesn't cut promos) and his Ring (C: he can work a match, not carry one). */
const GIANT_TALK = 30;
const GIANT_RING = 50;

/**
 * Road to December's touring giant (D164 step 5, opening 3): a Special Attraction from outside the territory, billed as a
 * giant by his record, not by his height. He's a new man on the roster, made on his own keyed stream (the seed's, never a
 * game stream), so every seed has him and nothing else in the run moves: a heel with Look A− and Ring held to a weaker
 * side (C), Talk low, and the Star Power of a proven name (the roster's fourth best, below the protected three). He works
 * three dates in weeks 40–49 and leaves when his tour is over.
 */
export function authorRoadAttraction(world: World): { world: World; id: string } {
  const promo = world.promotion!;
  const r = new RngStream(seedIndexedStream(world.identity.seed, 'road_attraction', 0));
  const id = characterId(world.nextCharacterSeq);
  const names = new Set([...(world.outside?.cast.map(p => p.character.name) ?? []), ...Object.values(world.characters).map((ch) => ch.name), ...world.pastProspects.map((pp) => pp.character.name)]);
  const name = drawName(r, names);
  const p = generateProspect({ id, name, source: 'other', week: world.week }, r);
  const billed = new Set([...(world.outside?.cast.map(p => p.wrestler.ringName ?? p.character.name) ?? []), ...Object.values(world.wrestlers).map((x) => x.ringName ?? x.name), ...world.pastProspects.map((pp) => pp.wrestler.ringName ?? pp.wrestler.name)]);
  const ringName = billedName(r, world.identity.seed, name, 'heel', billed).display;
  const sp = promo.roster.filter((x) => world.wrestlers[x]!.status === 'active').map((x) => world.wrestlers[x]!.starPower).sort((a, b) => b - a);
  const made = makeSpecialist({ ...p.wrestler, alignment: 'heel', ringName }, 'persona', SPECIALIST.A_MINUS);
  const talk = made.grades.storytelling;
  const w = Object.freeze({
    ...made,
    grades: Object.freeze({
      ...made.grades,
      storytelling: Object.freeze({ value: Math.min(talk.value, GIANT_TALK), floor: Math.min(talk.floor, GIANT_TALK), ceiling: talk.ceiling }),
      physicality: Object.freeze({ value: GIANT_RING, floor: GIANT_RING - 5, ceiling: Math.max(made.grades.physicality.ceiling, GIANT_RING + 5) }),
    }),
    status: 'active' as const,
    starPower: sp[3] ?? sp.at(-1) ?? 0,
    attraction: ROAD_ATTRACTION,
    ...(world.economy ? { deal: dealFor(world.identity.seed, { id, starPower: sp[3] ?? sp.at(-1) ?? 0 }, p.character, marketOf(world, payrollOf(world.economy)), world.week, ROAD_TO_DECEMBER.endWeek + 1, 1, payrollOf(world.economy)) } : {}),
  });
  const characters = Object.freeze({ ...world.characters, [id]: Object.freeze(p.character) });
  const wrestlers = Object.freeze({ ...world.wrestlers, [id]: w });
  const promotion = Object.freeze({ ...promo, roster: Object.freeze([...promo.roster, id].sort()) });
  // His relationships with everyone employed, on his own stream (the week's tick only makes them for last week's newcomers).
  const rels = ensureRelationships(new Map(world.relationships.map((x) => [x.key, x] as const)), employees(promotion), characters, wrestlers, world.week, r, new Set([id]));
  return {
    id,
    world: Object.freeze({ ...world, characters, wrestlers, promotion, relationships: Object.freeze([...rels.values()].sort(byKey)), nextCharacterSeq: world.nextCharacterSeq + 1 }),
  };
}

/** The week the authored renewal comes due (D157): mid-run, well clear of the Classic's week. */
export const ROAD_RENEWAL_WEEK = 45;

/** Road's stale contract (D160): the star's guarantee is at most his worth over this, so it reads as stale on sight. */
export const ROAD_STALE = 1.5;

/**
 * Road to December's deals (D157, D160). One recognizable wrestler, the roster's biggest draw who isn't the champion,
 * has a deal that ends in ROAD_RENEWAL_WEEK; every other deal that would end inside the scenario is moved past it, one a
 * week from the week after the Classic, by roster order.
 *
 * The office squared its contracts before the sale (D160, calibration round 2): the AI's 39 weeks leave half the roster
 * under its worth as the market grows, so everyone else who is materially short is re-signed at his worth now, his weeks
 * short cleared and the loyalty underpay took from him given back. The star's deal is left conspicuously stale: at most
 * 1/ROAD_STALE of his worth, short at least as long as the grace period, so his renewal is the scenario's pay question.
 */
export function authorRoadDeals(world: World): World {
  return squareDeals(world, ROAD_TO_DECEMBER.endWeek, roadStar(world));
}

/**
 * The office squares its contracts before the sale (D160): everyone materially short is re-signed at his worth now,
 * and every deal that would end by `endWeek` is moved past it, one a week from the week after, by roster order. `star`,
 * Road's renewal star, is left conspicuously stale with his deal ending in ROAD_RENEWAL_WEEK.
 */
export function squareDeals(world: World, endWeek: number, star?: string): World {
  const promo = world.promotion!;
  const t = payrollOf(world.economy!);
  const market = marketOf(world, t), seed = world.identity.seed;
  const wrestlers = { ...world.wrestlers };
  let k = 0;
  for (const id of [...promo.roster].sort()) {
    const w = world.wrestlers[id]!, deal = w.deal!, ch = world.characters[id]!;
    const endsWeek = id === star ? ROAD_RENEWAL_WEEK : deal.endsWeek <= endWeek ? endWeek + 1 + k++ : deal.endsWeek;
    const worth = judgedWorth(worthOf(seed, w, ch, market, t).guarantee, deal);
    if (id === star) {
      const guarantee = Math.min(deal.guarantee, Math.max(t.FLOOR * 100, Math.floor(worth / ROAD_STALE / 100) * 100));
      const weeksShort = Math.max(w.weeksShort ?? 0, t.UNDERPAY_GRACE);
      wrestlers[id] = Object.freeze({ ...w, weeksShort, deal: Object.freeze({ ...deal, guarantee: cents(guarantee), endsWeek }) });
    } else if (isShort(shortfall(worth, deal.guarantee), t)) {
      const { weeksShort: _s, payPull, ...rest } = w;
      wrestlers[id] = Object.freeze({ ...rest, promoterLoyalty: Math.min(100, w.promoterLoyalty + (payPull ?? 0)), deal: dealFor(seed, w, ch, market, world.week, endsWeek, nextSigning(deal), t) });
    } else if (endsWeek !== deal.endsWeek) wrestlers[id] = Object.freeze({ ...w, deal: Object.freeze({ ...deal, endsWeek }) });
  }
  return Object.freeze({ ...world, wrestlers: Object.freeze(wrestlers) });
}

export interface GoalResult {
  readonly id: 'blowoff' | 'house' | 'cash' | 'crowned' | 'defense' | 'renewed' | 'gate' | 'star' | 'money' | 'town' | 'face' | 'market';
  readonly label: string;
  readonly met: boolean;
  readonly detail: string;
}

export interface ScenarioVerdict {
  readonly finished: boolean;
  readonly won: boolean;
  readonly goals: readonly GoalResult[];
}

/**
 * The verdict from the tentpole week's events and the world after it. Before the tentpole has run (or if the promotion
 * folded), `finished` tells the caller; a fold is a loss.
 */
export function judgeRoadToDecember(scenario: ScenarioState, world: World, tentpoleWeekEvents: readonly SimEvent[]): ScenarioVerdict {
  const x = barsOf(ROAD_TO_DECEMBER, world);
  const folded = world.status === 'folded' || !world.promotion;
  const finished = folded || world.week >= scenario.endWeek;
  const show = tentpoleWeekEvents.find((e) => e.type === 'show' && e.payload.kind === 'tentpole');
  const blowoffs = tentpoleWeekEvents.filter((e) => e.type === 'match_result' && e.payload.cardKind === 'tentpole' && (e.payload.booked as { blowoff?: boolean } | undefined)?.blowoff === true);
  const best = blowoffs.reduce<number | null>((b, e) => { const s = e.payload.starsDisplay as number | null; return s === null ? b : b === null ? s : Math.max(b, s); }, null);
  const attendance = (show?.payload.attendance as number | undefined) ?? 0, capacity = (show?.payload.capacity as number | undefined) ?? 0;
  const cash = world.promotion?.cash ?? 0;
  const goals: GoalResult[] = [
    { id: 'blowoff', label: `A blowoff at the tentpole rated ${x.blowoffStars}★ or better`, met: best !== null && best >= x.blowoffStars, detail: blowoffs.length === 0 ? 'no planned blowoff on the tentpole card' : `best blowoff: ${best === null ? 'unrated' : `${best}★`}` },
    { id: 'house', label: `The tentpole ${houseWords(x.houseShare)}`, met: capacity > 0 && attendance >= x.houseShare * capacity, detail: show ? `${attendance.toLocaleString('en-US')} of ${capacity.toLocaleString('en-US')} (${Math.round((100 * attendance) / Math.max(1, capacity))}%)` : 'the tentpole did not run' },
    { id: 'cash', label: 'More cash than at the start of week 40', met: !folded && cash > scenario.startCash, detail: `$${Math.round(cash / 100).toLocaleString('en-US')} vs $${Math.round(scenario.startCash / 100).toLocaleString('en-US')}` },
  ];
  return { finished, won: finished && !folded && goals.every((g) => g.met), goals };
}

/** True once the world has played the tentpole week of the scenario's year. */
export function scenarioOver(scenario: ScenarioState, world: World): boolean {
  return world.status === 'folded' || world.week >= scenario.endWeek || calendarWeek(Math.max(1, world.week)).weekOfYear > scenario.endWeek;
}

/**
 * "The First Champion" (D168, docs/CHAMPION-PLAN.md): the player takes over Road to December's territory in April,
 * before it has ever had a champion, and over three big Saturdays announces the belt (week 17), crowns its first
 * champion (week 21) and books the first defense (week 25). The territory runs on the real AI until then and never
 * commissions a belt itself.
 *
 * Goals, judged once the third Saturday has run:
 * - a champion was crowned;
 * - the third Saturday had a title match with a champion in it (a defense, or a change that delivered) rated
 *   DEFENSE_STARS or better, before a house of at least HOUSE_SHARE of the building;
 * - the promotion ends the run with more cash than it had at the takeover.
 */
export const FIRST_CHAMPION = {
  id: 'first-champion',
  title: 'The First Champion',
  startWeek: 14,
  announceWeek: 17,
  crownWeek: 21,
  defenseWeek: 25,
  endWeek: 25,
  /** The first defense's bar (D168 step 4): a title match rated this or better, official. The harness (`sim champion`) found
   *  Port Quinlan's hall sold out on nearly every defense night, so the house isn't judged; the finale shows it. */
  defenseStars: 3,
  /** The bar under the move rules (D196, I276): a feud ended on a known finish rates higher, so the defense needs 3.25★. */
  withMoves: { defenseStars: 3.25 },
  /** The bar under the hall rules too (D198): the rent costs the office cash it needed to finish ahead, so the defense is back to 3★ (`sim champion --halls on|off`). */
  withHalls: { defenseStars: 3 },
  /** The bar under the finishes rules (D207): a draw, a stipulation or a fall score lifts the title match, so `main` won 23 of 40 at 3★ against 18 without them; at 3.25★, 18. */
  withFinishes: { defenseStars: 3.25 },
  /** The bar under the feud rules (D209): `main` won 14 of 40 at 3.25★ against 18 without them; at 3★, 19. */
  withFeuds: { defenseStars: 3 },
  /** The belt's name as the office proposes it. */
  name: 'Heavyweight Championship',
} as const;

/** Generates the territory and plays it on the AI until the player's first week (14) is next. No belt: the AI never makes one. */
export function startFirstChampion(identity: RunIdentity, c: Constants, opts: { economy?: Economy; style?: StyleChoice; premises?: boolean | PremiseVersion; townMemory?: boolean; styleFit?: boolean; settledMemory?: boolean | SettledTune; moves?: boolean; halls?: boolean | HallRate; admission?: boolean; finishes?: boolean; feuds?: boolean; promos?: boolean; promoEnds?: boolean } = {}): { world: World; scenario: ScenarioState } {
  let world = generateWorld(identity, c, opts.economy ? { economy: opts.economy } : {});
  while (world.week < FIRST_CHAMPION.startWeek - 1 && world.status === 'running') world = tick(world, { constants: c, hooks: DEFAULT_HOOKS }).world;
  if (world.status !== 'running' || !world.promotion) throw new Error(`startFirstChampion: seed ${identity.seed} folded before week ${FIRST_CHAMPION.startWeek}`);
  if (world.promotion.title) throw new Error('startFirstChampion: the territory already has a championship');
  if (world.economy) world = squareDeals(world, FIRST_CHAMPION.endWeek);
  world = withStyle(world, opts.style);
  // The premise rules (D178) start with the style rules, where the run is handed over.
  if (opts.premises) world = withPremises(world, opts.premises);
  // The town rules (D182 release 2) start there too.
  if (opts.townMemory) world = withTownMemory(world);
  if (opts.styleFit) world = withStyleFit(world);
  // The settled rules (D187) too.
  if (opts.settledMemory) world = withSettledMemory(world, settledTuneOf(opts.settledMemory));
  // The move rules (D196): a new game of every scenario starts under them (I276); a run in progress keeps its own.
  if (opts.moves) world = withMoves(world);
  // The hall rules (D198): a new game of every scenario rents its halls by their seats (a rate: the harness's).
  if (opts.halls) world = withHalls(world, opts.halls === true ? undefined : opts.halls);
  // The admission rules (D199): Saturday may charge its own price.
  if (opts.admission) world = withAdmission(world);
  if (opts.finishes) world = withFinishes(world);
  if (opts.feuds) world = withFeuds(world);
  if (opts.promos) world = withPromos(world);
  if (opts.promoEnds) world = withPromoEnds(world);
  return { world, scenario: { id: FIRST_CHAMPION.id, seed: identity.seed, startWeek: FIRST_CHAMPION.startWeek, endWeek: FIRST_CHAMPION.endWeek, startCash: world.promotion!.cash } };
}

/**
 * "Wrestling on Channel 6" (D166, docs/TV-PLAN.md): three quarters on Port Quinlan's circuit from a fresh territory. The
 * first runs on live gates; Channel 6 offers a pilot late in it (`offerWeek`), broadcasts weekly from `pilotWeek`, writes
 * at `reviewWeek` and renews or passes at the end of `decideWeek`; renewed, it broadcasts to the end. The scenario ends
 * with the September big show (`endWeek`). The station's dates are the scenario's; the deal's rules are the engine's.
 */
export const CHANNEL_SIX = {
  id: 'channel-6',
  title: 'Wrestling on Channel 6',
  startWeek: 1,
  offerWeek: 12,
  pilotWeek: 14,
  reviewWeek: 20,
  decideWeek: 26,
  endWeek: 38,
  /** The deal's money per broadcast week: the office's production, the station's pilot fee and its fee once renewed. */
  production: cents(60_000),
  pilotFee: cents(40_000),
  fee: cents(90_000),
  /** The strong paid house (D172): the September big show grossing at least this (the building sells out too often for its share to judge). */
  houseGate: cents(700_000),
  /**
   * Under the admission rules too (D199, `sim tv --admission on|off`): the office prices September's Saturday apart from
   * the road, so the booker's runs gross more there; $9,000 set the booker's verdict back to its old rate (42%). Under
   * 0.55.0 the office prices Port Quinlan's Saturday from its own last two there, and at $9,000 the booker wins 63%; the
   * gate comes in sellouts ($9,000 at $2.25, $10,000 at $2.50), so any bar over $9,000 gives 30% (builds 40%, tease 52%,
   * gives 15%). $9,500 is the nearest the gate allows, and leaves a $2.50 house 200 seats to spare (I293).
   */
  withAdmission: { houseGate: cents(950_000) },
} as const;

/**
 * The sandbox's station (D174): Channel 6 on the scenario's money, its home the territory's first town, writing from
 * OFFER.firstWeek when the home town draws. Only a new sandbox run gets it; a world without one never hears from it.
 */
export function withTvMarket(world: World): World {
  const x = CHANNEL_SIX;
  return Object.freeze({ ...world, tvMarket: Object.freeze({ station: channelSix(world.towns.map((t) => t.id)), production: x.production, pilotFee: x.pilotFee, fee: x.fee, next: OFFER.firstWeek }) });
}

/** A fresh territory at week 1, its Channel 6 deal on the scenario's dates (taking the pilot is part of the setup). */
/** Channel 6's crossover (D178 slice 2): the proven draw's camera at most this, the breakout's this. */
export const CROSSOVER_CAMERA = { draw: 30, breakout: 90 } as const;

/**
 * Wrestling on Channel 6's two men under the Presence rules (D178 slice 2): the proven live draw is the active roster's
 * top Star Power, an arena worker the camera doesn't love; the overlooked performer is the best Look in the bottom third
 * by Star Power, and the camera loves him. Null when the roster can't supply both.
 */
export function authorCrossover(world: World): { world: World; draw: string; breakout: string } | null {
  const active = (world.promotion?.roster ?? []).filter((id) => world.wrestlers[id]?.status === 'active');
  const holder = world.promotion?.title?.holder ?? null;
  if (active.length < 4) return null;
  const bySp = [...active].sort((a, b) => world.wrestlers[b]!.starPower - world.wrestlers[a]!.starPower || (a < b ? -1 : 1));
  const draw = bySp[0]!;
  const division = (id: string) => world.characters[id]?.division ?? 'men';
  const low = bySp.slice(-Math.max(1, Math.floor(bySp.length / 3))).filter((id) => id !== draw && id !== holder && division(id) === division(draw));
  const breakout = [...low].sort((a, b) => world.wrestlers[b]!.grades.persona.value - world.wrestlers[a]!.grades.persona.value || (a < b ? -1 : 1))[0];
  if (!breakout) return null;
  const seed = world.identity.seed;
  const d = world.wrestlers[draw]!, b = world.wrestlers[breakout]!;
  const wrestlers = { ...world.wrestlers, [draw]: Object.freeze({ ...d, camera: Math.min(CROSSOVER_CAMERA.draw, Math.round(cameraOf(seed, d))) }), [breakout]: Object.freeze({ ...b, camera: CROSSOVER_CAMERA.breakout }) };
  return { world: Object.freeze({ ...world, wrestlers: Object.freeze(wrestlers) }), draw, breakout };
}

export function startChannelSix(identity: RunIdentity, c: Constants, opts: { economy?: Economy; style?: StyleChoice; premises?: boolean | PremiseVersion; townMemory?: boolean; styleFit?: boolean; settledMemory?: boolean | SettledTune; moves?: boolean; halls?: boolean | HallRate; admission?: boolean; presence?: boolean; finishes?: boolean; feuds?: boolean; promos?: boolean; promoEnds?: boolean; tvRules?: World['tvRules'] } = {}): { world: World; scenario: ScenarioState } {
  let world = generateWorld(identity, c, opts.economy ? { economy: opts.economy } : {});
  if (!world.promotion) throw new Error('startChannelSix: no promotion');
  if (world.economy) world = squareDeals(world, CHANNEL_SIX.endWeek);
  const x = CHANNEL_SIX;
  const tv = openTelevision({ station: channelSix(world.towns.map((t) => t.id)), offered: x.offerWeek, from: x.pilotWeek, review: x.reviewWeek, decide: x.decideWeek, until: x.endWeek, production: x.production, pilotFee: x.pilotFee, fee: x.fee });
  world = withStyle(Object.freeze({ ...world, tv }), opts.style);
  // The premise rules (D178) start with the style rules, where the run is handed over.
  if (opts.premises) world = withPremises(world, opts.premises);
  // The town rules (D182 release 2) start there too.
  if (opts.townMemory) world = withTownMemory(world);
  if (opts.styleFit) world = withStyleFit(world);
  // The settled rules (D187) too.
  if (opts.settledMemory) world = withSettledMemory(world, settledTuneOf(opts.settledMemory));
  // The move rules (D196): a new game of every scenario starts under them (I276); a run in progress keeps its own.
  if (opts.moves) world = withMoves(world);
  // The hall rules (D198): a new game of every scenario rents its halls by their seats (a rate: the harness's).
  if (opts.halls) world = withHalls(world, opts.halls === true ? undefined : opts.halls);
  // The admission rules (D199): Saturday may charge its own price.
  if (opts.admission) world = withAdmission(world);
  if (opts.finishes) world = withFinishes(world);
  if (opts.feuds) world = withFeuds(world);
  if (opts.promos) world = withPromos(world);
  if (opts.promoEnds) world = withPromoEnds(world);
  // The broadcast's offers (I439).
  if (opts.tvRules) world = Object.freeze({ ...world, tvRules: opts.tvRules });
  // The Presence rules (D178 slice 2), with the two men the scenario is about.
  const crossover = opts.presence ? authorCrossover(world) : null;
  if (crossover) world = crossover.world;
  if (opts.presence) world = withPresence(world);
  return { world, scenario: { id: x.id, seed: identity.seed, startWeek: x.startWeek, endWeek: x.endWeek, startCash: world.promotion!.cash, ...(crossover ? { draw: crossover.draw, breakout: crossover.breakout } : {}) } };
}

/**
 * Wrestling on Channel 6's verdict (D166, D172), once the September big show has run: the station renewed; more cash
 * than at the start; the September show grossed at least CHANNEL_SIX.houseGate (its `withAdmission` bar under the admission rules). A fold is a loss.
 */
export function judgeChannelSix(scenario: ScenarioState, world: World, lastWeekEvents: readonly SimEvent[]): ScenarioVerdict {
  const folded = world.status === 'folded' || !world.promotion;
  const finished = folded || world.week >= scenario.endWeek;
  const tv = world.tv;
  const renewal = tv?.reviews.find((r) => r.kind === 'renewal');
  const show = lastWeekEvents.find((e) => e.type === 'show' && e.payload.kind !== 'loop');
  const settled = show ? lastWeekEvents.find((e) => e.type === 'night_settled' && e.day === show.day) : undefined;
  const gate = (settled?.payload.gate as number | undefined) ?? 0;
  const attendance = (show?.payload.attendance as number | undefined) ?? 0, capacity = (show?.payload.capacity as number | undefined) ?? 0;
  const cash = world.promotion?.cash ?? 0;
  const money = (x: number) => `$${Math.round(x / 100).toLocaleString('en-US')}`;
  const bar = barsOf(CHANNEL_SIX, world).houseGate;
  const goals: GoalResult[] = [
    {
      id: 'renewed', label: `Earn ${tv?.station.name ?? 'the station'}'s renewal`, met: tv?.status === 'renewed',
      detail: !renewal ? "the pilot hasn't been judged" : `${renewal.ok ? 'renewed' : 'passed'}: an audience of ${renewal.score.toFixed(2)} over ${renewal.first !== undefined && renewal.by !== undefined ? `weeks ${calendarWeek(renewal.first).weekOfYear}–${calendarWeek(renewal.by).weekOfYear}` : `the last ${Math.min(6, renewal.episodes)} broadcasts`} against ${renewal.bar.toFixed(2)}`,
    },
    { id: 'cash', label: 'More cash than at the start', met: !folded && cash > scenario.startCash, detail: `${money(cash)} vs ${money(scenario.startCash)}` },
    {
      id: 'house', label: `The September big show grosses ${money(bar)} or more`, met: !!show && gate >= bar,
      detail: show ? `${money(gate)} from ${attendance.toLocaleString('en-US')} of ${capacity.toLocaleString('en-US')}` : 'the show did not run',
    },
  ];
  return { finished, won: finished && !folded && goals.every((g) => g.met), goals };
}

/** The office's proposed commission at the announcement (D168): the Heavyweight Championship, crowned on the next Saturday but one. */
export const firstChampionCommission = (): { name: string; crowning: number } => ({ name: FIRST_CHAMPION.name, crowning: FIRST_CHAMPION.crownWeek });

/**
 * The First Champion's verdict from the third Saturday's events and the world after it. Before that week has run (or
 * if the promotion folded), `finished` tells the caller; a fold is a loss.
 */
export function judgeFirstChampion(scenario: ScenarioState, world: World, lastWeekEvents: readonly SimEvent[]): ScenarioVerdict {
  const x = barsOf(FIRST_CHAMPION, world);
  const folded = world.status === 'folded' || !world.promotion;
  const finished = folded || world.week >= scenario.endWeek;
  const title = world.promotion?.title;
  const first = title?.lineage[0];
  const name = (id: string) => world.wrestlers[id]?.ringName ?? world.wrestlers[id]?.name ?? id;
  const titled = lastWeekEvents.filter((e) => (e.type === 'title_defense' && e.payload.holder != null) || (e.type === 'title_change' && e.payload.from != null));
  const bout = titled.at(-1);
  const result = bout ? lastWeekEvents.find((e) => e.type === 'match_result' && e.payload.matchId === bout.payload.matchId && e.day === bout.day) : undefined;
  const stars = (result?.payload.starsDisplay as number | null | undefined) ?? null;
  const show = lastWeekEvents.find((e) => e.type === 'show' && e.payload.kind !== 'loop');
  const attendance = (show?.payload.attendance as number | undefined) ?? 0, capacity = (show?.payload.capacity as number | undefined) ?? 0;
  const share = capacity > 0 ? attendance / capacity : 0;
  const starsOk = stars !== null && stars >= x.defenseStars;
  const cash = world.promotion?.cash ?? 0;
  const goals: GoalResult[] = [
    { id: 'crowned', label: 'Crown the first champion', met: !!first, detail: first ? `${name(first.holder)} won it in week ${calendarWeek(first.won).weekOfYear}` : title ? `the ${title.name} is still vacant` : 'no championship was commissioned' },
    {
      id: 'defense', label: `A title match on the third Saturday rated ${x.defenseStars}★ or better`, met: !!bout && starsOk,
      detail: !bout ? 'no champion defended the title on the third Saturday'
        : `${stars === null ? 'unrated' : `${stars}★`}, ${show ? `${attendance.toLocaleString('en-US')} of ${capacity.toLocaleString('en-US')} (${Math.round(100 * share)}%)` : 'the show did not run'}`,
    },
    { id: 'cash', label: 'More cash than at the takeover', met: !folded && cash > scenario.startCash, detail: `$${Math.round(cash / 100).toLocaleString('en-US')} vs $${Math.round(scenario.startCash / 100).toLocaleString('en-US')}` },
  ];
  return { finished, won: finished && !folded && goals.every((g) => g.met), goals };
}

/**
 * "The Vacant Belt" (D177, docs/STYLE-PLAN.md step 5b, BACKLOG 37's hand-built scenario): Port Quinlan in spring. The
 * territory has had a belt since its first Saturday, and the AI has run it; at the end of March its champion jumps to
 * another office and the title is vacant. The office cut the Saturday price each month to fill the hall, and what the
 * gate took is its own story, told from the books (I245). The player takes over in week 14 with a reliable veteran, a prospect worth
 * building and the booking philosophy chosen at New Game, and has eight weeks and two Saturdays (April's and May's) to
 * crown a champion who draws.
 *
 * Goals, judged once May's Saturday (week 21) has run:
 * - a champion holds the belt;
 * - May's Saturday grosses at least `houseGate`;
 * - the champion's Star Power is at least `starPower`.
 */
export const VACANT_BELT = {
  id: 'vacant-belt',
  title: 'The Vacant Belt',
  startWeek: 14,
  /** The last Saturday the AI books with the old champion (March's) and the week he leaves at the start of. */
  lastReignWeek: 12,
  aprilWeek: 17,
  endWeek: 21,
  /** The bars (calibrated by `sim belt`, D177). */
  houseGate: cents(700_000),
  starPower: 500,
  /** The prospect's career so far: a newcomer by the roster philosophy's measure (under NEWCOMER_MATCHES). */
  prospectMatches: 120,
} as const;

/** The roster's best veteran by Star Power, never the champion who is leaving. */
function beltVeteran(world: World, leaving: string | null): string | undefined {
  const promo = world.promotion!;
  const pool = promo.roster.filter((id) => id !== leaving && world.wrestlers[id]!.status === 'active' && world.wrestlers[id]!.careerMatches >= VETERAN_MATCHES);
  return [...pool].sort((a, b) => world.wrestlers[b]!.starPower - world.wrestlers[a]!.starPower || (a < b ? -1 : 1))[0];
}

/**
 * The Vacant Belt's prospect (D177): a new man from outside, made on his own keyed stream so nothing else in the run
 * moves. A babyface with the Look of a coming star (A−) and room to grow in the ring, a newcomer's short career, and the
 * Star Power of the roster's fourth best: noticed already, worth building, not yet the draw a champion has to be.
 */
export function authorBeltProspect(world: World, endWeek: number = VACANT_BELT.endWeek): { world: World; id: string } {
  const promo = world.promotion!;
  const r = new RngStream(seedIndexedStream(world.identity.seed, 'belt_prospect', 0));
  const id = characterId(world.nextCharacterSeq);
  const names = new Set([...(world.outside?.cast.map(p => p.character.name) ?? []), ...Object.values(world.characters).map((ch) => ch.name), ...world.pastProspects.map((pp) => pp.character.name)]);
  const name = drawName(r, names);
  const p = generateProspect({ id, name, source: 'other', week: world.week }, r);
  const billed = new Set([...(world.outside?.cast.map(p => p.wrestler.ringName ?? p.character.name) ?? []), ...Object.values(world.wrestlers).map((x) => x.ringName ?? x.name), ...world.pastProspects.map((pp) => pp.wrestler.ringName ?? pp.wrestler.name)]);
  const ringName = billedName(r, world.identity.seed, name, 'face', billed).display;
  const sp = promo.roster.filter((x) => world.wrestlers[x]!.status === 'active').map((x) => world.wrestlers[x]!.starPower).sort((a, b) => b - a);
  const starPower = sp[3] ?? sp.at(-1) ?? 0;
  const made = makeSpecialist({ ...p.wrestler, alignment: 'face', ringName }, 'persona', SPECIALIST.A_MINUS);
  const ring = made.grades.physicality;
  const w = Object.freeze({
    ...made,
    grades: Object.freeze({ ...made.grades, physicality: Object.freeze({ ...ring, ceiling: Math.max(ring.ceiling, 80) }) }),
    status: 'active' as const,
    starPower,
    careerMatches: VACANT_BELT.prospectMatches,
    lifetimeAppearances: VACANT_BELT.prospectMatches,
    ...(world.economy ? { deal: dealFor(world.identity.seed, { id, starPower }, p.character, marketOf(world, payrollOf(world.economy)), world.week, endWeek + 1, 1, payrollOf(world.economy)) } : {}),
  });
  const characters = Object.freeze({ ...world.characters, [id]: Object.freeze(p.character) });
  const wrestlers = Object.freeze({ ...world.wrestlers, [id]: w });
  const promotion = Object.freeze({ ...promo, roster: Object.freeze([...promo.roster, id].sort()) });
  const rels = ensureRelationships(new Map(world.relationships.map((x) => [x.key, x] as const)), employees(promotion), characters, wrestlers, world.week, r, new Set([id]));
  return {
    id,
    world: Object.freeze({ ...world, characters, wrestlers, promotion, relationships: Object.freeze([...rels.values()].sort(byKey)), nextCharacterSeq: world.nextCharacterSeq + 1 }),
  };
}

/**
 * Generates the territory with a belt from its first week, plays it on the AI through March's Saturday, has the
 * champion jump to an outside office (he leaves at the start of week 13, and the title is vacated), plays week 13 on
 * the AI, then authors the prospect, makes the veteran reliable, squares the contracts and applies the style.
 */
export function startVacantBelt(identity: RunIdentity, c: Constants, opts: { economy?: Economy; style?: StyleChoice; premises?: boolean | PremiseVersion; townMemory?: boolean; styleFit?: boolean; settledMemory?: boolean | SettledTune; moves?: boolean; halls?: boolean | HallRate; admission?: boolean; finishes?: boolean; feuds?: boolean; promos?: boolean; promoEnds?: boolean } = {}): { world: World; scenario: ScenarioState } {
  const x = VACANT_BELT;
  let world = generateWorld(identity, c, opts.economy ? { economy: opts.economy } : {});
  world = Object.freeze({ ...world, promotion: Object.freeze({ ...world.promotion!, title: newTitle() }) });
  // The AI's big Saturdays with the belt, for the takeover letter: what it charged and what it took.
  const slip: { week: number; price: Cents; gate: Cents; attendance: number; capacity: number }[] = [];
  const run = (to: number) => {
    while (world.week < to && world.status === 'running') {
      const r = tick(world, { constants: c, hooks: DEFAULT_HOOKS });
      world = r.world;
      const show = r.events.find((e) => e.type === 'show' && e.payload.kind !== 'loop');
      const night = show ? r.events.find((e) => e.type === 'night_settled' && e.day === show.day) : undefined;
      if (show && night) slip.push({ week: world.week, price: show.payload.price as Cents, gate: night.payload.gate as Cents, attendance: show.payload.attendance as number, capacity: show.payload.capacity as number });
    }
  };
  run(x.lastReignWeek);
  if (world.status !== 'running' || !world.promotion) throw new Error(`startVacantBelt: seed ${identity.seed} folded before week ${x.startWeek}`);
  // The champion: the AI's, or (if no title match ever had a winner) the roster's biggest star, given the reign.
  let promo = world.promotion;
  let champ = promo.title!.holder;
  if (!champ) {
    champ = [...promo.roster].filter((id) => world.wrestlers[id]!.status === 'active').sort((a, b) => world.wrestlers[b]!.starPower - world.wrestlers[a]!.starPower || (a < b ? -1 : 1))[0]!;
    const t = promo.title!;
    promo = Object.freeze({ ...promo, title: Object.freeze({ ...t, holder: champ, lineage: Object.freeze([...t.lineage, Object.freeze({ holder: champ, won: x.lastReignWeek, day: 'Sat' as const, townId: world.towns[0]!.id, from: null, finish: 'clean' as const, starsRaw: null, defenses: 0 })]) }) });
  }
  // He jumps to an outside office (D157's jump): he leaves at the start of week 13, and the tick vacates the title.
  const ch = world.wrestlers[champ]!;
  const contacts = [...world.contacts].sort((a, b) => (a.id < b.id ? -1 : 1));
  const office = contacts.find((k) => k.ties.some((t) => t.wrestlerId === champ)) ?? contacts[identity.seed % Math.max(1, contacts.length)];
  const leaving = Object.freeze({ ...ch, pendingDeparture: true, leaving: 'jumped' as const, ...(office ? { jumpedTo: office.id } : {}) });
  world = Object.freeze({ ...world, promotion: promo, wrestlers: Object.freeze({ ...world.wrestlers, [champ]: leaving }) });
  run(x.startWeek - 1);
  if (world.status !== 'running' || !world.promotion) throw new Error(`startVacantBelt: seed ${identity.seed} folded before week ${x.startWeek}`);
  if (world.promotion.title?.holder !== null) throw new Error('startVacantBelt: the title is not vacant at the takeover');
  // The veteran: the roster's best, reliable (his Do Business at least the reliable band's edge).
  const veteran = beltVeteran(world, champ);
  if (veteran) {
    const v = world.wrestlers[veteran]!;
    world = Object.freeze({ ...world, wrestlers: Object.freeze({ ...world.wrestlers, [veteran]: Object.freeze({ ...v, doBusiness: Math.max(v.doBusiness, c.RELIABILITY_BAND_HIGH) }) }) });
  }
  const prospect = authorBeltProspect(world);
  world = prospect.world;
  if (world.economy) world = squareDeals(world, x.endWeek);
  world = withStyle(world, opts.style);
  // The premise rules (D178) start with the style rules, where the run is handed over.
  if (opts.premises) world = withPremises(world, opts.premises);
  // The town rules (D182 release 2) start there too.
  if (opts.townMemory) world = withTownMemory(world);
  if (opts.styleFit) world = withStyleFit(world);
  // The settled rules (D187) too.
  if (opts.settledMemory) world = withSettledMemory(world, settledTuneOf(opts.settledMemory));
  // The move rules (D196): a new game of every scenario starts under them (I276); a run in progress keeps its own.
  if (opts.moves) world = withMoves(world);
  // The hall rules (D198): a new game of every scenario rents its halls by their seats (a rate: the harness's).
  if (opts.halls) world = withHalls(world, opts.halls === true ? undefined : opts.halls);
  // The admission rules (D199): Saturday may charge its own price.
  if (opts.admission) world = withAdmission(world);
  if (opts.finishes) world = withFinishes(world);
  if (opts.feuds) world = withFeuds(world);
  if (opts.promos) world = withPromos(world);
  if (opts.promoEnds) world = withPromoEnds(world);
  // The booker has scouted the prospect by the takeover (I245), so the planning view has him and his pairings from the
  // first Office, the veteran's among them; he would otherwise be read only when the first card is booked.
  world = scoutArrival(world, prospect.id);
  if (world.wrestlers[prospect.id]!.careerMatches >= NEWCOMER_MATCHES) throw new Error('startVacantBelt: the prospect is not a newcomer');
  return {
    world,
    scenario: { id: x.id, seed: identity.seed, startWeek: x.startWeek, endWeek: x.endWeek, startCash: world.promotion!.cash, departed: champ, ...(office ? { departedTo: office.office } : {}), ...(veteran ? { veteran } : {}), prospect: prospect.id, slip: Object.freeze(slip.filter((n) => n.week <= x.lastReignWeek).map((n) => Object.freeze(n))) },
  };
}

/**
 * A number against a threshold, rounded as usual unless rounding would hide a miss (I245): 499.6 against 500 reads
 * "499.6, 0.4 short of 500", never "500".
 */
export function belowLine(v: number, target: number, fmt: (x: number) => string, fine: (x: number) => string): string {
  return v < target && fmt(v) === fmt(target) ? `${fine(v)}, ${fine(target - v)} short of ${fmt(target)}` : fmt(v);
}

/**
 * The booker's records for a wrestler new to the roster (I245): his grades, then his pairings with everyone active, in
 * the relationships' order, drawn on the belief stream as the tick would draw them at his first booking. Records the
 * booker already holds are kept, so it draws only what is missing.
 */
export function scoutArrival(world: World, id: string): World {
  const p = world.promotion!, booker = p.staff.booker;
  const active = (x: string) => world.wrestlers[x]?.status === 'active' && p.roster.includes(x);
  const { world: out, result } = withRng(world, (rng) => {
    const book = new EstimateBook(world.estimates, rng.belief);
    estimateGrades(book, booker.id, world.wrestlers[id]!, booker.grades.talentEvaluation / 100);
    for (const r of world.relationships) if (r.heat && (r.a === id || r.b === id) && active(r.a) && active(r.b)) estimateHeatBase(book, booker.id, r, booker.grades.matchMaking);
    return book.snapshot();
  });
  return Object.freeze({ ...out, estimates: result });
}

/**
 * The Vacant Belt's verdict (D177) from May's Saturday's events and the world after it: a champion holds the belt, the
 * show grossed `houseGate`, and the champion's Star Power is at least `starPower`. A fold is a loss.
 */
export function judgeVacantBelt(scenario: ScenarioState, world: World, lastWeekEvents: readonly SimEvent[]): ScenarioVerdict {
  const x = VACANT_BELT;
  const folded = world.status === 'folded' || !world.promotion;
  const finished = folded || world.week >= scenario.endWeek;
  const title = world.promotion?.title;
  const holder = title?.holder ?? null;
  const reign = holder ? title!.lineage.at(-1) : undefined;
  const name = (id: string) => world.wrestlers[id]?.ringName ?? world.wrestlers[id]?.name ?? id;
  const show = lastWeekEvents.find((e) => e.type === 'show' && e.payload.kind !== 'loop');
  const settled = show ? lastWeekEvents.find((e) => e.type === 'night_settled' && e.day === show.day) : undefined;
  const gate = (settled?.payload.gate as number | undefined) ?? 0;
  const attendance = (show?.payload.attendance as number | undefined) ?? 0, capacity = (show?.payload.capacity as number | undefined) ?? 0;
  const sp = holder ? world.wrestlers[holder]?.starPower ?? 0 : 0;
  const money = (v: number) => `$${Math.round(v / 100).toLocaleString('en-US')}`;
  const cents = (v: number) => `$${(v / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const one = (v: number) => String(Math.round(v)), tenth = (v: number) => (Math.round(v * 10) / 10).toFixed(1);
  // A belt that changed hands in the run (April's champion beaten in May): the finale credits the whole story.
  const inRun = reign && reign.won >= scenario.startWeek ? title!.lineage.filter((r) => r.won >= scenario.startWeek) : [];
  const chain = inRun.length > 1 ? `, after ${inRun.slice(0, -1).map((r) => `${name(r.holder)} (week ${calendarWeek(r.won).weekOfYear})`).join(' and ')}` : '';
  const goals: GoalResult[] = [
    { id: 'crowned', label: `Crown a new champion`, met: !folded && !!holder, detail: holder ? `${name(holder)} won it in week ${calendarWeek(reign!.won).weekOfYear}${chain}` : `the ${title?.name ?? 'title'} is still vacant` },
    { id: 'gate', label: `May's Saturday grosses ${money(x.houseGate)} or more`, met: !!show && gate >= x.houseGate, detail: show ? `${belowLine(gate, x.houseGate, money, cents)} from ${attendance.toLocaleString('en-US')} of ${capacity.toLocaleString('en-US')}` : 'the show did not run' },
    { id: 'star', label: `A champion with Drawing Power ${x.starPower} or more`, met: !!holder && sp >= x.starPower, detail: holder ? `${name(holder)}: ${belowLine(sp, x.starPower, one, tenth)}` : 'no champion' },
  ];
  return { finished, won: finished && !folded && goals.every((g) => g.met), goals };
}

/**
 * "Three Saturdays" (D192, docs/THREE-SATURDAYS-PLAN.md): a nationally known wrestler's tour has a gap, and his manager
 * offers Port Quinlan three Saturdays in a row. The player takes over in early summer (week 23) with the territory's
 * veteran champion and a face prospect, chooses where the three dates run (Port Quinlan unless moved; June's big show is
 * the first of them, moved to its town), and runs one more Saturday after he leaves (week 28). His terms are a guarantee
 * plus a share of each date's gate above a line, or the manager's one counteroffer.
 *
 * Judged once the final Saturday has run; each ending met is named, and the run is won if at least one is:
 * - money: his dates' net to the office after his cut beats three full Port Quinlan Saturdays at the takeover's price,
 *   without him, by `money` or more;
 * - a local star: a local in the final Saturday's main event who faced him on one of his dates has gained `starGain`
 *   Star Power or more since the takeover, before a house of `starHouse`;
 * - a town: one of his dates was in Millbrook, and the final Saturday is in Millbrook before a house of `townHouse`.
 */
export const THREE_SATURDAYS = {
  id: 'three-saturdays',
  title: 'Three Saturdays',
  startWeek: 23,
  /** His three dates, in a row; June's big show (week 25) is the first. */
  dates: [25, 26, 27] as readonly number[],
  /** The Saturday after he leaves. */
  endWeek: 28,
  /** Millbrook, the second town: the town ending's. */
  townIndex: 1,
  /**
   * The telegram's terms and the manager's counteroffer (`sim saturdays`): a share of each date's gate above a full
   * Port Quinlan house at the old price, so his cut grows only with what a raised price brings in; the counter trades
   * the guarantee for a larger share.
   */
  deal: { guarantee: cents(100_000), share: 0.15, over: cents(700_000) } as AttractionDeal,
  counter: { guarantee: cents(25_000), share: 0.3, over: cents(700_000) } as AttractionDeal,
  /** His lift to a show's appeal: a national name (the touring giant's is ATTRACTION_APPEAL, 0.125). */
  appeal: 1.5,
  /** What the manager reads before putting a local over, and his fee for it. */
  manager: { house: 3_500, stars: 1.6, fee: cents(50_000) } as ManagerBars,
  /** His Star Power over the roster's best, and his career. */
  starPowerOverBest: 1.35,
  careerMatches: 1_200,
  /** The endings' bars (`sim saturdays`): money over three full houses without him, a local's Star Power gained. */
  money: cents(200_000),
  starGain: 10,
  starHouse: 3_000,
  townHouse: 2_100,
  /**
   * The bars under the hall rules (D198, `sim saturdays --halls on|off`): with no share of the gate to the hall, a raised
   * price keeps more of his dates' gates than of the line's, so the money ending asks $4,500; Millbrook's ending asks 2,200.
   */
  withHalls: { money: cents(450_000), townHouse: 2_200 },
  /**
   * Under the admission rules too (D199, `sim saturdays --admission on|off`): his dates go at Saturday's own price, and
   * the AI owner prices a town's Saturday on that town's last two, so Millbrook's final Saturday draws fewer at a price
   * of its own; 2,000 set the town ending back to its old rate. Under 0.55.0 Millbrook's price comes from its own last
   * Saturdays and its final house is fuller (the best route 80% at 2,000); 2,350 sets it back to 48% (I293). The money and
   * star bars hold.
   */
  withAdmission: { townHouse: 2_350 },
  /**
   * A new game's bars under the finishes rules too (D207, `sim saturdays --finishes on|off`): the best Millbrook route meets
   * 2,350 on 15 of 25 against 12 without them; 2,400 sets it back to 13. The money and star bars hold (I306).
   */
  withFinishes: { townHouse: 2_400 },
} as const;

/**
 * The visiting star (D192): a new man on his own keyed stream, so nothing else in the run moves. Star Power well above
 * the roster's best; a heel or a face by the seed; Look A−; Ring and Talk good but not the best in the building (each
 * the roster's third best), so the critic doesn't do the selling for him. His record carries the three dates, his lift,
 * the telegram's terms, the counteroffer and what his manager reads.
 */
export function authorVisitor(world: World): { world: World; id: string } {
  const x = THREE_SATURDAYS;
  const promo = world.promotion!;
  const r = new RngStream(seedIndexedStream(world.identity.seed, 'visitor', 0));
  const id = characterId(world.nextCharacterSeq);
  const names = new Set([...(world.outside?.cast.map(p => p.character.name) ?? []), ...Object.values(world.characters).map((ch) => ch.name), ...world.pastProspects.map((pp) => pp.character.name)]);
  const name = drawName(r, names);
  const p = generateProspect({ id, name, source: 'other', week: world.week }, r);
  const alignment = r.nextFloat() < 0.6 ? 'heel' as const : 'face' as const;
  const billed = new Set([...(world.outside?.cast.map(p => p.wrestler.ringName ?? p.character.name) ?? []), ...Object.values(world.wrestlers).map((w) => w.ringName ?? w.name), ...world.pastProspects.map((pp) => pp.wrestler.ringName ?? pp.wrestler.name)]);
  const ringName = billedName(r, world.identity.seed, name, alignment, billed).display;
  const active = promo.roster.filter((w) => world.wrestlers[w]!.status === 'active').map((w) => world.wrestlers[w]!);
  const third = (g: 'physicality' | 'storytelling') => [...active.map((w) => w.grades[g].value)].sort((a, b) => b - a)[2] ?? 60;
  const made = makeSpecialist({ ...p.wrestler, alignment, ringName }, 'persona', SPECIALIST.A_MINUS);
  const held = (g: 'physicality' | 'storytelling') => { const v = third(g); return Object.freeze({ value: v, floor: Math.min(made.grades[g].floor, v), ceiling: Math.max(made.grades[g].ceiling, v) }); };
  const best = Math.max(0, ...active.map((w) => w.starPower));
  const attraction: Attraction = Object.freeze({
    hook: 'a national star on a three-week tour', from: x.dates[0]!, to: x.dates.at(-1)!, dates: x.dates.length, appeal: x.appeal,
    deal: x.deal, counter: x.counter, manager: x.manager,
  });
  const w = Object.freeze({
    ...made,
    grades: Object.freeze({ ...made.grades, physicality: held('physicality'), storytelling: held('storytelling') }),
    status: 'active' as const,
    starPower: Math.round(best * x.starPowerOverBest),
    careerMatches: x.careerMatches,
    lifetimeAppearances: x.careerMatches,
    attraction,
  });
  const characters = Object.freeze({ ...world.characters, [id]: Object.freeze(p.character) });
  const wrestlers = Object.freeze({ ...world.wrestlers, [id]: w });
  const promotion = Object.freeze({ ...promo, roster: Object.freeze([...promo.roster, id].sort()) });
  const rels = ensureRelationships(new Map(world.relationships.map((k) => [k.key, k] as const)), employees(promotion), characters, wrestlers, world.week, r, new Set([id]));
  return {
    id,
    world: Object.freeze({ ...world, characters, wrestlers, promotion, relationships: Object.freeze([...rels.values()].sort(byKey)), nextCharacterSeq: world.nextCharacterSeq + 1 }),
  };
}

/** His dates and the final Saturday, all in Port Quinlan until the player moves them (D192). */
export const threeSaturdaysCalendar = (): readonly AddedSaturday[] =>
  Object.freeze([...THREE_SATURDAYS.dates, THREE_SATURDAYS.endWeek].map((week) => Object.freeze({ week, townIndex: 0 })));

/**
 * Generates the territory with a belt from its first week and plays it on the AI to the takeover (week 23 next). The
 * champion is the AI's (or, if no title match ever had a winner, the roster's biggest star); then the contracts are
 * squared, the prospect and the visiting star are authored, and the Saturdays are scheduled.
 */
export function startThreeSaturdays(identity: RunIdentity, c: Constants, opts: { economy?: Economy; style?: StyleChoice; premises?: boolean | PremiseVersion; townMemory?: boolean; styleFit?: boolean; settledMemory?: boolean | SettledTune; moves?: boolean; halls?: boolean | HallRate; admission?: boolean; finishes?: boolean; feuds?: boolean; promos?: boolean; promoEnds?: boolean } = {}): { world: World; scenario: ScenarioState } {
  const x = THREE_SATURDAYS;
  let world = generateWorld(identity, c, opts.economy ? { economy: opts.economy } : {});
  world = Object.freeze({ ...world, promotion: Object.freeze({ ...world.promotion!, title: newTitle() }) });
  while (world.week < x.startWeek - 1 && world.status === 'running') world = tick(world, { constants: c, hooks: DEFAULT_HOOKS }).world;
  if (world.status !== 'running' || !world.promotion) throw new Error(`startThreeSaturdays: seed ${identity.seed} folded before week ${x.startWeek}`);
  let promo = world.promotion;
  let champ = promo.title!.holder;
  if (!champ) {
    champ = [...promo.roster].filter((id) => world.wrestlers[id]!.status === 'active').sort((a, b) => world.wrestlers[b]!.starPower - world.wrestlers[a]!.starPower || (a < b ? -1 : 1))[0]!;
    const t = promo.title!;
    promo = Object.freeze({ ...promo, title: Object.freeze({ ...t, holder: champ, lineage: Object.freeze([...t.lineage, Object.freeze({ holder: champ, won: world.week, day: 'Sat' as const, townId: world.towns[0]!.id, from: null, finish: 'clean' as const, starsRaw: null, defenses: 0 })]) }) });
    world = Object.freeze({ ...world, promotion: promo });
  }
  if (world.economy) world = squareDeals(world, x.endWeek);
  const prospect = authorBeltProspect(world, x.endWeek);
  world = prospect.world;
  const visitor = authorVisitor(world);
  world = Object.freeze({ ...visitor.world, saturdays: threeSaturdaysCalendar() });
  world = withStyle(world, opts.style);
  if (opts.premises) world = withPremises(world, opts.premises);
  if (opts.townMemory) world = withTownMemory(world);
  if (opts.styleFit) world = withStyleFit(world);
  if (opts.settledMemory) world = withSettledMemory(world, settledTuneOf(opts.settledMemory));
  // The move rules (D196): a new game of every scenario starts under them (I276); a run in progress keeps its own.
  if (opts.moves) world = withMoves(world);
  // The hall rules (D198): a new game of every scenario rents its halls by their seats (a rate: the harness's).
  if (opts.halls) world = withHalls(world, opts.halls === true ? undefined : opts.halls);
  // The admission rules (D199): Saturday may charge its own price.
  if (opts.admission) world = withAdmission(world);
  if (opts.finishes) world = withFinishes(world);
  if (opts.feuds) world = withFeuds(world);
  if (opts.promos) world = withPromos(world);
  if (opts.promoEnds) world = withPromoEnds(world);
  // The booker has scouted both new men by the takeover (I245).
  world = scoutArrival(scoutArrival(world, prospect.id), visitor.id);
  const takeoverStarPower = Object.freeze(Object.fromEntries(world.promotion!.roster.filter((id) => id !== visitor.id).map((id) => [id, world.wrestlers[id]!.starPower])));
  return {
    world,
    scenario: { id: x.id, seed: identity.seed, startWeek: x.startWeek, endWeek: x.endWeek, startCash: world.promotion!.cash, visitor: visitor.id, champion: champ, prospect: prospect.id, without: fullSaturday(world, c), takeoverStarPower, takeoverPrice: world.promotion!.saturdayPrice ?? world.promotion!.ticketPrice },
  };
}

/** What one full Port Quinlan Saturday nets at the current price, before production and travel: the gate and
 * concessions less the payoffs and the rent (D192's line for the money ending). */
function fullSaturday(world: World, c: Constants): Cents {
  const promo = world.promotion!;
  const rev = showRevenue({ attendance: world.towns[0]!.capacity, ticketPrice: promo.saturdayPrice ?? promo.ticketPrice }, c);
  return cents(rev.gate + rev.concessions - payoffPool(rev.gate, payoffDialForArchetype(promo.staff.owner.archetype), c, promo.staff.owner.grades.negotiation) - rent(rev.gate, c, hallFee(world.halls, world.towns[0]!.capacity)));
}

/** One of his dates as the office's books read it (D192): the Saturday's net after his cut. */
export interface VisitorDate { readonly week: number; readonly townId: string; readonly attendance: number; readonly gate: Cents; readonly fee: Cents; readonly net: Cents }

/** His dates from the books (the last eight weeks): the Saturday's gate and concessions, less the payoffs, the rent and his fee. */
export function visitorDates(world: World, id: string): VisitorDate[] {
  const a = world.wrestlers[id]?.attraction;
  if (!a?.deal) return [];
  return (a.worked ?? []).flatMap((week) => {
    const show = world.history.find((h) => h.week === week)?.shows.find((sh) => sh.kind !== 'loop');
    if (!show) return [];
    const fee = cents(attractionFee(a.deal!, show.gate) + (a.lossAgreed?.week === week ? a.lossAgreed.fee : 0));
    return [{ week, townId: show.townId, attendance: show.attendance, gate: show.gate, fee, net: cents(show.gate + show.concessions - show.payoffPool - show.rent - fee) }];
  });
}

/**
 * Three Saturdays' verdict (D192) once the final Saturday has run: each ending (money, a local star, a town), met ones
 * first. Won when at least one is met; a fold is a loss.
 */
export function judgeThreeSaturdays(scenario: ScenarioState, world: World, lastWeekEvents: readonly SimEvent[]): ScenarioVerdict {
  const x = barsOf(THREE_SATURDAYS, world);
  const folded = world.status === 'folded' || !world.promotion;
  const finished = folded || world.week >= scenario.endWeek;
  const name = (id: string) => world.wrestlers[id]?.ringName ?? world.wrestlers[id]?.name ?? id;
  const money = (v: number) => `${v < 0 ? '−' : ''}$${Math.round(Math.abs(v) / 100).toLocaleString('en-US')}`;
  const dates = scenario.visitor ? visitorDates(world, scenario.visitor) : [];
  const net = dates.reduce((s, d) => s + d.net, 0);
  const without = (scenario.without ?? 0) * x.dates.length;
  const show = lastWeekEvents.find((e) => e.type === 'show' && e.payload.kind !== 'loop');
  const house = (show?.payload.attendance as number | undefined) ?? 0;
  const main = show ? lastWeekEvents.filter((e) => e.type === 'match_result' && e.payload.cardId === show.payload.cardId).sort((a, b) => (b.payload.index as number) - (a.payload.index as number))[0] : undefined;
  // The local in the main event who faced him on one of his dates and gained the most since the takeover.
  const gain = (id: string) => (world.wrestlers[id]?.starPower ?? 0) - (scenario.takeoverStarPower?.[id] ?? world.wrestlers[id]?.starPower ?? 0);
  const faced = new Set((scenario.visitor ? world.wrestlers[scenario.visitor]?.attraction?.met ?? [] : []).map((m) => m.id));
  const headliner = main ? [...main.participants].filter((id) => id !== scenario.visitor && faced.has(id)).sort((a, b) => gain(b) - gain(a) || (a < b ? -1 : 1))[0] : undefined;
  const sp = headliner ? world.wrestlers[headliner]?.starPower ?? 0 : 0;
  const up = headliner ? gain(headliner) : 0;
  const signed = (v: number) => `${v < 0 ? '−' : '+'}${Math.round(Math.abs(v))}`;
  const town = world.towns[x.townIndex];
  const wentThere = !!town && dates.some((d) => d.townId === town.id);
  const finalThere = !!town && show?.payload.townId === town.id;
  const vp = pronounsOf(scenario.visitor ? world.characters[scenario.visitor] : undefined);
  const goals: GoalResult[] = [
    { id: 'money', label: `${vp.His} dates net ${money(x.money)} more after ${vp.his} cut than ${x.dates.length} full houses without ${vp.him}`, met: !folded && dates.length > 0 && net - without >= x.money, detail: dates.length ? `${money(net)} from ${dates.length} date${dates.length === 1 ? '' : 's'} before production and travel, against ${money(without)} without him (${net >= without ? '+' : '−'}${money(Math.abs(net - without))})` : 'he worked no dates' },
    { id: 'star', label: `A local who faced ${vp.him} gains ${x.starGain} points of Drawing Power since the takeover and headlines before ${x.starHouse.toLocaleString('en-US')}`, met: !folded && !!headliner && up >= x.starGain && house >= x.starHouse, detail: headliner ? `${name(headliner)}: ${signed(up)} Drawing Power (now ${Math.round(sp)}), before ${house.toLocaleString('en-US')}` : show ? `no one who faced ${vp.him} is in the main event` : 'the final Saturday did not run' },
    { id: 'town', label: `A ${town?.name ?? 'second'} Saturday of its own, ${x.townHouse.toLocaleString('en-US')} or more`, met: !folded && wentThere && finalThere && house >= x.townHouse, detail: !wentThere ? `none of ${vp.his} dates was in ${town?.name ?? 'the second town'}` : finalThere ? `${house.toLocaleString('en-US')} in ${town!.name}` : `the final Saturday wasn't in ${town!.name}` },
  ];
  const ordered = [...goals.filter((g) => g.met), ...goals.filter((g) => !g.met)];
  return { finished, won: finished && !folded && goals.some((g) => g.met), goals: ordered };
}

/**
 * "The Television Bids" (D197, docs/TV-BIDS-PLAN.md): Channel 6 renewed, and two networks want the telecast. The
 * territory is Road to December's, played on the AI from week 1 with Channel 6 on Wrestling on Channel 6's dates; its
 * station renews (authored: as if the player had won that scenario) and its season runs past the Classic. The letters
 * come in `letters`; the office answers by the end of `deadline` (`sim/bids.ts`). The run ends at the December Classic.
 *
 * Judged at the Classic; each ending met is named, best first, and the run is won if at least one is, with the Classic's
 * gate at `classicFloor` times its line or better (the home gate the deal mustn't cost): the line is a full Classic at
 * the ticket price when the letters came, so the floor asks for a raised price the hall still fills, and a broadcast
 * that gave away what the hall was selling lowers the price it will bear:
 * - money: the office's net over the run, with the deal's guaranteed weeks after it, is `money` or more;
 * - a face across the towns: one wrestler known (`faceRecognition` or more) in `faceTowns` towns besides Port Quinlan;
 * - a new market: the new market's Saturday drew `marketHouse` or more.
 */
export const TV_BIDS = {
  id: 'tv-bids',
  title: 'The Television Bids',
  startWeek: 40,
  /** The letters, and the last week to answer them. */
  letters: 40,
  deadline: 41,
  endWeek: 51,
  /** Channel 6's renewed season runs to here: past the Classic, so its next verdict falls outside the run. */
  localUntil: 52,
  /**
   * The endings' bars (`sim bids`, I278): the net a quarter of Channel 6's seeds reach, a face the hour makes when it
   * builds one, the new market's house when the broadcast shows it the card's stars, and the Classic's gate.
   */
  money: cents(2_800_000),
  faceRecognition: 0.45,
  faceTowns: 3,
  marketHouse: 1_800,
  /**
   * Under the admission rules too (D199, `sim bids --admission on|off`): the new market's crowd answers to price like any
   * town's, and its Saturday goes at Saturday's price; 1,300 sets the market ending back to its old rate.
   */
  withAdmission: { marketHouse: 1_300 },
  /** Under the feud rules too (D209): Easy's `advice` won 32 of 40 at $28,000 against 36 without them; at $26,000, 34. */
  withFeuds: { money: cents(2_600_000) },
  /**
   * Under the promo ends too (D218): the closer's crowds add to the office's net, and Easy's `advice` won 34 of 40 at
   * $26,000 against 33 without them; at $26,500, 33.
   */
  withPromoEnds: { money: cents(2_650_000) },
  classicMoney: { net: cents(2_550_000), extra: cents(50_000) },
  /** The Classic's gate over its line (a full house at the letters' price). */
  classicFloor: 1,
} as const;

/** Channel 6 renewed, its season running to TV_BIDS.localUntil and rolling on from there (D197's authored start). */
function renewedLocal(tv: Television): Television {
  const reviews = tv.reviews.map((r) => (r.kind === 'renewal' && !r.ok ? Object.freeze({ ...r, ok: true }) : r));
  return Object.freeze({ ...tv, status: 'renewed' as const, until: Math.max(tv.until, TV_BIDS.localUntil), rolling: true as const, reviews: Object.freeze(reviews) });
}

/**
 * Generates the territory with Channel 6 on Wrestling on Channel 6's dates and plays it on the AI (the booker choosing
 * each broadcast) until week 40 is next. Channel 6 renews whatever its audience (the scenario's premise); then the
 * contracts are squared, the new market is placed outside the circuit, and the letters are on the desk.
 */
export function startTelevisionBids(identity: RunIdentity, c: Constants, opts: { legacyMoney?: boolean; economy?: Economy; style?: StyleChoice; premises?: boolean | PremiseVersion; townMemory?: boolean; styleFit?: boolean; settledMemory?: boolean | SettledTune; moves?: boolean; halls?: boolean | HallRate; admission?: boolean; presence?: boolean; finishes?: boolean; feuds?: boolean; promos?: boolean; promoEnds?: boolean } = {}): { world: World; scenario: ScenarioState } {
  const x = TV_BIDS, ch6 = CHANNEL_SIX;
  let world = generateWorld(identity, c, opts.economy ? { economy: opts.economy } : {});
  if (!world.promotion) throw new Error('startTelevisionBids: no promotion');
  const tv = openTelevision({ station: channelSix(world.towns.map((t) => t.id)), offered: ch6.offerWeek, from: ch6.pilotWeek, review: ch6.reviewWeek, decide: ch6.decideWeek, until: ch6.endWeek, production: ch6.production, pilotFee: ch6.pilotFee, fee: ch6.fee });
  world = Object.freeze({ ...world, tv });
  while (world.week < x.startWeek - 1 && world.status === 'running') {
    world = tick(world, { constants: c, hooks: DEFAULT_HOOKS }).world;
    // The station renews at its decision (authored), so the signal stays on through the autumn.
    if (world.tv && world.week >= ch6.decideWeek && world.tv.status !== 'renewed') world = Object.freeze({ ...world, tv: renewedLocal(world.tv) });
  }
  if (world.status !== 'running' || !world.promotion) throw new Error(`startTelevisionBids: seed ${identity.seed} folded before week ${x.startWeek}`);
  world = Object.freeze({ ...world, tv: renewedLocal(world.tv!) });
  if (world.economy) world = squareDeals(world, x.endWeek);
  const market = Object.freeze({ ...MARKET_TOWN, buzz: 0, popularity: 50, reputation: 50 });
  world = Object.freeze({ ...world, market, bids: openBids(world.towns.map((t) => t.id), market.id, x.letters, x.deadline, x.endWeek) });
  world = withStyle(world, opts.style);
  if (opts.premises) world = withPremises(world, opts.premises);
  if (opts.townMemory) world = withTownMemory(world);
  if (opts.styleFit) world = withStyleFit(world);
  if (opts.settledMemory) world = withSettledMemory(world, settledTuneOf(opts.settledMemory));
  // The move rules (D196): a new game of every scenario starts under them (I276); a run in progress keeps its own.
  if (opts.moves) world = withMoves(world);
  // The hall rules (D198): a new game of every scenario rents its halls by their seats (a rate: the harness's).
  if (opts.halls) world = withHalls(world, opts.halls === true ? undefined : opts.halls);
  // The admission rules (D199): Saturday may charge its own price.
  if (opts.admission) world = withAdmission(world);
  if (opts.finishes) world = withFinishes(world);
  if (opts.feuds) world = withFeuds(world);
  if (opts.promos) world = withPromos(world);
  if (opts.promoEnds) world = withPromoEnds(world);
  if (opts.presence) world = withPresence(world);
  const classicLine = cents(world.towns[0]!.capacity * (world.promotion!.saturdayPrice ?? world.promotion!.ticketPrice));
  return { world, scenario: { id: x.id, seed: identity.seed, startWeek: x.startWeek, endWeek: x.endWeek, startCash: world.promotion!.cash, classicLine,
    ...(opts.legacyMoney ? {} : { moneyGate: cents(Math.round(x.classicFloor * classicLine) + x.classicMoney.extra) }) } };
}

export function bidsBars(sc: ScenarioState, world: World) {
  const bars = barsOf(TV_BIDS, world);
  return sc.moneyGate === undefined ? bars : { ...bars, money: TV_BIDS.classicMoney.net, moneyGate: sc.moneyGate };
}

/** The Classic's common floor, from the line recorded at the start. */
export function classicFloorGate(scenario: ScenarioState): Cents {
  return cents(Math.round(TV_BIDS.classicFloor * (scenario.classicLine ?? 0)));
}

/** The wrestler known in the most circuit towns besides the first (D197's face ending): his towns at `bar` or better. */
export function bestKnown(world: World, bar: number): { id: string; towns: string[] } | null {
  const rec = world.tv?.recognition ?? {};
  const away = world.towns.slice(1).map((t) => t.id);
  let best: { id: string; towns: string[]; sum: number } | null = null;
  for (const id of Object.keys(rec).sort()) {
    const towns = away.filter((t) => (rec[id]![t] ?? 0) >= bar);
    const sum = away.reduce((a, t) => a + (rec[id]![t] ?? 0), 0);
    if (!best || towns.length > best.towns.length || (towns.length === best.towns.length && sum > best.sum)) best = { id, towns, sum };
  }
  return best && { id: best.id, towns: best.towns };
}

/**
 * The Television Bids' verdict (D197) once the Classic has run: the endings met first (money, a face across the towns,
 * a new market), then the home floor every ending needs. Won when the floor holds and at least one ending is met; a
 * fold is a loss.
 */
export function judgeTelevisionBids(scenario: ScenarioState, world: World, lastWeekEvents: readonly SimEvent[]): ScenarioVerdict {
  const x = bidsBars(scenario, world);
  const folded = world.status === 'folded' || !world.promotion;
  const finished = folded || world.week >= scenario.endWeek;
  const money = (v: number) => `${v < 0 ? '−' : ''}$${Math.round(Math.abs(v) / 100).toLocaleString('en-US')}`;
  const name = (id: string) => world.wrestlers[id]?.ringName ?? world.wrestlers[id]?.name ?? id;
  const show = lastWeekEvents.find((e) => e.type === 'show' && e.payload.kind === 'tentpole');
  const attendance = (show?.payload.attendance as number | undefined) ?? 0, capacity = (show?.payload.capacity as number | undefined) ?? 0;
  const price = (show?.payload.price as number | undefined) ?? 0;
  const gate = Math.round(attendance * price), bar = classicFloorGate(scenario);
  const home = !folded && !!show && gate >= bar;
  const after = guaranteedAfter(world.tv, scenario.endWeek);
  const run = (world.promotion?.cash ?? 0) - scenario.startCash;
  const net = run + after.net;
  const face = bestKnown(world, x.faceRecognition);
  const townName = (id: string) => world.towns.find((t) => t.id === id)?.name ?? id;
  const mk = world.bids?.market, market = world.market;
  const marketShow = mk && market ? world.history.find((h) => h.week === mk.week)?.shows.find((sh) => sh.townId === market.id) : undefined;
  const goals: GoalResult[] = [
    { id: 'money', label: `The deal nets ${money(x.money)} or more, its guaranteed weeks counted${scenario.moneyGate ? `, and the Classic grosses at least ${money(scenario.moneyGate)}` : ''}`,
      met: home && net >= x.money && gate >= (scenario.moneyGate ?? 0),
      detail: `${money(run)} over the run${after.weeks ? `, and ${money(after.net)} from ${after.weeks} guaranteed week${after.weeks === 1 ? '' : 's'} after it` : ''}: ${money(net)}` },
    { id: 'face', label: `A wrestler known in ${x.faceTowns} towns besides ${world.towns[0]?.name ?? 'the home town'}`, met: home && !!face && face.towns.length >= x.faceTowns,
      detail: face && face.towns.length ? `${name(face.id)}, known in ${face.towns.map(townName).join(', ')}` : 'no one is known away from home' },
    { id: 'market', label: `A Saturday in ${market?.name ?? 'the new market'} draws ${x.marketHouse.toLocaleString('en-US')} or more`, met: home && !!marketShow && marketShow.attendance >= x.marketHouse,
      detail: !mk ? `no Saturday was booked in ${market?.name ?? 'the new market'}` : marketShow ? `${marketShow.attendance.toLocaleString('en-US')} of ${marketShow.capacity.toLocaleString('en-US')}` : 'the Saturday did not run' },
  ];
  const ordered = [...goals.filter((g) => g.met), ...goals.filter((g) => !g.met)];
  const cost = (v: number) => `$${(v / 100).toFixed(2)}`;
  const floor: GoalResult = { id: 'house', label: `The Classic grosses ${money(bar)} or more (every ending needs it)`, met: home,
    detail: show ? `${money(gate)} from ${attendance.toLocaleString('en-US')} of ${capacity.toLocaleString('en-US')} at ${cost(price)}; a full house at week ${x.startWeek}'s price was ${money(scenario.classicLine ?? 0)}` : 'the Classic did not run' };
  return { finished, won: finished && !folded && home && goals.some((g) => g.met), goals: [...ordered, floor] };
}

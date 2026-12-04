import type { Constants } from '@payoff/constants';
import { cents, type Cents } from '../core/money';
import { dealFor, isShort, marketOf, nextSigning, payrollOf, shortfall, worthOf } from '../econ/payroll';
import { calendarWeek } from '../sim/calendar';
import type { SimEvent } from '../sim/events';
import { DEFAULT_HOOKS } from '../sim/hooks';
import { tick } from '../sim/tick';
import { generateWorld } from '../gen/world';
import type { RunIdentity } from '../model/run-identity';
import type { Economy, World } from '../model/world';
import { SPECIALIST, makeSpecialist } from '../gen/specialist';

/**
 * "Road to December", the first playable scenario (D102 E2, D113): the player takes over a 1950s promotion at the start
 * of week 40, commits the December event budget, builds a feud through the October and November big shows, and blows it
 * off at the tentpole (week 51). The territory runs on the real AI until then.
 *
 * Goals, judged once the tentpole has run:
 * - the tentpole has a planned blowoff that rates BLOWOFF_STARS or better (the official rating, revealed at the end);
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
} as const;

export interface ScenarioState {
  /** Road to December's id, or another scenario's (the page's sandbox, D135). */
  readonly id: string;
  /** Road to December's opening (D164): 2 has its authored specialist; absent on runs opened before it (opening 1). */
  readonly opening?: number;
  /** Road's authored specialist (opening 2), by id. */
  readonly specialist?: string;
  readonly seed: number;
  readonly startWeek: number;
  readonly endWeek: number;
  readonly startCash: Cents;
}

/**
 * Road to December's openings (D164): 1 is the territory as the AI left it; 2 adds the authored specialist. A run keeps
 * the opening it started with, so a rebuild sets up the same roster; a new run opens on ROAD_OPENING.
 */
export const ROAD_OPENINGS: readonly number[] = [1, 2];
export const ROAD_OPENING = 2;

/** Generates the territory and plays it on the AI until the player's first week (40) is next. */
export function startRoadToDecember(identity: RunIdentity, c: Constants, opts: { economy?: Economy; opening?: number } = {}): { world: World; scenario: ScenarioState } {
  const opening = opts.opening ?? ROAD_OPENING;
  if (!ROAD_OPENINGS.includes(opening)) throw new Error(`startRoadToDecember: this engine has no opening ${opening}`);
  let world = generateWorld(identity, c, opts.economy ? { economy: opts.economy } : {});
  while (world.week < ROAD_TO_DECEMBER.startWeek - 1 && world.status === 'running') world = tick(world, { constants: c, hooks: DEFAULT_HOOKS }).world;
  if (world.status !== 'running' || !world.promotion) throw new Error(`startRoadToDecember: seed ${identity.seed} folded before week ${ROAD_TO_DECEMBER.startWeek}`);
  // The specialist first, so the office's deals price him as the proven name he is.
  const authored = opening >= 2 ? authorRoadSpecialist(world) : null;
  if (authored) world = authored.world;
  if (world.economy) world = authorRoadDeals(world);
  return {
    world,
    scenario: {
      id: ROAD_TO_DECEMBER.id, seed: identity.seed, startWeek: ROAD_TO_DECEMBER.startWeek, endWeek: ROAD_TO_DECEMBER.endWeek, startCash: world.promotion!.cash,
      ...(opening >= 2 ? { opening } : {}), ...(authored ? { specialist: authored.id } : {}),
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
  const promo = world.promotion!;
  const t = payrollOf(world.economy!);
  const market = marketOf(world, t), seed = world.identity.seed;
  const star = roadStar(world);
  const wrestlers = { ...world.wrestlers };
  let k = 0;
  for (const id of [...promo.roster].sort()) {
    const w = world.wrestlers[id]!, deal = w.deal!, ch = world.characters[id]!;
    const endsWeek = id === star ? ROAD_RENEWAL_WEEK : deal.endsWeek <= ROAD_TO_DECEMBER.endWeek ? ROAD_TO_DECEMBER.endWeek + 1 + k++ : deal.endsWeek;
    const worth = worthOf(seed, w, ch, market, t).guarantee;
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
  readonly id: 'blowoff' | 'house' | 'cash';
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
  const folded = world.status === 'folded' || !world.promotion;
  const finished = folded || world.week >= scenario.endWeek;
  const show = tentpoleWeekEvents.find((e) => e.type === 'show' && e.payload.kind === 'tentpole');
  const blowoffs = tentpoleWeekEvents.filter((e) => e.type === 'match_result' && e.payload.cardKind === 'tentpole' && (e.payload.booked as { blowoff?: boolean } | undefined)?.blowoff === true);
  const best = blowoffs.reduce<number | null>((b, e) => { const s = e.payload.starsDisplay as number | null; return s === null ? b : b === null ? s : Math.max(b, s); }, null);
  const attendance = (show?.payload.attendance as number | undefined) ?? 0, capacity = (show?.payload.capacity as number | undefined) ?? 0;
  const cash = world.promotion?.cash ?? 0;
  const goals: GoalResult[] = [
    { id: 'blowoff', label: `A blowoff at the tentpole rated ${ROAD_TO_DECEMBER.blowoffStars}★ or better`, met: best !== null && best >= ROAD_TO_DECEMBER.blowoffStars, detail: blowoffs.length === 0 ? 'no planned blowoff on the tentpole card' : `best blowoff: ${best === null ? 'unrated' : `${best}★`}` },
    { id: 'house', label: `The tentpole draws ${Math.round(100 * ROAD_TO_DECEMBER.houseShare)}% of the house`, met: capacity > 0 && attendance >= ROAD_TO_DECEMBER.houseShare * capacity, detail: show ? `${attendance.toLocaleString('en-US')} of ${capacity.toLocaleString('en-US')} (${Math.round((100 * attendance) / Math.max(1, capacity))}%)` : 'the tentpole did not run' },
    { id: 'cash', label: 'More cash than at the start of week 40', met: !folded && cash > scenario.startCash, detail: `$${Math.round(cash / 100).toLocaleString('en-US')} vs $${Math.round(scenario.startCash / 100).toLocaleString('en-US')}` },
  ];
  return { finished, won: finished && !folded && goals.every((g) => g.met), goals };
}

/** True once the world has played the tentpole week of the scenario's year. */
export function scenarioOver(scenario: ScenarioState, world: World): boolean {
  return world.status === 'folded' || world.week >= scenario.endWeek || calendarWeek(Math.max(1, world.week)).weekOfYear > scenario.endWeek;
}

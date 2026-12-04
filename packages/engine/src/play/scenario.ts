import type { Constants } from '@payoff/constants';
import type { Cents } from '../core/money';
import { calendarWeek } from '../sim/calendar';
import type { SimEvent } from '../sim/events';
import { DEFAULT_HOOKS } from '../sim/hooks';
import { tick } from '../sim/tick';
import { generateWorld } from '../gen/world';
import type { RunIdentity } from '../model/run-identity';
import type { Economy, World } from '../model/world';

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
  readonly seed: number;
  readonly startWeek: number;
  readonly endWeek: number;
  readonly startCash: Cents;
}

/** Generates the territory and plays it on the AI until the player's first week (40) is next. */
export function startRoadToDecember(identity: RunIdentity, c: Constants, opts: { economy?: Economy } = {}): { world: World; scenario: ScenarioState } {
  let world = generateWorld(identity, c, opts.economy ? { economy: opts.economy } : {});
  while (world.week < ROAD_TO_DECEMBER.startWeek - 1 && world.status === 'running') world = tick(world, { constants: c, hooks: DEFAULT_HOOKS }).world;
  if (world.status !== 'running' || !world.promotion) throw new Error(`startRoadToDecember: seed ${identity.seed} folded before week ${ROAD_TO_DECEMBER.startWeek}`);
  if (world.economy) world = authorRoadDeals(world);
  return { world, scenario: { id: ROAD_TO_DECEMBER.id, seed: identity.seed, startWeek: ROAD_TO_DECEMBER.startWeek, endWeek: ROAD_TO_DECEMBER.endWeek, startCash: world.promotion!.cash } };
}

/** The week the authored renewal comes due (D157): mid-run, well clear of the Classic's week. */
export const ROAD_RENEWAL_WEEK = 45;

/**
 * Road to December's deals (D157): one recognizable wrestler, the roster's biggest draw who isn't the champion, has a deal
 * that ends in ROAD_RENEWAL_WEEK; every other deal that would end inside the scenario is moved past it, one a week from
 * the week after the Classic, by roster order. Terms are kept; only end weeks move.
 */
export function authorRoadDeals(world: World): World {
  const promo = world.promotion!;
  const active = promo.roster.filter((id) => world.wrestlers[id]!.status === 'active' && id !== promo.title?.holder);
  const star = [...active].sort((a, b) => world.wrestlers[b]!.starPower - world.wrestlers[a]!.starPower || (a < b ? -1 : 1))[0];
  const wrestlers = { ...world.wrestlers };
  let k = 0;
  for (const id of [...promo.roster].sort()) {
    const w = world.wrestlers[id]!, deal = w.deal!;
    const endsWeek = id === star ? ROAD_RENEWAL_WEEK : deal.endsWeek <= ROAD_TO_DECEMBER.endWeek ? ROAD_TO_DECEMBER.endWeek + 1 + k++ : deal.endsWeek;
    if (endsWeek !== deal.endsWeek) wrestlers[id] = Object.freeze({ ...w, deal: Object.freeze({ ...deal, endsWeek }) });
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

/**
 * The scenarios the page can run (D135 S1). Each says how a run starts, the first week played, how far ahead it can be
 * played, when it's over and how it's judged: a verdict at its end, or a scorecard each year. Dates of events come from
 * the calendar (`nextTentpole`, `yearEnd`), never from a scenario's end, so a run longer than one year reads the same
 * way as Road to December. Pure: no DOM or storage.
 */
import { constantsHash, type Constants } from '@payoff/constants';
import {
  ENGINE_VERSION, ROAD_TO_DECEMBER, RULESET_VERSION, STANDARD_SCENARIO, WEEKS_PER_YEAR, calendarWeek, judgeRoadToDecember, startRoadToDecember,
  type ScenarioState, type ScenarioVerdict, type SimEvent, type World,
} from '@payoff/engine';

export interface ScenarioDef {
  readonly id: string;
  readonly title: string;
  readonly badge: string;
  readonly era: string;
  readonly span: string;
  readonly description: string;
  /** What the New Game screen lists under "Victory conditions" (a scorecard's scenario lists what it scores). */
  readonly victory: readonly string[];
  /** How a run is judged: a verdict when it's over, or a year-end scorecard (D135). */
  readonly goals: 'verdict' | 'scorecard';
  /** The first week played (absolute). */
  readonly firstWeek: number;
  /** Whether the first-week guide is offered. */
  readonly guide: boolean;
  /** Set up a run in territory `seed`. */
  start(seed: number, c: Constants): { world: World; scenario: ScenarioState };
  /** The last week the run can be played to from `now` (absolute): Play ahead and the pins stop there. */
  horizon(scenario: ScenarioState, now: number): number;
  /** The run is over once this world has been played (a fold, or its last week). */
  over(scenario: ScenarioState, world: World): boolean;
  /** The verdict when it's over (a scorecard scenario still has one for the fold). */
  judge(scenario: ScenarioState, world: World, events: readonly SimEvent[]): ScenarioVerdict;
}

/** The identity a run is set up with on this build. */
export const runIdentity = (seed: number, c: Constants) => ({ seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(c) });

export const ROAD: ScenarioDef = {
  id: ROAD_TO_DECEMBER.id, title: ROAD_TO_DECEMBER.title, badge: 'Beta scenario', era: 'The 1950s', span: 'October to December, year one',
  description: 'Take over a territory in October. Build toward December\'s biggest show and finish the year ahead.',
  victory: [
    'Blow off a feud at the December tentpole (week 51) in a match rated 4★ or better. The official rating counts, not the critic\'s.',
    'Draw 90% of the house at the tentpole.',
    'End the year with more cash than you started with.',
  ],
  goals: 'verdict',
  firstWeek: ROAD_TO_DECEMBER.startWeek,
  guide: true,
  start: (seed, c) => startRoadToDecember(runIdentity(seed, c), c),
  horizon: (scenario) => scenario.endWeek,
  over: (scenario, world) => world.status === 'folded' || world.week >= scenario.endWeek,
  judge: judgeRoadToDecember,
};

/**
 * The scenarios New Game offers (D120), in order. One today; the screen lays out a list, so the sandbox (D135) slots in
 * without a redesign. A save names its scenario by `id`; only these load.
 */
export const SCENARIOS: readonly ScenarioDef[] = [ROAD];
export const scenarioDef = (id: string | undefined): ScenarioDef | undefined => SCENARIOS.find((x) => x.id === id);
export const scenarioIds = (): string[] => SCENARIOS.map((x) => x.id);

/** The first tentpole week (the Classic) at or after absolute week `from`. */
export function nextTentpole(from: number): number {
  let wk = Math.max(1, from);
  while (!calendarWeek(wk).isTentpole) wk++;
  return wk;
}
/** The last week (week 52) of the year absolute week `week` falls in. */
export function yearEnd(week: number): number {
  const c = calendarWeek(Math.max(1, week));
  return week + (WEEKS_PER_YEAR - c.weekOfYear);
}
/** The year (1, 2, …) absolute week `week` falls in. */
export const yearOf = (week: number): number => calendarWeek(Math.max(1, week)).year;

/**
 * An ending's goal rows (Version 229): a scenario won through one of several routes leads with that route, and the routes it
 * didn't need read as other routes, not failures. A goal every ending needs (the Bids' Classic floor) stands apart. The
 * roles come from the goal ids alone, so verdicts in saves made before this release lay out the same way. Pure, so tested.
 */
import type { GoalResult, ScenarioVerdict } from '@payoff/engine';

export type RouteRole = 'won' | 'met' | 'other' | 'missed';

export function routeRows(v: ScenarioVerdict, routes: readonly string[], common: readonly string[] = [], reached: readonly string[] = []): { won: GoalResult[]; common: GoalResult[]; rows: Array<{ goal: GoalResult; role: RouteRole }> } {
  const rows = v.goals.filter((g) => routes.includes(g.id)).map((goal) => ({ goal, role: (v.won ? (goal.met ? 'won' : 'other') : goal.met || reached.includes(goal.id) ? 'met' : 'missed') as RouteRole }));
  return { won: rows.filter((r) => r.role === 'won').map((r) => r.goal), common: v.goals.filter((g) => common.includes(g.id)), rows };
}

/** "Won through A", "Won through A and B", "Won through A, B and C". */
export function wonThrough(names: readonly string[]): string {
  const list = names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;
  return `Won through ${list}`;
}

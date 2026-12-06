import type { World } from '../model/world';

/**
 * A payoff settles something (D187, docs/SETTLED-PLAN.md): when a feud's blowoff ends clean, the pair keeps what it
 * settled (the week, the winner and who held the championship that night), and for SETTLED_WEEKS weeks the booker values
 * the pair less: the cost starts at SETTLED_COST of the pair's value and fades evenly to nothing. So a settled pair
 * returns to a main event, or to the title, only when it's worth clearly more than the next pairing.
 *
 * - **Settled:** a planned blowoff with a clean winner. A dirty win, a DQ, a draw or a no contest is a disputed result: it
 *   settles nothing, and it clears what an earlier blowoff settled.
 * - **Reopened** (no cost): either of them has turned since, or one of them holds the championship now and its holder has
 *   changed since the night they settled it (a new champion against the man he settled with is a new story).
 *
 * A world carries the settled rules (`World.settledMemory`) or doesn't; without them nothing here is read and every older
 * world plays as before. Pure: no draws.
 */
export interface Settlement {
  /** The absolute week of the blowoff. */
  readonly week: number;
  readonly winner: string;
  /** The championship's holder after that week's cards (null: vacant, or no title). */
  readonly holder: string | null;
}

/** The settled rules' version (D187). `cost` and `weeks` override SETTLED_COST and SETTLED_WEEKS for `sim settled`'s arms only. */
export interface SettledRules {
  readonly version: 1;
  readonly cost?: number;
  readonly weeks?: number;
}

/** The share of a settled pair's value the booker takes off the week after the blowoff (D187: `sim settled` tunes it). */
export const SETTLED_COST = 0.5;
/** Weeks over which that cost fades to nothing (D187). */
export const SETTLED_WEEKS = 26;

export function withSettledMemory<T extends Pick<World, 'settledMemory'>>(world: T, tune: { cost?: number; weeks?: number } = {}): T {
  return Object.freeze({ ...world, settledMemory: Object.freeze({ version: 1 as const, ...tune }) });
}

/** What a blowoff settles: a clean winner, or nothing (a disputed result). */
export function settlementOf(week: number, finish: string, winner: string | null | undefined, holder: string | null): Settlement | null {
  return finish === 'clean' && winner ? Object.freeze({ week, winner, holder }) : null;
}

/** Whether a settlement has run its course by `week` (the pair can forget it). */
export function settlementExpired(s: Settlement, week: number, rules: SettledRules): boolean {
  return week - s.week >= (rules.weeks ?? SETTLED_WEEKS);
}

/** What reopens a settled pair, if anything: a turn since, or one of them holding a championship that has changed hands since. */
export function reopened(s: Settlement, pair: readonly [string, string], turnedWeek: (id: string) => number | undefined, holder: string | null): 'turn' | 'title' | null {
  if (pair.some((id) => (turnedWeek(id) ?? -Infinity) > s.week)) return 'turn';
  if (holder !== null && holder !== s.holder && pair.includes(holder)) return 'title';
  return null;
}

/**
 * The share of the pair's value the booker takes off in `week` (0: none): SETTLED_COST the week after the blowoff, fading
 * evenly to nothing over SETTLED_WEEKS; nothing once the pair is reopened.
 */
export function settledCost(s: Settlement | undefined, week: number, rules: SettledRules, pair: readonly [string, string], turnedWeek: (id: string) => number | undefined, holder: string | null): number {
  if (!s || settlementExpired(s, week, rules) || reopened(s, pair, turnedWeek, holder)) return 0;
  const span = rules.weeks ?? SETTLED_WEEKS;
  const since = Math.max(1, week - s.week);
  return (rules.cost ?? SETTLED_COST) * Math.max(0, 1 - (since - 1) / span);
}

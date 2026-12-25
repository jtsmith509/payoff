/**
 * The owner's own cap on points (I525): the most of the gate the owner is willing to promise, set below the game's limit
 * and changed whenever they like. It looks at points alone, never at revenue or profit. It stops the next promise, by the
 * booker or on the page, and never touches a deal already signed; so the week's rules don't refuse a roster that's over it.
 */
import type { Constants } from '@payoff/constants';
import type { World } from '../model/world';
import { sumPoints } from './payroll';

/** The cap in force, or null for none. */
export const pointsCapOf = (world: Pick<World, 'promotion'>): number | null => world.promotion?.pointsCap ?? null;

/** The most that can be promised: the owner's cap when there is one, never past the game's limit. Undefined where deals have no limit. */
export function promiseLimit(v: { readonly pointLimit?: number; readonly pointsCap?: number }): number | undefined {
  return v.pointLimit === undefined ? undefined : Math.min(v.pointLimit, v.pointsCap ?? Infinity);
}

/** Set the cap, in whole points, or take it off with null. The game's limit or more is no cap of the owner's own. */
export function capPoints(world: World, points: number | null, c: Constants): World {
  const p = world.promotion;
  if (!p || world.economy?.version !== 2) return world;
  if (points !== null && !(Number.isInteger(points) && points > 0)) throw new Error(`capPoints: ${points} is not a whole number of points`);
  const { pointsCap: _was, ...rest } = p;
  return Object.freeze({ ...world, promotion: Object.freeze({ ...rest, ...(points !== null && points < c.CONTRACT_POINT_CAP ? { pointsCap: points } : {}) }) });
}

/** The lowest cap worth offering: what the `n` cheapest deals cost together, in whole points. */
export function capFloor(points: readonly number[], n: number): number {
  return Math.ceil(sumPoints([...points].sort((a, b) => a - b).slice(0, n)));
}

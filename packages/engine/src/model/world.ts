import { openStreams, seedStreams, snapshotStreams, type RngStates, type RngStreams } from '../core/rng';
import type { RunIdentity } from './run-identity';

/**
 * The world state. Step 1 holds only what the core needs (identity, week, RNG
 * state); promotion, towns, characters, relationships and the event log arrive
 * in later build steps (brief §5).
 */
export interface World {
  readonly identity: RunIdentity;
  /** Week index; 0 = before the first simulated week. */
  readonly week: number;
  /** Every named stream's state. Returned updated by `tick`. */
  readonly rng: RngStates;
}

/** Builds week 0. The identity is copied and frozen, so later edits to the caller's object can't change the world. */
export function createWorldShell(identity: RunIdentity): World {
  const id: RunIdentity = Object.freeze({
    seed: identity.seed,
    scenarioId: identity.scenarioId,
    engineVersion: identity.engineVersion,
    rulesetVersion: identity.rulesetVersion,
    constantsHash: identity.constantsHash,
  });
  return Object.freeze({ identity: id, week: 0, rng: seedStreams(id.seed) });
}

/**
 * Run `fn` with streams opened from `world.rng` and return the result plus a new
 * world carrying the advanced stream states. The input world is never mutated,
 * so calling this twice on the same world gives the same output.
 *
 * Intended use: once per tick, at the tick boundary, so a week opens one set of
 * streams and commits them once.
 */
export function withRng<T>(world: World, fn: (rng: RngStreams) => T): { world: World; result: T } {
  const streams = openStreams(world.rng);
  const result = fn(streams);
  return { world: Object.freeze({ ...world, rng: snapshotStreams(streams) }), result };
}
